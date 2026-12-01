# Plan de Contabilidad (JACONT)

> **Estado:** bases operativas **COMPLETADAS**; **F1-F5 contables implementadas**: migración NIIF/NIC + RD, plan de cuentas, períodos, reglas, cuentas por módulo, asientos con idempotencia/reversión, integración automática de ventas/compras/tesorería manual y reportes financieros. Siguen pendientes F6 (roles/permisos), comisiones/intereses bancarios, ajustes de conciliación y salidas/transferencias de inventario. Los ítems marcados con `[x]` ya están implementados y verificados; los `[ ]` son trabajo pendiente.
> Alcance elegido: **módulo contable completo**.
> Referencia: `REQUERIMIENTOS.md:182` marca “Asientos contables automáticos” como pendiente y `REQUERIMIENTOS.md:186` lo define como próximo paso. `FLUJOS_NEGOCIO.md:265-267` confirma el alcance pendiente.

## Leyenda

| Marca | Significado |
|---|---|
| `[x]` | Ya existe en el sistema (base operativa o control ya implementado). |
| `[ ]` | Pendiente de implementar dentro del módulo contable. |

---

## Decisiones confirmadas

| Tema | Decisión |
|---|---|
| Alcance | Módulo contable completo, no solo asientos automáticos. |
| Marco contable | NIIF/NIC, con clasificación de cuentas por activo, pasivo, patrimonio, ingreso, costo y gasto, y sección de estado financiero. |
| Contexto RD | Configuración fiscal de República Dominicana (`country = DO`), moneda DOP e ITBIS como crédito fiscal/por pagar. |
| Cuentas por módulo | Cada módulo (ventas, compras, inventario, cobros, pagos, tesorería, cierre) tiene roles configurables con cuenta contable predeterminada editable. |
| Moneda | DOP. |
| Impuesto | ITBIS por línea, con snapshot de tasa en el documento. |
| Comprobantes | NCF DGII: tipos, secuencias por tipo/sucursal y NCF 34 para notas de crédito. |
| Contabilización | Se contabiliza al confirmar/emitir/aplicar; el borrador no genera asiento. |
| Anulación | Nunca borra: crea asiento de reversión con motivo y trazabilidad. |
| Períodos | Un asiento solo puede grabarse en un período abierto. |
| Soft delete | Todo cambio de estado usa `is_active=0`, `deleted_at`, `void_reason`, `voided_at`; ningún registro se elimina físicamente. |
| Auditoría | Toda tabla nueva incluye `created_at` y `updated_at TIMESTAMP(6) ... ON UPDATE CURRENT_TIMESTAMP(6)`. |

---

## 0. Bases operativas ya existentes

| Estado | Ítem | Definición | Regla de negocio / referencia |
|---|---|---|---|
| [x] | Configuración fiscal | Empresa, sucursales, comprobantes, secuencias NCF, métodos de pago e impuestos. | `index.js:133-156`, `index.js:1135-1476`, `migrations/sales_treasury_migration.js:76-142`. |
| [x] | Factura de venta | Factura simple y con despacho; NCF, CxC e inventario al emitir. | `index.js:4152-4754`; UI en `src/views/ventas/FacturaVenta.vue`. |
| [x] | Flujo comercial | Cotización → pedido → despacho/factura → cobro. | `migrations/sales_flow_migration.js:106-289`; `FLUJOS_NEGOCIO.md` sección 13. |
| [x] | CxC | Facturas con saldo, recibos de ingreso, aplicaciones y aging. | `migrations/sales_treasury_migration.js:277-402`, `541-565`; `index.js:5905-6427`. |
| [x] | CxP | Facturas de compra con saldo, pagos a proveedor, aplicaciones y aging. | `sales_treasury_migration.js:404-438`, `567-595`; `index.js:6429-6833`. |
| [x] | Caja | Cajas, sesiones, movimientos, cierre/arqueo y depósito desde cierre. | `index.js:5554-5815`, `6839-6922`. |
| [x] | Bancos | Cuentas, depósitos, transacciones, match y conciliación. | `index.js:5823-5900`, `6923-7823`. |
| [x] | Notas de crédito | NCF 34, reversa de inventario y ajuste de CxC. | `index.js:7829-8089`. |
| [x] | Inventario valorizado | Stock por almacén, CPP, movimientos y consumo por venta. | `index.js:742-821`, `946-973`, `integrity_migration.js:92-115`. |
| [x] | Transacciones backend | `beginTransaction/commit/rollback` en operaciones multi-tabla. | Patrón en `index.js`, por ejemplo pagos y facturación. |
| [x] | Migraciones idempotentes | `schema_migrations`, `CREATE TABLE IF NOT EXISTS`, columnas/índices/FK condicionales. | `migrations/sales_treasury_migration.js:21-75`, `sales_flow_migration.js:22-324`. |
| [x] | Frontend base | Rutas, menú, vistas y tipos de ventas/compras/tesorería. | `src/router/index.ts:5-233`, `src/App.vue:101-166`, `src/types/index.ts:1-1029`. |
| [x] | Componentes reutilizables | `PageHeader`, `EmptyState`, `StatusBadge`, `ReasonModal`, formularios de líneas. | `src/components/`. |
| [x] | Validación de calidad | `npm run typecheck` y `npm run build` ya usados en el proyecto. | `package.json:6-10`. |

---

## 1. Base de datos contable

| Estado | Ítem | Definición | Regla de negocio |
|---|---|---|---|
| [x] | Migración `accounting_migration.js` | Script idempotente y no destructivo. | Marcador en `schema_migrations`; registrada en `index.js` y ejecutada correctamente. |
| [x] | `accounting_accounts` | Plan de cuentas. | Código único, tipo NIIF, `niif_category`, `statement_section`, naturaleza, padre, nivel, `is_postable`, `is_active`. |
| [x] | `cost_centers` | Centros de costo. | Código único activo, nombre, sucursal opcional, `is_active`. |
| [x] | `accounting_periods` | Períodos fiscales. | Rango sin solape, estado `Abierto/Cerrado`, apertura/cierre por API; semilla de 12 meses del año actual. |
| [x] | `journal_entries` | Cabecera de asientos. | Número correlativo, fecha, período, origen, estado `Borrador/Contabilizado/Anulado`, motivo de anulación. |
| [x] | `journal_entry_lines` | Partidas débito/crébito. | Una cuenta por línea, centro de costo opcional, validación de balance con tolerancia 0.01. |
| [x] | `accounting_posting_rules` | Mapeo por evento. | 40 reglas semilla por evento/rol y cuentas activas/posteables. |
| [x] | `accounting_module_accounts` | Cuentas predeterminadas por módulo. | 27 asignaciones editables para VENTAS, COMPRAS, INVENTARIO, COBROS, PAGOS, TESORERIA y CIERRE; incluye `COMPRAS.GRNI` (recepción en tránsito). |
| [x] | `accounting_source_posts` | Control de idempotencia. | Único por `source_type + source_id + operation`; evita duplicar asientos por documento. |
| [x] | `accounting_reversals` | Trazabilidad de reversiones. | Asiento original, asiento reverso y motivo. |
| [x] | `accounting_settings` | Configuración general. | `framework = NIIF/NIC`, `country = DO`, moneda DOP, habilitación, prefijo y cuentas por defecto. |
| [x] | Reportes base | Saldo por cuenta y movimientos. | `GET /api/accounting/reports/trial-balance` calcula débito, crédito y saldo según naturaleza; `journal`, `ledger`, `statement` y `cash-flow` disponibles. |

---

## 2. Plan de cuentas y configuración

| Estado | Ítem | Definición | Regla de negocio |
|---|---|---|---|
| [x] | Catálogo de cuentas | Alta, edición, búsqueda y desactivación. | No se elimina físicamente; código único; alta y edición se hacen en la misma fila de la tabla en `PlanCuentas.vue`, sin panel, modal ni desplazamiento. Falta bloqueo de ciclo en cuenta padre. |
| [ ] | Estructura jerárquica | Cuentas padre/hijo y niveles. | Una cuenta hija no puede tener distinta naturaleza que su padre sin excepción controlada. |
| [x] | Centros de costo | Alta, edición y desactivación. | API disponible; se usan en partidas y reportes. Falta UI dedicada. |
| [x] | Períodos | Apertura, cierre y bloqueo. | No se puede contabilizar fuera de un período abierto; cierre API valida borradores pendientes. |
| [x] | Mapeos contables | Reglas por evento y cuentas por módulo. | 40 reglas y 27 asignaciones editables desde `CuentasPorModulo.vue`. |
| [x] | Plan de cuentas inicial | Semilla dominicana/NIIF/NIC/ITBIS. | `INSERT IGNORE`; no sobrescribe datos reales; incluye CxC, CxP, banco, caja, ingresos, gastos, inventario, COGS, ITBIS. |
| [x] | Feature flag | Habilitación del módulo. | `accounting_settings.enabled = 0` por defecto; la contabilización manual y automática se omite sin romper el documento operativo hasta habilitarlo. |

---

## 3. Motor de contabilización

| Estado | Ítem | Definición | Regla de negocio |
|---|---|---|---|
| [x] | Servicio `createJournalEntry` | Crea asiento desde un documento o manualmente. | `accounting.js` recibe fecha, origen, referencia y líneas; valida y graba en la misma transacción del documento mediante helpers `post*Accounting`. |
| [x] | Validación de balance | Suma débito = suma crédito. | No se graba un asiento descuadrado; tolerancia 0.01 por redondeo. Probado con error esperado. |
| [x] | Validación de período | Período abierto. | `resolvePeriod()` bloquea la contabilización en períodos no abiertos. |
| [x] | Idempotencia | Un documento = un asiento por operación. | `accounting_source_posts` con `UNIQUE`; reintentos no duplican partidas. |
| [x] | Reversión | Anular genera asiento compensatorio. | `voidJournalEntry()` invierte débito/crébito, exige motivo y crea `accounting_reversals`. |
| [x] | Recontabilización | Edición de documentos contabilizados. | Revierte el asiento anterior y crea una nueva versión (`POST_REV:*`); nunca sobrescribe silenciosamente. |
| [x] | Auditoría contable | Cuándo se contabilizó/anuló. | `created_at`, `updated_at`, `posted_at`, `voided_at`, `void_reason`; usuario pendiente de autenticación. |

---

## 4. Integración por documento

| Estado | Documento / evento | Asiento esperado | Regla de negocio |
|---|---|---|---|
| [x] | Factura de venta al emitir | Cr Ingreso + ITBIS por pagar; Dr CxC a crédito. El efecto caja/banco se genera en el recibo de cobro. | Solo al emitir/confirmar; usa `sales_invoices.id` como origen. |
| [x] | Factura de venta con despacho | Dr COGS / Cr Inventario por CPP consumido. | Si la factura consume stock se contabiliza con ella; si el stock sale en el despacho, `sales_deliveries.id` genera el asiento de costo. |
| [x] | Anulación de factura emitida | Reversión del asiento de venta y de los cobros vinculados. | El asiento de costo por despacho se reversa al anular el despacho. |
| [x] | Cobro CxC | Dr Caja/Banco, Cr CxC. | Por recibo, por cobros de factura y por aplicación; editar recibo revierte y vuelve a contabilizar. |
| [x] | Nota de crédito | Dr Devoluciones + ITBIS por pagar, Cr CxC; si devuelve stock, Dr Inventario / Cr COGS. | NCF 34; usa `credit_notes.id` como origen. |
| [x] | Factura de compra | Dr Recepción en tránsito/Gasto + Crédito fiscal ITBIS, Cr CxP. | Distingue `doc_type` mercancía/gasto/simple; usa `purchase_invoices.id` como origen. |
| [x] | Liquidación de mercancía | Dr Inventario, Cr Recepción en tránsito; diferencias a Gasto. | Los gastos de la liquidación capitalizan CPP; el ITBIS no entra al inventario ni se muestra en la liquidación, que siempre usa monto base. Impresión A4 detallada con artículos, gastos, costos y asiento validado (`RecepcionMercanciaPrint.vue`); validación de `RM000000011`: `ASI000000040`, debe/haber `96,053.98`, inventario `96,053.98`, GRNI `90,820.00`, gasto capitalizado `5,233.98`, `fuente_unica_activa=OK`. |
| [x] | Pago a proveedor | Dr CxP, Cr Caja/Banco. | Por pago, edición y batch; cada comprobante PAG es un origen. |
| [x] | Movimiento de caja manual | Ingreso: Dr Caja / Cr Ingreso. Egreso: Dr Gasto / Cr Caja. | Solo endpoint manual; no duplica cobros/pagos ya contabilizados. |
| [x] | Depósito bancario | Dr Banco, Cr Caja. | Depósito manual con `bank_deposits.id` como origen. |
| [ ] | Comisiones/intereses bancarios | Dr Gasto bancario, Cr Banco. | Requiere mapeo configurable y comprobante de soporte. |
| [ ] | Conciliación bancaria | Asientos de ajuste solo para diferencias justificadas. | No contabiliza el match en sí; contabiliza comisiones, intereses o ajustes. |
| [ ] | Salidas/transferencias de inventario | Dr Gasto/Costo o Dr almacén destino, Cr Inventario. | Usa COGS/CPP y las líneas de `inventory_movements`. |

---

## 5. Asientos manuales

| Estado | Ítem | Definición | Regla de negocio |
|---|---|---|---|
| [x] | Lista de asientos | Borrador, contabilizado y anulado. | Filtros por fecha y estado en `AsientosContables.vue`; API admite también origen/número. |
| [x] | Formulario de asiento | Encabezado + líneas débito/crébito. | Debe cuadrar antes de guardar; UI en `AsientosContables.vue`. |
| [x] | Contabilizar | Pasa de `Borrador` a `Contabilizado`. | Asigna número y período; bloquea edición posterior. |
| [x] | Anular asiento | Crea reversión. | Exige motivo y conserva el original. |
| [x] | Movimientos contables | Libro unificado de movimientos por documento y asientos manuales. | `MovimientosContables.vue` + `GET /api/accounting/movements`; filtros por origen, tipo de documento, cuenta, estado y fecha; **Abrir documento** lleva directo al documento con `?open=`/`?ver=` según el módulo; botón para generar movimientos pendientes de documentos ya creados. |
| [ ] | Impresión A4 | Asiento contabilizado. | Muestra número, fecha, cuenta, código, débito, crédito, origen y totales. |

---

## 6. Libros y reportes

| Estado | Reporte | Definición | Regla de negocio |
|---|---|---|---|
| [x] | Libro diario | Asientos contabilizados por fecha/período. | Endpoint `GET /api/accounting/reports/journal`; vista unificada en `ReportesContables.vue`. |
| [x] | Registro unificado de movimientos | Líneas contables de documentos y asientos manuales. | Endpoint `GET /api/accounting/movements` con `origin`, `source_type`, `account_id`, `status`, `q`, `from`/`to`; vista `MovimientosContables.vue`; backfill con `POST /api/accounting/rebuild-postings`. |
| [x] | Mayor general | Movimientos por cuenta. | Endpoint `GET /api/accounting/reports/ledger`; vista en `ReportesContables.vue`; falta saldo inicial. |
| [x] | Mayor por cuenta | Detalle de una cuenta. | Filtro `account_id` disponible en el endpoint de mayor. |
| [x] | Balance de comprobación | Suma de saldos por cuenta. | Endpoint `GET /api/accounting/reports/trial-balance`; filtros `from`/`to`; corregido para excluir líneas de asientos no contabilizados. |
| [x] | Estado de resultados | Ingresos, costos y gastos del período. | `GET /api/accounting/reports/statement?statement=results`, basado en `statement_section = results`. |
| [x] | Balance general | Activo, pasivo y patrimonio. | `GET /api/accounting/reports/statement?statement=balance`, basado en `statement_section = balance/equity`. |
| [x] | Flujo de efectivo | Movimientos netos de caja y banco. | `GET /api/accounting/reports/cash-flow`, usando las cuentas de caja/banco de `accounting_settings`. |
| [ ] | Auxiliares vs GL | CxC, CxP, caja, banco e inventario. | Saldo auxiliar debe coincidir con cuenta de control. |
| [ ] | Documentos sin contabilizar | Panel de control. | Lista documentos emitidos/aplicados sin `accounting_source_posts`. |
| [ ] | Dashboard contable | Indicadores de saldo y resultados. | Solo lectura; reutiliza el patrón de dashboard existente. |

---

## 7. Backend API

| Estado | Endpoint | Definición | Regla de negocio |
|---|---|---|---|
| [x] | `GET/POST/PUT /api/accounting/accounts` | Plan de cuentas. | Soft delete para desactivar; valida código, naturaleza y NIIF. |
| [x] | `GET/POST/PUT /api/accounting/cost-centers` | Centros de costo. | Código único activo. |
| [x] | `GET/POST/PUT /api/accounting/periods` | Períodos. | No solapa fechas; endpoints `close` y `reopen`. |
| [x] | `GET/POST/PUT /api/accounting/rules` | Reglas de mapeo por evento. | Cuenta existe, activa y posteable. |
| [x] | `GET/PUT /api/accounting/module-accounts` | Cuentas predeterminadas por módulo. | Permite cambiar la cuenta de VENTAS, COMPRAS, INVENTARIO, COBROS, PAGOS, TESORERIA y CIERRE. |
| [x] | `GET/POST /api/accounting/journal-entries` | Asientos. | Guarda borrador o contabiliza según `status`. |
| [x] | `POST /api/accounting/journal-entries/:id/post` | Contabilizar. | Valida balance, módulo habilitado y período abierto. |
| [x] | `POST /api/accounting/journal-entries/:id/void` | Anular. | Exige motivo; crea reversión. |
| [x] | `GET /api/accounting/movements` | Movimientos contables unificados. | Líneas con origen automático/manual, cuenta, documento, estado y filtros `origin`, `source_type`, `account_id`, `status`, `q`, `from`/`to`. |
| [x] | `POST /api/accounting/rebuild-postings` | Generar asientos pendientes de documentos existentes. | Recorre facturas, despachos, notas de crédito, liquidaciones, cobros, pagos, caja y depósitos; activa contabilidad solo dentro de la transacción, reutiliza `accounting_source_posts` y restaura `enabled` original. |
| [x] | `GET /api/accounting/source-postings` | Estado contable por documento. | Consulta idempotencia y número de asiento. |
| [x] | `GET /api/accounting/reports/*` | Reportes. | `journal`, `trial-balance`, `ledger`, `statement` y `cash-flow` con filtros `from`/`to`/`account_id`. |

---

## 8. Frontend

| Estado | Ítem | Definición | Regla de negocio |
|---|---|---|---|
| [x] | Tipos TypeScript | `AccountingAccount`, `AccountingModuleAccount`, `AccountingPeriod`, `JournalEntry`, `JournalEntryLine`, `AccountingSettings`. | Agregados en `src/types/index.ts` con `typecheck` OK. |
| [x] | Rutas | `/contabilidad`, `/contabilidad/plan-cuentas`, `/cuentas-por-modulo`, `/asientos`, `/movimientos`, `/reportes`. | Agregadas en `src/router/index.ts`. |
| [x] | Menú | Grupo “Contabilidad”. | Agregado en `src/App.vue`, entre Tesorería y Configuración. |
| [x] | `AccountSelect.vue` | Selector de cuentas posteables. | En `src/components/accounting/AccountSelect.vue`. |
| [x] | Líneas de asiento | Partidas débito/crébito. | Implementadas dentro de `AsientosContables.vue`; falta extraer a componente propio. |
| [ ] | `JournalEntryPrint.vue` | Impresión A4. | Patrón de `SaleDocumentPrint.vue`. |
| [ ] | Extensión de `StatusBadge.vue` | Estados contables. | Verificar colores para `Borrador`, `Contabilizado`, `Anulado`, `Pendiente`. |
| [x] | `PlanCuentas.vue` | Catálogo de cuentas NIIF/NIC. | Alta, edición en la misma fila, búsqueda, activar/desactivar. |
| [ ] | `CentrosCosto.vue` | Catálogo de centros. | Falta UI dedicada; API disponible. |
| [ ] | `Periodos.vue` | Cierre de períodos. | Falta UI dedicada; API disponible. |
| [x] | `CuentasPorModulo.vue` | Cuentas predeterminadas por módulo. | Cambia la cuenta contable de cada rol de VENTAS, COMPRAS, INVENTARIO, COBROS, PAGOS, TESORERIA y CIERRE. |
| [x] | `AsientosContables.vue` | Lista/forma/detalle de asientos. | Crear borrador, ver, contabilizar y anular con reversión; abre un asiento desde `?entry=ID`. |
| [x] | `MovimientosContables.vue` | Movimientos por documento y asientos manuales. | Filtros por origen, tipo de documento, cuenta, estado y fecha; abre el asiento y navega al documento origen. |
| [x] | `ReportesContables.vue` | Libros y reportes. | Vista unificada con filtros por fecha y tipo: diario, mayor, balance de comprobación, estados y flujo de efectivo. |
| [ ] | Impresión/exportación financiera | Estados financieros. | Falta impresión A4 y exportación siguiendo el patrón de reportes de banca. |
| [x] | Bloque “Estado contable” | En documentos existentes. | Pestaña **Asiento contable** junto a **Documentos relacionados** en facturas, cobros, pagos, notas, liquidaciones, despachos, cotizaciones, pedidos, órdenes, caja y bancos; muestra líneas, totales, balance y enlaces al asiento y a movimientos (`DocumentRelationsTabs.vue` + `DocumentAccountingTab.vue`). |

---

## 9. Seguridad, auditoría y calidad

| Estado | Ítem | Definición | Regla de negocio |
|---|---|---|---|
| [ ] | Autenticación y roles | Usuario, roles y permisos. | `REQUERIMIENTOS.md:187` lo marca pendiente; requerido para cerrar períodos y anular asientos. |
| [ ] | Permisos contables | Ver, contabilizar, anular, cerrar período. | Un mismo usuario no debería poder crear y autorizar sin control, si el negocio lo exige. |
| [ ] | No borrado físico | Revisión de endpoints nuevos. | Seguir `AGENTS.md:3-14`; los DELETE actuales de catálogos deben auditarse por separado. |
| [x] | Pruebas de asiento balanceado | Caso positivo y negativo. | Error esperado: `El asiento no cuadra: débito 100.00, crédito 90.00`. |
| [x] | Prueba de idempotencia | Doble llamada al mismo evento. | Implementada con `UNIQUE` en `accounting_source_posts`; validada en la matriz de 9 eventos. |
| [x] | Prueba de reversión | Anular documento contabilizado. | Implementada en `voidJournalEntry()`; smoke previo contabilizó, anuló y restauró `enabled=0`. |
| [x] | Prueba de período cerrado | Contabilizar fuera de período. | `resolvePeriod(..., requireOpen = true)` bloquea con error claro. |
| [x] | Prueba de reportes | Diario, mayor, balance, estados y flujo. | Endpoints responden; asiento smoke contabilizado/reversado verificó `trial_rows=2` y restauración de `enabled=0`. |
| [x] | Validación de movimientos por documento | Factura venta, nota de crédito, costo despacho, factura compra mercancía, entrada almacén, cobro, pago, caja y depósito. | `ACCOUNTING_POSTING_VALIDATION_OK tests=9 balanced=9 expected_ok=9 enabled_restored=0`; ejecutado en transacción con rollback, sin dejar datos. |
| [x] | Corrección de consultas de costo | `credit_note_items` y `goods_receipt_items` no tienen columna `is_active`. | Consultas corregidas en `accounting.js` y cubiertas por la validación de nota de crédito y entrada de almacén. |
| [x] | Generación de movimientos de documentos existentes | Backfill contable de documentos creados con `enabled=0`. | `POST /api/accounting/rebuild-postings`: `created=25`, `skipped=3`, `errors=0`, `enabled_restored=0`; segunda llamada `created=0`, `reused=25`, sin duplicar asientos; libro quedó en `all=70`. Los 3 omitidos son `goods_receipt` 14/16 sin factura de mercancía vinculada y `customer_payment` 9 sin método caja/banco. |
| [x] | Verificación final F1-F5 | `node --check index.js`, `node --check accounting.js`, `node --check accounting_migration.js`, `npm run typecheck`, `npm run build`, migración, smoke API y matriz de asientos. | Ejecutados correctamente tras la fase F5. |

Matriz validada de generación de movimientos. Todas las cuentas se resuelven desde `accounting_module_accounts` por `module_code + role` mediante `resolveModuleAccount()` (`accounting.js:47`); no hay códigos contables fijos en los helpers:

| Documento origen | `source_type` | Movimiento contable validado |
|---|---|---|
| Factura de venta | `sales_invoice` | Debe CxC; haber ingresos e ITBIS por pagar; si consume stock, debe costo de ventas y haber inventario. |
| Nota de crédito | `credit_note` | Debe devoluciones e ITBIS; haber CxC; si devuelve stock, debe inventario y haber costo de ventas. |
| Despacho de venta | `sales_delivery` | Debe costo de ventas por despacho; haber inventario. |
| Factura de compra de mercancía | `purchase_invoice` | Debe recepción en tránsito y crédito fiscal ITBIS; haber CxP. |
| Liquidación de almacén | `goods_receipt` | Debe inventario; haber recepción en tránsito; diferencia a gastos cuando aplica. |
| Recibo de cobro | `customer_payment` | Debe caja/banco; haber CxC. |
| Pago a proveedor | `supplier_payment` | Debe CxP; haber caja/banco. |
| Movimiento de caja | `cash_movement` | Ingreso: debe caja, haber ingresos. Egreso: debe gastos, haber caja. |
| Depósito bancario | `bank_deposit` | Debe banco; haber caja. |

---

## 10. Fases de implementación

| Estado | Fase | Definición | Regla de negocio |
|---|---|---|---|
| [x] | F0 base | Catálogos fiscales, ventas, compras, CxC/CxP, caja, bancos e inventario. | Ya implementada; base indispensable para contabilizar. |
| [x] | F1 contable | Migración, plan de cuentas, períodos, asientos, mapeos y cuentas por módulo. | Implementada y validada; incluye NIIF/NIC + RD. |
| [x] | F2 ventas | Factura emitir/anular, cobros, notas de crédito y COGS por despacho. | Cubre CxC, ITBIS, COGS y reversión. |
| [x] | F3 compras | Factura de compra, liquidaciones, gastos y pagos. | Evita duplicar inventario/CPP mediante `COMPRAS.GRNI`. |
| [x] | F4 tesorería manual | Movimientos de caja y depósitos bancarios manuales. | No duplica cobros/pagos ya contabilizados; comisiones/intereses y ajustes de conciliación siguen en F6. |
| [x] | F5 libros/reportes | Libro diario, mayor, balances, estados y flujo de efectivo. | Vista unificada `ReportesContables.vue`. |
| [ ] | F6 control | Roles, comisiones/intereses, ajustes de conciliación, cierre de períodos y auditoría. | Requiere F1-F5; cierre bloquea nuevos movimientos. |

---

## 11. Checklist de ejecución

- [x] Confirmar que el sistema no tiene módulo contable actualmente.
- [x] Confirmar que ventas, CxC/CxP, caja, bancos e inventario ya están implementados.
- [x] Definir alcance como módulo contable completo.
- [x] Crear migración contable NIIF/NIC + RD y ejecutarla.
- [x] Implementar plan de cuentas, centros de costo y períodos.
- [x] Implementar motor de asientos con idempotencia y reversión.
- [x] Crear cuentas predeterminadas configurables por módulo.
- [x] Integrar ventas, compras y tesorería manual.
- [x] Crear vistas, rutas, menú y tipos del frontend inicial.
- [x] Ajustar alta/edición de cuentas en la misma fila del catálogo, sin panel, modal ni desplazamiento.
- [x] Crear libros y estados financieros.
- [x] Crear libro unificado de movimientos por documento y asientos manuales.
- [x] Generar movimientos contables de documentos ya creados sin duplicar asientos y restaurando `enabled=0`.
- [ ] Agregar roles/permisos, comisiones bancarias y cierre de períodos.
- [x] Ejecutar pruebas y validación final de F1-F5.

---

## Referencias

- Backend: `C:\Users\jesusa\Documents\PruebaHermes\jacont_backend\index.js`.
- Migraciones: `C:\Users\jesusa\Documents\PruebaHermes\jacont_backend\migrations\`.
- Frontend: `C:\Users\jesusa\Documents\programa\jacont_vue\src\`.
- Estado pendiente: `REQUERIMIENTOS.md:182`, `REQUERIMIENTOS.md:186`, `FLUJOS_NEGOCIO.md:265-267`.
- Plan anterior relacionado: `docs/PLAN_VENTAS_TESORERIA.md`.

> Nota: los ítems `[x]` de la sección 0 y F0 son bases ya existentes; F1-F5 están implementados y validados. Los `[ ]` restantes son control de acceso, comisiones/intereses bancarios, ajustes de conciliación, auxiliares vs GL, impresión/exportación y movimientos de inventario.
