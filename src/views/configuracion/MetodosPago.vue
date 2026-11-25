<template>
  <div>
    <PageHeader
      eyebrow="Configuración"
      :title="view === 'list' ? 'Métodos de pago' : form.id ? 'Editar método de pago' : 'Nuevo método de pago'"
      :subtitle="view === 'list' ? 'Define cómo se cobran las ventas y cómo se pagan las compras.' : 'Indica si el método afecta caja, banco o ninguno.'"
    >
      <template #actions>
        <button v-if="view === 'list'" type="button" class="btn btn-accent" @click="createNew">+ Nuevo método</button>
        <template v-else>
          <button type="button" class="btn btn-secondary" @click="backToList">Cancelar</button>
          <button type="submit" form="method-form" class="btn btn-primary" :disabled="saving">
            {{ saving ? 'Guardando…' : 'Guardar método' }}
          </button>
        </template>
      </template>
    </PageHeader>

    <template v-if="view === 'list'">
      <section class="card overflow-hidden">
        <div class="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div class="relative w-full sm:max-w-sm">
            <input v-model="search" type="search" class="input pl-9" placeholder="Buscar por código o nombre…" />
            <svg xmlns="http://www.w3.org/2000/svg" class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <p class="text-xs font-medium text-slate-400">{{ filteredItems.length }} método(s)</p>
        </div>
        <div class="overflow-x-auto">
          <table class="table-base min-w-[820px]">
            <thead>
              <tr>
                <th>Código</th>
                <th>Nombre</th>
                <th>Tipo</th>
                <th>Caja</th>
                <th>Banco</th>
                <th>Referencia</th>
                <th>Estado</th>
                <th class="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="loading">
                <td colspan="8" class="empty-row">Cargando métodos de pago…</td>
              </tr>
              <tr v-else-if="!filteredItems.length">
                <td colspan="8" class="p-0">
                  <EmptyState title="No hay métodos de pago" description="Crea el primer método para registrar cobros y pagos." action-label="Nuevo método" @action="createNew" />
                </td>
              </tr>
              <template v-else>
                <tr v-for="item in filteredItems" :key="item.id">
                  <td class="font-semibold text-slate-800">{{ item.code }}</td>
                  <td class="font-medium text-[#273e50]">{{ item.name }}</td>
                  <td class="capitalize">{{ item.kind }}</td>
                  <td>{{ Number(item.affects_cash) === 1 ? 'Sí' : 'No' }}</td>
                  <td>{{ Number(item.affects_bank) === 1 ? 'Sí' : 'No' }}</td>
                  <td>{{ Number(item.requires_reference) === 1 ? 'Sí' : 'No' }}</td>
                  <td><StatusBadge :status="Number(item.is_active) === 1 ? 'Activo' : 'Inactivo'" /></td>
                  <td>
                    <div class="flex justify-end gap-1">
                      <button type="button" class="btn btn-ghost btn-sm" @click="editItem(item)">Editar</button>
                      <button type="button" class="btn btn-ghost btn-sm !text-red-500 hover:!bg-red-50" @click="deleteItem(item)">Eliminar</button>
                    </div>
                  </td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>
      </section>
    </template>

    <form v-else id="method-form" class="card-padded mx-auto max-w-3xl space-y-6" @submit.prevent="handleSave">
      <section>
        <h2 class="section-title">Datos del método</h2>
        <div class="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <label class="label" for="method-code">Código</label>
            <input id="method-code" v-model="form.code" type="text" class="input uppercase" placeholder="Ej. EFE" required />
          </div>
          <div>
            <label class="label" for="method-name">Nombre</label>
            <input id="method-name" v-model="form.name" type="text" class="input" placeholder="Ej. Efectivo" required />
          </div>
          <div>
            <label class="label" for="method-kind">Tipo</label>
            <select id="method-kind" v-model="form.kind" class="select">
              <option value="efectivo">Efectivo</option>
              <option value="transferencia">Transferencia</option>
              <option value="tarjeta">Tarjeta</option>
              <option value="cheque">Cheque</option>
              <option value="credito">Crédito</option>
            </select>
          </div>
          <div>
            <label class="label" for="method-active">Estado</label>
            <select id="method-active" v-model="form.active" class="select">
              <option :value="true">Activo</option>
              <option :value="false">Inactivo</option>
            </select>
          </div>
          <label class="flex items-center gap-2 text-sm font-medium text-slate-700">
            <input v-model="form.affects_cash" type="checkbox" class="h-4 w-4 rounded border-slate-300" />
            Afecta caja
          </label>
          <label class="flex items-center gap-2 text-sm font-medium text-slate-700">
            <input v-model="form.affects_bank" type="checkbox" class="h-4 w-4 rounded border-slate-300" />
            Afecta banco
          </label>
          <label class="flex items-center gap-2 text-sm font-medium text-slate-700">
            <input v-model="form.requires_reference" type="checkbox" class="h-4 w-4 rounded border-slate-300" />
            Exige referencia
          </label>
        </div>
      </section>

      <p v-if="formError" class="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{{ formError }}</p>

      <div class="flex justify-end gap-2 border-t border-slate-200 pt-5">
        <button type="button" class="btn btn-secondary" @click="backToList">Cancelar</button>
        <button type="submit" class="btn btn-primary" :disabled="saving">{{ saving ? 'Guardando…' : 'Guardar método' }}</button>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { api } from '../../services/api';
import { notify } from '../../composables/useToast';
import type { PaymentMethod } from '../../types';
import PageHeader from '../../components/PageHeader.vue';
import EmptyState from '../../components/EmptyState.vue';
import StatusBadge from '../../components/StatusBadge.vue';

type View = 'list' | 'create' | 'edit';

const view = ref<View>('list');
const saving = ref(false);
const loading = ref(false);
const formError = ref('');
const search = ref('');
const items = ref<PaymentMethod[]>([]);
const form = ref(emptyForm());

function emptyForm() {
  return {
    id: null as number | null,
    code: '',
    name: '',
    kind: 'efectivo',
    affects_cash: false,
    affects_bank: false,
    requires_reference: false,
    active: true
  };
}

const filteredItems = computed(() => {
  const term = search.value.trim().toLowerCase();
  if (!term) return items.value;
  return items.value.filter((item) => `${item.code} ${item.name} ${item.kind}`.toLowerCase().includes(term));
});

onMounted(loadItems);

async function loadItems() {
  loading.value = true;
  try {
    items.value = await api.get('/payment-methods') as PaymentMethod[];
  } catch (error: any) {
    notify(error.message || 'No se pudieron cargar los métodos de pago', 'error');
  } finally {
    loading.value = false;
  }
}

function createNew() {
  form.value = emptyForm();
  formError.value = '';
  view.value = 'create';
}

function editItem(item: PaymentMethod) {
  form.value = {
    id: item.id,
    code: item.code,
    name: item.name,
    kind: item.kind,
    affects_cash: Number(item.affects_cash) === 1,
    affects_bank: Number(item.affects_bank) === 1,
    requires_reference: Number(item.requires_reference) === 1,
    active: Number(item.is_active) === 1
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
  saving.value = true;
  formError.value = '';
  try {
    const payload = {
      code: form.value.code,
      name: form.value.name,
      kind: form.value.kind,
      affects_cash: form.value.affects_cash ? 1 : 0,
      affects_bank: form.value.affects_bank ? 1 : 0,
      requires_reference: form.value.requires_reference ? 1 : 0,
      is_active: form.value.active
    };
    if (form.value.id) {
      await api.put(`/payment-methods/${form.value.id}`, payload);
      notify('Método de pago actualizado correctamente.');
    } else {
      await api.post('/payment-methods', payload);
      notify('Método de pago creado correctamente.');
    }
    view.value = 'list';
    await loadItems();
  } catch (error: any) {
    formError.value = error.message || 'No se pudo guardar el método de pago.';
    notify(formError.value, 'error');
  } finally {
    saving.value = false;
  }
}

async function deleteItem(item: PaymentMethod) {
  if (!window.confirm(`¿Eliminar el método "${item.code} - ${item.name}"?`)) return;
  try {
    await api.delete(`/payment-methods/${item.id}`);
    notify('Método de pago eliminado correctamente.');
    await loadItems();
  } catch (error: any) {
    notify(error.message || 'No se pudo eliminar el método de pago', 'error');
  }
}
</script>
