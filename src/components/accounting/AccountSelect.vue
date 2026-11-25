<template>
  <div>
    <input
      v-if="searchable"
      v-model="term"
      type="search"
      class="input mb-2"
      placeholder="Buscar cuenta por código o nombre…"
    />
    <select class="select" :value="modelValue" :disabled="disabled" @change="onChange">
      <option value="">{{ placeholder }}</option>
      <option v-for="account in filteredAccounts" :key="account.id" :value="account.id">
        {{ account.code }} — {{ account.name }}
      </option>
      <option v-if="allowCreate && !disabled" value="__create__">+ Crear cuenta…</option>
    </select>
    <div v-if="creating" class="mt-2 rounded border border-slate-200 bg-slate-50 p-2">
      <div class="grid grid-cols-2 gap-2">
        <input v-model="newCode" type="text" class="input" placeholder="Código (ej. 6300)" />
        <input v-model="newName" type="text" class="input" placeholder="Nombre (ej. Publicidad)" />
      </div>
      <div class="mt-2 flex items-center justify-end gap-2">
        <button type="button" class="btn btn-secondary btn-sm" @click="cancelCreate">Cancelar</button>
        <button type="button" class="btn btn-primary btn-sm" :disabled="saving || !newCode.trim() || !newName.trim()" @click="createAccount">
          {{ saving ? 'Creando…' : 'Crear' }}
        </button>
      </div>
      <p v-if="error" class="mt-1 text-xs text-red-600">{{ error }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { api } from '../../services/api';
import type { AccountingAccount } from '../../types';

const props = withDefaults(defineProps<{
  modelValue: number | null;
  placeholder?: string;
  disabled?: boolean;
  searchable?: boolean;
  postable?: boolean;
  accountType?: string;
  allowCreate?: boolean;
}>(), {
  placeholder: 'Seleccione una cuenta',
  disabled: false,
  searchable: true,
  postable: false,
  accountType: '',
  allowCreate: false
});

const emit = defineEmits<{
  (event: 'update:modelValue', value: number | null): void;
  (event: 'loaded', accounts: AccountingAccount[]): void;
  (event: 'created', account: AccountingAccount): void;
}>();

const accounts = ref<AccountingAccount[]>([]);
const term = ref('');
const creating = ref(false);
const saving = ref(false);
const newCode = ref('');
const newName = ref('');
const error = ref('');

const filteredAccounts = computed(() => {
  const value = term.value.trim().toLowerCase();
  if (!value) return accounts.value;
  return accounts.value.filter((account) =>
    `${account.code} ${account.name}`.toLowerCase().includes(value)
  );
});

onMounted(async () => {
  try {
    const query = new URLSearchParams();
    if (props.postable) query.set('postable', '1');
    if (props.accountType) query.set('account_type', props.accountType);
    const suffix = query.toString();
    accounts.value = await api.get(`/accounting/accounts${suffix ? `?${suffix}` : ''}`) as AccountingAccount[];
    emit('loaded', accounts.value);
  } catch {
    accounts.value = [];
  }
});

function onChange(event: Event) {
  const raw = (event.target as HTMLSelectElement).value;
  if (raw === '__create__') {
    creating.value = true;
    error.value = '';
    return;
  }
  const value = Number(raw);
  emit('update:modelValue', Number.isFinite(value) && value > 0 ? value : null);
}

function cancelCreate() {
  creating.value = false;
  newCode.value = '';
  newName.value = '';
  error.value = '';
}

async function createAccount() {
  if (!newCode.value.trim() || !newName.value.trim()) return;
  saving.value = true;
  error.value = '';
  try {
    const accountType = props.accountType || 'expense';
    const created = await api.post<AccountingAccount>('/accounting/accounts', {
      code: newCode.value.trim(),
      name: newName.value.trim(),
      account_type: accountType,
      niif_category: accountType,
      statement_section: 'results',
      nature: 'debit',
      is_postable: true
    });
    if (!created) throw new Error('No se pudo crear la cuenta');
    accounts.value = [...accounts.value, created].sort((a, b) => a.code.localeCompare(b.code));
    emit('created', created);
    emit('update:modelValue', created.id);
    cancelCreate();
  } catch (err: any) {
    error.value = err.message || 'No se pudo crear la cuenta';
  } finally {
    saving.value = false;
  }
}
</script>
