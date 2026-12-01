<template>
  <Teleport to="body">
    <div v-if="open && data" class="gr-print-root fixed inset-0 z-[100] overflow-y-auto bg-slate-900/60 backdrop-blur-sm">
      <div class="gr-print-toolbar sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
        <div class="flex min-w-0 items-center gap-3">
          <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#273e50] text-sm font-bold text-white">J</div>
          <div class="min-w-0">
            <p class="truncate text-sm font-semibold text-slate-800">Vista previa · Liquidación {{ data.receipt_number }}</p>
            <p class="text-xs text-slate-500">Formato A4 · Detalle de inventario y contabilización · Lista para imprimir o guardar como PDF</p>
          </div>
        </div>
        <div class="flex items-center gap-2">
          <button type="button" class="btn btn-secondary" @click="$emit('close')">Cerrar</button>
          <button type="button" class="btn btn-primary" @click="printNow">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4H7v4a2 2 0 002 2zM7 9V5a2 2 0 012-2h6a2 2 0 012 2v4" />
            </svg>
            Imprimir / Guardar PDF
          </button>
        </div>
      </div>

      <div class="gr-print-sheet mx-auto my-6 w-full max-w-[210mm] bg-white px-6 py-8 text-slate-800 shadow-2xl sm:px-10 sm:py-10">
        <header class="flex flex-wrap items-start justify-between gap-6 border-b border-slate-200 pb-6">
          <div class="flex items-center gap-3">
            <div class="flex h-12 w-12 items-center justify-center rounded-xl bg-[#273e50] text-xl font-bold text-white">J</div>
            <div>
              <p class="text-lg font-bold tracking-tight text-[#273e50]">JACONT</p>
              <p class="text-xs text-slate-500">Sistema de Gestión Empresarial</p>
            </div>
          </div>
          <div class="text-left sm:text-right">
            <p class="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#00b3a0]">Documento de liquidación</p>
            <h1 class="text-2xl font-bold tracking-tight text-[#273e50]">Liquidación de mercancía</h1>
            <p class="mt-1 text-sm font-semibold text-slate-600">{{ data.receipt_number }}</p>
            <div class="mt-2 flex flex-wrap justify-start gap-2 sm:justify-end">
              <span class="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-slate-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-600">
                <span class="h-1.5 w-1.5 rounded-full bg-[#00b3a0]" aria-hidden="true"></span>
                {{ data.status || 'Borrador' }}
              </span>
              <span class="inline-flex items-center rounded-full border border-teal-200 bg-teal-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-teal-700">
                {{ allChecksOk ? 'Contabilización validada' : 'Contabilización pendiente' }}
              </span>
            </div>
          </div>
        </header>

        <section class="mt-6 grid gap-5 sm:grid-cols-2">
          <div class="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
            <p class="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">Proveedor</p>
            <p class="mt-1.5 text-sm font-bold text-[#273e50]">{{ providerName }}</p>
            <dl class="mt-3 space-y-1 text-[11px] leading-relaxed text-slate-600">
              <div v-if="providerRnc" class="flex gap-2">
                <dt class="w-20 shrink-0 text-slate-400">RNC</dt>
                <dd>{{ providerRnc }}</dd>
              </div>
              <div v-if="providerContact" class="flex gap-2">
                <dt class="w-20 shrink-0 text-slate-400">Contacto</dt>
                <dd>{{ providerContact }}</dd>
              </div>
              <div v-if="providerPhone" class="flex gap-2">
                <dt class="w-20 shrink-0 text-slate-400">Teléfono</dt>
                <dd>{{ providerPhone }}</dd>
              </div>
              <div v-if="providerEmail" class="flex gap-2">
                <dt class="w-20 shrink-0 text-slate-400">Email</dt>
                <dd class="break-all">{{ providerEmail }}</dd>
              </div>
              <div v-if="providerAddress" class="flex gap-2">
                <dt class="w-20 shrink-0 text-slate-400">Dirección</dt>
                <dd>{{ providerAddress }}</dd>
              </div>
            </dl>
          </div>

          <div class="rounded-lg border border-slate-200 p-4">
            <p class="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">Detalle del documento</p>
            <dl class="mt-3 space-y-2 text-[11px]">
              <div class="flex items-center justify-between gap-4">
                <dt class="text-slate-500">Fecha de liquidación</dt>
                <dd class="font-semibold text-slate-700">{{ formatDate(data.date) }}</dd>
              </div>
              <div class="flex items-center justify-between gap-4">
                <dt class="text-slate-500">Almacén</dt>
                <dd class="font-semibold text-slate-700">{{ data.warehouse_name || '—' }} <span v-if="data.warehouse_code" class="text-slate-400">({{ data.warehouse_code }})</span></dd>
              </div>
              <div class="flex items-center justify-between gap-4">
                <dt class="text-slate-500">Orden de compra</dt>
                <dd class="font-semibold text-slate-700">{{ data.order_number || '—' }}</dd>
              </div>
              <div class="flex items-center justify-between gap-4">
                <dt class="text-slate-500">Factura de mercancía</dt>
                <dd class="font-semibold text-slate-700">{{ data.invoice_number || (data.purchase_invoice_id ? `FAC-${pad(data.purchase_invoice_id)}` : 'Entrada independiente') }}</dd>
              </div>
              <div class="flex items-center justify-between gap-4">
                <dt class="text-slate-500">Moneda</dt>
                <dd class="font-semibold text-slate-700">$ (DOP)</dd>
              </div>
              <div class="flex items-center justify-between gap-4">
                <dt class="text-slate-500">Líneas / facturas de gasto</dt>
                <dd class="font-semibold text-slate-700">{{ items.length }} / {{ expenses.length }}</dd>
              </div>
            </dl>
          </div>
        </section>

        <section class="gr-print-section mt-8">
          <div class="flex items-end justify-between gap-4">
            <h2 class="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">Artículos liquidados</h2>
            <span class="text-[10px] text-slate-400">{{ items.length }} línea(s)</span>
          </div>
          <div class="mt-3 overflow-x-auto">
            <table class="w-full border-collapse text-left text-[10px]">
              <thead>
                <tr class="bg-[#273e50] text-white">
                  <th class="w-7 px-1.5 py-2 text-center font-semibold">#</th>
                  <th class="px-2 py-2 font-semibold">Código</th>
                  <th class="px-2 py-2 font-semibold">Artículo</th>
                  <th class="px-2 py-2 text-center font-semibold">U/M</th>
                  <th class="px-2 py-2 text-right font-semibold">Cant.</th>
                  <th class="px-2 py-2 text-right font-semibold">Cant. base</th>
                  <th class="px-2 py-2 text-right font-semibold">Costo unit.</th>
                  <th class="px-2 py-2 text-right font-semibold">Gasto asig.</th>
                  <th class="px-2 py-2 text-right font-semibold">Costo efectivo</th>
                  <th class="px-2 py-2 text-right font-semibold">Total costo</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-200">
                <tr v-for="(item, index) in items" :key="item.id ?? index" class="align-top">
                  <td class="px-1.5 py-2.5 text-center text-slate-400">{{ index + 1 }}</td>
                  <td class="px-2 py-2.5 font-medium text-slate-700">{{ item.code || item.article_code || '—' }}</td>
                  <td class="px-2 py-2.5">
                    <p class="font-medium text-slate-800">{{ item.product || item.article_name || 'Sin descripción' }}</p>
                    <p v-if="Number(item.conversion_factor || 1) !== 1" class="mt-0.5 text-[9px] text-slate-400">
                      1 {{ item.uom || '—' }} = {{ item.conversion_factor }} {{ item.uom_base || 'UN' }}
                    </p>
                  </td>
                  <td class="px-2 py-2.5 text-center text-slate-600">{{ item.uom || '—' }}</td>
                  <td class="px-2 py-2.5 text-right text-slate-600">{{ formatQty(item.qty) }}</td>
                  <td class="px-2 py-2.5 text-right text-slate-600">{{ formatQty(item.base_qty ?? item.qty) }}</td>
                  <td class="px-2 py-2.5 text-right text-slate-600">{{ money(item.unit_cost ?? item.unit_price) }}</td>
                  <td class="px-2 py-2.5 text-right text-amber-700">{{ money(item.expense_cost) }}</td>
                  <td class="px-2 py-2.5 text-right text-slate-600">{{ money(item.effective_unit_cost ?? item.unit_cost) }}</td>
                  <td class="px-2 py-2.5 text-right font-semibold text-slate-800">{{ money(item.total_cost ?? item.total_line) }}</td>
                </tr>
                <tr v-if="!items.length">
                  <td colspan="10" class="px-3 py-8 text-center text-slate-400">Esta liquidación no tiene artículos registrados.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section class="gr-print-section mt-7">
          <div class="flex items-end justify-between gap-4">
            <h2 class="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">Facturas de gasto aplicadas</h2>
            <span class="text-[10px] text-slate-400">Se prorratean al costo sin impuestos</span>
          </div>
          <div class="mt-3 overflow-x-auto">
            <table class="w-full border-collapse text-left text-[10px]">
              <thead>
                <tr class="bg-slate-100 text-slate-600">
                  <th class="px-2 py-2 font-semibold">Factura</th>
                  <th class="px-2 py-2 font-semibold">Proveedor</th>
                  <th class="px-2 py-2 font-semibold">Fecha</th>
                  <th class="px-2 py-2 text-right font-semibold">Base sin impuesto</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-200">
                <tr v-for="(expense, index) in expenses" :key="expense.id ?? index">
                  <td class="px-2 py-2.5 font-semibold text-slate-800">{{ expense.invoice_number || `FAC-${pad(expense.id)}` }}</td>
                  <td class="px-2 py-2.5 text-slate-600">{{ expense.provider_name || '—' }}</td>
                  <td class="px-2 py-2.5 text-slate-600">{{ formatDate(expense.date) }}</td>
                  <td class="px-2 py-2.5 text-right font-semibold text-amber-700">{{ money(Number(expense.base_amount || 0) + Number(expense.additional_costs || 0)) }}</td>
                </tr>
                <tr v-if="!expenses.length">
                  <td colspan="4" class="px-3 py-6 text-center text-slate-400">Sin facturas de gasto asociadas.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section class="gr-print-section mt-7 grid gap-5 sm:grid-cols-2">
          <div>
            <p class="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">Resumen de costos</p>
            <div class="mt-3 space-y-2 text-[11px]">
              <div class="flex items-center justify-between gap-4 text-slate-600">
                <span>Mercancía recibida</span>
                <span class="font-semibold">{{ money(merchandiseTotal) }}</span>
              </div>
              <div class="flex items-center justify-between gap-4 text-slate-600">
                <span>Gastos de factura mercancía</span>
                <span class="font-semibold">{{ money(data.invoice_additional_costs) }}</span>
              </div>
              <div class="flex items-center justify-between gap-4 text-slate-600">
                <span>Facturas de gasto prorrateadas</span>
                <span class="font-semibold text-amber-700">{{ money(expenseTotal) }}</span>
              </div>
              <div class="flex items-center justify-between gap-4 rounded-md bg-[#273e50] px-3 py-2 text-sm font-bold text-white">
                <span>Total costo liquidación</span>
                <span>{{ money(landedTotal) }}</span>
              </div>
            </div>
          </div>
          <div>
            <p class="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">Comentario de la liquidación</p>
            <p class="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-600">
              {{ data.notes || 'Sin notas registradas.' }}
            </p>
          </div>
        </section>

        <section class="gr-print-section mt-8">
          <div class="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p class="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">Contabilización automática</p>
              <p v-if="accounting" class="mt-1 text-[11px] text-slate-600">
                Asiento <span class="font-semibold text-slate-800">{{ accounting.entry_number }}</span>
                · {{ formatDate(accounting.date) }}
                · {{ accounting.status }}
                <span v-if="accounting.period_code">· Período {{ accounting.period_code }}</span>
              </p>
              <p v-else class="mt-1 text-[11px] text-amber-700">No se encontró asiento automático para esta liquidación.</p>
            </div>
            <span
              class="inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider"
              :class="allChecksOk ? 'bg-teal-50 text-teal-700' : 'bg-amber-50 text-amber-700'"
            >
              {{ allChecksOk ? 'Validado · cuadrado' : 'Revisar contabilización' }}
            </span>
          </div>

          <div class="mt-3 overflow-x-auto">
            <table class="w-full border-collapse text-left text-[10px]">
              <thead>
                <tr class="bg-slate-100 text-slate-600">
                  <th class="w-7 px-2 py-2 text-center font-semibold">#</th>
                  <th class="px-2 py-2 font-semibold">Cuenta</th>
                  <th class="px-2 py-2 font-semibold">Descripción</th>
                  <th class="px-2 py-2 text-right font-semibold">Debe</th>
                  <th class="px-2 py-2 text-right font-semibold">Haber</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-200">
                <tr v-for="(line, index) in movements" :key="line.line_id ?? index">
                  <td class="px-2 py-2 text-center text-slate-400">{{ line.line_no ?? index + 1 }}</td>
                  <td class="px-2 py-2 font-semibold text-slate-700">{{ line.account_code }} · {{ line.account_name }}</td>
                  <td class="px-2 py-2 text-slate-600">{{ line.line_description || '—' }}</td>
                  <td class="px-2 py-2 text-right text-slate-700">{{ Number(line.debit) ? money(line.debit) : '—' }}</td>
                  <td class="px-2 py-2 text-right text-slate-700">{{ Number(line.credit) ? money(line.credit) : '—' }}</td>
                </tr>
                <tr v-if="!movements.length">
                  <td colspan="5" class="px-3 py-6 text-center text-slate-400">Sin líneas contables.</td>
                </tr>
              </tbody>
              <tfoot>
                <tr class="border-t-2 border-slate-300 bg-slate-50 font-bold text-slate-800">
                  <td colspan="3" class="px-2 py-2 text-right">Totales</td>
                  <td class="px-2 py-2 text-right">{{ money(totals.debit) }}</td>
                  <td class="px-2 py-2 text-right">{{ money(totals.credit) }}</td>
                </tr>
              </tfoot>
            </table>
          </div>

          <div class="mt-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3">
            <p class="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">Validación del asiento</p>
            <div class="mt-2 grid gap-1.5 text-[10px] sm:grid-cols-2">
              <div v-for="check in checks" :key="check.label" class="flex items-start gap-2">
                <span
                  class="mt-0.5 inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full text-[8px] font-bold text-white"
                  :class="check.ok ? 'bg-teal-600' : 'bg-amber-500'"
                >
                  {{ check.ok ? 'OK' : '!' }}
                </span>
                <span class="text-slate-600">
                  <span class="font-semibold text-slate-700">{{ check.label }}:</span>
                  {{ check.detail }}
                </span>
              </div>
            </div>
          </div>
        </section>

        <section class="mt-8 grid gap-6 sm:grid-cols-2">
          <div>
            <p class="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">Observaciones</p>
            <p class="mt-1.5 text-[10px] leading-relaxed text-slate-500">
              Documento interno de entrada de almacén. El costo recibido incluye las facturas de gasto prorrateadas y
              actualiza el stock y el CPP de los artículos indicados. La contabilización mostrada corresponde al asiento
              automático generado por esta liquidación.
            </p>
          </div>
          <div>
            <p class="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">Firmas</p>
            <div class="mt-8 grid grid-cols-2 gap-6">
              <div class="text-center">
                <div class="border-t border-slate-300 pt-1 text-[10px] text-slate-500">Elaborado por</div>
              </div>
              <div class="text-center">
                <div class="border-t border-slate-300 pt-1 text-[10px] text-slate-500">Autorizado por</div>
              </div>
            </div>
          </div>
        </section>

        <footer class="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3 text-[10px] text-slate-400">
          <span>JACONT · Documento generado electrónicamente</span>
          <span>{{ generatedLabel }}</span>
        </footer>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  open: boolean;
  data: any | null;
}>();

defineEmits<{ (e: 'close'): void }>();

const provider = computed(() => props.data?.provider || null);
const providerName = computed(() => provider.value?.name || props.data?.provider_name || 'Proveedor no especificado');
const providerRnc = computed(() => provider.value?.rnc_rut || provider.value?.rif || '');
const providerContact = computed(() => provider.value?.contact_name || '');
const providerPhone = computed(() => provider.value?.phone || '');
const providerEmail = computed(() => provider.value?.email || '');
const providerAddress = computed(() => {
  const p = provider.value;
  if (!p) return '';
  if (p.address) return p.address;
  return [p.street_number, p.city_sector, p.municipality, p.province]
    .filter(Boolean)
    .join(', ');
});

const items = computed(() => (Array.isArray(props.data?.items) ? props.data.items : []));
const expenses = computed(() => (Array.isArray(props.data?.expenses) ? props.data.expenses : []));
const accounting = computed(() => props.data?.accounting || null);
const movements = computed(() => (Array.isArray(accounting.value?.lines) ? accounting.value.lines : []));

const merchandiseTotal = computed(() => round2(
  items.value.reduce((sum, item) => sum + num(item.total_line), 0) || num(props.data?.merchandise_total)
));
const expenseTotal = computed(() => round2(
  expenses.value.reduce((sum, invoice) => sum + num(invoice.base_amount) + num(invoice.additional_costs), 0)
  || num(props.data?.expense_total)
));
const landedTotal = computed(() => round2(
  items.value.reduce((sum, item) => sum + (num(item.total_cost) || num(item.total_line) + num(item.expense_cost)), 0)
  || num(props.data?.receipt_total)
  || merchandiseTotal.value + expenseTotal.value
));
const invoiceBase = computed(() => round2(num(props.data?.invoiceBase)));
const totals = computed(() => {
  const debit = round2(movements.value.reduce((sum, line) => sum + num(line.debit), 0));
  const credit = round2(movements.value.reduce((sum, line) => sum + num(line.credit), 0));
  return { debit, credit, balanced: debit === credit };
});

const inventoryCode = computed(() => String(props.data?.accountCodes?.inventory || ''));
const grniCode = computed(() => String(props.data?.accountCodes?.grni || ''));
const expenseCode = computed(() => String(props.data?.accountCodes?.expense || ''));

const checks = computed(() => {
  const inventory = lineFor(inventoryCode.value);
  const grni = lineFor(grniCode.value);
  const expense = lineFor(expenseCode.value);
  const expectedDiff = round2(Math.abs(landedTotal.value - invoiceBase.value));
  const recordedDiff = round2(Math.max(num(inventory?.debit) - num(grni?.credit), 0));
  const posted = String(accounting.value?.status || '').toUpperCase() === 'CONTABILIZADO';
  return [
    {
      label: 'Asiento contabilizado',
      ok: posted,
      detail: accounting.value ? `${accounting.value.entry_number} · ${accounting.value.status}` : 'Sin asiento'
    },
    {
      label: 'Debe = Haber',
      ok: totals.value.balanced,
      detail: `${money(totals.value.debit)} / ${money(totals.value.credit)}`
    },
    {
      label: `Inventario ${inventoryCode.value} = costo liquidación`,
      ok: Boolean(inventory) && round2(num(inventory?.debit)) === landedTotal.value,
      detail: `${money(inventory?.debit)} vs ${money(landedTotal.value)}`
    },
    {
      label: `GRNI ${grniCode.value} = base factura mercancía`,
      ok: Boolean(grni) && round2(num(grni?.credit)) === invoiceBase.value,
      detail: `${money(grni?.credit)} vs ${money(invoiceBase.value)}`
    },
    {
      label: 'Diferencia capitalizada',
      ok: expectedDiff === 0
        ? num(expense?.debit) === 0 && num(expense?.credit) === 0
        : round2(num(expense?.debit) + num(expense?.credit)) === expectedDiff && recordedDiff === expectedDiff,
      detail: expectedDiff === 0 ? 'No aplica' : `${money(expectedDiff)} en ${expense?.account_code || expenseCode.value || '—'}`
    }
  ];
});

const allChecksOk = computed(() => checks.value.length > 0 && checks.value.every((check) => check.ok));

const generatedLabel = computed(() => {
  const date = props.data?.generatedAt instanceof Date ? props.data.generatedAt : new Date();
  return `Generado el ${new Intl.DateTimeFormat('es-DO', { dateStyle: 'medium', timeStyle: 'short' }).format(date)}`;
});

function lineFor(accountCode: string) {
  return movements.value.find((line) => String(line.account_code) === accountCode) || null;
}

function num(value: any) {
  const amount = Number(value || 0);
  return Number.isFinite(amount) ? amount : 0;
}

function round2(value: number) {
  return Math.round((num(value) + Number.EPSILON) * 100) / 100;
}

function money(value: any) {
  return `$${num(value).toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatQty(value: any) {
  return Number(num(value).toFixed(4)).toLocaleString('es-DO');
}

function pad(value: any) {
  if (value === undefined || value === null || value === '') return '—';
  return String(value).padStart(6, '0');
}

function formatDate(value: any) {
  if (!value) return '—';
  const raw = String(value);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? new Date(`${raw}T00:00:00`) : new Date(raw);
  if (Number.isNaN(date.getTime())) return raw;
  return new Intl.DateTimeFormat('es-DO', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(date);
}

function printNow() {
  window.print();
}
</script>

<style>
.gr-print-sheet {
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}

@media print {
  @page {
    size: A4;
    margin: 12mm;
  }

  html,
  body {
    background: #ffffff !important;
  }

  body * {
    visibility: hidden !important;
  }

  .gr-print-root,
  .gr-print-root * {
    visibility: visible !important;
  }

  .gr-print-root {
    position: absolute !important;
    inset: 0 auto auto 0 !important;
    width: 100% !important;
    overflow: visible !important;
    background: #ffffff !important;
    backdrop-filter: none !important;
  }

  .gr-print-toolbar {
    display: none !important;
  }

  .gr-print-sheet {
    width: 100% !important;
    max-width: none !important;
    margin: 0 !important;
    padding: 0 !important;
    box-shadow: none !important;
  }

  .gr-print-section {
    break-inside: avoid;
    page-break-inside: avoid;
  }
}
</style>
