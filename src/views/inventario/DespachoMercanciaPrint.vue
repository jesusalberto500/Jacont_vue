<template>
  <Teleport to="body">
    <div v-if="open && data" class="dm-print-root fixed inset-0 z-[100] overflow-y-auto bg-slate-900/60 backdrop-blur-sm">
      <div class="dm-print-toolbar sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
        <div class="flex min-w-0 items-center gap-3">
          <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#273e50] text-sm font-bold text-white">J</div>
          <div class="min-w-0">
            <p class="truncate text-sm font-semibold text-slate-800">Vista previa · Despacho {{ data.delivery_number }}</p>
            <p class="text-xs text-slate-500">Formato A4 · Salida de inventario · Lista para imprimir o guardar como PDF</p>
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

      <div class="dm-print-sheet mx-auto my-6 w-full max-w-[210mm] bg-white px-6 py-8 text-slate-800 shadow-2xl sm:px-10 sm:py-10">
        <header class="flex flex-wrap items-start justify-between gap-6 border-b border-slate-200 pb-6">
          <div class="flex items-center gap-3">
            <div class="flex h-12 w-12 items-center justify-center rounded-xl bg-[#273e50] text-xl font-bold text-white">J</div>
            <div>
              <p class="text-lg font-bold tracking-tight text-[#273e50]">JACONT</p>
              <p class="text-xs text-slate-500">Sistema de Gestión Empresarial</p>
            </div>
          </div>
          <div class="text-left sm:text-right">
            <p class="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#00b3a0]">Documento de salida</p>
            <h1 class="text-2xl font-bold tracking-tight text-[#273e50]">Despacho de mercancía</h1>
            <p class="mt-1 text-sm font-semibold text-slate-600">{{ data.delivery_number }}</p>
            <span class="mt-2 inline-flex items-center rounded-full border border-slate-300 bg-slate-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-600">
              {{ data.status || 'Borrador' }}
            </span>
            <p v-if="isVoid" class="mt-2 text-sm font-black tracking-[0.2em] text-rose-600">ANULADA</p>
          </div>
        </header>

        <section class="mt-6 grid gap-5 sm:grid-cols-2">
          <div class="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
            <p class="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">Cliente</p>
            <p class="mt-1.5 text-sm font-bold text-[#273e50]">{{ customerName }}</p>
            <dl class="mt-3 space-y-1 text-[11px] leading-relaxed text-slate-600">
              <div v-if="customerRnc" class="flex gap-2">
                <dt class="w-20 shrink-0 text-slate-400">RNC/Cédula</dt>
                <dd>{{ customerRnc }}</dd>
              </div>
              <div v-if="customerContact" class="flex gap-2">
                <dt class="w-20 shrink-0 text-slate-400">Contacto</dt>
                <dd>{{ customerContact }}</dd>
              </div>
              <div v-if="customerPhone" class="flex gap-2">
                <dt class="w-20 shrink-0 text-slate-400">Teléfono</dt>
                <dd>{{ customerPhone }}</dd>
              </div>
            </dl>
          </div>

          <div class="rounded-lg border border-slate-200 p-4">
            <p class="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">Detalle del despacho</p>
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
                <dt class="text-slate-500">Pedido</dt>
                <dd class="font-semibold text-slate-700">{{ data.order_number || '—' }}</dd>
              </div>
              <div class="flex items-center justify-between gap-4">
                <dt class="text-slate-500">Factura</dt>
                <dd class="font-semibold text-slate-700">{{ data.invoice_number || '—' }}</dd>
              </div>
              <div class="flex items-center justify-between gap-4">
                <dt class="text-slate-500">Movimiento</dt>
                <dd class="font-semibold text-slate-700">{{ data.movement_number || 'Pendiente' }}</dd>
              </div>
              <div class="flex items-center justify-between gap-4">
                <dt class="text-slate-500">Confirmado</dt>
                <dd class="font-semibold text-slate-700">{{ formatDateTime(data.confirmed_at) }}</dd>
              </div>
              <div class="flex items-center justify-between gap-4">
                <dt class="text-slate-500">Recibido por</dt>
                <dd class="font-semibold text-slate-700">{{ data.delivered_to || '—' }}</dd>
              </div>
            </dl>
          </div>
        </section>

        <section class="dm-print-section mt-8">
          <div class="flex items-end justify-between gap-4">
            <h2 class="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">Artículos despachados</h2>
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
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-200">
                <tr v-for="(item, index) in items" :key="item.id ?? index" class="align-top">
                  <td class="px-1.5 py-2.5 text-center text-slate-400">{{ index + 1 }}</td>
                  <td class="px-2 py-2.5 font-medium text-slate-700">{{ item.code || '—' }}</td>
                  <td class="px-2 py-2.5">
                    <p class="font-medium text-slate-800">{{ item.name || 'Sin descripción' }}</p>
                    <p v-if="Number(item.conversion_factor || 1) !== 1" class="mt-0.5 text-[9px] text-slate-400">
                      1 {{ item.uom || '—' }} = {{ formatQty(item.conversion_factor) }} {{ item.base_uom || 'UN' }}
                    </p>
                  </td>
                  <td class="px-2 py-2.5 text-center text-slate-600">{{ item.uom || '—' }}</td>
                  <td class="px-2 py-2.5 text-right text-slate-600">{{ formatQty(item.qty) }}</td>
                  <td class="px-2 py-2.5 text-right text-slate-600">{{ formatQty(item.base_qty ?? item.qty) }}</td>
                </tr>
                <tr v-if="!items.length">
                  <td colspan="6" class="px-3 py-8 text-center text-slate-400">Este despacho no tiene artículos registrados.</td>
                </tr>
              </tbody>
              <tfoot>
                <tr class="border-t-2 border-slate-300 bg-slate-50 font-bold text-slate-800">
                  <td colspan="5" class="px-2 py-2 text-right">Total unidades base</td>
                  <td class="px-2 py-2 text-right">{{ formatQty(totalBaseQty) }}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>

        <section class="dm-print-section mt-7 grid gap-5 sm:grid-cols-2">
          <div>
            <p class="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">Comentario de despacho</p>
            <p class="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-600">
              {{ data.notes || 'Sin comentarios registrados.' }}
            </p>
            <p v-if="isVoid" class="mt-3 rounded-lg border border-rose-200 bg-rose-50 p-3 text-[11px] leading-relaxed text-rose-700">
              Anulado: {{ data.void_reason || 'Sin motivo registrado' }}
            </p>
          </div>
          <div>
            <p class="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">Contabilización</p>
            <p v-if="accounting" class="mt-3 text-[11px] text-slate-600">
              Asiento <span class="font-semibold text-slate-800">{{ accounting.entry_number }}</span>
              · {{ formatDate(accounting.date) }}
              · {{ accounting.status }}
              <span v-if="accounting.period_code">· Período {{ accounting.period_code }}</span>
            </p>
            <p v-else class="mt-3 text-[11px] text-amber-700">No se encontró asiento automático para este despacho.</p>
            <p class="mt-3 text-[10px] leading-relaxed text-slate-500">
              Documento interno de salida de almacén. No es comprobante fiscal: no lleva precio, descuento ni impuestos.
              La salida se registra con el movimiento de inventario correspondiente.
            </p>
          </div>
        </section>

        <section class="dm-print-section mt-8">
          <p class="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">Firmas</p>
          <div class="mt-8 grid grid-cols-2 gap-6">
            <div class="text-center">
              <div class="border-t border-slate-300 pt-1 text-[10px] text-slate-500">Entregado por</div>
            </div>
            <div class="text-center">
              <div class="border-t border-slate-300 pt-1 text-[10px] text-slate-500">Recibido por</div>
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
import type { Customer } from '../../types';

const props = defineProps<{
  open: boolean;
  data: any | null;
}>();

defineEmits<{ (e: 'close'): void }>();

const items = computed(() => (Array.isArray(props.data?.items) ? props.data.items : []));
const customer = computed(() => (props.data?.customer || null) as Customer | null);
const customerName = computed(() => customer.value?.name || props.data?.customer_name || 'Cliente no especificado');
const customerRnc = computed(() => customer.value?.rnc || '');
const customerContact = computed(() => customer.value?.contact_name || '');
const customerPhone = computed(() => customer.value?.phone || '');
const warehouseLabel = computed(() => {
  const name = props.data?.warehouse_name || '';
  const code = props.data?.warehouse_code || '';
  if (name && code) return `${name} (${code})`;
  return name || code || '—';
});
const accounting = computed(() => props.data?.accounting || null);
const isVoid = computed(() => String(props.data?.status || '') === 'Anulada');
const totalBaseQty = computed(() => items.value.reduce((sum: number, item: any) => sum + num(item.base_qty ?? item.qty), 0));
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
.dm-print-sheet {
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

  .dm-print-root,
  .dm-print-root * {
    visibility: visible !important;
  }

  .dm-print-root {
    position: absolute !important;
    inset: 0 auto auto 0 !important;
    width: 100% !important;
    overflow: visible !important;
    background: #ffffff !important;
    backdrop-filter: none !important;
  }

  .dm-print-toolbar {
    display: none !important;
  }

  .dm-print-sheet {
    width: 100% !important;
    max-width: none !important;
    margin: 0 !important;
    padding: 0 !important;
    box-shadow: none !important;
  }

  .dm-print-section {
    break-inside: avoid;
    page-break-inside: avoid;
  }
}
</style>
