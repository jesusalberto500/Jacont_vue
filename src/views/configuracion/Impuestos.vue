<template>
  <div>
    <PageHeader
      eyebrow="Configuración"
      title="Impuestos"
      subtitle="Administra los tipos de impuestos disponibles para compras y facturas."
    >
      <template #actions>
        <button type="button" class="btn btn-accent" :disabled="editingId === -1" @click="startCreate">+ Nuevo impuesto</button>
      </template>
    </PageHeader>

    <section class="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div class="stat-card">
        <div>
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Impuestos</p>
          <p class="mt-1 text-2xl font-bold text-[#273e50]">{{ items.length }}</p>
        </div>
        <span class="rounded-lg bg-cyan-50 p-2 text-cyan-600">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h14a2 2 0 012 2v14a2 2 0 01-2 2z" />
          </svg>
        </span>
      </div>
      <div class="stat-card">
        <div>
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Activos</p>
          <p class="mt-1 text-2xl font-bold text-[#273e50]">{{ activeCount }}</p>
        </div>
        <span class="rounded-lg bg-emerald-50 p-2 text-emerald-600">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </span>
      </div>
      <div class="stat-card">
        <div>
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Porcentaje mayor</p>
          <p class="mt-1 text-2xl font-bold text-[#273e50]">{{ formatRate(maxRate) }}</p>
        </div>
        <span class="rounded-lg bg-blue-50 p-2 text-blue-600">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 20l10-16M9 8h.01M15 16h.01" />
          </svg>
        </span>
      </div>
    </section>

    <p v-if="error" class="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{{ error }}</p>

    <section class="card overflow-hidden">
      <div class="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div class="relative w-full sm:max-w-sm">
          <svg xmlns="http://www.w3.org/2000/svg" class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input v-model="search" type="search" class="input pl-9" placeholder="Buscar por código o nombre…" />
        </div>
        <p class="text-xs font-medium text-slate-400">{{ filteredItems.length }} impuesto(s)</p>
      </div>
      <div class="overflow-x-auto">
        <table class="table-base min-w-[760px]">
          <thead>
            <tr>
              <th>Código</th>
              <th>Nombre</th>
              <th class="text-right">Porcentaje</th>
              <th>Estado</th>
              <th class="text-right">Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in filteredItems" :key="item.id" :class="editingId === item.id ? 'bg-cyan-50/40' : ''">
              <td>
                <input
                  v-if="editingId === item.id"
                  v-model="draft.code"
                  type="text"
                  class="input uppercase"
                  @keydown.enter.prevent="saveDraft"
                  @keydown.esc="cancelEdit"
                />
                <span v-else class="font-semibold text-slate-800">{{ item.code }}</span>
              </td>
              <td>
                <input
                  v-if="editingId === item.id"
                  v-model="draft.name"
                  type="text"
                  class="input"
                  @keydown.enter.prevent="saveDraft"
                  @keydown.esc="cancelEdit"
                />
                <span v-else class="font-medium text-[#273e50]">{{ item.name }}</span>
              </td>
              <td>
                <div v-if="editingId === item.id">
                  <input
                    v-model.number="draft.rate"
                    type="number"
                    min="0"
                    max="100"
                    step="0.0001"
                    class="input text-right"
                    @keydown.enter.prevent="saveDraft"
                    @keydown.esc="cancelEdit"
                  />
                  <span class="mt-1 block text-[10px] text-slate-400">{{ formatRate(Number(draft.rate)) }}</span>
                </div>
                <span v-else class="block text-right font-semibold text-slate-700">{{ formatRate(item.rate) }}</span>
              </td>
              <td>
                <select
                  v-if="editingId === item.id"
                  v-model="draft.active"
                  class="select"
                  @keydown.enter.prevent="saveDraft"
                  @keydown.esc="cancelEdit"
                >
                  <option :value="true">Activo</option>
                  <option :value="false">Inactivo</option>
                </select>
                <StatusBadge v-else :status="Number(item.is_active) === 1 ? 'Activo' : 'Inactivo'" />
              </td>
              <td>
                <div class="flex justify-end gap-1">
                  <template v-if="editingId === item.id">
                    <button type="button" class="btn btn-ghost btn-sm !text-emerald-600" :disabled="saving" @click="saveDraft">{{ saving ? '…' : 'Guardar' }}</button>
                    <button type="button" class="btn btn-ghost btn-sm" @click="cancelEdit">Cancelar</button>
                  </template>
                  <template v-else>
                    <button type="button" class="btn btn-ghost btn-sm" @click="startEdit(item)">Editar</button>
                    <button
                      type="button"
                      class="btn btn-ghost btn-sm"
                      :class="Number(item.is_active) === 1 ? '!text-amber-600 hover:!bg-amber-50' : '!text-emerald-600 hover:!bg-emerald-50'"
                      @click="toggleStatus(item)"
                    >
                      {{ Number(item.is_active) === 1 ? 'Desactivar' : 'Activar' }}
                    </button>
                    <button type="button" class="btn btn-ghost btn-sm !text-red-500 hover:!bg-red-50" @click="removeTax(item)">Eliminar</button>
                  </template>
                </div>
              </td>
            </tr>

            <tr v-if="editingId === -1" class="bg-cyan-50/40">
              <td>
                <input v-model="draft.code" type="text" class="input uppercase" placeholder="Ej. ITBIS18" @keydown.enter.prevent="saveDraft" @keydown.esc="cancelEdit" />
              </td>
              <td>
                <input v-model="draft.name" type="text" class="input" placeholder="Ej. ITBIS 18%" @keydown.enter.prevent="saveDraft" @keydown.esc="cancelEdit" />
              </td>
              <td>
                <input v-model.number="draft.rate" type="number" min="0" max="100" step="0.0001" class="input text-right" @keydown.enter.prevent="saveDraft" @keydown.esc="cancelEdit" />
                <span class="mt-1 block text-[10px] text-slate-400">{{ formatRate(Number(draft.rate)) }}</span>
              </td>
              <td>
                <select v-model="draft.active" class="select" @keydown.enter.prevent="saveDraft" @keydown.esc="cancelEdit">
                  <option :value="true">Activo</option>
                  <option :value="false">Inactivo</option>
                </select>
              </td>
              <td>
                <div class="flex justify-end gap-1">
                  <button type="button" class="btn btn-ghost btn-sm !text-emerald-600" :disabled="saving" @click="saveDraft">{{ saving ? '…' : 'Guardar' }}</button>
                  <button type="button" class="btn btn-ghost btn-sm" @click="cancelEdit">Cancelar</button>
                </div>
              </td>
            </tr>

            <tr v-if="loading">
              <td colspan="5" class="empty-row">Cargando impuestos…</td>
            </tr>
            <tr v-else-if="items.length === 0 && editingId !== -1">
              <td colspan="5" class="p-0">
                <EmptyState title="No hay impuestos" description="Crea el primer impuesto para utilizarlo en compras." action-label="Nuevo impuesto" @action="startCreate" />
              </td>
            </tr>
            <tr v-else-if="filteredItems.length === 0 && editingId !== -1">
              <td colspan="5" class="empty-row">No se encontraron impuestos para “{{ search }}”.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { api } from '../../services/api';
import { notify } from '../../composables/useToast';
import type { Tax } from '../../types';
import PageHeader from '../../components/PageHeader.vue';
import EmptyState from '../../components/EmptyState.vue';
import StatusBadge from '../../components/StatusBadge.vue';

interface TaxDraft {
  id: number | null;
  code: string;
  name: string;
  rate: number | '';
  active: boolean;
}

const saving = ref(false);
const loading = ref(false);
const error = ref('');
const search = ref('');
const items = ref<Tax[]>([]);
const editingId = ref<number | null>(null);
const draft = ref<TaxDraft>(emptyDraft());

function emptyDraft(): TaxDraft {
  return {
    id: null,
    code: '',
    name: '',
    rate: 0,
    active: true
  };
}

const filteredItems = computed(() => {
  const term = search.value.trim().toLowerCase();
  if (!term) return items.value;
  return items.value.filter((item) => `${item.code} ${item.name}`.toLowerCase().includes(term));
});

const activeCount = computed(() => items.value.filter((item) => Number(item.is_active) === 1).length);
const maxRate = computed(() => items.value.reduce((max, item) => Math.max(max, Number(item.rate || 0)), 0));

onMounted(loadItems);

async function loadItems() {
  loading.value = true;
  error.value = '';
  try {
    items.value = await api.get<Tax[]>('/taxes?include_inactive=1') ?? [];
  } catch (err: any) {
    error.value = err.message || 'No se pudieron cargar los impuestos';
    notify(error.value, 'error');
  } finally {
    loading.value = false;
  }
}

function startCreate() {
  editingId.value = -1;
  draft.value = emptyDraft();
  error.value = '';
}

function startEdit(tax: Tax) {
  editingId.value = tax.id;
  draft.value = {
    id: tax.id,
    code: tax.code,
    name: tax.name,
    rate: Number(tax.rate),
    active: Number(tax.is_active) === 1
  };
  error.value = '';
}

function cancelEdit() {
  editingId.value = null;
  error.value = '';
}

async function saveDraft() {
  const code = draft.value.code.trim().toUpperCase();
  const name = draft.value.name.trim();
  const rate = Number(draft.value.rate);

  if (!code || !name) {
    error.value = 'El código y el nombre son obligatorios.';
    notify(error.value, 'warning');
    return;
  }
  if (draft.value.rate === '' || !Number.isFinite(rate) || rate < 0 || rate > 100) {
    error.value = 'El porcentaje debe estar entre 0 y 100.';
    notify(error.value, 'warning');
    return;
  }
  const duplicate = items.value.find((tax) => String(tax.code).toUpperCase() === code && tax.id !== draft.value.id);
  if (duplicate) {
    error.value = `Ya existe un impuesto con el código "${code}".`;
    notify(error.value, 'warning');
    return;
  }

  saving.value = true;
  error.value = '';
  try {
    const payload = {
      code,
      name,
      rate,
      is_active: draft.value.active
    };
    if (draft.value.id) {
      await api.put(`/taxes/${draft.value.id}`, payload);
      notify('Impuesto actualizado correctamente.');
    } else {
      await api.post('/taxes', payload);
      notify('Impuesto creado correctamente.');
    }
    await loadItems();
    editingId.value = null;
  } catch (err: any) {
    error.value = err.message || 'No se pudo guardar el impuesto.';
    notify(error.value, 'error');
  } finally {
    saving.value = false;
  }
}

async function toggleStatus(item: Tax) {
  const active = Number(item.is_active) !== 1;
  error.value = '';
  try {
    await api.put(`/taxes/${item.id}`, {
      code: item.code,
      name: item.name,
      rate: item.rate,
      is_active: active
    });
    notify(active ? 'Impuesto activado correctamente.' : 'Impuesto desactivado; permanece visible en configuración.');
    await loadItems();
  } catch (err: any) {
    error.value = err.message || 'No se pudo cambiar el estado del impuesto';
    notify(error.value, 'error');
  }
}

async function removeTax(item: Tax) {
  if (!window.confirm(`¿Eliminar el impuesto "${item.code} - ${item.name}"? El registro se ocultará y dejará de mostrarse.`)) return;
  error.value = '';
  try {
    await api.delete(`/taxes/${item.id}`);
    notify('Impuesto ocultado; ya no se muestra.', 'warning');
    if (editingId.value === item.id) editingId.value = null;
    await loadItems();
  } catch (err: any) {
    error.value = err.message || 'No se pudo ocultar el impuesto';
    notify(error.value, 'error');
  }
}

function formatRate(value: number) {
  return `${Number(value || 0).toLocaleString('es-DO', { maximumFractionDigits: 4 })}%`;
}
</script>
