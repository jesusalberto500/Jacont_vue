<template>
  <div>
    <PageHeader
      :eyebrow="view === 'list' ? 'Compras' : (isGastoView ? 'Factura de gasto' : 'Factura de compra')"
      :title="headerTitle"
      :subtitle="headerSubtitle"
    >
      <template #actions>
        <button v-if="view === 'list'" type="button" class="btn btn-accent" @click="openCreate">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          {{ isGastoView ? 'Nueva factura de gasto' : 'Nueva factura' }}
        </button>
        <template v-else>
          <button type="button" class="btn btn-secondary" @click="backToList">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Volver
          </button>
          <button v-if="view === 'details'" type="button" class="btn btn-secondary" @click="openPrint(selectedInvoice)">Imprimir</button>
          <button
            v-if="view === 'details' && selectedInvoice?.receipt_id"
            type="button"
            class="btn btn-secondary"
            @click="openReceipt(selectedInvoice?.receipt_id)"
          >
            Ver liquidación
          </button>
          <button
            v-if="view === 'details' && canReceive(selectedInvoice)"
            type="button"
            class="btn btn-accent"
            :disabled="receiving"
            @click="receiveGoods()"
          >
            {{ receiving ? 'Creando liquidación…' : 'Liquidar mercancía' }}
          </button>
          <button
            v-if="view === 'details' && selectedInvoice?.status !== 'Anulada'"
            type="button"
            class="btn btn-primary"
            @click="editInvoice()"
          >Editar factura</button>
          <button
            v-if="view === 'details' && selectedInvoice?.status !== 'Anulada'"
            type="button"
            class="btn btn-danger"
            :disabled="voiding"
            @click="voidInvoice(selectedInvoice)"
          >Anular factura</button>
          <button v-if="view === 'create' || view === 'edit'" type="submit" form="invoice-form" class="btn btn-primary" :disabled="saving">
            {{ saving ? 'Guardando…' : view === 'edit' ? 'Actualizar factura' : 'Guardar factura' }}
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
            <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Pendientes</p>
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
            <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Monto total</p>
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
            <input v-model="listSearch" type="search" class="input pl-9" placeholder="Buscar por factura o proveedor…" />
          </div>
          <div class="flex items-center gap-2">
            <label class="sr-only" for="invoice-status">Estado</label>
            <select id="invoice-status" v-model="statusFilter" class="select w-full sm:w-44">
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
          <table class="table-base min-w-[800px]">
            <thead>
              <tr>
                <th>Factura #</th>
                <th>Proveedor</th>
                <th>Tipo</th>
                <th>Fecha</th>
                <th>OC origen</th>
                <th class="text-right">Descuento</th>
                <th class="text-right">Total</th>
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
                    :title="isGastoView ? 'No hay facturas de gasto' : 'No hay facturas de compra'"
                    :description="isGastoView ? 'Registra la primera factura de gasto del proveedor (sin número de factura si corresponde).' : 'Registra la primera factura o conviértela desde una orden de compra.'"
                    :action-label="isGastoView ? 'Nueva factura de gasto' : 'Nueva factura'"
                    @action="openCreate"
                  />
                </td>
              </tr>
              <template v-else>
                <tr v-for="invoice in filteredInvoices" :key="invoice.id">
                  <td>
                    <button type="button" class="font-bold text-[#273e50] hover:text-[#00b3a0]" @click="viewDetails(invoice)">
                      {{ invoice.invoice_number || `FAC-${String(invoice.id).padStart(6, '0')}` }}
                    </button>
                  </td>
                  <td>{{ invoice.provider_name || '—' }}</td>
                  <td>
                    <span class="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
                      {{ docTypeLabel(invoice.doc_type || docTypeFromRoute) }}
                    </span>
                  </td>
                  <td>{{ formatDate(invoice.date) }}</td>
                  <td>{{ orderNumber(invoice.oc_id) }}</td>
                  <td class="text-right text-slate-500">{{ money(invoice.discount_total) }}</td>
                  <td class="text-right font-semibold text-slate-800">{{ money(invoice.total_amount) }}</td>
                  <td><StatusBadge :status="invoice.status" /></td>
                  <td>
                    <div class="flex justify-end gap-1">
                      <button type="button" class="btn btn-ghost btn-sm" @click="viewDetails(invoice)">Ver</button>
                      <button
                        v-if="canReceive(invoice)"
                        type="button"
                        class="btn btn-accent btn-sm"
                        :disabled="receiving"
                        title="Crear liquidación de mercancía a partir de esta factura"
                        @click="receiveGoods(invoice)"
                      >Recibir</button>
                      <button type="button" class="btn btn-ghost btn-sm" @click="openPrint(invoice)">Imprimir</button>
                      <button
                        v-if="invoice.status !== 'Anulada'"
                        type="button"
                        class="btn btn-danger btn-sm"
                        :disabled="voiding"
                        @click="voidInvoice(invoice)"
                      >Anular</button>
                      <button
                        v-if="invoice.status !== 'Anulada'"
                        type="button"
                        class="btn btn-ghost btn-sm"
                        @click="editInvoice(invoice)"
                      >Editar</button>
                    </div>
                  </td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>
      </section>
    </template>

    <template v-else>
      <div v-if="loadingDetail" class="card p-12 text-center text-sm text-slate-400">Cargando factura…</div>
      <form v-else id="invoice-form" class="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_320px]" @submit.prevent="handleSave">
        <div class="space-y-5">
          <section class="card-padded">
            <div class="mb-5 flex flex-wrap items-center justify-between gap-2">
              <h2 class="section-title">Datos generales</h2>
              <div v-if="view === 'details'" class="flex items-center gap-2">
                <StatusBadge :status="form.status" />
                <span v-if="selectedInvoice?.receipt_id" class="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                  Liquidación #{{ selectedInvoice.receipt_id }}
                </span>
              </div>
            </div>
            <div class="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <div class="md:col-span-1 xl:col-span-2">
                <label class="label" for="invoice-provider">Proveedor</label>
                <select id="invoice-provider" v-model="form.providerId" class="select" :disabled="readonly" required>
                  <option value="">Seleccione un proveedor</option>
                  <option v-for="provider in providers" :key="provider.id" :value="provider.id">{{ provider.name }}</option>
                </select>
              </div>
              <div>
                <label class="label" for="invoice-date">Fecha</label>
                <input id="invoice-date" v-model="form.date" type="date" class="input" :disabled="readonly" required />
              </div>
              <div>
                <label class="label" for="invoice-number">{{ isGastoView ? 'No. factura (opcional)' : 'No. factura' }}</label>
                <input id="invoice-number" v-model="form.invoiceNumber" type="text" class="input" :disabled="readonly" placeholder="Ej. B0100000123" />
              </div>
              <div>
                <label class="label">Tipo de documento</label>
                <div class="flex h-[42px] items-center rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-600">
                  {{ docTypeLabel(form.docType) }}
                </div>
              </div>
              <div v-if="!isMercanciaView">
                <span class="label">{{ isGastoView ? 'Cuenta contable del documento' : 'Cuenta contable para conceptos' }}</span>
                <AccountSelect
                  :model-value="form.expenseAccountId"
                  :disabled="readonly || saving"
                  :postable="true"
                  :searchable="false"
                  :placeholder="isGastoView ? 'Selecciona la cuenta del gasto' : 'Opcional para artículos; obligatoria para conceptos'"
                  @update:model-value="applyDocumentAccount"
                />
                <p class="field-hint">
                  {{ isGastoView ? 'Obligatoria: afecta directamente la cuenta seleccionada.' : 'Los artículos de compra se envían automáticamente a mercancía en tránsito; esta cuenta aplica solo a conceptos.' }}
                </p>
              </div>
              <div>
                <label class="label" for="invoice-order">OC origen</label>
                <select id="invoice-order" v-model="form.ocId" class="select" :disabled="readonly" @change="applyOrder">
                  <option value="">Sin orden asociada</option>
                  <option v-for="order in orders" :key="order.id" :value="order.id">
                    {{ order.order_number }} · {{ order.provider_name }}
                  </option>
                </select>
              </div>
              <div>
                <label class="label" for="invoice-status-input">Estado</label>
                <select id="invoice-status-input" v-model="form.status" class="select" :disabled="readonly">
                  <option v-for="status in statuses" :key="status" :value="status">{{ status }}</option>
                </select>
              </div>
              <div>
                <span class="label">Impuestos calculados</span>
                <div class="input flex items-center justify-end bg-slate-50 font-semibold text-slate-700">{{ money(taxAmount) }}</div>
              </div>
              <div>
                <label class="label" for="invoice-costs">Costos adicionales</label>
                <input id="invoice-costs" v-model.number="form.additionalCosts" type="number" min="0" step="0.01" class="input text-right" :disabled="readonly" />
              </div>
              <div class="md:col-span-2 xl:col-span-4">
                <label class="label" for="invoice-comment">Comentario</label>
                <textarea id="invoice-comment" v-model="form.notes" class="input min-h-[80px]" :disabled="readonly" placeholder="Comentario general de la factura…"></textarea>
              </div>
            </div>
          </section>

          <section class="card overflow-hidden">
            <div class="flex items-center justify-between border-b border-slate-200 p-4">
              <div>
                <h2 class="section-title">Detalle de compra</h2>
                <p class="mt-1 text-xs text-slate-400">
                {{ isGastoView ? 'Ingresa el concepto de gasto, la cantidad y el costo.' : 'Selecciona el artículo, la cantidad comprada y el costo unitario.' }}
              </p>
              </div>
              <button v-if="!readonly" type="button" class="btn btn-secondary btn-sm" @click="addItem">+ Agregar línea</button>
            </div>

            <div class="invoice-lines-scroll max-h-[70vh] overflow-auto overscroll-contain">
              <table class="invoice-lines-table w-full min-w-[1360px] text-left">
                <thead class="bg-slate-50">
                  <tr class="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th v-if="!isGastoView" class="w-32 px-3 py-3">Código</th>
                    <th class="px-3 py-3">{{ isGastoView ? 'Concepto' : 'Producto' }}</th>
                    <th class="w-24 px-3 py-3 text-center">U. Medida</th>
                    <th class="w-28 px-3 py-3 text-center">Cantidad</th>
                    <th class="w-32 px-3 py-3 text-center">Costo unit.</th>
                    <th class="w-32 px-3 py-3 text-center">Descuento</th>
                    <th v-if="!isMercanciaView" class="w-56 px-3 py-3">Cuenta contable</th>
                    <th class="w-44 px-3 py-3">Impuesto</th>
                    <th class="w-32 px-3 py-3 text-right">Total</th>
                    <th v-if="!readonly" class="w-12 px-3 py-3"></th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(item, index) in form.items" :key="item.key" class="border-t border-slate-100">
                    <td v-if="!isGastoView" class="px-3 py-2">
                      <input :value="item.code" type="text" class="input bg-slate-50 text-xs font-semibold" readonly placeholder="—" tabindex="-1" />
                    </td>
                    <td class="px-3 py-2">
                      <div v-if="!isGastoView && !readonly" class="mb-1 flex gap-1">
                        <button
                          type="button"
                          class="rounded px-2 py-0.5 text-[10px] font-bold uppercase"
                          :class="item.kind === 'articulo' ? 'bg-[#00b3a0] text-white' : 'bg-slate-100 text-slate-500'"
                          @click="setLineKind(item, 'articulo')"
                        >Artículo</button>
                        <button
                          type="button"
                          class="rounded px-2 py-0.5 text-[10px] font-bold uppercase"
                          :class="item.kind === 'concepto' ? 'bg-[#00b3a0] text-white' : 'bg-slate-100 text-slate-500'"
                          @click="setLineKind(item, 'concepto')"
                        >Concepto</button>
                      </div>
                      <input
                        v-if="isGastoView || item.kind === 'concepto'"
                        v-model="item.description"
                        type="text"
                        class="input"
                        :disabled="readonly"
                        :placeholder="isMercanciaView ? 'Concepto capitalizable en inventario' : 'Concepto (servicio, alquiler, luz, etc.)'"
                      />
                      <ArticleSearchInput
                        v-else-if="!readonly"
                        v-model="item.search"
                        @select="selectArticle(item, $event)"
                        @clear="clearItem(item)"
                        @search="invalidateItem(item)"
                      />
                      <input v-else :value="item.product" type="text" class="input bg-slate-50" readonly />
                    </td>
                    <td class="px-3 py-2">
                      <input
                        v-if="!isMercanciaView || item.kind === 'concepto'"
                        v-model="item.uom"
                        type="text"
                        class="input"
                        :disabled="readonly"
                        placeholder="UN"
                      />
                      <select v-else v-model="item.uom" class="select" :disabled="readonly || !item.code" @change="onUomChange(item)">
                        <option :value="item.baseUom">{{ item.baseUom }}</option>
                        <option v-for="unit in conversionsFor(item)" :key="unit.id" :value="unit.abbr">{{ unit.abbr }}</option>
                        <option v-if="item.uom && item.uom !== item.baseUom && !conversionsFor(item).some((unit) => unit.abbr === item.uom)" :value="item.uom">{{ item.uom }}</option>
                      </select>
                      <span v-if="Number(item.factor) !== 1" class="mt-1 block text-[11px] text-slate-500">
                        1 {{ item.uom }} = {{ item.factor }} {{ item.baseUom }}
                      </span>
                    </td>
                    <td class="px-3 py-2">
                      <input v-model.number="item.qty" type="number" min="0.0001" step="any" class="input text-center" :disabled="readonly || (!item.code && !item.description)" />
                    </td>
                    <td class="px-3 py-2">
                      <input v-model.number="item.price" type="number" min="0" step="0.01" class="input text-right" :disabled="readonly || (!item.code && !item.description)" />
                    </td>
                    <td class="px-3 py-2">
                      <input
                        v-model.number="item.discount"
                        type="number"
                        min="0"
                        :max="lineGross(item)"
                        step="0.01"
                        class="input text-right"
                        :disabled="readonly || (!item.code && !item.description)"
                      />
                    </td>
                    <td v-if="!isMercanciaView" class="px-3 py-2">
                      <div
                        v-if="isAutoGrniLine(item)"
                        class="flex h-[42px] items-center rounded-lg border border-emerald-200 bg-emerald-50 px-3 text-xs font-semibold text-emerald-700"
                        title="Se contabiliza automáticamente en la cuenta 1400 Recepción de mercancía en tránsito"
                      >
                        Mercancía en tránsito
                      </div>
                      <AccountSelect
                        v-else
                        v-model="item.expenseAccountId"
                        :disabled="readonly || saving"
                        :postable="true"
                        :searchable="false"
                        allow-create
                        placeholder="Cuenta contable"
                      />
                    </td>
                    <td class="px-3 py-2">
                      <TaxSearchInput
                        v-if="!readonly"
                        :model-value="item.taxId"
                        :label="item.taxName"
                        :disabled="saving || (!item.code && !item.articleId && !item.description)"
                        @select="selectTax(item, $event)"
                        @clear="clearTax(item)"
                      />
                      <div v-else class="text-sm">
                        <span v-if="item.taxName" class="font-medium text-slate-700">{{ item.taxName }}</span>
                        <span v-else class="text-slate-400">Sin impuesto</span>
                      </div>
                      <span v-if="Number(item.taxRate) > 0" class="mt-1 block text-[10px] text-slate-400">
                        {{ money(lineTax(item)) }}
                      </span>
                    </td>
                    <td class="px-3 py-2 text-right text-sm font-semibold text-slate-800">
                      {{ money(lineTotal(item)) }}
                    </td>
                    <td v-if="!readonly" class="px-3 py-2 text-center">
                      <button type="button" class="icon-btn !h-8 !w-8 !text-red-400 hover:!bg-red-50 hover:!text-red-600" title="Eliminar línea" @click="removeItem(index)">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </td>
                  </tr>
                  <tr v-if="!form.items.length">
                    <td :colspan="lineColspan" class="empty-row">Agrega al menos un artículo a la factura.</td>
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
                <dt class="text-slate-500">Subtotal bruto</dt>
                <dd class="font-semibold text-slate-800">{{ money(grossAmount) }}</dd>
              </div>
              <div class="flex items-center justify-between">
                <dt class="text-slate-500">Descuento</dt>
                <dd class="font-semibold text-slate-800">-{{ money(discountAmount) }}</dd>
              </div>
              <div class="flex items-center justify-between">
                <dt class="text-slate-500">Base imponible</dt>
                <dd class="font-semibold text-slate-800">{{ money(baseAmount) }}</dd>
              </div>
              <div class="flex items-center justify-between">
                <dt class="text-slate-500">Impuestos</dt>
                <dd class="font-semibold text-slate-800">{{ money(taxAmount) }}</dd>
              </div>
              <div class="flex items-center justify-between">
                <dt class="text-slate-500">Costos adicionales</dt>
                <dd class="font-semibold text-slate-800">{{ money(form.additionalCosts) }}</dd>
              </div>
              <div class="border-t border-slate-200 pt-3">
                <div class="flex items-center justify-between">
                  <dt class="font-semibold text-slate-700">Total</dt>
                  <dd class="text-xl font-bold text-[#273e50]">{{ money(totalAmount) }}</dd>
                </div>
              </div>
            </dl>

            <p v-if="formError" class="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {{ formError }}
            </p>

            <div v-if="!readonly" class="mt-5 space-y-2">
              <button type="submit" class="btn btn-primary w-full" :disabled="saving">
                {{ saving ? 'Guardando…' : view === 'edit' ? 'Actualizar factura' : 'Guardar factura' }}
              </button>
              <button type="button" class="btn btn-secondary w-full" @click="backToList">Cancelar</button>
            </div>
            <div v-else class="mt-5 space-y-2">
              <button type="button" class="btn btn-accent w-full" @click="editInvoice()">Editar factura</button>
              <button type="button" class="btn btn-secondary w-full" @click="openPrint(selectedInvoice)">Imprimir</button>
            </div>
          </section>

          <InvoiceAccountingPreview
            v-if="view === 'create' || view === 'edit'"
            :preview="accountingPreview"
            :error="accountingPreviewError"
            :loading="accountingPreviewLoading"
            :ready="accountingPreviewReady"
            @validate="validateAccounting"
          />

          <section v-if="form.ocId" class="card-padded">
            <h2 class="section-title">Orden asociada</h2>
            <p class="mt-2 text-sm font-bold text-[#273e50]">{{ orderNumber(form.ocId) }}</p>
            <p class="mt-1 text-xs text-slate-500">Puedes cargar sus líneas con el botón inferior.</p>
            <button v-if="!readonly" type="button" class="btn btn-secondary btn-sm mt-3 w-full" @click="applyOrder">Cargar líneas de la OC</button>
          </section>
        </aside>
      </form>

      <DocumentRelationsTabs
        v-if="view === 'details' && selectedInvoice"
        source-type="purchase_invoice"
        :source-id="selectedInvoice.id"
        :source-number="selectedInvoice.invoice_number || `FAC-${String(selectedInvoice.id).padStart(6, '0')}`"
        subtitle="Orden de compra asociada y liquidaciones generadas desde esta factura."
        section-class="mt-5"
      >
        <div class="mt-4 grid gap-5 lg:grid-cols-2">
          <div>
            <p class="text-xs font-bold uppercase tracking-wider text-slate-400">Orden de compra</p>
            <div class="mt-2 rounded-lg border border-slate-200 px-4 py-3">
              <template v-if="selectedInvoice.order_number">
                <p class="text-sm font-medium text-slate-700">OC {{ selectedInvoice.order_number }}</p>
                <button type="button" class="btn btn-secondary btn-sm mt-2" @click="openRelatedOrder">Ver orden</button>
              </template>
              <p v-else class="text-xs text-slate-400">Esta factura no está asociada a una orden de compra.</p>
            </div>
          </div>

          <div>
            <p class="text-xs font-bold uppercase tracking-wider text-slate-400">Liquidaciones</p>
            <div class="mt-2 space-y-2">
              <div
                v-for="receipt in selectedInvoice.related_receipts || []"
                :key="receipt.id"
                class="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-4 py-3"
              >
                <div>
                  <p class="text-sm font-medium text-slate-700">Liquidación {{ receipt.receipt_number }}</p>
                  <p class="mt-0.5 text-xs text-slate-400">{{ formatDate(receipt.date) }} · {{ money(receipt.receipt_total) }} · {{ receipt.status }}</p>
                </div>
                <button type="button" class="btn btn-secondary btn-sm shrink-0" @click="openRelatedReceipt(receipt)">Ver</button>
              </div>
              <p v-if="!(selectedInvoice.related_receipts || []).length" class="text-xs text-slate-400">
                Aún no hay liquidaciones vinculadas a esta factura.
              </p>
            </div>
          </div>
        </div>
      </DocumentRelationsTabs>
    </template>

    <FacturaCompraPrint :open="!!printData" :data="printData" @close="printData = null" />
    <ReasonModal
      :open="!!voidTarget"
      title="Anular factura"
      :message="`La factura ${voidTarget?.invoice_number || `#${voidTarget?.id || ''}`} quedará oculta. Si tiene pagos o cheques aplicados, también se anularán y se conservará el historial.`"
      confirm-label="Anular factura"
      :busy="voiding"
      @cancel="voidTarget = null"
      @confirm="confirmVoid"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { api } from '../../services/api';
import { notify } from '../../composables/useToast';
import type { AccountingModuleAccount, Article, Provider, PurchaseInvoice, PurchaseOrder, PurchaseOrderItem, RelatedReceipt, Tax, UnitOfMeasure } from '../../types';
import PageHeader from '../../components/PageHeader.vue';
import StatusBadge from '../../components/StatusBadge.vue';
import EmptyState from '../../components/EmptyState.vue';
import ArticleSearchInput from '../../components/ArticleSearchInput.vue';
import TaxSearchInput from '../../components/TaxSearchInput.vue';
import AccountSelect from '../../components/accounting/AccountSelect.vue';
import FacturaCompraPrint from './FacturaCompraPrint.vue';
import DocumentRelationsTabs from '../../components/accounting/DocumentRelationsTabs.vue';
import InvoiceAccountingPreview from '../../components/accounting/InvoiceAccountingPreview.vue';
import ReasonModal from '../../components/ReasonModal.vue';

type View = 'list' | 'create' | 'edit' | 'details';

interface FormItem {
  key: number;
  kind: 'articulo' | 'concepto';
  search: string;
  articleId: number | null;
  code: string;
  product: string;
  description: string;
  baseUom: string;
  uom: string;
  qty: number;
  price: number;
  discount: number;
  expenseAccountId: number | null;
  factor: number;
  taxId: number | null;
  taxName: string;
  taxRate: number;
}

const statuses = ['Pendiente', 'Recibida', 'Pagada', 'Sobrepagada', 'Anulada'];
const route = useRoute();
const router = useRouter();
const props = defineProps<{ docType?: string }>();
const routeDocType = String(props.docType || 'mercancia');
const docTypeFromRoute = routeDocType === 'gasto' ? 'gasto' : routeDocType === 'factura' ? 'factura' : 'mercancia';
const isGastoView = computed(() => docTypeFromRoute === 'gasto');
const isFacturaView = computed(() => docTypeFromRoute === 'factura');
const isMercanciaView = computed(() => docTypeFromRoute === 'mercancia');

function resolveArticleId(item: FormItem): number | null {
  if (item.articleId) return item.articleId;
  if (!item.code) return null;
  return articles.value.find((article) => String(article.code) === String(item.code))?.id ?? null;
}

function isAutoGrniLine(item: FormItem): boolean {
  return isFacturaView.value && item.kind === 'articulo' && Boolean(item.articleId || item.code);
}

const view = ref<View>('list');
const providers = ref<Provider[]>([]);
const invoices = ref<PurchaseInvoice[]>([]);
const orders = ref<PurchaseOrder[]>([]);
const articles = ref<Article[]>([]);
const uomList = ref<UnitOfMeasure[]>([]);
const selectedInvoice = ref<PurchaseInvoice | null>(null);
const printData = ref<any>(null);
const loadingList = ref(false);
const loadingDetail = ref(false);
const saving = ref(false);
const formError = ref('');
const listSearch = ref('');
const statusFilter = ref('');
const voidTarget = ref<PurchaseInvoice | null>(null);
const voiding = ref(false);
let itemKey = 0;
const defaultExpenseAccountId = ref<number | null>(null);
const accountingPreview = ref<any>(null);
const accountingPreviewError = ref('');
const accountingPreviewLoading = ref(false);
const accountingPreviewReady = ref(false);

const form = ref(createEmptyForm());

const readonly = computed(() => view.value === 'details');
const discountAmount = computed(() => form.value.items.reduce((total, item) => total + Number(item.discount || 0), 0));
const grossAmount = computed(() => form.value.items.reduce((total, item) => total + lineGross(item), 0));
const baseAmount = computed(() => form.value.items.reduce((total, item) => total + lineSubtotal(item), 0));
const taxAmount = computed(() => form.value.items.reduce((total, item) => total + lineTax(item), 0));
const lineColspan = computed(() => 8 + (isGastoView.value ? 0 : 1) + (isMercanciaView.value ? 0 : 1) + (readonly.value ? 0 : 1));
const totalAmount = computed(() => baseAmount.value + taxAmount.value + Number(form.value.additionalCosts || 0));

const headerTitle = computed(() => {
  const noun = isGastoView.value ? 'factura de gasto' : isFacturaView.value ? 'factura simple' : 'factura con recepción';
  if (view.value === 'create') return `Nueva ${noun}`;
  if (view.value === 'edit') return `Editar ${form.value.number || noun}`;
  if (view.value === 'details') return `Factura ${form.value.number || ''}`.trim();
  return isGastoView.value ? 'Facturas de gasto' : isFacturaView.value ? 'Facturas simples' : 'Facturas con recepción';
});

const headerSubtitle = computed(() => {
  if (view.value === 'list') {
    if (isGastoView.value) return 'Registra facturas de gastos de proveedores con cuenta contable obligatoria; no afectan inventario.';
    if (isFacturaView.value) return 'Facturas de compra sin recepción: los artículos van automáticamente a Mercancía en tránsito y requieren liquidación separada; los conceptos o servicios usan la cuenta contable elegida.';
    return 'Compra con recepción: la factura aumenta el inventario directamente con la cuenta configurada; no requiere liquidación adicional.';
  }
  if (view.value === 'details') return 'Consulta los montos, impuestos y líneas registradas.';
  return 'Completa los datos fiscales del proveedor y el detalle de la compra.';
});

const filteredInvoices = computed(() => {
  const term = listSearch.value.trim().toLowerCase();
  return invoices.value.filter((invoice) => {
    const matchesStatus = !statusFilter.value || invoice.status === statusFilter.value;
    const matchesType = (invoice.doc_type || 'mercancia') === docTypeFromRoute;
    const text = `${invoice.invoice_number || ''} ${invoice.provider_name || ''} ${invoice.id}`.toLowerCase();
    return matchesStatus && matchesType && (!term || text.includes(term));
  });
});

const pendingCount = computed(() => filteredInvoices.value.filter((invoice) => invoice.status === 'Pendiente').length);
const invoicesTotal = computed(() => filteredInvoices.value.reduce((total, invoice) => total + Number(invoice.total_amount || 0), 0));

function defaultLineKind(): 'articulo' | 'concepto' {
  return isGastoView.value ? 'concepto' : 'articulo';
}

function createEmptyForm() {
  return {
    id: null as number | null,
    number: '',
    docType: docTypeFromRoute,
    providerId: '' as number | string,
    date: new Date().toISOString().slice(0, 10),
    invoiceNumber: '',
    status: 'Pendiente',
    ocId: '' as number | string,
    additionalCosts: 0,
    notes: '',
    expenseAccountId: null,
    items: [newItem(null)] as FormItem[]
  };
}

function newItem(expenseAccountId: number | null = null, kind: 'articulo' | 'concepto' = defaultLineKind()): FormItem {
  itemKey += 1;
  return {
    key: itemKey,
    kind,
    articleId: null,
    code: '',
    product: '',
    description: '',
    uom: 'UN',
    baseUom: 'UN',
    qty: 1,
    price: 0,
    discount: 0,
    expenseAccountId,
    factor: 1,
    search: '',
    taxId: null,
    taxName: '',
    taxRate: 0
  };
}

function applyDocumentAccount(value: number | null) {
  const previousAccountId = form.value.expenseAccountId;
  form.value.expenseAccountId = value;
  for (const item of form.value.items) {
    if (isAutoGrniLine(item)) continue;
    if (!item.expenseAccountId || item.expenseAccountId === previousAccountId) {
      item.expenseAccountId = value;
    }
  }
}

function itemFromInvoice(item: any, fallbackAccountId: number | null = null): FormItem {
  const kind: 'articulo' | 'concepto' = item.article_id ? 'articulo' : 'concepto';
  const base = newItem(null, kind);
  return {
    ...base,
    articleId: item.article_id ?? null,
    code: item.article_code || '',
    product: item.article_name || item.description || '',
    description: item.description || item.article_name || '',
    uom: item.uom || item.uom_base || 'UN',
    baseUom: item.uom_base || item.uom || 'UN',
    qty: Number(item.qty_purchased ?? item.qty ?? 0),
    price: Number(item.unit_price ?? item.price ?? 0),
    discount: Number(item.discount_amount ?? 0),
    expenseAccountId: isMercanciaView.value || (isFacturaView.value && kind === 'articulo')
      ? null
      : (item.expense_account_id ?? (kind === 'concepto' ? fallbackAccountId : null)),
    factor: Number(item.conversion_factor ?? 1),
    search: kind === 'articulo' ? [item.article_code, item.article_name].filter(Boolean).join(' - ') : (item.description || ''),
    taxId: item.tax_id ?? null,
    taxName: item.tax_name || '',
    taxRate: Number(item.tax_rate ?? 0)
  };
}

function itemFromOrder(item: PurchaseOrderItem): FormItem {
  const base = newItem(null, 'articulo');
  const article = articles.value.find((candidate) => String(candidate.code) === String(item.article_code || ''));
  return {
    ...base,
    articleId: article?.id ?? null,
    code: item.article_code || '',
    product: item.product_name || '',
    uom: item.uom || 'UN',
    baseUom: article?.uom_base || item.uom || 'UN',
    qty: Number(item.qty ?? 0),
    price: Number(item.price ?? 0),
    discount: 0,
    expenseAccountId: isMercanciaView.value || isFacturaView.value ? null : form.value.expenseAccountId,
    factor: Number(item.conversion_factor ?? 1),
    search: [item.article_code, item.product_name].filter(Boolean).join(' - '),
    taxId: item.tax_id ?? null,
    taxName: item.tax_name || '',
    taxRate: Number(item.tax_rate ?? 0)
  };
}

async function loadInvoices() {
  loadingList.value = true;
  try {
    invoices.value = await api.get(`/purchase-invoices?doc_type=${docTypeFromRoute}`) as PurchaseInvoice[];
  } catch (error: any) {
    notify(error.message || 'No se pudieron cargar las facturas', 'error');
  } finally {
    loadingList.value = false;
  }
}

async function loadCatalogs() {
  try {
    const [providerRows, orderRows, articleRows, uomRows, moduleAccounts] = await Promise.all([
      api.get('/providers'),
      api.get('/purchase-orders'),
      api.get('/articles'),
      api.get('/uom'),
      api.get('/accounting/module-accounts')
    ]);
    providers.value = providerRows as Provider[];
    orders.value = orderRows as PurchaseOrder[];
    articles.value = articleRows as Article[];
    uomList.value = uomRows as UnitOfMeasure[];
    const configured = (moduleAccounts as AccountingModuleAccount[]).find(
      (row) => row.module_code === 'COMPRAS' && row.role === 'EXPENSE'
    );
    defaultExpenseAccountId.value = configured?.account_id ?? null;
  } catch (error: any) {
    notify(error.message || 'No se pudieron cargar los catálogos', 'error');
  }
}

function openRelatedOrder() {
  if (selectedInvoice.value?.oc_id) {
    router.push({ path: '/compras/orden-compra', query: { open: String(selectedInvoice.value.oc_id) } });
  }
}

function openRelatedReceipt(receipt: RelatedReceipt) {
  router.push({ path: '/inventario/recepciones', query: { open: String(receipt.id) } });
}

onMounted(async () => {
  await Promise.all([loadCatalogs(), loadInvoices()]);
  const openId = route.query.open;
  if (openId) {
    // Deep-link directo: ver la factura (ej. creada desde una orden de compra)
    const found = invoices.value.find((invoice) => invoice.id === Number(openId));
    if (found) await viewDetails(found);
    return;
  }
  const origin = route.query.oc;
  if (origin) {
    openCreate();
    form.value.ocId = Number(origin);
    await applyOrder();
  }
});

function selectArticle(item: FormItem, article: Article) {
  item.kind = 'articulo';
  item.articleId = article.id;
  item.code = article.code;
  item.product = article.purchase_name || article.name;
  item.description = '';
  item.expenseAccountId = null;
  item.baseUom = article.uom_base || 'UN';
  item.uom = item.baseUom;
  item.factor = 1;
  item.search = `${article.code} - ${item.product}`;
  item.taxId = article.tax_id ?? null;
  item.taxName = article.tax_name || '';
  item.taxRate = Number(article.tax_rate ?? 0);
}

function invalidateItem(item: FormItem) {
  item.kind = 'articulo';
  item.articleId = null;
  item.code = '';
  item.product = '';
  item.expenseAccountId = null;
  item.uom = 'UN';
  item.baseUom = 'UN';
  item.factor = 1;
  item.price = 0;
  item.taxId = null;
  item.taxName = '';
  item.taxRate = 0;
}

function clearItem(item: FormItem) {
  item.articleId = null;
  item.code = '';
  item.product = '';
  item.description = '';
  item.expenseAccountId = null;
  item.uom = 'UN';
  item.baseUom = 'UN';
  item.qty = 1;
  item.price = 0;
  item.factor = 1;
  item.search = '';
  item.taxId = null;
  item.taxName = '';
  item.taxRate = 0;
}

function setLineKind(item: FormItem, kind: 'articulo' | 'concepto') {
  if (item.kind === kind) return;
  clearItem(item);
  item.kind = kind;
  item.uom = 'UN';
  item.baseUom = 'UN';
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

function conversionsFor(item: FormItem) {
  return uomList.value.filter((unit) => unit.base_abbr === item.baseUom && unit.abbr !== item.baseUom);
}

function onUomChange(item: FormItem) {
  const unit = uomList.value.find((candidate) => candidate.abbr === item.uom);
  item.factor = unit ? Number(unit.conversion_factor) : 1;
}

function addItem() {
  form.value.items.push(newItem(form.value.expenseAccountId));
}

function removeItem(index: number) {
  if (form.value.items.length <= 1) {
    notify('La factura debe conservar al menos una línea.', 'warning');
    return;
  }
  form.value.items.splice(index, 1);
}

async function fetchInvoice(id: number) {
  return await api.get(`/purchase-invoices/${id}`) as PurchaseInvoice;
}

function openCreate() {
  form.value = createEmptyForm();
  selectedInvoice.value = null;
  formError.value = '';
  accountingPreview.value = null;
  accountingPreviewError.value = '';
  accountingPreviewReady.value = false;
  view.value = 'create';
}

function backToList() {
  view.value = 'list';
  formError.value = '';
  selectedInvoice.value = null;
  if (route.query.oc || route.query.open) {
    router.replace({ path: isGastoView.value ? '/compras/gastos' : isFacturaView.value ? '/compras/facturas' : '/compras/facturas-recepcion' });
  }
  loadInvoices();
}

async function viewDetails(invoice: PurchaseInvoice) {
  loadingDetail.value = true;
  try {
    const full = await fetchInvoice(invoice.id);
    selectedInvoice.value = full;
    form.value = {
      id: full.id,
      number: full.invoice_number || `FAC-${String(full.id).padStart(6, '0')}`,
      docType: full.doc_type || docTypeFromRoute,
      providerId: full.provider_id,
      date: full.date,
      invoiceNumber: full.invoice_number || '',
      status: full.status,
      ocId: full.oc_id ?? '',
      additionalCosts: Number(full.additional_costs || 0),
      notes: full.notes || '',
      expenseAccountId: isMercanciaView.value ? null : (full.expense_account_id ?? null),
      items: (full.items || []).map((item) => itemFromInvoice(item, isMercanciaView.value ? null : (full.expense_account_id ?? null)))
    };
    if (!form.value.items.length) form.value.items = [newItem(form.value.expenseAccountId)];
    accountingPreview.value = null;
    accountingPreviewError.value = '';
    accountingPreviewReady.value = false;
    view.value = 'details';
  } catch (error: any) {
    notify(error.message || 'No se pudo cargar la factura', 'error');
  } finally {
    loadingDetail.value = false;
  }
}

async function editInvoice(invoice?: PurchaseInvoice | null) {
  const source = invoice || selectedInvoice.value;
  if (!source) return;
  try {
    const full = source.items?.length ? source : await fetchInvoice(source.id);
    selectedInvoice.value = full;
    form.value = {
      id: full.id,
      number: full.invoice_number || `FAC-${String(full.id).padStart(6, '0')}`,
      docType: full.doc_type || docTypeFromRoute,
      providerId: full.provider_id,
      date: full.date,
      invoiceNumber: full.invoice_number || '',
      status: full.status,
      ocId: full.oc_id ?? '',
      additionalCosts: Number(full.additional_costs || 0),
      notes: full.notes || '',
      expenseAccountId: isMercanciaView.value ? null : (full.expense_account_id ?? null),
      items: (full.items || []).map((item) => itemFromInvoice(item, isMercanciaView.value ? null : (full.expense_account_id ?? null)))
    };
    if (!form.value.items.length) form.value.items = [newItem(form.value.expenseAccountId)];
    formError.value = '';
    accountingPreview.value = null;
    accountingPreviewError.value = '';
    accountingPreviewReady.value = false;
    view.value = 'edit';
  } catch (error: any) {
    notify(error.message || 'No se pudo cargar la factura', 'error');
  }
}

async function applyOrder() {
  if (!form.value.ocId) return;
  const orderId = Number(form.value.ocId);
  try {
    const order = await api.get(`/purchase-orders/${orderId}`) as PurchaseOrder;
    form.value.providerId = order.provider_id;
    form.value.date = order.date;
    form.value.notes = order.notes || '';
    form.value.items = (order.items || []).map(itemFromOrder);
    if (!form.value.items.length) form.value.items = [newItem(form.value.expenseAccountId)];
    notify(`Líneas cargadas desde ${order.order_number}.`, 'info');
  } catch (error: any) {
    notify(error.message || 'No se pudo cargar la orden', 'error');
  }
}

function buildPayload() {
  return {
    doc_type: form.value.docType,
    provider_id: Number(form.value.providerId),
    date: form.value.date,
    invoice_number: form.value.invoiceNumber,
    status: form.value.status,
    oc_id: form.value.ocId || null,
    additional_costs: Number(form.value.additionalCosts || 0),
    expense_account_id: isMercanciaView.value ? null : (form.value.expenseAccountId || null),
    notes: form.value.notes,
    items: form.value.items
      .filter((item) => item.code || item.articleId || item.description.trim())
      .map((item) => ({
        article_id: resolveArticleId(item),
        code: item.code || undefined,
        description: item.description.trim() || undefined,
        qty: Number(item.qty),
        price: Number(item.price),
        discount_amount: Number(item.discount || 0),
        expense_account_id: isAutoGrniLine(item) ? null : (item.expenseAccountId || null),
        conversion_factor: Number(item.factor) || 1,
        uom: item.uom,
        tax_id: item.taxId
      }))
  };
}

function validateForm() {
  if (!form.value.providerId) return 'Selecciona un proveedor.';
  if (!form.value.date) return 'Indica la fecha de la factura.';
  const validItems = form.value.items.filter(
    (item) => item.code || item.articleId || item.description.trim()
  );
  if (!validItems.length) {
    return isMercanciaView.value ? 'Agrega al menos un artículo.' : 'Agrega al menos un concepto o artículo.';
  }
  for (const item of validItems) {
    const label = item.product || item.description || item.code || 'la línea';
    if (!Number.isFinite(Number(item.qty)) || Number(item.qty) <= 0) return `La cantidad de ${label} debe ser mayor a cero.`;
    if (!Number.isFinite(Number(item.price)) || Number(item.price) < 0) return `El costo de ${label} no es válido.`;
    if (!Number.isFinite(Number(item.discount)) || Number(item.discount) < 0) return `El descuento de ${label} no es válido.`;
    if (Number(item.discount) > lineGross(item)) return `El descuento de ${label} no puede superar el importe de la línea.`;
    const requiresAccount = !isMercanciaView.value
      && (isGastoView.value || item.kind === 'concepto' || (!item.articleId && !item.code));
    if (requiresAccount && !item.expenseAccountId && !form.value.expenseAccountId) {
      return `Selecciona la cuenta contable del concepto ${label}.`;
    }
  }
  return '';
}

async function validateAccounting() {
  accountingPreviewLoading.value = true;
  accountingPreviewError.value = '';
  try {
    const payload = buildPayload();
    const preview = await api.post('/accounting/invoice-preview', payload) as any;
    accountingPreview.value = preview;
    accountingPreviewReady.value = true;
    if (!preview.balanced) {
      accountingPreviewError.value = `El asiento no cuadra: debe ${money(preview.debitTotal)} / haber ${money(preview.creditTotal)}.`;
      return false;
    }
    return true;
  } catch (error: any) {
    accountingPreview.value = null;
    accountingPreviewError.value = error.message || 'No se pudo validar el asiento contable.';
    return false;
  } finally {
    accountingPreviewLoading.value = false;
  }
}

async function handleSave() {
  formError.value = validateForm();
  if (formError.value) {
    notify(formError.value, 'warning');
    return;
  }
  if (!(await validateAccounting())) {
    notify(accountingPreviewError.value || 'Revisa el asiento contable antes de guardar.', 'warning');
    return;
  }

  saving.value = true;
  try {
    const payload = buildPayload();

    let saved: PurchaseInvoice;
    if (view.value === 'edit' && form.value.id) {
      saved = await api.put(`/purchase-invoices/${form.value.id}`, payload) as PurchaseInvoice;
      notify('Factura actualizada correctamente.');
    } else {
      saved = await api.post('/purchase-invoices', payload) as PurchaseInvoice;
      notify('Factura registrada correctamente.');
    }

    await loadInvoices();
    selectedInvoice.value = saved;
    form.value = {
      id: saved.id,
      number: saved.invoice_number || `FAC-${String(saved.id).padStart(6, '0')}`,
      docType: saved.doc_type || docTypeFromRoute,
      providerId: saved.provider_id,
      date: saved.date,
      invoiceNumber: saved.invoice_number || '',
      status: saved.status,
      ocId: saved.oc_id ?? '',
      additionalCosts: Number(saved.additional_costs || 0),
      notes: saved.notes || '',
      expenseAccountId: isMercanciaView.value ? null : (saved.expense_account_id ?? null),
      items: (saved.items || []).map((item) => itemFromInvoice(item, isMercanciaView.value ? null : (saved.expense_account_id ?? null)))
    };
    if (!form.value.items.length) form.value.items = [newItem(form.value.expenseAccountId)];
    view.value = 'details';
  } catch (error: any) {
    formError.value = error.message || 'No se pudo guardar la factura.';
    notify(formError.value, 'error');
  } finally {
    saving.value = false;
  }
}

function voidInvoice(invoice: PurchaseInvoice | null) {
  if (invoice) voidTarget.value = invoice;
}

async function confirmVoid(reason: string) {
  const target = voidTarget.value;
  if (!target) return;
  voiding.value = true;
  try {
    await api.post(`/purchase-invoices/${target.id}/void`, { reason });
    voidTarget.value = null;
    notify('Factura anulada y ocultada correctamente.', 'success');
    await loadInvoices();
    if (view.value === 'details' && selectedInvoice.value?.id === target.id) {
      const refreshed = await api.get<PurchaseInvoice>(`/purchase-invoices/${target.id}`);
      selectedInvoice.value = refreshed;
      form.value.status = refreshed.status;
    }
  } catch (error: any) {
    notify(error.message || 'No se pudo anular la factura', 'error');
  } finally {
    voiding.value = false;
  }
}

function findProvider(id: any) {
  return providers.value.find((provider) => String(provider.id) === String(id)) || null;
}

function canReceive(invoice?: PurchaseInvoice | null) {
  const target = invoice || selectedInvoice.value;
  if (!target) return false;
  const docType = String(target.doc_type || '').toLowerCase();
  const isSimpleInvoice = ['factura', 'compra', 'simple'].includes(docType);
  return isSimpleInvoice && !target.receipt_id && target.status !== 'Anulada';
}

const receiving = ref(false);

function openReceipt(receiptId?: number | null) {
  if (!receiptId) return;
  router.push({ path: '/inventario/recepciones', query: { open: String(receiptId) } });
}

async function receiveGoods(invoice?: PurchaseInvoice | null) {
  const target = invoice || selectedInvoice.value;
  if (!target || receiving.value) return;
  receiving.value = true;
  try {
    const created = await api.post(`/goods-receipts/from-invoice/${target.id}`, {}) as any;
    notify('Liquidación creada. Confírmala en "Liquidación de mercancía" para aumentar el inventario.', 'success');
    await loadInvoices();
    router.push({ path: '/inventario/recepciones', query: created?.id ? { open: String(created.id) } : {} });
  } catch (error: any) {
    notify(error.message || 'No se pudo crear la liquidación de mercancía.', 'error');
  } finally {
    receiving.value = false;
  }
}

function orderNumber(id: any) {
  if (!id) return '—';
  return orders.value.find((order) => String(order.id) === String(id))?.order_number || '—';
}

async function openPrint(invoice?: PurchaseInvoice | null) {
  if (!invoice) return;
  try {
    const full = invoice.items?.length ? invoice : await fetchInvoice(invoice.id);
    printData.value = {
      id: full.id,
      invoiceNumber: full.invoice_number || `FAC-${String(full.id).padStart(6, '0')}`,
      docType: full.doc_type || docTypeFromRoute,
      date: full.date,
      status: full.status,
      ocNumber: orderNumber(full.oc_id),
      provider: findProvider(full.provider_id),
      providerName: full.provider_name || findProvider(full.provider_id)?.name || '',
      items: (full.items || []).map((item) => ({
        code: item.article_code || '',
        product: item.article_name || '',
        uom: item.uom || item.uom_base || 'UN',
        qty: Number(item.qty_purchased ?? 0),
        price: Number(item.unit_price ?? 0),
        discountAmount: Number(item.discount_amount ?? 0),
        taxName: item.tax_name || '',
        taxRate: Number(item.tax_rate ?? 0),
        taxAmount: Number(item.tax_amount ?? 0)
      })),
      grossAmount: round2(Number(full.base_amount || 0) + Number(full.discount_total || 0)),
      discountTotal: Number(full.discount_total || 0),
      baseAmount: Number(full.base_amount || 0),
      taxAmount: Number(full.tax_amount || 0),
      additionalCosts: Number(full.additional_costs || 0),
      total: Number(full.total_amount || 0),
      generatedAt: new Date()
    };
  } catch (error: any) {
    notify(error.message || 'No se pudo preparar la impresión', 'error');
  }
}

function lineGross(item: FormItem) {
  return round2(Number(item.qty || 0) * Number(item.price || 0));
}

function lineSubtotal(item: FormItem) {
  return round2(lineGross(item) - Number(item.discount || 0));
}

function lineTax(item: FormItem) {
  return round2(lineSubtotal(item) * Number(item.taxRate || 0) / 100);
}

function lineTotal(item: FormItem) {
  return lineSubtotal(item) + lineTax(item);
}

function round2(value: number) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function docTypeLabel(value?: string | null) {
  if (value === 'factura') return 'Factura simple';
  if (value === 'gasto') return 'Gasto';
  return 'Compra con recepción';
}

function money(value: any) {
  const amount = Number(value || 0);
  return `$${amount.toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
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
.invoice-lines-table th {
  position: sticky;
  top: 0;
  z-index: 10;
  background: #f8fafc;
}
.invoice-lines-table tbody tr {
  vertical-align: top;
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
