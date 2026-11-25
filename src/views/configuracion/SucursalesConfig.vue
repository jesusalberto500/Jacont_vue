<template>
  <div>
    <PageHeader
      eyebrow="Configuración"
      title="Sucursales"
      subtitle="Unidades que emiten comprobantes y mantienen secuencias NCF propias."
    >
      <template #actions>
        <button type="button" class="btn btn-accent" @click="openCreate">+ Nueva sucursal</button>
      </template>
    </PageHeader>

    <section class="card overflow-hidden">
      <div class="overflow-x-auto">
        <table class="table-base min-w-[760px]">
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
            <tr v-if="loading">
              <td colspan="6" class="empty-row">Cargando sucursales…</td>
            </tr>
            <tr v-else-if="!branches.length">
              <td colspan="6" class="empty-row">No hay sucursales registradas.</td>
            </tr>
            <template v-else>
              <tr v-for="branch in branches" :key="branch.id">
                <td class="font-semibold text-slate-800">{{ branch.code }}</td>
                <td class="font-medium text-[#273e50]">{{ branch.name }}</td>
                <td>{{ branch.rnc || '—' }}</td>
                <td class="max-w-[280px] truncate text-sm text-slate-500">{{ branch.address || '—' }}</td>
                <td><StatusBadge :status="Number(branch.is_active) === 1 ? 'Activo' : 'Inactivo'" /></td>
                <td>
                  <div class="flex justify-end gap-1">
                    <button type="button" class="btn btn-ghost btn-sm" @click="editBranch(branch)">Editar</button>
                    <button type="button" class="btn btn-ghost btn-sm !text-red-500 hover:!bg-red-50" @click="deleteBranch(branch)">Eliminar</button>
                  </div>
                </td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>
    </section>

    <div v-if="showForm" class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4" @click.self="closeForm">
      <form class="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl" @submit.prevent="handleSave">
        <h2 class="text-lg font-bold text-[#273e50]">{{ form.id ? 'Editar sucursal' : 'Nueva sucursal' }}</h2>
        <p class="mt-1 text-xs text-slate-400">El código se usa para identificar las secuencias de comprobantes.</p>
        <div class="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label class="label" for="branch-code">Código</label>
            <input id="branch-code" v-model="form.code" type="text" class="input uppercase" placeholder="SUC01" required />
          </div>
          <div>
            <label class="label" for="branch-name">Nombre</label>
            <input id="branch-name" v-model="form.name" type="text" class="input" placeholder="Sucursal principal" required />
          </div>
          <div>
            <label class="label" for="branch-rnc">RNC</label>
            <input id="branch-rnc" v-model="form.rnc" type="text" class="input" />
          </div>
          <div>
            <label class="label" for="branch-active">Estado</label>
            <select id="branch-active" v-model="form.active" class="select">
              <option :value="true">Activa</option>
              <option :value="false">Inactiva</option>
            </select>
          </div>
          <div class="sm:col-span-2">
            <label class="label" for="branch-address">Dirección</label>
            <textarea id="branch-address" v-model="form.address" class="input min-h-[80px]" />
          </div>
        </div>
        <p v-if="formError" class="mt-3 text-sm font-medium text-red-600">{{ formError }}</p>
        <div class="mt-5 flex justify-end gap-2 border-t border-slate-200 pt-4">
          <button type="button" class="btn btn-secondary" @click="closeForm">Cancelar</button>
          <button type="submit" class="btn btn-primary" :disabled="saving">{{ saving ? 'Guardando…' : 'Guardar sucursal' }}</button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { api } from '../../services/api';
import { notify } from '../../composables/useToast';
import type { Branch } from '../../types';
import PageHeader from '../../components/PageHeader.vue';
import StatusBadge from '../../components/StatusBadge.vue';

const loading = ref(false);
const saving = ref(false);
const showForm = ref(false);
const formError = ref('');
const branches = ref<Branch[]>([]);
const form = ref(emptyForm());

function emptyForm() {
  return {
    id: null as number | null,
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
  try {
    branches.value = await api.get('/branches') as Branch[];
  } catch (error: any) {
    notify(error.message || 'No se pudieron cargar las sucursales', 'error');
  } finally {
    loading.value = false;
  }
}

function openCreate() {
  form.value = emptyForm();
  formError.value = '';
  showForm.value = true;
}

function editBranch(branch: Branch) {
  form.value = {
    id: branch.id,
    code: branch.code,
    name: branch.name,
    rnc: branch.rnc || '',
    address: branch.address || '',
    active: Number(branch.is_active) === 1
  };
  formError.value = '';
  showForm.value = true;
}

function closeForm() {
  showForm.value = false;
  formError.value = '';
}

async function handleSave() {
  if (!form.value.code.trim() || !form.value.name.trim()) {
    formError.value = 'El código y el nombre son obligatorios.';
    return;
  }
  saving.value = true;
  formError.value = '';
  try {
    const payload = {
      code: form.value.code,
      name: form.value.name,
      rnc: form.value.rnc,
      address: form.value.address,
      is_active: form.value.active
    };
    if (form.value.id) {
      await api.put(`/branches/${form.value.id}`, payload);
      notify('Sucursal actualizada correctamente.');
    } else {
      await api.post('/branches', payload);
      notify('Sucursal creada correctamente.');
    }
    closeForm();
    await loadBranches();
  } catch (error: any) {
    formError.value = error.message || 'No se pudo guardar la sucursal.';
    notify(formError.value, 'error');
  } finally {
    saving.value = false;
  }
}

async function deleteBranch(branch: Branch) {
  if (!window.confirm(`¿Eliminar la sucursal "${branch.code} - ${branch.name}"?`)) return;
  try {
    await api.delete(`/branches/${branch.id}`);
    notify('Sucursal eliminada correctamente.');
    await loadBranches();
  } catch (error: any) {
    notify(error.message || 'No se pudo eliminar la sucursal', 'error');
  }
}
</script>
