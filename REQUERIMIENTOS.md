# REQUERIMIENTOS TÉCNICOS Y FUNCIONALES - SISTEMA JACONT

## 1. Descripción general

JACONT es un sistema ERP para la gestión de compras, inventarios, ventas y tesorería. El alcance implementado actualmente cubre compras e inventario multi-almacén con costeo por Costo Promedio Ponderado (CPP), incluyendo entradas, salidas, mermas y transferencias entre almacenes.

## 2. Arquitectura

- **Frontend**: Vue 3 + TypeScript + Vite + Tailwind CSS.
- **Backend**: Node.js + Express.
- **Base de datos**: MySQL.
- **Autenticación**: pendiente de implementación.
- **API local**: `http://localhost:3006/api`.

## 3. Módulos implementados

### 3.1 Compras

- Órdenes de compra: listado, filtros, creación, edición, detalle e impresión.
- Facturas simples: registro de compra sin afectar inventario.
- Facturas con recepción: registro de compra que aumenta el inventario directamente.
- Facturas de gasto: gastos generales o costos asociados a una liquidación de mercancía.
- Proveedores: CRUD completo.
- Herencia desde orden de compra a factura simple o con recepción.

### 3.2 Inventario

- Catálogo de artículos con unidad base, stock consolidado y CPP.
- Catálogo de almacenes con almacén predeterminado.
- Stock y CPP por almacén.
- Inventario consolidado y filtrable por almacén.
- Movimientos de entrada, salida y transferencia: liquidación, saldo inicial, mermas y ajustes.
- Liquidación de mercancía desde factura, desde orden de compra o independiente.
- Salidas de inventario por merma, daño, consumo o ajuste negativo, valorizadas al CPP.
- Transferencias entre almacenes con conservación del costo y recálculo del CPP destino.
- Selección de unidad de medida por línea con conversión automática a unidad base.
- Búsqueda de artículos por código o nombre en las líneas de salida y transferencia.
- Cálculo de CPP por almacén y CPP consolidado.

### 3.3 Ventas

- Clientes: CRUD completo.
- Flujo completo de cinco pasos: cotización → pedido → entrega (según corresponda) → factura → pago recibido.
- Cotización de venta: precio, productos o servicios y condiciones; sin impacto en inventario ni CxC.
- Pedido de venta: aprobación del cliente; conserva `quote_id` y no impacta inventario ni CxC.
- Entrega: despacho independiente (`DES...`) al confirmar, o factura con despacho (`doc_type = 'entrega'`) al emitir; nunca doble descuento de stock.
- Factura de venta: simple (`doc_type = 'factura'`) o con despacho (`doc_type = 'entrega'`); NCF, CxC y stock al emitir.
- Líneas de artículos con la misma búsqueda por código/nombre de la orden de compra: campo `Código` readonly, autoselección por código exacto, Enter a `/articles/code/:code` e invalidación de la selección al editar el texto.
- Encabezado de cotización y pedido con fecha/hora de creación, confirmación/autorización y anulación con motivo; el detalle del pedido incluye un bloque de información de autorización.
- Cotización y pedido siguen el patrón visual de orden de compra e incluyen impresión A4 con hora de impresión.
- Relaciones editables: pedido ↔ cotización y factura ↔ pedido/cotización, con validación de cliente/estado y trazabilidad inversa.
- El resumen de documentos vinculados y su edición se ubican en la cabecera del detalle de cotización, pedido y factura; el bloque completo de documentos relacionados permanece al final siguiendo el patrón de orden de compra.
- Pago recibido: cobros aplicados a la CxC con saldo `Emitida` → `Parcial` → `Pagada`.

### 3.4 Tesorería

- Caja con apertura, cierre y movimientos; bancos con depósitos, transacciones y conciliación.
- Cobros y pagos vinculados a CxC y CxP respectivamente.

## 4. Tipos de documento de compra

`purchase_invoices.doc_type`:

| Tipo | Descripción | Inventario |
| :--- | :--- | :--- |
| `factura` | Factura simple, sin recepción | No |
| `mercancia` | Factura con recepción de mercancía | Sí, al guardar |
| `gasto` | Factura de gasto | No directamente |

## 5. Rutas del frontend

- `/compras/orden-compra`
- `/compras/facturas`
- `/compras/facturas-recepcion`
- `/compras/gastos`
- `/compras/proveedores`
- `/inventario/recepciones`
- `/inventario/mercancia`
- `/inventario/despachos`
- `/inventario/movimientos`
- `/inventario/salidas`
- `/inventario/transferencias`
- `/inventario/almacenes`
- `/inventario/articulos`
- `/inventario/unidades`
- `/ventas/clientes`

## 6. Endpoints principales

### Compras

- `GET/POST /api/purchase-orders`
- `GET/PUT /api/purchase-orders/:id`
- `GET/POST /api/purchase-invoices`
- `GET/PUT /api/purchase-invoices/:id`
- `GET /api/purchase-invoices?doc_type=factura|mercancia|gasto`
- `GET/POST/PUT/DELETE /api/providers`

### Recepciones

- `GET /api/goods-receipts?warehouse_id=`
- `GET /api/goods-receipts/:id`
- `POST /api/goods-receipts/from-invoice/:id`
- `POST /api/goods-receipts/from-purchase-order/:id`
- `POST /api/goods-receipts`
- `PUT /api/goods-receipts/:id`
- `DELETE /api/goods-receipts/:id`

### Inventario

- `GET/POST /api/warehouses`
- `PUT/DELETE /api/warehouses/:id`
- `GET /api/inventory?warehouse_id=&q=`
- `GET /api/inventory/movements?warehouse_id=&article_id=&movement_type=&from=&to=&q=`
- `GET/POST /api/inventory/exits`
- `GET/DELETE /api/inventory/exits/:id`
- `GET/POST /api/inventory/transfers`
- `GET/DELETE /api/inventory/transfers/:id`
- `GET/POST/PUT/DELETE /api/articles`
- `GET /api/articles/search?q=`
- `GET/POST/PUT/DELETE /api/uom`

### Impuestos y dashboard

- `GET/POST/PUT/DELETE /api/taxes`
- `GET /api/dashboard/summary`

## 7. Reglas de negocio

- Cada liquidación tiene un único almacén destino.
- Si no se especifica almacén, se usa el predeterminado.
- Debe existir un almacén predeterminado.
- No se puede eliminar un almacén con liquidaciones, stock o movimientos.
- No se puede eliminar el almacén predeterminado.
- El stock se aplica al confirmar la liquidación.
- Al editar o eliminar una liquidación confirmada se revierte el stock anterior.
- El CPP se calcula por almacén y se consolida en el artículo.
- Las facturas de gasto asociadas a una liquidación se prorratean por línea sobre la base imponible.
- El ITBIS no se incluye en el costo de inventario.
- Los totales se recalculan en el backend.
- Las cantidades recibidas pueden diferir de las facturadas.
- Toda salida requiere almacén, fecha, motivo y al menos un artículo.
- Cada línea de salida o transferencia admite una UM base o equivalente; la cantidad se convierte a unidad base antes de validar y mover stock.
- Las salidas no pueden dejar stock negativo y se valorizan al CPP actual del almacén por unidad base.
- Las transferencias requieren almacenes origen y destino diferentes y activos.
- Las transferencias usan el CPP del origen por unidad base como costo y recalculan el CPP del destino.
- No se puede eliminar una transferencia si el almacén destino ya no tiene stock suficiente para revertirla.
- La búsqueda de artículos debe encontrar coincidencias por código exacto o parcial y por nombre.

## 8. Impuestos

- Catálogo configurable.
- Impuestos iniciales: ITBIS 18%, ITBIS 16%, ISC 10%, Exento 0%.
- Herencia del impuesto desde artículo a línea de OC o factura.
- El usuario puede cambiar o eliminar el impuesto de una línea.
- Cálculo: `subtotal_línea = cantidad × precio`; `impuesto = subtotal × tasa / 100`.

## 9. Validación de avance

| Área | Estado |
| :--- | :--- |
| Órdenes de compra | Implementado |
| Facturas simples | Implementado |
| Facturas con recepción | Implementado |
| Facturas de gasto | Implementado |
| Liquidación de mercancía | Implementado |
| Almacenes | Implementado |
| Inventario por almacén | Implementado |
| Movimientos de almacén | Implementado |
| Salidas y mermas | Implementado |
| Transferencias entre almacenes | Implementado |
| Costeo CPP por almacén | Implementado |
| Impuestos en compras | Implementado |
| Datos demo idempotentes | Implementado |
| Cotizaciones y pedidos de venta | Implementado |
| Facturas simples y con despacho | Implementado |
| Despachos de mercancía | Implementado |
| CxC y cobros | Implementado |
| Tesorería (caja, bancos, conciliación) | Implementado |
| Ventas (flujo completo de 5 pasos) | Implementado |
| CxP y pagos a proveedores | Implementado |
| Asientos contables automáticos | Pendiente |

## 10. Próximos pasos

1. Implementar asientos contables automáticos.
2. Agregar autenticación y roles.
3. Agregar pruebas E2E de los flujos de compras, inventario y ventas.
4. Validar en navegador el flujo de ventas de cinco pasos y reemplazar los NCF demo por rangos reales de DGII.
