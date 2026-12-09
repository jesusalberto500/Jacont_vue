<template>
  <div>
    <PageHeader
      eyebrow="Configuración"
      title="Métodos de pago"
      subtitle="Define cómo se cobran las ventas y cómo se pagan las compras."
    >
      <template #actions>
        <button type="button" class="btn btn-accent" @click="startCreate">+ Nuevo método</button>
      </template>
    </PageHeader>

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
        <table class="table-base min-w-[920px]">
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
            <tr v-if="error">
              <td colspan="8" class="py-2 text-sm font-medium text-red-600">{{ error }}</td>
            </tr>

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
                  v-model="draft.kind"
                  class="select"
                  @keydown.enter.prevent="saveDraft"
                  @keydown.esc="cancelEdit"
                >
                  <option value="efectivo">Efectivo</option>
                  <option value="transferencia">Transferencia</option>
                  <option value="tarjeta">Tarjeta</option>
                  <option value="cheque">Cheque</option>
                  <option value="credito">Crédito</option>
                </select>
                <span v-else class="capitalize">{{ item.kind }}</span>
              </td>
              <td>
                <select
                  v-if="editingId === item.id"
                  v-model="draft.affects_cash"
                  class="select"
                  @keydown.enter.prevent="saveDraft"
                  @keydown.esc="cancelEdit"
                >
                  <option :value="true">Sí</option>
                  <option :value="false">No</option>
                </select>
                <span v-else>{{ Number(item.affects_cash) === 1 ? 'Sí' : 'No' }}</span>
              </td>
              <td>
                <select
                  v-if="editingId === item.id"
                  v-model="draft.affects_bank"
                  class="select"
                  @keydown.enter.prevent="saveDraft"
                  @keydown.esc="cancelEdit"
                >
                  <option :value="true">Sí</option>
                  <option :value="false">No</option>
                </select>
                <span v-else>{{ Number(item.affects_bank) === 1 ? 'Sí' : 'No' }}</span>
              </td>
              <td>
                <select
                  v-if="editingId === item.id"
                  v-model="draft.requires_reference"
                  class="select"
                  @keydown.enter.prevent="saveDraft"
                  @keydown.esc="cancelEdit"
                >
                  <option :value="true">Sí</option>
                  <option :value="false">No</option>
                </select>
                <span v-else>{{ Number(item.requires_reference) === 1 ? 'Sí' : 'No' }}</span>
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
                <input v-model="draft.code" type="text" class="input uppercase" placeholder="Ej. EFE" @keydown.enter.prevent="saveDraft" @keydown.esc="cancelEdit" />
              </td>
              <td>
                <input v-model="draft.name" type="text" class="input" placeholder="Ej. Efectivo" @keydown.enter.prevent="saveDraft" @keydown.esc="cancelEdit" />
              </td>
              <td>
                <select v-model="draft.kind" class="select" @keydown.enter.prevent="saveDraft" @keydown.esc="cancelEdit">
                  <option value="efectivo">Efectivo</option>
                  <option value="transferencia">Transferencia</option>
                  <option value="tarjeta">Tarjeta</option>
                  <option value="cheque">Cheque</option>
                  <option value="credito">Crédito</option>
                </select>
              </td>
              <td>
                <select v-model="draft.affects_cash" class="select" @keydown.enter.prevent="saveDraft" @keydown.esc="cancelEdit">
                  <option :value="true">Sí</option>
                  <option :value="false">No</option>
                </select>
              </td>
              <td>
                <select v-model="draft.affects_bank" class="select" @keydown.enter.prevent="saveDraft" @keydown.esc="cancelEdit">
                  <option :value="true">Sí</option>
                  <option :value="false">No</option>
                </select>
              </td>
              <td>
                <select v-model="draft.requires_reference" class="select" @keydown.enter.prevent="saveDraft" @keydown.esc="cancelEdit">
                  <option :value="true">Sí</option>
                  <option :value="false">No</option>
                </select>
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
              <td colspan="8" class="empty-row">Cargando métodos de pago…</td>
            </tr>
            <tr v-else-if="!items.length && editingId !== -1">
              <td colspan="8" class="p-0">
                <EmptyState title="No hay métodos de pago" description="Crea el primer método para registrar cobros y pagos." action-label="Nuevo método" @action="startCreate" />
              </td>
            </tr>
            <tr v-else-if="filteredItems.length === 0 && editingId !== -1">
              <td colspan="8" class="empty-row">No se encontraron métodos de pago para “{{ search }}”.</td>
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
import type { PaymentMethod } from '../../types';
import PageHeader from '../../components/PageHeader.vue';
import EmptyState from '../../components/EmptyState.vue';
import StatusBadge from '../../components/StatusBadge.vue';

interface PaymentMethodDraft {
  id: number | null;
  code: string;
  name: string;
  kind: string;
  affects_cash: boolean;
  affects_bank: boolean;
  requires_reference: boolean;
  active: boolean;
}

const saving = ref(false);
const loading = ref(false);
const error = ref('');
const search = ref('');
const items = ref<PaymentMethod[]>([]);
const editingId = ref<number | null>(null);
const draft = ref<PaymentMethodDraft>(emptyDraft());

function emptyDraft(): PaymentMethodDraft {
  return {
    id: null,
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
  error.value = '';
  try {
    items.value = await api.get<PaymentMethod[]>('/payment-methods?include_inactive=1') ?? [];
  } catch (error_: any) {
    error.value = error_.message || 'No se pudieron cargar los métodos de pago';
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

function startEdit(item: PaymentMethod) {
  editingId.value = item.id;
  draft.value = {
    id: item.id,
    code: item.code,
    name: item.name,
    kind: item.kind,
    affects_cash: Number(item.affects_cash) === 1,
    affects_bank: Number(item.affects_bank) === 1,
    requires_reference: Number(item.requires_reference) === 1,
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
  const duplicate = items.value.find((item) => item.code.toUpperCase() === code && item.id !== draft.value.id);
  if (duplicate) {
    error.value = `Ya existe un método de pago con el código "${code}".`;
    notify(error.value, 'warning');
    return;
  }

  saving.value = true;
  error.value = '';
  try {
    const payload = {
      code,
      name,
      kind: draft.value.kind,
      affects_cash: draft.value.affects_cash ? 1 : 0,
      affects_bank: draft.value.affects_bank ? 1 : 0,
      requires_reference: draft.value.requires_reference ? 1 : 0,
      is_active: draft.value.active
    };
    if (draft.value.id) {
      await api.put(`/payment-methods/${draft.value.id}`, payload);
      notify('Método de pago actualizado correctamente.');
    } else {
      await api.post('/payment-methods', payload);
      notify('Método de pago creado correctamente.');
    }
    editingId.value = null;
    await loadItems();
  } catch (error_: any) {
    error.value = error_.message || 'No se pudo guardar el método de pago.';
    notify(error.value, 'error');
  } finally {
    saving.value = false;
  }
}

async function toggleStatus(item: PaymentMethod) {
  const active = Number(item.is_active) !== 1;
  error.value = '';
  try {
    await api.put(`/payment-methods/${item.id}`, {
      code: item.code,
      name: item.name,
      kind: item.kind,
      affects_cash: item.affects_cash,
      affects_bank: item.affects_bank,
      requires_reference: item.requires_reference,
      is_active: active
    });
    notify(active ? 'Método de pago activado correctamente.' : 'Método de pago desactivado; permanece visible en configuración.');
    await loadItems();
  } catch (error_: any) {
    error.value = error_.message || 'No se pudo cambiar el estado del método de pago';
    notify(error.value, 'error');
  }
}

async function removeItem(item: PaymentMethod) {
  if (!window.confirm(`¿Eliminar el método "${item.code} - ${item.name}"? El registro se ocultará y dejará de mostrarse.`)) return;
  error.value = '';
  try {
    await api.delete(`/payment-methods/${item.id}`);
    notify('Método de pago ocultado; ya no se muestra.', 'warning');
    if (editingId.value === item.id) editingId.value = null;
    await loadItems();
  } catch (error_: any) {
    error.value = error_.message || 'No se pudo ocultar el método de pago';
    notify(error.value, 'error');
  }
}
</script>
