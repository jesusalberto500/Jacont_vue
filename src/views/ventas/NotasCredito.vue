<template>
  <div>
    <PageHeader eyebrow="Ventas" title="Notas de crédito" subtitle="Registra devoluciones sobre facturas de venta, revierte inventario y ajusta el saldo del cliente.">
      <template #actions>
        <button type="button" class="btn btn-secondary" @click="loadAll">Recargar</button>
        <button type="button" class="btn btn-accent" :disabled="!availableInvoices.length" @click="openCreate">+ Nueva nota</button>
      </template>
    </PageHeader>

    <section class="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div class="stat-card">
        <div>
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Notas emitidas</p>
          <p class="mt-1 text-2xl font-bold text-[#273e50]">{{ notes.length }}</p>
        </div>
        <span class="rounded-lg bg-blue-50 p-2 text-blue-600">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        </span>
      </div>
      <div class="stat-card">
        <div>
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Total acreditado</p>
          <p class="mt-1 text-2xl font-bold text-[#273e50]">{{ money(totalCredited) }}</p>
        </div>
        <span class="rounded-lg bg-cyan-50 p-2 text-cyan-600">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1" />
          </svg>
        </span>
      </div>
      <div class="stat-card">
        <div>
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Facturas disponibles</p>
          <p class="mt-1 text-2xl font-bold text-[#273e50]">{{ availableInvoices.length }}</p>
        </div>
        <span class="rounded-lg bg-emerald-50 p-2 text-emerald-600">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </span>
      </div>
    </section>

    <section class="card overflow-hidden">
      <div class="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div class="relative w-full sm:max-w-sm">
          <svg xmlns="http://www.w3.org/2000/svg" class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input v-model="search" type="search" class="input pl-9" placeholder="Buscar NCF, cliente o factura..." />
        </div>
        <span class="text-xs font-medium text-slate-400">{{ filteredNotes.length }} nota(s)</span>
      </div>
      <div class="overflow-x-auto">
        <table class="table-base min-w-[980px]">
          <thead>
            <tr>
              <th>NCF</th>
              <th>Nota #</th>
              <th>Factura</th>
              <th>Cliente</th>
              <th>Fecha</th>
              <th class="text-center">Ítems</th>
              <th class="text-right">Total</th>
              <th>Motivo</th>
              <th class="text-right">Acción</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td colspan="9" class="empty-row">Cargando notas de crédito...</td>
            </tr>
            <tr v-else-if="!filteredNotes.length">
              <td colspan="9" class="p-0">
                <EmptyState title="No hay notas de crédito" description="Emite una nota para devolver artículos de una factura de venta." action-label="Nueva nota" @action="openCreate" />
              </td>
            </tr>
            <tr v-for="note in filteredNotes" v-else :key="note.id">
              <td class="font-mono text-xs font-semibold text-slate-700">{{ note.ncf || '-' }}</td>
              <td class="font-mono text-xs font-bold text-[#273e50]">{{ note.internal_number || note.note_number || `NCR-${note.id}` }}</td>
              <td class="font-mono text-xs">{{ note.invoice_number || '-' }}</td>
              <td>{{ note.customer_name }}</td>
              <td>{{ formatDate(note.date) }}</td>
              <td class="text-center">{{ note.item_count ?? 0 }}</td>
              <td class="text-right font-bold text-[#273e50]">{{ money(note.total) }}</td>
              <td class="max-w-[220px] truncate">{{ note.reason || '-' }}</td>
              <td class="text-right">
                <button type="button" class="btn btn-ghost btn-sm" @click="viewNote(note)">Ver</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <div v-if="createOpen" class="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/40 p-4 sm:p-8" @click.self="createOpen = false">
      <form class="card w-full max-w-5xl" @submit.prevent="saveNote">
        <div class="flex items-start justify-between gap-4 border-b border-slate-200 p-5">
          <div>
            <h2 class="text-lg font-bold text-[#273e50]">Nueva nota de crédito</h2>
            <p class="mt-1 text-xs text-slate-400">Se emite con NCF tipo 34 y devuelve el inventario al almacén de la factura.</p>
          </div>
          <button type="button" class="icon-btn" aria-label="Cerrar" @click="createOpen = false">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div class="space-y-5 p-5">
          <p v-if="formError" class="rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{{ formError }}</p>

          <div class="grid gap-4 sm:grid-cols-3">
            <div class="sm:col-span-2">
              <label class="label" for="note-invoice">Factura de venta</label>
              <select id="note-invoice" v-model.number="form.invoiceId" class="select" required @change="loadInvoice">
                <option :value="0" disabled>Seleccione una factura con saldo</option>
                <option v-for="invoice in availableInvoices" :key="invoice.id" :value="invoice.id">
                  {{ invoice.internal_number || `VEN-${invoice.id}` }}{{ invoice.ncf ? ` · ${invoice.ncf}` : '' }} - {{ invoice.customer_name }} ({{ money(invoice.balance) }})
                </option>
              </select>
            </div>
            <div>
              <label class="label" for="note-date">Fecha</label>
              <input id="note-date" v-model="form.date" type="date" class="input" required />
            </div>
          </div>

          <div v-if="selectedInvoice" class="grid gap-3 sm:grid-cols-4">
            <div class="rounded-lg bg-slate-50 p-3">
              <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Cliente</p>
              <p class="mt-1 text-sm font-semibold text-slate-700">{{ selectedInvoice.customer_name }}</p>
            </div>
            <div class="rounded-lg bg-slate-50 p-3">
              <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total factura</p>
              <p class="mt-1 text-sm font-semibold text-slate-700">{{ money(selectedInvoice.total) }}</p>
            </div>
            <div class="rounded-lg bg-slate-50 p-3">
              <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Pagado</p>
              <p class="mt-1 text-sm font-semibold text-slate-700">{{ money(selectedInvoice.paid_total) }}</p>
            </div>
            <div class="rounded-lg bg-amber-50 p-3">
              <p class="text-[10px] font-bold uppercase tracking-wider text-amber-500">Saldo disponible</p>
              <p class="mt-1 text-sm font-bold text-amber-700">{{ money(selectedInvoice.balance) }}</p>
            </div>
          </div>

          <div v-if="selectedInvoice" class="overflow-hidden rounded-xl border border-slate-200">
            <table class="table-base min-w-[860px]">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Artículo</th>
                  <th class="text-center">U/M</th>
                  <th class="text-center">Cant. facturada</th>
                  <th class="text-center">Cant. a devolver</th>
                  <th class="text-right">Precio</th>
                  <th class="text-right">Impuesto</th>
                  <th class="text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in form.items" :key="item.key">
                  <td class="font-mono text-xs font-semibold text-slate-700">{{ item.code }}</td>
                  <td>{{ item.name }}</td>
                  <td class="text-center">{{ item.uom }}</td>
                  <td class="text-center">{{ formatQty(item.soldQty) }}</td>
                  <td class="text-center">
                    <input v-model.number="item.qty" type="number" min="0" :max="item.soldQty" step="0.01" class="input text-center" @input="recalcRow(item)" />
                  </td>
                  <td class="text-right">{{ money(item.unitPrice) }}</td>
                  <td class="text-right">{{ money(item.taxAmount) }}</td>
                  <td class="text-right font-semibold">{{ money(item.lineTotal) }}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="grid gap-4 sm:grid-cols-3">
            <div class="sm:col-span-2">
              <label class="label" for="note-reason">Motivo</label>
              <input id="note-reason" v-model="form.reason" type="text" class="input" placeholder="Devolución de mercancía, error de facturación..." />
            </div>
            <div class="sm:col-span-3">
              <label class="label" for="note-comment">Comentario</label>
              <textarea id="note-comment" v-model="form.notes" class="input min-h-[80px]" placeholder="Comentario general de la nota de crédito…"></textarea>
            </div>
            <div class="flex items-end">
              <div class="w-full rounded-lg bg-slate-50 px-4 py-3">
                <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total nota</p>
                <p class="text-xl font-bold text-[#273e50]">{{ money(noteTotal) }}</p>
              </div>
            </div>
          </div>
        </div>

        <div class="flex items-center justify-end gap-2 border-t border-slate-200 p-5">
          <button type="button" class="btn btn-secondary" @click="createOpen = false">Cancelar</button>
          <button type="submit" class="btn btn-primary" :disabled="saving || noteTotal <= 0">
            {{ saving ? 'Emitiendo...' : 'Emitir nota de crédito' }}
          </button>
        </div>
      </form>
    </div>

    <div v-if="detailOpen && selectedNote" class="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/40 p-4 sm:p-8" @click.self="detailOpen = false">
      <div class="card w-full max-w-3xl">
        <div class="flex items-start justify-between border-b border-slate-200 p-5">
          <div>
            <h2 class="text-lg font-bold text-[#273e50]">{{ selectedNote.internal_number || selectedNote.note_number }}</h2>
            <p class="mt-1 text-xs text-slate-400">{{ selectedNote.ncf }} · {{ selectedNote.customer_name }} · {{ formatDate(selectedNote.date) }}</p>
          </div>
          <button type="button" class="icon-btn" aria-label="Cerrar" @click="detailOpen = false">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div class="space-y-5 p-5">
          <div class="grid gap-3 sm:grid-cols-4">
            <div class="rounded-lg bg-slate-50 p-3">
              <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Factura</p>
              <p class="mt-1 text-sm font-semibold">{{ selectedNote.invoice_number }}</p>
            </div>
            <div class="rounded-lg bg-slate-50 p-3">
              <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Subtotal</p>
              <p class="mt-1 text-sm font-semibold">{{ money(selectedNote.subtotal) }}</p>
            </div>
            <div class="rounded-lg bg-slate-50 p-3">
              <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Impuesto</p>
              <p class="mt-1 text-sm font-semibold">{{ money(selectedNote.tax_total) }}</p>
            </div>
            <div class="rounded-lg bg-slate-50 p-3">
              <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total</p>
              <p class="mt-1 text-sm font-bold text-[#273e50]">{{ money(selectedNote.total) }}</p>
            </div>
          </div>
          <div>
            <h3 class="section-title mb-2">Artículos devueltos</h3>
            <table class="table-base">
              <thead><tr><th>Código</th><th>Artículo</th><th class="text-center">Cantidad</th><th class="text-right">Precio</th><th class="text-right">Total</th></tr></thead>
              <tbody>
                <tr v-for="item in selectedNote.items" :key="item.id">
                  <td class="font-mono text-xs">{{ item.code }}</td>
                  <td>{{ item.name }}</td>
                  <td class="text-center">{{ formatQty(item.qty) }}</td>
                  <td class="text-right">{{ money(item.unit_price) }}</td>
                  <td class="text-right font-semibold">{{ money(item.total_line) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div>
            <h3 class="section-title mb-1">Motivo</h3>
            <p class="text-sm text-slate-600">{{ selectedNote.reason || '-' }}</p>
          </div>
          <div>
            <h3 class="section-title mb-1">Comentario</h3>
            <p class="whitespace-pre-wrap text-sm text-slate-600">{{ selectedNote.notes || '-' }}</p>
          </div>
          <DocumentRelationsTabs
            source-type="credit_note"
            :source-id="selectedNote.id"
            :source-number="selectedNote.internal_number || selectedNote.note_number"
            subtitle="Factura de origen y asiento contable de esta nota de crédito."
          >
            <p class="mt-4 text-xs text-slate-500">
              Factura de origen: <span class="font-semibold">{{ selectedNote.invoice_number || '—' }}</span>
            </p>
          </DocumentRelationsTabs>
        </div>
        <div class="flex justify-end border-t border-slate-200 p-5">
          <button type="button" class="btn btn-secondary" @click="detailOpen = false">Cerrar</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { api } from '../../services/api';
import { notify } from '../../composables/useToast';
import type { CreditNote, SaleInvoice, SaleInvoiceItem } from '../../types';
import PageHeader from '../../components/PageHeader.vue';
import EmptyState from '../../components/EmptyState.vue';
import DocumentRelationsTabs from '../../components/accounting/DocumentRelationsTabs.vue';

interface NoteItemRow {
  key: number;
  sales_invoice_item_id?: number;
  articleId?: number | null;
  code: string;
  name: string;
  uom: string;
  soldQty: number;
  qty: number;
  unitPrice: number;
  discountAmount: number;
  taxRate: number;
  taxAmount: number;
  lineTotal: number;
}

const route = useRoute();

const loading = ref(false);
const saving = ref(false);
const search = ref('');
const notes = ref<CreditNote[]>([]);
const invoices = ref<SaleInvoice[]>([]);
const selectedInvoice = ref<SaleInvoice | null>(null);
const createOpen = ref(false);
const detailOpen = ref(false);
const selectedNote = ref<CreditNote | null>(null);
const formError = ref('');
const form = ref(createForm());

let itemKey = 1;

const availableInvoices = computed(() => invoices.value.filter((invoice) => invoice.status !== 'Anulada' && Number(invoice.balance) > 0.005));
const filteredNotes = computed(() => {
  const term = search.value.trim().toLowerCase();
  if (!term) return notes.value;
  return notes.value.filter((note) =>
    `${note.ncf || ''} ${note.internal_number || ''} ${note.note_number || ''} ${note.customer_name || ''} ${note.invoice_number || ''}`
      .toLowerCase()
      .includes(term)
  );
});
const totalCredited = computed(() => notes.value.reduce((total, note) => total + Number(note.total || 0), 0));
const noteTotal = computed(() => round2(form.value.items.reduce((total, item) => total + item.lineTotal, 0)));

function today() {
  return new Date().toISOString().slice(0, 10);
}

function createForm() {
  return { invoiceId: 0, date: today(), reason: '', notes: '', items: [] as NoteItemRow[] };
}

function round2(value: number) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function money(value: unknown) {
  return new Intl.NumberFormat('es-DO', { style: 'currency', currency: 'DOP', maximumFractionDigits: 2 }).format(Number(value || 0));
}

function formatDate(value?: string | null) {
  if (!value) return '-';
  return String(value).slice(0, 10);
}

function formatQty(value: unknown) {
  return new Intl.NumberFormat('es-DO', { maximumFractionDigits: 4 }).format(Number(value || 0));
}

async function loadAll() {
  loading.value = true;
  try {
    const [noteRows, invoiceRows] = await Promise.all([
      api.get('/credit-notes') as Promise<CreditNote[]>,
      api.get('/sales-invoices') as Promise<SaleInvoice[]>
    ]);
    notes.value = noteRows;
    invoices.value = invoiceRows;
  } catch (error: any) {
    notify(error.message || 'No se pudieron cargar las notas de crédito', 'error');
  } finally {
    loading.value = false;
  }
}

function openCreate() {
  form.value = createForm();
  selectedInvoice.value = null;
  formError.value = '';
  createOpen.value = true;
}

async function loadInvoice() {
  formError.value = '';
  selectedInvoice.value = null;
  form.value.items = [];
  if (!form.value.invoiceId) return;
  try {
    const invoice = await api.get(`/sales-invoices/${form.value.invoiceId}`) as SaleInvoice;
    selectedInvoice.value = invoice;
    form.value.items = (invoice.items || []).map((item: SaleInvoiceItem) => {
      const soldQty = Number(item.qty || 0);
      const unitPrice = Number(item.unit_price || 0);
      const discountAmount = Number(item.discount_amount || 0);
      const taxRate = Number(item.tax_rate || 0);
      return {
        key: itemKey++,
        sales_invoice_item_id: item.id,
        articleId: item.article_id,
        code: item.code || '',
        name: item.name || '',
        uom: item.uom || 'UN',
        soldQty,
        qty: 0,
        unitPrice,
        discountAmount,
        taxRate,
        taxAmount: 0,
        lineTotal: 0
      };
    });
  } catch (error: any) {
    formError.value = error.message || 'No se pudo cargar la factura.';
  }
}

function recalcRow(row: NoteItemRow) {
  if (Number(row.qty) < 0) row.qty = 0;
  if (Number(row.qty) > Number(row.soldQty)) row.qty = Number(row.soldQty);
  const netUnit = row.soldQty > 0 ? (row.unitPrice * row.soldQty - row.discountAmount) / row.soldQty : row.unitPrice;
  const subtotal = round2(Number(row.qty || 0) * netUnit);
  row.taxAmount = round2(subtotal * Number(row.taxRate || 0) / 100);
  row.lineTotal = round2(subtotal + row.taxAmount);
}

async function saveNote() {
  formError.value = '';
  if (!form.value.invoiceId) {
    formError.value = 'Selecciona la factura de venta.';
    return;
  }
  const items = form.value.items.filter((item) => Number(item.qty) > 0);
  if (!items.length) {
    formError.value = 'Indica al menos un artículo y su cantidad a devolver.';
    return;
  }
  if (selectedInvoice.value && noteTotal.value > Number(selectedInvoice.value.balance) + 0.01) {
    formError.value = 'El total de la nota no puede superar el saldo pendiente de la factura.';
    return;
  }
  saving.value = true;
  try {
    await api.post('/credit-notes', {
      sales_invoice_id: form.value.invoiceId,
      date: form.value.date,
      reason: form.value.reason || null,
      notes: form.value.notes || null,
      items: items.map((item) => ({
        sales_invoice_item_id: item.sales_invoice_item_id,
        article_id: item.articleId || undefined,
        qty: Number(item.qty)
      }))
    });
    notify('Nota de crédito emitida correctamente.');
    createOpen.value = false;
    await loadAll();
  } catch (error: any) {
    formError.value = error.message || 'No se pudo emitir la nota de crédito.';
    notify(formError.value, 'error');
  } finally {
    saving.value = false;
  }
}

async function viewNote(note: CreditNote) {
  try {
    selectedNote.value = await api.get(`/credit-notes/${note.id}`) as CreditNote;
    detailOpen.value = true;
  } catch (error: any) {
    notify(error.message || 'No se pudo cargar la nota de crédito', 'error');
  }
}

onMounted(async () => {
  await loadAll();
  const invoiceId = Number(route.query.factura);
  if (Number.isFinite(invoiceId) && invoiceId > 0) {
    openCreate();
    form.value.invoiceId = invoiceId;
    await loadInvoice();
    return;
  }
  const noteId = Number(route.query.open || route.query.ver || 0);
  if (noteId > 0) {
    const note = notes.value.find((item) => item.id === noteId) || await api.get(`/credit-notes/${noteId}`) as CreditNote;
    if (note) await viewNote(note);
  }
});
</script>
