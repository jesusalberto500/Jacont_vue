<template>
  <div>
    <PageHeader
      :eyebrow="view === 'list' ? 'Ventas' : 'Pedido de venta'"
      :title="headerTitle"
      :subtitle="headerSubtitle"
    >
      <template #actions>
        <button v-if="view === 'list'" type="button" class="btn btn-accent" @click="openCreate">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          Nuevo pedido
        </button>
        <template v-else>
          <button type="button" class="btn btn-secondary" @click="backToList">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Volver
          </button>
          <button v-if="view === 'details'" type="button" class="btn btn-secondary" @click="openPrint(selectedOrder)">Imprimir</button>
          <button v-if="view === 'create'" type="button" class="btn btn-secondary" :disabled="saving" @click="saveDraft">Guardar borrador</button>
          <button v-if="view === 'create'" type="submit" form="order-form" class="btn btn-primary" :disabled="saving">
            {{ saving ? 'Guardando…' : editingId ? 'Guardar cambios' : 'Guardar y confirmar' }}
          </button>
          <button v-if="view === 'details' && selectedOrder && selectedOrder.status === 'Borrador'" type="button" class="btn btn-primary" @click="editSelected">Editar pedido</button>
          <button v-if="view === 'details' && selectedOrder && selectedOrder.status === 'Borrador'" type="button" class="btn btn-accent" :disabled="authorizing" @click="authorizeSelected">
            {{ authorizing ? 'Autorizando…' : 'Autorizar' }}
          </button>
          <button v-if="view === 'details' && selectedOrder && selectedOrder.status !== 'Anulada'" type="button" class="btn btn-primary" @click="createInvoice(false)">Crear factura</button>
          <button v-if="view === 'details' && selectedOrder && selectedOrder.status !== 'Anulada'" type="button" class="btn btn-accent" @click="createInvoice(true)">Crear factura con despacho</button>
          <button v-if="view === 'details' && selectedOrder && !selectedOrder.invoice_id && selectedOrder.status !== 'Anulada'" type="button" class="btn btn-secondary" @click="createDelivery">Crear despacho</button>
          <button v-if="view === 'details' && selectedOrder?.invoice_id" type="button" class="btn btn-secondary" @click="viewInvoice">Ver factura</button>
          <button v-if="view === 'details' && selectedOrder?.delivery_id" type="button" class="btn btn-secondary" @click="viewDelivery">Ver despacho</button>
        </template>
      </template>
    </PageHeader>

    <template v-if="view === 'list'">
      <section class="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div class="stat-card">
          <div>
            <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Pedidos</p>
            <p class="mt-1 text-2xl font-bold text-[#273e50]">{{ filteredOrders.length }}</p>
          </div>
          <span class="rounded-lg bg-blue-50 p-2 text-blue-600">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </span>
        </div>
        <div class="stat-card">
          <div>
            <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Por facturar</p>
            <p class="mt-1 text-2xl font-bold text-amber-600">{{ orders.filter((order) => !order.invoice_id && order.status !== 'Anulada').length }}</p>
          </div>
          <span class="rounded-lg bg-amber-50 p-2 text-amber-600">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </span>
        </div>
        <div class="stat-card">
          <div>
            <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Total pedido</p>
            <p class="mt-1 text-2xl font-bold text-[#273e50]">{{ money(ordersTotal) }}</p>
          </div>
          <span class="rounded-lg bg-emerald-50 p-2 text-emerald-600">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1" />
            </svg>
          </span>
        </div>
      </section>

      <section class="card overflow-hidden">
        <div class="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div class="relative w-full sm:max-w-xs">
            <svg xmlns="http://www.w3.org/2000/svg" class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input v-model="listSearch" type="search" class="input pl-9" placeholder="Buscar por número o cliente…" />
          </div>
          <div class="flex items-center gap-2">
            <label class="sr-only" for="order-status">Estado</label>
            <select id="order-status" v-model="statusFilter" class="select w-full sm:w-44">
              <option value="">Todos los estados</option>
              <option v-for="status in statuses" :key="status" :value="status">{{ status }}</option>
            </select>
            <button type="button" class="icon-btn" title="Recargar" @click="loadOrders">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </button>
          </div>
        </div>
        <div class="overflow-x-auto">
          <table class="table-base min-w-[860px]">
            <thead>
              <tr>
                <th>Pedido #</th>
                <th>Origen</th>
                <th>Cliente</th>
                <th class="text-right">Líneas</th>
                <th>Fecha entrega</th>
                <th class="text-right">Total</th>
                <th>Estado</th>
                <th class="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="loading"><td colspan="8" class="empty-row">Cargando pedidos…</td></tr>
              <tr v-else-if="!filteredOrders.length">
                <td colspan="8" class="p-0">
                  <EmptyState title="No hay pedidos" description="Crea un pedido directamente o conviértelo desde una cotización." action-label="Nuevo pedido" @action="openCreate" />
                </td>
              </tr>
              <template v-else>
                <tr v-for="order in filteredOrders" :key="order.id">
                  <td><button type="button" class="font-bold text-[#273e50] hover:text-[#00b3a0]" @click="viewDetails(order)">{{ documentNumber(order) }}</button></td>
                  <td class="text-xs text-slate-500">{{ order.quote_number || (order.quote_id ? `#${order.quote_id}` : 'Directo') }}</td>
                  <td>{{ order.customer_name || '—' }}</td>
                  <td class="text-right text-slate-600">{{ order.item_count ?? order.items?.length ?? '—' }}</td>
                  <td>{{ order.delivery_date ? formatDate(order.delivery_date) : '—' }}</td>
                  <td class="text-right font-semibold text-slate-800">{{ money(order.total) }}</td>
                  <td><StatusBadge :status="order.status" /></td>
                  <td>
                    <div class="flex justify-end gap-1">
                      <button type="button" class="btn btn-ghost btn-sm" @click="viewDetails(order)">Ver</button>
                      <button type="button" class="btn btn-ghost btn-sm" @click="openPrint(order)">Imprimir</button>
                      <button v-if="order.status === 'Borrador'" type="button" class="btn btn-ghost btn-sm" @click="openEdit(order)">Editar</button>
                      <button v-if="order.status !== 'Anulada'" type="button" class="btn btn-ghost btn-sm !text-[#00b3a0]" @click="createInvoiceFor(order, false)">
                        {{ order.invoice_id ? 'Ver factura' : 'Facturar' }}
                      </button>
                    </div>
                  </td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>
      </section>
    </template>

    <template v-else-if="view === 'create'">
      <form id="order-form" class="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]" @submit.prevent="handleSubmit">
        <div class="space-y-5">
          <section class="card-padded">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h2 class="section-title">Datos del pedido</h2>
              <span class="status-badge status-badge-warning">{{ editingId ? 'Edición' : 'Borrador' }}</span>
            </div>
            <div class="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              <div class="md:col-span-2">
                <label class="label" for="order-customer">Cliente</label>
                <select id="order-customer" v-model.number="form.customerId" class="select" required>
                  <option :value="0" disabled>Seleccione un cliente</option>
                  <option v-for="customer in customers" :key="customer.id" :value="customer.id">{{ customer.name }}{{ customer.rnc ? ` · ${customer.rnc}` : '' }}</option>
                </select>
              </div>
              <div>
                <label class="label" for="order-quote">Cotización de origen</label>
                <select id="order-quote" class="select" :value="sourceQuote?.id || ''" @change="onQuoteSourceChange">
                  <option value="">Pedido directo</option>
                  <option v-for="quote in quotes" :key="quote.id" :value="quote.id">{{ quote.internal_number || `COT-${String(quote.id).padStart(6, '0')}` }} · {{ quote.customer_name || '—' }}</option>
                </select>
              </div>
              <div><label class="label" for="order-date">Fecha</label><input id="order-date" v-model="form.date" type="date" class="input" required /></div>
              <div><label class="label" for="order-delivery">Fecha de entrega</label><input id="order-delivery" v-model="form.deliveryDate" type="date" class="input" /></div>
              <div>
                <label class="label" for="order-branch">Sucursal</label>
                <select id="order-branch" v-model.number="form.branchId" class="select">
                  <option v-for="branch in activeBranches" :key="branch.id" :value="branch.id">{{ branch.code }} · {{ branch.name }}</option>
                </select>
              </div>
              <div>
                <label class="label" for="order-warehouse">Almacén</label>
                <select id="order-warehouse" v-model.number="form.warehouseId" class="select">
                  <option v-for="warehouse in activeWarehouses" :key="warehouse.id" :value="warehouse.id">{{ warehouse.code }} · {{ warehouse.name }}</option>
                </select>
              </div>
              <div class="md:col-span-2 xl:col-span-3">
                <label class="label" for="order-notes">Comentario</label>
                <input id="order-notes" v-model="form.notes" class="input" placeholder="Opcional" />
              </div>
            </div>
            <p v-if="sourceLabel" class="mt-3 text-xs font-medium text-teal-700">Origen: {{ sourceLabel }}</p>
          </section>

          <section class="card-padded">
            <h2 class="section-title">Artículos pedidos</h2>
            <div class="mt-4"><SaleDocumentLines v-model="form.items" mode="comercial" :warehouse-id="form.warehouseId" /></div>
            <p v-if="formError" class="mt-3 text-sm font-medium text-rose-600">{{ formError }}</p>
          </section>
        </div>

        <aside class="space-y-5">
          <section class="card-padded xl:sticky xl:top-24">
            <h3 class="section-title">Resumen</h3>
            <dl class="mt-4 space-y-2 text-sm">
              <div class="flex justify-between"><dt class="text-slate-500">Líneas</dt><dd class="font-semibold">{{ form.items.length }}</dd></div>
              <div class="flex justify-between"><dt class="text-slate-500">Subtotal</dt><dd class="font-semibold">{{ money(totals.subtotal) }}</dd></div>
              <div class="flex justify-between"><dt class="text-slate-500">Descuento</dt><dd class="font-semibold">{{ money(totals.discountTotal) }}</dd></div>
              <div class="flex justify-between"><dt class="text-slate-500">ITBIS</dt><dd class="font-semibold">{{ money(totals.taxTotal) }}</dd></div>
              <div class="flex justify-between border-t border-slate-200 pt-2"><dt class="font-semibold text-slate-700">Total</dt><dd class="text-lg font-bold text-[#273e50]">{{ money(totals.total) }}</dd></div>
            </dl>
          </section>
          <section class="card-padded">
            <h3 class="section-title">Autorización</h3>
            <p class="mt-3 text-xs leading-relaxed text-slate-500">La fecha de autorización se registra al confirmar el pedido y se muestra en el detalle y en la impresión.</p>
          </section>
        </aside>
      </form>
    </template>

    <template v-else-if="view === 'details' && selectedOrder">
      <div class="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div class="space-y-5">
          <section class="card-padded">
            <div class="mb-5 flex items-center justify-between">
              <h2 class="section-title">Datos generales</h2>
              <span class="text-sm font-bold text-[#273e50]">{{ documentNumber(selectedOrder) }}</span>
            </div>
            <div class="grid gap-4 md:grid-cols-3">
              <div class="md:col-span-1">
                <label class="label">Cliente</label>
                <input class="input bg-slate-50" :value="selectedOrder.customer_name || '—'" readonly />
              </div>
              <div>
                <label class="label">Fecha</label>
                <input class="input bg-slate-50" :value="formatDate(selectedOrder.date)" readonly />
              </div>
              <div>
                <label class="label">Estado</label>
                <input class="input bg-slate-50" :value="selectedOrder.status" readonly />
              </div>
              <div>
                <label class="label">Cotización origen</label>
                <input class="input bg-slate-50" :value="selectedOrder.quote_number || (selectedOrder.quote_id ? `#${selectedOrder.quote_id}` : '—')" readonly />
              </div>
              <div>
                <label class="label">Entrega</label>
                <input class="input bg-slate-50" :value="selectedOrder.delivery_date ? formatDate(selectedOrder.delivery_date) : '—'" readonly />
              </div>
              <div>
                <label class="label">Líneas</label>
                <input class="input bg-slate-50" :value="selectedOrder.item_count ?? selectedOrder.items?.length ?? '—'" readonly />
              </div>
              <div>
                <label class="label">Factura</label>
                <input class="input bg-slate-50" :value="selectedOrder.invoice_number || (selectedOrder.invoice_id ? `#${selectedOrder.invoice_id}` : '—')" readonly />
              </div>
              <div>
                <label class="label">Despacho</label>
                <input class="input bg-slate-50" :value="selectedOrder.delivery_number || (selectedOrder.delivery_id ? `#${selectedOrder.delivery_id}` : '—')" readonly />
              </div>
              <div>
                <label class="label">Sucursal / almacén</label>
                <input class="input bg-slate-50" :value="`${selectedOrder.branch_id || '—'} · ${selectedOrder.warehouse_id || '—'}`" readonly />
              </div>
            </div>
            <div class="mt-5 overflow-hidden rounded-xl border border-slate-100">
              <div class="border-b border-slate-200 bg-slate-50 px-4 py-2">
                <p class="text-xs font-bold uppercase tracking-wider text-slate-500">Información de autorización</p>
              </div>
              <div class="grid gap-4 p-4 text-xs sm:grid-cols-3">
                <div>
                  <p class="text-slate-400">Creada</p>
                  <p class="font-semibold text-slate-700">{{ formatDateTime(selectedOrder.created_at) }}</p>
                </div>
                <div>
                  <p class="text-slate-400">Autorizada / confirmada</p>
                  <p class="font-semibold" :class="selectedOrder.confirmed_at ? 'text-emerald-700' : 'text-slate-700'">{{ formatDateTime(selectedOrder.confirmed_at) }}</p>
                </div>
                <div>
                  <p class="text-slate-400">Anulada</p>
                  <p class="font-semibold" :class="selectedOrder.voided_at ? 'text-rose-600' : 'text-slate-700'">{{ formatDateTime(selectedOrder.voided_at) }}</p>
                  <p v-if="selectedOrder.void_reason" class="mt-1 text-[11px] text-rose-600">Motivo: {{ selectedOrder.void_reason }}</p>
                </div>
              </div>
            </div>
            <div class="mt-5 border-t border-slate-200 pt-4">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <h3 class="section-title">Documento relacionado</h3>
                <span class="text-[11px] text-slate-400">Cotización de origen</span>
              </div>
              <div class="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
                <div>
                  <label class="label" for="order-relation-quote">Cotización</label>
                  <select id="order-relation-quote" v-model.number="relationQuoteId" class="select" :disabled="selectedOrder.status === 'Anulada' || relationSaving">
                    <option :value="0">Sin cotización</option>
                    <option v-for="quote in selectableQuotes" :key="quote.id" :value="quote.id">
                      {{ quote.internal_number || `COT-${String(quote.id).padStart(6, '0')}` }} · {{ quote.customer_name || '—' }}
                    </option>
                  </select>
                </div>
                <div class="flex items-end">
                  <button type="button" class="btn btn-primary w-full sm:w-auto" :disabled="selectedOrder.status === 'Anulada' || relationSaving" @click="saveQuoteRelation">
                    {{ relationSaving ? 'Guardando…' : 'Guardar relación' }}
                  </button>
                </div>
              </div>
              <p class="mt-2 text-[11px] text-slate-400">Solo se pueden relacionar cotizaciones activas del mismo cliente. El cambio se refleja en la cotización y en el pedido.</p>
            </div>
          </section>

          <section class="card overflow-hidden">
            <div class="border-b border-slate-200 p-4"><h2 class="section-title">Artículos</h2></div>
            <div class="overflow-x-auto">
              <table class="table-base">
                <thead><tr><th>Código</th><th>Artículo</th><th>U/M</th><th class="text-right">Cantidad</th><th class="text-right">Precio</th><th class="text-right">Total</th></tr></thead>
                <tbody>
                  <tr v-for="item in selectedOrder.items || []" :key="item.id || 0">
                    <td class="font-mono text-xs">{{ item.code || '—' }}</td>
                    <td>{{ item.name || '—' }}</td>
                    <td>{{ item.uom || '—' }}</td>
                    <td class="text-right">{{ formatQty(item.qty) }}</td>
                    <td class="text-right">{{ money(item.unit_price) }}</td>
                    <td class="text-right font-semibold">{{ money(item.total_line) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <DocumentRelationsTabs
            :source-number="documentNumber(selectedOrder)"
            subtitle="Cotización de origen, facturas y despachos generados desde este pedido."
          >
            <div class="mt-4 grid gap-5 lg:grid-cols-3">
              <div>
                <div class="flex items-center justify-between">
                  <p class="text-xs font-bold uppercase tracking-wider text-slate-400">Cotización</p>
                  <button v-if="selectedOrder.quote_id" type="button" class="btn btn-secondary btn-sm" @click="goToQuote(selectedOrder.quote_id)">Ver</button>
                </div>
                <div class="mt-2 rounded-lg border border-slate-200 px-4 py-3 text-sm">
                  <p class="font-medium text-slate-700">{{ selectedOrder.quote_number || (selectedOrder.quote_id ? `#${selectedOrder.quote_id}` : 'Sin cotización') }}</p>
                  <p class="mt-0.5 text-xs text-slate-400">Documento de origen del pedido</p>
                </div>
              </div>
              <div>
                <div class="flex items-center justify-between">
                  <p class="text-xs font-bold uppercase tracking-wider text-slate-400">Facturas de venta</p>
                  <button v-if="!selectedOrder.invoice_id && selectedOrder.status !== 'Anulada'" type="button" class="btn btn-accent btn-sm" @click="createInvoice(false)">+ Crear</button>
                </div>
                <div class="mt-2 space-y-2">
                  <div v-if="selectedOrder.invoice_id" class="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-4 py-3">
                    <div>
                      <p class="text-sm font-medium text-slate-700">Factura · {{ selectedOrder.invoice_number || `#${selectedOrder.invoice_id}` }}</p>
                      <p class="mt-0.5 text-xs text-slate-400">Generada desde este pedido</p>
                    </div>
                    <button type="button" class="btn btn-secondary btn-sm shrink-0" @click="viewInvoice">Ver</button>
                  </div>
                  <p v-else class="text-xs text-slate-400">Aún no hay facturas relacionadas con este pedido.</p>
                </div>
              </div>
              <div>
                <div class="flex items-center justify-between">
                  <p class="text-xs font-bold uppercase tracking-wider text-slate-400">Despachos</p>
                  <button v-if="!selectedOrder.delivery_id && !selectedOrder.invoice_id && selectedOrder.status !== 'Anulada'" type="button" class="btn btn-accent btn-sm" @click="createDelivery">+ Crear</button>
                </div>
                <div class="mt-2 space-y-2">
                  <div v-if="selectedOrder.delivery_id" class="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-4 py-3">
                    <div>
                      <p class="text-sm font-medium text-slate-700">Despacho · {{ selectedOrder.delivery_number || `#${selectedOrder.delivery_id}` }}</p>
                      <p class="mt-0.5 text-xs text-slate-400">Generado desde este pedido</p>
                    </div>
                    <button type="button" class="btn btn-secondary btn-sm shrink-0" @click="viewDelivery">Ver</button>
                  </div>
                  <p v-else class="text-xs text-slate-400">Aún no hay despachos relacionados con este pedido.</p>
                </div>
              </div>
            </div>
          </DocumentRelationsTabs>
        </div>

        <aside class="space-y-5">
          <section class="card-padded xl:sticky xl:top-24">
            <h3 class="section-title">Resumen</h3>
            <dl class="mt-4 space-y-2 text-sm">
              <div class="flex justify-between"><dt class="text-slate-500">Subtotal</dt><dd class="font-semibold">{{ money(selectedOrder.subtotal) }}</dd></div>
              <div class="flex justify-between"><dt class="text-slate-500">Descuento</dt><dd class="font-semibold">{{ money(selectedOrder.discount_total) }}</dd></div>
              <div class="flex justify-between"><dt class="text-slate-500">ITBIS</dt><dd class="font-semibold">{{ money(selectedOrder.tax_total) }}</dd></div>
              <div class="flex justify-between border-t border-slate-200 pt-2"><dt class="font-semibold text-slate-700">Total</dt><dd class="text-lg font-bold text-[#273e50]">{{ money(selectedOrder.total) }}</dd></div>
            </dl>
            <button type="button" class="btn btn-secondary btn-sm mt-4 w-full" @click="openPrint(selectedOrder)">Imprimir / PDF</button>
          </section>
          <section class="card-padded">
            <h3 class="section-title">Trazabilidad</h3>
            <dl class="mt-3 space-y-2 text-xs text-slate-500">
              <div class="flex justify-between"><dt>ID</dt><dd>#{{ selectedOrder.id }}</dd></div>
              <div class="flex justify-between"><dt>Estado</dt><dd>{{ selectedOrder.status }}</dd></div>
              <div class="flex justify-between"><dt>Origen</dt><dd>{{ selectedOrder.quote_number || 'Directo' }}</dd></div>
            </dl>
          </section>
        </aside>
      </div>
    </template>

    <ReasonModal
      :open="!!voidTarget"
      title="Anular pedido"
      :message="`Se anulará el pedido ${voidTarget ? documentNumber(voidTarget) : ''}.`"
      confirm-label="Anular pedido"
      :busy="voiding"
      @cancel="voidTarget = null"
      @confirm="confirmVoid"
    />

    <SaleDocumentPrint
      kind="order"
      :open="printOpen"
      :data="printData"
      @close="printOpen = false"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { api } from '../../services/api';
import { notify } from '../../composables/useToast';
import type { Branch, Customer, SaleDocumentLineForm, SaleOrder, SaleQuote, Warehouse } from '../../types';
import PageHeader from '../../components/PageHeader.vue';
import EmptyState from '../../components/EmptyState.vue';
import StatusBadge from '../../components/StatusBadge.vue';
import SaleDocumentLines from '../../components/SaleDocumentLines.vue';
import ReasonModal from '../../components/ReasonModal.vue';
import DocumentRelationsTabs from '../../components/accounting/DocumentRelationsTabs.vue';
import SaleDocumentPrint, { type SaleDocumentPrintData } from './SaleDocumentPrint.vue';

const route = useRoute();
const router = useRouter();

const loading = ref(false);
const saving = ref(false);
const listSearch = ref('');
const statusFilter = ref('');
const orders = ref<SaleOrder[]>([]);
const quotes = ref<SaleQuote[]>([]);
const customers = ref<Customer[]>([]);
const branches = ref<Branch[]>([]);
const warehouses = ref<Warehouse[]>([]);
const selectedOrder = ref<SaleOrder | null>(null);
const sourceQuote = ref<SaleQuote | null>(null);
const view = ref<'list' | 'create' | 'details'>('list');
const editingId = ref<number | null>(null);
const formError = ref('');
const voidTarget = ref<SaleOrder | null>(null);
const voiding = ref(false);
const relationQuoteId = ref(0);
const relationSaving = ref(false);
const authorizing = ref(false);
const printOpen = ref(false);
const printData = ref<SaleDocumentPrintData | null>(null);
let lineKey = 1;
const form = ref(createForm());

const statuses = computed(() => Array.from(new Set(orders.value.map((order) => order.status).filter(Boolean))));
const filteredOrders = computed(() => {
  const term = listSearch.value.trim().toLowerCase();
  return orders.value.filter((order) =>
    (!statusFilter.value || order.status === statusFilter.value)
    && (!term || `${documentNumber(order)} ${order.customer_name || ''}`.toLowerCase().includes(term))
  );
});
const ordersTotal = computed(() => round2(orders.value.reduce((total, order) => total + Number(order.total || 0), 0)));
const activeBranches = computed(() => branches.value.filter((branch) => Number(branch.is_active) === 1));
const activeWarehouses = computed(() => warehouses.value.filter((warehouse) => Number(warehouse.is_active) === 1));
const totals = computed(() => {
  const subtotal = round2(form.value.items.reduce((total, item) => total + Number(item.qty || 0) * Number(item.unit_price || 0), 0));
  const discountTotal = round2(form.value.items.reduce((total, item) => total + Number(item.discount_amount || 0), 0));
  const taxTotal = round2(form.value.items.reduce((total, item) => total + (Number(item.qty || 0) * Number(item.unit_price || 0) - Number(item.discount_amount || 0)) * Number(item.tax_rate || 0) / 100, 0));
  return { subtotal, discountTotal, taxTotal, total: round2(subtotal - discountTotal + taxTotal) };
});
const sourceLabel = computed(() => (sourceQuote.value ? `Cotización ${sourceQuote.value.internal_number || `#${sourceQuote.value.id}`}` : ''));
const selectableQuotes = computed(() => {
  const customerId = Number(selectedOrder.value?.customer_id || 0);
  const currentId = Number(selectedOrder.value?.quote_id || 0);
  return quotes.value.filter((quote) =>
    Number(quote.customer_id) === customerId
    && (quote.status !== 'Anulada' || Number(quote.id) === currentId)
  );
});
const headerTitle = computed(() => (view.value === 'list' ? 'Pedidos de venta' : view.value === 'create' ? (editingId.value ? 'Editar pedido' : 'Nuevo pedido') : documentNumber(selectedOrder.value)));
const headerSubtitle = computed(() => (view.value === 'list' ? 'Pedidos listos para facturar y despachar.' : view.value === 'create' ? 'Define cliente, entrega y artículos.' : 'Detalle del pedido y documentos generados.'));

function today() {
  return new Date().toISOString().slice(0, 10);
}

function emptyLine(): SaleDocumentLineForm {
  return { key: lineKey++, search: '', article_id: null, code: '', name: '', uom: '', base_uom: '', conversion_factor: 1, base_unit_price: 0, qty: 1, unit_price: 0, discount_amount: 0, tax_id: null, tax_name: '', tax_rate: 0 };
}

function createForm() {
  return {
    customerId: 0,
    date: today(),
    deliveryDate: '',
    branchId: 0,
    warehouseId: 0,
    notes: '',
    items: [emptyLine()] as SaleDocumentLineForm[]
  };
}

function documentNumber(order: SaleOrder | null) {
  return order?.internal_number || (order ? `PED-${String(order.id).padStart(6, '0')}` : '—');
}

function round2(value: number) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function money(value: any) {
  return `$${Number(value || 0).toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatDate(value?: string | null) {
  return value ? String(value).slice(0, 10) : '—';
}

function formatDateTime(value?: string | null) {
  if (!value) return '—';
  const raw = String(value);
  const date = new Date(raw.includes('T') ? raw : raw.replace(' ', 'T'));
  if (Number.isNaN(date.getTime())) return raw;
  return date.toLocaleString('es-DO', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function formatQty(value: any) {
  return Number(value || 0).toLocaleString('es-DO', { maximumFractionDigits: 4 });
}

async function openPrint(order: SaleOrder | null) {
  if (!order) return;
  let detail = order as SaleOrder & Record<string, any>;
  try {
    if (!detail.items?.length) detail = await api.get(`/sales-orders/${detail.id}`) as SaleOrder;
  } catch (error: any) {
    notify(error.message || 'No se pudo cargar el pedido para imprimir', 'error');
    return;
  }
  const items = detail.items || [];
  printData.value = {
    number: documentNumber(detail),
    status: detail.status,
    date: detail.date,
    validUntil: detail.delivery_date,
    sourceNumber: detail.quote_number || null,
    customerName: detail.customer_name || null,
    customerRnc: detail.customer_rnc || null,
    customerContact: detail.customer_contact || null,
    customerPhone: detail.customer_phone || null,
    customerEmail: detail.customer_email || null,
    customerAddress: detail.customer_address || null,
    items: items.map((item: any) => ({
      code: item.code,
      name: item.name,
      uom: item.uom || item.base_uom,
      base_uom: item.base_uom,
      conversion_factor: item.conversion_factor,
      qty: item.qty,
      price: item.unit_price,
      discount: item.discount_amount,
      taxName: item.tax_name,
      taxRate: item.tax_rate,
      taxAmount: Number(item.qty || 0) * Number(item.unit_price || 0) * Number(item.tax_rate || 0) / 100,
      totalLine: item.total_line ?? (Number(item.qty || 0) * Number(item.unit_price || 0) - Number(item.discount_amount || 0))
    })),
    subtotal: detail.subtotal,
    discountTotal: detail.discount_total,
    taxTotal: detail.tax_total,
    total: detail.total,
    notes: detail.notes,
    createdAt: detail.created_at,
    confirmedAt: detail.confirmed_at,
    voidedAt: detail.voided_at,
    generatedAt: new Date()
  };
  printOpen.value = true;
}

async function saveQuoteRelation() {
  if (!selectedOrder.value) return;
  relationSaving.value = true;
  try {
    const updated = await api.put(`/sales-orders/${selectedOrder.value.id}/relationship`, {
      quote_id: relationQuoteId.value || null
    }) as SaleOrder;
    selectedOrder.value = updated;
    relationQuoteId.value = Number(updated.quote_id || 0);
    const index = orders.value.findIndex((order) => order.id === updated.id);
    if (index >= 0) orders.value[index] = { ...orders.value[index], ...updated };
    await loadOrders();
    notify('Relación con cotización actualizada', 'success');
  } catch (error: any) {
    notify(error.message || 'No se pudo actualizar la relación', 'error');
  } finally {
    relationSaving.value = false;
  }
}

function payload(status: string) {
  return {
    customer_id: form.value.customerId,
    date: form.value.date,
    delivery_date: form.value.deliveryDate || null,
    branch_id: form.value.branchId || null,
    warehouse_id: form.value.warehouseId || null,
    quote_id: sourceQuote.value?.id || null,
    notes: form.value.notes || null,
    status,
    items: form.value.items
      .filter((item) => item.article_id)
      .map((item) => ({
        article_id: item.article_id,
        code: item.code,
        name: item.name,
        uom: item.uom || item.base_uom || null,
        base_uom: item.base_uom || item.uom || null,
        conversion_factor: Number(item.conversion_factor || 1) || 1,
        base_qty: Number(item.qty || 0) * (Number(item.conversion_factor || 1) || 1),
        qty: Number(item.qty || 0),
        unit_price: Number(item.unit_price || 0),
        discount_amount: Number(item.discount_amount || 0),
        tax_id: item.tax_id || null,
        tax_name: item.tax_name || null,
        tax_rate: Number(item.tax_rate || 0),
        total_line: round2(Number(item.qty || 0) * Number(item.unit_price || 0) - Number(item.discount_amount || 0))
      }))
  };
}

async function loadOrders() {
  loading.value = true;
  try {
    orders.value = (await api.get('/sales-orders') as SaleOrder[]) || [];
  } catch (error: any) {
    notify(error.message || 'No se pudieron cargar los pedidos', 'error');
  } finally {
    loading.value = false;
  }
}

async function loadCatalogs() {
  try {
    const [customerRows, branchRows, warehouseRows, quoteRows] = await Promise.all([
      api.get('/customers') as Promise<Customer[]>,
      api.get('/branches') as Promise<Branch[]>,
      api.get('/warehouses') as Promise<Warehouse[]>,
      api.get('/sales-quotes') as Promise<SaleQuote[]>
    ]);
    customers.value = customerRows || [];
    branches.value = branchRows || [];
    warehouses.value = warehouseRows || [];
    quotes.value = quoteRows || [];
  } catch (error: any) {
    notify(error.message || 'No se pudieron cargar los catálogos', 'error');
  }
}

function openCreate() {
  editingId.value = null;
  sourceQuote.value = null;
  form.value = createForm();
  formError.value = '';
  if (activeBranches.value.length) form.value.branchId = activeBranches.value[0].id;
  if (activeWarehouses.value.length) form.value.warehouseId = (activeWarehouses.value.find((warehouse) => Number(warehouse.is_default) === 1) || activeWarehouses.value[0]).id;
  const preselectedCustomer = Number(route.query.cliente);
  if (preselectedCustomer > 0) form.value.customerId = preselectedCustomer;
  const quoteId = Number(route.query.cotizacion || route.query.quote);
  if (quoteId) void prefillFromQuote(quoteId);
  view.value = 'create';
}

function onQuoteSourceChange(event: Event) {
  const quoteId = Number((event.target as HTMLSelectElement).value || 0);
  if (!quoteId) {
    sourceQuote.value = null;
    return;
  }
  void prefillFromQuote(quoteId);
}

async function prefillFromQuote(quoteId: number) {
  try {
    const quote = await api.get(`/sales-quotes/${quoteId}`) as SaleQuote;
    sourceQuote.value = quote;
    form.value.customerId = quote.customer_id;
    form.value.date = String(quote.date || today()).slice(0, 10);
    form.value.deliveryDate = quote.valid_until ? String(quote.valid_until).slice(0, 10) : '';
    form.value.branchId = Number(quote.branch_id || 0);
    form.value.warehouseId = Number(quote.warehouse_id || 0);
    form.value.notes = quote.notes || '';
    const rows = (quote.items || []).map((item) => ({
      key: lineKey++,
      search: `${item.code || ''} · ${item.name || ''}`,
      article_id: item.article_id ?? null,
      code: item.code || '',
      name: item.name || '',
      uom: item.uom || item.base_uom || '',
      base_uom: item.base_uom || item.uom || '',
      conversion_factor: Number(item.conversion_factor || 1) || 1,
      base_unit_price: Number(item.unit_price || 0) / (Number(item.conversion_factor || 1) || 1),
      qty: Number(item.qty || 0),
      unit_price: Number(item.unit_price || 0),
      discount_amount: Number(item.discount_amount || 0),
      tax_id: item.tax_id ?? null,
      tax_name: item.tax_name || '',
      tax_rate: Number(item.tax_rate || 0)
    }));
    form.value.items = rows.length ? rows : [emptyLine()];
  } catch (error: any) {
    notify(error.message || 'No se pudo cargar la cotización', 'error');
  }
}

function backToList() {
  view.value = 'list';
  selectedOrder.value = null;
  void router.replace({ path: '/ventas/pedidos' });
}

async function openEdit(order: SaleOrder, preloaded?: SaleOrder) {
  editingId.value = order.id;
  formError.value = '';
  try {
    const detail = preloaded || await api.get(`/sales-orders/${order.id}`) as SaleOrder;
    selectedOrder.value = detail;
    form.value = {
      customerId: detail.customer_id,
      date: String(detail.date || today()).slice(0, 10),
      deliveryDate: detail.delivery_date ? String(detail.delivery_date).slice(0, 10) : '',
      branchId: Number(detail.branch_id || 0),
      warehouseId: Number(detail.warehouse_id || 0),
      notes: detail.notes || '',
      items: (detail.items || []).map((item) => ({
        key: lineKey++,
        search: `${item.code || ''} · ${item.name || ''}`,
        article_id: item.article_id ?? null,
        code: item.code || '',
        name: item.name || '',
        uom: item.uom || item.base_uom || '',
        base_uom: item.base_uom || item.uom || '',
        conversion_factor: Number(item.conversion_factor || 1) || 1,
        base_unit_price: Number(item.unit_price || 0) / (Number(item.conversion_factor || 1) || 1),
        qty: Number(item.qty || 0),
        unit_price: Number(item.unit_price || 0),
        discount_amount: Number(item.discount_amount || 0),
        tax_id: item.tax_id ?? null,
        tax_name: item.tax_name || '',
        tax_rate: Number(item.tax_rate || 0)
      }))
    };
    if (!form.value.items.length) form.value.items = [emptyLine()];
    view.value = 'create';
  } catch (error: any) {
    notify(error.message || 'No se pudo cargar el pedido', 'error');
  }
}

async function viewDetails(order: SaleOrder) {
  try {
    selectedOrder.value = await api.get(`/sales-orders/${order.id}`) as SaleOrder;
  } catch {
    selectedOrder.value = order;
  }
  view.value = 'details';
}

async function persist(status: string) {
  saving.value = true;
  formError.value = '';
  try {
    const body = payload(status);
    const saved = editingId.value
      ? await api.put(`/sales-orders/${editingId.value}`, body) as SaleOrder
      : await api.post('/sales-orders', body) as SaleOrder;
    if (status === 'Confirmada' && saved.status !== 'Confirmada') {
      await api.post(`/sales-orders/${saved.id}/confirm`, {});
    }
    await loadOrders();
    view.value = 'list';
    notify(`Pedido ${saved.internal_number || `#${saved.id}`} guardado`, 'success');
  } catch (error: any) {
    formError.value = error.message || 'No se pudo guardar el pedido';
    notify(formError.value, 'error');
  } finally {
    saving.value = false;
  }
}

async function authorizeSelected() {
  if (!selectedOrder.value || selectedOrder.value.status !== 'Borrador') return;
  authorizing.value = true;
  try {
    const saved = await api.post(`/sales-orders/${selectedOrder.value.id}/confirm`, {}) as SaleOrder;
    selectedOrder.value = saved;
    await loadOrders();
    notify(`Pedido ${saved.internal_number || `#${saved.id}`} autorizado`, 'success');
  } catch (error: any) {
    notify(error.message || 'No se pudo autorizar el pedido', 'error');
  } finally {
    authorizing.value = false;
  }
}

function saveDraft() {
  void persist('Borrador');
}

function handleSubmit() {
  if (!form.value.customerId) {
    formError.value = 'Seleccione un cliente.';
    notify(formError.value, 'warning');
    return;
  }
  if (!form.value.items.some((item) => item.article_id)) {
    formError.value = 'Agregue al menos un artículo.';
    notify(formError.value, 'warning');
    return;
  }
  void persist('Confirmada');
}

function voidOrder(order: SaleOrder) {
  voidTarget.value = order;
}

async function confirmVoid(reason: string) {
  if (!voidTarget.value) return;
  voiding.value = true;
  try {
    await api.post(`/sales-orders/${voidTarget.value.id}/void`, { reason });
    voidTarget.value = null;
    await loadOrders();
    notify('Pedido anulado', 'success');
  } catch (error: any) {
    notify(error.message || 'No se pudo anular el pedido', 'error');
  } finally {
    voiding.value = false;
  }
}

async function createInvoiceFor(order: SaleOrder, withDelivery: boolean) {
  let snapshot = order;
  try {
    snapshot = await api.get(`/sales-orders/${order.id}`) as SaleOrder || order;
  } catch {
    snapshot = order;
  }
  const plainSnapshot = JSON.parse(JSON.stringify(snapshot)) as SaleOrder;
  await router.push({
    path: withDelivery ? '/ventas/facturas-despacho' : '/ventas/facturas',
    query: { pedido: String(order.id), open: '1' },
    state: { salesOrderOrigin: plainSnapshot } as any
  });
}

function createInvoice(withDelivery: boolean) {
  if (selectedOrder.value) void createInvoiceFor(selectedOrder.value, withDelivery);
}

function createDelivery() {
  if (selectedOrder.value) {
    void router.push({ path: '/inventario/despachos', query: { pedido: String(selectedOrder.value.id), open: '1' } });
  }
}

function viewInvoice() {
  if (selectedOrder.value?.invoice_id) {
    void router.push({ path: '/ventas/facturas', query: { open: String(selectedOrder.value.invoice_id) } });
  }
}

function viewDelivery() {
  if (selectedOrder.value?.delivery_id) {
    void router.push({ path: '/inventario/despachos', query: { despacho: String(selectedOrder.value.delivery_id), open: '1' } });
  }
}

function goToQuote(quoteId: number) {
  void router.push({ path: '/ventas/cotizaciones', query: { cotizacion: String(quoteId), open: '1' } });
}

function editSelected() {
  if (selectedOrder.value) void openEdit(selectedOrder.value);
}

async function openFromQuery() {
  const id = Number(route.query.pedido || route.query.open || route.query.edit);
  if (!id) return;
  try {
    const detail = await api.get(`/sales-orders/${id}`) as SaleOrder;
    if (String(route.query.edit || route.query.editar || '') === String(id)) {
      await openEdit(detail, detail);
      return;
    }
    selectedOrder.value = detail;
    view.value = 'details';
  } catch (error: any) {
    notify(error.message || 'No se pudo abrir el pedido', 'error');
  }
}

watch(() => route.query, () => { void openFromQuery(); }, { deep: true });
watch(selectedOrder, (order) => { relationQuoteId.value = Number(order?.quote_id || 0); });

onMounted(async () => {
  await Promise.all([loadCatalogs(), loadOrders()]);
  await openFromQuery();
});
</script>
