<template>
  <div>
    <PageHeader
      :eyebrow="view === 'list' ? 'Compras' : 'Orden de compra'"
      :title="headerTitle"
      :subtitle="headerSubtitle"
    >
      <template #actions>
        <button v-if="view === 'list'" type="button" class="btn btn-accent" @click="openCreate">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          Nueva orden
        </button>
        <template v-else>
          <button type="button" class="btn btn-secondary" @click="backToList">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Volver
          </button>
          <button v-if="view === 'details'" type="button" class="btn btn-secondary" @click="openPrint(selectedOrder)">
            Imprimir
          </button>
          <button
            v-if="view === 'details'"
            type="button"
            class="btn btn-secondary"
            @click="goToInvoice(selectedOrder, 'factura')"
          >
            {{ selectedOrder?.invoice_id ? (selectedOrder.invoice_doc_type === 'mercancia' ? 'Ver factura con recepción' : 'Ver factura de compra') : 'Factura de compra' }}
          </button>
          <button
            v-if="view === 'details'"
            type="button"
            class="btn btn-secondary"
            :disabled="!!selectedOrder?.invoice_id || !!selectedOrder?.receipt_id"
            @click="goToInvoice(selectedOrder, 'mercancia')"
          >
            Factura con recepción
          </button>
          <button
            v-if="view === 'details'"
            type="button"
            class="btn btn-accent"
            :disabled="busyReceipt"
            @click="openReceipt(selectedOrder)"
          >
            {{ busyReceipt ? 'Creando…' : selectedOrder?.receipt_id ? 'Ver liquidación' : 'Liquidación de mercancía' }}
          </button>
          <button v-if="view === 'details'" type="button" class="btn btn-primary" @click="editOrder">
            Editar orden
          </button>
          <button v-if="view === 'create' || view === 'edit'" type="submit" form="order-form" class="btn btn-primary" :disabled="saving">
            <svg v-if="saving" class="h-4 w-4 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden="true">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>
            </svg>
            {{ saving ? 'Guardando…' : view === 'edit' ? 'Actualizar orden' : 'Guardar orden' }}
          </button>
        </template>
      </template>
    </PageHeader>

    <template v-if="view === 'list'">
      <section class="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div class="stat-card">
          <div>
            <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Órdenes</p>
            <p class="mt-1 text-2xl font-bold text-[#273e50]">{{ orders.length }}</p>
          </div>
          <span class="rounded-lg bg-blue-50 p-2 text-blue-600">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </span>
        </div>
        <div class="stat-card">
          <div>
            <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Abiertas</p>
            <p class="mt-1 text-2xl font-bold text-[#273e50]">{{ openCount }}</p>
          </div>
          <span class="rounded-lg bg-cyan-50 p-2 text-cyan-600">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </span>
        </div>
        <div class="stat-card">
          <div>
            <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Monto total</p>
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
            <input v-model="listSearch" type="search" class="input pl-9" placeholder="Buscar por OC o proveedor…" />
          </div>
          <div class="flex items-center gap-2">
            <label class="sr-only" for="status-filter">Estado</label>
            <select id="status-filter" v-model="statusFilter" class="select w-full sm:w-44">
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
          <table class="table-base min-w-[820px]">
            <thead>
              <tr>
                <th>OC #</th>
                <th>Proveedor</th>
                <th>Fecha</th>
                <th class="text-right">Líneas</th>
                <th class="text-right">Total</th>
                <th>Estado</th>
                <th class="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="loadingList">
                <td colspan="7" class="empty-row">Cargando órdenes…</td>
              </tr>
              <tr v-else-if="!filteredOrders.length">
                <td colspan="7" class="p-0">
                  <EmptyState
                    title="No hay órdenes de compra"
                    description="Crea la primera orden para comenzar a registrar adquisiciones."
                    action-label="Nueva orden"
                    @action="openCreate"
                  />
                </td>
              </tr>
              <template v-else>
                <tr v-for="order in filteredOrders" :key="order.id">
                  <td>
                    <button type="button" class="font-bold text-[#273e50] hover:text-[#00b3a0]" @click="viewDetails(order)">
                      {{ order.order_number || fallbackNumber(order.id) }}
                    </button>
                  </td>
                  <td>{{ order.provider_name || '—' }}</td>
                  <td>{{ formatDate(order.date) }}</td>
                  <td class="text-right">{{ order.item_count ?? '—' }}</td>
                  <td class="text-right font-semibold text-slate-800">{{ money(order.total) }}</td>
                  <td><StatusBadge :status="order.status" /></td>
                  <td>
                    <div class="flex justify-end gap-1">
                      <button type="button" class="btn btn-ghost btn-sm" @click="viewDetails(order)">Ver</button>
                      <button type="button" class="btn btn-ghost btn-sm" @click="openPrint(order)">Imprimir</button>
                      <button type="button" class="btn btn-ghost btn-sm !text-[#00b3a0]" @click="goToInvoice(order)">Facturar</button>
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
      <div v-if="loadingDetail" class="card p-12 text-center text-sm text-slate-400">Cargando orden…</div>
      <form v-else id="order-form" class="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_320px]" @submit.prevent="handleSave">
        <div class="space-y-5">
          <section class="card-padded">
            <div class="mb-5 flex items-center justify-between">
              <h2 class="section-title">Datos generales</h2>
              <span v-if="view === 'details'" class="text-sm font-bold text-[#273e50]">{{ form.number }}</span>
            </div>
            <div class="grid gap-4 md:grid-cols-3">
              <div class="md:col-span-1">
                <label class="label" for="provider">Proveedor</label>
                <select id="provider" v-model="form.providerId" class="select" :disabled="readonly" required>
                  <option value="">Seleccione un proveedor</option>
                  <option v-for="provider in providers" :key="provider.id" :value="provider.id">
                    {{ provider.name }}
                  </option>
                </select>
              </div>
              <div>
                <label class="label" for="order-date">Fecha</label>
                <input id="order-date" v-model="form.date" type="date" class="input" :disabled="readonly" required />
              </div>
              <div>
                <label class="label" for="order-status">Estado</label>
                <select id="order-status" v-model="form.status" class="select" :disabled="readonly">
                  <option v-for="status in statuses" :key="status" :value="status">{{ status }}</option>
                </select>
              </div>
              <div class="md:col-span-3">
                <label class="label" for="order-comment">Comentario</label>
                <textarea id="order-comment" v-model="form.notes" class="input min-h-[80px]" :disabled="readonly" placeholder="Comentario general de la orden…"></textarea>
              </div>
            </div>
          </section>

          <section class="card overflow-visible">
            <div class="flex items-center justify-between border-b border-slate-200 p-4">
              <div>
                <h2 class="section-title">Artículos</h2>
                <p class="mt-1 text-xs text-slate-400">Busca por código o nombre y define cantidad y precio.</p>
              </div>
              <button v-if="!readonly" type="button" class="btn btn-secondary btn-sm" @click="addItem">
                + Agregar línea
              </button>
            </div>

            <div class="overflow-visible">
              <table class="w-full min-w-[1080px] text-left">
                <thead class="bg-slate-50">
                  <tr class="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th class="w-32 px-3 py-3">Código</th>
                    <th class="px-3 py-3">Producto</th>
                    <th class="w-32 px-3 py-3">U. medida</th>
                    <th class="w-24 px-3 py-3 text-center">Cantidad</th>
                    <th class="w-28 px-3 py-3 text-center">Cant. base</th>
                    <th class="w-32 px-3 py-3 text-center">Precio unit.</th>
                    <th class="w-44 px-3 py-3">Impuesto</th>
                    <th class="w-32 px-3 py-3 text-right">Total</th>
                    <th v-if="!readonly" class="w-12 px-3 py-3"></th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(item, index) in form.items" :key="item.key" class="border-t border-slate-100">
                    <td class="px-3 py-2">
                      <input :value="item.code" type="text" class="input bg-slate-50 text-xs font-semibold" readonly placeholder="—" tabindex="-1" />
                    </td>
                    <td class="px-3 py-2">
                      <ArticleSearchInput
                        v-if="!readonly"
                        v-model="item.search"
                        :disabled="saving"
                        @select="selectArticle(item, $event)"
                        @clear="clearItem(item)"
                        @search="invalidateItem(item)"
                      />
                      <input v-else :value="item.product" type="text" class="input bg-slate-50" readonly />
                    </td>
                    <td class="px-3 py-2">
                      <select v-model="item.uom" class="select" :disabled="readonly || !item.code" @change="onUomChange(item)">
                        <option :value="item.baseUom">{{ item.baseUom }}</option>
                        <option v-for="unit in conversionsFor(item)" :key="unit.id" :value="unit.abbr">{{ unit.abbr }}</option>
                      </select>
                      <span v-if="Number(item.factor) !== 1" class="mt-1 block text-[10px] text-slate-400">
                        1 {{ item.uom }} = {{ item.factor }} {{ item.baseUom }}
                      </span>
                    </td>
                    <td class="px-3 py-2">
                      <input v-model.number="item.qty" type="number" min="0.0001" step="any" class="input text-center" :disabled="readonly || !item.code" />
                    </td>
                    <td class="px-3 py-2 text-center text-sm font-medium text-slate-600">
                      {{ formatQty(Number(item.qty) * Number(item.factor)) }}
                    </td>
                    <td class="px-3 py-2">
                      <input v-model.number="item.price" type="number" min="0" step="0.01" class="input text-right" :disabled="readonly || !item.code" />
                    </td>
                    <td class="px-3 py-2">
                      <TaxSearchInput
                        v-if="!readonly"
                        :model-value="item.taxId"
                        :label="item.taxName"
                        :disabled="saving || !item.code"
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
                    <td :colspan="readonly ? 8 : 9" class="empty-row">Agrega al menos un artículo a la orden.</td>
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
                <dt class="text-slate-500">Líneas</dt>
                <dd class="font-semibold text-slate-800">{{ form.items.length }}</dd>
              </div>
              <div class="flex items-center justify-between">
                <dt class="text-slate-500">Subtotal</dt>
                <dd class="font-semibold text-slate-800">{{ money(subtotalAmount) }}</dd>
              </div>
              <div class="flex items-center justify-between">
                <dt class="text-slate-500">Impuestos</dt>
                <dd class="font-semibold text-slate-800">{{ money(taxAmount) }}</dd>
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
                {{ saving ? 'Guardando…' : view === 'edit' ? 'Actualizar orden' : 'Guardar orden' }}
              </button>
              <button type="button" class="btn btn-secondary w-full" @click="backToList">Cancelar</button>
            </div>
            <div v-else class="mt-5 space-y-2">
              <button type="button" class="btn btn-accent w-full" @click="editOrder">Editar orden</button>
              <button type="button" class="btn btn-secondary w-full" @click="openPrint(selectedOrder)">Imprimir</button>
            </div>
          </section>

          <section v-if="view === 'details' && selectedOrder" class="card-padded">
            <h2 class="section-title">Documentos vinculados</h2>
            <div class="mt-3 space-y-4 text-sm">
              <div class="flex items-center justify-between gap-3">
                <div>
                  <p class="font-medium text-slate-700">
                    {{ selectedOrder.invoice_doc_type === 'mercancia' ? 'Factura con recepción de mercancía' : 'Factura de compra' }}
                  </p>
                  <p class="mt-0.5 text-xs text-slate-400">
                    {{ selectedOrder.invoice_id ? selectedOrder.invoice_number : 'Aún no se generó desde esta orden.' }}
                  </p>
                </div>
                <button
                  v-if="selectedOrder.invoice_id"
                  type="button"
                  class="btn btn-secondary btn-sm shrink-0"
                  @click="goToInvoice(selectedOrder, 'mercancia')"
                >
                  Ver
                </button>
                <button
                  v-else
                  type="button"
                  class="btn btn-accent btn-sm shrink-0"
                  @click="goToInvoice(selectedOrder, 'factura')"
                >
                  Crear
                </button>
              </div>
              <div class="flex items-center justify-between gap-3">
                <div>
                  <p class="font-medium text-slate-700">Liquidación de mercancía</p>
                  <p class="mt-0.5 text-xs text-slate-400">
                    {{ selectedOrder.receipt_id ? selectedOrder.receipt_number : 'Aún no se generó desde esta orden.' }}
                  </p>
                </div>
                <button
                  v-if="selectedOrder.receipt_id"
                  type="button"
                  class="btn btn-secondary btn-sm shrink-0"
                  @click="openReceipt(selectedOrder)"
                >
                  Ver
                </button>
                <button
                  v-else
                  type="button"
                  class="btn btn-accent btn-sm shrink-0"
                  :disabled="busyReceipt"
                  @click="openReceipt(selectedOrder)"
                >
                  Crear
                </button>
              </div>
              <p class="text-xs text-slate-400">
                La liquidación creada desde una orden de compra solo edita las cantidades recibidas; el costo se toma de la orden.
              </p>
            </div>
          </section>

          <section v-if="view === 'details' && selectedOrder" class="card-padded">
            <h2 class="section-title">Auditoría</h2>
            <dl class="mt-3 space-y-2 text-xs">
              <div class="flex items-center justify-between gap-4">
                <dt class="text-slate-400">Creada</dt>
                <dd class="font-medium text-slate-600">{{ formatDate(selectedOrder.created_at) }}</dd>
              </div>
              <div class="flex items-center justify-between gap-4">
                <dt class="text-slate-400">Número</dt>
                <dd class="font-medium text-slate-600">{{ selectedOrder.order_number }}</dd>
              </div>
            </dl>
          </section>
        </aside>
      </form>

      <DocumentRelationsTabs
        v-if="view === 'details' && selectedOrder"
        :source-number="form.number"
        subtitle="Facturas de compra y liquidaciones de mercancía generadas desde esta orden."
        section-class="mt-5"
      >
        <div class="mt-4 grid gap-5 lg:grid-cols-2">
          <div>
            <div class="flex items-center justify-between">
              <p class="text-xs font-bold uppercase tracking-wider text-slate-400">Facturas de compra</p>
              <button
                v-if="!(selectedOrder.related_invoices || []).length"
                type="button"
                class="btn btn-accent btn-sm"
                @click="goToInvoice(selectedOrder, 'mercancia')"
              >
                + Crear
              </button>
            </div>
            <div class="mt-2 space-y-2">
              <div
                v-for="invoice in selectedOrder.related_invoices || []"
                :key="invoice.id"
                class="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-4 py-3"
              >
                <div>
                  <p class="text-sm font-medium text-slate-700">
                    {{ invoice.doc_type === 'mercancia' ? 'Factura con recepción' : 'Factura de compra' }} · {{ invoice.invoice_number || 'Sin número' }}
                  </p>
                  <p class="mt-0.5 text-xs text-slate-400">{{ formatDate(invoice.date) }} · {{ money(invoice.total_amount) }} · {{ invoice.status }}</p>
                </div>
                <button type="button" class="btn btn-secondary btn-sm shrink-0" @click="openRelatedInvoice(invoice)">Ver</button>
              </div>
              <p v-if="!(selectedOrder.related_invoices || []).length" class="text-xs text-slate-400">
                Aún no hay facturas relacionadas con esta orden.
              </p>
            </div>
          </div>

          <div>
            <div class="flex items-center justify-between">
              <p class="text-xs font-bold uppercase tracking-wider text-slate-400">Liquidaciones</p>
              <button
                v-if="!(selectedOrder.related_receipts || []).length"
                type="button"
                class="btn btn-accent btn-sm"
                @click="openReceipt(selectedOrder)"
              >
                + Crear
              </button>
            </div>
            <div class="mt-2 space-y-2">
              <div
                v-for="receipt in selectedOrder.related_receipts || []"
                :key="receipt.id"
                class="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-4 py-3"
              >
                <div>
                  <p class="text-sm font-medium text-slate-700">Liquidación {{ receipt.receipt_number }}</p>
                  <p class="mt-0.5 text-xs text-slate-400">{{ formatDate(receipt.date) }} · {{ money(receipt.receipt_total) }} · {{ receipt.status }}</p>
                </div>
                <button type="button" class="btn btn-secondary btn-sm shrink-0" @click="openRelatedReceipt(receipt)">Ver</button>
              </div>
              <p v-if="!(selectedOrder.related_receipts || []).length" class="text-xs text-slate-400">
                Aún no hay liquidaciones relacionadas con esta orden.
              </p>
            </div>
          </div>
        </div>
      </DocumentRelationsTabs>
    </template>

    <OrdenCompraPrint :open="!!printData" :data="printData" @close="printData = null" />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { api } from '../../services/api';
import { notify } from '../../composables/useToast';
import type { Article, Provider, PurchaseOrder, PurchaseOrderItem, RelatedInvoice, RelatedReceipt, Tax, UnitOfMeasure } from '../../types';
import PageHeader from '../../components/PageHeader.vue';
import StatusBadge from '../../components/StatusBadge.vue';
import EmptyState from '../../components/EmptyState.vue';
import ArticleSearchInput from '../../components/ArticleSearchInput.vue';
import TaxSearchInput from '../../components/TaxSearchInput.vue';
import OrdenCompraPrint from './OrdenCompraPrint.vue';
import DocumentRelationsTabs from '../../components/accounting/DocumentRelationsTabs.vue';

type View = 'list' | 'create' | 'edit' | 'details';

interface FormItem {
  key: number;
  code: string;
  product: string;
  uom: string;
  baseUom: string;
  factor: number;
  qty: number;
  price: number;
  search: string;
  taxId: number | null;
  taxName: string;
  taxRate: number;
}

const statuses = ['Abierta', 'Aprobada', 'Recibida', 'Convertida', 'Cancelada'];
const router = useRouter();
const route = useRoute();

const view = ref<View>('list');
const providers = ref<Provider[]>([]);
const orders = ref<PurchaseOrder[]>([]);
const uomList = ref<UnitOfMeasure[]>([]);
const selectedOrder = ref<PurchaseOrder | null>(null);
const printData = ref<any>(null);
const loadingList = ref(false);
const loadingDetail = ref(false);
const saving = ref(false);
const busyReceipt = ref(false);
const formError = ref('');
const listSearch = ref('');
const statusFilter = ref('');
let itemKey = 0;

const form = ref(createEmptyForm());

const readonly = computed(() => view.value === 'details');

const headerTitle = computed(() => {
  if (view.value === 'create') return 'Nueva orden de compra';
  if (view.value === 'edit') return `Editar ${form.value.number || 'orden de compra'}`;
  if (view.value === 'details') return `Orden ${form.value.number || ''}`.trim();
  return 'Órdenes de compra';
});

const headerSubtitle = computed(() => {
  if (view.value === 'list') return 'Registra, consulta y convierte tus adquisiciones en facturas.';
  if (view.value === 'details') return 'Consulta el detalle completo del documento y su estado actual.';
  return 'Completa los datos del proveedor y los artículos solicitados.';
});

const filteredOrders = computed(() => {
  const term = listSearch.value.trim().toLowerCase();
  return orders.value.filter((order) => {
    const matchesStatus = !statusFilter.value || order.status === statusFilter.value;
    const matchesTerm = !term || `${order.order_number || ''} ${order.provider_name || ''}`.toLowerCase().includes(term);
    return matchesStatus && matchesTerm;
  });
});

const openCount = computed(() => orders.value.filter((order) => order.status === 'Abierta').length);
const ordersTotal = computed(() => orders.value.reduce((total, order) => total + Number(order.total || 0), 0));
const subtotalAmount = computed(() => form.value.items.reduce((total, item) => total + lineSubtotal(item), 0));
const taxAmount = computed(() => form.value.items.reduce((total, item) => total + lineTax(item), 0));
const totalAmount = computed(() => subtotalAmount.value + taxAmount.value);

function createEmptyForm() {
  return {
    id: null as number | null,
    number: '',
    providerId: '' as number | string,
    date: new Date().toISOString().slice(0, 10),
    status: 'Abierta',
    notes: '',
    items: [newItem()] as FormItem[]
  };
}

function newItem(): FormItem {
  itemKey += 1;
  return {
    key: itemKey,
    code: '',
    product: '',
    uom: 'UN',
    baseUom: 'UN',
    factor: 1,
    qty: 1,
    price: 0,
    search: '',
    taxId: null,
    taxName: '',
    taxRate: 0
  };
}

function itemFromOrder(item: PurchaseOrderItem): FormItem {
  const base = newItem();
  const uom = item.uom || 'UN';
  const factor = Number(item.conversion_factor ?? 1);
  return {
    ...base,
    code: item.article_code || '',
    product: item.product_name || '',
    uom,
    baseUom: uom,
    factor: Number.isFinite(factor) && factor > 0 ? factor : 1,
    qty: Number(item.qty ?? 0),
    price: Number(item.price ?? 0),
    search: [item.article_code, item.product_name].filter(Boolean).join(' - '),
    taxId: item.tax_id ?? null,
    taxName: item.tax_name || '',
    taxRate: Number(item.tax_rate ?? 0)
  };
}

async function loadOrders() {
  loadingList.value = true;
  try {
    orders.value = await api.get('/purchase-orders') as PurchaseOrder[];
  } catch (error: any) {
    notify(error.message || 'No se pudieron cargar las órdenes', 'error');
  } finally {
    loadingList.value = false;
  }
}

async function loadCatalogs() {
  try {
    const [providerRows, uomRows] = await Promise.all([
      api.get('/providers'),
      api.get('/uom')
    ]);
    providers.value = providerRows as Provider[];
    uomList.value = uomRows as UnitOfMeasure[];
  } catch (error: any) {
    notify(error.message || 'No se pudieron cargar los catálogos', 'error');
  }
}

onMounted(async () => {
  await Promise.all([loadCatalogs(), loadOrders()]);
  const openId = route.query.open;
  if (openId) {
    // Deep-link directo: ver la orden (ej. desde una factura o recepción relacionada)
    const found = orders.value.find((order) => order.id === Number(openId));
    if (found) await viewDetails(found);
  }
});

function selectArticle(item: FormItem, article: Article) {
  item.code = article.code;
  item.product = article.purchase_name || article.name;
  item.baseUom = article.uom_base || 'UN';
  item.uom = item.baseUom;
  item.factor = 1;
  item.search = `${article.code} - ${item.product}`;
  item.taxId = article.tax_id ?? null;
  item.taxName = article.tax_name || '';
  item.taxRate = Number(article.tax_rate ?? 0);
}

function invalidateItem(item: FormItem) {
  item.code = '';
  item.product = '';
  item.uom = 'UN';
  item.baseUom = 'UN';
  item.factor = 1;
  item.price = 0;
  item.taxId = null;
  item.taxName = '';
  item.taxRate = 0;
}

function clearItem(item: FormItem) {
  item.code = '';
  item.product = '';
  item.uom = 'UN';
  item.baseUom = 'UN';
  item.factor = 1;
  item.qty = 1;
  item.price = 0;
  item.search = '';
  item.taxId = null;
  item.taxName = '';
  item.taxRate = 0;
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
  return uomList.value.filter((unit) => unit.base_abbr && unit.base_abbr === item.baseUom);
}

function onUomChange(item: FormItem) {
  if (item.uom === item.baseUom) {
    item.factor = 1;
    return;
  }
  const unit = uomList.value.find((row) => row.abbr === item.uom && row.base_abbr === item.baseUom);
  item.factor = unit ? Number(unit.conversion_factor) : 1;
}

function addItem() {
  form.value.items.push(newItem());
}

function removeItem(index: number) {
  form.value.items.splice(index, 1);
}

function openCreate() {
  form.value = createEmptyForm();
  selectedOrder.value = null;
  formError.value = '';
  view.value = 'create';
}

function backToList() {
  view.value = 'list';
  formError.value = '';
  selectedOrder.value = null;
  loadOrders();
}

async function fetchOrder(id: number) {
  return await api.get(`/purchase-orders/${id}`) as PurchaseOrder;
}

async function viewDetails(order: PurchaseOrder) {
  loadingDetail.value = true;
  formError.value = '';
  try {
    const full = await fetchOrder(order.id);
    selectedOrder.value = full;
    form.value = {
      id: full.id,
      number: full.order_number || fallbackNumber(full.id),
      providerId: full.provider_id,
      date: full.date,
      status: full.status,
      notes: full.notes || '',
      items: (full.items || []).map(itemFromOrder)
    };
    if (!form.value.items.length) form.value.items = [newItem()];
    view.value = 'details';
  } catch (error: any) {
    notify(error.message || 'No se pudo cargar la orden', 'error');
  } finally {
    loadingDetail.value = false;
  }
}

async function editOrder() {
  if (!selectedOrder.value) return;
  try {
    const full = selectedOrder.value.items?.length ? selectedOrder.value : await fetchOrder(selectedOrder.value.id);
    selectedOrder.value = full;
    form.value = {
      id: full.id,
      number: full.order_number || fallbackNumber(full.id),
      providerId: full.provider_id,
      date: full.date,
      status: full.status,
      notes: full.notes || '',
      items: (full.items || []).map(itemFromOrder)
    };
    if (!form.value.items.length) form.value.items = [newItem()];
    formError.value = '';
    view.value = 'edit';
  } catch (error: any) {
    notify(error.message || 'No se pudo cargar la orden', 'error');
  }
}

function validateForm() {
  if (!form.value.providerId) return 'Selecciona un proveedor.';
  if (!form.value.date) return 'Indica la fecha de la orden.';
  const validItems = form.value.items.filter((item) => item.code);
  if (!validItems.length) return 'Agrega al menos un artículo.';
  for (const item of validItems) {
    if (!Number.isFinite(Number(item.qty)) || Number(item.qty) <= 0) return `La cantidad de ${item.product || item.code} debe ser mayor a cero.`;
    if (!Number.isFinite(Number(item.price)) || Number(item.price) < 0) return `El precio de ${item.product || item.code} no es válido.`;
  }
  return '';
}

async function handleSave() {
  formError.value = validateForm();
  if (formError.value) {
    notify(formError.value, 'warning');
    return;
  }

  saving.value = true;
  try {
    const payload = {
      provider_id: Number(form.value.providerId),
      date: form.value.date,
      status: form.value.status,
      notes: form.value.notes,
      items: form.value.items
        .filter((item) => item.code)
        .map((item) => ({
          code: item.code,
          product: item.product,
          uom: item.uom,
          qty: Number(item.qty),
          price: Number(item.price),
          conversion_factor: Number(item.factor) || 1,
          base_qty: Number(item.qty) * (Number(item.factor) || 1),
          tax_id: item.taxId
        }))
    };

    let saved: PurchaseOrder;
    if (view.value === 'edit' && form.value.id) {
      saved = await api.put(`/purchase-orders/${form.value.id}`, payload) as PurchaseOrder;
      notify(`Orden ${saved.order_number} actualizada correctamente.`);
    } else {
      saved = await api.post('/purchase-orders', payload) as PurchaseOrder;
      notify(`Orden ${saved.order_number} creada correctamente.`);
    }

    await loadOrders();
    selectedOrder.value = saved;
    form.value = {
      id: saved.id,
      number: saved.order_number,
      providerId: saved.provider_id,
      date: saved.date,
      status: saved.status,
      notes: saved.notes || '',
      items: (saved.items || []).map(itemFromOrder)
    };
    if (!form.value.items.length) form.value.items = [newItem()];
    view.value = 'details';
  } catch (error: any) {
    formError.value = error.message || 'No se pudo guardar la orden.';
    notify(formError.value, 'error');
  } finally {
    saving.value = false;
  }
}

function findProvider(id: any) {
  return providers.value.find((provider) => String(provider.id) === String(id)) || null;
}

async function openPrint(order?: PurchaseOrder | null) {
  if (!order) return;
  try {
    const full = order.items?.length ? order : await fetchOrder(order.id);
    printData.value = {
      id: full.id,
      order_number: full.order_number || fallbackNumber(full.id),
      date: full.date,
      status: full.status,
      provider: findProvider(full.provider_id),
      providerName: full.provider_name || findProvider(full.provider_id)?.name || '',
      items: (full.items || []).map((item) => ({
        code: item.article_code || '',
        product: item.product_name || '',
        uom: item.uom || 'UN',
        baseUom: item.uom || 'UN',
        factor: Number(item.conversion_factor ?? 1),
        qty: Number(item.qty ?? 0),
        price: Number(item.price ?? 0),
        taxName: item.tax_name || '',
        taxRate: Number(item.tax_rate ?? 0),
        taxAmount: Number(item.tax_amount ?? 0)
      })),
      subtotal: Number(full.subtotal ?? full.total ?? 0),
      taxAmount: Number(full.tax_amount || 0),
      total: Number(full.total || 0),
      generatedAt: new Date()
    };
  } catch (error: any) {
    notify(error.message || 'No se pudo preparar la impresión', 'error');
  }
}

function invoicePath(docType?: string | null) {
  if (docType === 'factura') return '/compras/facturas';
  if (docType === 'gasto') return '/compras/gastos';
  return '/compras/facturas-recepcion';
}

function goToInvoice(order?: PurchaseOrder | null, docType: 'factura' | 'mercancia' = 'mercancia') {
  if (!order) return;
  if (order.invoice_id) {
    // Ya existe el documento: se abre para consultarlo (el tipo se toma del backend)
    router.push({
      path: invoicePath(order.invoice_doc_type || 'mercancia'),
      query: { open: String(order.invoice_id) }
    });
    return;
  }
  // No existe: pre-carga la factura con el tipo elegido y la OC de origen
  router.push({ path: invoicePath(docType), query: { oc: String(order.id) } });
}

function openRelatedInvoice(invoice: RelatedInvoice) {
  router.push({ path: invoicePath(invoice.doc_type || 'mercancia'), query: { open: String(invoice.id) } });
}

function openRelatedReceipt(receipt: RelatedReceipt) {
  router.push({ path: '/inventario/recepciones', query: { open: String(receipt.id) } });
}

async function openReceipt(order?: PurchaseOrder | null) {
  if (!order) return;
  if (order.receipt_id) {
    router.push({ path: '/inventario/recepciones', query: { open: String(order.receipt_id) } });
    return;
  }
  if (order.invoice_id) {
    notify(
      order.invoice_doc_type === 'mercancia'
        ? 'Crea la liquidación desde la factura con recepción asociada.'
        : 'Esta orden ya tiene una factura de compra simple; genera primero una "Compra con recepción de mercancía" o la liquidación directa.',
      'info'
    );
    return;
  }
  busyReceipt.value = true;
  try {
    const receipt = await api.post(`/goods-receipts/from-purchase-order/${order.id}`, {});
    notify(`Liquidación ${receipt?.receipt_number || ''} creada desde la orden. Edita las cantidades que recibes.`, 'success');
    if (receipt?.id) {
      router.push({ path: '/inventario/recepciones', query: { edit: String(receipt.id) } });
    } else {
      view.value = 'list';
      loadOrders();
    }
  } catch (error: any) {
    notify(error.message || 'No se pudo crear la liquidación desde la orden', 'error');
  } finally {
    busyReceipt.value = false;
  }
}

function fallbackNumber(id: number) {
  return `OC${String(id).padStart(9, '0')}`;
}

function lineSubtotal(item: FormItem) {
  return round2(Number(item.qty || 0) * Number(item.price || 0));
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

function money(value: any) {
  const amount = Number(value || 0);
  return `$${amount.toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatQty(value: number) {
  if (!Number.isFinite(value)) return '0';
  return Number(value.toFixed(4)).toLocaleString('es-DO');
}

function formatDate(value?: string | null) {
  if (!value) return '—';
  const raw = String(value);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? new Date(`${raw}T00:00:00`) : new Date(raw);
  if (Number.isNaN(date.getTime())) return raw;
  return new Intl.DateTimeFormat('es-DO', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(date);
}
</script>
