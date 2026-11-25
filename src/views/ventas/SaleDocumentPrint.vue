<template>
  <Teleport to="body">
    <div v-if="open && data" class="sale-doc-print-root fixed inset-0 z-[100] overflow-y-auto bg-slate-900/60 backdrop-blur-sm">
      <div class="sale-doc-print-toolbar sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
        <div class="flex min-w-0 items-center gap-3">
          <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#273e50] text-sm font-bold text-white">J</div>
          <div class="min-w-0">
            <p class="truncate text-sm font-semibold text-slate-800">Vista previa · {{ documentTitle }} {{ data.number }}</p>
            <p class="text-xs text-slate-500">Formato A4 · Lista para imprimir o guardar como PDF</p>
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

      <div class="sale-doc-print-sheet mx-auto my-6 w-full max-w-[210mm] bg-white px-6 py-8 text-slate-800 shadow-2xl sm:px-10 sm:py-10">
        <header class="flex flex-wrap items-start justify-between gap-6 border-b border-slate-200 pb-6">
          <div class="flex items-center gap-3">
            <div class="flex h-12 w-12 items-center justify-center rounded-xl bg-[#273e50] text-xl font-bold text-white">J</div>
            <div>
              <p class="text-lg font-bold tracking-tight text-[#273e50]">JACONT</p>
              <p class="text-xs text-slate-500">Sistema de Gestión Empresarial</p>
            </div>
          </div>
          <div class="text-left sm:text-right">
            <p class="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#00b3a0]">Documento</p>
            <h1 class="text-2xl font-bold tracking-tight text-[#273e50]">{{ documentTitle }}</h1>
            <p class="mt-1 text-sm font-semibold text-slate-600">{{ data.number }}</p>
            <span class="mt-2 inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-slate-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-600">
              <span class="h-1.5 w-1.5 rounded-full bg-[#00b3a0]" aria-hidden="true"></span>
              {{ data.status || 'Borrador' }}
            </span>
          </div>
        </header>

        <section class="mt-6 grid gap-5 sm:grid-cols-2">
          <div class="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
            <p class="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">Cliente</p>
            <p class="mt-1.5 text-sm font-bold text-[#273e50]">{{ data.customerName || 'Cliente no especificado' }}</p>
            <dl class="mt-3 space-y-1 text-[11px] leading-relaxed text-slate-600">
              <div v-if="data.customerRnc" class="flex gap-2">
                <dt class="w-20 shrink-0 text-slate-400">RNC</dt>
                <dd>{{ data.customerRnc }}</dd>
              </div>
              <div v-if="data.customerContact" class="flex gap-2">
                <dt class="w-20 shrink-0 text-slate-400">Contacto</dt>
                <dd>{{ data.customerContact }}</dd>
              </div>
              <div v-if="data.customerPhone" class="flex gap-2">
                <dt class="w-20 shrink-0 text-slate-400">Teléfono</dt>
                <dd>{{ data.customerPhone }}</dd>
              </div>
              <div v-if="data.customerEmail" class="flex gap-2">
                <dt class="w-20 shrink-0 text-slate-400">Email</dt>
                <dd class="break-all">{{ data.customerEmail }}</dd>
              </div>
              <div v-if="data.customerAddress" class="flex gap-2">
                <dt class="w-20 shrink-0 text-slate-400">Dirección</dt>
                <dd>{{ data.customerAddress }}</dd>
              </div>
            </dl>
          </div>

          <div class="rounded-lg border border-slate-200 p-4">
            <p class="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">Detalle del documento</p>
            <dl class="mt-3 space-y-2 text-[11px]">
              <div class="flex items-center justify-between gap-4">
                <dt class="text-slate-500">Fecha de emisión</dt>
                <dd class="font-semibold text-slate-700">{{ formatDate(data.date) }}</dd>
              </div>
              <div v-if="data.validUntil" class="flex items-center justify-between gap-4">
                <dt class="text-slate-500">Vigencia / entrega</dt>
                <dd class="font-semibold text-slate-700">{{ formatDate(data.validUntil) }}</dd>
              </div>
              <div v-if="data.sourceNumber" class="flex items-center justify-between gap-4">
                <dt class="text-slate-500">{{ sourceLabel }}</dt>
                <dd class="font-semibold text-slate-700">{{ data.sourceNumber }}</dd>
              </div>
              <div class="flex items-center justify-between gap-4">
                <dt class="text-slate-500">Estado</dt>
                <dd class="font-semibold text-slate-700">{{ data.status || 'Borrador' }}</dd>
              </div>
              <div class="flex items-center justify-between gap-4">
                <dt class="text-slate-500">Líneas</dt>
                <dd class="font-semibold text-slate-700">{{ (data.items || []).length }}</dd>
              </div>
              <div class="flex items-center justify-between gap-4">
                <dt class="text-slate-500">Moneda</dt>
                <dd class="font-semibold text-slate-700">$ (DOP)</dd>
              </div>
            </dl>
          </div>
        </section>

        <section class="mt-8">
          <div class="flex items-end justify-between gap-4">
            <h2 class="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">Detalle de artículos</h2>
            <span class="text-[10px] text-slate-400">{{ (data.items || []).length }} línea(s)</span>
          </div>
          <div class="mt-3 overflow-x-auto">
            <table class="w-full border-collapse text-left text-[11px]">
              <thead>
                <tr class="bg-[#273e50] text-white">
                  <th class="w-8 px-2 py-2 text-center font-semibold">#</th>
                  <th class="px-3 py-2 font-semibold">Código</th>
                  <th class="px-3 py-2 font-semibold">Descripción</th>
                  <th class="px-3 py-2 text-center font-semibold">U/M</th>
                  <th class="px-3 py-2 text-right font-semibold">Cant.</th>
                  <th class="px-3 py-2 text-right font-semibold">Precio</th>
                  <th class="px-3 py-2 text-right font-semibold">Desc.</th>
                  <th class="px-3 py-2 font-semibold">Impuesto</th>
                  <th class="px-3 py-2 text-right font-semibold">Total</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-200">
                <tr v-for="(item, index) in (data.items || [])" :key="index" class="sale-doc-print-item-row align-top">
                  <td class="px-2 py-2.5 text-center text-slate-400">{{ index + 1 }}</td>
                  <td class="px-3 py-2.5 font-medium text-slate-700">{{ item.code || '—' }}</td>
                  <td class="px-3 py-2.5">
                    <p class="font-medium text-slate-800">{{ item.name || 'Sin descripción' }}</p>
                    <p v-if="Number(item.conversion_factor) !== 1" class="mt-0.5 text-[10px] text-slate-400">
                      1 {{ item.uom }} = {{ formatQty(item.conversion_factor) }} {{ item.base_uom }}
                    </p>
                  </td>
                  <td class="px-3 py-2.5 text-center text-slate-600">{{ item.uom || '—' }}</td>
                  <td class="px-3 py-2.5 text-right text-slate-600">{{ formatQty(item.qty) }}</td>
                  <td class="px-3 py-2.5 text-right text-slate-600">{{ money(item.price) }}</td>
                  <td class="px-3 py-2.5 text-right text-slate-600">{{ money(item.discount) }}</td>
                  <td class="px-3 py-2.5 text-slate-600">
                    <p v-if="item.taxName" class="font-medium text-slate-700">{{ item.taxName }}</p>
                    <p v-else class="text-slate-400">Sin impuesto</p>
                    <p v-if="Number(item.taxRate) > 0" class="text-[10px] text-slate-400">{{ money(item.taxAmount) }}</p>
                  </td>
                  <td class="px-3 py-2.5 text-right font-semibold text-slate-800">{{ money(item.totalLine) }}</td>
                </tr>
                <tr v-if="!(data.items || []).length">
                  <td colspan="9" class="px-3 py-8 text-center text-slate-400">Este documento no tiene artículos registrados.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section class="mt-4 flex justify-end">
          <div class="sale-doc-print-totals w-full max-w-xs space-y-2 text-[11px]">
            <div class="flex items-center justify-between text-slate-600">
              <span>Subtotal</span>
              <span class="font-semibold">{{ money(data.subtotal) }}</span>
            </div>
            <div class="flex items-center justify-between text-slate-600">
              <span>Descuento</span>
              <span class="font-semibold">{{ money(data.discountTotal) }}</span>
            </div>
            <div class="flex items-center justify-between text-slate-600">
              <span>Impuestos</span>
              <span class="font-semibold">{{ money(data.taxTotal) }}</span>
            </div>
            <div class="flex items-center justify-between rounded-md bg-[#273e50] px-3 py-2 text-sm font-bold text-white">
              <span>Total general</span>
              <span>{{ money(data.total) }}</span>
            </div>
          </div>
        </section>

        <section class="mt-8 grid gap-6 sm:grid-cols-2">
          <div>
            <p class="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">Observaciones</p>
            <p class="mt-1.5 whitespace-pre-line text-[10px] leading-relaxed text-slate-500">
              {{ data.notes || 'Sin observaciones registradas.' }}
            </p>
          </div>
          <div>
            <p class="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">Trazabilidad</p>
            <dl class="mt-1.5 space-y-1 text-[10px] text-slate-500">
              <div class="flex justify-between gap-4">
                <dt class="text-slate-400">Creado</dt>
                <dd>{{ formatDateTime(data.createdAt) }}</dd>
              </div>
              <div v-if="data.confirmedAt" class="flex justify-between gap-4">
                <dt class="text-slate-400">Confirmado</dt>
                <dd>{{ formatDateTime(data.confirmedAt) }}</dd>
              </div>
              <div v-if="data.voidedAt" class="flex justify-between gap-4">
                <dt class="text-slate-400">Anulado</dt>
                <dd>{{ formatDateTime(data.voidedAt) }}</dd>
              </div>
            </dl>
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
          <span>{{ printedLabel }}</span>
        </footer>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed } from 'vue';

export interface SaleDocumentPrintItem {
  code?: string | null;
  name?: string | null;
  uom?: string | null;
  base_uom?: string | null;
  conversion_factor?: number | null;
  qty?: number | null;
  price?: number | null;
  discount?: number | null;
  taxName?: string | null;
  taxRate?: number | null;
  taxAmount?: number | null;
  totalLine?: number | null;
}

export interface SaleDocumentPrintData {
  number?: string | null;
  status?: string | null;
  date?: string | null;
  validUntil?: string | null;
  sourceNumber?: string | null;
  customerName?: string | null;
  customerRnc?: string | null;
  customerContact?: string | null;
  customerPhone?: string | null;
  customerEmail?: string | null;
  customerAddress?: string | null;
  items?: SaleDocumentPrintItem[];
  subtotal?: number | null;
  discountTotal?: number | null;
  taxTotal?: number | null;
  total?: number | null;
  notes?: string | null;
  createdAt?: string | null;
  confirmedAt?: string | null;
  voidedAt?: string | null;
  generatedAt?: Date;
}

const props = defineProps<{
  open: boolean;
  kind: 'quote' | 'order';
  data: SaleDocumentPrintData | null;
}>();

defineEmits<{ (e: 'close'): void }>();

const documentTitle = computed(() => (props.kind === 'quote' ? 'Cotización de venta' : 'Pedido de venta'));
const sourceLabel = computed(() => (props.kind === 'quote' ? 'Pedido' : 'Cotización'));

const printedLabel = computed(() => {
  const date = props.data?.generatedAt instanceof Date ? props.data.generatedAt : new Date();
  return `Impreso el ${new Intl.DateTimeFormat('es-DO', {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(date)}`;
});

function money(value: any) {
  const amount = Number(value || 0);
  return `$${amount.toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatQty(value: any) {
  const amount = Number(value || 0);
  if (!Number.isFinite(amount)) return '0';
  return Number(amount.toFixed(4)).toLocaleString('es-DO');
}

function formatDate(value: any) {
  if (!value) return '—';
  const raw = String(value);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? new Date(`${raw}T00:00:00`) : new Date(raw);
  if (Number.isNaN(date.getTime())) return raw;
  return new Intl.DateTimeFormat('es-DO', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(date);
}

function formatDateTime(value: any) {
  if (!value) return '—';
  const raw = String(value);
  const date = new Date(raw.includes('T') ? raw : raw.replace(' ', 'T'));
  if (Number.isNaN(date.getTime())) return raw;
  return new Intl.DateTimeFormat('es-DO', {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(date);
}

function printNow() {
  window.print();
}
</script>

<style>
.sale-doc-print-sheet {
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

  .sale-doc-print-root,
  .sale-doc-print-root * {
    visibility: visible !important;
  }

  .sale-doc-print-root {
    position: absolute !important;
    inset: 0 auto auto 0 !important;
    width: 100% !important;
    overflow: visible !important;
    background: #ffffff !important;
    backdrop-filter: none !important;
  }

  .sale-doc-print-toolbar {
    display: none !important;
  }

  .sale-doc-print-sheet {
    width: 100% !important;
    max-width: none !important;
    margin: 0 !important;
    padding: 0 !important;
    border: none !important;
    box-shadow: none !important;
  }

  .sale-doc-print-item-row,
  .sale-doc-print-totals {
    break-inside: avoid;
  }
}
</style>
