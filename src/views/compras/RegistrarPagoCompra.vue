<template>
  <div>
    <PageHeader :eyebrow="view === 'details' ? 'Compras / Cuentas por pagar / Historial' : 'Compras / Cuentas por pagar'" :title="headerTitle" :subtitle="headerSubtitle">
      <template #actions>
        <button type="button" class="btn btn-secondary" :disabled="loading" @click="refreshDocument">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Actualizar
        </button>
        <button type="button" class="btn btn-secondary" @click="back">Volver</button>
        <button
          v-if="view === 'details' && selectedPayment?.status !== 'Anulada'"
          type="button"
          class="btn btn-primary"
          @click="editPayment"
        >Editar pago</button>
        <button
          v-if="view === 'details' && selectedPayment?.status !== 'Anulada'"
          type="button"
          class="btn btn-danger"
          :disabled="voiding"
          @click="voidPayment"
        >Anular pago</button>
        <button v-if="!readonly" type="submit" form="payment-form" class="btn btn-accent" :disabled="saving">
          {{ saving ? 'Guardando...' : view === 'edit' ? 'Actualizar documento' : 'Guardar documento' }}
        </button>
      </template>
    </PageHeader>

    <form id="payment-form" class="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_320px]" @submit.prevent="submitPayment">
      <p v-if="error" class="rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-700 xl:col-span-2">{{ error }}</p>
      <p v-if="queue.length > 1" class="rounded-lg bg-cyan-50 px-4 py-3 text-xs font-medium text-[#0f766e] xl:col-span-2">
        Proveedor {{ queueIndex + 1 }} de {{ queue.length }}: {{ currentProviderName }}.
        Al guardar continuará con el siguiente proveedor.
      </p>

      <div v-if="loading" class="card p-6 text-sm text-slate-500 xl:col-span-2">{{ readonly ? 'Cargando comprobante...' : 'Cargando facturas del proveedor...' }}</div>

      <template v-else>
        <div class="space-y-5">
          <section class="card-padded">
            <div class="mb-5 flex items-center justify-between">
              <h2 class="section-title">Datos generales</h2>
              <span v-if="view !== 'create'" class="text-sm font-bold text-[#273e50]">{{ form.number || `#${viewPaymentId}` }}</span>
            </div>
            <div class="grid gap-4 sm:grid-cols-4">
              <div class="sm:col-span-2">
                <label class="label" for="pay-provider">Proveedor</label>
                <select id="pay-provider" v-model.number="form.providerId" class="select" :disabled="readonly || queue.length > 1" required @change="onProviderChange">
                  <option :value="0" disabled>Seleccione un proveedor</option>
                  <option v-for="provider in providers" :key="provider.id" :value="provider.id">{{ provider.name }}</option>
                </select>
              </div>
              <div>
                <label class="label" for="pay-date">Fecha</label>
                <input id="pay-date" v-model="form.date" type="date" class="input" :disabled="readonly" required />
              </div>
              <div>
                <label class="label" for="pay-notes">Observaciones</label>
                <input id="pay-notes" v-model="form.notes" type="text" class="input" :disabled="readonly" placeholder="Opcional" />
              </div>
            </div>
          </section>

          <section v-if="form.providerId" class="card overflow-visible">
            <div class="flex items-center justify-between border-b border-slate-200 p-4">
              <div>
                <h2 class="section-title">Facturas de {{ currentProviderName }} a relacionar</h2>
                <p class="mt-1 text-xs text-slate-400">Marca las facturas y escribe cuánto pagas en cada una. La suma es el pago.</p>
              </div>
              <button v-if="!readonly" type="button" class="btn btn-secondary btn-sm" @click="allocateAllBalances">Pagar saldos completos</button>
            </div>

            <div class="p-4">
              <div class="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                <div>
                  <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Saldo del proveedor</p>
                  <strong class="text-lg font-bold text-[#273e50]">{{ money(providerBalance) }}</strong>
                </div>
                <div class="text-right">
                  <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Total del pago = suma de facturas relacionadas</p>
                  <strong class="text-lg font-bold text-[#273e50]">{{ money(allocationsTotal) }}</strong>
                </div>
              </div>
            </div>

            <div class="overflow-visible">
              <table class="w-full min-w-[720px] text-left">
                <thead class="bg-slate-50">
                  <tr class="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th class="w-12 px-3 py-3">Incluir</th>
                    <th class="px-3 py-3">Factura</th>
                    <th class="px-3 py-3">Tipo</th>
                    <th class="px-3 py-3">Vence</th>
                    <th class="px-3 py-3 text-right">Saldo</th>
                    <th class="w-36 px-3 py-3 text-right">A pagar</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-if="!openPayables.length"><td colspan="6" class="empty-row">Este proveedor no tiene facturas con saldo.</td></tr>
                  <tr
                    v-for="payable in openPayables"
                    v-else
                    :key="payable.id"
                    class="border-t border-slate-100"
                    :class="Number(allocationOf(payable.id).amount) > 0 ? 'bg-cyan-50/30' : ''"
                  >
                    <td class="px-3 py-2">
                      <input
                        type="checkbox"
                        class="h-4 w-4 accent-[#00b3a0]"
                        :checked="Number(allocationOf(payable.id).amount) > 0"
                        :aria-label="`Incluir factura ${payable.invoice_number || payable.id}`"
                        :disabled="readonly"
                        @change="togglePayable(payable)"
                      />
                    </td>
                    <td class="px-3 py-2 font-mono text-xs font-semibold">{{ payable.invoice_number }}</td>
                    <td class="px-3 py-2"><StatusBadge :status="docTypeLabel(payable.doc_type)" /></td>
                    <td class="px-3 py-2">{{ formatDate(payable.due_date) }}</td>
                    <td class="px-3 py-2 text-right">{{ money(payable.balance) }}</td>
                    <td class="px-3 py-2">
                      <div class="flex flex-col items-end gap-1">
                        <input
                          v-model.number="allocationOf(payable.id).amount"
                          type="number"
                          min="0"
                          step="0.01"
                          class="input input-sm text-right"
                          :disabled="readonly"
                        />
                        <span v-if="overAllocation(payable)" class="text-[11px] font-semibold text-amber-700">
                          El saldo de CxP quedará en negativo.
                        </span>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section class="card-padded">
            <div class="mb-5 flex items-center justify-between">
              <div>
                <h2 class="section-title">Formas de pago</h2>
                <p class="mt-1 text-xs text-slate-400">El primer método toma automáticamente el total; agrega líneas solo para dividirlo.</p>
              </div>
              <button v-if="!readonly" type="button" class="btn btn-secondary btn-sm" @click="addLine">+ Agregar línea</button>
            </div>
          <p v-if="!readonly && noOpenCash && cashMethodsUsed" class="rounded-lg bg-amber-50 px-4 py-3 text-xs font-medium text-amber-700">
            No hay cajas abiertas. Abre un turno antes de pagar en efectivo.
          </p>
          <div v-for="(line, index) in form.lines" :key="index" class="grid gap-2 rounded-lg border border-slate-200 p-3 sm:grid-cols-12">
            <select v-model.number="line.methodId" class="select sm:col-span-3" :disabled="readonly" @change="onMethodChange(line)">
              <option :value="0" disabled>Método</option>
              <option v-for="method in paymentMethods" :key="method.id" :value="method.id">{{ method.name }}</option>
            </select>
            <input
              v-if="index === 0"
              :value="primaryLineAmount"
              type="number"
              readonly
              class="input sm:col-span-2 bg-slate-50 text-right font-semibold"
            />
            <input v-else v-model.number="line.amount" type="number" min="0" step="0.01" class="input sm:col-span-2" :disabled="readonly" placeholder="Monto" />
            <select v-if="methodOf(line)?.affects_cash" v-model.number="line.cashSessionId" class="select sm:col-span-3" :disabled="readonly">
              <option :value="0" disabled>Caja abierta</option>
              <option v-for="session in sessions" :key="session.id" :value="session.id">{{ session.register_code || `Caja #${session.cash_register_id}` }} · {{ session.cash_register_name }}</option>
            </select>
            <select
              v-else-if="methodOf(line)?.affects_bank"
              v-model.number="line.bankAccountId"
              class="select sm:col-span-3"
              :disabled="readonly"
              @change="ensureCheckNumber(line)"
            >
              <option :value="0" disabled>Cuenta bancaria</option>
              <option v-for="account in bankAccounts" :key="account.id" :value="account.id">{{ account.bank_name }} · {{ account.account_number }}</option>
            </select>
            <input
              v-model="line.reference"
              type="text"
              class="input sm:col-span-3"
              :class="{ 'ring-1 ring-amber-300': Number(methodOf(line)?.requires_reference) === 1 && !line.reference.trim() }"
              :placeholder="isCheckMethod(methodOf(line)) ? 'Número de cheque' : Number(methodOf(line)?.requires_reference) === 1 ? 'Referencia obligatoria' : 'Referencia (opcional)'"
              :required="Number(methodOf(line)?.requires_reference) === 1"
              :disabled="readonly"
            />
            <span v-if="isCheckMethod(methodOf(line))" class="self-center text-[11px] text-slate-400 sm:col-span-3">
              Secuencia automática por cuenta bancaria.
            </span>
            <button v-if="index > 0 && !readonly" type="button" class="btn btn-ghost btn-sm text-red-600 sm:col-span-1" @click="removeLine(index)">Quitar</button>
          </div>
          <button v-if="!readonly && !form.lines.length" type="button" class="btn btn-secondary btn-sm" @click="addLine">+ Agregar forma de pago</button>
        </section>

        </div>

        <aside class="space-y-5">
          <section class="card-padded xl:sticky xl:top-4">
            <h2 class="section-title">Resumen</h2>
            <dl class="mt-4 space-y-3 text-sm">
              <div class="flex items-center justify-between">
                <dt class="text-slate-500">Facturas</dt>
                <dd class="font-semibold text-slate-800">{{ form.allocations.length }}</dd>
              </div>
              <div class="flex items-center justify-between">
                <dt class="text-slate-500">Saldo del proveedor</dt>
                <dd class="font-semibold text-slate-800">{{ money(providerBalance) }}</dd>
              </div>
              <div class="flex items-center justify-between">
                <dt class="text-slate-500">Total asignado</dt>
                <dd class="font-semibold text-slate-800">{{ money(allocationsTotal) }}</dd>
              </div>
              <div class="border-t border-slate-200 pt-3">
                <div class="flex items-center justify-between">
                  <dt class="font-semibold text-slate-700">Total del pago</dt>
                  <dd class="text-xl font-bold text-[#273e50]">{{ money(linesTotal) }}</dd>
                </div>
              </div>
            </dl>

            <p v-if="!readonly && !canSubmit" class="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-700">
              {{ validationMessage }}
            </p>
            <p v-else-if="readonly" class="mt-4 rounded-lg bg-slate-100 px-3 py-2 text-xs font-medium text-slate-500">
              Documento en modo vista.
            </p>

            <div v-if="!readonly" class="mt-5 space-y-2">
              <button type="submit" class="btn btn-accent w-full" :disabled="saving">
                {{ saving ? 'Guardando...' : view === 'edit' ? 'Actualizar documento' : 'Guardar documento' }}
              </button>
              <button type="button" class="btn btn-secondary w-full" @click="back">Cancelar</button>
            </div>
            <div v-else class="mt-5 space-y-2">
              <button type="button" class="btn btn-primary w-full" @click="editPayment">Editar pago</button>
              <button type="button" class="btn btn-secondary w-full" @click="back">Cerrar</button>
            </div>
          </section>

          <section v-if="view === 'details'" class="card-padded">
            <h2 class="section-title">Auditoría</h2>
            <dl class="mt-3 space-y-2 text-xs">
              <div class="flex items-center justify-between gap-4">
                <dt class="text-slate-400">Creado</dt>
                <dd class="font-medium text-slate-600">{{ formatDate(selectedPayment?.created_at) }}</dd>
              </div>
              <div class="flex items-center justify-between gap-4">
                <dt class="text-slate-400">Número</dt>
                <dd class="font-medium text-slate-600">{{ form.number || `#${viewPaymentId}` }}</dd>
              </div>
              <div class="flex items-center justify-between gap-4">
                <dt class="text-slate-400">Proveedor</dt>
                <dd class="max-w-[160px] truncate font-medium text-slate-600">{{ currentProviderName }}</dd>
              </div>
              <div class="flex items-center justify-between gap-4">
                <dt class="text-slate-400">Estado</dt>
                <dd><StatusBadge :status="selectedPayment?.status || 'Aplicado'" /></dd>
              </div>
            </dl>
          </section>
        </aside>
      </template>
    </form>

    <DocumentRelationsTabs
      v-if="view === 'details' && selectedPayment"
      source-type="supplier_payment"
      :source-id="selectedPayment.id"
      :source-number="form.number"
      subtitle="Facturas a las que se aplicó este pago."
      section-class="mt-5"
    >
      <div class="mt-4 overflow-x-auto">
        <table class="w-full min-w-[720px] text-left">
          <thead class="bg-slate-50">
            <tr class="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <th class="px-3 py-3">Factura</th>
              <th class="px-3 py-3">Tipo</th>
              <th class="px-3 py-3">Fecha</th>
              <th class="px-3 py-3 text-right">Total</th>
              <th class="px-3 py-3 text-right">Aplicado</th>
              <th class="px-3 py-3 text-right">Saldo actual</th>
              <th class="px-3 py-3 text-right">Ver</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="!(selectedPayment.allocations || []).length"><td colspan="7" class="empty-row">Sin facturas aplicadas.</td></tr>
            <tr
              v-for="allocation in selectedPayment.allocations || []"
              :key="allocation.id ?? allocation.purchase_invoice_id"
              class="border-t border-slate-100"
            >
              <td class="px-3 py-2 font-mono text-xs font-semibold">{{ allocation.invoice_number || `#${allocation.purchase_invoice_id}` }}</td>
              <td class="px-3 py-2"><StatusBadge :status="docTypeLabel(allocation.doc_type)" /></td>
              <td class="px-3 py-2">{{ formatDate(allocation.invoice_date) }}</td>
              <td class="px-3 py-2 text-right">{{ money(allocation.total_amount) }}</td>
              <td class="px-3 py-2 text-right font-semibold text-emerald-700">{{ money(allocation.amount) }}</td>
              <td class="px-3 py-2 text-right text-slate-500">{{ money(allocation.balance) }}</td>
              <td class="px-3 py-2 text-right">
                <button type="button" class="btn btn-ghost btn-sm !text-[#00b3a0]" @click="openInvoiceById(allocation.purchase_invoice_id, allocation.doc_type)">Ver</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </DocumentRelationsTabs>

    <ReasonModal
      :open="!!voidTarget"
      title="Anular pago"
      :message="`El pago ${voidTarget?.payment_number || `#${voidTarget?.id || ''}`} quedará oculto, se revertirán sus aplicaciones y se conservará el historial.`"
      confirm-label="Anular pago"
      :busy="voiding"
      @cancel="cancelVoid"
      @confirm="confirmVoid"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { api } from '../../services/api';
import { notify } from '../../composables/useToast';
import PageHeader from '../../components/PageHeader.vue';
import StatusBadge from '../../components/StatusBadge.vue';
import DocumentRelationsTabs from '../../components/accounting/DocumentRelationsTabs.vue';
import ReasonModal from '../../components/ReasonModal.vue';
import type {
  BankAccount,
  CashSession,
  Payable,
  PaymentMethod,
  Provider,
  SupplierPayment
} from '../../types';

interface PaymentLineForm {
  methodId: number;
  amount: number;
  bankAccountId: number;
  cashSessionId: number;
  reference: string;
}

interface AllocationForm {
  purchase_invoice_id: number;
  amount: number;
}

type PaymentView = 'create' | 'edit' | 'details';

const route = useRoute();
const router = useRouter();
const viewPaymentId = ref(Number(route.query.ver || route.query.open || route.query.editar || 0));
const view = ref<PaymentView>(route.query.editar ? 'edit' : viewPaymentId.value ? 'details' : 'create');
const readonly = computed(() => view.value === 'details');
const loading = ref(true);
const saving = ref(false);
const error = ref('');
const rows = ref<Payable[]>([]);
const providers = ref<Provider[]>([]);
const paymentMethods = ref<PaymentMethod[]>([]);
const bankAccounts = ref<BankAccount[]>([]);
const sessions = ref<CashSession[]>([]);
const openPayables = ref<Payable[]>([]);
const queue = ref<number[]>([]);
const queueIndex = ref(0);
const selectedIds = ref<number[]>(queryInvoiceIds());
const form = ref(createForm());
const selectedPayment = ref<SupplierPayment | null>(null);
const voidTarget = ref<SupplierPayment | null>(null);
const voiding = ref(false);

function createForm() {
  return {
    number: '',
    providerId: 0,
    date: new Date().toISOString().slice(0, 10),
    notes: '',
    lines: [] as PaymentLineForm[],
    allocations: [] as AllocationForm[]
  };
}

function queryInvoiceIds() {
  return String(route.query.facturas || '')
    .split(',')
    .map((value) => Number(value.trim()))
    .filter((value) => Number.isFinite(value) && value > 0);
}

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

function round2(value: number) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

const headerTitle = computed(() => {
  if (view.value === 'details') return `Pago ${form.value.number || `#${viewPaymentId.value}`}`;
  if (view.value === 'edit') return `Editar ${form.value.number || `#${viewPaymentId.value}`}`;
  return 'Registrar pago a proveedor';
});
const headerSubtitle = computed(() => {
  if (view.value === 'details') return 'Mismo formulario de registro, en modo vista de solo lectura.';
  if (view.value === 'edit') return 'Modifica el comprobante usando el mismo formulario de registro.';
  return 'Selecciona las facturas del proveedor y relaciona el pago. La suma de los importes es el total del documento.';
});
const currentProviderName = computed(() => providers.value.find((provider) => provider.id === form.value.providerId)?.name || 'Sin proveedor');
const providerBalance = computed(() => round2(openPayables.value.reduce((total, payable) => total + Number(payable.balance || 0), 0)));
const linesTotal = computed(() => round2(form.value.lines.reduce((total, line) => total + Number(line.amount || 0), 0)));
const allocationsTotal = computed(() => round2(form.value.allocations.reduce((total, allocation) => total + Number(allocation.amount || 0), 0)));
const secondaryLinesTotal = computed(() => round2(form.value.lines.slice(1).reduce((total, line) => total + Number(line.amount || 0), 0)));
const primaryLineAmount = computed(() => round2(Math.max(0, allocationsTotal.value - secondaryLinesTotal.value)));
const totalMismatch = computed(() => Math.abs(linesTotal.value - allocationsTotal.value) > 0.005);
const cashMethodsUsed = computed(() => form.value.lines.some((line) => Number(methodOf(line)?.affects_cash) === 1));
const noOpenCash = computed(() => cashMethodsUsed.value && sessions.value.length === 0);
const activeLines = computed(() => form.value.lines.filter((line, index) => index === 0 || Number(line.amount) > 0));
const canSubmit = computed(() => {
  if (!form.value.providerId || !form.value.date || !activeLines.value.length) return false;
  if (linesTotal.value <= 0 || totalMismatch.value) return false;
  if (form.value.allocations.some((allocation) => Number(allocation.amount) < 0)) return false;
  return activeLines.value.every((line) => lineValid(line) && Number(line.amount) > 0);
});
const validationMessage = computed(() => {
  if (!form.value.providerId) return 'Seleccione el proveedor.';
  if (!form.value.date) return 'Indique la fecha del pago.';
  if (allocationsTotal.value <= 0) return 'Seleccione al menos una factura o indique el monto a pagar.';
  if (!activeLines.value.length) return 'Agregue una forma de pago.';
  if (totalMismatch.value) return 'Las formas de pago deben sumar el total asignado.';
  for (const line of activeLines.value) {
    const method = methodOf(line);
    if (!method) return 'Seleccione el método de pago.';
    if (Number(method.affects_cash) === 1 && !line.cashSessionId) return 'Seleccione la caja abierta.';
    if (Number(method.affects_bank) === 1 && !line.bankAccountId) return 'Seleccione la cuenta bancaria.';
    if (Number(method.requires_reference) === 1 && !line.reference.trim()) return 'Indique la referencia del pago.';
    if (isCheckMethod(method) && !/^\d+$/.test(line.reference.trim())) return 'El número de cheque debe ser un correlativo numérico.';
  }
  return 'Revise los datos del documento.';
});

function methodOf(line: PaymentLineForm) {
  return paymentMethods.value.find((method) => method.id === line.methodId);
}

function isCheckMethod(method?: PaymentMethod | null) {
  return String(method?.code || '').toUpperCase() === 'CHE' || String(method?.kind || '').toLowerCase() === 'cheque';
}

async function ensureCheckNumber(line: PaymentLineForm) {
  const method = methodOf(line);
  if (!isCheckMethod(method) || !line.bankAccountId || line.reference.trim()) return;
  try {
    const result = await api.get<{ check_number: string }>(`/checks/next-number?bank_account_id=${line.bankAccountId}`);
    line.reference = String(result.check_number || '');
  } catch (error: any) {
    notify(error.message || 'No se pudo obtener el número de cheque', 'warning');
  }
}

function lineValid(line: PaymentLineForm) {
  const method = methodOf(line);
  if (!method || Number(line.amount) <= 0) return false;
  if (Number(method.affects_cash) === 1 && !line.cashSessionId) return false;
  if (Number(method.affects_bank) === 1 && !line.bankAccountId) return false;
  if (Number(method.requires_reference) === 1 && !line.reference.trim()) return false;
  if (isCheckMethod(method) && !/^\d+$/.test(line.reference.trim())) return false;
  return true;
}

function allocationOf(payableId: number) {
  let allocation = form.value.allocations.find((item) => item.purchase_invoice_id === payableId);
  if (!allocation) {
    allocation = { purchase_invoice_id: payableId, amount: 0 };
    form.value.allocations.push(allocation);
  }
  return allocation;
}

function overAllocation(payable: Payable) {
  const allocation = form.value.allocations.find((item) => item.purchase_invoice_id === payable.id);
  return Boolean(allocation && Number(allocation.amount) > 0 && Number(allocation.amount) > Number(payable.balance) + 0.005);
}

function applyDefaults(line: PaymentLineForm) {
  if (!line.methodId) {
    const firstMethod = paymentMethods.value.find((method) => Number(method.is_active) === 1) || paymentMethods.value[0];
    if (firstMethod) {
      line.methodId = firstMethod.id;
      onMethodChange(line);
    }
  }
  const method = methodOf(line);
  if (method && Number(method.affects_bank) === 1 && !line.bankAccountId && bankAccounts.value.length) {
    line.bankAccountId = bankAccounts.value[0].id || 0;
  }
  if (method && Number(method.affects_cash) === 1 && !line.cashSessionId && sessions.value.length) {
    line.cashSessionId = sessions.value[0].id || 0;
  }
}

function syncPrimaryLine() {
  if (!form.value.lines.length) {
    form.value.lines.push({ methodId: 0, amount: 0, bankAccountId: 0, cashSessionId: 0, reference: '' });
  }
  applyDefaults(form.value.lines[0]);
  form.value.lines[0].amount = primaryLineAmount.value;
}

function togglePayable(payable: Payable) {
  const allocation = allocationOf(payable.id);
  allocation.amount = Number(allocation.amount) > 0 ? 0 : round2(Math.max(Number(payable.balance), 0));
}

function allocateAllBalances() {
  for (const payable of openPayables.value) {
    allocationOf(payable.id).amount = round2(Math.max(Number(payable.balance), 0));
  }
}

function addLine() {
  const line: PaymentLineForm = { methodId: 0, amount: 0, bankAccountId: 0, cashSessionId: 0, reference: '' };
  applyDefaults(line);
  form.value.lines.push(line);
}

function removeLine(index: number) {
  if (index > 0) form.value.lines.splice(index, 1);
}

function onMethodChange(line: PaymentLineForm) {
  line.bankAccountId = 0;
  line.cashSessionId = 0;
  line.reference = '';
  applyDefaults(line);
  void ensureCheckNumber(line);
}

function onProviderChange() {
  if (queue.value.length > 1) return;
  loadProviderPayables();
}

function loadProviderPayables() {
  openPayables.value = rows.value.filter((row) => row.provider_id === form.value.providerId && Math.abs(Number(row.balance)) > 0.005);
  form.value.allocations = openPayables.value.map((payable) => ({
    purchase_invoice_id: payable.id,
    amount: selectedIds.value.includes(payable.id) ? round2(Math.max(Number(payable.balance), 0)) : 0
  }));
  form.value.lines = [];
}

async function loadPaymentDocument(id: number) {
  const payment = await api.get<SupplierPayment>(`/supplier-payments/${id}`);
  selectedPayment.value = payment;
  form.value = {
    ...createForm(),
    number: payment.payment_number || `#${payment.id}`,
    providerId: payment.provider_id,
    date: String(payment.date || '').slice(0, 10),
    notes: payment.notes || '',
    lines: (payment.lines || []).map((line) => ({
      methodId: Number(line.method_id || 0),
      amount: Number(line.amount || 0),
      bankAccountId: Number(line.bank_account_id || 0),
      cashSessionId: Number(line.cash_session_id || 0),
      reference: line.reference || ''
    })),
    allocations: (payment.allocations || []).map((allocation) => ({
      purchase_invoice_id: allocation.purchase_invoice_id,
      amount: Number(allocation.amount || 0)
    }))
  };
  const payableById = new Map(rows.value.map((row) => [row.id, row]));
  const originalAmounts = new Map<number, number>();
  for (const allocation of payment.allocations || []) {
    const invoiceId = Number(allocation.purchase_invoice_id);
    originalAmounts.set(invoiceId, round2((originalAmounts.get(invoiceId) || 0) + Number(allocation.amount || 0)));
  }
  openPayables.value = [...originalAmounts].map(([invoiceId, originalAmount]) => {
    const allocation = (payment.allocations || []).find((item) => Number(item.purchase_invoice_id) === invoiceId);
    const existing = payableById.get(invoiceId);
    const currentBalance = Number(existing?.balance ?? allocation?.balance ?? 0);
    const availableBalance = round2(currentBalance + originalAmount);
    if (existing) return { ...existing, balance: availableBalance };
    return {
      id: invoiceId,
      invoice_number: allocation?.invoice_number || `Factura #${invoiceId}`,
      doc_type: allocation?.doc_type || 'simple',
      provider_id: payment.provider_id,
      provider_name: payment.provider_name || '',
      date: String(allocation?.invoice_date || payment.date || '').slice(0, 10),
      due_date: String(allocation?.invoice_date || payment.date || '').slice(0, 10),
      total_amount: Number(allocation?.total_amount || 0),
      paid_total: round2(Number(allocation?.total_amount || 0) - Number(allocation?.balance || 0)),
      balance: availableBalance,
      days_overdue: 0,
      aging_bucket: 'Al dia'
    } as Payable;
  });
  form.value.allocations = [...originalAmounts].map(([purchase_invoice_id, amount]) => ({ purchase_invoice_id, amount }));
  selectedIds.value = [...originalAmounts.keys()];
}

async function loadAll() {
  loading.value = true;
  try {
    const [payableRows, providerData, methodData, bankData, sessionData] = await Promise.all([
      api.get<Payable[]>('/payables'),
      api.get<Provider[]>('/providers'),
      api.get<PaymentMethod[]>('/payment-methods'),
      api.get<BankAccount[]>('/bank-accounts'),
      api.get<CashSession[]>('/cash-sessions?status=Abierta')
    ]);
    rows.value = payableRows || [];
    providers.value = providerData || [];
    paymentMethods.value = methodData || [];
    bankAccounts.value = bankData || [];
    sessions.value = sessionData || [];
    selectedPayment.value = null;

    if (view.value !== 'create') {
      if (!viewPaymentId.value) throw new Error('No se indicó el pago a consultar');
      await loadPaymentDocument(viewPaymentId.value);
      return;
    }

    const selectedRows = rows.value.filter((row) => selectedIds.value.includes(row.id));
    queue.value = [...new Set(selectedRows.map((row) => row.provider_id))];
    const queryProvider = Number(route.query.proveedor || 0);
    if (!queue.value.length && queryProvider) queue.value = [queryProvider];
    queueIndex.value = 0;
    form.value.providerId = queue.value[0] || queryProvider || 0;
    if (form.value.providerId) loadProviderPayables();
  } catch (error: any) {
    error.value = error.message || 'No se pudieron cargar los datos del pago';
    notify(error.value, 'error');
  } finally {
    loading.value = false;
  }
}

function paymentPayload() {
  syncPrimaryLine();
  return {
    provider_id: form.value.providerId,
    date: form.value.date,
    notes: form.value.notes || undefined,
    lines: activeLines.value.map((line) => ({
      method_id: line.methodId,
      amount: Number(line.amount),
      bank_account_id: line.bankAccountId || undefined,
      cash_session_id: line.cashSessionId || undefined,
      reference: line.reference || undefined
    })),
    allocations: form.value.allocations
      .filter((allocation) => Number(allocation.amount) > 0)
      .map((allocation) => ({ purchase_invoice_id: allocation.purchase_invoice_id, amount: Number(allocation.amount) }))
  };
}

async function submitPayment() {
  if (readonly.value) return;
  error.value = '';
  syncPrimaryLine();
  if (!canSubmit.value) {
    error.value = validationMessage.value;
    notify(error.value, 'warning');
    return;
  }
  saving.value = true;
  try {
    const payload = paymentPayload();
    const payment = view.value === 'edit'
      ? (await api.put(`/supplier-payments/${viewPaymentId.value}`, payload)) as SupplierPayment
      : await api.post<SupplierPayment>('/supplier-payments', payload);
    notify(`${view.value === 'edit' ? 'Documento actualizado' : 'Documento guardado'}: ${payment?.payment_number || 'comprobante'}`, 'success');
    if (view.value === 'edit') {
      router.push({ path: '/compras/pagos/registrar', query: { ver: String(viewPaymentId.value) } });
      return;
    }
    const paidIds = form.value.allocations
      .filter((allocation) => Number(allocation.amount) > 0)
      .map((allocation) => allocation.purchase_invoice_id);
    selectedIds.value = selectedIds.value.filter((id) => !paidIds.includes(id));
    if (queueIndex.value < queue.value.length - 1) {
      queueIndex.value += 1;
      form.value.providerId = queue.value[queueIndex.value];
      form.value.notes = '';
      loadProviderPayables();
      notify(`Continúe con ${currentProviderName.value}`, 'info');
      return;
    }
    router.push('/compras/cuentas-por-pagar');
  } catch (submitError: any) {
    error.value = submitError.message || 'No se pudo guardar el documento de pago';
    notify(error.value, 'error');
  } finally {
    saving.value = false;
  }
}

async function refreshDocument() {
  if (view.value === 'create') {
    await loadAll();
    notify('Datos actualizados', 'success');
    return;
  }
  if (!viewPaymentId.value) return;
  loading.value = true;
  try {
    await loadPaymentDocument(viewPaymentId.value);
    notify('Comprobante actualizado', 'success');
  } catch (refreshError: any) {
    notify(refreshError.message || 'No se pudo actualizar el comprobante', 'error');
  } finally {
    loading.value = false;
  }
}

function voidPayment() {
  if (selectedPayment.value) voidTarget.value = selectedPayment.value;
}

function cancelVoid() {
  voidTarget.value = null;
}

async function confirmVoid(reason: string) {
  const target = voidTarget.value;
  if (!target) return;
  voiding.value = true;
  try {
    await api.post(`/supplier-payments/${target.id}/void`, { reason });
    voidTarget.value = null;
    notify('Pago anulado y ocultado correctamente.', 'success');
    await refreshDocument();
  } catch (error: any) {
    notify(error.message || 'No se pudo anular el pago', 'error');
  } finally {
    voiding.value = false;
  }
}

function editPayment() {
  router.push({ path: '/compras/pagos/registrar', query: { editar: String(viewPaymentId.value) } });
}

function back() {
  router.push('/compras/cuentas-por-pagar');
}

function openInvoiceById(id: number, docType?: string | null) {
  const path = docType === 'mercancia'
    ? '/compras/facturas-recepcion'
    : docType === 'gasto'
      ? '/compras/gastos'
      : '/compras/facturas';
  router.push({ path, query: { open: String(id) } });
}

watch(allocationsTotal, syncPrimaryLine);
watch(
  () => ({ ...route.query }),
  (query) => {
    const nextId = Number(query.ver || query.open || query.editar || 0);
    const nextView: PaymentView = query.editar ? 'edit' : (query.ver || query.open) ? 'details' : 'create';
    if (nextView === view.value && nextId === viewPaymentId.value) return;
    viewPaymentId.value = nextId;
    view.value = nextView;
    if (nextView === 'create') void loadAll();
    else if (nextId) void loadPaymentDocument(nextId);
  }
);
onMounted(loadAll);
</script>
