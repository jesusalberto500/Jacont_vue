<template>
  <Teleport to="body">
    <div v-if="open && data" class="op-print-root fixed inset-0 z-[100] overflow-y-auto bg-slate-900/60 backdrop-blur-sm">
      <div class="op-print-toolbar sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
        <div class="flex min-w-0 items-center gap-3">
          <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#273e50] text-sm font-bold text-white">J</div>
          <div class="min-w-0">
            <p class="truncate text-sm font-semibold text-slate-800">Vista previa · Orden {{ data.order_number }}</p>
            <p class="text-xs text-slate-500">Formato A4 · Orden de producción · Lista para imprimir o guardar como PDF</p>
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

      <div class="op-print-sheet mx-auto my-6 w-full max-w-[210mm] bg-white px-6 py-8 text-slate-800 shadow-2xl sm:px-10 sm:py-10">
        <header class="flex flex-wrap items-start justify-between gap-6 border-b border-slate-200 pb-6">
          <div class="flex items-center gap-3">
            <div class="flex h-12 w-12 items-center justify-center rounded-xl bg-[#273e50] text-xl font-bold text-white">J</div>
            <div>
              <p class="text-lg font-bold tracking-tight text-[#273e50]">JACONT</p>
              <p class="text-xs text-slate-500">Sistema de Gestión Empresarial</p>
            </div>
          </div>
          <div class="text-left sm:text-right">
            <p class="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#00b3a0]">Documento de producción</p>
            <h1 class="text-2xl font-bold tracking-tight text-[#273e50]">Orden de producción</h1>
            <p class="mt-1 text-sm font-semibold text-slate-600">{{ data.order_number }}</p>
            <span class="mt-2 inline-flex items-center rounded-full border border-slate-300 bg-slate-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-600">
              {{ data.status || 'Borrador' }}
            </span>
            <p v-if="isVoid" class="mt-2 text-sm font-black tracking-[0.2em] text-rose-600">ANULADA</p>
          </div>
        </header>

        <section class="mt-6 grid gap-5 sm:grid-cols-2">
          <div class="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
            <p class="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">Producto terminado</p>
            <p class="mt-1.5 text-sm font-bold text-[#273e50]">{{ data.article_name || 'Producto no especificado' }}</p>
            <dl class="mt-3 space-y-1 text-[11px] leading-relaxed text-slate-600">
              <div class="flex gap-2">
                <dt class="w-20 shrink-0 text-slate-400">Código</dt>
                <dd>{{ data.article_code || '—' }}</dd>
              </div>
              <div class="flex gap-2">
                <dt class="w-20 shrink-0 text-slate-400">Cantidad</dt>
                <dd class="font-semibold text-slate-700">{{ formatQty(data.qty) }} {{ data.article_uom || 'UN' }}</dd>
              </div>
            </dl>
          </div>

          <div class="rounded-lg border border-slate-200 p-4">
            <p class="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">Detalle de la orden</p>
            <dl class="mt-3 space-y-2 text-[11px]">
              <div class="flex items-center justify-between gap-4">
                <dt class="text-slate-500">Fecha</dt>
                <dd class="font-semibold text-slate-700">{{ formatDate(data.date) }}</dd>
              </div>
              <div class="flex items-center justify-between gap-4">
                <dt class="text-slate-500">Almacén</dt>
                <dd class="font-semibold text-slate-700">{{ warehouseLabel }}</dd>
              </div>
              <div class="flex items-center justify-between gap-4">
                <dt class="text-slate-500">Confirmada</dt>
                <dd class="font-semibold text-slate-700">{{ formatDateTime(data.confirmed_at) }}</dd>
              </div>
              <div class="flex items-center justify-between gap-4">
                <dt class="text-slate-500">Finalizada</dt>
                <dd class="font-semibold text-slate-700">{{ formatDateTime(data.finished_at) }}</dd>
              </div>
            </dl>
          </div>
        </section>

        <section class="op-print-section mt-8">
          <div class="flex items-end justify-between gap-4">
            <h2 class="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">Materiales consumidos</h2>
            <span class="text-[10px] text-slate-400">{{ materials.length }} línea(s)</span>
          </div>
          <div class="mt-3 overflow-x-auto">
            <table class="w-full border-collapse text-left text-[10px]">
              <thead>
                <tr class="bg-[#273e50] text-white">
                  <th class="w-7 px-1.5 py-2 text-center font-semibold">#</th>
                  <th class="px-2 py-2 font-semibold">Código</th>
                  <th class="px-2 py-2 font-semibold">Artículo</th>
                  <th class="px-2 py-2 text-center font-semibold">U/M</th>
                  <th class="px-2 py-2 text-right font-semibold">Cant. base</th>
                  <th class="px-2 py-2 text-right font-semibold">Costo unit.</th>
                  <th class="px-2 py-2 text-right font-semibold">Costo total</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-200">
                <tr v-for="(material, index) in materials" :key="material.id ?? index" class="align-top">
                  <td class="px-1.5 py-2.5 text-center text-slate-400">{{ index + 1 }}</td>
                  <td class="px-2 py-2.5 font-medium text-slate-700">{{ material.article_code || '—' }}</td>
                  <td class="px-2 py-2.5 font-medium text-slate-800">{{ material.article_name || 'Sin descripción' }}</td>
                  <td class="px-2 py-2.5 text-center text-slate-600">{{ material.uom || material.base_uom || 'UN' }}</td>
                  <td class="px-2 py-2.5 text-right text-slate-600">{{ formatQty(material.base_qty) }}</td>
                  <td class="px-2 py-2.5 text-right text-slate-600">{{ money(material.unit_cost, 4) }}</td>
                  <td class="px-2 py-2.5 text-right font-semibold text-slate-800">{{ money(material.total_cost) }}</td>
                </tr>
                <tr v-if="!materials.length">
                  <td colspan="7" class="px-3 py-8 text-center text-slate-400">Esta orden no tiene materiales registrados.</td>
                </tr>
              </tbody>
              <tfoot>
                <tr class="border-t-2 border-slate-300 bg-slate-50 font-bold text-slate-800">
                  <td colspan="6" class="px-2 py-2 text-right">Total materiales</td>
                  <td class="px-2 py-2 text-right">{{ money(data.total_materials) }}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>

        <section class="op-print-section mt-8">
          <div class="flex items-end justify-between gap-4">
            <h2 class="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">Mano de obra y CIF</h2>
            <span class="text-[10px] text-slate-400">{{ costs.length }} línea(s)</span>
          </div>
          <div class="mt-3 overflow-x-auto">
            <table class="w-full border-collapse text-left text-[10px]">
              <thead>
                <tr class="bg-[#273e50] text-white">
                  <th class="w-7 px-1.5 py-2 text-center font-semibold">#</th>
                  <th class="px-2 py-2 font-semibold">Tipo</th>
                  <th class="px-2 py-2 font-semibold">Descripción</th>
                  <th class="px-2 py-2 text-right font-semibold">Monto</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-200">
                <tr v-for="(cost, index) in costs" :key="cost.id ?? index">
                  <td class="px-1.5 py-2.5 text-center text-slate-400">{{ index + 1 }}</td>
                  <td class="px-2 py-2.5 text-slate-600">{{ cost.kind === 'overhead' ? 'CIF' : 'Mano de obra' }}</td>
                  <td class="px-2 py-2.5 text-slate-800">{{ cost.description || '—' }}</td>
                  <td class="px-2 py-2.5 text-right font-semibold text-slate-800">{{ money(cost.amount) }}</td>
                </tr>
                <tr v-if="!costs.length">
                  <td colspan="4" class="px-3 py-6 text-center text-slate-400">No se agregaron costos de conversión.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section class="op-print-section mt-7 grid gap-5 sm:grid-cols-2">
          <div>
            <p class="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">Comentario</p>
            <p class="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-600">
              {{ data.notes || 'Sin comentarios registrados.' }}
            </p>
            <p v-if="isVoid" class="mt-3 rounded-lg border border-rose-200 bg-rose-50 p-3 text-[11px] leading-relaxed text-rose-700">
              Anulada: {{ data.void_reason || 'Sin motivo registrado' }}
            </p>
          </div>
          <div class="rounded-lg border border-slate-200 p-4">
            <p class="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">Resumen de costo</p>
            <dl class="mt-2 space-y-1.5 text-[11px]">
              <div class="flex justify-between"><dt class="text-slate-500">Materiales</dt><dd class="font-semibold text-slate-700">{{ money(data.total_materials) }}</dd></div>
              <div class="flex justify-between"><dt class="text-slate-500">Mano de obra</dt><dd class="font-semibold text-slate-700">{{ money(data.total_labor) }}</dd></div>
              <div class="flex justify-between"><dt class="text-slate-500">CIF</dt><dd class="font-semibold text-slate-700">{{ money(data.total_overhead) }}</dd></div>
              <div class="flex justify-between border-t border-slate-200 pt-1.5 text-[12px]"><dt class="font-bold text-[#273e50]">Costo total</dt><dd class="font-bold text-[#273e50]">{{ money(data.total_cost) }}</dd></div>
              <div class="flex justify-between"><dt class="text-slate-500">Costo unitario</dt><dd class="font-semibold text-slate-700">{{ money(data.unit_cost, 4) }}</dd></div>
            </dl>
          </div>
        </section>

        <section class="op-print-section mt-8">
          <p class="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">Firmas</p>
          <div class="mt-8 grid grid-cols-3 gap-6">
            <div class="text-center">
              <div class="border-t border-slate-300 pt-1 text-[10px] text-slate-500">Producido por</div>
            </div>
            <div class="text-center">
              <div class="border-t border-slate-300 pt-1 text-[10px] text-slate-500">Revisado por</div>
            </div>
            <div class="text-center">
              <div class="border-t border-slate-300 pt-1 text-[10px] text-slate-500">Autorizado por</div>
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

const materials = computed(() => (Array.isArray(props.data?.materials) ? props.data.materials : []));
const costs = computed(() => (Array.isArray(props.data?.costs) ? props.data.costs : []));
const isVoid = computed(() => String(props.data?.status || '') === 'Anulada');
const warehouseLabel = computed(() => {
  const name = props.data?.warehouse_name || '';
  const code = props.data?.warehouse_code || '';
  if (name && code) return `${name} (${code})`;
  return name || code || '—';
});
const generatedLabel = computed(() => {
  const value = props.data?.generatedAt;
  if (!value) return 'Generado electrónicamente';
  const date = value instanceof Date ? value : new Date(String(value));
  if (Number.isNaN(date.getTime())) return 'Generado electrónicamente';
  return `Impreso el ${formatDate(date)} ${date.toLocaleTimeString('es-DO', { hour: '2-digit', minute: '2-digit' })}`;
});

function num(value: any) {
  const amount = Number(value || 0);
  return Number.isFinite(amount) ? amount : 0;
}

function formatQty(value: any) {
  return Number(num(value).toFixed(4)).toLocaleString('es-DO');
}

function money(value: any, digits = 2) {
  return `$${num(value).toLocaleString('es-DO', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
}

function formatDate(value: any) {
  if (!value) return '—';
  const raw = value instanceof Date ? value.toISOString().slice(0, 10) : String(value);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? new Date(`${raw}T00:00:00`) : new Date(raw);
  if (Number.isNaN(date.getTime())) return raw;
  return new Intl.DateTimeFormat('es-DO', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(date);
}

function formatDateTime(value: any) {
  if (!value) return 'Pendiente';
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) return String(value).slice(0, 10);
  return `${formatDate(date)} ${date.toLocaleTimeString('es-DO', { hour: '2-digit', minute: '2-digit' })}`;
}

function printNow() {
  window.print();
}
</script>

<style>
.op-print-sheet {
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

  .op-print-root,
  .op-print-root * {
    visibility: visible !important;
  }

  .op-print-root {
    position: absolute !important;
    inset: 0 auto auto 0 !important;
    width: 100% !important;
    overflow: visible !important;
    background: #ffffff !important;
    backdrop-filter: none !important;
  }

  .op-print-toolbar {
    display: none !important;
  }

  .op-print-sheet {
    width: 100% !important;
    max-width: none !important;
    margin: 0 !important;
    padding: 0 !important;
    box-shadow: none !important;
  }

  .op-print-section {
    break-inside: avoid;
    page-break-inside: avoid;
  }
}
</style>
