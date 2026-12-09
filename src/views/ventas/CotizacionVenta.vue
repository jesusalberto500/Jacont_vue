<template>
  <div>
    <PageHeader
      :eyebrow="view === 'list' ? 'Ventas' : 'Cotización de venta'"
      :title="headerTitle"
      :subtitle="headerSubtitle"
    >
      <template #actions>
        <button v-if="view === 'list'" type="button" class="btn btn-accent" @click="openCreate">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          Nueva cotización
        </button>
        <template v-else>
          <button type="button" class="btn btn-secondary" @click="backToList">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Volver
          </button>
          <button v-if="view === 'details'" type="button" class="btn btn-secondary" @click="openPrint(selectedQuote)">Imprimir</button>
          <button v-if="view === 'create'" type="button" class="btn btn-secondary" :disabled="saving" @click="saveDraft">Guardar borrador</button>
          <button v-if="view === 'create'" type="submit" form="quote-form" class="btn btn-primary" :disabled="saving">
            {{ saving ? 'Guardando…' : editingId ? 'Guardar cambios' : 'Guardar y confirmar' }}
          </button>
          <button v-if="view === 'details' && selectedQuote && selectedQuote.status === 'Borrador'" type="button" class="btn btn-primary" @click="editSelected">Editar cotización</button>
          <button v-if="view === 'details' && selectedQuote && selectedQuote.status === 'Borrador'" type="button" class="btn btn-accent" :disabled="authorizing" @click="authorizeSelected">
            {{ authorizing ? 'Autorizando…' : 'Autorizar' }}
          </button>
          <button v-if="view === 'details' && selectedQuote && !selectedQuote.order_id" type="button" class="btn btn-accent" :disabled="converting" @click="convertSelected">
            {{ converting ? 'Creando…' : 'Convertir en pedido' }}
          </button>
          <button v-if="view === 'details' && selectedQuote?.order_id" type="button" class="btn btn-secondary" @click="viewSelectedOrder">Ver pedido</button>
        </template>
      </template>
    </PageHeader>

    <template v-if="view === 'list'">
      <section class="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div class="stat-card">
          <div>
            <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Cotizaciones</p>
            <p class="mt-1 text-2xl font-bold text-[#273e50]">{{ filteredQuotes.length }}</p>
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
            <p class="mt-1 text-2xl font-bold text-amber-600">{{ quotes.filter((quote) => quote.status !== 'Confirmada' && quote.status !== 'Anulada').length }}</p>
          </div>
          <span class="rounded-lg bg-amber-50 p-2 text-amber-600">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </span>
        </div>
        <div class="stat-card">
          <div>
            <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Total cotizado</p>
            <p class="mt-1 text-2xl font-bold text-[#273e50]">{{ money(quotesTotal) }}</p>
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
            <label class="sr-only" for="quote-status">Estado</label>
            <select id="quote-status" v-model="statusFilter" class="select w-full sm:w-44">
              <option value="">Todos los estados</option>
              <option v-for="status in statuses" :key="status" :value="status">{{ status }}</option>
            </select>
            <button type="button" class="icon-btn" title="Recargar" @click="loadQuotes">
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
                <th>Cotización #</th>
                <th>Cliente</th>
                <th>Fecha</th>
                <th class="text-right">Líneas</th>
                <th>Vigencia</th>
                <th class="text-right">Total</th>
                <th>Estado</th>
                <th class="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="loading"><td colspan="8" class="empty-row">Cargando cotizaciones…</td></tr>
              <tr v-else-if="!filteredQuotes.length">
                <td colspan="8" class="p-0">
                  <EmptyState title="No hay cotizaciones" description="Crea la primera cotización y conviértela en pedido." action-label="Nueva cotización" @action="openCreate" />
                </td>
              </tr>
              <template v-else>
                <tr v-for="quote in filteredQuotes" :key="quote.id">
                  <td><button type="button" class="font-bold text-[#273e50] hover:text-[#00b3a0]" @click="viewDetails(quote)">{{ documentNumber(quote) }}</button></td>
                  <td>{{ quote.customer_name || '—' }}</td>
                  <td>{{ formatDate(quote.date) }}</td>
                  <td class="text-right text-slate-600">{{ quote.item_count ?? quote.items?.length ?? '—' }}</td>
                  <td>{{ quote.valid_until ? formatDate(quote.valid_until) : '—' }}</td>
                  <td class="text-right font-semibold text-slate-800">{{ money(quote.total) }}</td>
                  <td><StatusBadge :status="quote.status" /></td>
                  <td>
                    <div class="flex justify-end gap-1">
                      <button type="button" class="btn btn-ghost btn-sm" @click="viewDetails(quote)">Ver</button>
                      <button type="button" class="btn btn-ghost btn-sm" @click="openPrint(quote)">Imprimir</button>
                      <button v-if="quote.status === 'Borrador'" type="button" class="btn btn-ghost btn-sm" @click="openEdit(quote)">Editar</button>
                      <button v-if="quote.order_id" type="button" class="btn btn-ghost btn-sm !text-[#00b3a0]" @click="goToOrder(quote.order_id)">Ver pedido</button>
                      <button v-else-if="quote.status !== 'Anulada'" type="button" class="btn btn-ghost btn-sm !text-[#00b3a0]" @click="convertToOrder(quote)">Pedido</button>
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
      <form id="quote-form" class="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]" @submit.prevent="handleSubmit">
        <div class="space-y-5">
          <section class="card-padded">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h2 class="section-title">Datos de la cotización</h2>
              <span class="status-badge status-badge-warning">{{ editingId ? 'Edición' : 'Borrador' }}</span>
            </div>
            <div class="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              <div class="md:col-span-2">
                <label class="label" for="quote-customer">Cliente</label>
                <select id="quote-customer" v-model.number="form.customerId" class="select" required>
                  <option :value="0" disabled>Seleccione un cliente</option>
                  <option v-for="customer in customers" :key="customer.id" :value="customer.id">{{ customer.name }}{{ customer.rnc ? ` · ${customer.rnc}` : '' }}</option>
                </select>
              </div>
              <div>
                <label class="label" for="quote-date">Fecha</label>
                <input id="quote-date" v-model="form.date" type="date" class="input" required />
              </div>
              <div>
                <label class="label" for="quote-valid">Vigencia</label>
                <input id="quote-valid" v-model="form.validUntil" type="date" class="input" />
              </div>
              <div>
                <label class="label" for="quote-branch">Sucursal</label>
                <select id="quote-branch" v-model.number="form.branchId" class="select">
                  <option v-for="branch in activeBranches" :key="branch.id" :value="branch.id">{{ branch.code }} · {{ branch.name }}</option>
                </select>
              </div>
              <div>
                <label class="label" for="quote-warehouse">Almacén</label>
                <select id="quote-warehouse" v-model.number="form.warehouseId" class="select">
                  <option v-for="warehouse in activeWarehouses" :key="warehouse.id" :value="warehouse.id">{{ warehouse.code }} · {{ warehouse.name }}</option>
                </select>
              </div>
              <div class="md:col-span-2 xl:col-span-3">
                <label class="label" for="quote-notes">Comentario</label>
                <input id="quote-notes" v-model="form.notes" class="input" placeholder="Opcional" />
              </div>
            </div>
          </section>

          <section class="card-padded">
            <h2 class="section-title">Artículos cotizados</h2>
            <div class="mt-4">
              <SaleDocumentLines v-model="form.items" mode="comercial" :warehouse-id="form.warehouseId" />
            </div>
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
            <h3 class="section-title">Información</h3>
            <p class="mt-3 text-xs leading-relaxed text-slate-500">La cotización se genera en estado borrador y debe confirmarse para poder convertirse en pedido.</p>
          </section>
        </aside>
      </form>
    </template>

    <template v-else-if="view === 'details' && selectedQuote">
      <div class="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div class="space-y-5">
          <section class="card-padded">
            <div class="mb-5 flex items-center justify-between">
              <h2 class="section-title">Datos generales</h2>
              <span class="text-sm font-bold text-[#273e50]">{{ documentNumber(selectedQuote) }}</span>
            </div>
            <div class="grid gap-4 md:grid-cols-3">
              <div class="md:col-span-1">
                <label class="label">Cliente</label>
                <input class="input bg-slate-50" :value="selectedQuote.customer_name || '—'" readonly />
              </div>
              <div>
                <label class="label">Fecha</label>
                <input class="input bg-slate-50" :value="formatDate(selectedQuote.date)" readonly />
              </div>
              <div>
                <label class="label">Estado</label>
                <input class="input bg-slate-50" :value="selectedQuote.status" readonly />
              </div>
              <div>
                <label class="label">Vigencia</label>
                <input class="input bg-slate-50" :value="selectedQuote.valid_until ? formatDate(selectedQuote.valid_until) : '—'" readonly />
              </div>
              <div>
                <label class="label">Sucursal</label>
                <input class="input bg-slate-50" :value="selectedQuote.branch_id || '—'" readonly />
              </div>
              <div>
                <label class="label">Almacén</label>
                <input class="input bg-slate-50" :value="selectedQuote.warehouse_id || '—'" readonly />
              </div>
              <div>
                <label class="label">Líneas</label>
                <input class="input bg-slate-50" :value="selectedQuote.item_count ?? selectedQuote.items?.length ?? '—'" readonly />
              </div>
              <div class="md:col-span-2">
                <label class="label">Comentario</label>
                <input class="input bg-slate-50" :value="selectedQuote.notes || '—'" readonly />
              </div>
            </div>
            <div class="mt-5 overflow-hidden rounded-xl border border-slate-100">
              <div class="border-b border-slate-200 bg-slate-50 px-4 py-2">
                <p class="text-xs font-bold uppercase tracking-wider text-slate-500">Información de autorización</p>
              </div>
              <div class="grid gap-4 p-4 text-xs sm:grid-cols-3">
                <div>
                  <p class="text-slate-400">Creada</p>
                  <p class="font-semibold text-slate-700">{{ formatDateTime(selectedQuote.created_at) }}</p>
                </div>
                <div>
                  <p class="text-slate-400">Confirmada / autorizada</p>
                  <p class="font-semibold" :class="selectedQuote.confirmed_at ? 'text-emerald-700' : 'text-slate-700'">{{ formatDateTime(selectedQuote.confirmed_at) }}</p>
                </div>
                <div>
                  <p class="text-slate-400">Anulada</p>
                  <p class="font-semibold" :class="selectedQuote.voided_at ? 'text-rose-600' : 'text-slate-700'">{{ formatDateTime(selectedQuote.voided_at) }}</p>
                  <p v-if="selectedQuote.void_reason" class="mt-1 text-[11px] text-rose-600">Motivo: {{ selectedQuote.void_reason }}</p>
                </div>
              </div>
            </div>
          </section>

          <section class="card overflow-hidden">
            <div class="border-b border-slate-200 p-4"><h2 class="section-title">Artículos</h2></div>
            <div class="overflow-x-auto">
              <table class="table-base">
                <thead><tr><th>Código</th><th>Artículo</th><th>U/M</th><th class="text-right">Cantidad</th><th class="text-right">Precio</th><th class="text-right">Total</th></tr></thead>
                <tbody>
                  <tr v-for="item in selectedQuote.items || []" :key="item.id || 0">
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
            :source-number="documentNumber(selectedQuote)"
            subtitle="Pedidos y facturas generados desde esta cotización."
          >
            <div class="mt-4 grid gap-5 lg:grid-cols-2">
              <div>
                <div class="flex items-center justify-between">
                  <p class="text-xs font-bold uppercase tracking-wider text-slate-400">Pedidos de venta</p>
                  <button v-if="!selectedQuote.order_id && selectedQuote.status !== 'Anulada'" type="button" class="btn btn-accent btn-sm" @click="convertSelected">+ Crear</button>
                </div>
                <div class="mt-2 space-y-2">
                  <div v-if="selectedQuote.order_id" class="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-4 py-3">
                    <div>
                      <p class="text-sm font-medium text-slate-700">Pedido · {{ selectedQuote.order_number || `#${selectedQuote.order_id}` }}</p>
                      <p class="mt-0.5 text-xs text-slate-400">Generado desde esta cotización</p>
                    </div>
                    <button type="button" class="btn btn-secondary btn-sm shrink-0" @click="viewSelectedOrder">Ver</button>
                  </div>
                  <p v-else class="text-xs text-slate-400">Aún no hay pedidos relacionados con esta cotización.</p>
                </div>
              </div>
              <div>
                <div class="flex items-center justify-between">
                  <p class="text-xs font-bold uppercase tracking-wider text-slate-400">Facturas de venta</p>
                </div>
                <div class="mt-2 space-y-2">
                  <div v-if="selectedQuote.invoice_id" class="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-4 py-3">
                    <div>
                      <p class="text-sm font-medium text-slate-700">Factura · {{ selectedQuote.invoice_number || `#${selectedQuote.invoice_id}` }}</p>
                      <p class="mt-0.5 text-xs text-slate-400">Generada desde esta cotización</p>
                    </div>
                    <button type="button" class="btn btn-secondary btn-sm shrink-0" @click="viewSelectedInvoice">Ver</button>
                  </div>
                  <p v-else class="text-xs text-slate-400">Aún no hay facturas relacionadas con esta cotización.</p>
                </div>
              </div>
            </div>
          </DocumentRelationsTabs>
        </div>

        <aside class="space-y-5">
          <section class="card-padded xl:sticky xl:top-24">
            <h3 class="section-title">Resumen</h3>
            <dl class="mt-4 space-y-2 text-sm">
              <div class="flex justify-between"><dt class="text-slate-500">Subtotal</dt><dd class="font-semibold">{{ money(selectedQuote.subtotal) }}</dd></div>
              <div class="flex justify-between"><dt class="text-slate-500">Descuento</dt><dd class="font-semibold">{{ money(selectedQuote.discount_total) }}</dd></div>
              <div class="flex justify-between"><dt class="text-slate-500">ITBIS</dt><dd class="font-semibold">{{ money(selectedQuote.tax_total) }}</dd></div>
              <div class="flex justify-between border-t border-slate-200 pt-2"><dt class="font-semibold text-slate-700">Total</dt><dd class="text-lg font-bold text-[#273e50]">{{ money(selectedQuote.total) }}</dd></div>
            </dl>
            <button type="button" class="btn btn-secondary btn-sm mt-4 w-full" @click="openPrint(selectedQuote)">Imprimir / PDF</button>
          </section>
          <section class="card-padded">
            <h3 class="section-title">Documentos vinculados</h3>
            <div class="mt-3 space-y-3 text-sm">
              <div class="flex items-center justify-between gap-3">
                <div>
                  <p class="font-medium text-slate-700">Pedido de venta</p>
                  <p class="mt-0.5 text-xs text-slate-400">
                    {{ selectedQuote.order_number || (selectedQuote.order_id ? `#${selectedQuote.order_id}` : 'Aún no se generó desde esta cotización.') }}
                  </p>
                </div>
                <button v-if="selectedQuote.order_id" type="button" class="btn btn-secondary btn-sm shrink-0" @click="viewSelectedOrder">Ver</button>
                <button v-else-if="selectedQuote.status !== 'Anulada'" type="button" class="btn btn-accent btn-sm shrink-0" @click="convertSelected">Crear</button>
              </div>
              <div class="flex items-center justify-between gap-3">
                <div>
                  <p class="font-medium text-slate-700">Factura de venta</p>
                  <p class="mt-0.5 text-xs text-slate-400">
                    {{ selectedQuote.invoice_number || (selectedQuote.invoice_id ? `#${selectedQuote.invoice_id}` : 'Aún no se generó desde esta cotización.') }}
                  </p>
                </div>
                <button v-if="selectedQuote.invoice_id" type="button" class="btn btn-secondary btn-sm shrink-0" @click="viewSelectedInvoice">Ver</button>
              </div>
            </div>
          </section>
          <section class="card-padded">
            <h3 class="section-title">Trazabilidad</h3>
            <dl class="mt-3 space-y-2 text-xs text-slate-500">
              <div class="flex justify-between"><dt>ID</dt><dd>#{{ selectedQuote.id }}</dd></div>
              <div class="flex justify-between"><dt>Estado</dt><dd>{{ selectedQuote.status }}</dd></div>
              <div v-if="selectedQuote.invoice_number || selectedQuote.invoice_id" class="flex justify-between"><dt>Factura</dt><dd>{{ selectedQuote.invoice_number || `#${selectedQuote.invoice_id}` }}</dd></div>
            </dl>
          </section>
        </aside>
      </div>
    </template>

    <ReasonModal
      :open="!!voidTarget"
      title="Anular cotización"
      :message="`Se anulará la cotización ${voidTarget ? documentNumber(voidTarget) : ''}.`"
      confirm-label="Anular cotización"
      :busy="voiding"
      @cancel="voidTarget = null"
      @confirm="confirmVoid"
    />

    <SaleDocumentPrint
      kind="quote"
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
const converting = ref(false);
const authorizing = ref(false);
const listSearch = ref('');
const statusFilter = ref('');
const quotes = ref<SaleQuote[]>([]);
const customers = ref<Customer[]>([]);
const branches = ref<Branch[]>([]);
const warehouses = ref<Warehouse[]>([]);
const selectedQuote = ref<SaleQuote | null>(null);
const view = ref<'list' | 'create' | 'details'>('list');
const editingId = ref<number | null>(null);
const formError = ref('');
const voidTarget = ref<SaleQuote | null>(null);
const voiding = ref(false);
const printOpen = ref(false);
const printData = ref<SaleDocumentPrintData | null>(null);
let lineKey = 1;
const form = ref(createForm());

const statuses = computed(() => Array.from(new Set(quotes.value.map((quote) => quote.status).filter(Boolean))));
const filteredQuotes = computed(() => {
  const term = listSearch.value.trim().toLowerCase();
  return quotes.value.filter((quote) =>
    (!statusFilter.value || quote.status === statusFilter.value)
    && (!term || `${documentNumber(quote)} ${quote.customer_name || ''}`.toLowerCase().includes(term))
  );
});
const quotesTotal = computed(() => round2(quotes.value.reduce((total, quote) => total + Number(quote.total || 0), 0)));
const activeBranches = computed(() => branches.value.filter((branch) => Number(branch.is_active) === 1));
const activeWarehouses = computed(() => warehouses.value.filter((warehouse) => Number(warehouse.is_active) === 1));
const totals = computed(() => {
  const subtotal = round2(form.value.items.reduce((total, item) => total + Number(item.qty || 0) * Number(item.unit_price || 0), 0));
  const discountTotal = round2(form.value.items.reduce((total, item) => total + Number(item.discount_amount || 0), 0));
  const taxTotal = round2(form.value.items.reduce((total, item) => total + (Number(item.qty || 0) * Number(item.unit_price || 0) - Number(item.discount_amount || 0)) * Number(item.tax_rate || 0) / 100, 0));
  return { subtotal, discountTotal, taxTotal, total: round2(subtotal - discountTotal + taxTotal) };
});
const headerTitle = computed(() => (view.value === 'list' ? 'Cotizaciones de venta' : view.value === 'create' ? (editingId.value ? 'Editar cotización' : 'Nueva cotización') : documentNumber(selectedQuote.value)));
const headerSubtitle = computed(() => (view.value === 'list' ? 'Precios y condiciones antes de convertir en pedido.' : view.value === 'create' ? 'Define cliente, artículos y vigencia.' : 'Detalle de la cotización y su pedido relacionado.'));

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
    validUntil: '',
    branchId: 0,
    warehouseId: 0,
    notes: '',
    items: [emptyLine()] as SaleDocumentLineForm[]
  };
}

function documentNumber(quote: SaleQuote | null) {
  return quote?.internal_number || (quote ? `COT-${String(quote.id).padStart(6, '0')}` : '—');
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

async function openPrint(quote: SaleQuote | null) {
  if (!quote) return;
  let detail = quote as SaleQuote & Record<string, any>;
  try {
    if (!detail.items?.length) detail = await api.get(`/sales-quotes/${detail.id}`) as SaleQuote;
  } catch (error: any) {
    notify(error.message || 'No se pudo cargar la cotización para imprimir', 'error');
    return;
  }
  const items = detail.items || [];
  printData.value = {
    number: documentNumber(detail),
    status: detail.status,
    date: detail.date,
    validUntil: detail.valid_until,
    sourceNumber: detail.order_number || null,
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

function payload(status: string) {
  return {
    customer_id: form.value.customerId,
    date: form.value.date,
    valid_until: form.value.validUntil || null,
    branch_id: form.value.branchId || null,
    warehouse_id: form.value.warehouseId || null,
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

async function loadQuotes() {
  loading.value = true;
  try {
    quotes.value = (await api.get('/sales-quotes') as SaleQuote[]) || [];
  } catch (error: any) {
    notify(error.message || 'No se pudieron cargar las cotizaciones', 'error');
  } finally {
    loading.value = false;
  }
}

async function loadCatalogs() {
  try {
    const [customerRows, branchRows, warehouseRows] = await Promise.all([
      api.get('/customers') as Promise<Customer[]>,
      api.get('/branches') as Promise<Branch[]>,
      api.get('/warehouses') as Promise<Warehouse[]>
    ]);
    customers.value = customerRows || [];
    branches.value = branchRows || [];
    warehouses.value = warehouseRows || [];
  } catch (error: any) {
    notify(error.message || 'No se pudieron cargar los catálogos', 'error');
  }
}

function openCreate() {
  editingId.value = null;
  form.value = createForm();
  formError.value = '';
  if (activeBranches.value.length) form.value.branchId = activeBranches.value[0].id;
  if (activeWarehouses.value.length) form.value.warehouseId = (activeWarehouses.value.find((warehouse) => Number(warehouse.is_default) === 1) || activeWarehouses.value[0]).id;
  const preselectedCustomer = Number(route.query.cliente);
  if (preselectedCustomer > 0) form.value.customerId = preselectedCustomer;
  view.value = 'create';
}

function backToList() {
  view.value = 'list';
  selectedQuote.value = null;
  void router.replace({ path: '/ventas/cotizaciones' });
}

async function openEdit(quote: SaleQuote, preloaded?: SaleQuote) {
  editingId.value = quote.id;
  formError.value = '';
  try {
    const detail = preloaded || await api.get(`/sales-quotes/${quote.id}`) as SaleQuote;
    selectedQuote.value = detail;
    form.value = {
      customerId: detail.customer_id,
      date: String(detail.date || today()).slice(0, 10),
      validUntil: detail.valid_until ? String(detail.valid_until).slice(0, 10) : '',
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
    notify(error.message || 'No se pudo cargar la cotización', 'error');
  }
}

async function viewDetails(quote: SaleQuote) {
  try {
    selectedQuote.value = await api.get(`/sales-quotes/${quote.id}`) as SaleQuote;
  } catch {
    selectedQuote.value = quote;
  }
  view.value = 'details';
}

async function persist(status: string) {
  saving.value = true;
  formError.value = '';
  try {
    const body = payload(status);
    const saved = editingId.value
      ? await api.put(`/sales-quotes/${editingId.value}`, body) as SaleQuote
      : await api.post('/sales-quotes', body) as SaleQuote;
    if (status === 'Confirmada' && saved.status !== 'Confirmada') {
      await api.post(`/sales-quotes/${saved.id}/confirm`, {});
    }
    await loadQuotes();
    view.value = 'list';
    notify(`Cotización ${saved.internal_number || `#${saved.id}`} guardada`, 'success');
  } catch (error: any) {
    formError.value = error.message || 'No se pudo guardar la cotización';
    notify(formError.value, 'error');
  } finally {
    saving.value = false;
  }
}

async function authorizeSelected() {
  if (!selectedQuote.value || selectedQuote.value.status !== 'Borrador') return;
  authorizing.value = true;
  try {
    const saved = await api.post(`/sales-quotes/${selectedQuote.value.id}/confirm`, {}) as SaleQuote;
    selectedQuote.value = saved;
    await loadQuotes();
    notify(`Cotización ${saved.internal_number || `#${saved.id}`} autorizada`, 'success');
  } catch (error: any) {
    notify(error.message || 'No se pudo autorizar la cotización', 'error');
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

function voidQuote(quote: SaleQuote) {
  voidTarget.value = quote;
}

async function confirmVoid(reason: string) {
  if (!voidTarget.value) return;
  voiding.value = true;
  try {
    await api.post(`/sales-quotes/${voidTarget.value.id}/void`, { reason });
    voidTarget.value = null;
    await loadQuotes();
    notify('Cotización anulada', 'success');
  } catch (error: any) {
    notify(error.message || 'No se pudo anular la cotización', 'error');
  } finally {
    voiding.value = false;
  }
}

async function convertToOrder(quote: SaleQuote) {
  converting.value = true;
  try {
    const detail = selectedQuote.value?.id === quote.id ? selectedQuote.value : await api.get(`/sales-quotes/${quote.id}`) as SaleQuote;
    const order = await api.post('/sales-orders', {
      quote_id: detail.id,
      customer_id: detail.customer_id,
      date: today(),
      delivery_date: detail.valid_until || null,
      branch_id: detail.branch_id || null,
      warehouse_id: detail.warehouse_id || null,
      notes: detail.notes || null,
      status: 'Borrador',
      items: (detail.items || []).map((item) => ({ ...item, qty: Number(item.qty || 0) }))
    }) as SaleOrder;
    await loadQuotes();
    await router.push({ path: '/ventas/pedidos', query: { pedido: String(order.id), open: '1' } });
  } catch (error: any) {
    notify(error.message || 'No se pudo crear el pedido', 'error');
  } finally {
    converting.value = false;
  }
}

function goToOrder(orderId: number) {
  void router.push({ path: '/ventas/pedidos', query: { pedido: String(orderId), open: '1' } });
}

function editSelected() {
  if (selectedQuote.value) void openEdit(selectedQuote.value);
}

function convertSelected() {
  if (selectedQuote.value) void convertToOrder(selectedQuote.value);
}

function viewSelectedOrder() {
  if (selectedQuote.value?.order_id) goToOrder(selectedQuote.value.order_id);
}

function viewSelectedInvoice() {
  if (selectedQuote.value?.invoice_id) {
    void router.push({ path: '/ventas/facturas', query: { open: String(selectedQuote.value.invoice_id) } });
  }
}

async function openFromQuery() {
  const id = Number(route.query.cotizacion || route.query.open || route.query.edit);
  if (!id) return;
  try {
    const detail = await api.get(`/sales-quotes/${id}`) as SaleQuote;
    if (String(route.query.edit || route.query.editar || '') === String(id)) {
      await openEdit(detail, detail);
      return;
    }
    selectedQuote.value = detail;
    view.value = 'details';
  } catch (error: any) {
    notify(error.message || 'No se pudo abrir la cotización', 'error');
  }
}

watch(() => route.query, () => { void openFromQuery(); }, { deep: true });

onMounted(async () => {
  await Promise.all([loadCatalogs(), loadQuotes()]);
  await openFromQuery();
});
</script>
