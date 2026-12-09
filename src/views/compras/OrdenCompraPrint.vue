<template>
  <Teleport to="body">
    <div v-if="open && data" class="oc-print-root fixed inset-0 z-[100] overflow-y-auto bg-slate-900/60 backdrop-blur-sm">
      <!-- Toolbar (no se imprime) -->
      <div class="oc-print-toolbar sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
        <div class="flex min-w-0 items-center gap-3">
          <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#273e50] text-sm font-bold text-white">J</div>
          <div class="min-w-0">
            <p class="truncate text-sm font-semibold text-slate-800">Vista previa · Orden de Compra {{ data.order_number || ('OC' + pad(data.id)) }}</p>
            <p class="text-xs text-slate-500">Formato A4 · Lista para imprimir o guardar como PDF</p>
          </div>
        </div>
        <div class="flex items-center gap-2">
          <button
            type="button"
            class="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#273e50] focus-visible:ring-offset-2"
            @click="$emit('close')"
          >
            Cerrar
          </button>
          <button
            type="button"
            class="flex items-center gap-2 rounded-md bg-[#273e50] px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#273e50] focus-visible:ring-offset-2"
            @click="printNow"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4H7v4a2 2 0 002 2zM7 9V5a2 2 0 012-2h6a2 2 0 012 2v4" />
            </svg>
            Imprimir / Guardar PDF
          </button>
        </div>
      </div>

      <!-- Hoja imprimible -->
      <div class="oc-print-sheet mx-auto my-6 w-full max-w-[210mm] bg-white px-6 py-8 text-slate-800 shadow-2xl sm:px-10 sm:py-10">
        <!-- Encabezado -->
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
            <h1 class="text-2xl font-bold tracking-tight text-[#273e50]">Orden de Compra</h1>
            <p class="mt-1 text-sm font-semibold text-slate-600">{{ data.order_number || ('OC' + pad(data.id)) }}</p>
            <span class="mt-2 inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-slate-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-600">
              <span class="h-1.5 w-1.5 rounded-full bg-[#00b3a0]" aria-hidden="true"></span>
              {{ data.status || 'Abierta' }}
            </span>
          </div>
        </header>

        <!-- Proveedor y metadatos -->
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
                <dt class="text-slate-500">Fecha de emisión</dt>
                <dd class="font-semibold text-slate-700">{{ formatDate(data.date) }}</dd>
              </div>
              <div class="flex items-center justify-between gap-4">
                <dt class="text-slate-500">Estado</dt>
                <dd class="font-semibold text-slate-700">{{ data.status || 'Abierta' }}</dd>
              </div>
              <div class="flex items-center justify-between gap-4">
                <dt class="text-slate-500">Condiciones de pago</dt>
                <dd class="font-semibold text-slate-700">{{ paymentTerms }}</dd>
              </div>
              <div class="flex items-center justify-between gap-4">
                <dt class="text-slate-500">Moneda</dt>
                <dd class="font-semibold text-slate-700">$ (DOP)</dd>
              </div>
              <div class="flex items-center justify-between gap-4">
                <dt class="text-slate-500">Líneas</dt>
                <dd class="font-semibold text-slate-700">{{ (data.items || []).length }}</dd>
              </div>
            </dl>
          </div>
        </section>

        <!-- Artículos -->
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
                  <th class="px-3 py-2 font-semibold">Impuesto</th>
                  <th class="px-3 py-2 text-right font-semibold">Total</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-200">
                <tr v-for="(item, index) in (data.items || [])" :key="index" class="oc-print-item-row align-top">
                  <td class="px-2 py-2.5 text-center text-slate-400">{{ index + 1 }}</td>
                  <td class="px-3 py-2.5 font-medium text-slate-700">{{ item.code || '—' }}</td>
                  <td class="px-3 py-2.5">
                    <p class="font-medium text-slate-800">{{ item.product || 'Sin descripción' }}</p>
                    <p v-if="Number(item.factor) !== 1" class="mt-0.5 text-[10px] text-slate-400">
                      1 {{ item.uom }} = {{ item.factor }} {{ item.baseUom }}
                    </p>
                  </td>
                  <td class="px-3 py-2.5 text-center text-slate-600">{{ item.uom || '—' }}</td>
                  <td class="px-3 py-2.5 text-right">
                    <p class="font-medium text-slate-700">{{ formatQty(item.qty) }}</p>
                    <p v-if="Number(item.factor) !== 1" class="text-[10px] text-slate-400">
                      {{ formatQty(Number(item.qty) * Number(item.factor)) }} {{ item.baseUom }}
                    </p>
                  </td>
                  <td class="px-3 py-2.5 text-right text-slate-600">{{ money(item.price) }}</td>
                  <td class="px-3 py-2.5 text-slate-600">
                    <p v-if="item.taxName" class="font-medium text-slate-700">{{ item.taxName }}</p>
                    <p v-else class="text-slate-400">Sin impuesto</p>
                    <p v-if="Number(item.taxRate) > 0" class="text-[10px] text-slate-400">{{ money(item.taxAmount) }}</p>
                  </td>
                  <td class="px-3 py-2.5 text-right font-semibold text-slate-800">{{ money(lineTotal(item)) }}</td>
                </tr>
                <tr v-if="!(data.items || []).length">
                  <td colspan="8" class="px-3 py-8 text-center text-slate-400">Esta orden no tiene artículos registrados.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <!-- Totales -->
        <section class="mt-4 flex justify-end">
          <div class="oc-print-totals w-full max-w-xs space-y-2 text-[11px]">
            <div class="flex items-center justify-between text-slate-600">
              <span>Subtotal</span>
              <span class="font-semibold">{{ money(data.subtotal) }}</span>
            </div>
            <div class="flex items-center justify-between text-slate-600">
              <span>Impuestos</span>
              <span class="font-semibold">{{ money(data.taxAmount) }}</span>
            </div>
            <div class="flex items-center justify-between rounded-md bg-[#273e50] px-3 py-2 text-sm font-bold text-white">
              <span>Total general</span>
              <span>{{ money(data.total) }}</span>
            </div>
          </div>
        </section>

        <!-- Observaciones y firmas -->
        <section class="mt-8 grid gap-6 sm:grid-cols-2">
          <div>
            <p class="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">Comentario</p>
            <p v-if="data.notes" class="mt-1.5 whitespace-pre-wrap text-[10px] leading-relaxed text-slate-600">{{ data.notes }}</p>
            <p v-else class="mt-1.5 text-[10px] leading-relaxed text-slate-500">
              El proveedor deberá confirmar disponibilidad, precio y tiempo de entrega. Los montos están sujetos a
              verificación al momento de la facturación. Cualquier cambio debe ser autorizado por JACONT.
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

const providerName = computed(() => provider.value?.name || props.data?.providerName || 'Proveedor no especificado');
const providerRnc = computed(() => provider.value?.rnc_rut || provider.value?.rnc || '');
const providerContact = computed(() => provider.value?.contact_name || provider.value?.contactoNombre || '');
const providerPhone = computed(() => provider.value?.phone || provider.value?.telefono || '');
const providerEmail = computed(() => provider.value?.email || '');
const providerAddress = computed(() => {
  const p = provider.value;
  if (!p) return '';
  if (p.address) return p.address;
  return [p.street_number || p.calle, p.city_sector || p.ciudad, p.municipality || p.municipio, p.province || p.provincia]
    .filter(Boolean)
    .join(', ');
});
const paymentTerms = computed(() => {
  const term = provider.value?.payment_term ?? provider.value?.paymentTerm;
  if (term === undefined || term === null || term === '') return 'No definidas';
  return typeof term === 'number' || /^\d+$/.test(String(term)) ? `${term} días` : String(term);
});

const generatedLabel = computed(() => {
  const date = props.data?.generatedAt instanceof Date ? props.data.generatedAt : new Date();
  return `Generado el ${new Intl.DateTimeFormat('es-DO', {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(date)}`;
});

function pad(value: any) {
  if (value === undefined || value === null || value === '') return '—';
  return String(value).padStart(4, '0');
}

function lineTotal(item: any) {
  return round2(Number(item.qty || 0) * Number(item.price || 0) + Number(item.taxAmount || 0));
}

function round2(value: number) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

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

function printNow() {
  window.print();
}
</script>

<style>
.oc-print-sheet {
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

  .oc-print-root,
  .oc-print-root * {
    visibility: visible !important;
  }

  .oc-print-root {
    position: absolute !important;
    inset: 0 auto auto 0 !important;
    width: 100% !important;
    overflow: visible !important;
    background: #ffffff !important;
    backdrop-filter: none !important;
  }

  .oc-print-toolbar {
    display: none !important;
  }

  .oc-print-sheet {
    width: 100% !important;
    max-width: none !important;
    margin: 0 !important;
    padding: 0 !important;
    border: none !important;
    box-shadow: none !important;
  }

  .oc-print-item-row,
  .oc-print-totals {
    break-inside: avoid;
  }
}
</style>
