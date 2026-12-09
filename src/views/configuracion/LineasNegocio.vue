<template>
  <div>
    <PageHeader
      eyebrow="Configuración"
      title="Líneas de negocio"
      subtitle="Administra la dimensión de línea de negocio que se asigna a los artículos."
    >
      <template #actions>
        <button type="button" class="btn btn-accent" :disabled="editingId === -1" @click="startCreate">+ Nueva línea</button>
      </template>
    </PageHeader>

    <p v-if="error" class="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{{ error }}</p>

    <section class="card overflow-hidden">
      <div class="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div class="relative w-full sm:max-w-sm">
          <svg xmlns="http://www.w3.org/2000/svg" class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input v-model="search" type="search" class="input pl-9" placeholder="Buscar por código o nombre…" />
        </div>
        <p class="text-xs font-medium text-slate-400">{{ filteredItems.length }} línea(s) de negocio</p>
      </div>
      <div class="overflow-x-auto">
        <table class="table-base min-w-[760px]">
          <thead>
            <tr>
              <th>Código</th>
              <th>Nombre</th>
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
                    <button type="button" class="btn btn-ghost btn-sm !text-red-500 hover:!bg-red-50" @click="removeItem(item)">Eliminar</button>
                  </template>
                </div>
              </td>
            </tr>

            <tr v-if="editingId === -1" class="bg-cyan-50/40">
              <td>
                <input v-model="draft.code" type="text" class="input uppercase" placeholder="Ej. LN-001" @keydown.enter.prevent="saveDraft" @keydown.esc="cancelEdit" />
              </td>
              <td>
                <input v-model="draft.name" type="text" class="input" placeholder="Ej. Retail" @keydown.enter.prevent="saveDraft" @keydown.esc="cancelEdit" />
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
              <td colspan="4" class="empty-row">Cargando líneas de negocio…</td>
            </tr>
            <tr v-else-if="items.length === 0 && editingId !== -1">
              <td colspan="4" class="p-0">
                <EmptyState title="No hay líneas de negocio" description="Crea la primera línea para clasificar los artículos." action-label="Nueva línea" @action="startCreate" />
              </td>
            </tr>
            <tr v-else-if="filteredItems.length === 0 && editingId !== -1">
              <td colspan="4" class="empty-row">No se encontraron líneas de negocio para “{{ search }}”.</td>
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
import type { BusinessLine } from '../../types';
import PageHeader from '../../components/PageHeader.vue';
import EmptyState from '../../components/EmptyState.vue';
import StatusBadge from '../../components/StatusBadge.vue';

interface BusinessLineDraft {
  id: number | null;
  code: string;
  name: string;
  active: boolean;
}

const saving = ref(false);
const loading = ref(false);
const error = ref('');
const search = ref('');
const items = ref<BusinessLine[]>([]);
const editingId = ref<number | null>(null);
const draft = ref<BusinessLineDraft>(emptyDraft());

function emptyDraft(): BusinessLineDraft {
  return {
    id: null,
    code: '',
    name: '',
    active: true
  };
}

const filteredItems = computed(() => {
  const term = search.value.trim().toLowerCase();
  if (!term) return items.value;
  return items.value.filter((item) => `${item.code} ${item.name}`.toLowerCase().includes(term));
});

onMounted(loadItems);

async function loadItems() {
  loading.value = true;
  error.value = '';
  try {
    items.value = await api.get<BusinessLine[]>('/business-lines?include_inactive=1') ?? [];
  } catch (err: any) {
    error.value = err.message || 'No se pudieron cargar las líneas de negocio';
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

function startEdit(item: BusinessLine) {
  editingId.value = item.id;
  draft.value = {
    id: item.id,
    code: item.code,
    name: item.name,
    active: Number(item.is_active) === 1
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

  if (!code || !name) {
    error.value = 'El código y el nombre son obligatorios.';
    notify(error.value, 'warning');
    return;
  }
  const duplicate = items.value.find((item) => String(item.code).toUpperCase() === code && item.id !== draft.value.id);
  if (duplicate) {
    error.value = `Ya existe una línea de negocio con el código "${code}".`;
    notify(error.value, 'warning');
    return;
  }

  saving.value = true;
  error.value = '';
  try {
    const payload = {
      code,
      name,
      is_active: draft.value.active
    };
    if (draft.value.id) {
      await api.put(`/business-lines/${draft.value.id}`, payload);
      notify('Línea de negocio actualizada correctamente.');
    } else {
      await api.post('/business-lines', payload);
      notify('Línea de negocio creada correctamente.');
    }
    await loadItems();
    editingId.value = null;
  } catch (err: any) {
    error.value = err.message || 'No se pudo guardar la línea de negocio.';
    notify(error.value, 'error');
  } finally {
    saving.value = false;
  }
}

async function toggleStatus(item: BusinessLine) {
  const active = Number(item.is_active) !== 1;
  error.value = '';
  try {
    await api.put(`/business-lines/${item.id}`, {
      code: item.code,
      name: item.name,
      is_active: active
    });
    notify(active ? 'Línea de negocio activada correctamente.' : 'Línea de negocio desactivada; permanece visible en configuración.');
    await loadItems();
  } catch (err: any) {
    error.value = err.message || 'No se pudo cambiar el estado de la línea de negocio';
    notify(error.value, 'error');
  }
}

async function removeItem(item: BusinessLine) {
  if (!window.confirm(`¿Eliminar la línea de negocio "${item.code} - ${item.name}"? El registro se ocultará y dejará de mostrarse.`)) return;
  error.value = '';
  try {
    await api.delete(`/business-lines/${item.id}`);
    notify('Línea de negocio ocultada; ya no se muestra.', 'warning');
    if (editingId.value === item.id) editingId.value = null;
    await loadItems();
  } catch (err: any) {
    error.value = err.message || 'No se pudo ocultar la línea de negocio';
    notify(error.value, 'error');
  }
}
</script>
