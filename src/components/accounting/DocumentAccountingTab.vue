<template>
  <div class="pt-4">
    <div v-if="loading" class="rounded-lg border border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
      Cargando asiento contable…
    </div>

    <div v-else-if="!hasSource" class="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center">
      <svg xmlns="http://www.w3.org/2000/svg" class="mx-auto h-8 w-8 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9 14l6-6m-5.5.5h.01M15 10.5h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
      <p class="mt-2 text-sm font-semibold text-slate-600">Este documento no genera asiento contable</p>
      <p class="mt-1 text-xs text-slate-400">Solo los documentos de venta, compra, inventario y tesorería contabilizan automáticamente.</p>
    </div>

    <div v-else-if="!lines.length" class="rounded-lg border border-dashed border-amber-300 bg-amber-50 px-4 py-8 text-center">
      <p class="text-sm font-semibold text-amber-800">Sin asiento contable generado</p>
      <p class="mt-1 text-xs text-amber-700">No se encontraron movimientos para {{ sourceNumber || `este documento #${sourceId}` }}.</p>
      <button type="button" class="btn btn-secondary btn-sm mt-3" @click="load">Reintentar</button>
    </div>

    <template v-else>
      <div class="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-4">
        <div>
          <div class="flex flex-wrap items-center gap-2">
            <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Asiento contable</p>
            <span
              class="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
              :class="balanced ? 'bg-teal-50 text-teal-700' : 'bg-amber-50 text-amber-700'"
            >
              {{ balanced ? 'Cuadrado' : 'Descuadrado' }}
            </span>
          </div>
          <p class="mt-1 text-lg font-bold text-[#273e50]">{{ entryNumber }}</p>
          <p class="mt-1 text-xs text-slate-500">
            {{ formatDate(entryDate) }}
            <span v-if="periodCode">· Período {{ periodCode }}</span>
            <span v-if="status">· {{ status }}</span>
          </p>
          <p v-if="sourceNumber" class="mt-0.5 text-xs text-slate-400">Documento origen: {{ sourceNumber }}</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button v-if="entryId" type="button" class="btn btn-secondary btn-sm" @click="openEntry">Ver asiento completo</button>
          <button type="button" class="btn btn-ghost btn-sm !text-[#00b3a0]" @click="openMovements">Ver en movimientos</button>
        </div>
      </div>

      <div class="mt-4 overflow-x-auto">
        <table class="w-full min-w-[760px] text-left">
          <thead class="bg-slate-100">
            <tr class="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <th class="w-10 px-3 py-2.5 text-center">#</th>
              <th class="px-3 py-2.5">Cuenta</th>
              <th class="px-3 py-2.5">Relación</th>
              <th class="px-3 py-2.5">Descripción</th>
              <th class="px-3 py-2.5 text-right">Debe</th>
              <th class="px-3 py-2.5 text-right">Haber</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(line, index) in lines" :key="line.line_id ?? index" class="border-t border-slate-100">
              <td class="px-3 py-2.5 text-center text-xs text-slate-400">{{ line.line_no ?? index + 1 }}</td>
              <td class="px-3 py-2.5">
                <p class="font-mono text-xs font-semibold text-slate-700">{{ line.account_code }}</p>
                <p class="text-xs text-slate-500">{{ line.account_name }}</p>
              </td>
              <td class="px-3 py-2.5 text-xs text-slate-500">{{ relatedAccounts(line) }}</td>
              <td class="px-3 py-2.5 text-xs text-slate-600">{{ line.line_description || line.description || '—' }}</td>
              <td class="px-3 py-2.5 text-right text-xs font-medium">{{ Number(line.debit) ? money(line.debit) : '—' }}</td>
              <td class="px-3 py-2.5 text-right text-xs font-medium">{{ Number(line.credit) ? money(line.credit) : '—' }}</td>
            </tr>
          </tbody>
          <tfoot>
            <tr class="border-t-2 border-slate-300 bg-slate-50 font-bold text-slate-800">
              <td colspan="4" class="px-3 py-2.5 text-right text-xs uppercase tracking-wider">Totales</td>
              <td class="px-3 py-2.5 text-right text-xs">{{ money(totalDebit) }}</td>
              <td class="px-3 py-2.5 text-right text-xs">{{ money(totalCredit) }}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      <p class="mt-3 text-xs text-slate-400">
        Asiento generado automáticamente desde este documento. Los importes son el reflejo contable de la operación.
      </p>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { api } from '../../services/api';

const props = withDefaults(defineProps<{
  sourceType?: string | null;
  sourceId?: number | string | null;
  sourceNumber?: string | null;
}>(), {
  sourceType: '',
  sourceId: null,
  sourceNumber: ''
});

const router = useRouter();
const loading = ref(false);
const lines = ref<any[]>([]);
const entry = ref<any>(null);

const hasSource = computed(() => Boolean(props.sourceType && props.sourceId));
const entryId = computed(() => entry.value?.id || lines.value[0]?.entry_id || null);
const entryNumber = computed(() => entry.value?.entry_number || lines.value[0]?.entry_number || '—');
const entryDate = computed(() => entry.value?.date || lines.value[0]?.date || null);
const status = computed(() => entry.value?.status || lines.value[0]?.status || '');
const periodCode = computed(() => entry.value?.period_code || lines.value[0]?.period_code || '');
const totalDebit = computed(() => round2(lines.value.reduce((sum, line) => sum + num(line.debit), 0)));
const totalCredit = computed(() => round2(lines.value.reduce((sum, line) => sum + num(line.credit), 0)));
const balanced = computed(() => totalDebit.value === totalCredit.value);

onMounted(load);

watch(() => [props.sourceType, props.sourceId], () => {
  lines.value = [];
  entry.value = null;
  load();
});

async function load() {
  if (!hasSource.value) {
    lines.value = [];
    entry.value = null;
    return;
  }
  loading.value = true;
  try {
    const all = await api.get(`/accounting/movements?source_type=${encodeURIComponent(String(props.sourceType))}`) as any[];
    const matched = (all || []).filter((line) =>
      String(line.source_id) === String(props.sourceId) && line.status === 'Contabilizado'
    );
    lines.value = matched;
    if (matched.length) {
      try {
        entry.value = await api.get(`/accounting/journal-entries/${matched[0].entry_id}`) as any;
      } catch {
        entry.value = null;
      }
    } else {
      entry.value = null;
    }
  } finally {
    loading.value = false;
  }
}

function openEntry() {
  if (entryId.value) router.push({ path: '/contabilidad/asientos', query: { entry: String(entryId.value) } });
}

function openMovements() {
  router.push({
    path: '/contabilidad/movimientos',
    query: {
      source_type: String(props.sourceType),
      q: String(props.sourceNumber || '')
    }
  });
}

function relatedAccounts(line: any) {
  const source = (entry.value?.lines || []).find((candidate: any) =>
    String(candidate.line_no) === String(line.line_no) && String(candidate.account_id) === String(line.account_id)
  );
  return source?.related_accounts || '—';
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

function formatDate(value: any) {
  if (!value) return '—';
  const raw = String(value);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? new Date(`${raw}T00:00:00`) : new Date(raw);
  if (Number.isNaN(date.getTime())) return raw;
  return new Intl.DateTimeFormat('es-DO', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(date);
}
</script>
