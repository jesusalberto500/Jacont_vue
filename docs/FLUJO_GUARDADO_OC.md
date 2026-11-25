# Flujo técnico de guardado de Orden de Compra (OC)

## 1. Objetivo
Documentar el recorrido completo de una Orden de Compra: desde la interfaz Vue hasta la persistencia en MySQL, incluyendo numeración, detalle, conversión de unidades, edición, impresión y generación de factura de compra.

## 2. Archivos involucrados
| Capa | Archivo |
| :--- | :--- |
| Vista | `src/views/compras/OrdenCompra.vue` |
| Impresión | `src/views/compras/OrdenCompraPrint.vue` |
| Búsqueda de artículos | `src/components/ArticleSearchInput.vue` |
| Cliente HTTP | `src/services/api.ts` |
| Tipos | `src/types/index.ts` |
| API | `C:/Users/jesusa/Documents/PruebaHermes/jacont_backend/index.js` |
| Base de datos | MySQL `jacont` |

## 3. Secuencia de guardado

### 3.1 Apertura del formulario
1. El usuario entra a `/compras/orden-compra` y pulsa **Nueva orden**.
2. La vista ejecuta `loadCatalogs()`:
   - `GET /api/providers`
   - `GET /api/articles`
   - `GET /api/uom`
3. Se inicializa `form` con un proveedor, fecha actual, estado `Abierta` y una línea vacía.

### 3.2 Selección de artículo
1. `ArticleSearchInput` consulta `GET /api/articles/search?q=<texto>` con debounce de 220 ms.
2. Al seleccionar un artículo se completan:
   - `code`
   - `product`
   - `uom` = unidad base del artículo
   - `baseUom` = unidad base
   - `factor` = 1
   - `price` = 0
3. Si el usuario edita el texto después de seleccionar, se invalida el código y el artículo para evitar guardar una línea inconsistente.

### 3.3 Conversión de unidades
- El usuario puede elegir una unidad de compra distinta a la base.
- El factor se obtiene del catálogo `/api/uom`.
- La cantidad base se calcula en frontend:
  ```
  base_qty = qty × factor
  ```
- El total de línea se calcula como:
  ```
  line_total = qty × price
  ```

### 3.4 Envío al backend
La vista construye el siguiente payload y ejecuta `POST /api/purchase-orders`:

```json
{
  "provider_id": 1,
  "date": "2026-11-04",
  "status": "Abierta",
  "items": [
    {
      "code": "00101",
      "product": "huevos",
      "uom": "DZ",
      "qty": 2,
      "price": 50,
      "conversion_factor": 12,
      "base_qty": 24
    }
  ]
}
```

### 3.5 Persistencia en backend
1. Se valida que exista `provider_id` y al menos una línea.
2. Se abre una transacción con `mysql2/promise`.
3. Se inserta la cabecera en `purchase_orders`.
4. El número de orden se genera con `documentNumber('OC', id)`:
   ```
   OC000000001
   ```
5. Se insertan las líneas en `purchase_order_items`.
6. Se confirma la transacción y se devuelve la orden completa con `items`.
7. Si ocurre un error, se hace `ROLLBACK` y se responde con el error.

### 3.6 Edición
- La vista carga la orden con `GET /api/purchase-orders/:id`.
- Al guardar cambios ejecuta `PUT /api/purchase-orders/:id`.
- El backend actualiza la cabecera y reemplaza el detalle dentro de una transacción.

### 3.7 Detalle, impresión y facturación
- **Detalle**: se muestra la orden seleccionada con sus líneas y totales.
- **Imprimir**: abre `OrdenCompraPrint.vue` en una ventana nueva y espera `window.print()`.
- **Facturar**: navega a:
  ```
  /compras/facturas?oc=<id>
  ```
  `FacturaCompra.vue` lee el query, carga la OC y precarga proveedor y líneas.

## 4. Validaciones actuales
- Proveedor obligatorio.
- Al menos una línea con código de artículo.
- Cantidad mayor que cero.
- Precio mayor o igual a cero.
- Factor de conversión mayor que cero.
- La numeración y la integridad del detalle las garantiza el backend.

## 5. Verificación realizada
| Prueba | Resultado |
| :--- | :--- |
| `GET /api/purchase-orders` | OK |
| `POST /api/purchase-orders` | OK, `id=7`, `order_number=OC000000007`, total `100` |
| `PUT /api/purchase-orders/7` | OK, estado `Aprobada`, UOM `DZ`, `base_qty=24` |
| `GET /api/dashboard/summary` | OK |
| `npm run typecheck` | Sin errores |
| `npm run build` | Build correcto |

Los registros de prueba (`order_id=7` y `invoice_id=1`) fueron eliminados de MySQL al finalizar la verificación.

## 6. Pendientes del flujo
1. Entrada de almacén y recálculo de CPP al aprobar/recibir la OC o factura.
2. Generación de CxP y asiento contable.
3. Reglas de aprobación por rol.
4. Adjuntos y historial de cambios.
5. Pruebas E2E automatizadas del flujo completo.

## 7. Impacto de impuestos en la Orden de Compra
- Al seleccionar un articulo se hereda su `tax_id`, `tax_name` y `tax_rate` por defecto.
- La linea envia `tax_id` al backend; enviar `null` elimina explicitamente el impuesto.
- El backend valida el impuesto, calcula `tax_amount = round2(subtotal_linea * tasa / 100)` y guarda la instantanea de la linea.
- La cabecera guarda `subtotal`, `tax_amount` y `total = subtotal + tax_amount`.
- La vista y la impresion muestran la columna de impuesto y el desglose de totales.
