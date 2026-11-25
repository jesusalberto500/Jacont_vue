<template>
  <div>
    <PageHeader
      eyebrow="Configuración"
      :title="view === 'list' ? 'Impuestos' : form.id ? 'Editar impuesto' : 'Nuevo impuesto'"
      :subtitle="view === 'list' ? 'Administra los tipos de impuestos disponibles para compras y facturas.' : 'Define el código, nombre y porcentaje del impuesto.'"
    >
      <template #actions>
        <button v-if="view === 'list'" type="button" class="btn btn-accent" @click="createNew">+ Nuevo impuesto</button>
        <template v-else>
          <button type="button" class="btn btn-secondary" @click="backToList">Cancelar</button>
          <button type="submit" form="tax-form" class="btn btn-primary" :disabled="saving">{{ saving ? 'Guardando…' : 'Guardar impuesto' }}</button>
        </template>
      </template>
    </PageHeader>

    <template v-if="view === 'list'">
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
              <tr v-if="loading">
                <td colspan="5" class="empty-row">Cargando impuestos…</td>
              </tr>
              <tr v-else-if="!filteredItems.length">
                <td colspan="5" class="p-0">
                  <EmptyState title="No hay impuestos" description="Crea el primer impuesto para utilizarlo en compras." action-label="Nuevo impuesto" @action="createNew" />
                </td>
              </tr>
              <template v-else>
                <tr v-for="item in filteredItems" :key="item.id">
                  <td class="font-semibold text-slate-800">{{ item.code }}</td>
                  <td class="font-medium text-[#273e50]">{{ item.name }}</td>
                  <td class="text-right font-semibold text-slate-700">{{ formatRate(item.rate) }}</td>
                  <td><StatusBadge :status="Number(item.is_active) === 1 ? 'Activo' : 'Inactivo'" /></td>
                  <td>
                    <div class="flex justify-end gap-1">
                      <button type="button" class="btn btn-ghost btn-sm" @click="editTax(item)">Editar</button>
                      <button type="button" class="btn btn-ghost btn-sm !text-red-500 hover:!bg-red-50" @click="deleteTax(item)">Eliminar</button>
                    </div>
                  </td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>
      </section>
    </template>

    <form v-else id="tax-form" class="card-padded mx-auto max-w-3xl space-y-6" @submit.prevent="handleSave">
      <section>
        <h2 class="section-title">Datos del impuesto</h2>
        <div class="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <label class="label" for="tax-code">Código</label>
            <input id="tax-code" v-model="form.code" type="text" class="input uppercase" placeholder="Ej. ITBIS18" required />
          </div>
          <div>
            <label class="label" for="tax-name">Nombre</label>
            <input id="tax-name" v-model="form.name" type="text" class="input" placeholder="Ej. ITBIS 18%" required />
          </div>
          <div>
            <label class="label" for="tax-rate">Porcentaje</label>
            <input id="tax-rate" v-model.number="form.rate" type="number" min="0" max="100" step="0.0001" class="input text-right" required />
            <p class="field-hint">Se aplica sobre el subtotal de cada línea.</p>
          </div>
          <div>
            <label class="label" for="tax-active">Estado</label>
            <select id="tax-active" v-model="form.active" class="select">
              <option :value="true">Activo</option>
              <option :value="false">Inactivo</option>
            </select>
            <p class="field-hint">Los impuestos inactivos no aparecen en la búsqueda de compras.</p>
          </div>
        </div>
      </section>

      <p v-if="formError" class="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{{ formError }}</p>

      <div class="flex justify-end gap-2 border-t border-slate-200 pt-5">
        <button type="button" class="btn btn-secondary" @click="backToList">Cancelar</button>
        <button type="submit" class="btn btn-primary" :disabled="saving">{{ saving ? 'Guardando…' : 'Guardar impuesto' }}</button>
      </div>
    </form>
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

type View = 'list' | 'create' | 'edit';

const view = ref<View>('list');
const saving = ref(false);
const loading = ref(false);
const formError = ref('');
const search = ref('');
const items = ref<Tax[]>([]);
const form = ref(emptyForm());

function emptyForm() {
  return {
    id: null as number | null,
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
  try {
    items.value = await api.get('/taxes') as Tax[];
  } catch (error: any) {
    notify(error.message || 'No se pudieron cargar los impuestos', 'error');
  } finally {
    loading.value = false;
  }
}

function createNew() {
  form.value = emptyForm();
  formError.value = '';
  view.value = 'create';
}

function editTax(tax: Tax) {
  form.value = {
    id: tax.id,
    code: tax.code,
    name: tax.name,
    rate: Number(tax.rate),
    active: Number(tax.is_active) === 1
  };
  formError.value = '';
  view.value = 'edit';
}

function backToList() {
  view.value = 'list';
  formError.value = '';
  loadItems();
}

async function handleSave() {
  if (!form.value.code.trim() || !form.value.name.trim()) {
    formError.value = 'El código y el nombre son obligatorios.';
    notify(formError.value, 'warning');
    return;
  }
  if (!Number.isFinite(Number(form.value.rate)) || Number(form.value.rate) < 0 || Number(form.value.rate) > 100) {
    formError.value = 'El porcentaje debe estar entre 0 y 100.';
    notify(formError.value, 'warning');
    return;
  }

  saving.value = true;
  formError.value = '';
  try {
    const payload = {
      code: form.value.code,
      name: form.value.name,
      rate: Number(form.value.rate),
      is_active: form.value.active
    };

    if (form.value.id) {
      await api.put(`/taxes/${form.value.id}`, payload);
      notify('Impuesto actualizado correctamente.');
    } else {
      await api.post('/taxes', payload);
      notify('Impuesto creado correctamente.');
    }
    view.value = 'list';
    await loadItems();
  } catch (error: any) {
    formError.value = error.message || 'No se pudo guardar el impuesto.';
    notify(formError.value, 'error');
  } finally {
    saving.value = false;
  }
}

async function deleteTax(item: Tax) {
  if (!window.confirm(`¿Eliminar el impuesto "${item.code} - ${item.name}"?`)) return;
  try {
    await api.delete(`/taxes/${item.id}`);
    notify('Impuesto eliminado correctamente.');
    await loadItems();
  } catch (error: any) {
    notify(error.message || 'No se pudo eliminar el impuesto', 'error');
  }
}

function formatRate(value: number) {
  return `${Number(value || 0).toLocaleString('es-DO', { maximumFractionDigits: 4 })}%`;
}
</script>
