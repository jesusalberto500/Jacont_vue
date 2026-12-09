<template>
  <div>
    <PageHeader
      eyebrow="Configuración"
      title="Sucursales"
      subtitle="Unidades que emiten comprobantes y mantienen secuencias NCF propias."
    >
      <template #actions>
        <button type="button" class="btn btn-accent" @click="startCreate">+ Nueva sucursal</button>
      </template>
    </PageHeader>

    <section class="card overflow-hidden">
      <div class="overflow-x-auto">
        <table class="table-base min-w-[860px]">
          <thead>
            <tr>
              <th>Código</th>
              <th>Nombre</th>
              <th>RNC</th>
              <th>Dirección</th>
              <th>Estado</th>
              <th class="text-right">Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="error">
              <td colspan="6" class="py-2 text-sm font-medium text-red-600">{{ error }}</td>
            </tr>

            <tr v-for="branch in branches" :key="branch.id" :class="editingId === branch.id ? 'bg-cyan-50/40' : ''">
              <td>
                <input
                  v-if="editingId === branch.id"
                  v-model="draft.code"
                  type="text"
                  class="input uppercase"
                  @keydown.enter.prevent="saveDraft"
                  @keydown.esc="cancelEdit"
                />
                <span v-else class="font-semibold text-slate-800">{{ branch.code }}</span>
              </td>
              <td>
                <input
                  v-if="editingId === branch.id"
                  v-model="draft.name"
                  type="text"
                  class="input"
                  @keydown.enter.prevent="saveDraft"
                  @keydown.esc="cancelEdit"
                />
                <span v-else class="font-medium text-[#273e50]">{{ branch.name }}</span>
              </td>
              <td>
                <input
                  v-if="editingId === branch.id"
                  v-model="draft.rnc"
                  type="text"
                  class="input"
                  @keydown.enter.prevent="saveDraft"
                  @keydown.esc="cancelEdit"
                />
                <span v-else>{{ branch.rnc || '—' }}</span>
              </td>
              <td>
                <input
                  v-if="editingId === branch.id"
                  v-model="draft.address"
                  type="text"
                  class="input"
                  @keydown.enter.prevent="saveDraft"
                  @keydown.esc="cancelEdit"
                />
                <span v-else class="block max-w-[280px] truncate text-sm text-slate-500">{{ branch.address || '—' }}</span>
              </td>
              <td>
                <select
                  v-if="editingId === branch.id"
                  v-model="draft.active"
                  class="select"
                  @keydown.enter.prevent="saveDraft"
                  @keydown.esc="cancelEdit"
                >
                  <option :value="true">Activa</option>
                  <option :value="false">Inactiva</option>
                </select>
                <StatusBadge v-else :status="Number(branch.is_active) === 1 ? 'Activo' : 'Inactivo'" />
              </td>
              <td>
                <div class="flex justify-end gap-1">
                  <template v-if="editingId === branch.id">
                    <button type="button" class="btn btn-ghost btn-sm !text-emerald-600" :disabled="saving" @click="saveDraft">{{ saving ? '…' : 'Guardar' }}</button>
                    <button type="button" class="btn btn-ghost btn-sm" @click="cancelEdit">Cancelar</button>
                  </template>
                  <template v-else>
                    <button type="button" class="btn btn-ghost btn-sm" @click="startEdit(branch)">Editar</button>
                    <button
                      type="button"
                      class="btn btn-ghost btn-sm"
                      :class="Number(branch.is_active) === 1 ? '!text-amber-600 hover:!bg-amber-50' : '!text-emerald-600 hover:!bg-emerald-50'"
                      @click="toggleStatus(branch)"
                    >
                      {{ Number(branch.is_active) === 1 ? 'Desactivar' : 'Activar' }}
                    </button>
                    <button type="button" class="btn btn-ghost btn-sm !text-red-500 hover:!bg-red-50" @click="removeBranch(branch)">Eliminar</button>
                  </template>
                </div>
              </td>
            </tr>

            <tr v-if="editingId === -1" class="bg-cyan-50/40">
              <td>
                <input v-model="draft.code" type="text" class="input uppercase" placeholder="SUC01" @keydown.enter.prevent="saveDraft" @keydown.esc="cancelEdit" />
              </td>
              <td>
                <input v-model="draft.name" type="text" class="input" placeholder="Sucursal principal" @keydown.enter.prevent="saveDraft" @keydown.esc="cancelEdit" />
              </td>
              <td>
                <input v-model="draft.rnc" type="text" class="input" @keydown.enter.prevent="saveDraft" @keydown.esc="cancelEdit" />
              </td>
              <td>
                <input v-model="draft.address" type="text" class="input" @keydown.enter.prevent="saveDraft" @keydown.esc="cancelEdit" />
              </td>
              <td>
                <select v-model="draft.active" class="select" @keydown.enter.prevent="saveDraft" @keydown.esc="cancelEdit">
                  <option :value="true">Activa</option>
                  <option :value="false">Inactiva</option>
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
              <td colspan="6" class="empty-row">Cargando sucursales…</td>
            </tr>
            <tr v-else-if="!branches.length && editingId !== -1">
              <td colspan="6" class="empty-row">No hay sucursales registradas.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { api } from '../../services/api';
import { notify } from '../../composables/useToast';
import type { Branch } from '../../types';
import PageHeader from '../../components/PageHeader.vue';
import StatusBadge from '../../components/StatusBadge.vue';

interface BranchDraft {
  id: number | null;
  code: string;
  name: string;
  rnc: string;
  address: string;
  active: boolean;
}

const loading = ref(false);
const saving = ref(false);
const error = ref('');
const branches = ref<Branch[]>([]);
const editingId = ref<number | null>(null);
const draft = ref<BranchDraft>(emptyDraft());

function emptyDraft(): BranchDraft {
  return {
    id: null,
    code: '',
    name: '',
    rnc: '',
    address: '',
    active: true
  };
}

onMounted(loadBranches);

async function loadBranches() {
  loading.value = true;
  error.value = '';
  try {
    branches.value = await api.get<Branch[]>('/branches?include_inactive=1') ?? [];
  } catch (error_: any) {
    error.value = error_.message || 'No se pudieron cargar las sucursales';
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

function startEdit(branch: Branch) {
  editingId.value = branch.id;
  draft.value = {
    id: branch.id,
    code: branch.code,
    name: branch.name,
    rnc: branch.rnc || '',
    address: branch.address || '',
    active: Number(branch.is_active) === 1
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
  const duplicate = branches.value.find((branch) => branch.code.toUpperCase() === code && branch.id !== draft.value.id);
  if (duplicate) {
    error.value = `Ya existe una sucursal con el código "${code}".`;
    notify(error.value, 'warning');
    return;
  }

  saving.value = true;
  error.value = '';
  try {
    const payload = {
      code,
      name,
      rnc: draft.value.rnc.trim(),
      address: draft.value.address.trim(),
      is_active: draft.value.active
    };
    if (draft.value.id) {
      await api.put(`/branches/${draft.value.id}`, payload);
      notify('Sucursal actualizada correctamente.');
    } else {
      await api.post('/branches', payload);
      notify('Sucursal creada correctamente.');
    }
    editingId.value = null;
    await loadBranches();
  } catch (error_: any) {
    error.value = error_.message || 'No se pudo guardar la sucursal.';
    notify(error.value, 'error');
  } finally {
    saving.value = false;
  }
}

async function toggleStatus(branch: Branch) {
  const active = Number(branch.is_active) !== 1;
  error.value = '';
  try {
    await api.put(`/branches/${branch.id}`, {
      code: branch.code,
      name: branch.name,
      rnc: branch.rnc,
      address: branch.address,
      is_active: active
    });
    notify(active ? 'Sucursal activada correctamente.' : 'Sucursal desactivada; permanece visible en configuración.');
    await loadBranches();
  } catch (error_: any) {
    error.value = error_.message || 'No se pudo cambiar el estado de la sucursal';
    notify(error.value, 'error');
  }
}

async function removeBranch(branch: Branch) {
  if (!window.confirm(`¿Eliminar la sucursal "${branch.code} - ${branch.name}"? El registro se ocultará y dejará de mostrarse.`)) return;
  error.value = '';
  try {
    await api.delete(`/branches/${branch.id}`);
    notify('Sucursal ocultada; ya no se muestra.', 'warning');
    if (editingId.value === branch.id) editingId.value = null;
    await loadBranches();
  } catch (error_: any) {
    error.value = error_.message || 'No se pudo ocultar la sucursal';
    notify(error.value, 'error');
  }
}
</script>
