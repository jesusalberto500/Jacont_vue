# FLUJOS DE NEGOCIO, INVENTARIO Y TRAZABILIDAD - JACONT

Este documento describe los flujos implementados de compras, ventas, inventario y tesorería, las reglas de costeo y la relación entre documentos.

## 1. Visión general

- **Compras**: Orden de compra → Cotización → Factura → Liquidación → CxP → Pago.
- **Inventario**: catálogo de almacenes, stock y CPP por almacén, stock consolidado, entradas, salidas, mermas y transferencias.
- **Ventas**: Cotización → Pedido → Entrega (según corresponda) → Factura → Pago recibido. Ver sección 13.
- **Tesorería**: Caja, bancos, CxC/CxP y conciliación, vinculados a los pagos y cobros.

## 2. Tipos de factura de compra

El campo `purchase_invoices.doc_type` define el comportamiento del documento:

| Tipo | Nombre en pantalla | Ruta | Inventario | Liquidación |
| :--- | :--- | :--- | :---: | :---: |
| `factura` | Factura de compra (sin recepción) | `/compras/facturas` | No automático | Liquidación separada solo si es mercancía; servicios no |
| `mercancia` | Compra con recepción | `/compras/facturas-recepcion` | Sí, al guardar | No requiere otra liquidación |
| `gasto` | Factura de gasto | `/compras/gastos` | No | Puede asociarse a una liquidación |

- La **factura de compra** registra la adquisición y la CxP. Los artículos sin cuenta van a `COMPRAS / GRNI` (mercancía en tránsito); los conceptos exigen cuenta contable y afectan directamente esa cuenta. No aumenta inventario: la entrada se registra después con una liquidación separada.
- La **compra con recepción** (`mercancia`) registra la adquisición y la entrada al inventario en el mismo documento: carga `INVENTARIO / INVENTORY`, reconoce ITBIS y CxP, aumenta stock/CPP al guardar y no ofrece **Liquidar mercancía**. Permite artículos y conceptos; ambos se capitalizan al inventario.
- La cuenta de inventario se toma de la **configuración global** (`accounting_module_accounts`, módulo `INVENTARIO`, rol `INVENTORY`); no se edita manualmente en cada línea.
- La **factura de gasto** exige cuenta contable. Si se asocia a una liquidación, el importe costeable se prorratea al inventario y la liquidación abona la cuenta de gasto para capitalizarlo; si no se asocia, queda como gasto general.
- No se aplica cuenta de gasto por omisión en la cabecera. Solo se usa la cuenta indicada en la cabecera o en la línea; en `factura`, un artículo sin cuenta representa mercancía en tránsito.

## 3. Flujo de compras

### 3.1 Orden de compra

- Se crea de forma directa o desde una requisición.
- Número consecutivo generado por el backend: `OC000000001`.
- No afecta inventario.
- Puede originar una factura simple o una factura con recepción.

### 3.2 Factura de compra (sin recepción)

- Se crea directa o heredada de una orden de compra.
- Número de factura del proveedor.
- Afecta CxP; **no** afecta stock ni CPP.
- Los artículos sin cuenta cargan `COMPRAS / GRNI`; los conceptos cargan la cuenta elegida.
- No genera liquidación automáticamente: el botón **Liquidar mercancía** crea una liquidación separada que cierra la porción de GRNI y registra la entrada al inventario.

### 3.3 Compra con recepción

- Documento independiente (`mercancia`), creado directo o heredado de una orden de compra.
- Registra la compra y la entrada de inventario en el mismo documento: carga `INVENTARIO / INVENTORY`, reconociendo ITBIS y CxP.
- Aumenta stock/CPP al guardar, usando el almacén predeterminado.
- No ofrece **Liquidar mercancía** ni genera una liquidación adicional.
- Acepta artículos y conceptos; ambos se capitalizan al inventario con la cuenta global configurada.
- Al editar o anular se revierten y regeneran el asiento y el movimiento de stock, sin duplicarlos.

### 3.4 Liquidación de mercancía

Orígenes soportados:

1. Desde una factura de compra simple (`from-invoice`), solo cuando tiene artículos en GRNI.
2. Desde una orden de compra.
3. Liquidación independiente sin factura ni orden.

No se genera desde una compra con recepción (`mercancia`), porque ese documento ya aumentó el inventario.

Reglas:

- Cada liquidación tiene **un único almacén destino** (`goods_receipts.warehouse_id`).
- Número consecutivo: `RM000000001`.
- La liquidación conserva una instantánea de los datos del artículo al momento de crearse.
- Al confirmar se aplica el stock y se generan movimientos `entrada_recepcion`.
- Al eliminar o editar una liquidación confirmada se revierte el stock del almacén y se regeneran los movimientos.
- Si no se selecciona almacén, se usa el almacén predeterminado.
- La liquidación puede quedar vinculada a una orden de compra para mantener la trazabilidad.
- Asiento de la liquidación: debe a `INVENTARIO / INVENTORY` por el costo recibido y abona `COMPRAS / GRNI` por la base de la factura simple; la diferencia se capitaliza abonando la cuenta de gasto configurada. En una liquidación independiente con gastos, GRNI se abona solo por la mercancía y el resto abona la cuenta de gasto.
- La liquidación siempre se muestra en monto base: el ITBIS **no** forma parte del costo del inventario ni se muestra en el documento ni en la impresión.
- Antes de confirmar, el backend valida que el asiento de la liquidación esté cuadrado; la preventa del formulario permite revisarlo.

### 3.5 Factura de gasto

- Se asocia a una liquidación para costear la mercancía.
- El importe costeable es `base_amount + additional_costs`; el ITBIS no se prorratea al costo.
- El prorrateo es proporcional al total de cada línea de mercancía, con ajuste de redondeo en la última línea.
- Agregar, quitar o editar un gasto recalcula el CPP de la liquidación.
- La factura de gasto genera su propio asiento (gasto + crédito fiscal + CxP); la liquidación abona la cuenta de gasto al capitalizar el costo, por lo que el gasto no queda duplicado en el resultado.
- Cada factura de gasto puede pertenecer a una sola liquidación.

## 4. Inventario multi-almacén

### 4.1 Catálogo de almacenes

- `warehouses`: código, nombre, dirección, activo y predeterminado.
- Debe existir exactamente un almacén predeterminado.
- No se puede eliminar un almacén con liquidaciones, stock o movimientos asociados.
- No se puede eliminar el almacén predeterminado.

### 4.2 Stock y CPP por almacén

- `warehouse_stock` guarda `stock` y `cpp` por combinación almacén/artículo.
- `articles.stock` y `articles.cpp` son el **consolidado de compatibilidad** de todos los almacenes.
- El CPP consolidado se calcula como el valor total del inventario dividido entre el stock total:
  `CPP consolidado = Σ(stock_almacén × cpp_almacén) / Σ(stock_almacén)`.

### 4.3 Movimientos de almacén

- `inventory_movements` registra todas las variaciones de inventario.
- Tipos implementados:
  - `entrada_recepcion`: liquidación confirmada.
  - `saldo_inicial`: carga inicial o migración.
  - `salida_ajuste`: salida por merma, daño, consumo o ajuste negativo.
  - `transferencia_salida`: disminución de stock en el almacén origen.
  - `transferencia_entrada`: aumento de stock en el almacén destino.
- Campos principales: almacén, artículo, fecha, cantidad, costo unitario, costo total, documento origen y notas.
- Número consecutivo: `MOV000000001`.
- Las salidas y transferencias usan cantidades negativas en el movimiento de origen y positivas en el destino, siempre en unidades base, por lo que la suma de movimientos concilia con el stock.
- Al editar o eliminar una liquidación se eliminan sus movimientos y se regeneran si corresponde.

### 4.4 Migración desde el modelo anterior

- Se crea `ALM01` como almacén predeterminado si no existe ninguno.
- Las liquidaciones existentes se asignan al almacén predeterminado.
- El stock inicial por almacén se reconstruye desde las liquidaciones confirmadas.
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
- La factura de gasto se relaciona con la liquidación mediante `receipt_id`.
- La liquidación puede relacionarse con la orden de compra mediante `purchase_order_id`.

## 8. Rutas del frontend

| Ruta | Pantalla |
| :--- | :--- |
| `/compras/orden-compra` | Órdenes de compra |
| `/compras/facturas` | Facturas simples |
| `/compras/facturas-recepcion` | Facturas con recepción |
| `/compras/gastos` | Facturas de gasto |
| `/compras/proveedores` | Proveedores |
| `/inventario/recepciones` | Liquidación de mercancía |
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
| GET | `/api/goods-receipts?warehouse_id=` | Liquidaciones filtradas por almacén |
| POST | `/api/goods-receipts/from-invoice/:id` | Liquidación desde factura |
| POST | `/api/goods-receipts/from-purchase-order/:id` | Liquidación desde orden |
| POST | `/api/goods-receipts` | Liquidación independiente |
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
- Liquidación independiente y saldo inicial demo.

## 12. Alcance pendiente

- Asientos contables automáticos.

## 13. Flujo de ventas

El flujo comercial de ventas se compone de cinco pasos. Cada paso genera un documento con número consecutivo propio y conserva trazabilidad hacia el documento anterior y hacia el siguiente.

| Paso | Documento | Estado de entrada | Estado final | Impacto |
| :--- | :--- | :--- | :--- | :--- |
| 1. Inicio | Cotización de venta (`COT...`) | Borrador | Confirmada | Ninguno: solo precio, artículos/servicios y condiciones. |
| 2. Aprobación | Pedido de venta (`PED...`) | Borrador | Confirmada | Ninguno: el cliente acepta la cotización y confirma la solicitud. |
| 3. Entrega (opcional) | Despacho independiente (`DES...`) directo, desde el pedido o desde la factura | Borrador | Confirmada | Stock: descuento en unidades base al CPP del almacén y asiento de costo. Líneas de artículos sin precio, descuento ni ITBIS. |
| 4. Facturación | Factura simple (`VEN...`) o factura con despacho (`VEN...`) | Borrador | Emitida / Parcial / Pagada | Simple: solo reserva NCF y CxC. Con despacho: además descuenta stock y contabiliza costo en la misma factura, sin generar `DES...`. La factura vinculada a un `DES...` no genera un segundo asiento de costo. |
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

1. **Despacho independiente** (`/inventario/despachos`, `DES...`): documento de salida de mercancía que puede crearse directamente, desde un pedido o desde una factura simple. Sus líneas registran artículo y cantidades en UM base, sin precio de venta, descuento ni ITBIS. Al confirmar descuenta stock, genera un movimiento `salida_venta` con `source_type = 'sales_delivery'` y deja el registro contable interno del costo; ese costo no se muestra en el documento ni en la impresión.
2. **Factura con despacho** (`/ventas/facturas-despacho`, `sales_invoices.doc_type = 'entrega'`): es un único documento `VEN...`, sin `DES...`; la factura genera la salida de inventario (`source_type = 'sales_invoice'`) y contabiliza junto la venta/CxC y el costo/inventario.

Regla para evitar doble descuento o doble costo: la factura simple solo registra venta/CxC; el despacho independiente del mismo pedido descuenta al confirmar; la factura con despacho descuenta una sola vez desde la factura; una factura con `delivery_id` no vuelve a postear `POST_COGS` porque el despacho ya lo registró. Cotización y pedido nunca descuentan stock. No se puede anular un despacho mientras tenga una factura activa; al anular esa factura se anula el despacho, se revierte su costo y se limpian los enlaces en pedidos y facturas.

### 13.4 Factura de venta

- `sales_invoices.doc_type = 'factura'` → factura simple; `doc_type = 'entrega'` → factura con despacho.
- Al emitir se reserva NCF y se genera la CxC; en `doc_type = 'entrega'` además se consume stock y se contabiliza el costo. Solo el borrador es editable.
- Conserva `pedido_id`, `source_type`, `source_id`, `source_number`, `delivery_id` y `delivery_number` para la trazabilidad con cotización/pedido/despacho.
- Cuando llega desde un despacho, usa el cliente, almacén y líneas de ese documento y no contabiliza un segundo costo.
- La anulación con motivo revierte impactos, anula el despacho vinculado si existe y deja el documento en estado terminal (`Anulada`).

### 13.5 Pago recibido

- El cobro se registra en `/ventas/cobros/registrar` y se aplica a las facturas de la CxC.
- El saldo de la factura evoluciona `Emitida` → `Parcial` → `Pagada`; el cobro genera ingreso en caja o banco según el método de pago.

### 13.6 Estados y reglas comunes

- Estados de cotización, pedido y despacho: `Borrador` → `Confirmada` → `Anulada`.
- `confirmed_at` se registra al confirmar/autorizar; `voided_at` y `void_reason` se registran al anular. Ambos se muestran en el encabezado del documento.
- Anular requiere motivo y es un soft delete: `status = 'Anulada'`, `is_active = 0`, `deleted_at = NOW()`; se conserva el historial.
- Toda tabla nueva lleva `updated_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6)`.
- Ningún documento ni movimiento se elimina físicamente.
- La API conserva `total_cost` como dato interno para control y contabilidad; la interfaz del despacho no muestra costos.
- El listado y el detalle muestran documento vinculado, cantidades, unidades base, almacén y movimiento.
- Los movimientos se pueden filtrar por `source_type` y `source_id`, por ejemplo `sales_delivery` para el origen de un despacho.
- El detalle y la impresión siguen disponibles para despachos anulados, con la marca `ANULADA` y el motivo registrado.
- La impresión A4 del despacho incluye cliente, pedido, factura, almacén, movimiento, confirmación, líneas de cantidades, total de unidades base, contabilización y firmas; nunca muestra costo, precio, descuento ni impuestos.
- El servidor es la única fuente de verdad de totales, saldos, costos y movimientos de stock.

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
| GET | `/api/inventory/movements?source_type=sales_delivery&source_id=<id>` | Movimientos generados por un despacho |
| GET/POST | `/api/sales-invoices?doc_type=factura\|entrega` | Facturas simples o con despacho |
| PUT | `/api/sales-invoices/:id` | Editar borrador de factura |
| PUT | `/api/sales-invoices/:id/relationship` | Cambiar pedido/cotización relacionados y sincronizar inversas |
| POST | `/api/sales-invoices/:id/confirm` | Emitir factura (NCF, CxC, stock) |
| POST/DELETE | `/api/sales-invoices/:id/void` | Anular factura con motivo; revierte stock y asientos de la factura con despacho |

### 13.9 Estado de implementación y pendientes

- [x] Migración `sales_flow_migration.js` aplicada (`sales_flow_schema_v5`).
- [x] Endpoints de cotización, pedido y despacho con `confirm` y `void`.
- [x] Facturas con `doc_type`, trazabilidad de origen y filtro `?doc_type=`.
- [x] Regla anti doble descuento verificada: la factura simple solo registra venta/CxC; el despacho independiente del mismo pedido descuenta stock y contabiliza costo.
- [x] Anulación con motivo mediante `ReasonModal` en cotización, pedido, despacho y factura.
- [x] Búsqueda de artículos por código/nombre unificada con `OrdenCompra` en cotización, pedido, despacho y factura de venta.
- [x] Selector de cotización y pedido con el mismo orden de columnas de la factura: `Código`, `Producto`, U/M, Cantidad, Precio, Descuento, Impuesto y Total; botón `+ Agregar línea` sobre la tabla.
- [x] Despacho de mercancía movido al apartado de Inventario (`/inventario/despachos`).
- [x] `confirmed_at` agregado a cotización, pedido y despacho; se llena al confirmar y al crear con estado `Confirmada`.
- [x] Encabezado de cotización y pedido muestra creada, confirmada/autorizada y anulada con su motivo.
- [x] Cotización y pedido rediseñados con el patrón de `OrdenCompra.vue`: `stat-card`, buscador, tabla con `Ver`/`Imprimir`, formulario con panel lateral y detalle con resumen.
- [x] Impresión A4 de cotización y pedido con hora de impresión mediante `SaleDocumentPrint.vue`.
- [x] Edición de relaciones: pedido ↔ cotización y factura ↔ pedido/cotización, con validación de cliente/estado y sincronización inversa.
- [x] Separación contable verificada: factura simple solo registra venta; el despacho independiente del mismo pedido registra inventario/costo.
- [x] Factura con despacho verificada: un solo documento `VEN...`, sin `DES...`, con salida de inventario y dos asientos juntos (venta/CxC e inventario/costo).
- [x] Despacho rediseñado con acciones por estado, detalle editable, resumen de cantidades, documentos relacionados y plantilla A4 de impresión sin costo, precio, descuento ni impuestos.
- [x] Botón Editar limitado a borradores; al editar se conservan pedido/factura vinculados y solo se actualizan fecha, almacén, cliente libre, receptor, comentario y líneas.
- [x] Despacho independiente validado: cliente obligatorio, edición, confirmación, stock, movimiento y asiento interno de costo; listado sin costos visibles.
- [x] Doble costo evitado: una factura con `delivery_id` no genera `POST_COGS`; anular esa factura revierte el costo del despacho y limpia enlaces.
- [x] Anulación directa de despacho bloqueada si tiene factura activa; anulación directa sin factura revierte stock y asiento.
- [x] `npm run typecheck` y `npm run build` exitosos.
- [ ] Probar en navegador el recorrido completo de los cinco pasos con datos reales.
- [x] Reversión contable/CxC verificada al anular facturas emitidas: se anulan los asientos de la factura y, en factura con despacho, se revierte su stock y se genera movimiento `sales_invoice_void`.
- [x] Asientos por condición de pago verificados: al contado la factura carga CxC y el recibo carga banco/caja y cancela CxC; a crédito la factura deja CxC pendiente sin asiento de cobro.
- [x] Cuenta contable predeterminada de compras verificada: la cabecera de `factura`/`gasto` se guarda en `purchase_invoices.expense_account_id`, se aplica a líneas sin cuenta y al asiento; sin cabecera se usa `COMPRAS / EXPENSE`.
- [ ] Sustituir los rangos NCF demo por rangos reales de DGII.

### 13.10 Regla de selección de artículos en las líneas

- Toda línea de artículo muestra el `Código` en un campo readonly y usa `ArticleSearchInput`.
- El componente consulta `/api/articles/search?q=` por código o nombre, autoselecciona si el código coincide exactamente y con Enter intenta `/api/articles/code/:code` antes de volver a buscar.
- Al seleccionar, la línea queda con `code`, `purchase_name`/`name`, UM base, precio, impuesto y etiqueta `CODE - NAME`.
- Si se edita el texto después de seleccionar, se invalida la selección (`invalidateItem` / `clearArticleSelection`) para no guardar un artículo oculto bajo otro texto.
- La regla aplica a `OrdenCompra`, `CotizacionVenta`, `PedidoVenta`, `DespachoMercancia` y `FacturaVenta`; en ventas se implementa en `SaleDocumentLines.vue` y en la factura directamente.

### 13.11 Edición de documentos relacionados

- El resumen compacto “Documentos vinculados” se presenta en la cabecera del detalle de cotización, pedido, despacho y factura, con número/estado vacío y acciones “Ver”/“Crear”; el bloque completo “Documentos relacionados” se mantiene en la parte inferior con el estilo de `OrdenCompra.vue`.
- El pedido puede cambiar su cotización de origen desde el detalle o elegirla al crearse. El backend valida que la cotización esté activa, no anulada y pertenezca al mismo cliente.
- La factura puede cambiar su pedido y cotización de origen desde el detalle. Al elegir pedido, se propone automáticamente la cotización de ese pedido.
- Columnas de trazabilidad: `sales_quotes.order_id/order_number/invoice_id/invoice_number`, `sales_orders.quote_id/quote_number/invoice_id/invoice_number`, `sales_invoices.pedido_id/pedido_number/quote_id/quote_number/source_*`.
- Al reemplazar una relación se limpia la inversa anterior y se escribe la nueva; un documento anulado no permite cambiar relaciones.
- La cotización de una factura se guarda en `sales_invoices.quote_id` aunque la factura se origine en un pedido; `source_type` sigue indicando el documento que originó la emisión.

## 14. Producción y producto terminado

### 14.1 Alcance

- Ensamble simple tipo kit: una receta (BOM) de un solo nivel por producto terminado. Un producto terminado no puede ser componente de otra receta.
- El costo se calcula a costo real: materiales al CPP vigente al confirmar, más mano de obra y CIF capitalizados desde la orden.

### 14.2 Tipos de artículo (`articles.item_type`)

- `mercancia` (por defecto, comportamiento anterior), `materia_prima`, `producto_proceso` y `producto_terminado`.
- Solo los artículos `producto_terminado` pueden fabricarse; los demás pueden ser componentes.
- El tipo determina la subcuenta de inventario y de costo de venta asociada.

### 14.3 Cuentas contables

| Concepto | Cuenta |
| --- | --- |
| Inventario mercancía / materia prima | 1200 (o subcuenta por tipo) |
| Inventario materia prima (MP) | 1205 |
| Inventario producto en proceso (WIP) | 1207 |
| Inventario producto terminado (PT) | 1208 |
| Mano de obra aplicada | 5105 |
| CIF aplicado | 6105 |

- Los artículos `mercancia` siguen usando la cuenta 1200, sin cambio visible.
- La venta de un producto terminado acredita PT (1208) en lugar de 1200.

### 14.4 Flujo de una orden de producción

1. **Borrador**: se crea desde la receta activa del producto; los materiales se escalan por la cantidad a producir (sin afectar inventario).
2. **Confirmar**: consume los componentes del almacén al CPP vigente, calcula el costo de materiales y genera el asiento `POST_MATERIALS` (debe WIP 1207 / haber inventario por tipo).
3. **Agregar costos**: mano de obra y CIF como líneas de costo (opcional, borrador o confirmada).
4. **Finalizar**: suma materiales + mano de obra + CIF, recibe el producto terminado al costo unitario resultante (entra al CPP del PT), y genera el asiento `POST_FINISH` (debe PT 1208 / haber WIP 1207 y las cuentas de gasto capitalizadas).
5. **Anular**: permitido en borrador o confirmada. Si estaba confirmada devuelve los materiales al inventario y revierte el asiento; una orden terminada no se anula (usar ajuste de inventario).

### 14.5 Estados

`Borrador` → `Confirmada` → `Terminada`; desde borrador/confirmada se puede pasar a `Anulada` (soft delete, `is_active = 0`).

### 14.6 Rutas del frontend

- `/inventario/recetas` → `Recetas.vue` (lista y edición de BOM).
- `/inventario/produccion` → `OrdenProduccion.vue` (lista, creación, detalle con acciones, costos e impresión A4 vía `OrdenProduccionPrint.vue`).

### 14.7 Endpoints

- `GET/POST/PUT/DELETE /api/boms` (+ `/:id`).
- `GET /api/production-orders` (+ `/:id`) con filtros `status`, `article_id`, `from`, `to`, `q`.
- `POST /api/production-orders`, `PUT /api/production-orders/:id`.
- `POST /api/production-orders/:id/costs`, `/:id/confirm`, `/:id/finish`, `/:id/void`.

### 14.8 Estado de implementación

- [x] Migración `production_migration.js` (`production_module_v1`): tablas `boms`, `bom_lines`, `production_orders`, `production_order_materials`, `production_order_costs`; `articles.item_type`; cuentas 1205/1207/1208/5105/6105; roles de módulo.
- [x] Endpoints backend, guard de período y contabilidad por tipo (`POST_MATERIALS` / `POST_FINISH`, COGS por tipo).
- [x] Vistas `Recetas`, `OrdenProduccion` y `OrdenProduccionPrint`; selector de tipo en `Articulos`.
- [x] `npm run typecheck` y `npm run build` exitosos.
- [ ] Probar en navegador el recorrido completo (receta → orden → confirmar → costos → finalizar → imprimir) con datos reales.
