<template>
  <div>
    <PageHeader
      eyebrow="Contabilidad"
      :title="view === 'list' ? 'Asientos contables' : form.id ? 'Editar asiento' : 'Nuevo asiento'"
      :subtitle="view === 'list' ? 'Borradores, asientos contabilizados y reversiones. Las cuentas se toman del plan NIIF/NIC.' : 'Registra un borrador balanceado antes de contabilizarlo.'"
    >
      <template #actions>
        <button v-if="view === 'list'" type="button" class="btn btn-accent" @click="createNew">+ Nuevo asiento</button>
        <template v-else>
          <button type="button" class="btn btn-secondary" @click="cancelForm">Cancelar</button>
          <button type="submit" form="journal-form" class="btn btn-primary" :disabled="saving">{{ saving ? 'Guardando…' : 'Guardar borrador' }}</button>
        </template>
      </template>
    </PageHeader>

    <template v-if="view === 'list'">
      <section class="card overflow-hidden">
        <div class="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-end">
          <div>
            <label class="label" for="filter-status">Estado</label>
            <select id="filter-status" v-model="filters.status" class="select">
              <option value="">Todos</option>
              <option value="Borrador">Borrador</option>
              <option value="Contabilizado">Contabilizado</option>
              <option value="Anulado">Anulado</option>
            </select>
          </div>
          <div>
            <label class="label" for="filter-from">Desde</label>
            <input id="filter-from" v-model="filters.from" type="date" class="input" />
          </div>
          <div>
            <label class="label" for="filter-to">Hasta</label>
            <input id="filter-to" v-model="filters.to" type="date" class="input" />
          </div>
          <button type="button" class="btn btn-secondary" @click="loadEntries">Buscar</button>
        </div>
        <div class="overflow-x-auto">
          <table class="table-base min-w-[900px]">
            <thead>
              <tr>
                <th>Número</th>
                <th>Fecha</th>
                <th>Descripción</th>
                <th class="text-right">Débito</th>
                <th class="text-right">Crédito</th>
                <th>Estado</th>
                <th class="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="loading"><td colspan="7" class="empty-row">Cargando asientos…</td></tr>
              <tr v-else-if="!entries.length"><td colspan="7" class="empty-row">No hay asientos para los filtros seleccionados.</td></tr>
              <tr v-for="entry in entries" v-else :key="entry.id">
                <td class="font-semibold text-slate-800">{{ entry.entry_number }}</td>
                <td>{{ formatDate(entry.date) }}</td>
                <td>{{ entry.description || '—' }}</td>
                <td class="text-right">{{ money(entry.total_debit) }}</td>
                <td class="text-right">{{ money(entry.total_credit) }}</td>
                <td><StatusBadge :status="entry.status" /></td>
                <td>
                  <div class="flex justify-end gap-1">
                    <button type="button" class="btn btn-ghost btn-sm" @click="viewEntry(entry)">Ver</button>
                    <button v-if="entry.status === 'Borrador'" type="button" class="btn btn-ghost btn-sm" @click="postEntry(entry)">Contabilizar</button>
                    <button v-if="entry.status === 'Contabilizado'" type="button" class="btn btn-ghost btn-sm !text-red-500" @click="voidEntry(entry)">Anular</button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section v-if="selected" class="card-padded mt-5">
        <div class="flex items-center justify-between">
          <div>
            <h2 class="section-title">{{ selected.entry_number }}</h2>
            <p class="text-sm text-slate-500">{{ selected.description || 'Sin descripción' }}</p>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" @click="selected = null">Cerrar</button>
        </div>
        <div class="mt-4 overflow-x-auto">
          <table class="table-base min-w-[900px]">
            <thead>
              <tr>
                <th>Cuenta</th>
                <th>Relación contable</th>
                <th>Descripción</th>
                <th class="text-right">Débito</th>
                <th class="text-right">Crédito</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="line in selected.lines || []" :key="line.id || line.line_no">
                <td>{{ line.account_code }} — {{ line.account_name }}</td>
                <td class="text-xs text-slate-500">{{ line.related_accounts || '—' }}</td>
                <td>{{ line.description || '—' }}</td>
                <td class="text-right">{{ money(line.debit) }}</td>
                <td class="text-right">{{ money(line.credit) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>

    <form v-else id="journal-form" class="card-padded mx-auto max-w-5xl space-y-6" @submit.prevent="handleSave">
      <section class="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label class="label" for="entry-date">Fecha</label>
          <input id="entry-date" v-model="form.date" type="date" class="input" required />
        </div>
        <div>
          <label class="label" for="entry-description">Descripción</label>
          <input id="entry-description" v-model="form.description" type="text" class="input" placeholder="Ej. Ajuste de inventario" />
        </div>
      </section>

      <section>
        <div class="flex items-center justify-between">
          <h2 class="section-title">Partidas</h2>
          <button type="button" class="btn btn-secondary btn-sm" @click="addLine">+ Línea</button>
        </div>
        <div class="mt-4 space-y-3">
          <div v-for="(line, index) in form.lines" :key="index" class="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 p-3 lg:grid-cols-[2fr_2fr_1fr_1fr_auto]">
            <div>
              <label class="label" :for="`line-account-${index}`">Cuenta</label>
              <AccountSelect :model-value="line.account_id" placeholder="Seleccione cuenta" @update:model-value="(value) => line.account_id = value" />
            </div>
            <div>
              <label class="label" :for="`line-description-${index}`">Descripción</label>
              <input :id="`line-description-${index}`" v-model="line.description" type="text" class="input" />
            </div>
            <div>
              <label class="label" :for="`line-debit-${index}`">Débito</label>
              <input :id="`line-debit-${index}`" v-model.number="line.debit" type="number" min="0" step="0.01" class="input text-right" />
            </div>
            <div>
              <label class="label" :for="`line-credit-${index}`">Crédito</label>
              <input :id="`line-credit-${index}`" v-model.number="line.credit" type="number" min="0" step="0.01" class="input text-right" />
            </div>
            <div class="flex items-end">
              <button type="button" class="btn btn-ghost btn-sm !text-red-500" :disabled="form.lines.length <= 2" @click="removeLine(index)">Quitar</button>
            </div>
          </div>
        </div>
        <div class="mt-3 grid grid-cols-1 gap-3 text-right sm:grid-cols-3">
          <p class="text-sm font-semibold text-slate-700">Débito: {{ money(totalDebit) }}</p>
          <p class="text-sm font-semibold text-slate-700">Crédito: {{ money(totalCredit) }}</p>
          <p class="text-sm font-bold" :class="balanced ? 'text-emerald-600' : 'text-red-600'">Diferencia: {{ money(totalDebit - totalCredit) }}</p>
        </div>
      </section>

      <p v-if="formError" class="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{{ formError }}</p>

      <div class="flex justify-end gap-2 border-t border-slate-200 pt-5">
        <button type="button" class="btn btn-secondary" @click="cancelForm">Cancelar</button>
        <button type="submit" class="btn btn-primary" :disabled="saving || !balanced">{{ saving ? 'Guardando…' : 'Guardar borrador' }}</button>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';
import { api } from '../../services/api';
import { notify } from '../../composables/useToast';
import type { JournalEntry, JournalEntryLine } from '../../types';
import PageHeader from '../../components/PageHeader.vue';
import StatusBadge from '../../components/StatusBadge.vue';
import AccountSelect from '../../components/accounting/AccountSelect.vue';

type FormLine = { account_id: number | null; description: string; debit: number; credit: number };

const route = useRoute();
const view = ref<'list' | 'form'>('list');
const loading = ref(false);
const saving = ref(false);
const entries = ref<JournalEntry[]>([]);
const selected = ref<JournalEntry | null>(null);
const formError = ref('');
const filters = reactive({ status: '', from: '', to: '' });
const form = reactive({ id: null as number | null, date: new Date().toISOString().slice(0, 10), description: '', lines: [] as FormLine[] });

const totalDebit = computed(() => form.lines.reduce((sum, line) => sum + Number(line.debit || 0), 0));
const totalCredit = computed(() => form.lines.reduce((sum, line) => sum + Number(line.credit || 0), 0));
const balanced = computed(() => form.lines.length >= 2 && Math.abs(totalDebit.value - totalCredit.value) < 0.01);

onMounted(async () => {
  await loadEntries();
  const entryId = Number(route.query.entry);
  if (entryId > 0) await viewEntry({ id: entryId } as JournalEntry);
});

async function loadEntries() {
  loading.value = true;
  try {
    const params = new URLSearchParams();
    if (filters.status) params.set('status', filters.status);
    if (filters.from) params.set('from', filters.from);
    if (filters.to) params.set('to', filters.to);
    const suffix = params.toString() ? `?${params.toString()}` : '';
    entries.value = await api.get(`/accounting/journal-entries${suffix}`) as JournalEntry[];
  } catch (error: any) {
    notify(error.message || 'No se pudieron cargar los asientos', 'error');
  } finally {
    loading.value = false;
  }
}

function money(value: number) {
  return Number(value || 0).toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatDate(value: string) {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('es-DO');
}

function emptyLine(): FormLine {
  return { account_id: null, description: '', debit: 0, credit: 0 };
}

function createNew() {
  form.id = null;
  form.date = new Date().toISOString().slice(0, 10);
  form.description = '';
  form.lines = [emptyLine(), emptyLine()];
  formError.value = '';
  view.value = 'form';
}

function cancelForm() {
  view.value = 'list';
  formError.value = '';
  loadEntries();
}

function addLine() {
  form.lines.push(emptyLine());
}

function removeLine(index: number) {
  form.lines.splice(index, 1);
}

async function handleSave() {
  if (!form.date) {
    formError.value = 'La fecha es obligatoria.';
    notify(formError.value, 'warning');
    return;
  }
  if (!balanced.value) {
    formError.value = 'El asiento debe cuadrar antes de guardarlo.';
    notify(formError.value, 'warning');
    return;
  }
  saving.value = true;
  try {
    const lines: JournalEntryLine[] = form.lines.map((line) => ({
      account_id: Number(line.account_id || 0),
      description: line.description,
      debit: Number(line.debit || 0),
      credit: Number(line.credit || 0)
    }));
    await api.post('/accounting/journal-entries', {
      date: form.date,
      description: form.description,
      status: 'Borrador',
      lines
    });
    notify('Borrador guardado', 'success');
    cancelForm();
  } catch (error: any) {
    formError.value = error.message || 'No se pudo guardar el asiento';
    notify(formError.value, 'error');
  } finally {
    saving.value = false;
  }
}

async function viewEntry(entry: JournalEntry) {
  try {
    selected.value = await api.get(`/accounting/journal-entries/${entry.id}`) as JournalEntry;
  } catch (error: any) {
    notify(error.message || 'No se pudo cargar el asiento', 'error');
  }
}

async function postEntry(entry: JournalEntry) {
  try {
    await api.post(`/accounting/journal-entries/${entry.id}/post`, {});
    notify(`Asiento ${entry.entry_number} contabilizado`, 'success');
    await loadEntries();
  } catch (error: any) {
    notify(error.message || 'No se pudo contabilizar el asiento', 'error');
  }
}

async function voidEntry(entry: JournalEntry) {
  const reason = window.prompt('Motivo de anulación');
  if (!reason || reason.trim().length < 4) {
    notify('El motivo de anulación debe tener al menos 4 caracteres', 'warning');
    return;
  }
  try {
    await api.post(`/accounting/journal-entries/${entry.id}/void`, { reason: reason.trim() });
    notify(`Asiento ${entry.entry_number} anulado y reversado`, 'success');
    await loadEntries();
  } catch (error: any) {
    notify(error.message || 'No se pudo anular el asiento', 'error');
  }
}
</script>
