<template>
  <div>
    <PageHeader
      eyebrow="Contabilidad · Configuración"
      title="Cuentas predeterminadas por módulo"
      subtitle="Define o cambia la cuenta contable que usa cada módulo. Los cambios quedan disponibles para los asientos automáticos."
    >
      <template #actions>
        <button type="button" class="btn btn-secondary" @click="loadAll">Recargar</button>
        <button type="button" class="btn btn-primary" :disabled="!dirty || saving" @click="saveAll">{{ saving ? 'Guardando…' : 'Guardar cambios' }}</button>
      </template>
    </PageHeader>

    <section class="mb-5 card-padded">
      <div class="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Marco contable</p>
          <p class="mt-1 text-lg font-bold text-[#273e50]">{{ settings?.framework || 'NIIF/NIC' }} · {{ settings?.country || 'DO' }}</p>
          <p class="text-sm text-slate-500">Plan de cuentas alineado a NIIF/NIC y al régimen fiscal dominicano (ITBIS, caja, banco y resultados).</p>
        </div>
        <label class="flex items-center gap-3">
          <input v-model="settingsForm.enabled" type="checkbox" class="h-4 w-4" />
          <span class="text-sm font-medium text-slate-700">Habilitar contabilización</span>
        </label>
      </div>
      <p v-if="dirtySettings" class="mt-3 text-xs font-medium text-amber-600">Hay cambios de configuración sin guardar.</p>
    </section>

    <section class="card overflow-hidden">
      <div class="border-b border-slate-200 p-4">
        <p class="text-sm font-semibold text-[#273e50]">Asignaciones por módulo</p>
        <p class="text-xs text-slate-500">Selecciona una cuenta posteable. Puedes crear nuevas cuentas desde Plan de cuentas.</p>
      </div>
      <div v-if="loading" class="p-6 text-sm text-slate-500">Cargando configuración…</div>
      <div v-else class="divide-y divide-slate-100">
        <article v-for="module in groupedModules" :key="module.code" class="p-4">
          <h2 class="mb-3 text-sm font-bold uppercase tracking-wider text-slate-500">{{ module.code }} · {{ module.name }}</h2>
          <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div v-for="row in module.rows" :key="row.id">
              <label class="label" :for="`module-account-${row.id}`">{{ row.role_name }}</label>
              <AccountSelect
                :model-value="row.account_id"
                :placeholder="`Seleccione cuenta para ${row.role_name}`"
                @update:model-value="(value) => updateAccount(row, value)"
              />
              <p class="field-hint">Rol: {{ row.role }}</p>
            </div>
          </div>
        </article>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { api } from '../../services/api';
import { notify } from '../../composables/useToast';
import type { AccountingModuleAccount, AccountingSettings } from '../../types';
import PageHeader from '../../components/PageHeader.vue';
import AccountSelect from '../../components/accounting/AccountSelect.vue';

const loading = ref(false);
const saving = ref(false);
const dirty = ref(false);
const rows = ref<AccountingModuleAccount[]>([]);
const settings = ref<AccountingSettings | null>(null);
const settingsForm = reactive({ enabled: false });

const groupedModules = computed(() => {
  const groups = new Map<string, { code: string; name: string; rows: AccountingModuleAccount[] }>();
  for (const row of rows.value) {
    if (!groups.has(row.module_code)) {
      groups.set(row.module_code, { code: row.module_code, name: row.module_name, rows: [] });
    }
    groups.get(row.module_code)!.rows.push(row);
  }
  return [...groups.values()];
});

const dirtySettings = computed(() => Boolean(settings.value) && Number(settings.value!.enabled) !== (settingsForm.enabled ? 1 : 0));

onMounted(loadAll);

async function loadAll() {
  loading.value = true;
  try {
    const [config, moduleAccounts] = await Promise.all([
      api.get('/accounting/settings') as Promise<AccountingSettings>,
      api.get('/accounting/module-accounts') as Promise<AccountingModuleAccount[]>
    ]);
    settings.value = config;
    settingsForm.enabled = Number(config.enabled) === 1;
    rows.value = moduleAccounts;
    dirty.value = false;
  } catch (error: any) {
    notify(error.message || 'No se pudo cargar la configuración contable', 'error');
  } finally {
    loading.value = false;
  }
}

function updateAccount(row: AccountingModuleAccount, value: number | null) {
  if (!value) return;
  const target = rows.value.find((item) => item.id === row.id);
  if (!target) return;
  target.account_id = value;
  dirty.value = true;
}

async function saveAll() {
  saving.value = true;
  try {
    for (const row of rows.value) {
      await api.put(`/accounting/module-accounts/${row.id}`, { account_id: row.account_id, cost_center_id: row.cost_center_id });
    }
    if (dirtySettings.value && settings.value) {
      await api.put('/accounting/settings', {
        ...settings.value,
        enabled: settingsForm.enabled ? 1 : 0
      });
    }
    notify('Configuración contable guardada', 'success');
    await loadAll();
  } catch (error: any) {
    notify(error.message || 'No se pudo guardar la configuración contable', 'error');
  } finally {
    saving.value = false;
  }
}
</script>
