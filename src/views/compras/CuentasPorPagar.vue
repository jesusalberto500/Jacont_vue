<template>
  <div>
    <PageHeader eyebrow="Compras" title="Cuentas por pagar" subtitle="Facturas de compra pendientes, vencimientos, pagos por proveedor y salidas de dinero.">
      <template #actions>
        <button type="button" class="btn btn-secondary" @click="loadAll">Recargar</button>
        <button type="button" class="btn btn-secondary" @click="router.push('/compras/pagos-registrados')">Pagos registrados</button>
        <button type="button" class="btn btn-accent" :disabled="!rows.length" @click="goToPayment([])">+ Registrar pago</button>
      </template>
    </PageHeader>

    <section v-if="summary" class="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-6">
      <div class="card p-4">
        <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Saldo total</p>
        <p class="mt-2 text-xl font-bold text-[#273e50]">{{ money(summary.total_balance) }}</p>
      </div>
      <div class="card p-4">
        <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Vigente</p>
        <p class="mt-2 text-xl font-bold text-[#273e50]">{{ money(summary.current_balance) }}</p>
      </div>
      <div class="card p-4">
        <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">1-30 días</p>
        <p class="mt-2 text-xl font-bold text-amber-700">{{ money(summary.bucket_1_30) }}</p>
      </div>
      <div class="card p-4">
        <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">31-60 días</p>
        <p class="mt-2 text-xl font-bold text-amber-800">{{ money(summary.bucket_31_60) }}</p>
      </div>
      <div class="card p-4">
        <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">61-90 días</p>
        <p class="mt-2 text-xl font-bold text-orange-700">{{ money(summary.bucket_61_90) }}</p>
      </div>
      <div class="card p-4 ring-1 ring-red-200">
        <p class="text-[10px] font-bold uppercase tracking-wider text-red-500">+90 días</p>
        <p class="mt-2 text-xl font-bold text-red-700">{{ money(summary.bucket_90_plus) }}</p>
      </div>
    </section>

    <div class="grid gap-5">
      <section class="card overflow-hidden">
        <div class="border-b border-slate-200 p-4">
          <h2 class="section-title">Saldos por proveedor</h2>
          <p class="mt-1 text-xs text-slate-400">Ordenado por mayor exposición.</p>
        </div>
        <div class="overflow-x-auto">
          <table class="table-base min-w-[520px]">
            <thead><tr><th>Proveedor</th><th class="text-right">Saldo</th><th class="text-right">Facturas</th><th class="text-right">Días vence</th><th class="text-right">Registrar pago</th></tr></thead>
            <tbody>
              <tr v-if="loading"><td colspan="5" class="empty-row">Cargando compromisos...</td></tr>
              <tr v-else-if="!providerRows.length">
                <td colspan="5" class="p-0"><EmptyState title="Sin saldos por pagar" description="Confirma una factura de proveedor para generar cuentas por pagar." /></td>
              </tr>
              <tr v-for="provider in providerRows" v-else :key="provider.provider_id">
                <td class="font-medium text-slate-800">{{ provider.provider_name }}</td>
                <td class="text-right font-semibold text-[#273e50]">{{ money(provider.balance) }}</td>
                <td class="text-right text-slate-500">{{ provider.count }}</td>
                <td class="text-right" :class="provider.maxOverdue > 0 ? 'font-semibold text-red-600' : 'text-slate-500'">{{ provider.maxOverdue }}</td>
                <td class="text-right">
                  <button type="button" class="btn btn-accent btn-sm" @click="goToPaymentByProvider(provider.provider_id)">Pagar</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section v-if="false" class="card overflow-hidden">
        <div class="flex flex-col gap-2 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 class="section-title">Facturas de proveedor abiertas</h2>
            <p class="mt-1 text-xs text-slate-400">
              {{ filteredRows.length }} documento(s) pendiente(s) · {{ selectedIds.length }} seleccionado(s).
              Incluye facturas simples, con recepción y de gasto.
            </p>
          </div>
          <div class="flex flex-wrap gap-2">
            <input v-model="search" type="search" class="input w-full sm:w-56" placeholder="Buscar proveedor o factura..." />
            <button type="button" class="btn btn-ghost btn-sm" @click="toggleSelectAll">
              {{ allVisibleSelected ? 'Desmarcar visibles' : 'Seleccionar visibles' }}
            </button>
            <button v-if="selectedIds.length" type="button" class="btn btn-ghost btn-sm" @click="clearSelection">Limpiar</button>
          </div>
        </div>
        <div class="overflow-x-auto">
          <table class="table-base min-w-[760px]">
            <thead>
              <tr>
                <th class="w-10">
                  <input
                    type="checkbox"
                    class="h-4 w-4 accent-[#00b3a0]"
                    :checked="allVisibleSelected"
                    aria-label="Seleccionar todas las facturas visibles"
                    @change="toggleSelectAll"
                  />
                </th>
                <th>Tipo</th>
                <th>Factura</th>
                <th>Proveedor</th>
                <th class="text-right">Total</th>
                <th class="text-right">Pagado</th>
                <th class="text-right">Saldo</th>
                <th>Vence</th>
                <th>Estado</th>
                <th class="text-right">Detalle</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="loading"><td colspan="10" class="empty-row">Cargando facturas...</td></tr>
              <tr v-else-if="!filteredRows.length">
                  <td colspan="10" class="p-0"><EmptyState title="No hay facturas con saldo" description="Las facturas totalmente pagadas no aparecen en esta lista." /></td>
              </tr>
              <template v-for="row in filteredRows" v-else :key="row.id">
                <tr :class="selectedIds.includes(row.id) ? 'bg-cyan-50/40' : ''">
                  <td>
                    <input
                      type="checkbox"
                      class="h-4 w-4 accent-[#00b3a0]"
                      :checked="selectedIds.includes(row.id)"
                      :aria-label="`Seleccionar factura ${row.invoice_number || row.id}`"
                      @change="toggleSelection(row.id)"
                    />
                  </td>
                  <td><StatusBadge :status="docTypeLabel(row.doc_type)" /></td>
                  <td class="font-mono text-xs font-semibold text-slate-700">{{ row.invoice_number }}</td>
                  <td>{{ row.provider_name }}</td>
                  <td class="text-right">{{ money(row.total_amount) }}</td>
                  <td class="text-right">{{ money(row.paid_total) }}</td>
                  <td class="text-right font-bold" :class="Number(row.balance) < 0 ? 'text-amber-700' : 'text-[#273e50]'">{{ money(row.balance) }}</td>
                  <td>{{ formatDate(row.due_date) }}</td>
                  <td>
                    <StatusBadge :status="Number(row.days_overdue) > 0 ? 'Vencida' : (row.aging_bucket || 'Al dia')" />
                    <span v-if="Number(row.days_overdue) > 0" class="ml-1 text-xs font-semibold text-red-600">{{ row.days_overdue }} d</span>
                  </td>
                  <td class="text-right">
                    <div class="flex justify-end gap-1">
                      <button type="button" class="btn btn-ghost btn-sm" :disabled="detailLoading" @click="toggleDetail(row)">
                        {{ detailId === row.id ? 'Ocultar' : 'Ver' }}
                      </button>
                      <button type="button" class="btn btn-accent btn-sm" @click="goToPayment([row])">Pagar</button>
                    </div>
                  </td>
                </tr>
                <tr v-if="detailId === row.id" class="bg-slate-50">
                  <td colspan="10" class="px-4 py-3">
                    <div v-if="detailLoading" class="text-sm text-slate-500">Cargando detalle de la factura...</div>
                    <div v-else-if="detail" class="space-y-3">
                      <div class="flex flex-wrap items-center justify-between gap-2">
                        <div class="flex flex-wrap items-center gap-2">
                          <StatusBadge :status="docTypeLabel(detail.doc_type)" />
                          <StatusBadge :status="detail.status" />
                          <span v-if="detail.order_number" class="text-xs text-slate-500">OC {{ detail.order_number }}</span>
                        </div>
                        <button type="button" class="btn btn-secondary btn-sm" @click="openInvoice(row)">Ver factura</button>
                      </div>

                      <div class="grid gap-3 lg:grid-cols-2">
                        <div class="overflow-hidden rounded-lg border border-slate-200">
                          <div class="bg-slate-100 px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">Ítems de la factura</div>
                          <table class="table-base min-w-full">
                            <thead>
                              <tr>
                                <th>Artículo</th>
                                <th class="text-right">Cant.</th>
                                <th class="text-right">Precio</th>
                                <th class="text-right">Total</th>
                              </tr>
                            </thead>
                            <tbody>
                              <tr v-for="item in detail.items" :key="item.id">
                                <td class="text-sm text-slate-700">{{ item.article_name || item.article_code || 'Artículo' }}</td>
                                <td class="text-right text-sm">{{ Number(item.qty_purchased).toLocaleString('es-DO') }} {{ item.uom ? `(${item.uom})` : '' }}</td>
                                <td class="text-right text-sm">{{ money(item.unit_price) }}</td>
                                <td class="text-right text-sm font-medium">{{ money(item.total_line) }}</td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                        <div class="overflow-hidden rounded-lg border border-slate-200">
                          <div class="bg-slate-100 px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">Historial de pagos</div>
                          <table class="table-base min-w-full">
                            <thead>
                              <tr>
                                <th>Fecha</th>
                                <th>Comprobante</th>
                                <th>Método</th>
                                <th class="text-right">Aplicado</th>
                              </tr>
                            </thead>
                            <tbody>
                              <tr v-if="!(detail.payments || []).length"><td colspan="4" class="empty-row">Sin pagos registrados.</td></tr>
                              <tr v-for="(payment, payIndex) in detail.payments || []" :key="payment.id ?? payIndex">
                                <td class="text-sm">{{ formatDate(payment.payment_date) }}</td>
                                <td class="font-mono text-xs">{{ payment.payment_number || '-' }}</td>
                                <td class="text-sm">{{ payment.method_name || '-' }}<span v-if="payment.reference" class="text-slate-500"> · {{ payment.reference }}</span></td>
                                <td class="text-right text-sm font-medium">
                                  {{ money(payment.applied_amount) }}
                                  <button v-if="payment.payment_id" type="button" class="ml-2 text-xs font-semibold text-[#00b3a0] hover:underline" @click="openPayment(payment.payment_id)">Ver</button>
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      </div>

                      <div class="rounded-lg border border-[#00b3a0] bg-white p-3">
                        <div class="mb-2 flex items-center justify-between">
                          <h3 class="text-[11px] font-bold uppercase tracking-wider text-[#0f766e]">Documentos relacionados</h3>
                          <span class="text-xs text-slate-400">Orden · liquidaciones · pagos</span>
                        </div>
                        <div class="grid gap-2 sm:grid-cols-3">
                          <div class="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                            <p class="text-[11px] font-semibold text-slate-500">Orden de compra</p>
                            <p class="mt-1 text-sm font-medium text-slate-700">{{ detail.order_number || 'Sin orden vinculada' }}</p>
                            <button v-if="detail.oc_id" type="button" class="mt-1 text-xs font-semibold text-[#00b3a0] hover:underline" @click="router.push('/compras/orden-compra?open=' + detail.oc_id)">Ver orden</button>
                          </div>
                          <div class="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                            <p class="text-[11px] font-semibold text-slate-500">Liquidaciones</p>
                            <p v-if="!(detail.related_receipts || []).length" class="mt-1 text-sm text-slate-500">Sin liquidaciones.</p>
                            <div v-for="receipt in detail.related_receipts || []" :key="receipt.id" class="mt-1 flex items-center justify-between gap-2 text-sm">
                              <span class="font-medium text-slate-700">{{ receipt.receipt_number }} · {{ formatDate(receipt.date) }}</span>
                              <button type="button" class="text-xs font-semibold text-[#00b3a0] hover:underline" @click="router.push('/inventario/recepciones?open=' + receipt.id)">Ver</button>
                            </div>
                          </div>
                          <div class="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                            <p class="text-[11px] font-semibold text-slate-500">Pagos al proveedor</p>
                            <p v-if="!(detail.payments || []).length" class="mt-1 text-sm text-slate-500">Sin pagos.</p>
                            <div v-for="(payment, payIndex) in detail.payments || []" :key="payment.id ?? payIndex" class="mt-1 flex items-center justify-between gap-2 text-sm">
                              <span class="font-medium text-slate-700">{{ payment.payment_number || 'Pago' }} · {{ money(payment.applied_amount) }}</span>
                              <button v-if="payment.payment_id" type="button" class="text-xs font-semibold text-[#00b3a0] hover:underline" @click="openPayment(payment.payment_id)">Ver</button>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div class="flex flex-wrap items-center justify-end gap-x-5 gap-y-1 rounded-lg bg-slate-100 px-4 py-2 text-sm text-slate-600">
                        <span>Base: <strong class="text-slate-900">{{ money(detail.base_amount) }}</strong></span>
                        <span v-if="Number(detail.additional_costs) > 0">Costos adicionales: <strong class="text-slate-900">{{ money(detail.additional_costs) }}</strong></span>
                        <span>Impuestos: <strong class="text-slate-900">{{ money(detail.tax_amount) }}</strong></span>
                        <span>Total: <strong class="text-slate-900">{{ money(detail.total_amount) }}</strong></span>
                        <span>Pagado: <strong class="text-emerald-700">{{ money(detail.paid_total) }}</strong></span>
                        <span>Saldo: <strong class="text-[#273e50]">{{ money(row.balance) }}</strong></span>
                      </div>
                    </div>
                  </td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>
      </section>
    </div>

  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { api } from '../../services/api';
import { notify } from '../../composables/useToast';
import PageHeader from '../../components/PageHeader.vue';
import EmptyState from '../../components/EmptyState.vue';
import StatusBadge from '../../components/StatusBadge.vue';
import type {
  AgingSummary,
  Payable,
  PurchaseInvoice
} from '../../types';

const loading = ref(false);
const summary = ref<AgingSummary | null>(null);
const rows = ref<Payable[]>([]);
const search = ref('');
const detailId = ref<number | null>(null);
const detail = ref<PurchaseInvoice | null>(null);
const detailLoading = ref(false);
const router = useRouter();
const selectedIds = ref<number[]>([]);

function money(value: unknown) {
  return new Intl.NumberFormat('es-DO', { style: 'currency', currency: 'DOP' }).format(Number(value || 0));
}

function formatDate(value?: string | null) {
  return value ? String(value).slice(0, 10) : '-';
}

function docTypeLabel(docType?: string | null) {
  if (docType === 'mercancia') return 'Recepcion';
  if (docType === 'gasto') return 'Gasto';
  return 'Simple';
}

function toggleSelection(id: number) {
  selectedIds.value = selectedIds.value.includes(id)
    ? selectedIds.value.filter((selected) => selected !== id)
    : [...selectedIds.value, id];
}

function toggleSelectAll() {
  const visibleIds = filteredRows.value.map((row) => row.id);
  selectedIds.value = allVisibleSelected.value
    ? selectedIds.value.filter((id) => !visibleIds.includes(id))
    : [...new Set([...selectedIds.value, ...visibleIds])];
}

function clearSelection() {
  selectedIds.value = [];
}

function openInvoice(row: Payable) {
  openInvoiceById(row.id);
}

function openInvoiceById(id: number, forcedDocType?: string | null) {
  const row = rows.value.find((item) => item.id === id);
  const docType = forcedDocType || row?.doc_type || detail.value?.doc_type;
  const path = docType === 'mercancia'
    ? '/compras/facturas-recepcion'
    : docType === 'gasto'
      ? '/compras/gastos'
      : '/compras/facturas';
  router.push({ path, query: { open: String(id) } });
}

function openPayment(paymentId: number) {
  router.push({ path: '/compras/pagos/registrar', query: { ver: String(paymentId) } });
}

const filteredRows = computed(() => {
  const term = search.value.trim().toLowerCase();
  if (!term) return rows.value;
  return rows.value.filter((row) => `${row.invoice_number || ''} ${row.provider_name || ''}`.toLowerCase().includes(term));
});

const selectedRows = computed(() => rows.value.filter((row) => selectedIds.value.includes(row.id)));
const allVisibleSelected = computed(() => filteredRows.value.length > 0 && filteredRows.value.every((row) => selectedIds.value.includes(row.id)));

const providerRows = computed(() => {
  const map = new Map<number, { provider_id: number; provider_name: string; balance: number; count: number; maxOverdue: number }>();
  for (const row of rows.value) {
    const current = map.get(row.provider_id) || {
      provider_id: row.provider_id,
      provider_name: row.provider_name,
      balance: 0,
      count: 0,
      maxOverdue: 0
    };
    current.balance += Number(row.balance || 0);
    current.count += 1;
    current.maxOverdue = Math.max(current.maxOverdue, Number(row.days_overdue || 0));
    map.set(row.provider_id, current);
  }
  return [...map.values()].sort((a, b) => b.balance - a.balance);
});

function goToPayment(preselected: Payable[]) {
  const providerId = preselected[0]?.provider_id || 0;
  const invoiceIds = preselected.map((row) => row.id).join(',');
  router.push({
    path: '/compras/pagos/registrar',
    query: {
      proveedor: String(providerId),
      facturas: invoiceIds
    }
  });
}

function goToPaymentByProvider(providerId: number) {
  router.push({
    path: '/compras/pagos/registrar',
    query: { proveedor: String(providerId) }
  });
}

async function loadAll() {
  loading.value = true;
  try {
    const [summaryData, payableRows] = await Promise.all([
      api.get<AgingSummary>('/payables/summary'),
      api.get<Payable[]>('/payables')
    ]);
    summary.value = summaryData;
    rows.value = payableRows || [];
  } catch (error: any) {
    notify(error.message || 'No se pudo cargar la cartera de proveedores', 'error');
  } finally {
    loading.value = false;
  }
}

async function toggleDetail(row: Payable) {
  if (detailId.value === row.id) {
    detailId.value = null;
    detail.value = null;
    return;
  }
  detailId.value = row.id;
  detail.value = null;
  detailLoading.value = true;
  try {
    detail.value = await api.get<PurchaseInvoice>(`/purchase-invoices/${row.id}`);
  } catch (error: any) {
    notify(error.message || 'No se pudo cargar el detalle de la factura', 'error');
    detailId.value = null;
  } finally {
    detailLoading.value = false;
  }
}

onMounted(() => {
  void loadAll();
});
</script>
