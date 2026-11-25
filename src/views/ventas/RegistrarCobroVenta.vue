<template>
  <div>
    <PageHeader :eyebrow="view === 'details' ? 'Ventas / Cuentas por cobrar / Historial' : 'Ventas / Cuentas por cobrar'" :title="headerTitle" :subtitle="headerSubtitle">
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
        >Editar cobro</button>
        <button
          v-if="view === 'details' && selectedPayment?.status !== 'Anulada'"
          type="button"
          class="btn btn-danger"
          :disabled="voiding"
          @click="voidPayment"
        >Anular cobro</button>
        <button v-if="!readonly" type="submit" form="payment-form" class="btn btn-accent" :disabled="saving">
          {{ saving ? 'Guardando...' : view === 'edit' ? 'Actualizar documento' : 'Guardar documento' }}
        </button>
      </template>
    </PageHeader>

    <form id="payment-form" class="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_320px]" @submit.prevent="submitPayment">
      <p v-if="error" class="rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-700 xl:col-span-2">{{ error }}</p>
      <div v-if="loading" class="card p-6 text-sm text-slate-500 xl:col-span-2">{{ readonly ? 'Cargando recibo...' : 'Cargando facturas del cliente...' }}</div>

      <template v-else>
        <div class="space-y-5">
          <section class="card-padded">
            <div class="mb-5 flex items-center justify-between">
              <h2 class="section-title">Datos generales</h2>
              <span v-if="view !== 'create'" class="text-sm font-bold text-[#273e50]">{{ form.number || `#${viewPaymentId}` }}</span>
            </div>
            <div class="grid gap-4 sm:grid-cols-4">
            <div class="sm:col-span-2">
              <label class="label" for="pay-customer">Cliente</label>
              <select id="pay-customer" v-model.number="form.customerId" class="select" :disabled="readonly" required @change="onCustomerChange">
                <option :value="0" disabled>Seleccione un cliente</option>
                <option v-for="customer in customers" :key="customer.id" :value="customer.id">{{ customer.name }}</option>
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
          <p v-if="customerCredit" class="rounded-lg bg-slate-50 px-4 py-3 text-xs text-slate-600">
            Saldo actual: <strong>{{ money(customerCredit.balance) }}</strong>
            <template v-if="customerCredit.credit_limit">
              · Límite: <strong>{{ money(customerCredit.credit_limit) }}</strong>
              · Disponible: <strong>{{ money(availableCredit(customerCredit)) }}</strong>
            </template>
          </p>
          </section>

          <section v-if="form.customerId" class="card overflow-visible">
            <div class="flex items-center justify-between border-b border-slate-200 p-4">
              <div>
                <h2 class="section-title">Facturas de {{ currentCustomerName }} a aplicar</h2>
                <p class="mt-1 text-xs text-slate-400">Indica cuánto cobras en cada factura. La suma es el total del recibo.</p>
              </div>
              <button v-if="!readonly" type="button" class="btn btn-secondary btn-sm" @click="allocateAllBalances">Cobrar saldos completos</button>
            </div>

            <div class="p-4">
              <div class="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                <div>
                  <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Saldo del cliente</p>
                  <strong class="text-lg font-bold text-[#273e50]">{{ money(customerBalance) }}</strong>
                </div>
                <div class="text-right">
                  <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Total del cobro = suma de facturas aplicadas</p>
                  <strong class="text-lg font-bold text-[#273e50]">{{ money(allocationsTotal) }}</strong>
                </div>
              </div>
            </div>

            <div class="overflow-visible">
              <table class="w-full min-w-[640px] text-left">
                <thead class="bg-slate-50">
                  <tr class="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th class="px-3 py-3">Factura</th>
                    <th class="px-3 py-3">Vence</th>
                    <th class="px-3 py-3 text-right">Saldo</th>
                    <th class="w-36 px-3 py-3 text-right">A cobrar</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-if="invoicesLoading"><td colspan="4" class="empty-row">Cargando facturas...</td></tr>
                  <tr v-else-if="!openInvoices.length"><td colspan="4" class="empty-row">Este cliente no tiene facturas con saldo.</td></tr>
                  <tr
                    v-for="invoice in openInvoices"
                    v-else
                    :key="invoice.id"
                    class="border-t border-slate-100"
                    :class="Number(allocationFor(invoice.id).amount) > 0 ? 'bg-cyan-50/30' : ''"
                  >
                    <td class="px-3 py-2 font-mono text-xs font-semibold">{{ invoice.internal_number || invoice.ncf || `Factura #${invoice.id}` }}</td>
                    <td class="px-3 py-2">{{ formatDate(invoice.due_date) }}</td>
                    <td class="px-3 py-2 text-right">{{ money(invoice.balance) }}</td>
                    <td class="px-3 py-2">
                      <input
                        :value="allocationFor(invoice.id).amount"
                        type="number"
                        min="0"
                        :max="invoice.balance"
                        step="0.01"
                        class="input input-sm text-right"
                        :class="{ 'ring-1 ring-red-300': overAllocation(invoice) }"
                        :disabled="readonly"
                        @input="setAllocation(invoice.id, $event)"
                      />
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section class="card-padded">
            <div class="mb-5 flex items-center justify-between">
              <div>
                <h2 class="section-title">Formas de cobro</h2>
                <p class="mt-1 text-xs text-slate-400">El primer método toma automáticamente el total; agrega líneas solo para dividirlo.</p>
              </div>
              <button v-if="!readonly" type="button" class="btn btn-secondary btn-sm" @click="addLine">+ Agregar línea</button>
            </div>
          <p v-if="!readonly && noOpenCash && cashMethodsUsed" class="rounded-lg bg-amber-50 px-4 py-3 text-xs font-medium text-amber-700">
            No hay cajas abiertas. Abre un turno antes de cobrar en efectivo.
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
            <select v-else-if="methodOf(line)?.affects_bank" v-model.number="line.bankAccountId" class="select sm:col-span-3" :disabled="readonly">
              <option :value="0" disabled>Cuenta bancaria</option>
              <option v-for="account in bankAccounts" :key="account.id" :value="account.id">{{ account.bank_name }} · {{ account.account_number }}</option>
            </select>
            <input
              v-model="line.reference"
              type="text"
              class="input sm:col-span-3"
              :class="{ 'ring-1 ring-amber-300': Number(methodOf(line)?.requires_reference) === 1 && !line.reference.trim() }"
              :placeholder="Number(methodOf(line)?.requires_reference) === 1 ? 'Referencia obligatoria' : 'Referencia (opcional)'"
              :required="Number(methodOf(line)?.requires_reference) === 1"
              :disabled="readonly"
            />
            <button v-if="index > 0 && !readonly" type="button" class="btn btn-ghost btn-sm text-red-600 sm:col-span-1" @click="removeLine(index)">Quitar</button>
          </div>
          <button v-if="!readonly && !form.lines.length" type="button" class="btn btn-secondary btn-sm" @click="addLine">+ Agregar forma de cobro</button>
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
                <dt class="text-slate-500">Saldo del cliente</dt>
                <dd class="font-semibold text-slate-800">{{ money(customerBalance) }}</dd>
              </div>
              <div class="flex items-center justify-between">
                <dt class="text-slate-500">Total asignado</dt>
                <dd class="font-semibold text-slate-800">{{ money(allocationsTotal) }}</dd>
              </div>
              <div class="border-t border-slate-200 pt-3">
                <div class="flex items-center justify-between">
                  <dt class="font-semibold text-slate-700">Total del cobro</dt>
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
              <button type="button" class="btn btn-primary w-full" @click="editPayment">Editar cobro</button>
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
                <dt class="text-slate-400">Cliente</dt>
                <dd class="max-w-[160px] truncate font-medium text-slate-600">{{ currentCustomerName }}</dd>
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
      source-type="customer_payment"
      :source-id="selectedPayment.id"
      :source-number="form.number"
      subtitle="Facturas a las que se aplicó este recibo de ingreso."
      section-class="mt-5"
    >
      <div class="mt-4 overflow-x-auto">
        <table class="w-full min-w-[720px] text-left">
          <thead class="bg-slate-50">
            <tr class="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <th class="px-3 py-3">Factura</th>
              <th class="px-3 py-3">Fecha</th>
              <th class="px-3 py-3 text-right">Total</th>
              <th class="px-3 py-3 text-right">Aplicado</th>
              <th class="px-3 py-3 text-right">Saldo actual</th>
              <th class="px-3 py-3">Estado</th>
              <th class="px-3 py-3 text-right">Ver</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="!(selectedPayment.allocations || []).length"><td colspan="7" class="empty-row">Sin facturas aplicadas.</td></tr>
            <tr
              v-for="allocation in selectedPayment.allocations || []"
              :key="allocation.id ?? allocation.sales_invoice_id"
              class="border-t border-slate-100"
            >
              <td class="px-3 py-2 font-mono text-xs font-semibold">{{ allocation.invoice_number || allocation.internal_number || allocation.ncf || `#${allocation.sales_invoice_id}` }}</td>
              <td class="px-3 py-2">{{ formatDate(allocation.invoice_date) }}</td>
              <td class="px-3 py-2 text-right">{{ money(allocation.total_amount) }}</td>
              <td class="px-3 py-2 text-right font-semibold text-emerald-700">{{ money(allocation.amount) }}</td>
              <td class="px-3 py-2 text-right text-slate-500">{{ money(allocation.balance) }}</td>
              <td class="px-3 py-2"><StatusBadge :status="allocation.status || 'Aplicada'" /></td>
              <td class="px-3 py-2 text-right">
                <button type="button" class="btn btn-ghost btn-sm !text-[#00b3a0]" @click="openInvoiceById(allocation.sales_invoice_id)">Ver</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </DocumentRelationsTabs>

    <ReasonModal
      :open="!!voidTarget"
      title="Anular recibo de ingreso"
      :message="`El recibo ${voidTarget?.receipt_number || `#${voidTarget?.id || ''}`} quedará oculto, se revertirán sus aplicaciones y se conservará el historial.`"
      confirm-label="Anular recibo"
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
  Customer,
  CustomerPayment,
  PaymentMethod,
  Receivable,
  ReceivableByCustomer,
  SaleInvoice
} from '../../types';

interface PaymentLineForm {
  methodId: number;
  amount: number;
  bankAccountId: number;
  cashSessionId: number;
  reference: string;
}

interface AllocationForm {
  sales_invoice_id: number;
  internal_number: string;
  ncf?: string | null;
  due_date?: string | null;
  balance: number;
  amount: number;
}

type PaymentView = 'create' | 'edit' | 'details';

const route = useRoute();
const router = useRouter();
const viewPaymentId = ref(Number(route.query.ver || route.query.open || route.query.editar || 0));
const view = ref<PaymentView>(route.query.editar ? 'edit' : viewPaymentId.value ? 'details' : 'create');
const readonly = computed(() => view.value === 'details');
const loading = ref(true);
const invoicesLoading = ref(false);
const saving = ref(false);
const error = ref('');
const receivableRows = ref<Receivable[]>([]);
const customerRows = ref<ReceivableByCustomer[]>([]);
const customers = ref<Customer[]>([]);
const paymentMethods = ref<PaymentMethod[]>([]);
const bankAccounts = ref<BankAccount[]>([]);
const sessions = ref<CashSession[]>([]);
const openInvoices = ref<SaleInvoice[]>([]);
const selectedIds = ref<number[]>(queryInvoiceIds());
const form = ref(createForm());
const selectedPayment = ref<CustomerPayment | null>(null);
const voidTarget = ref<CustomerPayment | null>(null);
const voiding = ref(false);

function createForm() {
  return {
    number: '',
    customerId: 0,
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

function round2(value: number) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function availableCredit(customer: ReceivableByCustomer) {
  if (!customer.credit_limit) return 0;
  return Number(customer.credit_limit) - Number(customer.balance || 0);
}

const headerTitle = computed(() => {
  if (view.value === 'details') return `Cobro ${form.value.number || `#${viewPaymentId.value}`}`;
  if (view.value === 'edit') return `Editar ${form.value.number || `#${viewPaymentId.value}`}`;
  return 'Registrar cobro a cliente';
});
const headerSubtitle = computed(() => {
  if (view.value === 'details') return 'Mismo formulario de registro, en modo vista de solo lectura.';
  if (view.value === 'edit') return 'Modifica el recibo usando el mismo formulario de registro.';
  return 'Selecciona las facturas del cliente y relaciona el cobro. La suma de los importes es el total del documento.';
});
const currentCustomerName = computed(() => customers.value.find((customer) => customer.id === form.value.customerId)?.name || 'Sin cliente');
const customerCredit = computed(() => customerRows.value.find((customer) => customer.customer_id === form.value.customerId));
const customerBalance = computed(() => round2(openInvoices.value.reduce((total, invoice) => total + Number(invoice.balance || 0), 0)));
const linesTotal = computed(() => round2(form.value.lines.reduce((total, line) => total + Number(line.amount || 0), 0)));
const allocationsTotal = computed(() => round2(form.value.allocations.reduce((total, allocation) => total + Number(allocation.amount || 0), 0)));
const secondaryLinesTotal = computed(() => round2(form.value.lines.slice(1).reduce((total, line) => total + Number(line.amount || 0), 0)));
const primaryLineAmount = computed(() => round2(Math.max(0, allocationsTotal.value - secondaryLinesTotal.value)));
const totalMismatch = computed(() => Math.abs(linesTotal.value - allocationsTotal.value) > 0.005);
const cashMethodsUsed = computed(() => form.value.lines.some((line) => Number(methodOf(line)?.affects_cash) === 1));
const noOpenCash = computed(() => cashMethodsUsed.value && sessions.value.length === 0);
const activeLines = computed(() => form.value.lines.filter((line, index) => index === 0 || Number(line.amount) > 0));
const canSubmit = computed(() => {
  if (!form.value.customerId || !form.value.date || !activeLines.value.length) return false;
  if (linesTotal.value <= 0 || totalMismatch.value) return false;
  if (form.value.allocations.some((allocation) => Number(allocation.amount) < 0)) return false;
  if (openInvoices.value.some((invoice) => overAllocation(invoice))) return false;
  return activeLines.value.every((line) => lineValid(line) && Number(line.amount) > 0);
});
const validationMessage = computed(() => {
  if (!form.value.customerId) return 'Seleccione el cliente.';
  if (!form.value.date) return 'Indique la fecha del cobro.';
  if (allocationsTotal.value <= 0) return 'Seleccione al menos una factura o indique el monto a cobrar.';
  if (openInvoices.value.some((invoice) => overAllocation(invoice))) return 'Un monto asignado supera el saldo de la factura.';
  if (!activeLines.value.length) return 'Agregue una forma de cobro.';
  if (totalMismatch.value) return 'Las formas de cobro deben sumar el total asignado.';
  for (const line of activeLines.value) {
    const method = methodOf(line);
    if (!method) return 'Seleccione el método de pago.';
    if (Number(method.affects_cash) === 1 && !line.cashSessionId) return 'Seleccione la caja abierta.';
    if (Number(method.affects_bank) === 1 && !line.bankAccountId) return 'Seleccione la cuenta bancaria.';
    if (Number(method.requires_reference) === 1 && !line.reference.trim()) return 'Indique la referencia del cobro.';
  }
  return 'Revise los datos del documento.';
});

function methodOf(line: PaymentLineForm) {
  return paymentMethods.value.find((method) => method.id === line.methodId);
}

function lineValid(line: PaymentLineForm) {
  const method = methodOf(line);
  if (!method || Number(line.amount) <= 0) return false;
  if (Number(method.affects_cash) === 1 && !line.cashSessionId) return false;
  if (Number(method.affects_bank) === 1 && !line.bankAccountId) return false;
  if (Number(method.requires_reference) === 1 && !line.reference.trim()) return false;
  return true;
}

function allocationFor(invoiceId: number): AllocationForm {
  return form.value.allocations.find((item) => item.sales_invoice_id === invoiceId) || {
    sales_invoice_id: invoiceId,
    internal_number: '',
    due_date: null,
    balance: 0,
    amount: 0
  };
}

function setAllocation(invoiceId: number, value: Event | string | number) {
  const raw = typeof value === 'string' || typeof value === 'number' ? value : (value.target as HTMLInputElement).value;
  let allocation = form.value.allocations.find((item) => item.sales_invoice_id === invoiceId);
  if (!allocation) {
    const invoice = openInvoices.value.find((item) => item.id === invoiceId);
    allocation = {
      sales_invoice_id: invoiceId,
      internal_number: invoice?.internal_number || '',
      ncf: invoice?.ncf,
      due_date: invoice?.due_date,
      balance: Number(invoice?.balance || 0),
      amount: 0
    };
    form.value.allocations.push(allocation);
  }
  allocation.amount = round2(Number(raw) || 0);
}

function overAllocation(invoice: SaleInvoice) {
  const allocation = form.value.allocations.find((item) => item.sales_invoice_id === invoice.id);
  return Boolean(allocation && Number(allocation.amount) > Number(invoice.balance) + 0.005);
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

function allocateAllBalances() {
  for (const invoice of openInvoices.value) {
    setAllocation(invoice.id, round2(Number(invoice.balance)));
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
}

function onCustomerChange() {
  form.value.lines = [];
  void loadCustomerInvoices();
}

async function loadCustomerInvoices() {
  openInvoices.value = [];
  form.value.allocations = [];
  form.value.lines = [];
  if (!form.value.customerId) return;
  invoicesLoading.value = true;
  try {
    const invoiceRows = await api.get<SaleInvoice[]>(`/sales-invoices?customer_id=${form.value.customerId}`);
    openInvoices.value = (invoiceRows || []).filter((invoice) => Number(invoice.balance) > 0.005 && invoice.status !== 'Anulada');
    for (const invoice of openInvoices.value) {
      form.value.allocations.push({
        sales_invoice_id: invoice.id,
        internal_number: invoice.internal_number || '',
        ncf: invoice.ncf,
        due_date: invoice.due_date,
        balance: Number(invoice.balance),
        amount: selectedIds.value.includes(invoice.id) ? round2(Number(invoice.balance)) : 0
      });
    }
    syncPrimaryLine();
  } catch (loadError: any) {
    error.value = loadError.message || 'No se pudieron cargar las facturas del cliente';
    notify(error.value, 'error');
  } finally {
    invoicesLoading.value = false;
  }
}

async function loadPaymentDocument(id: number) {
  const payment = await api.get<CustomerPayment>(`/customer-payments/${id}`);
  selectedPayment.value = payment;
  form.value = {
    ...createForm(),
    number: payment.receipt_number || `#${payment.id}`,
    customerId: payment.customer_id,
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
      sales_invoice_id: allocation.sales_invoice_id,
      internal_number: allocation.internal_number || '',
      ncf: allocation.ncf,
      balance: Number(allocation.amount || 0),
      amount: Number(allocation.amount || 0)
    }))
  };
  const receivableById = new Map(receivableRows.value.map((row) => [row.id, row]));
  openInvoices.value = (payment.allocations || []).map((allocation) => {
    const amount = round2(Number(allocation.amount || 0));
    const existing = receivableById.get(allocation.sales_invoice_id);
    if (existing) {
      return {
        ...existing,
        sale_type: 'credito',
        status: 'Parcial',
        subtotal: Number(existing.total || 0),
        discount_total: 0,
        tax_total: 0,
        balance: amount
      } as SaleInvoice;
    }
    return {
      id: allocation.sales_invoice_id,
      internal_number: allocation.internal_number || `Factura #${allocation.sales_invoice_id}`,
      ncf: allocation.ncf,
      customer_id: payment.customer_id,
      customer_name: payment.customer_name || '',
      date: payment.date,
      due_date: payment.date,
      sale_type: 'credito',
      status: 'Pagada',
      subtotal: amount,
      discount_total: 0,
      tax_total: 0,
      total: amount,
      paid_total: amount,
      balance: amount
    } as SaleInvoice;
  });
  selectedIds.value = form.value.allocations.map((allocation) => allocation.sales_invoice_id);
}

async function loadAll() {
  loading.value = true;
  try {
    const [receivableData, customerData, customerRowsData, methodData, bankData, sessionData] = await Promise.all([
      api.get<Receivable[]>('/receivables'),
      api.get<Customer[]>('/customers'),
      api.get<ReceivableByCustomer[]>('/receivables/customers'),
      api.get<PaymentMethod[]>('/payment-methods'),
      api.get<BankAccount[]>('/bank-accounts'),
      api.get<CashSession[]>('/cash-sessions?status=Abierta')
    ]);
    receivableRows.value = receivableData || [];
    customers.value = customerData || [];
    customerRows.value = customerRowsData || [];
    paymentMethods.value = methodData || [];
    bankAccounts.value = bankData || [];
    sessions.value = sessionData || [];
    selectedPayment.value = null;

    if (view.value !== 'create') {
      if (!viewPaymentId.value) throw new Error('No se indicó el cobro a consultar');
      await loadPaymentDocument(viewPaymentId.value);
      return;
    }

    const preselected = receivableRows.value.find((row) => selectedIds.value.includes(row.id));
    form.value.customerId = Number(route.query.cliente || preselected?.customer_id || 0);
    if (form.value.customerId) await loadCustomerInvoices();
  } catch (loadError: any) {
    error.value = loadError.message || 'No se pudieron cargar los datos del cobro';
    notify(error.value, 'error');
  } finally {
    loading.value = false;
  }
}

function paymentPayload() {
  syncPrimaryLine();
  return {
    customer_id: form.value.customerId,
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
      .map((allocation) => ({ sales_invoice_id: allocation.sales_invoice_id, amount: Number(allocation.amount) }))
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
      ? (await api.put(`/customer-payments/${viewPaymentId.value}`, payload)) as CustomerPayment
      : await api.post<CustomerPayment>('/customer-payments', payload);
    notify(`${view.value === 'edit' ? 'Documento actualizado' : 'Documento guardado'}: ${payment?.receipt_number || 'recibo'}`, 'success');
    if (view.value === 'edit') {
      router.push({ path: '/ventas/cobros/registrar', query: { ver: String(viewPaymentId.value) } });
      return;
    }
    router.push('/ventas/cuentas-por-cobrar');
  } catch (submitError: any) {
    error.value = submitError.message || 'No se pudo guardar el documento de cobro';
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
    notify('Recibo actualizado', 'success');
  } catch (refreshError: any) {
    notify(refreshError.message || 'No se pudo actualizar el recibo', 'error');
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
    await api.post(`/customer-payments/${target.id}/void`, { reason });
    voidTarget.value = null;
    notify('Recibo anulado y ocultado correctamente.', 'success');
    await refreshDocument();
  } catch (error: any) {
    notify(error.message || 'No se pudo anular el recibo', 'error');
  } finally {
    voiding.value = false;
  }
}

function editPayment() {
  router.push({ path: '/ventas/cobros/registrar', query: { editar: String(viewPaymentId.value) } });
}

function back() {
  router.push('/ventas/cuentas-por-cobrar');
}

function openInvoiceById(id: number) {
  router.push({ path: '/ventas/facturas', query: { open: String(id) } });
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
