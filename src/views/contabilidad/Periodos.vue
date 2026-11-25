<template>
  <PageHeader
    eyebrow="Contabilidad · Control de ejercicio"
    title="Períodos contables"
    subtitle="Revisa el estado de cada mes y bloquea la creación o edición de documentos y asientos en períodos cerrados."
  >
    <template #actions>
      <select v-model.number="selectedYear" class="select w-40" @change="loadStats">
        <option v-for="year in availableYears" :key="year" :value="year">{{ year }}</option>
      </select>
      <button type="button" class="btn btn-secondary" :disabled="loading" @click="loadAll">Actualizar</button>
    </template>
  </PageHeader>

  <section class="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-4">
    <div class="stat-card">
      <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Períodos del año</p>
      <p class="mt-1 text-2xl font-bold text-[#273e50]">{{ periods.length }}</p>
    </div>
    <div class="stat-card">
      <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Abiertos</p>
      <p class="mt-1 text-2xl font-bold text-emerald-600">{{ openCount }}</p>
    </div>
    <div class="stat-card">
      <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Cerrados</p>
      <p class="mt-1 text-2xl font-bold text-red-600">{{ closedCount }}</p>
    </div>
    <div class="stat-card">
      <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Asientos del año</p>
      <p class="mt-1 text-2xl font-bold text-[#273e50]">{{ totalEntries }}</p>
    </div>
  </section>

  <section class="card overflow-hidden">
    <div class="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 class="section-title">Ejercicio {{ selectedYear }}</h2>
        <p class="mt-1 text-xs text-slate-500">
          Un período cerrado impide crear, editar, anular o contabilizar documentos con fecha de ese mes.
        </p>
      </div>
      <p class="text-xs font-medium text-slate-400">{{ periods.length }} período(s)</p>
    </div>

    <div class="overflow-x-auto">
      <table class="table-base min-w-[1100px]">
        <thead>
          <tr>
            <th>Código</th>
            <th>Período</th>
            <th>Rango</th>
            <th>Estado</th>
            <th class="text-right">Asientos</th>
            <th class="text-right">Ventas</th>
            <th class="text-right">Compras</th>
            <th class="text-right">Cobros</th>
            <th class="text-right">Pagos</th>
            <th>Cerrado</th>
            <th class="text-right">Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="loading">
            <td colspan="11" class="empty-row">Cargando períodos contables…</td>
          </tr>
          <tr v-else-if="!periods.length">
            <td colspan="11" class="p-0">
              <EmptyState
                title="No hay períodos para este año"
                description="Ejecuta la migración contable para generar los doce meses del ejercicio."
              />
            </td>
          </tr>
          <tr v-for="period in periods" v-else :key="period.id">
            <td class="font-semibold text-[#273e50]">{{ period.code }}</td>
            <td>{{ period.name }}</td>
            <td class="whitespace-nowrap text-slate-500">{{ formatDate(period.start_date) }} — {{ formatDate(period.end_date) }}</td>
            <td><StatusBadge :status="period.status" /></td>
            <td class="text-right font-medium">{{ number(period.journal_entries) }}</td>
            <td class="text-right">{{ number(period.sales_invoices) }}</td>
            <td class="text-right">{{ number(period.purchase_invoices) }}</td>
            <td class="text-right">{{ number(period.customer_payments) }}</td>
            <td class="text-right">{{ number(period.supplier_payments) }}</td>
            <td class="whitespace-nowrap text-slate-500">{{ formatDateTime(period.closed_at) }}</td>
            <td class="text-right">
              <button
                v-if="period.status === 'Abierto'"
                type="button"
                class="btn btn-ghost btn-sm !text-red-500 hover:!bg-red-50"
                :disabled="busyId === period.id"
                @click="changeStatus(period, 'close')"
              >
                Cerrar
              </button>
              <button
                v-else
                type="button"
                class="btn btn-ghost btn-sm"
                :disabled="busyId === period.id"
                @click="changeStatus(period, 'reopen')"
              >
                Reabrir
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { api } from '../../services/api';
import { notify } from '../../composables/useToast';
import type { AccountingPeriod, AccountingPeriodStats } from '../../types';
import PageHeader from '../../components/PageHeader.vue';
import EmptyState from '../../components/EmptyState.vue';
import StatusBadge from '../../components/StatusBadge.vue';

const periods = ref<AccountingPeriodStats[]>([]);
const allPeriods = ref<AccountingPeriod[]>([]);
const selectedYear = ref(new Date().getFullYear());
const loading = ref(false);
const busyId = ref<number | null>(null);

const availableYears = computed(() => {
  const years = [...new Set(allPeriods.value.map((period) => Number(period.code.slice(0, 4))))]
    .filter((year) => Number.isFinite(year))
    .sort((a, b) => a - b);
  return years.length ? years : [selectedYear.value];
});

const openCount = computed(() => periods.value.filter((period) => period.status === 'Abierto').length);
const closedCount = computed(() => periods.value.filter((period) => period.status === 'Cerrado').length);
const totalEntries = computed(() => periods.value.reduce((sum, period) => sum + Number(period.journal_entries || 0), 0));

function number(value: unknown): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatDate(value: string): string {
  if (!value) return '—';
  const [year, month, day] = value.slice(0, 10).split('-');
  return `${day}/${month}/${year}`;
}

function formatDateTime(value?: string | null): string {
  if (!value) return '—';
  return new Intl.DateTimeFormat('es-DO', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(value));
}

async function loadYears() {
  try {
    const rows = await api.get<AccountingPeriod[]>('/accounting/periods');
    allPeriods.value = Array.isArray(rows) ? rows : [];
    const years = availableYears.value;
    if (!years.includes(selectedYear.value)) selectedYear.value = years[years.length - 1];
  } catch (error: any) {
    notify(error.message || 'No se pudieron cargar los períodos', 'error');
  }
}

async function loadStats() {
  loading.value = true;
  try {
    const rows = await api.get<AccountingPeriodStats[]>(`/accounting/period-stats?year=${selectedYear.value}`);
    periods.value = Array.isArray(rows) ? rows : [];
  } catch (error: any) {
    notify(error.message || 'No se pudo cargar el ejercicio', 'error');
  } finally {
    loading.value = false;
  }
}

async function loadAll() {
  await loadYears();
  await loadStats();
}

async function changeStatus(period: AccountingPeriodStats, action: 'close' | 'reopen') {
  const closing = action === 'close';
  const message = closing
    ? `¿Cerrar ${period.code}? Se bloquearán documentos y asientos con fecha de ese mes.`
    : `¿Reabrir ${period.code}? Se permitirán nuevos movimientos en ese mes.`;
  if (!window.confirm(message)) return;

  busyId.value = period.id;
  try {
    await api.post(`/accounting/periods/${period.id}/${action}`, {});
    notify(closing ? `Período ${period.code} cerrado` : `Período ${period.code} reabierto`, 'success');
    await loadAll();
  } catch (error: any) {
    notify(error.message || 'No se pudo cambiar el estado del período', 'error');
  } finally {
    busyId.value = null;
  }
}

onMounted(loadAll);
</script>
