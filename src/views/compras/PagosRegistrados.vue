<template>
  <div>
    <PageHeader eyebrow="Compras" title="Pagos registrados" subtitle="Comprobantes de salida de dinero a proveedores y su aplicación a facturas.">
      <template #actions>
        <button type="button" class="btn btn-secondary" :disabled="paymentsLoading" @click="loadPayments">Recargar</button>
        <button type="button" class="btn btn-accent" @click="openPayment()">+ Registrar pago</button>
      </template>
    </PageHeader>

    <section class="card mb-5 p-4">
      <div class="grid gap-3 md:grid-cols-3">
        <div>
          <label class="label" for="payment-search">Buscar</label>
          <input
            id="payment-search"
            v-model="search"
            type="search"
            class="input"
            placeholder="Comprobante o proveedor"
            @keyup.enter="loadPayments"
          />
        </div>
        <div>
          <label class="label" for="payment-from">Desde</label>
          <input id="payment-from" v-model="from" type="date" class="input" />
        </div>
        <div>
          <label class="label" for="payment-to">Hasta</label>
          <input id="payment-to" v-model="to" type="date" class="input" />
        </div>
      </div>
      <div class="mt-4 flex flex-wrap justify-end gap-2 border-t border-slate-200 pt-4">
        <button type="button" class="btn btn-accent" :disabled="paymentsLoading" @click="loadPayments">Buscar</button>
        <button type="button" class="btn btn-secondary" :disabled="paymentsLoading" @click="clearFilters">Limpiar</button>
      </div>
    </section>

    <section class="card overflow-hidden">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 p-4">
        <div>
          <h2 class="section-title">Historial de pagos</h2>
          <p class="mt-1 text-xs text-slate-400">Cada pago se puede dividir por las facturas a las que se aplicó. El historial se conserva siempre.</p>
        </div>
        <span class="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">{{ payments.length }} pago(s)</span>
      </div>
      <div class="overflow-x-auto">
        <table class="table-base min-w-[760px]">
          <thead>
            <tr>
              <th>Comprobante</th>
              <th>Fecha</th>
              <th>Proveedor</th>
              <th class="text-right">Formas de pago</th>
              <th class="text-right">Total</th>
              <th class="text-right">Aplicado</th>
              <th>Estado</th>
              <th class="text-right">Ver</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="paymentsLoading"><td colspan="8" class="empty-row">Cargando pagos...</td></tr>
            <tr v-else-if="!payments.length">
              <td colspan="8" class="p-0">
                <EmptyState
                  :title="hasFilters ? 'Sin resultados' : 'Sin pagos registrados'"
                  :description="hasFilters
                    ? 'No hay pagos que coincidan con los filtros seleccionados.'
                    : 'Cuando registres un pago aparecerá aquí con su comprobante.'"
                />
              </td>
            </tr>
            <template v-for="payment in payments" v-else :key="payment.id">
              <tr>
                <td class="font-mono text-xs font-semibold text-slate-700">{{ payment.payment_number || '-' }}</td>
                <td>{{ formatDate(payment.date) }}</td>
                <td>{{ payment.provider_name || '-' }}</td>
                <td class="text-right">{{ payment.line_count || (payment.lines || []).length }}</td>
                <td class="text-right font-medium">{{ money(payment.total_amount) }}</td>
                <td class="text-right font-medium text-emerald-700">{{ money(payment.applied_total) }}</td>
                <td><StatusBadge :status="payment.status" /></td>
                <td class="text-right">
                  <div class="flex justify-end gap-1">
                    <button type="button" class="btn btn-ghost btn-sm" @click="togglePaymentDetail(payment)">
                      {{ expandedPaymentId === payment.id ? 'Ocultar desglose' : 'Ver desglose' }}
                    </button>
                    <button type="button" class="btn btn-ghost btn-sm" @click="openPayment(payment.id)">Ver</button>
                    <button
                      v-if="payment.status !== 'Anulada'"
                      type="button"
                      class="btn btn-danger btn-sm"
                      :disabled="voiding"
                      @click="voidPayment(payment)"
                    >Anular</button>
                  </div>
                </td>
              </tr>
              <tr v-if="expandedPaymentId === payment.id" class="bg-slate-50">
                <td colspan="8" class="px-4 py-3">
                  <div v-if="paymentDetailLoading" class="text-sm text-slate-500">Cargando desglose del pago...</div>
                  <div v-else-if="paymentDetail" class="space-y-3">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                      <div class="flex flex-wrap items-center gap-2">
                        <span class="font-mono text-xs font-semibold text-slate-700">{{ paymentDetail.payment_number || `#${paymentDetail.id}` }}</span>
                        <StatusBadge :status="paymentDetail.status" />
                        <span class="text-xs text-slate-500">{{ formatDate(paymentDetail.date) }} · {{ paymentDetail.provider_name || '-' }}</span>
                      </div>
                      <button type="button" class="btn btn-secondary btn-sm" @click="openPayment(paymentDetail.id)">Ver pago</button>
                    </div>

                    <div class="grid gap-3 lg:grid-cols-2">
                      <div class="overflow-hidden rounded-lg border border-slate-200">
                        <div class="bg-slate-100 px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">Facturas aplicadas</div>
                        <table class="table-base min-w-full">
                          <thead>
                            <tr>
                              <th>Factura</th>
                              <th>Fecha</th>
                              <th class="text-right">Total</th>
                              <th class="text-right">Aplicado</th>
                              <th class="text-right">Saldo actual</th>
                              <th class="text-right">Ver</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr v-if="!(paymentDetail.allocations || []).length"><td colspan="6" class="empty-row">Sin facturas aplicadas.</td></tr>
                            <tr v-for="(allocation, index) in paymentDetail.allocations || []" :key="allocation.id ?? index">
                              <td class="font-mono text-xs">
                                {{ allocation.invoice_number || `#${allocation.purchase_invoice_id}` }}
                                <span class="ml-1 text-[11px] text-slate-400">{{ docTypeLabel(allocation.doc_type) }}</span>
                              </td>
                              <td class="text-sm">{{ formatDate(allocation.invoice_date) }}</td>
                              <td class="text-right text-sm">{{ money(allocation.total_amount) }}</td>
                              <td class="text-right text-sm font-medium">{{ money(allocation.amount) }}</td>
                              <td class="text-right text-sm text-slate-500">{{ money(allocation.balance) }}</td>
                              <td class="text-right">
                                <button type="button" class="text-xs font-semibold text-[#00b3a0] hover:underline" @click="openInvoiceById(allocation.purchase_invoice_id, allocation.doc_type)">Ver</button>
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                      <div class="overflow-hidden rounded-lg border border-slate-200">
                        <div class="bg-slate-100 px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">Formas de pago</div>
                        <table class="table-base min-w-full">
                          <thead>
                            <tr>
                              <th>Método</th>
                              <th>Referencia</th>
                              <th class="text-right">Monto</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr v-if="!(paymentDetail.lines || []).length"><td colspan="3" class="empty-row">Sin formas de pago.</td></tr>
                            <tr v-for="line in paymentDetail.lines || []" :key="line.id">
                              <td class="text-sm">{{ line.method_name || line.method_code || '-' }}</td>
                              <td class="text-sm text-slate-500">{{ line.reference || '-' }}</td>
                              <td class="text-right text-sm font-medium">{{ money(line.amount) }}</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div class="flex flex-wrap items-center justify-end gap-x-5 gap-y-1 rounded-lg bg-slate-100 px-4 py-2 text-sm text-slate-600">
                      <span>Total del pago: <strong class="text-slate-900">{{ money(payment.total_amount) }}</strong></span>
                      <span>Aplicado: <strong class="text-emerald-700">{{ money(payment.applied_total) }}</strong></span>
                      <span>Sin aplicar: <strong class="text-amber-700">{{ money(Number(payment.total_amount || 0) - Number(payment.applied_total || 0)) }}</strong></span>
                    </div>
                  </div>
                </td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>
    </section>

    <ReasonModal
      :open="!!voidTarget"
      title="Anular pago"
      :message="`El pago ${voidTarget?.payment_number || `#${voidTarget?.id || ''}`} quedará oculto, se revertirán sus aplicaciones y se conservará el historial.`"
      confirm-label="Anular pago"
      :busy="voiding"
      @cancel="voidTarget = null"
      @confirm="confirmVoid"
    />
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
import ReasonModal from '../../components/ReasonModal.vue';
import type { SupplierPayment } from '../../types';

const router = useRouter();
const payments = ref<SupplierPayment[]>([]);
const paymentsLoading = ref(false);
const expandedPaymentId = ref<number | null>(null);
const paymentDetail = ref<SupplierPayment | null>(null);
const paymentDetailLoading = ref(false);
const paymentDetailCache = new Map<number, SupplierPayment>();
const search = ref('');
const from = ref('');
const to = ref('');
const voidTarget = ref<SupplierPayment | null>(null);
const voiding = ref(false);
const hasFilters = computed(() => Boolean(search.value.trim() || from.value || to.value));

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

function openPayment(paymentId?: number) {
  if (paymentId) router.push({ path: '/compras/pagos/registrar', query: { ver: String(paymentId) } });
  else router.push('/compras/pagos/registrar');
}

function openInvoiceById(id: number, docType?: string | null) {
  const path = docType === 'mercancia'
    ? '/compras/facturas-recepcion'
    : docType === 'gasto'
      ? '/compras/gastos'
      : '/compras/facturas';
  router.push({ path, query: { open: String(id) } });
}

async function togglePaymentDetail(payment: SupplierPayment) {
  if (expandedPaymentId.value === payment.id) {
    expandedPaymentId.value = null;
    paymentDetail.value = null;
    return;
  }

  expandedPaymentId.value = payment.id;
  const cached = paymentDetailCache.get(payment.id);
  if (cached) {
    paymentDetail.value = cached;
    return;
  }

  paymentDetail.value = null;
  paymentDetailLoading.value = true;
  try {
    const detailData = await api.get<SupplierPayment>(`/supplier-payments/${payment.id}`);
    paymentDetailCache.set(payment.id, detailData);
    if (expandedPaymentId.value === payment.id) paymentDetail.value = detailData;
  } catch (error: any) {
    if (expandedPaymentId.value === payment.id) {
      expandedPaymentId.value = null;
      paymentDetail.value = null;
    }
    notify(error.message || 'No se pudo cargar el desglose del pago', 'error');
  } finally {
    paymentDetailLoading.value = false;
  }
}

function buildPaymentsQuery() {
  const params = new URLSearchParams();
  const term = search.value.trim();
  if (term) params.set('q', term);
  if (from.value) params.set('from', from.value);
  if (to.value) params.set('to', to.value);
  const query = params.toString();
  return query ? `/supplier-payments?${query}` : '/supplier-payments';
}

function clearFilters() {
  search.value = '';
  from.value = '';
  to.value = '';
  void loadPayments();
}

async function loadPayments() {
  paymentsLoading.value = true;
  expandedPaymentId.value = null;
  paymentDetail.value = null;
  try {
    payments.value = (await api.get<SupplierPayment[]>(buildPaymentsQuery())) || [];
  } catch (error: any) {
    notify(error.message || 'No se pudieron cargar los pagos registrados', 'error');
  } finally {
    paymentsLoading.value = false;
  }
}

function voidPayment(payment: SupplierPayment) {
  voidTarget.value = payment;
}

async function confirmVoid(reason: string) {
  const target = voidTarget.value;
  if (!target) return;
  voiding.value = true;
  try {
    await api.post(`/supplier-payments/${target.id}/void`, { reason });
    voidTarget.value = null;
    paymentDetailCache.delete(target.id);
    notify('Pago anulado y ocultado correctamente.', 'success');
    await loadPayments();
  } catch (error: any) {
    notify(error.message || 'No se pudo anular el pago', 'error');
  } finally {
    voiding.value = false;
  }
}

onMounted(loadPayments);
</script>
