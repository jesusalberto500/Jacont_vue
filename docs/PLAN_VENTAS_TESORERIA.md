# Plan de Ventas + CxC/CxP + Tesorería (JACONT)

> **Estado:** FASES 1-6 COMPLETADAS y flujo comercial de 5 pasos incorporado (cotización → pedido → entrega → factura → cobro). Backend verificado y frontend construido (`npm run typecheck` / `npm run build`). Flujo de estados de facturas de venta (Borrador → Emitida/Parcial/Pagada, Anulada) implementado: solo Borrador es editable y eliminable; al emitir se reserva NCF, consume inventario y aplica pagos. El cierre de caja lista facturas cobradas en efectivo, permite selección parcial como respaldo y genera un depósito opcional al banco por todo el efectivo contado.
> Este documento registra la lista de tareas por sección con su definición y regla de negocio.
> Las migraciones `sales_treasury_migration.js` y `sales_flow_migration.js` ya están aplicadas; los ítems marcados se completaron y verificaron.

## Decisiones confirmadas

| Tema | Decisión |
|---|---|
| Comprobantes fiscales | NCF DGII completo (tipos + secuencias por tipo y sucursal). |
| Inventario en venta | Se descuenta al emitir la factura, valorizado al CPP del almacén. |
| Cuentas por cobrar | Crédito con límite, vencimientos y aging. |
| Caja | Varias cajas con apertura y cierre por turno. |
| Cuentas por pagar | CxP simétrico (pagos a proveedores con la misma tesorería). |
| Conciliación bancaria | Pendiente de confirmar (recomendado: importar CSV + match automático/manual). |
| Moneda | DOP. |
| Impuestos | Precio sin impuesto; ITBIS se suma (igual que compras). |

---

## 1. Configuración / Fiscal

| Estado | Ítem | Definición | Regla de negocio |
|---|---|---|---|
| [x] | Empresa | Datos fiscales del emisor (RNC, razón social, dirección). | Una sola fila activa; RNC obligatorio; se imprime en factura. |
| [x] | Sucursal | Unidad que emite comprobantes. | Toda factura/secuencia requiere sucursal; no se elimina con documentos. |
| [x] | Tipos de comprobante | Catálogo NCF (31, 32, 33, 34, 41, 43, 44, 45). | Código único; solo activos se emiten; dirección venta/compra. |
| [x] | Secuencias NCF | Rangos autorizados por tipo/sucursal. | Consumo correlativo con `FOR UPDATE`; no se reutiliza; bloqueo si agotado/vencido. |
| [x] | Métodos de pago | Formas de cobro/pago. | Efectivo afecta caja; transferencia/tarjeta/cheque afectan banco; crédito no mueve dinero. |
| [x] | `sale_price` artículo | Precio base de venta. | Editable en factura; se guarda snapshot; no negativo. |
| [x] | `payment_term` cliente | Días de crédito. | `due_date = fecha + plazo`; valor por defecto 30. |
| [x] | Comprobante del cliente | Tipo NCF preferido. | Debe existir y estar activo; se valida al facturar. |

---

## 2. Ventas

| Estado | Ítem | Definición | Regla de negocio |
|---|---|---|---|
| [x] | Factura de venta | Documento comercial/fiscal. | Inmutable tras emitir; anulación vía nota de crédito; totales recalculados en backend. |
| [x] | Ítems de factura | Líneas con snapshot. | Cantidad > 0; precio >= 0; impuesto de catálogo; guardar tasa, monto y CPP. |
| [x] | NCF | Identificador fiscal. | Obligatorio al emitir; único; correlativo por rango. |
| [x] | Venta contado | Pago total al emitir. | Suma de pagos = total; efectivo exige caja abierta; transferencia/tarjeta exigen banco. |
| [x] | Venta crédito | Pago diferido. | `has_credit=1`; saldo CxC + total <= `credit_limit`; vence según plazo. |
| [x] | Estados | Borrador, Emitida, Parcial, Pagada, Anulada. | Solo Borrador editable; emitidas no se eliminan. |
| [x] | Número interno | Correlativo del sistema. | Único y automático (ej. `VEN000000001`). |
| [x] | Impuestos | ITBIS por línea. | Precio sin impuesto; ITBIS se suma; snapshot de tasa. |
| [x] | Impresión | Representación de la factura. | Debe mostrar NCF, cliente, totales y condición de pago. |

---

## 3. Cuentas por Cobrar (CxC)

| Estado | Ítem | Definición | Regla de negocio |
|---|---|---|---|
| [x] | Recibo de ingreso | Documento de cobro. | Número único; debe aplicarse a facturas; no excede saldo. |
| [x] | Líneas de pago | Métodos combinados. | Suma de líneas = total del recibo; efectivo a caja, banco a cuenta. |
| [x] | Aplicaciones | Distribución a facturas. | Aplicado <= total recibo y <= saldo factura; actualiza estado. |
| [x] | `v_receivables` / aging | Saldo y antigüedad por factura. | Saldo = total - aplicado; tramos 0-30/31-60/61-90/90+. |
| [x] | Límite de crédito | Exposición del cliente. | Saldo CxC + nueva factura <= límite; validación en transacción. |

---

## 4. Cuentas por Pagar (CxP)

| Estado | Ítem | Definición | Regla de negocio |
|---|---|---|---|
| [x] | Pago a proveedor | Egreso de tesorería. | Aplica a facturas de compra; no excede saldo; genera movimiento caja/banco. |
| [x] | Aplicaciones | Distribución del pago. | Suma aplicada <= pago y <= saldo factura. |
| [x] | `v_payables` / aging | Saldo por factura de compra. | Saldo = total - pagado; vencimiento por plazo del proveedor. |
| [x] | `due_date/paid/balance` | Seguimiento de pago. | Actualizados en la misma transacción del pago. |

---

## 5. Caja

| Estado | Ítem | Definición | Regla de negocio |
|---|---|---|---|
| [x] | Caja | Punto físico de efectivo. | Debe estar activa; una sola sesión abierta por caja. |
| [x] | Sesión de caja | Turno con apertura/cierre. | Apertura con monto; cierre con arqueo; no admite movimientos cerrada. |
| [x] | Movimientos de caja | Entradas/salidas de efectivo. | Solo métodos de efectivo; siempre ligados a sesión abierta. |
| [x] | Facturas en efectivo del turno | Facturas cobradas en efectivo dentro de la sesión. | Se listan desde `cash_movements` + aplicaciones; suma debe coincidir con las ventas en efectivo registradas. |
| [x] | Cierre/arqueo | Conciliación física del turno. | Esperado = apertura + movimientos; diferencia permitida solo con nota; depósito opcional con el efectivo contado. |
| [x] | Depósito desde cierre | Depósito bancario del turno. | Se deposita todo el efectivo contado; enlaza las facturas seleccionadas (selección parcial permitida) en `bank_deposit_sales_invoices`. |

---

## 6. Bancos / Conciliación

| Estado | Ítem | Definición | Regla de negocio |
|---|---|---|---|
| [x] | Cuenta bancaria | Destino de fondos. | Número único; activa; moneda DOP. |
| [x] | Depósito | Ingreso al banco. | Monto > 0; origen cierre/cobro/manual; requiere referencia; el de cierre usa el efectivo contado y enlaza facturas seleccionadas. |
| [x] | Transacción bancaria | Línea del estado de cuenta. | Única por `external_id`; no editable tras conciliar. |
| [x] | Match | Emparejamiento banco-sistema. | 1 transacción a 1 pago/depósito; monto igual (+-tolerancia); sin doble match. |
| [x] | Conciliación | Cierre por periodo. | Saldo libro vs extracto; diferencia justificada; periodo cerrado no se reabre sin permiso. |

---

## 7. Inventario

| Estado | Ítem | Definición | Regla de negocio |
|---|---|---|---|
| [x] | `consumeWarehouseStock` | Descuento por venta. | Stock >= cantidad; valora al CPP; bloquea negativos; no altera CPP. |
| [x] | Movimiento `salida_venta` | Trazabilidad del consumo. | Cantidad/costo negativos; `source_type='sales_invoice'`; no se edita manual. |
| [x] | Reversa por anulación/nota de crédito | Reingreso de mercancía. | Reingresa al costo original del snapshot, no al CPP actual. |

---

## 8. Base de datos / Migraciones

| Estado | Ítem | Definición | Regla de negocio |
|---|---|---|---|
| [x] | Migración | Script de esquema. | Idempotente, no destructiva, marcador en `schema_migrations`. |
| [x] | FKs / índices / únicos | Integridad y rendimiento. | `RESTRICT` en documentos, `CASCADE` en líneas; únicos en NCF/recibos y enlace depósito-factura. |
| [x] | `bank_deposit_sales_invoices` | Trazabilidad depósito-facturas. | Enlaza el depósito de cierre con las facturas en efectivo seleccionadas y su monto. |
| [x] | Seeds | Datos iniciales. | `INSERT IGNORE`; no sobrescribe datos reales; demo claramente marcado. |

---

## 9. Backend

| Estado | Ítem | Definición | Regla de negocio |
|---|---|---|---|
| [x] | Validación | Controles en servidor. | No confiar en frontend; recalcular totales. |
| [x] | Transacciones | Unidad atómica. | `beginTransaction/commit/rollback` en toda operación multi-tabla. |
| [x] | Endpoints | API REST. | 400 para reglas de negocio, 404 no encontrado; NCF reservado una sola vez. |
| [x] | Dashboard | Resumen agregado. | Solo lectura; no bloquea operaciones. |

---

## 10. Frontend

| Estado | Ítem | Definición | Regla de negocio |
|---|---|---|---|
| [x] | Rutas / menú | Navegación por módulos. | Agrupadas; activar Tesorería; acceso a configuración. |
| [x] | Vistas | Pantallas de operación. | Reutilizar componentes; validar antes de enviar; mostrar error del backend. |
| [x] | Tipos | Contratos TypeScript. | Reflejar la API; sin `any` en módulos nuevos. |
| [x] | Verificación | Control de calidad. | `npm run typecheck` y `npm run build` antes de entregar. |

---

## 11. Fases

| Estado | Fase | Definición | Regla de negocio |
|---|---|---|---|
| [x] | F0 | Base: migraciones, catálogos, tipos, configuración. | Debe completarse antes de facturar. |
| [x] | F1 | Factura contado + NCF + inventario + pago. | No se avanza a crédito sin F1 estable. |
| [x] | F2 | CxC + recibos + aging + límite. | Requiere F1. |
| [x] | F3 | Caja + cierre + depósito. | Necesaria para efectivo; puede iniciar mínima en F1. |
| [x] | F4 | Bancos + conciliación. | Requiere F1-F3. |
| [x] | F5 | CxP simétrico. | Reutiliza tesorería de F3/F4. |
| [x] | F6 | Notas de crédito/devoluciones/reportes. | NCF 34; reversa inventario y CxC. |

---

## 13. Flujo de ventas (cotización → pedido → entrega → factura → cobro)

| Estado | Ítem | Definición | Regla de negocio |
|---|---|---|---|
| [x] | Cotización de venta | `COT...`: precio, artículos/servicios y condiciones. | Borrador → Confirmada → Anulada; sin impacto en stock ni CxC; totales recalculados en backend. |
| [x] | Pedido de venta | `PED...`: aceptación y confirmación del cliente. | Se crea desde cotización con `quote_id`; no mueve stock ni CxC. |
| [x] | Entrega | Despacho `DES...` o factura con despacho (`doc_type='entrega'`). | Despacho descuenta al confirmar; factura con despacho descuenta al emitir; nunca doble salida. |
| [x] | Factura de venta | Simple (`factura`) o con despacho (`entrega`). | NCF, CxC y stock al emitir; `source_*` y `pedido_id` para trazabilidad. |
| [x] | Pago recibido | Cobro aplicado a facturas de CxC. | Saldo `Emitida` → `Parcial` → `Pagada`; ingreso en caja o banco. |
| [x] | Numeración | `COT` / `PED` / `DES` con `documentNumber(prefix, id)`. | Correlativo por ID, único, conservado al editar. |
| [x] | Soft delete | `is_active = 0`, `deleted_at = NOW()`, `status = 'Anulada'`. | Anular exige motivo; ningún documento ni movimiento se borra físicamente. |
| [x] | Auditoría | `updated_at TIMESTAMP(6)` en todas las tablas nuevas. | Se actualiza en cada modificación; las vistas lo toman de la tabla base. |
| [x] | Líneas de artículos | Búsqueda idéntica a la orden de compra. | `Código` readonly, `/articles/search`, Enter a `/articles/code/:code` e invalidación al editar; selector con columnas de factura en cotización y pedido. |
| [x] | Apartados del menú | Un documento por módulo. | Cotización, pedido y factura en Ventas; despacho de mercancía en Inventario (`/inventario/despachos`). |
| [x] | Trazabilidad de estado | `confirmed_at`, `voided_at`, `void_reason`. | Se registran en backend y se muestran en el encabezado de cotización y pedido; el pedido incluye bloque de autorización. |
| [x] | Diseño y impresión | Cotización y pedido con patrón de orden de compra. | Lista con estadísticas, búsqueda y `Ver`/`Imprimir`; detalle con resumen lateral e impresión A4 con hora de impresión. |
| [x] | Relaciones editables | Pedido ↔ cotización y factura ↔ pedido/cotización. | `PUT /sales-orders/:id/relationship` y `PUT /sales-invoices/:id/relationship`; valida cliente/estado y sincroniza columnas inversas. El resumen/edición de vinculados está en la cabecera del detalle y el listado completo permanece abajo con estilo de orden de compra. |

Detalle técnico y checklist de validación: `FLUJOS_NEGOCIO.md` (sección 13).

Pendiente de validación final:

- [ ] Recorrido completo en navegador: cotización → pedido → despacho → factura → cobro.
- [ ] Reversión contable/CxC al anular facturas emitidas.
- [ ] Rangos NCF reales de DGII.

## 14. Decisiones pendientes

| Estado | Tema | Definición | Regla / recomendación |
|---|---|---|---|
| [x] | Conciliación bancaria | Método de emparejamiento. | Implementado: importar CSV + match automático/manual. |
| [x] | Inicio de implementación | Autorización para ejecutar. | Aprobar Fase 0 + Fase 1. |
| [x] | Rangos NCF demo | Datos de prueba. | Solo para testing; reemplazar por rangos reales de DGII. |

---

## Notas de alcance

- Este documento es únicamente de planificación; no ejecuta cambios.
- La implementación se realizará por fases una vez aprobado el inicio.
- Los cambios previstos incluyen un módulo de migración nuevo (`sales_treasury_migration.js`), endpoints de ventas/tesorería y vistas Vue, sin modificar los flujos existentes hasta la aprobación.
