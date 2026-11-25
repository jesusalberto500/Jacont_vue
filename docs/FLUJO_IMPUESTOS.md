# Flujo tecnico de impuestos en compras

## 1. Objetivo

Documentar la implementacion de impuestos porcentuales en JACONT, desde la configuracion del catalogo hasta el guardado, calculo e impresion de Ordenes de Compra y Facturas de Compra con persistencia real en MySQL.

## 2. Alcance funcional

- Los impuestos son exclusivamente porcentuales.
- Cada linea de OC o factura puede tener un impuesto o ninguno.
- El impuesto se selecciona con busqueda remota por codigo o nombre.
- El articulo puede definir un impuesto por defecto.
- La OC hereda el impuesto del articulo al seleccionarlo.
- La factura hereda el impuesto de la OC o del articulo, pero permite cambiarlo o limpiarlo.
- El sistema conserva una instantanea de la tasa y del monto en cada linea.
- La cabecera y la impresion muestran subtotal/base, impuestos y total.

## 3. Archivos involucrados

| Capa | Archivo |
| :--- | :--- |
| API y esquema | `C:/Users/jesusa/Documents/PruebaHermes/jacont_backend/index.js` |
| Tipos | `src/types/index.ts` |
| Cliente HTTP | `src/services/api.ts` |
| Selector de impuesto | `src/components/TaxSearchInput.vue` |
| Configuracion | `src/views/configuracion/Impuestos.vue` |
| Articulos | `src/views/inventario/Articulos.vue` |
| Orden de Compra | `src/views/compras/OrdenCompra.vue` |
| Factura de Compra | `src/views/compras/FacturaCompra.vue` |
| Impresion OC | `src/views/compras/OrdenCompraPrint.vue` |
| Impresion factura | `src/views/compras/FacturaCompraPrint.vue` |
| Menu | `src/App.vue` |
| Rutas | `src/router/index.ts` |

## 4. Modelo de datos

### 4.1 Tabla `taxes`

```sql
CREATE TABLE taxes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(50) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  rate DECIMAL(9,4) NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

Impuestos iniciales creados con `INSERT IGNORE`:

| Codigo | Nombre | Tasa |
| :--- | :--- | ---: |
| `ITBIS18` | ITBIS 18% | 18.0000 |
| `ITBIS16` | ITBIS 16% | 16.0000 |
| `ISC10` | ISC 10% | 10.0000 |
| `EXENTO` | Exento 0% | 0.0000 |

### 4.2 Columnas agregadas

- `articles.tax_id INT NULL`
- `purchase_orders.subtotal DECIMAL(15,2) NOT NULL DEFAULT 0`
- `purchase_orders.tax_amount DECIMAL(15,2) NOT NULL DEFAULT 0`
- `purchase_order_items.tax_id INT NULL`
- `purchase_order_items.tax_rate DECIMAL(9,4) NOT NULL DEFAULT 0`
- `purchase_order_items.tax_amount DECIMAL(15,2) NOT NULL DEFAULT 0`
- `purchase_invoice_items.tax_id INT NULL`
- `purchase_invoice_items.tax_rate DECIMAL(9,4) NOT NULL DEFAULT 0`
- `purchase_invoice_items.tax_amount DECIMAL(15,2) NOT NULL DEFAULT 0`

Las columnas `tax_id` tienen clave foranea hacia `taxes(id)` con `ON DELETE SET NULL`. La eliminacion de impuestos usados se bloquea en la API con un mensaje claro.

### 4.3 Migracion de ordenes existentes

Para ordenes historicas con `subtotal = 0` y `total` distinto de cero se ejecuta:

```sql
UPDATE purchase_orders
SET subtotal = total
WHERE subtotal = 0 AND total <> 0;
```

## 5. Reglas de calculo

El redondeo se aplica a dos decimales con:

```js
const round2 = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;
```

### 5.1 Linea

```text
subtotal_linea = round2(cantidad * precio)
impuesto_linea = round2(subtotal_linea * tasa / 100)
total_linea    = subtotal_linea + impuesto_linea
```

### 5.2 Orden de Compra

```text
subtotal_orden = suma(subtotal_linea)
impuesto_orden = suma(impuesto_linea)
total_orden    = subtotal_orden + impuesto_orden
```

### 5.3 Factura de Compra

```text
base_factura   = suma(subtotal_linea)
impuesto_factura = suma(impuesto_linea)
total_factura  = base_factura + impuesto_factura + costos_adicionales
```

El backend ignora cualquier `tax_amount` manual enviado en la cabecera de la factura y siempre recalcula el impuesto desde las lineas.

## 6. Herencia y semantica de `null`

La funcion `resolveItemTax(raw, fallbackTaxId)` distingue si el campo fue enviado u omitido:

```js
const hasTaxField = Object.prototype.hasOwnProperty.call(raw, 'tax_id')
  || Object.prototype.hasOwnProperty.call(raw, 'taxId');

if (hasTaxField) {
  const taxId = num(pick(raw, 'tax_id', 'taxId'), 0);
  if (!taxId) return { tax: null };
  const tax = await getTaxById(taxId);
  if (!tax) return { error: 'El impuesto seleccionado no existe o esta inactivo' };
  return { tax };
}

if (fallbackTaxId) {
  const tax = await getTaxById(fallbackTaxId);
  if (tax) return { tax };
}

return { tax: null };
```

Comportamiento resultante:

| Payload de la linea | Articulo con impuesto | Resultado |
| :--- | :---: | :--- |
| `tax_id` omitido | Si | Hereda el impuesto del articulo |
| `tax_id` omitido | No | Sin impuesto |
| `tax_id: null` | Si | Sin impuesto (prevalece la decision del usuario) |
| `tax_id: <id activo>` | Si/No | Usa el impuesto indicado |
| `tax_id: <id inactivo o inexistente>` | Si/No | Error 400 |

## 7. API

### 7.1 Catalogo de impuestos

| Metodo | Ruta | Uso |
| :--- | :--- | :--- |
| GET | `/api/taxes` | Lista completa con `is_active` |
| GET | `/api/taxes/search?q=` | Busqueda por codigo o nombre, solo activos |
| POST | `/api/taxes` | Crear impuesto |
| PUT | `/api/taxes/:id` | Editar impuesto |
| DELETE | `/api/taxes/:id` | Eliminar si no esta en uso |

### 7.2 Articulos

`GET /api/articles`, `GET /api/articles/search` y `GET /api/articles/code/:code` devuelven:

- `tax_id`
- `tax_code`
- `tax_name`
- `tax_rate`

`POST` y `PUT` de articulos aceptan `tax_id` para definir el impuesto por defecto.

### 7.3 Payload de linea en OC y factura

```json
{
  "tax_id": 1
}
```

Para dejar la linea sin impuesto:

```json
{
  "tax_id": null
}
```

La respuesta de detalle incluye, por linea:

- `tax_id`
- `tax_code`
- `tax_name`
- `tax_rate`
- `tax_amount`

La cabecera de la OC incluye `subtotal`, `tax_amount` y `total`. La cabecera de la factura incluye `base_amount`, `tax_amount`, `additional_costs` y `total_amount`.

## 8. Interfaz

### 8.1 Configuracion

- Ruta: `/configuracion/impuestos`.
- Menu: **Configuracion > Impuestos**.
- Lista con codigo, nombre, porcentaje, estado y acciones.
- KPIs: total de impuestos, activos y porcentaje mayor.
- Crear y editar mediante panel lateral.
- Eliminar con bloqueo si el impuesto esta en uso.

### 8.2 Articulos

- Campo **Impuesto por defecto** con `TaxSearchInput`.
- La lista muestra el impuesto o "Sin impuesto".
- El formulario envia `tax_id` al guardar.

### 8.3 Orden de Compra

- Columna **Impuesto** antes del total de linea.
- Al seleccionar articulo se cargan `taxId`, `taxName` y `taxRate`.
- El usuario puede buscar otro impuesto o limpiar la seleccion.
- Si se invalida el articulo, se limpia el impuesto.
- El total de linea incluye el impuesto y el resumen muestra subtotal, impuestos y total.

### 8.4 Factura de Compra

- La factura hereda el impuesto de la OC al aplicar sus lineas.
- El impuesto de cada linea es editable y se puede limpiar.
- Se elimino el campo manual de impuestos de cabecera; ahora es un valor calculado de solo lectura.
- El resumen muestra base, impuestos, costos adicionales y total.

## 9. Impresion

`OrdenCompraPrint.vue` y `FacturaCompraPrint.vue` incluyen:

- Columna **Impuesto** con nombre y monto.
- Total de linea con impuesto incluido.
- Resumen de subtotal/base, impuestos y total general.

## 10. Verificacion realizada

| Prueba | Resultado |
| :--- | :--- |
| `node --check index.js` | Sin errores |
| `npm run typecheck` | Sin errores |
| `npm run build` | Build correcto |
| Crear impuesto real | OK |
| Articulo con impuesto por defecto | OK |
| OC sin `tax_id` hereda impuesto del articulo | OK: subtotal 100, impuesto 15.5, total 115.5 |
| OC con `tax_id: null` elimina el impuesto | OK: subtotal 100, impuesto 0, total 100 |
| OC con impuesto explicito | OK |
| Factura con impuesto y costo adicional | OK: base 100, impuesto 15.5, costo 10, total 125.5 |
| Factura con `tax_id: null` | OK: base 100, impuesto 0, total 100 |
| Rutas `/configuracion/impuestos`, `/inventario/articulos`, `/compras/orden-compra` y `/compras/facturas` | Cargan sin errores en Chrome headless |

Los registros temporales de impuesto, articulo, OC y factura fueron eliminados de MySQL al finalizar la verificacion.

## 11. Pendientes

1. Recalcular ITBIS de compra en el futuro asiento contable y en CxP.
2. Definir si ventas reutiliza el mismo catalogo de impuestos o requiere reglas fiscales adicionales.
3. Agregar pruebas E2E automatizadas del selector y de la conversion OC a factura con impuestos.
4. Incorporar reportes de impuestos por periodo y proveedor.
