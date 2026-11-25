# FLUJOS DE NEGOCIO, INVENTARIO Y TRAZABILIDAD - JACONT

Este documento describe los flujos implementados de compras, ventas, inventario y tesorería, las reglas de costeo y la relación entre documentos.

## 1. Visión general

- **Compras**: Orden de compra → Cotización → Factura → Recepción → CxP → Pago.
- **Inventario**: catálogo de almacenes, stock y CPP por almacén, stock consolidado, entradas, salidas, mermas y transferencias.
- **Ventas**: Cotización → Pedido → Entrega (según corresponda) → Factura → Pago recibido. Ver sección 13.
- **Tesorería**: Caja, bancos, CxC/CxP y conciliación, vinculados a los pagos y cobros.

## 2. Tipos de factura de compra

El campo `purchase_invoices.doc_type` define el comportamiento del documento:

| Tipo | Nombre en pantalla | Ruta | Inventario | Recepción |
| :--- | :--- | :--- | :---: | :---: |
| `factura` | Factura simple | `/compras/facturas` | No | No |
| `mercancia` | Factura con recepción | `/compras/facturas-recepcion` | Sí, al confirmar recepción | Sí |
| `gasto` | Factura de gasto | `/compras/gastos` | No | No |

- La **factura simple** registra la compra y la CxP sin afectar inventario.
- La **factura con recepción** genera una recepción de mercancía desde el botón **Recibir mercancía**.
- La **factura de gasto** se asocia a una recepción para incorporar fletes, aduanas u otros costos al costo de la mercancía. También puede existir sin recepción como gasto general.

## 3. Flujo de compras

### 3.1 Orden de compra

- Se crea de forma directa o desde una requisición.
- Número consecutivo generado por el backend: `OC000000001`.
- No afecta inventario.
- Puede originar una factura simple o una factura con recepción.

### 3.2 Factura simple

- Se crea directa o heredada de una orden de compra.
- Número de factura del proveedor.
- Afecta CxP; **no** afecta stock ni CPP.
- No genera recepción.

### 3.3 Factura con recepción

- Se crea directa o heredada de una orden de compra.
- Permite generar una recepción de mercancía.
- La recepción puede ser total o parcial: las cantidades recibidas son editables y pueden diferir de las facturadas.
- Al confirmar la recepción se suma stock al almacén seleccionado y se recalcula el CPP del almacén y el CPP consolidado.
- Las facturas de gasto asociadas a la recepción se prorratean por línea e incrementan el costo unitario efectivo.

### 3.4 Recepción de mercancía

Orígenes soportados:

1. Desde una factura con recepción (`from-invoice`).
2. Desde una orden de compra.
3. Recepción independiente sin factura ni orden.

Reglas:

- Cada recepción tiene **un único almacén destino** (`goods_receipts.warehouse_id`).
- Número consecutivo: `RM000000001`.
- La recepción conserva una instantánea de los datos del artículo al momento de crearse.
- Al confirmar se aplica el stock y se generan movimientos `entrada_recepcion`.
- Al eliminar o editar una recepción confirmada se revierte el stock del almacén y se regeneran los movimientos.
- Si no se selecciona almacén, se usa el almacén predeterminado.
- La recepción puede quedar vinculada a una orden de compra para mantener la trazabilidad.

### 3.5 Factura de gasto

- Se asocia a una recepción para costear la mercancía.
- El importe costeable es `base_amount + additional_costs`; el ITBIS no se prorratea al costo.
- El prorrateo es proporcional al total de cada línea de mercancía, con ajuste de redondeo en la última línea.
- Agregar, quitar o editar un gasto recalcula el CPP de la recepción.
- Cada factura de gasto puede pertenecer a una sola recepción.

## 4. Inventario multi-almacén

### 4.1 Catálogo de almacenes

- `warehouses`: código, nombre, dirección, activo y predeterminado.
- Debe existir exactamente un almacén predeterminado.
- No se puede eliminar un almacén con recepciones, stock o movimientos asociados.
- No se puede eliminar el almacén predeterminado.

### 4.2 Stock y CPP por almacén

- `warehouse_stock` guarda `stock` y `cpp` por combinación almacén/artículo.
- `articles.stock` y `articles.cpp` son el **consolidado de compatibilidad** de todos los almacenes.
- El CPP consolidado se calcula como el valor total del inventario dividido entre el stock total:
  `CPP consolidado = Σ(stock_almacén × cpp_almacén) / Σ(stock_almacén)`.

### 4.3 Movimientos de almacén

- `inventory_movements` registra todas las variaciones de inventario.
- Tipos implementados:
  - `entrada_recepcion`: recepción confirmada.
  - `saldo_inicial`: carga inicial o migración.
  - `salida_ajuste`: salida por merma, daño, consumo o ajuste negativo.
  - `transferencia_salida`: disminución de stock en el almacén origen.
  - `transferencia_entrada`: aumento de stock en el almacén destino.
- Campos principales: almacén, artículo, fecha, cantidad, costo unitario, costo total, documento origen y notas.
- Número consecutivo: `MOV000000001`.
- Las salidas y transferencias usan cantidades negativas en el movimiento de origen y positivas en el destino, siempre en unidades base, por lo que la suma de movimientos concilia con el stock.
- Al editar o eliminar una recepción se eliminan sus movimientos y se regeneran si corresponde.

### 4.4 Migración desde el modelo anterior

- Se crea `ALM01` como almacén predeterminado si no existe ninguno.
- Las recepciones existentes se asignan al almacén predeterminado.
- El stock inicial por almacén se reconstruye desde las recepciones confirmadas.
- Se migran los movimientos históricos y se registra un `saldo_inicial` solo por la diferencia entre `articles.stock` y el stock reconstruido.
- El CPP del stock migrado se inicializa con el CPP actual del artículo para preservar el valor existente.
- Los movimientos migrados usan el CPP preservado, de modo que la suma de movimientos concilia con el valor del inventario.
- La migración se controla con los marcadores `warehouse_migration_v1` y `warehouse_migration_v2` en `schema_migrations`, por lo que es idempotente entre reinicios.

### 4.5 Salidas y transferencias

**Salidas de inventario**

- Se registran como documento `SAL000000001` con almacén, fecha, motivo, notas y líneas.
- Motivos sugeridos: merma, daño, consumo interno, ajuste de inventario u otro.
- Cada línea permite elegir la unidad de medida del artículo (base o una conversión equivalente) y buscar el artículo por código o nombre.
- La cantidad se convierte a unidades base con el factor de la UM; la disponibilidad y el stock se controlan en unidades base.
- Cada línea descuenta stock del almacén al CPP actual por unidad base; el CPP del almacén no cambia por una salida.
- El costo unitario mostrado corresponde a la UM seleccionada y el costo total se calcula sobre la cantidad base.
- Genera un movimiento `salida_ajuste` con cantidad y costo negativos en unidades base.
- Si el artículo no tiene stock suficiente en el almacén, el backend rechaza la operación.
- Al eliminar la salida se restaura el stock al mismo costo unitario y se eliminan sus movimientos.
- Tablas: `inventory_exits` e `inventory_exit_items`.

**Transferencias entre almacenes**

- Se registran como documento `TRF000000001` con almacén origen, almacén destino, fecha, notas y líneas.
- El origen y el destino deben ser diferentes y estar activos.
- Cada línea permite elegir la unidad de medida del artículo (base o una conversión equivalente) y buscar el artículo por código o nombre.
- La cantidad se convierte a unidades base con el factor de la UM antes de validar el stock y mover inventario.
- El costo unitario se toma del CPP del almacén origen por unidad base y se convierte según la UM seleccionada.
- El stock disminuye en origen sin alterar su CPP y aumenta en destino al mismo costo; el CPP del destino se recalcula de forma ponderada.
- Genera dos movimientos por línea: `transferencia_salida` (negativo) y `transferencia_entrada` (positivo), ambos en unidades base.
- Al eliminar la transferencia se valida que el destino tenga stock suficiente, se revierte el movimiento y se restaura el origen.
- Tablas: `inventory_transfers` e `inventory_transfer_items`.

## 5. Costeo y unidades de medida

### 5.1 Conversión de unidades

- **Unidad base**: unidad mínima de control y costeo.
- **Factor de conversión**: cantidad de unidades base por unidad de compra.
- `cantidad_base = cantidad_documento × factor_conversión`.

### 5.2 Costo unitario de entrada

- `costo_unitario = total_línea / cantidad_base`.
- Los gastos prorrateados se suman al costo unitario efectivo.
- El ITBIS no forma parte del costo de inventario.

### 5.3 CPP por almacén

`CPP nuevo = ((stock actual × CPP actual) + (cantidad entrante × costo unitario efectivo)) / (stock actual + cantidad entrante)`

El cálculo se realiza de forma independiente en cada almacén. Luego se actualiza el consolidado del artículo.

## 6. Impuestos en compras

- Catálogo configurable en **Configuración → Impuestos**.
- Impuestos iniciales: ITBIS 18%, ITBIS 16%, ISC 10% y Exento 0%.
- El artículo puede tener un impuesto por defecto.
- La orden de compra y la factura heredan el impuesto del artículo; el usuario puede cambiarlo o quitarlo.
- Cálculos:
  - `subtotal_línea = round2(cantidad × precio)`
  - `impuesto_línea = round2(subtotal_línea × tasa / 100)`
  - `total_orden = subtotal + impuestos`
  - `total_factura = base + impuestos + costos_adicionales`
- El backend recalcula los totales y no confía en los importes enviados por el cliente.

## 7. Documentos y trazabilidad

- Todos los documentos usan el catálogo central `articles`.
- Las líneas guardan una instantánea histórica de código, nombre, UOM, factor y precio.
- El stock y el CPP viven en `warehouse_stock`; el consolidado en `articles`.
- La factura con recepción se relaciona con `goods_receipts` mediante `receipt_id`.
- La factura de gasto se relaciona con la recepción mediante `receipt_id`.
- La recepción puede relacionarse con la orden de compra mediante `purchase_order_id`.

## 8. Rutas del frontend

| Ruta | Pantalla |
| :--- | :--- |
| `/compras/orden-compra` | Órdenes de compra |
| `/compras/facturas` | Facturas simples |
| `/compras/facturas-recepcion` | Facturas con recepción |
| `/compras/gastos` | Facturas de gasto |
| `/compras/proveedores` | Proveedores |
| `/inventario/recepciones` | Recepción de mercancía |
| `/inventario/mercancia` | Inventario de mercancía |
| `/inventario/movimientos` | Movimientos de almacén |
| `/inventario/salidas` | Salidas de inventario |
| `/inventario/transferencias` | Transferencias entre almacenes |
| `/inventario/almacenes` | Almacenes |
| `/inventario/articulos` | Catálogo de artículos |
| `/inventario/unidades` | Unidades de medida |

## 9. Endpoints principales

| Método | Endpoint | Uso |
| :--- | :--- | :--- |
| GET/POST | `/api/warehouses` | Listado y creación de almacenes |
| PUT/DELETE | `/api/warehouses/:id` | Edición y eliminación protegida |
| GET | `/api/inventory?warehouse_id=&q=` | Inventario consolidado o por almacén |
| GET | `/api/inventory/movements?warehouse_id=&article_id=&movement_type=&from=&to=&q=` | Movimientos de almacén |
| GET/POST | `/api/inventory/exits` | Listado y registro de salidas |
| GET/DELETE | `/api/inventory/exits/:id` | Detalle y eliminación con reversión |
| GET/POST | `/api/inventory/transfers` | Listado y registro de transferencias |
| GET/DELETE | `/api/inventory/transfers/:id` | Detalle y eliminación con reversión |
| GET | `/api/purchase-invoices?doc_type=factura\|mercancia\|gasto` | Facturas filtradas por tipo |
| GET | `/api/goods-receipts?warehouse_id=` | Recepciones filtradas por almacén |
| POST | `/api/goods-receipts/from-invoice/:id` | Recepción desde factura |
| POST | `/api/goods-receipts/from-purchase-order/:id` | Recepción desde orden |
| POST | `/api/goods-receipts` | Recepción independiente |
| PUT | `/api/goods-receipts/:id` | Edición, confirmación y cambio de almacén |
| DELETE | `/api/goods-receipts/:id` | Eliminación con reversión de stock |
| GET | `/api/payables?provider_id=&doc_type=&from=&to=&aging=&overdue=&include_paid=` | Cuentas por pagar (vista `v_payables`) con filtros |
| GET | `/api/payables/summary` | Totales y envejecimiento (baldas de vencimiento) |
| GET | `/api/payables/providers` | Saldo por proveedor con término de pago y próxima vencimiento |
| GET | `/api/supplier-payments?provider_id=` | Pagos a proveedor con línea total y facturas aplicadas |
| GET | `/api/supplier-payments/:id` | Detalle del pago: líneas (método, referencia, cuenta) y asignaciones |
| POST | `/api/supplier-payments` | Pago de una o varias partidas seleccionadas |
| POST | `/api/supplier-payments/batch` | Pago batch: transacción única, un comprobante PAG por proveedor |

## 10. Cuentas por pagar y pagos a proveedores

### 10.1 Origen de los registros

La lista de cuentas por pagar se sirve desde la vista `v_payables` (migración `migrations/payables_origin_migration.js`), que expone las facturas de compra pendientes según su tipo de origen (`purchase_invoices.doc_type`):

- Factura simple → `doc_type = 'factura'`, `receipt_id` nulo.
- Factura con recepción de mercancía → `doc_type = 'mercancia'`, `receipt_id` referencia a `goods_receipts`.
- Gasto → `doc_type = 'gasto'`.

Cada fila expone `receipt_id` (clave identificadora del documento origen), `balance` (saldo pendiente), `status` de la factura (`Emitida` / `Parcial`), `aging_bucket`, `days_overdue` y `updated_at`.

### 10.2 Consultas

`GET /api/payables` acepta: `provider_id`, `doc_type` (factura / mercancia / gasto), `from` y `to` (rango de fechas sobre la fecha de la factura), `aging` (balde de envejecimiento), `overdue=1` (solo vencidas) e `include_paid` (por defecto 0, solo saldo pendiente; en 1 incluye facturas pagadas consultando directamente `purchase_invoices`).

### 10.3 Pagos a proveedor

- El comprobante de pago se crea desde la lista de cuentas por pagar seleccionando una o varias partidas; la UI procesa una cola por proveedor, de modo que cada proveedor recibe su propio comprobante `PAG-...`.
- `POST /api/supplier-payments/batch` genera, en una sola transacción, un comprobante por grupo de proveedor (`groups: [{ provider_id, lines, allocations }]`); el detalle del pago (`GET /api/supplier-payments/:id`) expone `lines` (método, referencia, cuenta bancaria) y `allocations` (facturas aplicadas).
- El estado de la factura evoluciona `Emitida` → `Parcial` → `Pagada` a medida que se aplican las líneas (`supplier_payment_allocations` conserva la relación factura-línea de pago).
- La tesorería queda referenciada: los movimientos de caja y las transacciones bancarias originadas en un pago devuelven `payment_number` y `payment_id` (join sobre `supplier_payment_lines`), y la UI permite abrir el detalle del comprobante desde ambas vistas.

## 11. Datos demo

Al iniciar el backend se crean una sola vez, de forma idempotente:

- Almacén `ALM02` · Sucursal Demo.
- Proveedores `DEMO-001` a `DEMO-005`.
- Artículos `DEMO-A01` a `DEMO-A05`.
- Factura simple `DEMO-FAC-001`.
- Orden de compra con recepción en `ALM02`.
- Factura con recepción `DEMO-FAC-002` y dos gastos `DEMO-GAS-001` / `DEMO-GAS-002`.
- Recepción independiente y saldo inicial demo.

## 12. Alcance pendiente

- Asientos contables automáticos.

## 13. Flujo de ventas

El flujo comercial de ventas se compone de cinco pasos. Cada paso genera un documento con número consecutivo propio y conserva trazabilidad hacia el documento anterior y hacia el siguiente.

| Paso | Documento | Estado de entrada | Estado final | Impacto |
| :--- | :--- | :--- | :--- | :--- |
| 1. Inicio | Cotización de venta (`COT...`) | Borrador | Confirmada | Ninguno: solo precio, artículos/servicios y condiciones. |
| 2. Aprobación | Pedido de venta (`PED...`) | Borrador | Confirmada | Ninguno: el cliente acepta la cotización y confirma la solicitud. |
| 3. Según corresponda | Entrega: despacho (`DES...`) o factura con despacho | Borrador | Confirmada | Stock: descuento en unidades base al CPP del almacén. |
| 4. Facturación | Factura de venta (`VEN...`) | Borrador | Emitida / Parcial / Pagada | Reserva NCF, CxC y descuento de stock al emitir. |
| 5. Cierre | Pago recibido (`REC...`) | Borrador | Aplicado | Reduce o salda la deuda del cliente y mueve caja/banco. |

### 13.1 Cotización de venta

- Se presenta al cliente el precio, los productos o servicios y las condiciones (`valid_until`).
- No afecta inventario ni CxC; se emite desde `/ventas/cotizaciones`.
- El backend recalcula subtotal, descuento, impuestos y total; ignora los importes enviados por el cliente.
- Al confirmarla se habilita la conversión a pedido, que copia las líneas y guarda `quote_id` en el pedido.

### 13.2 Pedido de venta

- Se crea desde una cotización confirmada o de forma directa.
- Representa la aprobación del cliente; no impacta inventario ni contabilidad.
- Desde el pedido se pueden crear la factura, la factura con despacho o el despacho independiente.
- Guarda `quote_id`, `invoice_id` y `delivery_id` para enlaces inversos.

### 13.3 Entrega (según corresponda)

Existen **dos modalidades**, según el tipo de factura:

1. **Despacho independiente** (`/inventario/despachos`, `DES...`): se crea desde un pedido o desde una factura; al confirmar descuenta stock y genera un movimiento `salida_venta` con `source_type = 'sales_delivery'`.
2. **Factura con despacho** (`/ventas/facturas-despacho`, `sales_invoices.doc_type = 'entrega'`): la emisión de la factura registra en un solo paso la factura, la CxC y la salida de inventario (`source_type = 'sales_invoice'`). No crea además un despacho independiente.

Regla para evitar doble descuento: la factura con despacho descuenta stock al emitir; un despacho independiente descuenta al confirmar y la factura generada desde ese despacho **no** vuelve a descontar. Cotización y pedido nunca descuentan stock.

### 13.4 Factura de venta

- `sales_invoices.doc_type = 'factura'` → factura simple; `doc_type = 'entrega'` → factura con despacho.
- Al emitir se reserva NCF, se consume stock y se genera la CxC. Solo el borrador es editable.
- Conserva `pedido_id`, `source_type`, `source_id` y `source_number` para la trazabilidad con cotización/pedido/despacho.
- La anulación con motivo revierte impactos y deja el documento en estado terminal (`Anulada`).

### 13.5 Pago recibido

- El cobro se registra en `/ventas/cobros/registrar` y se aplica a las facturas de la CxC.
- El saldo de la factura evoluciona `Emitida` → `Parcial` → `Pagada`; el cobro genera ingreso en caja o banco según el método de pago.

### 13.6 Estados y reglas comunes

- Estados de cotización, pedido y despacho: `Borrador` → `Confirmada` → `Anulada`.
- `confirmed_at` se registra al confirmar/autorizar; `voided_at` y `void_reason` se registran al anular. Ambos se muestran en el encabezado del documento.
- Anular requiere motivo y es un soft delete: `status = 'Anulada'`, `is_active = 0`, `deleted_at = NOW()`; se conserva el historial.
- Toda tabla nueva lleva `updated_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6)`.
- Ningún documento ni movimiento se elimina físicamente.
- El servidor es la única fuente de verdad de totales, saldos y movimientos de stock.

### 13.7 Rutas del frontend

| Ruta | Pantalla |
| :--- | :--- |
| `/ventas/cotizaciones` | Cotizaciones de venta |
| `/ventas/pedidos` | Pedidos de venta |
| `/inventario/despachos` | Despachos de mercancía (apartado de Inventario) |
| `/ventas/facturas` | Facturas simples |
| `/ventas/facturas-despacho` | Facturas con despacho |
| `/ventas/cuentas-por-cobrar` | Cuentas por cobrar |
| `/ventas/cobros/registrar` | Registro de cobros |

### 13.8 Endpoints del flujo

| Método | Endpoint | Uso |
| :--- | :--- | :--- |
| GET/POST | `/api/sales-quotes` | Listado y creación de cotizaciones |
| GET/PUT | `/api/sales-quotes/:id` | Detalle y edición de borradores |
| POST | `/api/sales-quotes/:id/confirm` | Confirmar cotización |
| POST | `/api/sales-quotes/:id/void` | Anular cotización (soft delete) |
| GET/POST | `/api/sales-orders` | Listado y creación de pedidos (desde cotización con `quote_id`) |
| GET/PUT | `/api/sales-orders/:id` | Detalle y edición de borradores |
| PUT | `/api/sales-orders/:id/relationship` | Cambiar cotización relacionada y sincronizar inversa |
| POST | `/api/sales-orders/:id/confirm` | Confirmar pedido |
| POST | `/api/sales-orders/:id/void` | Anular pedido (soft delete) |
| GET/POST | `/api/sales-deliveries` | Listado y creación de despachos |
| GET/PUT | `/api/sales-deliveries/:id` | Detalle y edición de borradores |
| POST | `/api/sales-deliveries/:id/confirm` | Confirmar despacho y descontar stock |
| POST | `/api/sales-deliveries/:id/void` | Anular despacho y revertir stock |
| GET/POST | `/api/sales-invoices?doc_type=factura\|entrega` | Facturas simples o con despacho |
| PUT | `/api/sales-invoices/:id` | Editar borrador de factura |
| PUT | `/api/sales-invoices/:id/relationship` | Cambiar pedido/cotización relacionados y sincronizar inversas |
| POST | `/api/sales-invoices/:id/confirm` | Emitir factura (NCF, CxC, stock) |
| POST/DELETE | `/api/sales-invoices/:id/void` | Anular factura con motivo; revierte stock si la factura descuenta directamente |

### 13.9 Estado de implementación y pendientes

- [x] Migración `sales_flow_migration.js` aplicada (`sales_flow_schema_v5`).
- [x] Endpoints de cotización, pedido y despacho con `confirm` y `void`.
- [x] Facturas con `doc_type`, trazabilidad de origen y filtro `?doc_type=`.
- [x] Regla anti doble descuento verificada: despacho confirmado descuenta y su factura no vuelve a descontar.
- [x] Anulación con motivo mediante `ReasonModal` en cotización, pedido, despacho y factura.
- [x] Búsqueda de artículos por código/nombre unificada con `OrdenCompra` en cotización, pedido, despacho y factura de venta.
- [x] Selector de cotización y pedido con el mismo orden de columnas de la factura: `Código`, `Producto`, U/M, Cantidad, Precio, Descuento, Impuesto y Total; botón `+ Agregar línea` sobre la tabla.
- [x] Despacho de mercancía movido al apartado de Inventario (`/inventario/despachos`).
- [x] `confirmed_at` agregado a cotización, pedido y despacho; se llena al confirmar y al crear con estado `Confirmada`.
- [x] Encabezado de cotización y pedido muestra creada, confirmada/autorizada y anulada con su motivo.
- [x] Cotización y pedido rediseñados con el patrón de `OrdenCompra.vue`: `stat-card`, buscador, tabla con `Ver`/`Imprimir`, formulario con panel lateral y detalle con resumen.
- [x] Impresión A4 de cotización y pedido con hora de impresión mediante `SaleDocumentPrint.vue`.
- [x] Edición de relaciones: pedido ↔ cotización y factura ↔ pedido/cotización, con validación de cliente/estado y sincronización inversa.
- [x] `npm run typecheck` y `npm run build` exitosos.
- [ ] Probar en navegador el recorrido completo de los cinco pasos con datos reales.
- [ ] Verificar reversión contable/CxC completa al anular facturas emitidas.
- [ ] Sustituir los rangos NCF demo por rangos reales de DGII.

### 13.10 Regla de selección de artículos en las líneas

- Toda línea de artículo muestra el `Código` en un campo readonly y usa `ArticleSearchInput`.
- El componente consulta `/api/articles/search?q=` por código o nombre, autoselecciona si el código coincide exactamente y con Enter intenta `/api/articles/code/:code` antes de volver a buscar.
- Al seleccionar, la línea queda con `code`, `purchase_name`/`name`, UM base, precio, impuesto y etiqueta `CODE - NAME`.
- Si se edita el texto después de seleccionar, se invalida la selección (`invalidateItem` / `clearArticleSelection`) para no guardar un artículo oculto bajo otro texto.
- La regla aplica a `OrdenCompra`, `CotizacionVenta`, `PedidoVenta`, `DespachoMercancia` y `FacturaVenta`; en ventas se implementa en `SaleDocumentLines.vue` y en la factura directamente.

### 13.11 Edición de documentos relacionados

- El resumen compacto “Documentos vinculados” se presenta en la cabecera del detalle de cotización, pedido y factura, con número/estado vacío y acciones “Ver”/“Crear”; el bloque completo “Documentos relacionados” se mantiene en la parte inferior con el estilo de `OrdenCompra.vue`.
- El pedido puede cambiar su cotización de origen desde el detalle o elegirla al crearse. El backend valida que la cotización esté activa, no anulada y pertenezca al mismo cliente.
- La factura puede cambiar su pedido y cotización de origen desde el detalle. Al elegir pedido, se propone automáticamente la cotización de ese pedido.
- Columnas de trazabilidad: `sales_quotes.order_id/order_number/invoice_id/invoice_number`, `sales_orders.quote_id/quote_number/invoice_id/invoice_number`, `sales_invoices.pedido_id/pedido_number/quote_id/quote_number/source_*`.
- Al reemplazar una relación se limpia la inversa anterior y se escribe la nueva; un documento anulado no permite cambiar relaciones.
- La cotización de una factura se guarda en `sales_invoices.quote_id` aunque la factura se origine en un pedido; `source_type` sigue indicando el documento que originó la emisión.
