<template>
  <div>
    <PageHeader
      eyebrow="Contabilidad · Reportes NIIF/NIC"
      title="Reportes contables"
      subtitle="Estados financieros y libros auxiliares generados desde los asientos contabilizados."
    >
      <template #actions>
        <button type="button" class="btn btn-secondary" :disabled="loading" @click="loadAll">
          {{ loading ? 'Generando…' : 'Recargar reportes' }}
        </button>
      </template>
    </PageHeader>

    <section class="card-padded mb-5">
      <div class="grid grid-cols-1 gap-4 lg:grid-cols-5 lg:items-end">
        <div>
          <label class="label" for="report-from">Desde</label>
          <input id="report-from" v-model="from" type="date" class="input" @change="loadAll" />
        </div>
        <div>
          <label class="label" for="report-to">Hasta</label>
          <input id="report-to" v-model="to" type="date" class="input" @change="loadAll" />
        </div>
        <div class="lg:col-span-3">
          <span class="label">Períodos rápidos</span>
          <div class="mt-1 flex flex-wrap gap-2">
            <button
              v-for="year in reportYears"
              :key="year"
              type="button"
              class="btn btn-secondary btn-sm"
              @click="setPeriod(`${year}-01-01`, `${year}-12-31`)"
            >
              Ejercicio {{ year }}
            </button>
            <button type="button" class="btn btn-secondary btn-sm" @click="setPeriod('', '')">Todos</button>
          </div>
        </div>
      </div>
      <p class="mt-3 text-xs text-slate-500">Período seleccionado: <span class="font-semibold text-slate-700">{{ periodLabel }}</span></p>
    </section>

    <section class="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
      <button
        v-for="card in reportCards"
        :key="card.key"
        type="button"
        class="rounded-xl border p-4 text-left transition-colors"
        :class="activeReport === card.key ? 'border-emerald-400 bg-emerald-50/70 shadow-sm' : 'border-slate-200 bg-white hover:bg-slate-50'"
        @click="activeReport = card.key"
      >
        <div class="flex items-start justify-between gap-3">
          <div>
            <p class="text-sm font-bold text-slate-800">{{ card.title }}</p>
            <p class="mt-1 text-xs text-slate-500">{{ card.subtitle }}</p>
          </div>
          <span
            class="badge"
            :class="errors[card.key] ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-500'"
          >{{ errors[card.key] ? 'Error' : 'Listo' }}</span>
        </div>
        <p class="mt-3 text-xl font-bold text-slate-900">{{ cardValue(card.key) }}</p>
      </button>
    </section>

    <section class="card overflow-hidden">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 p-4">
        <div>
          <h2 class="section-title">{{ activeMeta.title }}</h2>
          <p class="mt-1 text-xs text-slate-500">{{ activeMeta.subtitle }} · {{ periodLabel }}</p>
        </div>
        <span class="badge bg-white text-slate-600 ring-1 ring-slate-200">{{ activeRows.length }} registro(s)</span>
      </div>

      <div v-if="loading" class="p-6 text-sm text-slate-500">Generando reportes…</div>

      <template v-else-if="activeReport === 'results'">
        <div class="grid grid-cols-1 gap-3 border-b border-slate-200 p-4 sm:grid-cols-2 xl:grid-cols-4">
          <div class="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p class="text-[11px] font-bold uppercase tracking-wider text-slate-500">Ingresos</p>
            <p class="mt-1 text-lg font-bold text-slate-900">{{ money(resultStats.income) }}</p>
          </div>
          <div class="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p class="text-[11px] font-bold uppercase tracking-wider text-slate-500">Costo de ventas</p>
            <p class="mt-1 text-lg font-bold text-slate-900">{{ money(resultStats.cost) }}</p>
          </div>
          <div class="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p class="text-[11px] font-bold uppercase tracking-wider text-slate-500">Utilidad bruta</p>
            <p class="mt-1 text-lg font-bold text-slate-900">{{ money(resultStats.gross) }}</p>
          </div>
          <div class="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p class="text-[11px] font-bold uppercase tracking-wider text-slate-500">Gastos operativos</p>
            <p class="mt-1 text-lg font-bold text-slate-900">{{ money(resultStats.expense) }}</p>
          </div>
        </div>

        <div class="space-y-3 p-4">
          <details
            v-for="group in resultGroups"
            :key="group.type"
            class="overflow-hidden rounded-xl border border-slate-200 bg-white"
            open
          >
            <summary class="flex cursor-pointer list-none items-center justify-between gap-3 bg-slate-50 px-4 py-3 marker:hidden">
              <span class="text-sm font-bold text-slate-800">{{ group.title }}</span>
              <span class="flex items-center gap-3">
                <span class="badge bg-white text-slate-600 ring-1 ring-slate-200">{{ money(group.total) }}</span>
                <span class="text-xs text-slate-400">▾</span>
              </span>
            </summary>
            <div class="overflow-x-auto p-3">
              <table class="table-base min-w-[560px]">
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Cuenta</th>
                    <th>Clasificación</th>
                    <th class="text-right">Saldo</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="row in rowsByType(group.type)" :key="row.account_id">
                    <td class="font-semibold text-slate-600">{{ row.code }}</td>
                    <td>{{ row.name }}</td>
                    <td>{{ typeLabel(row.account_type) }}</td>
                    <td class="text-right font-semibold text-slate-800">{{ money(row.balance) }}</td>
                  </tr>
                  <tr v-if="!rowsByType(group.type).length"><td colspan="4" class="empty-row">Sin movimientos en esta sección.</td></tr>
                </tbody>
              </table>
            </div>
          </details>

          <details class="overflow-hidden rounded-xl border border-slate-200 bg-white" open>
            <summary class="flex cursor-pointer list-none items-center justify-between gap-3 bg-slate-50 px-4 py-3 marker:hidden">
              <span class="text-sm font-bold text-slate-800">Resultado final</span>
              <span class="flex items-center gap-3">
                <span
                  class="badge"
                  :class="resultStats.net > 0 ? 'bg-emerald-100 text-emerald-700' : resultStats.net < 0 ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-600'"
                >{{ resultStats.net > 0 ? 'GANANCIA' : resultStats.net < 0 ? 'PÉRDIDA' : 'SIN RESULTADO' }}</span>
                <span class="text-xs text-slate-400">▾</span>
              </span>
            </summary>
            <div class="p-4">
              <div
                class="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-lg px-4 py-3 text-white"
                :class="resultStats.net > 0 ? 'bg-emerald-600' : resultStats.net < 0 ? 'bg-rose-600' : 'bg-slate-700'"
              >
                <p class="text-sm font-semibold">
                  {{ resultStats.net > 0 ? 'GANANCIA' : resultStats.net < 0 ? 'PÉRDIDA' : 'SIN GANANCIA NI PÉRDIDA' }}
                </p>
                <p class="text-2xl font-bold">{{ money(Math.abs(resultStats.net)) }}</p>
              </div>
              <table class="table-base min-w-[560px]">
                <tbody>
                  <tr class="bg-slate-900 text-white">
                    <td class="font-bold uppercase tracking-wider">Utilidad (pérdida) neta</td>
                    <td class="text-right text-lg font-bold">{{ money(resultStats.net) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </details>
        </div>
      </template>

      <template v-else-if="activeReport === 'balance'">
        <div class="grid grid-cols-1 gap-3 border-b border-slate-200 p-4 sm:grid-cols-2 xl:grid-cols-4">
          <div class="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p class="text-[11px] font-bold uppercase tracking-wider text-slate-500">Activos</p>
            <p class="mt-1 text-lg font-bold text-slate-900">{{ money(balanceStats.assets) }}</p>
          </div>
          <div class="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p class="text-[11px] font-bold uppercase tracking-wider text-slate-500">Pasivos</p>
            <p class="mt-1 text-lg font-bold text-slate-900">{{ money(balanceStats.liabilities) }}</p>
          </div>
          <div class="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p class="text-[11px] font-bold uppercase tracking-wider text-slate-500">Patrimonio + resultado</p>
            <p class="mt-1 text-lg font-bold text-slate-900">{{ money(balanceStats.equity) }}</p>
          </div>
          <div
            class="rounded-lg border p-3"
            :class="balanceStats.difference === 0 ? 'border-emerald-200 bg-emerald-50' : 'border-rose-200 bg-rose-50'"
          >
            <p class="text-[11px] font-bold uppercase tracking-wider text-slate-500">Diferencia</p>
            <p
              class="mt-1 text-lg font-bold"
              :class="balanceStats.difference === 0 ? 'text-emerald-700' : 'text-rose-700'"
            >{{ money(balanceStats.difference) }}</p>
          </div>
        </div>

        <div class="space-y-3 p-4">
          <details
            v-for="group in balanceGroups"
            :key="group.type"
            class="overflow-hidden rounded-xl border border-slate-200 bg-white"
            open
          >
            <summary class="flex cursor-pointer list-none items-center justify-between gap-3 bg-slate-50 px-4 py-3 marker:hidden">
              <span class="text-sm font-bold text-slate-800">{{ group.title }}</span>
              <span class="flex items-center gap-3">
                <span class="badge bg-white text-slate-600 ring-1 ring-slate-200">{{ money(group.total) }}</span>
                <span class="text-xs text-slate-400">▾</span>
              </span>
            </summary>
            <div class="overflow-x-auto p-3">
              <table class="table-base min-w-[560px]">
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Cuenta</th>
                    <th>Clasificación</th>
                    <th class="text-right">Saldo</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="row in rowsByType(group.type)" :key="row.account_id">
                    <td class="font-semibold text-slate-600">{{ row.code }}</td>
                    <td>{{ row.name }}</td>
                    <td>{{ typeLabel(row.account_type) }}</td>
                    <td class="text-right font-semibold text-slate-800">{{ money(row.balance) }}</td>
                  </tr>
                  <tr v-if="group.type === 'equity'">
                    <td class="font-semibold text-slate-600">—</td>
                    <td>Resultado acumulado del período</td>
                    <td>{{ typeLabel('equity') }}</td>
                    <td class="text-right font-semibold text-slate-800">{{ money(cumulativeNet) }}</td>
                  </tr>
                  <tr v-else-if="!rowsByType(group.type).length"><td colspan="4" class="empty-row">Sin movimientos en esta sección.</td></tr>
                </tbody>
              </table>
            </div>
          </details>

          <details class="overflow-hidden rounded-xl border border-slate-200 bg-white" open>
            <summary class="flex cursor-pointer list-none items-center justify-between gap-3 bg-slate-50 px-4 py-3 marker:hidden">
              <span class="text-sm font-bold text-slate-800">Comprobación final</span>
              <span class="flex items-center gap-3">
                <span
                  class="badge"
                  :class="balanceStats.difference === 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'"
                >{{ balanceStats.difference === 0 ? 'CUADRA' : 'DIFIERE' }}</span>
                <span class="text-xs text-slate-400">▾</span>
              </span>
            </summary>
            <div class="p-4">
              <table class="table-base min-w-[560px]">
                <tbody>
                  <tr>
                    <td>Activos</td>
                    <td class="text-right font-semibold text-slate-800">{{ money(balanceStats.assets) }}</td>
                  </tr>
                  <tr>
                    <td>Pasivos + patrimonio + resultado</td>
                    <td class="text-right font-semibold text-slate-800">{{ money(balanceStats.liabilities + balanceStats.equity) }}</td>
                  </tr>
                  <tr class="bg-slate-900 text-white">
                    <td class="font-bold uppercase tracking-wider">Diferencia</td>
                    <td class="text-right text-lg font-bold">{{ money(balanceStats.difference) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </details>
        </div>
      </template>

      <template v-else>
        <div class="space-y-3 p-4">
          <details class="overflow-hidden rounded-xl border border-slate-200 bg-white" open>
            <summary class="flex cursor-pointer list-none items-center justify-between gap-3 bg-slate-50 px-4 py-3 marker:hidden">
              <span class="text-sm font-bold text-slate-800">Resumen</span>
              <span class="text-xs text-slate-400">▾</span>
            </summary>
            <div class="grid grid-cols-1 gap-3 p-3 sm:grid-cols-3">
              <div v-for="card in activeSummary" :key="card.label" class="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p class="text-[11px] font-bold uppercase tracking-wider text-slate-500">{{ card.label }}</p>
                <p class="mt-1 text-lg font-bold" :class="card.alert ? 'text-rose-700' : 'text-slate-900'">{{ card.value }}</p>
              </div>
            </div>
          </details>

          <details class="overflow-hidden rounded-xl border border-slate-200 bg-white" open>
            <summary class="flex cursor-pointer list-none items-center justify-between gap-3 bg-slate-50 px-4 py-3 marker:hidden">
              <span class="text-sm font-bold text-slate-800">Detalle de movimientos</span>
              <span class="badge bg-white text-slate-600 ring-1 ring-slate-200">{{ activeRows.length }} registro(s)</span>
              <span class="text-xs text-slate-400">▾</span>
            </summary>
            <div class="overflow-x-auto p-3">
              <table class="table-base min-w-[900px]">
                <thead>
                  <tr>
                    <th v-for="column in columns" :key="column.key" :class="column.numeric ? 'text-right' : ''">{{ column.label }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-if="!activeRows.length"><td :colspan="columns.length" class="empty-row">No hay movimientos para los filtros seleccionados.</td></tr>
                  <tr v-for="(row, index) in activeRows" :key="index">
                    <td
                      v-for="column in columns"
                      :key="column.key"
                      :class="[
                        column.numeric ? 'text-right font-semibold text-slate-700' : '',
                        activeReport === 'checks' && column.key === 'status'
                          ? row.status === 'Anulado' ? 'font-semibold text-rose-700' : 'font-semibold text-emerald-700'
                          : ''
                      ]"
                    >{{ display(row, column) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </details>
        </div>
      </template>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { api } from '../../services/api';
import { notify } from '../../composables/useToast';
import PageHeader from '../../components/PageHeader.vue';

type ReportKey = 'results' | 'balance' | 'trial' | 'ledger' | 'cash' | 'journal' | 'checks';
type DataKey = ReportKey | 'resultsCumulative';
type Column = { key: string; label: string; numeric?: boolean };

type SummaryCard = { label: string; value: string; alert?: boolean };
type ReportCard = { key: ReportKey; title: string; subtitle: string };

const reportCards: ReportCard[] = [
  { key: 'results', title: 'Estado de resultados', subtitle: 'Ingresos, costos y utilidad neta' },
  { key: 'balance', title: 'Situación financiera', subtitle: 'Activos, pasivos y patrimonio' },
  { key: 'trial', title: 'Balance de comprobación', subtitle: 'Débitos y créditos por cuenta' },
  { key: 'ledger', title: 'Libro mayor', subtitle: 'Movimientos detallados por cuenta' },
  { key: 'cash', title: 'Flujo de efectivo', subtitle: 'Entradas y salidas de caja y banco' },
  { key: 'journal', title: 'Libro diario', subtitle: 'Asientos contabilizados por fecha' },
  { key: 'checks', title: 'Reporte de cheques', subtitle: 'Cheques emitidos, facturas y anulaciones' }
];

const reportYears = (() => {
  const current = new Date().getFullYear();
  return [current - 1, current, current + 1];
})();

const from = ref(`${new Date().getFullYear()}-01-01`);
const to = ref(`${new Date().getFullYear()}-12-31`);
const loading = ref(false);
const activeReport = ref<ReportKey>('results');
const data = ref<Record<DataKey, any[]>>({
  results: [],
  resultsCumulative: [],
  balance: [],
  trial: [],
  ledger: [],
  cash: [],
  journal: [],
  checks: []
});
const errors = ref<Record<DataKey, string>>({
  results: '',
  resultsCumulative: '',
  balance: '',
  trial: '',
  ledger: '',
  cash: '',
  journal: '',
  checks: ''
});

const periodLabel = computed(() => {
  if (from.value && to.value) return `${from.value} al ${to.value}`;
  if (from.value) return `Desde ${from.value}`;
  if (to.value) return `Hasta ${to.value}`;
  return 'Todos los períodos';
});

const queryStrings = computed(() => {
  const range = new URLSearchParams();
  if (from.value) range.set('from', from.value);
  if (to.value) range.set('to', to.value);
  const asOf = new URLSearchParams();
  if (to.value) asOf.set('to', to.value);
  return { range: range.toString(), asOf: asOf.toString() };
});

const paths = computed<Record<DataKey, string>>(() => ({
  results: `/accounting/reports/statement?statement=results&${queryStrings.value.range}`,
  resultsCumulative: `/accounting/reports/statement?statement=results&${queryStrings.value.asOf}`,
  balance: `/accounting/reports/statement?statement=balance&${queryStrings.value.asOf}`,
  trial: `/accounting/reports/trial-balance?${queryStrings.value.range}`,
  ledger: `/accounting/reports/ledger?${queryStrings.value.range}`,
  cash: `/accounting/reports/cash-flow?${queryStrings.value.range}`,
  journal: `/accounting/reports/journal?${queryStrings.value.range}`,
  checks: `/accounting/reports/checks?${queryStrings.value.range}`
}));

const activeMeta = computed(() => reportCards.find((card) => card.key === activeReport.value) || reportCards[0]);
const activeRows = computed(() => data.value[activeReport.value] || []);

const columns = computed<Column[]>(() => {
  if (activeReport.value === 'trial') {
    return [
      { key: 'code', label: 'Código' },
      { key: 'name', label: 'Cuenta' },
      { key: 'debit', label: 'Débito', numeric: true },
      { key: 'credit', label: 'Crédito', numeric: true },
      { key: 'balance', label: 'Saldo', numeric: true }
    ];
  }
  if (activeReport.value === 'cash') {
    return [
      { key: 'date', label: 'Fecha' },
      { key: 'entry_number', label: 'Asiento' },
      { key: 'description', label: 'Descripción' },
      { key: 'amount', label: 'Importe', numeric: true }
    ];
  }
  if (activeReport.value === 'checks') {
    return [
      { key: 'date', label: 'Fecha' },
      { key: 'check_number', label: 'N.º cheque' },
      { key: 'provider_name', label: 'Proveedor' },
      { key: 'invoice_number', label: 'Factura' },
      { key: 'amount', label: 'Monto', numeric: true },
      { key: 'status', label: 'Estado' },
      { key: 'entry_number', label: 'Asiento' },
      { key: 'void_reason', label: 'Motivo de anulación' }
    ];
  }
  return [
    { key: 'date', label: 'Fecha' },
    { key: 'entry_number', label: 'Asiento' },
    { key: 'account_code', label: 'Cuenta' },
    { key: 'account_name', label: 'Nombre' },
    { key: 'line_description', label: 'Descripción' },
    { key: 'debit', label: 'Débito', numeric: true },
    { key: 'credit', label: 'Crédito', numeric: true }
  ];
});

function round(value: any) {
  return Math.round(Number(value || 0) * 100) / 100;
}

function sumField(rows: any[], field: string) {
  return round(rows.reduce((total, row) => total + Number(row?.[field] || 0), 0));
}

function sumType(rows: any[], type: string) {
  return sumField(rows.filter((row) => String(row.account_type) === type), 'balance');
}

function computeResults(rows: any[]) {
  const income = sumType(rows, 'income');
  const cost = sumType(rows, 'cost');
  const expense = sumType(rows, 'expense');
  const gross = round(income - cost);
  return { income, cost, expense, gross, net: round(gross - expense) };
}

const resultStats = computed(() => computeResults(data.value.results || []));
const cumulativeNet = computed(() => computeResults(data.value.resultsCumulative || []).net);
const balanceStats = computed(() => {
  const rows = data.value.balance || [];
  const assets = sumType(rows, 'asset');
  const liabilities = sumType(rows, 'liability');
  const equity = round(sumType(rows, 'equity') + cumulativeNet.value);
  return { assets, liabilities, equity, difference: round(assets - liabilities - equity) };
});

const resultGroups = computed(() => [
  { type: 'income', title: 'Ingresos', total: resultStats.value.income },
  { type: 'cost', title: 'Costo de ventas', total: resultStats.value.cost },
  { type: 'expense', title: 'Gastos operativos', total: resultStats.value.expense }
]);

const balanceGroups = computed(() => [
  { type: 'asset', title: 'Activos', total: balanceStats.value.assets },
  { type: 'liability', title: 'Pasivos', total: balanceStats.value.liabilities },
  { type: 'equity', title: 'Patrimonio + resultado', total: balanceStats.value.equity }
]);

const activeSummary = computed<SummaryCard[]>(() => {
  if (activeReport.value === 'checks') {
    const active = activeRows.value.filter((row) => row.status === 'Aplicado');
    const voided = activeRows.value.filter((row) => row.status === 'Anulado');
    return [
      { label: 'Cheques aplicados', value: String(active.length) },
      { label: 'Cheques anulados', value: String(voided.length), alert: voided.length > 0 },
      { label: 'Total aplicado', value: money(sumField(active, 'amount')) }
    ];
  }
  if (activeReport.value === 'trial') {
    const debit = sumField(activeRows.value, 'debit');
    const credit = sumField(activeRows.value, 'credit');
    return [
      { label: 'Total débito', value: money(debit) },
      { label: 'Total crédito', value: money(credit) },
      { label: 'Diferencia', value: money(debit - credit), alert: debit - credit !== 0 }
    ];
  }
  if (activeReport.value === 'ledger' || activeReport.value === 'journal') {
    const debit = sumField(activeRows.value, 'debit');
    const credit = sumField(activeRows.value, 'credit');
    const entries = new Set(activeRows.value.map((row) => row.entry_number).filter(Boolean)).size;
    return [
      { label: 'Asientos / movimientos', value: String(activeReport.value === 'journal' ? entries : activeRows.value.length) },
      { label: 'Total débito', value: money(debit) },
      { label: 'Total crédito', value: money(credit) }
    ];
  }
  const positive = sumField(activeRows.value.filter((row) => Number(row.amount) > 0), 'amount');
  const negative = Math.abs(sumField(activeRows.value.filter((row) => Number(row.amount) < 0), 'amount'));
  return [
    { label: 'Entradas', value: money(positive) },
    { label: 'Salidas', value: money(negative) },
    { label: 'Flujo neto', value: money(positive - negative), alert: positive - negative < 0 }
  ];
});

const cardValue = (key: ReportKey) => {
  if (key === 'results') return `${resultStats.value.net > 0 ? '+' : ''}${money(resultStats.value.net)}`;
  if (key === 'balance') return money(balanceStats.value.assets);
  if (key === 'trial') return money(sumField(data.value.trial || [], 'debit'));
  if (key === 'ledger') return String(data.value.ledger?.length || 0);
  if (key === 'cash') return money(sumField(data.value.cash || [], 'amount'));
  if (key === 'checks') {
    return String((data.value.checks || []).filter((row) => row.status === 'Anulado').length);
  }
  return String(new Set((data.value.journal || []).map((row) => row.entry_number).filter(Boolean)).size);
};

onMounted(loadAll);

function money(value: any) {
  const amount = Number(value || 0);
  return amount.toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function typeLabel(type: any) {
  const labels: Record<string, string> = {
    asset: 'Activo',
    liability: 'Pasivo',
    equity: 'Patrimonio',
    income: 'Ingreso',
    cost: 'Costo',
    expense: 'Gasto'
  };
  return labels[String(type)] || String(type || '—');
}

function rowsByType(type: string) {
  return (data.value[activeReport.value] || []).filter((row) => String(row.account_type) === type);
}

function display(row: Record<string, any>, column: Column) {
  if (column.key === 'account_type') return typeLabel(row.account_type);
  if (column.numeric) return money(row[column.key]);
  return row[column.key] ?? '—';
}

function setPeriod(start: string, end: string) {
  from.value = start;
  to.value = end;
  loadAll();
}

async function loadAll() {
  loading.value = true;
  try {
    const keys = Object.keys(paths.value) as DataKey[];
    const settled = await Promise.all(keys.map(async (key) => {
      try {
        const response: any = await api.get(paths.value[key]);
        return { key, rows: Array.isArray(response) ? response : (response?.rows || []), error: '' };
      } catch (error: any) {
        return { key, rows: [], error: error.message || 'No se pudo generar el reporte' };
      }
    }));
    for (const item of settled) {
      data.value[item.key] = item.rows;
      errors.value[item.key] = item.error;
    }
    const failed = settled.filter((item) => item.error);
    if (failed.length) notify(`Fallaron ${failed.length} reporte(s). Revisa las tarjetas marcadas en rojo.`, 'warning');
  } finally {
    loading.value = false;
  }
}
</script>
