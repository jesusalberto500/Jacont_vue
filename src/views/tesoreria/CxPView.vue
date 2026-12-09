<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { api } from '../../services/api';
import { notify } from '../../composables/useToast';
import PageHeader from '../../components/PageHeader.vue';
import EmptyState from '../../components/EmptyState.vue';
import StatusBadge from '../../components/StatusBadge.vue';
import type {
  AgingSummary,
  BankAccount,
  CashSession,
  PaymentMethod,
  Payable,
  Provider,
  SupplierPayment,
} from '../../types';

const loading = ref(true);
const summary = ref<AgingSummary | null>(null);
const rows = ref<Payable[]>([]);

const paymentOpen = ref(false);
const saving = ref(false);
const providers = ref<Provider[]>([]);
const paymentMethods = ref<PaymentMethod[]>([]);
const bankAccounts = ref<BankAccount[]>([]);

const form = ref({
  provider_id: 0,
  date: today(),
  notes: '',
  lines: [] as { method_id: number; amount: number; bank_account_id: number; cash_session_id: number; reference: string }[],
  allocations: [] as { purchase_invoice_id: number; amount: number }[],
});

const sessions = ref<CashSession[]>([]);

function today() {
  return new Date().toISOString().slice(0, 10);
}

function money(n?: number | null) {
  return new Intl.NumberFormat('es-DO', { style: 'currency', currency: 'DOP' }).format(Number(n || 0));
}

function fmtDate(s?: string | null) {
  if (!s) return '—';
  return s.slice(0, 10);
}

const byProvider = computed(() => {
  const map = new Map<number, { provider_id: number; provider_name: string; balance: number; maxOverdue: number }>();
  for (const r of rows.value) {
    const cur = map.get(r.provider_id) || { provider_id: r.provider_id, provider_name: r.provider_name, balance: 0, maxOverdue: 0 };
    cur.balance += Number(r.balance);
    cur.maxOverdue = Math.max(cur.maxOverdue, Number(r.days_overdue || 0));
    map.set(r.provider_id, cur);
  }
  return [...map.values()].filter((p) => Math.abs(p.balance) > 0.005).sort((a, b) => b.balance - a.balance);
});

async function loadAll() {
  loading.value = true;
  try {
    const [summaryData, rowsData] = await Promise.all([
      api.get<AgingSummary>('/payables/summary'),
      api.get<Payable[]>('/payables'),
    ]);
    summary.value = summaryData;
    rows.value = rowsData;
  } catch (err) {
    notify((err as Error).message || 'Error al cargar CxP', 'error');
  } finally {
    loading.value = false;
  }
}

async function openPaymentForm() {
  paymentOpen.value = true;
  try {
    const [provData, methodData, bankData, sessionData] = await Promise.all([
      api.get<Provider[]>('/providers'),
      api.get<PaymentMethod[]>('/payment-methods'),
      api.get<BankAccount[]>('/bank-accounts'),
      api.get<CashSession[]>('/cash-sessions?status=Abierta'),
    ]);
    providers.value = provData;
    paymentMethods.value = methodData;
    bankAccounts.value = bankData;
    sessions.value = sessionData;
  } catch (err) {
    notify((err as Error).message || 'Error al cargar datos del pago', 'error');
  }
}

function onProviderChange() {
  const open = rows.value.filter((r) => r.provider_id === form.value.provider_id && Math.abs(Number(r.balance)) > 0.005);
  form.value.allocations = open.map((r) => ({ purchase_invoice_id: r.id, amount: 0 }));
}

const linesTotal = computed(() => form.value.lines.reduce((acc, l) => acc + Number(l.amount || 0), 0));
const allocationsTotal = computed(() => form.value.allocations.reduce((acc, a) => acc + Number(a.amount || 0), 0));
const totalMismatch = computed(() => Math.abs(linesTotal.value - allocationsTotal.value) > 0.005);

function addLine() {
  form.value.lines.push({ method_id: 0, amount: 0, bank_account_id: 0, cash_session_id: 0, reference: '' });
}

function removeLine(idx: number) {
  form.value.lines.splice(idx, 1);
}

function methodById(id: number) {
  return paymentMethods.value.find((m) => m.id === id);
}

function isCheckMethod(method?: PaymentMethod | null) {
  return String(method?.code || '').toUpperCase() === 'CHE' || String(method?.kind || '').toLowerCase() === 'cheque';
}

async function ensureCheckNumber(l: { method_id: number; bank_account_id: number; reference: string }) {
  const method = methodById(l.method_id);
  if (!isCheckMethod(method) || !l.bank_account_id || String(l.reference || '').trim()) return;
  try {
    const result = await api.get<{ check_number: string }>(`/checks/next-number?bank_account_id=${l.bank_account_id}`);
    l.reference = String(result.check_number || '');
  } catch (err) {
    notify((err as Error).message || 'No se pudo obtener el número de cheque', 'warning');
  }
}

function lineValid(l: { method_id: number; amount: number; bank_account_id: number; cash_session_id: number; reference: string }) {
  const m = methodById(l.method_id);
  if (!m || Number(l.amount) <= 0) return false;
  if (Number(m.affects_cash) === 1 && !l.cash_session_id) return false;
  if (Number(m.affects_bank) === 1 && !l.bank_account_id) return false;
  if (Number(m.requires_reference) === 1 && !String(l.reference || '').trim()) return false;
  if (isCheckMethod(m) && !/^\d+$/.test(String(l.reference || '').trim())) return false;
  return true;
}

const linesValid = computed(() => form.value.lines.length > 0 && form.value.lines.every(lineValid));

function invoiceOf(id: number) {
  return rows.value.find((r) => r.id === id);
}

function canSubmit() {
  return (
    form.value.provider_id > 0 &&
    form.value.date &&
    linesValid.value &&
    form.value.allocations.length > 0 &&
    allocationsTotal.value > 0 &&
    !totalMismatch.value
  );
}

async function submitPayment() {
  if (!canSubmit()) {
    notify('Revisa el formulario: las asignaciones deben coincidir con el total pagado', 'error');
    return;
  }
  saving.value = true;
  try {
    const payload = {
      provider_id: form.value.provider_id,
      date: form.value.date,
      notes: form.value.notes || undefined,
      lines: form.value.lines.map((l) => ({
        method_id: l.method_id,
        amount: Number(l.amount),
        bank_account_id: l.bank_account_id || undefined,
        cash_session_id: l.cash_session_id || undefined,
        reference: l.reference || undefined,
      })),
      allocations: form.value.allocations
        .filter((a) => Number(a.amount) > 0)
        .map((a) => ({ purchase_invoice_id: a.purchase_invoice_id, amount: Number(a.amount) })),
    };
    const receipt = await api.post<SupplierPayment>('/supplier-payments', payload);
    notify(`Pago registrado: ${receipt.payment_number || 'comprobante'}`, 'success');
    paymentOpen.value = false;
    form.value = { provider_id: 0, date: today(), notes: '', lines: [], allocations: [] };
    await loadAll();
  } catch (err) {
    notify((err as Error).message || 'Error al registrar el pago', 'error');
  } finally {
    saving.value = false;
  }
}

onMounted(loadAll);
</script>

<template>
  <div class="flex flex-col gap-5">
    <PageHeader
      title="Cuentas por pagar"
      subtitle="Compromisos con proveedores y pagos"
      :actions="[{ label: 'Registrar pago', onClick: openPaymentForm }]"
    />

    <div v-if="loading" class="py-10 text-center text-sm text-slate-500">Cargando…</div>

    <template v-else>
      <div v-if="summary" class="grid grid-cols-2 gap-3 lg:grid-cols-6">
        <div class="card flex flex-col justify-between p-4">
          <span class="text-xs font-medium text-slate-500">Saldo total</span>
          <span class="mt-2 text-lg font-bold text-slate-900">{{ money(summary.total_balance) }}</span>
        </div>
        <div class="card flex flex-col justify-between p-4">
          <span class="text-xs font-medium text-slate-500">Vigente</span>
          <span class="mt-2 text-lg font-bold text-slate-900">{{ money(summary.current_balance) }}</span>
        </div>
        <div class="card flex flex-col justify-between p-4">
          <span class="text-xs font-medium text-slate-500">1–30 días</span>
          <span class="mt-2 text-lg font-bold text-amber-700">{{ money(summary.bucket_1_30) }}</span>
        </div>
        <div class="card flex flex-col justify-between p-4">
          <span class="text-xs font-medium text-slate-500">31–60 días</span>
          <span class="mt-2 text-lg font-bold text-amber-800">{{ money(summary.bucket_31_60) }}</span>
        </div>
        <div class="card flex flex-col justify-between p-4">
          <span class="text-xs font-medium text-slate-500">61–90 días</span>
          <span class="mt-2 text-lg font-bold text-orange-700">{{ money(summary.bucket_61_90) }}</span>
        </div>
        <div class="card flex flex-col justify-between p-4 ring-1 ring-red-200">
          <span class="text-xs font-medium text-red-600">&gt; 90 días</span>
          <span class="mt-2 text-lg font-bold text-red-700">{{ money(summary.bucket_90_plus) }}</span>
        </div>
      </div>

      <div class="grid gap-5 xl:grid-cols-2">
        <section class="card overflow-hidden">
          <div class="border-b border-slate-100 px-4 py-3">
            <h3 class="text-sm font-bold text-slate-800">Saldos por proveedor</h3>
          </div>
          <div class="overflow-x-auto">
            <table class="table-base">
              <thead>
                <tr>
                  <th>Proveedor</th>
                  <th class="text-right">Saldo</th>
                  <th class="text-right">Días vence</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="p in byProvider" :key="p.provider_id">
                  <td class="font-medium text-slate-800">{{ p.provider_name }}</td>
                  <td class="text-right font-semibold text-slate-900">{{ money(p.balance) }}</td>
                  <td class="text-right" :class="p.maxOverdue > 0 ? 'font-semibold text-red-600' : 'text-slate-600'">{{ p.maxOverdue }}</td>
                </tr>
              </tbody>
            </table>
            <EmptyState v-if="byProvider.length === 0" title="Sin saldos por pagar" />
          </div>
        </section>

        <section class="card overflow-hidden">
          <div class="border-b border-slate-100 px-4 py-3">
            <h3 class="text-sm font-bold text-slate-800">Facturas de proveedor abiertas</h3>
          </div>
          <div class="overflow-x-auto">
            <table class="table-base">
              <thead>
                <tr>
                  <th>F.º</th>
                  <th>Proveedor</th>
                  <th class="text-right">Total</th>
                  <th class="text-right">Pagado</th>
                  <th class="text-right">Saldo</th>
                  <th>Vence</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="r in rows" :key="r.id">
                  <td class="font-medium text-slate-800">{{ r.invoice_number }}</td>
                  <td class="text-slate-600">{{ r.provider_name }}</td>
                  <td class="text-right text-slate-600">{{ money(r.total_amount) }}</td>
                  <td class="text-right text-slate-600">{{ money(r.paid_total) }}</td>
                  <td class="text-right font-semibold text-slate-900">{{ money(r.balance) }}</td>
                  <td class="text-slate-600">{{ fmtDate(r.due_date) }}</td>
                  <td>
                    <StatusBadge
                      v-if="(r.days_overdue || 0) > 0"
                      :label="`Vencida ${r.days_overdue} d`"
                      color="danger"
                    />
                    <StatusBadge v-else :label="r.aging_bucket" color="neutral" />
                  </td>
                </tr>
              </tbody>
            </table>
            <EmptyState v-if="rows.length === 0" title="No hay facturas de proveedor abiertas" description="Confirma una factura de proveedor para generar cuentas por pagar." />
          </div>
        </section>
      </div>
    </template>

    <div v-if="paymentOpen" class="card space-y-4 p-4">
      <h3 class="text-sm font-bold text-slate-800">Registrar pago a proveedor</h3>

      <div class="grid gap-3 md:grid-cols-4">
        <label class="form-label">
          Proveedor
          <select v-model.number="form.provider_id" class="input" @change="onProviderChange">
            <option :value="0">Selecciona proveedor…</option>
            <option v-for="p in providers" :key="p.id" :value="p.id">{{ p.name }}</option>
          </select>
        </label>
        <label class="form-label">
          Fecha
          <input v-model="form.date" type="date" class="input" />
        </label>
        <label class="form-label md:col-span-2">
          Observaciones
          <input v-model="form.notes" class="input" placeholder="Opcional" />
        </label>
      </div>

      <div class="overflow-x-auto rounded-lg border border-slate-100">
        <table class="table-base">
          <thead>
            <tr>
              <th>Factura</th>
              <th class="text-right">Total</th>
              <th class="text-right">Saldo</th>
              <th class="w-32 text-right">Pagar</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="a in form.allocations" :key="a.purchase_invoice_id">
              <td class="font-medium text-slate-800">{{ invoiceOf(a.purchase_invoice_id)?.invoice_number }}</td>
              <td class="text-right text-slate-600">{{ money(invoiceOf(a.purchase_invoice_id)?.total_amount) }}</td>
              <td class="text-right text-slate-600">{{ money(invoiceOf(a.purchase_invoice_id)?.balance) }}</td>
              <td class="text-right">
                <input v-model.number="a.amount" type="number" min="0" step="0.01" class="input input-sm w-28 ml-auto" />
              </td>
            </tr>
          </tbody>
        </table>
        <EmptyState v-if="form.allocations.length === 0" title="Sin facturas disponibles" :description="form.provider_id ? 'Este proveedor no tiene facturas con saldo.' : 'Selecciona un proveedor para ver sus facturas.'" />
      </div>

      <div class="space-y-2">
        <div class="flex items-center justify-between">
          <h4 class="text-xs font-bold uppercase tracking-wide text-slate-500">Formas de pago</h4>
          <button type="button" class="btn btn-ghost btn-sm" @click="addLine">+ Agregar línea</button>
        </div>
        <div v-for="(line, idx) in form.lines" :key="idx" class="grid gap-2 md:grid-cols-6">
          <select v-model.number="line.method_id" class="input md:col-span-2">
            <option :value="0">Método…</option>
            <option v-for="m in paymentMethods" :key="m.id" :value="m.id">{{ m.name }}</option>
          </select>
          <input v-model.number="line.amount" type="number" min="0" step="0.01" class="input" placeholder="Monto" />
          <select v-if="methodById(line.method_id)?.affects_cash === 1" v-model.number="line.cash_session_id" class="input">
            <option :value="0">Caja abierta…</option>
            <option v-for="s in sessions" :key="s.id" :value="s.id">{{ s.cash_register_name || `Caja #${s.cash_register_id}` }}</option>
          </select>
          <select v-else-if="methodById(line.method_id)?.affects_bank === 1" v-model.number="line.bank_account_id" class="input" @change="ensureCheckNumber(line)">
            <option :value="0">Cuenta bancaria…</option>
            <option v-for="b in bankAccounts" :key="b.id" :value="b.id">{{ b.bank_name }} · {{ b.account_number }}</option>
          </select>
          <input
            v-if="methodById(line.method_id)?.requires_reference === 1"
            v-model="line.reference"
            class="input"
            :placeholder="isCheckMethod(methodById(line.method_id)) ? 'Número de cheque' : 'Referencia'"
          />
          <div class="md:col-span-3 md:flex md:justify-end">
            <button type="button" class="btn btn-ghost btn-sm text-red-600" @click="removeLine(idx)">Quitar</button>
          </div>
        </div>
        <p v-if="form.lines.some((l) => methodById(l.method_id)?.affects_cash === 1) && sessions.length === 0" class="text-xs font-medium text-red-600">
          No hay sesiones de caja abiertas: abre una caja en «Caja» para usar métodos de pago en efectivo.
        </p>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-slate-50 p-3">
        <div class="text-sm text-slate-600">
          Total pagado: <strong class="text-slate-900">{{ money(linesTotal) }}</strong>
          <span v-if="totalMismatch" class="ml-3 font-semibold text-red-600">
            ≠ asignado ({{ money(allocationsTotal) }}) — deben coincidir
          </span>
          <span v-else class="ml-3 font-medium text-emerald-700">= asignado ✓</span>
        </div>
        <div class="flex gap-2">
          <button type="button" class="btn btn-ghost" @click="paymentOpen = false; form = { provider_id: 0, date: today(), notes: '', lines: [], allocations: [] }">Cancelar</button>
          <button type="button" class="btn btn-accent" :disabled="saving || !canSubmit()" @click="submitPayment">
            {{ saving ? 'Guardando…' : 'Registrar pago' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
