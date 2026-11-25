<template>
  <div>
    <PageHeader
      eyebrow="Contabilidad · NIIF/NIC · República Dominicana"
      title="Plan de cuentas"
      subtitle="Catálogo de cuentas conforme a NIIF/NIC, con sección de estado financiero y naturaleza contable."
    >
      <template #actions>
        <button type="button" class="btn btn-accent" @click="startCreate">+ Nueva cuenta</button>
      </template>
    </PageHeader>

    <section class="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div class="stat-card">
        <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Cuentas activas</p>
        <p class="mt-1 text-2xl font-bold text-[#273e50]">{{ activeCount }}</p>
      </div>
      <div class="stat-card">
        <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Posteables</p>
        <p class="mt-1 text-2xl font-bold text-[#273e50]">{{ postableCount }}</p>
      </div>
      <div class="stat-card">
        <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Marco contable</p>
        <p class="mt-1 text-2xl font-bold text-[#273e50]">{{ settings?.framework || 'NIIF/NIC' }}</p>
        <p class="text-xs text-slate-400">País: {{ settings?.country || 'DO' }} · Moneda: {{ settings?.currency || 'DOP' }}</p>
      </div>
    </section>

    <section class="card overflow-hidden">
      <div class="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div class="relative w-full sm:max-w-sm">
          <input v-model="search" type="search" class="input" placeholder="Buscar por código o nombre…" />
        </div>
        <p class="text-xs font-medium text-slate-400">{{ filteredItems.length }} cuenta(s)</p>
      </div>
      <div class="overflow-x-auto">
        <table class="table-base min-w-[1120px]">
          <thead>
            <tr>
              <th>Código / nivel</th>
              <th>Nombre / cuenta padre</th>
              <th>Clasificación NIIF</th>
              <th>Estado financiero</th>
              <th>Naturaleza</th>
              <th>Posteable</th>
              <th>Estado</th>
              <th class="text-right">Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="!loading && editingId === -1" class="bg-cyan-50/40">
              <td>
                <input v-model="draft.code" type="text" class="input uppercase" placeholder="Ej. 4110" @keydown.enter.prevent="saveDraft" @keydown.esc="cancelEdit" />
                <input v-model.number="draft.level" type="number" min="1" max="9" class="input mt-1 text-xs" placeholder="Nivel" title="Nivel" @keydown.enter.prevent="saveDraft" @keydown.esc="cancelEdit" />
              </td>
              <td>
                <input v-model="draft.name" type="text" class="input" placeholder="Ej. Ventas nacionales" @keydown.enter.prevent="saveDraft" @keydown.esc="cancelEdit" />
                <select v-model="draft.parent_id" class="select mt-1 text-xs" title="Cuenta padre" @keydown.esc="cancelEdit">
                  <option :value="null">Sin cuenta padre</option>
                  <option v-for="item in parentOptions" :key="item.id" :value="item.id">{{ item.code }} — {{ item.name }}</option>
                </select>
              </td>
              <td>
                <select v-model="draft.account_type" class="select" @keydown.esc="cancelEdit">
                  <option v-for="option in typeOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
                </select>
              </td>
              <td>
                <select v-model="draft.statement_section" class="select" @keydown.esc="cancelEdit">
                  <option value="balance">Situación financiera</option>
                  <option value="equity">Patrimonio</option>
                  <option value="results">Resultados</option>
                </select>
              </td>
              <td>
                <select v-model="draft.nature" class="select" @keydown.esc="cancelEdit">
                  <option value="debit">Deudora</option>
                  <option value="credit">Acreedora</option>
                </select>
              </td>
              <td class="text-center">
                <input v-model="draft.is_postable" type="checkbox" class="h-4 w-4 rounded border-slate-300" title="Permite asientos" />
              </td>
              <td class="text-sm text-slate-400">—</td>
              <td>
                <p v-if="formError" class="mb-1 text-[10px] font-medium text-red-600">{{ formError }}</p>
                <div class="flex justify-end gap-1">
                  <button type="button" class="btn btn-ghost btn-sm !text-emerald-600" :disabled="saving" @click="saveDraft">{{ saving ? '…' : 'Guardar' }}</button>
                  <button type="button" class="btn btn-ghost btn-sm" @click="cancelEdit">Cancelar</button>
                </div>
              </td>
            </tr>

            <template v-for="item in filteredItems" :key="item.id">
              <tr v-if="editingId === item.id" class="bg-cyan-50/40">
                <td>
                  <input v-model="draft.code" type="text" class="input uppercase" @keydown.enter.prevent="saveDraft" @keydown.esc="cancelEdit" />
                  <input v-model.number="draft.level" type="number" min="1" max="9" class="input mt-1 text-xs" placeholder="Nivel" title="Nivel" @keydown.enter.prevent="saveDraft" @keydown.esc="cancelEdit" />
                </td>
                <td>
                  <input v-model="draft.name" type="text" class="input" @keydown.enter.prevent="saveDraft" @keydown.esc="cancelEdit" />
                  <select v-model="draft.parent_id" class="select mt-1 text-xs" title="Cuenta padre" @keydown.esc="cancelEdit">
                    <option :value="null">Sin cuenta padre</option>
                    <option v-for="parent in parentOptions" :key="parent.id" :value="parent.id">{{ parent.code }} — {{ parent.name }}</option>
                  </select>
                </td>
                <td>
                  <select v-model="draft.account_type" class="select" @keydown.esc="cancelEdit">
                    <option v-for="option in typeOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
                  </select>
                </td>
                <td>
                  <select v-model="draft.statement_section" class="select" @keydown.esc="cancelEdit">
                    <option value="balance">Situación financiera</option>
                    <option value="equity">Patrimonio</option>
                    <option value="results">Resultados</option>
                  </select>
                </td>
                <td>
                  <select v-model="draft.nature" class="select" @keydown.esc="cancelEdit">
                    <option value="debit">Deudora</option>
                    <option value="credit">Acreedora</option>
                  </select>
                </td>
                <td class="text-center">
                  <input v-model="draft.is_postable" type="checkbox" class="h-4 w-4 rounded border-slate-300" title="Permite asientos" />
                </td>
                <td><StatusBadge :status="Number(item.is_active) === 1 ? 'Activo' : 'Inactivo'" /></td>
                <td>
                  <p v-if="formError" class="mb-1 text-[10px] font-medium text-red-600">{{ formError }}</p>
                  <div class="flex justify-end gap-1">
                    <button type="button" class="btn btn-ghost btn-sm !text-emerald-600" :disabled="saving" @click="saveDraft">{{ saving ? '…' : 'Guardar' }}</button>
                    <button type="button" class="btn btn-ghost btn-sm" @click="cancelEdit">Cancelar</button>
                  </div>
                </td>
              </tr>

              <tr v-else>
                <td class="font-semibold text-slate-800">
                  {{ item.code }}
                  <span class="ml-1 text-[10px] font-normal text-slate-400">N{{ item.level || 1 }}</span>
                </td>
                <td>
                  <div class="font-medium text-[#273e50]">{{ item.name }}</div>
                  <div v-if="parentLabel(item.parent_id)" class="text-[10px] text-slate-400">Padre: {{ parentLabel(item.parent_id) }}</div>
                </td>
                <td>{{ item.niif_category || item.account_type }}</td>
                <td>{{ sectionLabel(item.statement_section || 'balance') }}</td>
                <td>{{ item.nature === 'debit' ? 'Deudora' : 'Acreedora' }}</td>
                <td><StatusBadge :status="Number(item.is_postable) === 1 ? 'Activo' : 'Inactivo'" /></td>
                <td><StatusBadge :status="Number(item.is_active) === 1 ? 'Activo' : 'Inactivo'" /></td>
                <td>
                  <div class="flex justify-end gap-1">
                    <button type="button" class="btn btn-ghost btn-sm" @click="startEdit(item)">Editar</button>
                    <button v-if="Number(item.is_active) === 1" type="button" class="btn btn-ghost btn-sm !text-red-500 hover:!bg-red-50" @click="deactivate(item)">Desactivar</button>
                    <button v-else type="button" class="btn btn-ghost btn-sm" @click="activate(item)">Activar</button>
                  </div>
                </td>
              </tr>
            </template>

            <tr v-if="loading"><td colspan="8" class="empty-row">Cargando plan de cuentas…</td></tr>
            <tr v-else-if="!filteredItems.length && editingId !== -1">
              <td colspan="8" class="p-0">
                <EmptyState title="No hay cuentas" description="Crea la primera cuenta del plan contable." action-label="Nueva cuenta" @action="startCreate" />
              </td>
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
import type { AccountingAccount, AccountingSettings } from '../../types';
import PageHeader from '../../components/PageHeader.vue';
import EmptyState from '../../components/EmptyState.vue';
import StatusBadge from '../../components/StatusBadge.vue';

const loading = ref(false);
const saving = ref(false);
const search = ref('');
const formError = ref('');
const editingId = ref<number | null>(null);
const draft = ref(emptyDraft());
const items = ref<AccountingAccount[]>([]);
const settings = ref<AccountingSettings | null>(null);

const typeOptions = [
  { value: 'asset', label: 'Activo' },
  { value: 'liability', label: 'Pasivo' },
  { value: 'equity', label: 'Patrimonio' },
  { value: 'income', label: 'Ingreso' },
  { value: 'cost', label: 'Costo' },
  { value: 'expense', label: 'Gasto' }
];

function emptyDraft() {
  return {
    id: null as number | null,
    code: '',
    name: '',
    account_type: 'asset',
    statement_section: 'balance',
    nature: 'debit',
    parent_id: null as number | null,
    level: 1,
    is_postable: true
  };
}

const activeAccounts = computed(() => items.value.filter((item) => Number(item.is_active) === 1));
const activeCount = computed(() => activeAccounts.value.length);
const postableCount = computed(() => activeAccounts.value.filter((item) => Number(item.is_postable) === 1).length);
const filteredItems = computed(() => {
  const term = search.value.trim().toLowerCase();
  if (!term) return items.value;
  return items.value.filter((item) => `${item.code} ${item.name} ${item.niif_category || item.account_type}`.toLowerCase().includes(term));
});
const parentOptions = computed(() =>
  activeAccounts.value.filter((item) => item.id !== draft.value.id && Number(item.is_postable) !== 1)
);

onMounted(() => loadAll());

async function loadAll(showLoading = true) {
  if (showLoading) loading.value = true;
  try {
    const [accounts, config] = await Promise.all([
      api.get('/accounting/accounts') as Promise<AccountingAccount[]>,
      api.get('/accounting/settings') as Promise<AccountingSettings>
    ]);
    items.value = accounts;
    settings.value = config;
  } catch (error: any) {
    notify(error.message || 'No se pudo cargar el plan de cuentas', 'error');
  } finally {
    if (showLoading) loading.value = false;
  }
}

function sectionLabel(section: string) {
  if (section === 'results') return 'Resultados';
  if (section === 'equity') return 'Patrimonio';
  return 'Situación financiera';
}

function parentLabel(parentId: number | null | undefined) {
  if (!parentId) return '';
  const parent = items.value.find((item) => item.id === parentId);
  return parent ? `${parent.code} — ${parent.name}` : '';
}

function startCreate() {
  draft.value = emptyDraft();
  formError.value = '';
  editingId.value = -1;
}

function startEdit(item: AccountingAccount) {
  draft.value = {
    id: item.id,
    code: item.code,
    name: item.name,
    account_type: item.account_type,
    statement_section: item.statement_section || 'balance',
    nature: item.nature,
    parent_id: item.parent_id || null,
    level: Number(item.level || 1),
    is_postable: Number(item.is_postable) === 1
  };
  formError.value = '';
  editingId.value = item.id;
}

function cancelEdit() {
  editingId.value = null;
  formError.value = '';
}

async function saveDraft() {
  formError.value = '';
  if (!draft.value.code.trim() || !draft.value.name.trim()) {
    formError.value = 'El código y el nombre son obligatorios.';
    notify(formError.value, 'warning');
    return;
  }
  saving.value = true;
  try {
    const payload = {
      code: draft.value.code.trim().toUpperCase(),
      name: draft.value.name.trim(),
      account_type: draft.value.account_type,
      niif_category: draft.value.account_type,
      statement_section: draft.value.statement_section,
      nature: draft.value.nature,
      parent_id: draft.value.parent_id,
      level: draft.value.level,
      is_postable: draft.value.is_postable ? 1 : 0,
      is_active: 1
    };
    if (editingId.value !== null && editingId.value !== -1) {
      await api.put(`/accounting/accounts/${editingId.value}`, payload);
      notify('Cuenta actualizada', 'success');
    } else {
      await api.post('/accounting/accounts', payload);
      notify('Cuenta creada', 'success');
    }
    editingId.value = null;
    await loadAll(false);
  } catch (error: any) {
    formError.value = error.message || 'No se pudo guardar la cuenta';
    notify(formError.value, 'error');
  } finally {
    saving.value = false;
  }
}

async function deactivate(item: AccountingAccount) {
  if (!window.confirm(`¿Desactivar la cuenta ${item.code} — ${item.name}?`)) return;
  try {
    await api.post(`/accounting/accounts/${item.id}/deactivate`, {});
    notify('Cuenta desactivada', 'success');
    await loadAll();
  } catch (error: any) {
    notify(error.message || 'No se pudo desactivar la cuenta', 'error');
  }
}

async function activate(item: AccountingAccount) {
  try {
    await api.post(`/accounting/accounts/${item.id}/activate`, {});
    notify('Cuenta activada', 'success');
    await loadAll();
  } catch (error: any) {
    notify(error.message || 'No se pudo activar la cuenta', 'error');
  }
}
</script>
