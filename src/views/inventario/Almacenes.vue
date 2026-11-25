<template>
  <div>
    <PageHeader
      eyebrow="Inventario"
      title="Almacenes"
      subtitle="Catálogo de ubicaciones donde se controla el stock y el costo promedio ponderado."
    >
      <template #actions>
        <button type="button" class="btn btn-accent" @click="openCreate">Nuevo almacén</button>
      </template>
    </PageHeader>

    <section v-if="showForm" class="card card-padded mb-5">
      <div class="flex items-center justify-between">
        <h2 class="section-title">{{ editingId ? 'Editar almacén' : 'Nuevo almacén' }}</h2>
        <button type="button" class="btn btn-ghost btn-sm" @click="closeForm">Cancelar</button>
      </div>
      <div class="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div>
          <label class="label" for="warehouse-code">Código</label>
          <input id="warehouse-code" v-model="form.code" type="text" class="input" placeholder="ALM03" />
        </div>
        <div>
          <label class="label" for="warehouse-name">Nombre</label>
          <input id="warehouse-name" v-model="form.name" type="text" class="input" placeholder="Sucursal Norte" />
        </div>
        <div class="md:col-span-2">
          <label class="label" for="warehouse-address">Dirección</label>
          <input id="warehouse-address" v-model="form.address" type="text" class="input" placeholder="Dirección del almacén" />
        </div>
        <label class="flex items-center gap-2 text-sm font-medium text-slate-600">
          <input v-model="form.isActive" type="checkbox" class="h-4 w-4 rounded border-slate-300" />
          Activo
        </label>
        <label class="flex items-center gap-2 text-sm font-medium text-slate-600">
          <input v-model="form.isDefault" type="checkbox" class="h-4 w-4 rounded border-slate-300" />
          Predeterminado
        </label>
      </div>
      <div v-if="formError" class="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
        {{ formError }}
      </div>
      <div class="mt-4 flex justify-end gap-2">
        <button type="button" class="btn btn-secondary" @click="closeForm">Cancelar</button>
        <button type="button" class="btn btn-primary" :disabled="saving" @click="saveWarehouse">
          {{ saving ? 'Guardando…' : 'Guardar almacén' }}
        </button>
      </div>
    </section>

    <section class="card">
      <div class="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 class="section-title">Almacenes registrados</h2>
          <p class="mt-1 text-xs text-slate-400">{{ warehouses.length }} almacén(es) configurado(s).</p>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" :disabled="loading" @click="loadWarehouses">Recargar</button>
      </div>

      <div class="overflow-x-auto">
        <table class="table-base min-w-[760px]">
          <thead>
            <tr>
              <th>Código</th>
              <th>Nombre</th>
              <th>Dirección</th>
              <th class="text-right">Artículos</th>
              <th class="text-right">Stock</th>
              <th class="text-right">Valor</th>
              <th>Estado</th>
              <th class="text-right">Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td colspan="8" class="empty-row">Cargando almacenes…</td>
            </tr>
            <tr v-else-if="!warehouses.length">
              <td colspan="8" class="p-0">
                <EmptyState
                  title="No hay almacenes"
                  description="Crea el primer almacén para poder recibir mercancía e inicializar inventario."
                  action-label="Nuevo almacén"
                  @action="openCreate"
                />
              </td>
            </tr>
            <template v-else>
              <tr v-for="warehouse in warehouses" :key="warehouse.id">
                <td class="font-bold text-[#273e50]">{{ warehouse.code }}</td>
                <td>
                  <span class="font-medium text-slate-800">{{ warehouse.name }}</span>
                  <span v-if="warehouse.is_default" class="ml-2 rounded-md bg-cyan-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#008c7e]">Predeterminado</span>
                </td>
                <td>{{ warehouse.address || '—' }}</td>
                <td class="text-right">{{ warehouse.article_count ?? 0 }}</td>
                <td class="text-right">{{ formatQty(warehouse.stock) }}</td>
                <td class="text-right font-semibold text-slate-800">{{ money(warehouse.stock_value) }}</td>
                <td>
                  <span class="badge" :class="warehouse.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'">
                    {{ warehouse.is_active ? 'Activo' : 'Inactivo' }}
                  </span>
                </td>
                <td>
                  <div class="flex justify-end gap-1">
                    <button type="button" class="btn btn-ghost btn-sm" @click="openEdit(warehouse)">Editar</button>
                    <button type="button" class="btn btn-ghost btn-sm !text-red-600" :disabled="Boolean(warehouse.is_default)" @click="removeWarehouse(warehouse)">Eliminar</button>
                  </div>
                </td>
              </tr>
            </template>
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
import type { Warehouse } from '../../types';
import PageHeader from '../../components/PageHeader.vue';
import EmptyState from '../../components/EmptyState.vue';

const warehouses = ref<Warehouse[]>([]);
const loading = ref(false);
const saving = ref(false);
const showForm = ref(false);
const editingId = ref<number | null>(null);
const formError = ref('');
const form = ref(emptyForm());

function emptyForm() {
  return {
    code: '',
    name: '',
    address: '',
    isActive: true,
    isDefault: false
  };
}

async function loadWarehouses() {
  loading.value = true;
  try {
    warehouses.value = await api.get('/warehouses') as Warehouse[];
  } catch (error: any) {
    notify(error.message || 'No se pudieron cargar los almacenes', 'error');
  } finally {
    loading.value = false;
  }
}

function openCreate() {
  editingId.value = null;
  form.value = emptyForm();
  formError.value = '';
  showForm.value = true;
}

function openEdit(warehouse: Warehouse) {
  editingId.value = warehouse.id;
  form.value = {
    code: warehouse.code,
    name: warehouse.name,
    address: warehouse.address || '',
    isActive: Boolean(warehouse.is_active),
    isDefault: Boolean(warehouse.is_default)
  };
  formError.value = '';
  showForm.value = true;
}

function closeForm() {
  showForm.value = false;
  formError.value = '';
}

async function saveWarehouse() {
  formError.value = '';
  if (!form.value.code.trim()) {
    formError.value = 'El código es obligatorio';
    return;
  }
  if (!form.value.name.trim()) {
    formError.value = 'El nombre es obligatorio';
    return;
  }
  saving.value = true;
  try {
    const payload = {
      code: form.value.code.trim(),
      name: form.value.name.trim(),
      address: form.value.address.trim(),
      is_active: form.value.isActive ? 1 : 0,
      is_default: form.value.isDefault ? 1 : 0
    };
    if (editingId.value) {
      await api.put(`/warehouses/${editingId.value}`, payload);
      notify('Almacén actualizado correctamente.');
    } else {
      await api.post('/warehouses', payload);
      notify('Almacén creado correctamente.');
    }
    closeForm();
    await loadWarehouses();
  } catch (error: any) {
    formError.value = error.message || 'No se pudo guardar el almacén';
    notify(formError.value, 'error');
  } finally {
    saving.value = false;
  }
}

async function removeWarehouse(warehouse: Warehouse) {
  if (!window.confirm(`¿Eliminar el almacén ${warehouse.code} - ${warehouse.name}?`)) return;
  try {
    await api.delete(`/warehouses/${warehouse.id}`);
    notify('Almacén eliminado correctamente.');
    await loadWarehouses();
  } catch (error: any) {
    notify(error.message || 'No se pudo eliminar el almacén', 'error');
  }
}

function money(value: any) {
  return `$${Number(value || 0).toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatQty(value: any) {
  return Number(value || 0).toLocaleString('es-DO', { maximumFractionDigits: 4 });
}

onMounted(loadWarehouses);
</script>
