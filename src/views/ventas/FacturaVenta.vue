<template>
  <div>
    <PageHeader
      :eyebrow="view === 'list' ? 'Ventas' : isDeliveryInvoice ? 'Factura con despacho' : 'Factura de venta'"
      :title="headerTitle"
      :subtitle="headerSubtitle"
    >
      <template #actions>
        <button v-if="view === 'list'" type="button" class="btn btn-accent" @click="openCreate">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          {{ isDeliveryInvoice ? 'Nueva factura con despacho' : 'Nueva factura' }}
        </button>
        <template v-else>
          <button type="button" class="btn btn-secondary" @click="backToList">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Volver
          </button>
          <button v-if="view === 'details' && selectedInvoice && selectedInvoice.status !== 'Borrador'" type="button" class="btn btn-secondary" @click="openPrint(selectedInvoice)">Imprimir</button>
          <button v-if="view === 'details' && selectedInvoice && selectedInvoice.status !== 'Anulada'" type="button" class="btn btn-primary" @click="openEdit(selectedInvoice)">Editar factura</button>
          <button v-if="view === 'details' && selectedInvoice && selectedInvoice.status !== 'Anulada'" type="button" class="btn btn-ghost text-red-500 hover:bg-red-50" :disabled="voiding" @click="voidDraft(selectedInvoice)">Anular factura</button>
          <button v-if="view === 'details' && selectedInvoice?.status === 'Borrador'" type="button" class="btn btn-accent" :disabled="authorizing" @click="authorizeSelected">
            {{ authorizing ? 'Autorizando…' : 'Autorizar factura' }}
          </button>
          <button v-if="view === 'details' && selectedInvoice && Number(selectedInvoice.balance) > 0.005" type="button" class="btn btn-accent" @click="goToPayment(selectedInvoice)">Registrar cobro</button>
          <button v-if="view === 'details' && selectedInvoice && Number(selectedInvoice.balance) > 0.005" type="button" class="btn btn-secondary" @click="goToCreditNote(selectedInvoice)">Nota de crédito</button>
          <button v-if="view === 'details' && selectedInvoice" type="button" class="btn btn-secondary" @click="goToOtherType(selectedInvoice)">
            {{ isDeliveryInvoice ? 'Crear factura simple' : 'Crear factura con despacho' }}
          </button>
          <button v-if="view === 'details' && selectedInvoice && (isDeliveryInvoice || selectedInvoice.doc_type === 'entrega')" type="button" class="btn btn-secondary" @click="selectedInvoice.delivery_id ? viewSelectedDelivery() : goToStockMovement(selectedInvoice)">Ver inventario</button>
          <button v-if="view === 'create' && !isIssuedEdit" type="button" class="btn btn-secondary" :disabled="saving" @click="handleSaveDraft">
            {{ editingId ? 'Guardar cambios' : 'Guardar como borrador' }}
          </button>
          <button v-if="view === 'create'" type="submit" form="sale-form" class="btn btn-primary" :disabled="saving">
            {{ saving ? 'Guardando…' : isIssuedEdit ? 'Guardar cambios' : editingId ? 'Guardar cambios y emitir' : isDeliveryInvoice ? 'Emitir y despachar' : 'Emitir factura' }}
          </button>
        </template>
      </template>
    </PageHeader>

    <template v-if="view === 'list'">
      <section class="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div class="stat-card">
          <div>
            <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Facturas</p>
            <p class="mt-1 text-2xl font-bold text-[#273e50]">{{ filteredInvoices.length }}</p>
          </div>
          <span class="rounded-lg bg-blue-50 p-2 text-blue-600">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </span>
        </div>
        <div class="stat-card">
          <div>
            <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Con saldo</p>
            <p class="mt-1 text-2xl font-bold text-[#273e50]">{{ pendingCount }}</p>
          </div>
          <span class="rounded-lg bg-amber-50 p-2 text-amber-600">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </span>
        </div>
        <div class="stat-card">
          <div>
            <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Total facturado</p>
            <p class="mt-1 text-2xl font-bold text-[#273e50]">{{ money(invoicesTotal) }}</p>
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
            <input v-model="listSearch" type="search" class="input pl-9" placeholder="Buscar por NCF, factura o cliente…" />
          </div>
          <div class="flex items-center gap-2">
            <label class="sr-only" for="sale-status">Estado</label>
            <select id="sale-status" v-model="statusFilter" class="select w-full sm:w-44">
              <option value="">Todos los estados</option>
              <option v-for="status in statuses" :key="status" :value="status">{{ status }}</option>
            </select>
            <button type="button" class="icon-btn" title="Recargar" @click="loadInvoices">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </button>
          </div>
        </div>

        <div class="overflow-x-auto">
          <table class="table-base min-w-[900px]">
            <thead>
              <tr>
                <th>NCF</th>
                <th>Factura #</th>
                <th>Cliente</th>
                <th>Condición</th>
                <th>Fecha</th>
                <th class="text-right">Total</th>
                <th class="text-right">Saldo</th>
                <th>Estado</th>
                <th class="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="loadingList">
                <td colspan="9" class="empty-row">Cargando facturas…</td>
              </tr>
              <tr v-else-if="!filteredInvoices.length">
                <td colspan="9" class="p-0">
                  <EmptyState
                    :title="isDeliveryInvoice ? 'No hay facturas con despacho' : 'No hay facturas de venta'"
                    :description="isDeliveryInvoice
                      ? 'Emite la primera factura con despacho: factura, CxC y salida de inventario.'
                      : 'Emite la primera factura: reserva NCF y registra el cobro.'"
                    :action-label="isDeliveryInvoice ? 'Nueva factura con despacho' : 'Nueva factura'"
                    @action="openCreate"
                  />
                </td>
              </tr>
              <template v-else>
                <tr v-for="invoice in filteredInvoices" :key="invoice.id">
                  <td class="font-mono text-xs font-semibold text-slate-700">{{ invoice.ncf || '—' }}</td>
                  <td>
                    <div class="flex flex-wrap items-center gap-2">
                      <button type="button" class="font-bold text-[#273e50] hover:text-[#00b3a0]" @click="viewDetails(invoice)">
                        {{ invoice.internal_number || `VEN-${String(invoice.id).padStart(6, '0')}` }}
                      </button>
                      <span v-if="invoice.doc_type === 'entrega'" class="badge bg-teal-50 text-teal-700">Con despacho</span>
                    </div>
                  </td>
                  <td>{{ invoice.customer_name || '—' }}</td>
                  <td class="capitalize">{{ invoice.sale_type }}</td>
                  <td>{{ formatDate(invoice.date) }}</td>
                  <td class="text-right font-semibold text-slate-800">{{ money(invoice.total) }}</td>
                  <td class="text-right" :class="Number(invoice.balance) > 0 ? 'font-semibold text-amber-600' : 'text-slate-400'">{{ money(invoice.balance) }}</td>
                  <td><StatusBadge :status="invoice.status" /></td>
                  <td>
                    <div class="flex justify-end gap-1">
                      <button v-if="invoice.status !== 'Anulada'" type="button" class="btn btn-ghost btn-sm font-semibold text-emerald-600 hover:bg-emerald-50" @click="openEdit(invoice)">Editar</button>
                      <button v-if="invoice.status !== 'Anulada'" type="button" class="btn btn-ghost btn-sm text-red-500 hover:bg-red-50" @click="voidDraft(invoice)">Anular</button>
                      <button type="button" class="btn btn-ghost btn-sm" @click="viewDetails(invoice)">Ver</button>
                      <button v-if="invoice.status !== 'Borrador'" type="button" class="btn btn-ghost btn-sm" @click="openPrint(invoice)">Imprimir</button>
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
      <div v-if="loadingCatalogs" class="card p-12 text-center text-sm text-slate-400">Cargando catálogos…</div>
      <form v-else id="sale-form" class="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_320px]" @submit.prevent="handleSave">
        <div class="space-y-5">
          <div v-if="originLabel" class="rounded-lg border border-teal-200 bg-teal-50 px-4 py-2 text-sm text-teal-800">
            Documento creado desde {{ originLabel }}.
          </div>
          <section class="card-padded">
            <h2 class="section-title">Datos generales</h2>
            <div class="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <div class="md:col-span-2">
                <label class="label" for="sale-customer">Cliente</label>
                <select id="sale-customer" v-model.number="form.customerId" class="select" required @change="onCustomerChange">
                  <option :value="0" disabled>Seleccione un cliente</option>
                  <option v-for="customer in customers" :key="customer.id" :value="customer.id">
                    {{ customer.name }}{{ customer.rnc ? ` · ${customer.rnc}` : '' }}
                  </option>
                </select>
              </div>
              <div>
                <label class="label" for="sale-date">Fecha</label>
                <input id="sale-date" v-model="form.date" type="date" class="input" required />
              </div>
              <div>
                <label class="label" for="sale-type">Condición</label>
                <select id="sale-type" v-model="form.saleType" class="select">
                  <option value="contado">Contado</option>
                  <option value="credito" :disabled="!customerHasCredit">Crédito</option>
                </select>
                <p v-if="!customerHasCredit && form.customerId" class="field-hint">El cliente no tiene crédito habilitado.</p>
              </div>
              <div>
                <label class="label" for="sale-branch">Sucursal</label>
                <select id="sale-branch" v-model.number="form.branchId" class="select">
                  <option v-for="branch in activeBranches" :key="branch.id" :value="branch.id">{{ branch.code }} · {{ branch.name }}</option>
                </select>
              </div>
              <div>
                <label class="label" for="sale-warehouse">Almacén</label>
                <select id="sale-warehouse" v-model.number="form.warehouseId" class="select">
                  <option v-for="warehouse in activeWarehouses" :key="warehouse.id" :value="warehouse.id">{{ warehouse.code }} · {{ warehouse.name }}</option>
                </select>
              </div>
              <div>
                <label class="label" for="sale-comprobante">Comprobante</label>
                <select id="sale-comprobante" v-model.number="form.comprobanteTypeId" class="select">
                  <option v-for="type in saleComprobantes" :key="type.id" :value="type.id">{{ type.code }} · {{ type.name }}</option>
                </select>
              </div>
              <div class="md:col-span-2 xl:col-span-2">
                <label class="label" for="sale-notes">Comentario</label>
                <input id="sale-notes" v-model="form.notes" type="text" class="input" placeholder="Opcional" />
              </div>
              <div v-if="form.saleType === 'credito'" class="md:col-span-2">
                <span class="label">Vencimiento</span>
                <div class="input flex items-center bg-slate-50 text-sm font-semibold text-slate-700">{{ formatDate(dueDatePreview) }}</div>
              </div>
            </div>
          </section>

          <section v-if="isDeliveryInvoice" class="card-padded">
            <h2 class="section-title">Despacho de mercancía</h2>
            <p class="mt-1 text-xs text-slate-400">Al emitir se registran la factura, la CxC y el despacho (salida de inventario).</p>
            <div class="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              <div>
                <label class="label" for="sale-delivery-date">Fecha de despacho</label>
                <input id="sale-delivery-date" v-model="form.deliveryDate" type="date" class="input" />
              </div>
              <div>
                <label class="label" for="sale-delivered-to">Recibido por</label>
                <input id="sale-delivered-to" v-model="form.deliveredTo" type="text" class="input" placeholder="Nombre de quien recibe" />
              </div>
              <div class="md:col-span-2 xl:col-span-1">
                <label class="label" for="sale-delivery-notes">Notas de despacho</label>
                <input id="sale-delivery-notes" v-model="form.deliveryNotes" type="text" class="input" placeholder="Opcional" />
              </div>
            </div>
          </section>

          <section class="card overflow-hidden">
            <div class="flex items-center justify-between border-b border-slate-200 p-4">
              <div>
                <h2 class="section-title">Detalle de venta</h2>
                <p class="mt-1 text-xs text-slate-400">
                  {{ isDeliveryInvoice
                    ? 'Emisión, CxC y despacho en un solo paso; el inventario se descuenta al emitir.'
                    : 'Las líneas reflejan los productos o servicios facturados.' }}
                </p>
              </div>
              <button type="button" class="btn btn-secondary btn-sm" @click="addItem">+ Agregar línea</button>
            </div>

            <div class="invoice-lines-scroll max-h-[70vh] overflow-auto overscroll-contain">
              <table class="invoice-lines-table w-full min-w-[1050px] text-left">
                <thead class="bg-slate-50">
                  <tr class="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th class="w-28 px-3 py-3">Código</th>
                    <th class="px-3 py-3">Producto</th>
                    <th class="w-20 px-3 py-3 text-center">U/M</th>
                    <th class="w-24 px-3 py-3 text-center">Cantidad</th>
                    <th class="w-28 px-3 py-3 text-center">Precio</th>
                    <th class="w-24 px-3 py-3 text-center">Descuento</th>
                    <th class="w-40 px-3 py-3">Impuesto</th>
                    <th class="w-28 px-3 py-3 text-right">Total</th>
                    <th class="w-10 px-3 py-3"></th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(item, index) in form.items" :key="item.key" class="border-t border-slate-100">
                    <td class="px-3 py-2">
                      <input :value="item.code" type="text" class="input bg-slate-50 text-xs font-semibold" readonly placeholder="—" tabindex="-1" />
                    </td>
                    <td class="px-3 py-2">
                      <ArticleSearchInput
                        v-model="item.search"
                        :disabled="Boolean(item.sourceUom)"
                        @select="selectArticle(item, $event)"
                        @search="invalidateItem(item)"
                        @clear="clearItem(item)"
                      />
                      <p v-if="item.sourceUom" class="mt-1 text-[10px] text-slate-400">Artículo del pedido</p>
                      <p v-else-if="item.stock !== null" class="mt-1 text-[11px] text-slate-400">Stock: {{ formatQty(item.stock) }}</p>
                    </td>
                    <td class="px-3 py-2">
                      <select :value="item.uom" class="select text-center text-xs" :disabled="!item.articleId || Boolean(item.sourceUom)" @change="onUomChange(item, $event)">
                        <option :value="item.base_uom || item.uom">{{ item.base_uom || item.uom }}</option>
                        <option v-for="unit in uomOptions(item)" :key="unit.id" :value="unit.abbr">
                          {{ unit.abbr }} · {{ formatQty(unit.conversion_factor) }} {{ item.base_uom }}
                        </option>
                      </select>
                      <p v-if="item.sourceUom" class="mt-1 text-center text-[10px] text-slate-400">U/M del pedido</p>
                    </td>
                    <td class="px-3 py-2">
                      <input v-model.number="item.qty" type="number" min="0.0001" step="any" class="input text-center" :disabled="!item.articleId" />
                      <p v-if="item.availableQty !== undefined" class="mt-1 text-center text-[10px] text-slate-400">Pend: {{ formatQty(item.availableQty) }}</p>
                    </td>
                    <td class="px-3 py-2">
                      <input v-model.number="item.price" type="number" min="0" step="0.01" class="input text-right" :disabled="!item.articleId" @input="onPriceInput(item, $event)" />
                    </td>
                    <td class="px-3 py-2">
                      <input v-model.number="item.discount" type="number" min="0" step="0.01" class="input text-right" :disabled="!item.articleId" />
                    </td>
                    <td class="px-3 py-2">
                      <TaxSearchInput
                        :model-value="item.taxId"
                        :label="item.taxName"
                        :disabled="!item.articleId"
                        @select="selectTax(item, $event)"
                        @clear="clearTax(item)"
                      />
                      <span v-if="Number(item.taxRate) > 0" class="mt-1 block text-[10px] text-slate-400">{{ money(lineTax(item)) }}</span>
                    </td>
                    <td class="px-3 py-2 text-right text-sm font-semibold text-slate-800">{{ money(lineTotal(item)) }}</td>
                    <td class="px-3 py-2 text-center">
                      <button type="button" class="icon-btn !h-8 !w-8 !text-red-400 hover:!bg-red-50 hover:!text-red-600" title="Eliminar línea" @click="removeItem(index)">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </td>
                  </tr>
                  <tr v-if="!form.items.length">
                    <td colspan="9" class="empty-row">Agrega al menos un artículo a la factura.</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <aside class="space-y-5">
          <section class="card-padded xl:sticky xl:top-4">
            <h2 class="section-title">Resumen</h2>
            <dl class="mt-4 space-y-3 text-sm">
              <div class="flex items-center justify-between">
                <dt class="text-slate-500">Subtotal</dt>
                <dd class="font-semibold text-slate-800">{{ money(grossAmount) }}</dd>
              </div>
              <div class="flex items-center justify-between">
                <dt class="text-slate-500">Descuentos</dt>
                <dd class="font-semibold text-slate-800">{{ money(discountTotal) }}</dd>
              </div>
              <div class="flex items-center justify-between">
                <dt class="text-slate-500">ITBIS</dt>
                <dd class="font-semibold text-slate-800">{{ money(taxTotal) }}</dd>
              </div>
              <div class="border-t border-slate-200 pt-3">
                <div class="flex items-center justify-between">
                  <dt class="font-semibold text-slate-700">Total</dt>
                  <dd class="text-xl font-bold text-[#273e50]">{{ money(totalAmount) }}</dd>
                </div>
              </div>
            </dl>

            <p v-if="formError" class="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">{{ formError }}</p>

            <div class="mt-5 space-y-2">
              <button type="submit" class="btn btn-primary w-full" :disabled="saving">{{ saving ? 'Guardando…' : isIssuedEdit ? 'Guardar cambios' : editingId ? 'Guardar cambios y emitir' : isDeliveryInvoice ? 'Emitir y despachar' : 'Emitir factura' }}</button>
              <button v-if="!isIssuedEdit" type="button" class="btn btn-secondary w-full" :disabled="saving" @click="handleSaveDraft">{{ editingId ? 'Guardar cambios' : 'Guardar como borrador' }}</button>
              <button type="button" class="btn btn-secondary w-full" @click="backToList">Cancelar</button>
            </div>
          </section>

          <section v-if="form.saleType === 'contado'" class="card-padded">
            <h2 class="section-title">Pago de contado</h2>
            <div class="mt-4 space-y-4">
              <div>
                <label class="label" for="sale-method">Método de pago</label>
                <select id="sale-method" v-model.number="form.paymentMethodId" class="select" @change="onMethodChange">
                  <option :value="0" disabled>Seleccione un método</option>
                  <option v-for="method in activeMethods" :key="method.id" :value="method.id">{{ method.code }} · {{ method.name }}</option>
                </select>
              </div>

              <div v-if="selectedMethod && Number(selectedMethod.affects_cash) === 1">
                <label class="label" for="sale-session">Sesión de caja</label>
                <select id="sale-session" v-model.number="form.cashSessionId" class="select">
                  <option :value="0" disabled>Seleccione una caja abierta</option>
                  <option v-for="session in openSessions" :key="session.id" :value="session.id">
                    {{ session.register_code || session.cash_register_name || 'Caja' }} · apertura {{ money(session.opening_amount) }}
                  </option>
                </select>
                <p v-if="!openSessions.length" class="mt-2 text-xs text-amber-600">
                  No hay una caja abierta.
                  <button type="button" class="font-semibold underline" @click="quickOpenCash">Abrir caja ahora</button>
                </p>
              </div>

              <div v-if="selectedMethod && Number(selectedMethod.affects_bank) === 1">
                <label class="label" for="sale-bank">Cuenta bancaria</label>
                <select id="sale-bank" v-model.number="form.bankAccountId" class="select">
                  <option :value="0" disabled>Seleccione una cuenta</option>
                  <option v-for="account in activeAccounts" :key="account.id" :value="account.id">
                    {{ account.bank_name }}{{ account.account_number ? ` · ${account.account_number}` : '' }}
                  </option>
                </select>
                <p v-if="!activeAccounts.length" class="mt-2 text-xs text-amber-600">No hay cuentas bancarias activas registradas.</p>
              </div>

              <div v-if="selectedMethod && Number(selectedMethod.requires_reference) === 1">
                <label class="label" for="sale-reference">Referencia</label>
                <input id="sale-reference" v-model="form.reference" type="text" class="input" placeholder="No. de referencia o autorización" />
              </div>

              <div class="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm">
                <span class="text-slate-500">Monto a cobrar</span>
                <span class="font-bold text-[#273e50]">{{ money(totalAmount) }}</span>
              </div>
            </div>
          </section>

          <section v-else class="card-padded">
            <h2 class="section-title">Venta a crédito</h2>
            <p class="mt-2 text-sm text-slate-600">Vence el <strong>{{ formatDate(dueDatePreview) }}</strong>.</p>
            <p class="mt-1 text-xs text-slate-400">El saldo se registra en cuentas por cobrar del cliente.</p>
          </section>
        </aside>
      </form>
    </template>

    <template v-else>
      <div v-if="loadingDetail" class="card p-12 text-center text-sm text-slate-400">Cargando factura…</div>
      <div v-else-if="selectedInvoice" class="space-y-5">
        <div class="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
          <div class="space-y-5">
            <section class="card-padded">
          <div class="mb-5 flex items-center justify-between">
            <h2 class="section-title">Datos generales</h2>
            <span class="text-sm font-bold text-[#273e50]">{{ selectedInvoice.internal_number }}</span>
          </div>
          <div class="grid gap-4 md:grid-cols-3">
            <div class="md:col-span-1">
              <label class="label">Cliente</label>
              <input class="input bg-slate-50" :value="selectedInvoice.customer_rnc ? `${selectedInvoice.customer_name || '—'} · ${selectedInvoice.customer_rnc}` : (selectedInvoice.customer_name || '—')" readonly />
            </div>
            <div>
              <label class="label">Fecha</label>
              <input class="input bg-slate-50" :value="formatDate(selectedInvoice.date)" readonly />
            </div>
            <div>
              <label class="label">Estado</label>
              <input class="input bg-slate-50" :value="selectedInvoice.status" readonly />
            </div>
            <div>
              <label class="label">NCF</label>
              <input class="input bg-slate-50" :value="selectedInvoice.ncf || '—'" readonly />
            </div>
            <div>
              <label class="label">Condición</label>
              <input class="input bg-slate-50 capitalize" :value="selectedInvoice.sale_type || '—'" readonly />
            </div>
            <div>
              <label class="label">Vencimiento</label>
              <input class="input bg-slate-50" :value="selectedInvoice.due_date ? formatDate(selectedInvoice.due_date) : 'Inmediato'" readonly />
            </div>
            <div>
              <label class="label">Sucursal / almacén</label>
              <input class="input bg-slate-50" :value="`${selectedInvoice.branch_code || '—'} · ${selectedInvoice.warehouse_code || '—'}`" readonly />
            </div>
            <div>
              <label class="label">Comprobante</label>
              <input class="input bg-slate-50" :value="selectedInvoice.comprobante_code || '—'" readonly />
            </div>
            <div v-if="selectedInvoice.doc_type === 'entrega'">
              <label class="label">Inventario</label>
              <input class="input bg-slate-50" value="Salida incluida en la factura" readonly />
              <p v-if="selectedInvoice.delivered_to" class="mt-1 text-[11px] text-slate-500">Recibido por {{ selectedInvoice.delivered_to }}</p>
              <p v-if="selectedInvoice.delivery_notes" class="mt-1 text-[11px] text-slate-400">{{ selectedInvoice.delivery_notes }}</p>
            </div>
            <div v-if="selectedInvoice.source_number">
              <label class="label">Documento origen</label>
              <input class="input bg-slate-50" :value="`${sourceTypeLabel(selectedInvoice.source_type)} ${selectedInvoice.source_number}`" readonly />
            </div>
            <div>
              <label class="label">Pedido</label>
              <input class="input bg-slate-50" :value="selectedInvoice.pedido_number || (relatedOrderId ? `#${relatedOrderId}` : '—')" readonly />
            </div>
            <div>
              <label class="label">Cotización</label>
              <input class="input bg-slate-50" :value="selectedInvoice.quote_number || (selectedInvoice.quote_id ? `#${selectedInvoice.quote_id}` : '—')" readonly />
            </div>
          </div>
        </section>

        <section class="card overflow-hidden">
          <div class="border-b border-slate-200 p-4">
            <h2 class="section-title">Detalle de artículos</h2>
          </div>
          <div class="overflow-x-auto">
            <table class="table-base min-w-[760px]">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Producto</th>
                  <th>U/M</th>
                  <th class="text-right">Cantidad</th>
                  <th class="text-right">Precio</th>
                  <th class="text-right">Descuento</th>
                  <th class="text-right">ITBIS</th>
                  <th class="text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in selectedInvoice.items || []" :key="item.id">
                  <td class="font-semibold text-slate-700">{{ item.code }}</td>
                  <td>{{ item.name }}</td>
                  <td>{{ item.uom }}</td>
                  <td class="text-right">{{ formatQty(item.qty) }}</td>
                  <td class="text-right">{{ money(item.unit_price) }}</td>
                  <td class="text-right">{{ money(item.discount_amount) }}</td>
                  <td class="text-right">{{ money(item.tax_amount) }}</td>
                  <td class="text-right font-semibold text-slate-800">{{ money(item.total_line) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

          <section class="card-padded">
            <h2 class="section-title">Pagos aplicados</h2>
            <div v-if="(selectedInvoice.payments || []).length" class="mt-3 space-y-2">
              <div v-for="payment in selectedInvoice.payments" :key="payment.id" class="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-sm">
                <div>
                  <p class="font-medium text-slate-700">{{ payment.method_name || payment.method_code || 'Pago' }}</p>
                  <p class="text-xs text-slate-400">{{ payment.receipt_number }} · {{ formatDate(payment.payment_date) }}</p>
                </div>
                <span class="font-semibold text-slate-800">{{ money(payment.amount) }}</span>
              </div>
            </div>
            <p v-else class="mt-3 text-sm text-slate-400">Sin pagos aplicados. Saldo pendiente en cuentas por cobrar.</p>
          </section>
        </div>

        <aside class="space-y-5">
          <section class="card-padded xl:sticky xl:top-4">
            <h2 class="section-title">Resumen</h2>
            <dl class="mt-4 space-y-3 text-sm">
              <div class="flex items-center justify-between">
                <dt class="text-slate-500">Subtotal</dt>
                <dd class="font-semibold text-slate-800">{{ money(selectedInvoice.subtotal) }}</dd>
              </div>
              <div class="flex items-center justify-between">
                <dt class="text-slate-500">Descuentos</dt>
                <dd class="font-semibold text-slate-800">{{ money(selectedInvoice.discount_total) }}</dd>
              </div>
              <div class="flex items-center justify-between">
                <dt class="text-slate-500">ITBIS</dt>
                <dd class="font-semibold text-slate-800">{{ money(selectedInvoice.tax_total) }}</dd>
              </div>
              <div class="border-t border-slate-200 pt-3">
                <div class="flex items-center justify-between">
                  <dt class="font-semibold text-slate-700">Total</dt>
                  <dd class="text-xl font-bold text-[#273e50]">{{ money(selectedInvoice.total) }}</dd>
                </div>
              </div>
            </dl>
            <div class="mt-4 space-y-2 border-t border-slate-200 pt-4 text-sm">
              <div class="flex items-center justify-between">
                <span class="text-slate-500">Pagado</span>
                <span class="font-semibold text-slate-800">{{ money(selectedInvoice.paid_total) }}</span>
              </div>
              <div class="flex items-center justify-between">
                <span class="text-slate-500">Saldo</span>
                <span class="font-semibold text-amber-600">{{ money(selectedInvoice.balance) }}</span>
              </div>
            </div>
          </section>

          <section class="card-padded">
            <h2 class="section-title">Documento relacionado</h2>
            <div class="mt-3 space-y-3">
              <div>
                <label class="label" for="invoice-relation-order">Pedido</label>
                <select id="invoice-relation-order" v-model.number="relationOrderId" class="select" :disabled="selectedInvoice.status === 'Anulada' || relationSaving" @change="onRelationOrderChange">
                  <option :value="0">Sin pedido</option>
                  <option v-for="order in relationOrders" :key="order.id" :value="order.id">
                    {{ order.internal_number || `PED-${String(order.id).padStart(6, '0')}` }} · {{ order.customer_name || '—' }}
                  </option>
                </select>
              </div>
              <div>
                <label class="label" for="invoice-relation-quote">Cotización</label>
                <select id="invoice-relation-quote" v-model.number="relationQuoteId" class="select" :disabled="selectedInvoice.status === 'Anulada' || relationSaving">
                  <option :value="0">Sin cotización</option>
                  <option v-for="quote in relationQuotes" :key="quote.id" :value="quote.id">
                    {{ quote.internal_number || `COT-${String(quote.id).padStart(6, '0')}` }} · {{ quote.customer_name || '—' }}
                  </option>
                </select>
              </div>
              <button type="button" class="btn btn-primary w-full" :disabled="selectedInvoice.status === 'Anulada' || relationSaving" @click="saveInvoiceRelation">
                {{ relationSaving ? 'Guardando…' : 'Guardar relación' }}
              </button>
              <p class="text-[11px] text-slate-400">Solo documentos activos del mismo cliente.</p>
            </div>
          </section>

          <section class="card-padded">
            <h2 class="section-title">Documentos vinculados</h2>
            <div class="mt-3 space-y-3 text-sm">
              <div class="flex items-center justify-between gap-3">
                <div>
                  <p class="font-medium text-slate-700">Pedido de venta</p>
                  <p class="mt-0.5 text-xs text-slate-400">{{ selectedInvoice.pedido_number || (relatedOrderId ? `#${relatedOrderId}` : 'Sin pedido.') }}</p>
                </div>
                <button v-if="relatedOrderId" type="button" class="btn btn-secondary btn-sm shrink-0" @click="goToPedido(relatedOrderId)">Ver</button>
              </div>
              <div class="flex items-center justify-between gap-3">
                <div>
                  <p class="font-medium text-slate-700">Cotización de venta</p>
                  <p class="mt-0.5 text-xs text-slate-400">{{ selectedInvoice.quote_number || (selectedInvoice.quote_id ? `#${selectedInvoice.quote_id}` : 'Sin cotización.') }}</p>
                </div>
                <button v-if="selectedInvoice.quote_id" type="button" class="btn btn-secondary btn-sm shrink-0" @click="goToCotizacion(selectedInvoice.quote_id)">Ver</button>
              </div>
              <div class="flex items-center justify-between gap-3">
                <div>
                  <p class="font-medium text-slate-700">Despacho / cobro</p>
                  <p class="mt-0.5 text-xs text-slate-400">{{ selectedInvoice.delivery_number || (relatedPaymentId ? 'Cobro registrado' : 'Sin despacho ni cobro.') }}</p>
                </div>
                <button v-if="selectedInvoice.delivery_id" type="button" class="btn btn-secondary btn-sm shrink-0" @click="viewSelectedDelivery">Ver</button>
                <button v-else-if="relatedPaymentId" type="button" class="btn btn-secondary btn-sm shrink-0" @click="openRelatedPayment">Ver</button>
              </div>
            </div>
          </section>
        </aside>
      </div>

        <DocumentRelationsTabs
          source-type="sales_invoice"
          :source-id="selectedInvoice.id"
          :source-number="selectedInvoice.internal_number"
          subtitle="Pedido, cotización, despacho y cobros vinculados a esta factura."
        >
          <div class="mt-4 grid gap-5 lg:grid-cols-2">
            <div>
              <div class="flex items-center justify-between">
                <p class="text-xs font-bold uppercase tracking-wider text-slate-400">Pedido y cotización</p>
              </div>
              <div class="mt-2 space-y-2">
                <div v-if="relatedOrderId" class="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-4 py-3">
                  <div>
                    <p class="text-sm font-medium text-slate-700">Pedido · {{ selectedInvoice.pedido_number || `#${relatedOrderId}` }}</p>
                    <p class="mt-0.5 text-xs text-slate-400">Documento de origen de la factura</p>
                  </div>
                  <button type="button" class="btn btn-secondary btn-sm shrink-0" @click="goToPedido(relatedOrderId)">Ver</button>
                </div>
                <div v-if="selectedInvoice.quote_id" class="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-4 py-3">
                  <div>
                    <p class="text-sm font-medium text-slate-700">Cotización · {{ selectedInvoice.quote_number || `#${selectedInvoice.quote_id}` }}</p>
                    <p class="mt-0.5 text-xs text-slate-400">Trazabilidad comercial</p>
                  </div>
                  <button type="button" class="btn btn-secondary btn-sm shrink-0" @click="goToCotizacion(selectedInvoice.quote_id)">Ver</button>
                </div>
                <p v-if="!relatedOrderId && !selectedInvoice.quote_id" class="text-xs text-slate-400">Aún no hay documento de origen relacionado.</p>
              </div>
            </div>
            <div>
              <div class="flex items-center justify-between">
                <p class="text-xs font-bold uppercase tracking-wider text-slate-400">Despachos y cobros</p>
                <button v-if="!selectedInvoice.delivery_id && selectedInvoice.doc_type !== 'entrega'" type="button" class="btn btn-accent btn-sm" @click="goToDeliveryForInvoice(selectedInvoice)">+ Crear despacho</button>
              </div>
              <div class="mt-2 space-y-2">
                <div v-if="selectedInvoice.doc_type === 'entrega'" class="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-4 py-3">
                  <div>
                    <p class="text-sm font-medium text-slate-700">Factura con despacho · inventario incluido</p>
                    <p class="mt-0.5 text-xs text-slate-400">Salida de mercancía registrada en la factura</p>
                  </div>
                  <button v-if="selectedInvoice.delivery_id" type="button" class="btn btn-secondary btn-sm shrink-0" @click="viewSelectedDelivery">Ver</button>
                  <button v-else type="button" class="btn btn-secondary btn-sm shrink-0" @click="goToStockMovement(selectedInvoice)">Ver</button>
                </div>
                <div v-else-if="selectedInvoice.delivery_id" class="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-4 py-3">
                  <div>
                    <p class="text-sm font-medium text-slate-700">Despacho independiente · {{ selectedInvoice.delivery_number }}</p>
                    <p class="mt-0.5 text-xs text-slate-400">Documento de inventario vinculado</p>
                  </div>
                  <button type="button" class="btn btn-secondary btn-sm shrink-0" @click="viewSelectedDelivery">Ver</button>
                </div>
                <div v-if="relatedPaymentId" class="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-4 py-3">
                  <div>
                    <p class="text-sm font-medium text-slate-700">Recibo de ingreso</p>
                    <p class="mt-0.5 text-xs text-slate-400">Cobro aplicado a esta factura</p>
                  </div>
                  <button type="button" class="btn btn-secondary btn-sm shrink-0" @click="openRelatedPayment">Ver</button>
                </div>
                <div class="flex flex-wrap gap-2 pt-1">
                  <button v-if="Number(selectedInvoice.balance) > 0.005" type="button" class="btn btn-accent btn-sm" @click="goToPayment(selectedInvoice)">Registrar cobro</button>
                  <button type="button" class="btn btn-secondary btn-sm" @click="goToCreditNote(selectedInvoice)">Nota de crédito</button>
                </div>
              </div>
            </div>
          </div>
        </DocumentRelationsTabs>
      </div>
    </template>

    <FacturaVentaPrint :open="!!printData" :data="printData" @close="printData = null" />
    <ReasonModal
      :open="!!voidTarget"
      title="Anular factura"
      :message="`Se anulará la factura ${voidTarget?.internal_number || `#${voidTarget?.id || ''}`}.`"
      confirm-label="Anular factura"
      :busy="voiding"
      @cancel="voidTarget = null"
      @confirm="confirmVoid"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { api } from '../../services/api';
import { notify } from '../../composables/useToast';
import type {
  Article,
  BankAccount,
  Branch,
  CashRegister,
  CashSession,
  CompanySettings,
  ComprobanteType,
  Customer,
  PaymentMethod,
  SaleInvoice,
  SaleOrder,
  SaleQuote,
  Tax,
  UnitOfMeasure,
  Warehouse
} from '../../types';
import PageHeader from '../../components/PageHeader.vue';
import EmptyState from '../../components/EmptyState.vue';
import StatusBadge from '../../components/StatusBadge.vue';
import ArticleSearchInput from '../../components/ArticleSearchInput.vue';
import TaxSearchInput from '../../components/TaxSearchInput.vue';
import FacturaVentaPrint from './FacturaVentaPrint.vue';
import ReasonModal from '../../components/ReasonModal.vue';
import DocumentRelationsTabs from '../../components/accounting/DocumentRelationsTabs.vue';

type View = 'list' | 'create' | 'details';

const props = defineProps<{ docType?: string }>();
const isDeliveryInvoice = computed(() => props.docType === 'entrega');
const currentDocType = computed(() => (isDeliveryInvoice.value ? 'entrega' : 'factura'));

interface FormItem {
  key: number;
  search: string;
  articleId: number | null;
  code: string;
  product: string;
  uom: string;
  base_uom: string;
  conversion_factor: number;
  base_unit_price: number;
  qty: number;
  price: number;
  discount: number;
  taxId: number | null;
  taxName: string;
  taxRate: number;
  stock: number | null;
  sourceUom?: string | null;
  sourceBaseUom?: string | null;
  sourceFactor?: number;
  sourceArticleId?: number | null;
  sourcePrice?: number;
  availableQty?: number;
}

interface OriginLine {
  article_id?: number;
  code?: string;
  name?: string;
  uom?: string;
  base_uom?: string;
  conversion_factor?: number;
  qty?: number;
  qty_pendiente_facturar?: number;
  unit_price?: number;
  discount_amount?: number;
  tax_id?: number;
  tax_name?: string;
  tax_rate?: number;
}

interface OriginDocument {
  id?: number;
  customer_id?: number;
  customer_name?: string;
  date?: string;
  branch_id?: number;
  warehouse_id?: number;
  comprobante_type_id?: number;
  sale_type?: string;
  notes?: string;
  internal_number?: string;
  order_number?: string;
  quote_number?: string;
  items?: OriginLine[];
}

const statuses = ['Borrador', 'Emitida', 'Parcial', 'Pagada', 'Anulada'];

const route = useRoute();
const router = useRouter();

const view = ref<View>('list');
const loadingList = ref(false);
const loadingDetail = ref(false);
const loadingCatalogs = ref(false);
const originLoading = ref(false);
const appliedOriginKey = ref('');
const saving = ref(false);
const authorizing = ref(false);
const formError = ref('');
const voidTarget = ref<SaleInvoice | null>(null);
const voiding = ref(false);
const listSearch = ref('');
const statusFilter = ref('');

const invoices = ref<SaleInvoice[]>([]);
const orders = ref<SaleOrder[]>([]);
const quotes = ref<SaleQuote[]>([]);
const customers = ref<Customer[]>([]);
const branches = ref<Branch[]>([]);
const warehouses = ref<Warehouse[]>([]);
const comprobantes = ref<ComprobanteType[]>([]);
const methods = ref<PaymentMethod[]>([]);
const cashRegisters = ref<CashRegister[]>([]);
const openSessions = ref<CashSession[]>([]);
const accounts = ref<BankAccount[]>([]);
const uoms = ref<UnitOfMeasure[]>([]);
const company = ref<CompanySettings | null>(null);

const selectedInvoice = ref<SaleInvoice | null>(null);
const editingId = ref<number | null>(null);
const editingStatus = ref('');
const relationOrderId = ref(0);
const relationQuoteId = ref(0);
const relationSaving = ref(false);
const printData = ref<any>(null);
const originLabel = ref('');

let itemKey = 1;
const form = ref(createEmptyForm());

const activeBranches = computed(() => branches.value.filter((branch) => Number(branch.is_active) === 1));
const activeWarehouses = computed(() => warehouses.value.filter((warehouse) => Number(warehouse.is_active) === 1));
const saleComprobantes = computed(() => comprobantes.value.filter((type) => type.direction === 'venta' && Number(type.is_active) === 1));
const activeMethods = computed(() => methods.value.filter((method) => Number(method.is_active) === 1));
const activeAccounts = computed(() => accounts.value.filter((account) => Number(account.is_active) === 1));
const selectedCustomer = computed(() => customers.value.find((customer) => customer.id === form.value.customerId) || null);
const customerHasCredit = computed(() => Number(selectedCustomer.value?.has_credit) === 1);
const selectedMethod = computed(() => methods.value.find((method) => method.id === form.value.paymentMethodId) || null);

const grossAmount = computed(() => form.value.items.reduce((total, item) => total + round2(Number(item.qty || 0) * Number(item.price || 0)), 0));
const discountTotal = computed(() => form.value.items.reduce((total, item) => total + Number(item.discount || 0), 0));
const taxTotal = computed(() => form.value.items.reduce((total, item) => total + lineTax(item), 0));
const totalAmount = computed(() => round2(grossAmount.value - discountTotal.value + taxTotal.value));
const isIssuedEdit = computed(() => editingId.value !== null && editingStatus.value !== 'Borrador');

const dueDatePreview = computed(() => {
  if (!form.value.date) return '';
  const term = Number(selectedCustomer.value?.payment_term ?? 30);
  const base = new Date(`${form.value.date}T00:00:00`);
  if (Number.isNaN(base.getTime())) return '';
  base.setDate(base.getDate() + term);
  return base.toISOString().slice(0, 10);
});

const filteredInvoices = computed(() => {
  const term = listSearch.value.trim().toLowerCase();
  return invoices.value.filter((invoice) => {
    if (statusFilter.value && invoice.status !== statusFilter.value) return false;
    if (!term) return true;
    return `${invoice.ncf || ''} ${invoice.internal_number || ''} ${invoice.customer_name || ''}`
      .toLowerCase()
      .includes(term);
  });
});

const pendingCount = computed(() => filteredInvoices.value.filter((invoice) => Number(invoice.balance) > 0.005).length);
const invoicesTotal = computed(() => filteredInvoices.value.reduce((total, invoice) => total + Number(invoice.total || 0), 0));
const relatedPaymentId = computed(() => Number(selectedInvoice.value?.payments?.[0]?.payment_id || 0));
const relatedOrderId = computed(() => Number(
  selectedInvoice.value?.pedido_id
  || (selectedInvoice.value?.source_type === 'pedido' ? selectedInvoice.value?.source_id : 0)
  || 0
));
const relationOrders = computed(() => {
  const customerId = Number(selectedInvoice.value?.customer_id || 0);
  const currentId = relatedOrderId.value;
  return orders.value.filter((order) =>
    Number(order.customer_id) === customerId
    && (order.status !== 'Anulada' || Number(order.id) === currentId)
  );
});
const relationQuotes = computed(() => {
  const customerId = Number(selectedInvoice.value?.customer_id || 0);
  const currentId = Number(selectedInvoice.value?.quote_id || 0);
  return quotes.value.filter((quote) =>
    Number(quote.customer_id) === customerId
    && (quote.status !== 'Anulada' || Number(quote.id) === currentId)
  );
});

const headerTitle = computed(() => {
  if (view.value === 'list') return isDeliveryInvoice.value ? 'Facturas con despacho' : 'Facturas';
  if (view.value === 'details' && selectedInvoice.value) return selectedInvoice.value.internal_number || (isDeliveryInvoice.value ? 'Factura con despacho' : 'Factura de venta');
  if (editingId.value) return isDeliveryInvoice.value ? 'Editar factura con despacho' : 'Editar factura de venta';
  return isDeliveryInvoice.value ? 'Nueva factura con despacho' : 'Nueva factura de venta';
});

const headerSubtitle = computed(() => {
  if (view.value === 'list') {
    return isDeliveryInvoice.value
      ? 'Factura, CxC y despacho de mercancía en un solo documento.'
      : 'Emite facturas con NCF y registra el cobro.';
  }
  if (view.value === 'details') {
    if (selectedInvoice.value?.status === 'Borrador') {
      return isDeliveryInvoice.value
        ? 'Borrador: aún no se reserva NCF ni se registra el despacho.'
        : 'Borrador: aún no se reserva NCF.';
    }
    return isDeliveryInvoice.value
      ? 'Documento emitido. El despacho y los pagos ya fueron registrados.'
      : 'Documento emitido. Los pagos ya fueron registrados.';
  }
  return editingId.value
    ? 'Revisa el borrador y emítelo con el pago correspondiente.'
    : 'Selecciona el cliente, agrega artículos y define la forma de pago.';
});

function today() {
  return new Date().toISOString().slice(0, 10);
}

function createEmptyForm() {
  return {
    customerId: 0,
    date: today(),
    saleType: 'contado' as 'contado' | 'credito',
    branchId: 0,
    warehouseId: 0,
    comprobanteTypeId: 0,
    notes: '',
    deliveryDate: today(),
    deliveredTo: '',
    deliveryNotes: '',
    pedidoId: 0,
    pedidoNumber: '',
    sourceType: '',
    sourceId: 0,
    sourceNumber: '',
    items: [newItem()],
    paymentMethodId: 0,
    cashSessionId: 0,
    bankAccountId: 0,
    reference: ''
  };
}

function newItem(): FormItem {
  return {
    key: itemKey++,
    search: '',
    articleId: null,
    code: '',
    product: '',
    uom: 'UN',
    base_uom: 'UN',
    conversion_factor: 1,
    base_unit_price: 0,
    qty: 1,
    price: 0,
    discount: 0,
    taxId: null,
    taxName: '',
    taxRate: 0,
    stock: null
  };
}

onMounted(async () => {
  await Promise.all([loadInvoices(), loadCatalogs()]);
  await openFromQuery();
});

async function openFromQuery() {
  const origin = originFromQuery();
  const openRaw = String(route.query.open || '');
  if (origin) {
    const key = `${origin.type}:${origin.id}:${openRaw}`;
    if (appliedOriginKey.value === key && view.value === 'create') return;
    if (originLoading.value) return;
    originLoading.value = true;
    try {
      openCreate();
      const stateSource = origin.type === 'pedido' ? readSalesOrderOriginState(origin.id) : null;
      await applyOrigin(origin, stateSource);
      appliedOriginKey.value = key;
    } finally {
      originLoading.value = false;
    }
    return;
  }
  if (openRaw) {
    appliedOriginKey.value = '';
    await openInvoiceFromQuery();
    return;
  }
  const editId = route.query.edit || route.query.editar;
  if (editId) {
    appliedOriginKey.value = '';
    const found = invoices.value.find((invoice) => invoice.id === Number(editId));
    if (found) await openEdit(found);
  }
}

function readSalesOrderOriginState(orderId: number): OriginDocument | null {
  try {
    const state = (window.history.state as any)?.salesOrderOrigin;
    if (!state || Number(state.id) !== orderId) return null;
    const source = state as OriginDocument;
    const hasLines = (source.items || []).some((line) => Number(line.qty_pendiente_facturar ?? line.qty ?? 0) > 0.00005);
    return hasLines ? source : null;
  } catch {
    return null;
  }
}

async function openInvoiceFromQuery() {
  const openId = route.query.open;
  if (!openId) return;
  const id = Number(openId);
  if (!id) return;
  const found = invoices.value.find((invoice) => invoice.id === id);
  await viewDetails(found || ({ id } as SaleInvoice));
}

function originFromQuery(): { type: string; id: number } | null {
  const keys = ['pedido', 'cotizacion', 'factura'] as const;
  for (const key of keys) {
    const raw = route.query[key];
    const id = Number(raw);
    if (raw && Number.isFinite(id) && id > 0) return { type: key, id };
  }
  const customerId = Number(route.query.cliente);
  if (Number.isFinite(customerId) && customerId > 0) return { type: 'cliente', id: customerId };
  return null;
}

async function loadOriginDocument(origin: { type: string; id: number }): Promise<OriginDocument | null> {
  const endpoint = origin.type === 'factura' ? 'sales-invoices'
    : origin.type === 'pedido' ? 'sales-orders'
    : 'sales-quotes';
  return await api.get(`${endpoint}/${origin.id}`) as OriginDocument | null;
}

async function applyOrigin(origin: { type: string; id: number }, sourceOverride?: OriginDocument | null) {
  formError.value = '';
  form.value.sourceType = origin.type;
  form.value.sourceId = origin.id;
  try {
    if (origin.type === 'cliente') {
      form.value.customerId = origin.id;
      originLabel.value = `cliente #${origin.id}`;
      onCustomerChange();
      return;
    }
    const source = sourceOverride || await loadOriginDocument(origin);
    if (!source) throw new Error('No se encontró el documento origen.');
    form.value.customerId = Number(source.customer_id || 0);
    if (form.value.customerId && !customers.value.some((customer) => Number(customer.id) === form.value.customerId)) {
      customers.value = [...customers.value, {
        id: form.value.customerId,
        name: source.customer_name || `Cliente #${form.value.customerId}`,
        has_credit: 0,
        credit_limit: 0,
        is_active: 1
      } as Customer];
    }
    if (source.date) form.value.date = toDateInput(source.date);
    if (source.branch_id) form.value.branchId = Number(source.branch_id);
    if (source.warehouse_id) form.value.warehouseId = Number(source.warehouse_id);
    if (source.comprobante_type_id) form.value.comprobanteTypeId = Number(source.comprobante_type_id);
    if (source.sale_type) form.value.saleType = source.sale_type === 'credito' ? 'credito' : 'contado';
    if (source.notes)     form.value.notes = String(source.notes);
    form.value.sourceNumber = String(source.internal_number || source.order_number || source.quote_number || source.id || '');
    if (origin.type === 'pedido') {
      form.value.pedidoId = origin.id;
      form.value.pedidoNumber = form.value.sourceNumber;
    }
    const allLines = source.items || [];
    const lines = origin.type === 'pedido'
      ? allLines.filter((line) => Number(line.qty_pendiente_facturar ?? line.qty ?? 0) > 0.00005)
      : allLines;
    if (!lines.length) {
      notify('El pedido ya está facturado en su totalidad.', 'error');
      return;
    }
    form.value.items = lines.map((line) => {
      const factor = Number(line.conversion_factor || 1) || 1;
      const pending = Number(line.qty_pendiente_facturar ?? line.qty ?? 0);
      const isPedido = origin.type === 'pedido';
      return {
        key: itemKey++,
        search: `${line.code || ''} · ${line.name || ''}`,
        articleId: Number(line.article_id || 0) || null,
        code: String(line.code || ''),
        product: String(line.name || ''),
        uom: String(line.uom || line.base_uom || 'UN'),
        base_uom: String(line.base_uom || line.uom || 'UN'),
        conversion_factor: factor,
        base_unit_price: Number(line.unit_price || 0) / factor,
        qty: isPedido ? pending : Number(line.qty || 0),
        price: Number(line.unit_price || 0),
        discount: Number(line.discount_amount || 0),
        taxId: line.tax_id ? Number(line.tax_id) : null,
        taxName: String(line.tax_name || ''),
        taxRate: Number(line.tax_rate || 0),
        stock: null,
        sourceUom: isPedido ? String(line.uom || line.base_uom || 'UN') : undefined,
        sourceBaseUom: isPedido ? String(line.base_uom || line.uom || 'UN') : undefined,
        sourceFactor: isPedido ? factor : undefined,
        sourceArticleId: isPedido ? Number(line.article_id || 0) || null : undefined,
        sourcePrice: isPedido ? Number(line.unit_price || 0) : undefined,
        availableQty: isPedido ? pending : undefined
      };
    });
    originLabel.value = `${sourceTypeLabel(origin.type)} ${form.value.sourceNumber}`.trim();
    notify(`Datos cargados desde ${originLabel.value}.`, 'info');
  } catch (error: any) {
    originLabel.value = '';
    form.value.pedidoId = 0;
    form.value.pedidoNumber = '';
    form.value.sourceType = '';
    form.value.sourceId = 0;
    form.value.sourceNumber = '';
    notify(error.message || 'No se pudo cargar el documento origen; continúa desde cero.', 'warning');
  }
}

function sourceTypeLabel(type?: string | null) {
  if (type === 'factura') return 'factura';
  if (type === 'pedido') return 'pedido de venta';
  if (type === 'cotizacion') return 'cotización de venta';
  return type || '';
}

async function loadInvoices() {
  loadingList.value = true;
  try {
    const rows = await api.get(`/sales-invoices?doc_type=${currentDocType.value}`) as SaleInvoice[];
    invoices.value = (rows || []).filter((invoice) => (invoice.doc_type || 'factura') === currentDocType.value);
  } catch (error: any) {
    notify(error.message || 'No se pudieron cargar las facturas de venta', 'error');
  } finally {
    loadingList.value = false;
  }
}

async function loadCatalogs() {
  loadingCatalogs.value = true;
  try {
    const [customerRows, branchRows, warehouseRows, typeRows, methodRows, registerRows, sessionRows, accountRows, uomRows, settings, orderRows, quoteRows] = await Promise.all([
      api.get('/customers') as Promise<Customer[]>,
      api.get('/branches') as Promise<Branch[]>,
      api.get('/warehouses') as Promise<Warehouse[]>,
      api.get('/comprobante-types') as Promise<ComprobanteType[]>,
      api.get('/payment-methods') as Promise<PaymentMethod[]>,
      api.get('/cash-registers') as Promise<CashRegister[]>,
      api.get('/cash-sessions?status=Abierta') as Promise<CashSession[]>,
      api.get('/bank-accounts') as Promise<BankAccount[]>,
      api.get('/uom') as Promise<UnitOfMeasure[]>,
      api.get('/company-settings') as Promise<CompanySettings>,
      api.get('/sales-orders') as Promise<SaleOrder[]>,
      api.get('/sales-quotes') as Promise<SaleQuote[]>
    ]);
    orders.value = orderRows || [];
    quotes.value = quoteRows || [];
    customers.value = customerRows;
    branches.value = branchRows;
    warehouses.value = warehouseRows;
    comprobantes.value = typeRows;
    methods.value = methodRows;
    cashRegisters.value = registerRows;
    openSessions.value = sessionRows;
    accounts.value = accountRows;
    uoms.value = uomRows || [];
    company.value = settings;
  } catch (error: any) {
    notify(error.message || 'No se pudieron cargar los catálogos de venta', 'error');
  } finally {
    loadingCatalogs.value = false;
  }
}

function openCreate() {
  editingId.value = null;
  editingStatus.value = '';
  form.value = createEmptyForm();
  formError.value = '';
  originLabel.value = '';
  appliedOriginKey.value = '';
  if (activeBranches.value.length) form.value.branchId = activeBranches.value[0].id;
  if (activeWarehouses.value.length) {
    const preferred = activeWarehouses.value.find((warehouse) => Number(warehouse.is_default) === 1);
    form.value.warehouseId = (preferred || activeWarehouses.value[0]).id;
  }
  if (saleComprobantes.value.length) form.value.comprobanteTypeId = saleComprobantes.value[0].id;
  const cash = activeMethods.value.find((method) => Number(method.affects_cash) === 1);
  if (cash) form.value.paymentMethodId = cash.id;
  if (openSessions.value.length) form.value.cashSessionId = openSessions.value[0].id;
  view.value = 'create';
}

async function openEdit(invoice: SaleInvoice) {
  view.value = 'create';
  formError.value = '';
  loadingDetail.value = true;
  selectedInvoice.value = null;
  try {
    const full = await api.get(`/sales-invoices/${invoice.id}`) as SaleInvoice;
    if (full.status === 'Anulada') {
      notify('Las facturas anuladas no se pueden editar', 'error');
      view.value = 'list';
      return;
    }
    editingId.value = full.id;
    editingStatus.value = full.status || 'Borrador';
    form.value = {
      ...createEmptyForm(),
      customerId: Number(full.customer_id || 0),
      date: toDateInput(full.date),
      saleType: full.sale_type === 'credito' ? 'credito' : 'contado',
      branchId: Number(full.branch_id || 0),
      warehouseId: Number(full.warehouse_id || 0),
      comprobanteTypeId: Number(full.comprobante_type_id || 0),
      notes: full.notes || '',
      deliveryDate: toDateInput(full.delivery_date) || toDateInput(full.date),
      deliveredTo: full.delivered_to || '',
      deliveryNotes: full.delivery_notes || '',
      pedidoId: Number(full.pedido_id || 0) || (full.source_type === 'pedido' ? Number(full.source_id || 0) : 0),
      pedidoNumber: full.pedido_number || (full.source_type === 'pedido' ? full.source_number || '' : ''),
      sourceType: full.source_type || '',
      sourceId: Number(full.source_id || 0) || 0,
      sourceNumber: full.source_number || ''
    };
    originLabel.value = full.source_number ? `${sourceTypeLabel(full.source_type)} ${full.source_number}`.trim() : '';
    form.value.items = (full.items || []).map((line) => ({
      key: itemKey++,
      search: `${line.code || ''} · ${line.name || ''}`,
      articleId: Number(line.article_id || 0) || null,
      code: String(line.code || ''),
      product: String(line.name || ''),
      uom: String(line.uom || line.base_uom || 'UN'),
      base_uom: String(line.base_uom || line.uom || 'UN'),
      conversion_factor: Number(line.conversion_factor || 1) || 1,
      base_unit_price: Number(line.unit_price || 0) / (Number(line.conversion_factor || 1) || 1),
      qty: Number(line.qty || 0),
      price: Number(line.unit_price || 0),
      discount: Number(line.discount_amount || 0),
      taxId: line.tax_id ? Number(line.tax_id) : null,
      taxName: String(line.tax_name || ''),
      taxRate: Number(line.tax_rate || 0),
      stock: null
    }));
    if (!form.value.items.length) form.value.items = [newItem()];
    const cash = activeMethods.value.find((method) => Number(method.affects_cash) === 1);
    if (cash) form.value.paymentMethodId = cash.id;
    if (openSessions.value.length) form.value.cashSessionId = openSessions.value[0].id;
  } catch (error: any) {
    notify(error.message || 'No se pudo cargar la factura', 'error');
    view.value = 'list';
  } finally {
    loadingDetail.value = false;
  }
}

function toDateInput(value: any): string {
  if (!value) return '';
  if (value instanceof Date) return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;
  return String(value).slice(0, 10);
}

function backToList() {
  view.value = 'list';
  formError.value = '';
  editingId.value = null;
  editingStatus.value = '';
  selectedInvoice.value = null;
  originLabel.value = '';
  const hasQuery = Boolean(route.query.open || route.query.edit || route.query.editar || originFromQuery());
  if (hasQuery) router.replace({ path: currentPath() });
  loadCatalogs();
  loadInvoices();
}

function currentPath() {
  return isDeliveryInvoice.value ? '/ventas/facturas-despacho' : '/ventas/facturas';
}

function goToPayment(invoice: SaleInvoice) {
  router.push({
    path: '/ventas/cobros/registrar',
    query: { facturas: String(invoice.id), cliente: String(invoice.customer_id) }
  });
}

function goToCreditNote(invoice: SaleInvoice) {
  router.push({ path: '/ventas/notas-credito', query: { factura: String(invoice.id) } });
}

function goToOtherType(invoice: SaleInvoice) {
  router.push({
    path: isDeliveryInvoice.value ? '/ventas/facturas' : '/ventas/facturas-despacho',
    query: { factura: String(invoice.id) }
  });
}

function goToStockMovement(invoice: SaleInvoice) {
  router.push({
    path: '/inventario/movimientos',
    query: { source_id: String(invoice.id), movement_type: 'salida_venta' }
  });
}

function goToPedido(orderId: number) {
  router.push({ path: '/ventas/pedidos', query: { pedido: String(orderId), open: '1' } });
}

function goToCotizacion(quoteId: number) {
  router.push({ path: '/ventas/cotizaciones', query: { cotizacion: String(quoteId), open: '1' } });
}

function goToDelivery(deliveryId: number) {
  router.push({ path: '/inventario/despachos', query: { despacho: String(deliveryId), open: '1' } });
}

function viewSelectedDelivery() {
  if (selectedInvoice.value?.delivery_id) goToDelivery(selectedInvoice.value.delivery_id);
}

function goToDeliveryForInvoice(invoice: SaleInvoice) {
  router.push({ path: '/inventario/despachos', query: { factura: String(invoice.id), open: '1' } });
}

function openRelatedPayment() {
  if (relatedPaymentId.value) {
    router.push({ path: '/ventas/cobros/registrar', query: { ver: String(relatedPaymentId.value) } });
  }
}

watch(() => route.query, () => {
  void openFromQuery();
}, { deep: true });

watch(() => form.value.customerId, () => {
  if (!customerHasCredit.value && form.value.saleType === 'credito') form.value.saleType = 'contado';
});

function onCustomerChange() {
  const customer = selectedCustomer.value;
  if (!customer) return;
  const type = saleComprobantes.value.find((item) => item.code === customer.comprobante_type);
  if (type) form.value.comprobanteTypeId = type.id;
}

function onMethodChange() {
  if (selectedMethod.value && Number(selectedMethod.value.affects_cash) === 1) {
    form.value.cashSessionId = openSessions.value[0]?.id || 0;
  }
  if (selectedMethod.value && Number(selectedMethod.value.affects_bank) === 1) {
    form.value.bankAccountId = activeAccounts.value[0]?.id || 0;
  }
}

function selectArticle(item: FormItem, article: Article) {
  if (item.sourceUom && item.sourceArticleId && Number(article.id) !== Number(item.sourceArticleId)) {
    item.search = `${item.code} - ${item.product}`;
    notify('En una factura desde pedido se debe mantener el artículo y la unidad del pedido.', 'error');
    return;
  }
  const salePrice = Number(article.sale_price || 0);
  item.articleId = article.id;
  item.code = article.code;
  item.product = article.sales_name || article.name;
  item.search = `${article.code} - ${article.purchase_name || article.name}`;
  item.uom = article.uom_base || 'UN';
  item.base_uom = article.uom_base || 'UN';
  item.conversion_factor = 1;
  item.base_unit_price = salePrice;
  item.price = salePrice;
  item.taxId = article.tax_id ?? null;
  item.taxName = article.tax_name || '';
  item.taxRate = Number(article.tax_rate || 0);
  item.stock = Number(article.stock || 0);
  if (item.sourceUom) {
    const factor = Number(item.sourceFactor || 1) || 1;
    const sourcePrice = item.sourcePrice !== undefined ? Number(item.sourcePrice) : salePrice;
    item.uom = item.sourceUom;
    item.base_uom = item.sourceBaseUom || item.base_uom;
    item.conversion_factor = factor;
    item.base_unit_price = sourcePrice / factor;
    item.price = sourcePrice;
  }
}

function invalidateItem(item: FormItem) {
  item.articleId = null;
  item.code = '';
  item.product = '';
  item.uom = 'UN';
  item.base_uom = 'UN';
  item.conversion_factor = 1;
  item.base_unit_price = 0;
  item.price = 0;
  item.discount = 0;
  item.taxId = null;
  item.taxName = '';
  item.taxRate = 0;
  item.stock = null;
}

function clearItem(item: FormItem) {
  invalidateItem(item);
  item.qty = 1;
  item.search = '';
}

function selectTax(item: FormItem, tax: Tax) {
  item.taxId = tax.id;
  item.taxName = tax.name;
  item.taxRate = Number(tax.rate || 0);
}

function clearTax(item: FormItem) {
  item.taxId = null;
  item.taxName = '';
  item.taxRate = 0;
}

function uomOptions(item: FormItem) {
  return uoms.value.filter((unit) => String(unit.base_abbr || '').toUpperCase() === String(item.base_uom || '').toUpperCase());
}

function onUomChange(item: FormItem, event: Event) {
  const target = event.target as HTMLSelectElement;
  const uom = String(target.value || '');
  if (item.sourceUom && uom !== item.sourceUom) {
    target.value = item.sourceUom;
    notify(`La unidad debe ser ${item.sourceUom}, igual que en el pedido.`, 'error');
    return;
  }
  const unit = uoms.value.find((candidate) => candidate.abbr === uom && String(candidate.base_abbr || '').toUpperCase() === String(item.base_uom || '').toUpperCase());
  const factor = item.sourceUom && item.sourceFactor
    ? Number(item.sourceFactor)
    : unit ? Number(unit.conversion_factor || 1) || 1 : 1;
  item.uom = uom;
  item.conversion_factor = factor;
  item.price = round2(Number(item.base_unit_price || 0) * factor);
}

function onPriceInput(item: FormItem, event: Event) {
  const parsed = Number((event.target as HTMLInputElement).value);
  const price = Number.isFinite(parsed) ? parsed : 0;
  const factor = Number(item.conversion_factor || 1) || 1;
  item.base_unit_price = price / factor;
}

function addItem() {
  form.value.items.push(newItem());
}

function removeItem(index: number) {
  if (form.value.items.length <= 1) {
    notify('La factura debe conservar al menos una línea.', 'error');
    return;
  }
  form.value.items.splice(index, 1);
}

function lineSubtotal(item: FormItem) {
  return Math.max(0, round2(Number(item.qty || 0) * Number(item.price || 0) - Number(item.discount || 0)));
}

function lineTax(item: FormItem) {
  return round2(lineSubtotal(item) * Number(item.taxRate || 0) / 100);
}

function lineTotal(item: FormItem) {
  return round2(lineSubtotal(item) + lineTax(item));
}

function round2(value: number) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

async function viewDetails(invoice: SaleInvoice) {
  view.value = 'details';
  loadingDetail.value = true;
  selectedInvoice.value = null;
  try {
    selectedInvoice.value = await api.get(`/sales-invoices/${invoice.id}`) as SaleInvoice;
    relationOrderId.value = Number(selectedInvoice.value.pedido_id || 0);
    relationQuoteId.value = Number(selectedInvoice.value.quote_id || 0);
  } catch (error: any) {
    notify(error.message || 'No se pudo cargar la factura', 'error');
    view.value = 'list';
  } finally {
    loadingDetail.value = false;
  }
}

function onRelationOrderChange() {
  const order = orders.value.find((item) => Number(item.id) === relationOrderId.value);
  relationQuoteId.value = Number(order?.quote_id || 0);
}

async function saveInvoiceRelation() {
  if (!selectedInvoice.value) return;
  relationSaving.value = true;
  try {
    const updated = await api.put(`/sales-invoices/${selectedInvoice.value.id}/relationship`, {
      pedido_id: relationOrderId.value || null,
      quote_id: relationQuoteId.value || null
    }) as SaleInvoice;
    selectedInvoice.value = updated;
    relationOrderId.value = Number(updated.pedido_id || 0);
    relationQuoteId.value = Number(updated.quote_id || 0);
    const index = invoices.value.findIndex((invoice) => invoice.id === updated.id);
    if (index >= 0) invoices.value[index] = { ...invoices.value[index], ...updated };
    await loadInvoices();
    notify('Relación de la factura actualizada', 'success');
  } catch (error: any) {
    notify(error.message || 'No se pudo actualizar la relación', 'error');
  } finally {
    relationSaving.value = false;
  }
}

async function quickOpenCash() {
  if (!cashRegisters.value.length) {
    notify('No hay cajas registradas', 'error');
    return;
  }
  const register = cashRegisters.value.find((item) => Number(item.is_active) === 1) || cashRegisters.value[0];
  const amountText = window.prompt('Monto de apertura de caja:', '0');
  if (amountText === null) return;
  const opening = Number(amountText);
  if (!Number.isFinite(opening) || opening < 0) {
    notify('Monto de apertura inválido', 'warning');
    return;
  }
  try {
    const session = await api.post('/cash-sessions', {
      cash_register_id: register.id,
      opening_amount: opening,
      opened_by: 'Admin Usuario'
    }) as CashSession;
    openSessions.value = await api.get('/cash-sessions?status=Abierta') as CashSession[];
    form.value.cashSessionId = session.id;
    notify('Caja abierta correctamente.');
  } catch (error: any) {
    notify(error.message || 'No se pudo abrir la caja', 'error');
  }
}

function buildCorePayload() {
  return {
    customer_id: form.value.customerId,
    date: form.value.date,
    sale_type: form.value.saleType,
    branch_id: form.value.branchId || null,
    warehouse_id: form.value.warehouseId || null,
    comprobante_type_id: form.value.comprobanteTypeId,
    notes: form.value.notes,
    doc_type: currentDocType.value,
    pedido_id: form.value.pedidoId || null,
    pedido_number: form.value.pedidoNumber || null,
    source_type: form.value.sourceType || null,
    source_id: form.value.sourceId || null,
    source_number: form.value.sourceNumber || null,
    delivery_date: isDeliveryInvoice.value ? (form.value.deliveryDate || form.value.date) : null,
    delivered_to: isDeliveryInvoice.value ? (form.value.deliveredTo || null) : null,
    delivery_notes: isDeliveryInvoice.value ? (form.value.deliveryNotes || null) : null,
    items: form.value.items
      .filter((item) => item.articleId)
      .map((item) => ({
        article_id: item.articleId,
        uom: item.uom || item.base_uom || null,
        base_uom: item.base_uom || item.uom || null,
        conversion_factor: Number(item.conversion_factor || 1) || 1,
        base_qty: Number(item.qty) * (Number(item.conversion_factor || 1) || 1),
        qty: Number(item.qty),
        price: Number(item.price),
        discount_amount: Number(item.discount || 0),
        tax_id: item.taxId,
        tax_rate: Number(item.taxRate || 0)
      }))
  };
}

function validateCore(): boolean {
  formError.value = '';
  if (!form.value.customerId) {
    formError.value = 'Debe seleccionar un cliente.';
    return false;
  }
  if (!form.value.comprobanteTypeId) {
    formError.value = 'Debe seleccionar el tipo de comprobante.';
    return false;
  }
  const items = form.value.items.filter((item) => item.articleId);
  if (!items.length) {
    formError.value = 'Agrega al menos un artículo.';
    return false;
  }
  for (const item of items) {
    if (Number(item.qty) <= 0) {
      formError.value = `La cantidad de "${item.product}" debe ser mayor a cero.`;
      return false;
    }
    if (item.availableQty !== undefined && Number(item.qty) > Number(item.availableQty) + 0.00005) {
      formError.value = `La cantidad de "${item.product}" no puede superar el pendiente del pedido (${formatQty(item.availableQty)}).`;
      return false;
    }
    if (Number(item.price) < 0) {
      formError.value = `El precio de "${item.product}" no puede ser negativo.`;
      return false;
    }
    if (Number(item.discount) < 0 || Number(item.discount) > round2(Number(item.qty) * Number(item.price))) {
      formError.value = `El descuento de "${item.product}" no es válido.`;
      return false;
    }
  }
  return true;
}

function buildPayments(): any[] | null {
  if (form.value.saleType !== 'contado') return [];
  if (!form.value.paymentMethodId) {
    formError.value = 'Debe seleccionar un método de pago.';
    return null;
  }
  if (selectedMethod.value && Number(selectedMethod.value.affects_cash) === 1 && !form.value.cashSessionId) {
    formError.value = 'Debe seleccionar una sesión de caja abierta.';
    return null;
  }
  if (selectedMethod.value && Number(selectedMethod.value.affects_bank) === 1 && !form.value.bankAccountId) {
    formError.value = 'Debe seleccionar una cuenta bancaria.';
    return null;
  }
  return [{
    method_id: form.value.paymentMethodId,
    amount: totalAmount.value,
    cash_session_id: form.value.cashSessionId || null,
    bank_account_id: form.value.bankAccountId || null,
    reference: form.value.reference || null
  }];
}

async function authorizeSelected() {
  if (!selectedInvoice.value || selectedInvoice.value.status !== 'Borrador') return;
  authorizing.value = true;
  try {
    const saved = await api.post(`/sales-invoices/${selectedInvoice.value.id}/confirm`, {}) as SaleInvoice;
    selectedInvoice.value = saved;
    await loadInvoices();
    notify(`Factura ${saved.internal_number || `#${saved.id}`} autorizada`, 'success');
  } catch (error: any) {
    notify(error.message || 'No se pudo autorizar la factura', 'error');
  } finally {
    authorizing.value = false;
  }
}

async function submitInvoice(draft: boolean) {
  if (!validateCore()) return;
  const payments = isIssuedEdit.value ? [] : buildPayments();
  if (payments === null) return;

  saving.value = true;
  try {
    const payload = { ...buildCorePayload(), payments, draft };
    let saved: SaleInvoice;
    if (editingId.value) {
      saved = await api.put(`/sales-invoices/${editingId.value}`, payload) as SaleInvoice;
      if (!draft && !isIssuedEdit.value) saved = await api.post(`/sales-invoices/${editingId.value}/confirm`, {}) as SaleInvoice;
    } else {
      saved = await api.post('/sales-invoices', payload) as SaleInvoice;
    }
    notify(draft && !isIssuedEdit.value
      ? `Borrador ${saved.internal_number} guardado.`
      : `Factura ${saved.internal_number} ${isIssuedEdit.value ? 'actualizada' : isDeliveryInvoice.value ? 'emitida y despachada' : 'emitida'} correctamente.`);
    selectedInvoice.value = saved;
    view.value = 'details';
    await loadInvoices();
  } catch (error: any) {
    formError.value = error.message || (draft ? 'No se pudo guardar el borrador.' : 'No se pudo emitir la factura.');
    notify(formError.value, 'error');
  } finally {
    saving.value = false;
  }
}

function handleSave() {
  submitInvoice(false);
}

function handleSaveDraft() {
  submitInvoice(true);
}

function voidDraft(invoice: SaleInvoice) {
  voidTarget.value = invoice;
}

async function confirmVoid(reason: string) {
  if (!voidTarget.value) return;
  voiding.value = true;
  try {
    await api.post(`/sales-invoices/${voidTarget.value.id}/void`, { reason });
    voidTarget.value = null;
    view.value = 'list';
    selectedInvoice.value = null;
    notify('Factura anulada.');
    await loadInvoices();
  } catch (error: any) {
    notify(error.message || 'No se pudo anular la factura', 'error');
  } finally {
    voiding.value = false;
  }
}

async function openPrint(invoice: SaleInvoice) {
  try {
    const full = invoice.items ? invoice : await api.get(`/sales-invoices/${invoice.id}`) as SaleInvoice;
    printData.value = {
      company: company.value || { name: 'JACONT' },
      ncf: full.ncf,
      internalNumber: full.internal_number,
      docType: full.doc_type || 'factura',
      deliveryDate: full.delivery_date,
      deliveredTo: full.delivered_to,
      deliveryNumber: full.delivery_number,
      customerName: full.customer_name,
      customerRnc: full.customer_rnc,
      date: full.date,
      dueDate: full.due_date,
      saleType: full.sale_type,
      status: full.status,
      branchCode: full.branch_code,
      notes: full.notes,
      footer: company.value?.invoice_footer,
      subtotal: full.subtotal,
      discountTotal: full.discount_total,
      taxTotal: full.tax_total,
      total: full.total,
      paidTotal: full.paid_total,
      balance: full.balance,
      items: (full.items || []).map((item) => ({
        code: item.code,
        name: item.name,
        uom: item.uom,
        qty: item.qty,
        price: item.unit_price,
        discount: item.discount_amount,
        taxName: item.tax_name,
        taxRate: item.tax_rate,
        taxAmount: item.tax_amount,
        totalLine: item.total_line
      })),
      payments: full.payments || [],
      generatedAt: new Date()
    };
  } catch (error: any) {
    notify(error.message || 'No se pudo preparar la impresión', 'error');
  }
}

function money(value: any) {
  const amount = Number(value || 0);
  return `$${amount.toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatQty(value: any) {
  const amount = Number(value || 0);
  if (!Number.isFinite(amount)) return '0';
  return Number(amount.toFixed(4)).toLocaleString('es-DO');
}

function formatDate(value?: string | null) {
  if (!value) return '—';
  const raw = String(value);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? new Date(`${raw}T00:00:00`) : new Date(raw);
  if (Number.isNaN(date.getTime())) return raw;
  return new Intl.DateTimeFormat('es-DO', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(date);
}
</script>

<style scoped>
.invoice-lines-scroll {
  scrollbar-gutter: stable;
}
.invoice-lines-table thead th {
  position: sticky;
  top: 0;
  z-index: 10;
  background: #f8fafc;
}
.invoice-lines-table th:last-child,
.invoice-lines-table td:last-child {
  position: sticky;
  right: 0;
  z-index: 11;
  background: #ffffff;
  box-shadow: -2px 0 4px rgba(15, 23, 42, 0.06);
}
.invoice-lines-table th:last-child {
  z-index: 12;
  background: #f8fafc;
}
</style>
