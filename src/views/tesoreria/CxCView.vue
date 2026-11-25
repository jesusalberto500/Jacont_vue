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
  Customer,
  CustomerPayment,
  PaymentMethod,
  Receivable,
  ReceivableByCustomer,
} from '../../types';

const loading = ref(true);
const summary = ref<AgingSummary | null>(null);
const rows = ref<Receivable[]>([]);
const byCustomer = ref<ReceivableByCustomer[]>([]);

const paymentOpen = ref(false);
const saving = ref(false);
const customers = ref<Customer[]>([]);
const paymentMethods = ref<PaymentMethod[]>([]);
const bankAccounts = ref<BankAccount[]>([]);

const form = ref({
  customer_id: 0,
  date: today(),
  notes: '',
  lines: [] as { method_id: number; amount: number; bank_account_id: number; cash_session_id: number; reference: string }[],
  allocations: [] as { sales_invoice_id: number; amount: number }[],
});

const sessions = ref<CashSession[]>([]);
const openInvoices = ref<SaleInvoiceLite[]>([]);

interface SaleInvoiceLite {
  id: number;
  internal_number: string;
  status: string;
  total: number;
  paid_total?: number;
  balance: number;
}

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

async function loadAll() {
  loading.value = true;
  try {
    const [summaryData, rowsData, byCustomerData] = await Promise.all([
      api.get<AgingSummary>('/receivables/summary'),
      api.get<Receivable[]>('/receivables'),
      api.get<ReceivableByCustomer[]>('/receivables/customers'),
    ]);
    summary.value = summaryData;
    rows.value = rowsData;
    byCustomer.value = byCustomerData;
  } catch (err) {
    notify((err as Error).message || 'Error al cargar CxC', 'error');
  } finally {
    loading.value = false;
  }
}

async function openPaymentForm() {
  paymentOpen.value = true;
  try {
    const [custData, methodData, bankData, sessionsData] = await Promise.all([
      api.get<Customer[]>('/customers'),
      api.get<PaymentMethod[]>('/payment-methods'),
      api.get<BankAccount[]>('/bank-accounts'),
      api.get<CashSession[]>('/cash-sessions?status=Abierta'),
    ]);
    customers.value = custData;
    paymentMethods.value = methodData;
    bankAccounts.value = bankData;
    sessions.value = sessionsData;
  } catch (err) {
    notify((err as Error).message || 'Error al cargar datos del cobro', 'error');
  }
}

async function onCustomerChange() {
  openInvoices.value = [];
  if (!form.value.customer_id) return;
  try {
    const invoices = await api.get<SaleInvoiceLite[]>(`/sales-invoices?customer_id=${form.value.customer_id}`);
    openInvoices.value = invoices
      .filter((i) => (i.status === 'Emitida' || i.status === 'Parcial') && Number(i.balance) > 0)
      .map((i) => ({
        id: i.id,
        internal_number: i.internal_number,
        status: i.status,
        total: i.total,
        paid_total: i.paid_total,
        balance: i.balance,
      }));
    form.value.allocations = openInvoices.value.map((i) => ({ sales_invoice_id: i.id, amount: 0 }));
  } catch (err) {
    notify((err as Error).message || 'Error al cargar facturas abiertas', 'error');
  }
}

const customerCredit = computed(() => byCustomer.value.find((c) => c.customer_id === form.value.customer_id));
const linesTotal = computed(() => form.value.lines.reduce((acc, l) => acc + Number(l.amount || 0), 0));
const allocationsTotal = computed(() => form.value.allocations.reduce((acc, a) => acc + Number(a.amount || 0), 0));
const totalMismatch = computed(() => Math.abs(linesTotal.value - allocationsTotal.value) > 0.005);
const overCredit = computed(() => {
  const c = customerCredit.value;
  if (!c || !Number(c.credit_limit)) return false;
  return Number(c.balance) + linesTotal.value > Number(c.credit_limit) + 0.005;
});
const overBalance = computed(() => allocationsTotal.value > linesTotal.value + 0.005);

function addLine() {
  form.value.lines.push({ method_id: 0, amount: 0, bank_account_id: 0, cash_session_id: 0, reference: '' });
}

function removeLine(idx: number) {
  form.value.lines.splice(idx, 1);
}

function methodById(id: number) {
  return paymentMethods.value.find((m) => m.id === id);
}

function overAlloc(a: { sales_invoice_id: number; amount: number }) {
  const inv = openInvoices.value.find((i) => i.id === a.sales_invoice_id);
  return inv ? Number(a.amount) > Number(inv.balance) + 0.005 : false;
}

function allocValue(invoiceId: number) {
  const a = form.value.allocations.find((x) => x.sales_invoice_id === invoiceId);
  return a ? a.amount : 0;
}

function setAllocValue(invoiceId: number, event: Event) {
  const a = form.value.allocations.find((x) => x.sales_invoice_id === invoiceId);
  if (!a) return;
  const raw = (event.target as HTMLInputElement).value;
  a.amount = raw === '' ? 0 : Number(raw) || 0;
}

function isOverAlloc(invoiceId: number) {
  const a = form.value.allocations.find((x) => x.sales_invoice_id === invoiceId);
  return a ? overAlloc(a) : false;
}

function lineValid(l: { method_id: number; amount: number; bank_account_id: number; cash_session_id: number }) {
  const m = paymentMethods.value.find((x) => x.id === l.method_id);
  if (!m || !(Number(l.amount) > 0)) return false;
  if (Number(m.affects_cash) === 1 && !l.cash_session_id) return false;
  if (Number(m.affects_bank) === 1 && !l.bank_account_id) return false;
  return true;
}

const linesValid = computed(() => form.value.lines.length > 0 && form.value.lines.every(lineValid));

function canSubmit() {
  return (
    form.value.customer_id > 0 &&
    form.value.date &&
    linesValid.value &&
    form.value.allocations.length > 0 &&
    allocationsTotal.value > 0 &&
    !totalMismatch.value &&
    !overAllocations.value
  );
}

const overAllocations = computed(() => form.value.allocations.some(overAlloc));

async function submitPayment() {
  if (!canSubmit()) {
    notify('Revisa el formulario: las asignaciones deben coincidir con el total pagado', 'error');
    return;
  }
  saving.value = true;
  try {
    const payload = {
      customer_id: form.value.customer_id,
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
        .map((a) => ({ sales_invoice_id: a.sales_invoice_id, amount: Number(a.amount) })),
    };
    const receipt = await api.post<CustomerPayment>('/customer-payments', payload);
    notify(`Cobro registrado: ${receipt.receipt_number || 'comprobante'}`, 'success');
    paymentOpen.value = false;
    form.value = { customer_id: 0, date: today(), notes: '', lines: [], allocations: [] };
    openInvoices.value = [];
    await loadAll();
  } catch (err) {
    notify((err as Error).message || 'Error al registrar el cobro', 'error');
  } finally {
    saving.value = false;
  }
}

onMounted(loadAll);
</script>

<template>
  <div class="flex flex-col gap-5">
    <PageHeader
      title="Cuentas por cobrar"
      subtitle="Vencimientos y cobros de clientes"
      :actions="[{ label: 'Registrar cobro', onClick: openPaymentForm }]"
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
            <h3 class="text-sm font-bold text-slate-800">Saldos por cliente</h3>
          </div>
          <div class="overflow-x-auto">
            <table class="table-base">
              <thead>
                <tr>
                  <th>Cliente</th>
                  <th class="text-right">Saldo</th>
                  <th class="text-right">Límite de crédito</th>
                  <th class="text-right">Disponible</th>
                  <th class="text-right">Días vence</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="c in byCustomer.filter((x) => Number(x.balance) > 0)" :key="c.customer_id">
                  <td class="font-medium text-slate-800">{{ c.customer_name }}</td>
                  <td class="text-right font-semibold text-slate-900">{{ money(c.balance) }}</td>
                  <td class="text-right text-slate-600">
                    {{ c.credit_limit ? money(c.credit_limit) : 'Sin límite' }}
                  </td>
                  <td class="text-right" :class="c.credit_limit && Number(c.balance) > Number(c.credit_limit) ? 'text-red-600 font-semibold' : 'text-slate-600'">
                    {{ c.credit_limit ? money(Number(c.credit_limit) - Number(c.balance)) : '—' }}
                  </td>
                  <td class="text-right" :class="(c.days_overdue || 0) > 0 ? 'font-semibold text-red-600' : 'text-slate-600'">
                    {{ c.days_overdue || 0 }}
                  </td>
                </tr>
              </tbody>
            </table>
            <EmptyState v-if="!byCustomer.some((x) => Number(x.balance) > 0)" title="Sin saldos por cobrar" />
          </div>
        </section>

        <section class="card overflow-hidden">
          <div class="border-b border-slate-100 px-4 py-3">
            <h3 class="text-sm font-bold text-slate-800">Facturas abiertas</h3>
          </div>
          <div class="overflow-x-auto">
            <table class="table-base">
              <thead>
                <tr>
                  <th>N.º</th>
                  <th>Cliente</th>
                  <th class="text-right">Total</th>
                  <th class="text-right">Pagado</th>
                  <th class="text-right">Saldo</th>
                  <th>Vence</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="r in rows" :key="r.id">
                  <td class="font-medium text-slate-800">{{ r.internal_number }}</td>
                  <td class="text-slate-600">{{ r.customer_name }}</td>
                  <td class="text-right text-slate-600">{{ money(r.total) }}</td>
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
            <EmptyState v-if="rows.length === 0" title="No hay facturas abiertas" description="Registra una factura de venta para generar cuentas por cobrar." />
          </div>
        </section>
      </div>
    </template>

    <div v-if="paymentOpen" class="card space-y-4 p-4">
      <h3 class="text-sm font-bold text-slate-800">Registrar cobro</h3>

      <div class="grid gap-3 md:grid-cols-4">
        <label class="form-label">
          Cliente
          <select v-model.number="form.customer_id" class="input" @change="onCustomerChange">
            <option :value="0">Selecciona cliente…</option>
            <option v-for="c in customers" :key="c.id" :value="c.id">{{ c.name }}</option>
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

      <p v-if="customerCredit?.credit_limit" class="text-xs text-slate-500">
        Saldo actual: <strong>{{ money(customerCredit.balance) }}</strong> · Límite de crédito:
        <strong>{{ money(customerCredit.credit_limit) }}</strong>
        <span v-if="overCredit" class="font-semibold text-red-600"> — el cobro excede el límite disponible, verifique.</span>
      </p>
      <p v-if="sessions.length === 0 && paymentMethods.some((m) => Number(m.affects_cash) === 1)" class="text-xs font-semibold text-amber-700">
        No hay cajas abiertas: no se podrán registrar cobros en efectivo hasta abrir una sesión en Caja.
      </p>

      <div class="overflow-x-auto rounded-lg border border-slate-100">
        <table class="table-base">
          <thead>
            <tr>
              <th>Factura</th>
              <th class="text-right">Total</th>
              <th class="text-right">Saldo</th>
              <th class="w-32 text-right">Aplicar</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="inv in openInvoices" :key="inv.id">
              <td class="font-medium text-slate-800">{{ inv.internal_number }}</td>
              <td class="text-right text-slate-600">{{ money(inv.total) }}</td>
              <td class="text-right text-slate-600">{{ money(inv.balance) }}</td>
              <td class="text-right">
                <input
                  :value="allocValue(inv.id)"
                  type="number"
                  min="0"
                  :max="inv.balance"
                  step="0.01"
                  class="input input-sm w-28 ml-auto"
                  :class="{ 'ring-1 ring-red-300': isOverAlloc(inv.id) }"
                  @input="setAllocValue(inv.id, $event)"
                />
              </td>
            </tr>
          </tbody>
        </table>
        <EmptyState v-if="openInvoices.length === 0" title="Sin facturas abiertas" :description="form.customer_id ? 'Este cliente no tiene facturas con saldo pendiente.' : 'Selecciona un cliente para ver sus facturas.'" />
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
            <option v-for="s in sessions" :key="s.id" :value="s.id">{{ s.register_code || `Caja #${s.cash_register_id}` }} · {{ s.cash_register_name }}</option>
          </select>
          <select v-else-if="methodById(line.method_id)?.affects_bank === 1" v-model.number="line.bank_account_id" class="input">
            <option :value="0">Cuenta bancaria…</option>
            <option v-for="b in bankAccounts" :key="b.id" :value="b.id">{{ b.bank_name }} · {{ b.account_number }}</option>
          </select>
          <input v-else-if="methodById(line.method_id)?.requires_reference === 1" v-model="line.reference" class="input" placeholder="Referencia" />
          <div class="md:col-span-3 md:flex md:justify-end">
            <button type="button" class="btn btn-ghost btn-sm text-red-600" @click="removeLine(idx)">Quitar</button>
          </div>
        </div>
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
          <button type="button" class="btn btn-ghost" @click="paymentOpen = false; form = { customer_id: 0, date: today(), notes: '', lines: [], allocations: [] }; openInvoices = []">Cancelar</button>
          <button type="button" class="btn btn-accent" :disabled="saving || !canSubmit()" @click="submitPayment">
            {{ saving ? 'Guardando…' : 'Registrar cobro' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
