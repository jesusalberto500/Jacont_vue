<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { api } from '../../services/api';
import { notify } from '../../composables/useToast';
import PageHeader from '../../components/PageHeader.vue';
import EmptyState from '../../components/EmptyState.vue';
import StatusBadge from '../../components/StatusBadge.vue';
import type { BankAccount, CashRegister, CashSession } from '../../types';

const loading = ref(true);
const registers = ref<CashRegister[]>([]);
const sessions = ref<CashSession[]>([]);
const bankAccounts = ref<BankAccount[]>([]);
const filterStatus = ref('Abierta');

const regForm = ref({ code: '', name: '' });
const openingForm = ref({ cash_register_id: 0, opening_amount: 0, opened_by: '' });
const closeTarget = ref<CashSession | null>(null);
const closeForm = ref({ counted_amount: 0, notes: '', deposit: false, deposit_amount: 0, deposit_bank_account_id: 0, deposit_reference: '' });

function money(n?: number | null) {
  return new Intl.NumberFormat('es-DO', { style: 'currency', currency: 'DOP' }).format(Number(n || 0));
}

function fmtDateTime(s?: string | null) {
  if (!s) return '—';
  return s.replace('T', ' ').slice(0, 16);
}

const openRegisters = computed(() => registers.value.filter((r) => Number(r.is_active) === 1));

async function loadAll() {
  loading.value = true;
  try {
    const [regData, sessData, bankData] = await Promise.all([
      api.get<CashRegister[]>('/cash-registers'),
      api.get<CashSession[]>('/cash-sessions'),
      api.get<BankAccount[]>('/bank-accounts'),
    ]);
    registers.value = regData;
    sessions.value = sessData;
    bankAccounts.value = bankData;
  } catch (err) {
    notify((err as Error).message || 'Error al cargar cajas', 'error');
  } finally {
    loading.value = false;
  }
}

const filteredSessions = computed(() =>
  filterStatus.value === 'Todas' ? sessions.value : sessions.value.filter((s) => s.status === filterStatus.value)
);

async function createRegister() {
  if (!regForm.value.code || !regForm.value.name) {
    notify('Código y nombre de la caja son obligatorios', 'error');
    return;
  }
  try {
    await api.post('/cash-registers', { code: regForm.value.code, name: regForm.value.name });
    notify('Caja creada', 'success');
    regForm.value = { code: '', name: '' };
    await loadAll();
  } catch (err) {
    notify((err as Error).message || 'Error al crear la caja', 'error');
  }
}

async function openSession() {
  if (!openingForm.value.cash_register_id || openingForm.value.opening_amount < 0) {
    notify('Selecciona una caja y un monto de apertura válido', 'error');
    return;
  }
  try {
    await api.post('/cash-sessions', {
      cash_register_id: openingForm.value.cash_register_id,
      opening_amount: Number(openingForm.value.opening_amount),
      opened_by: openingForm.value.opened_by || undefined,
    });
    notify('Sesión de caja abierta', 'success');
    openingForm.value = { cash_register_id: 0, opening_amount: 0, opened_by: '' };
    await loadAll();
  } catch (err) {
    notify((err as Error).message || 'Error al abrir la sesión', 'error');
  }
}

function startClose(s: CashSession) {
  closeTarget.value = s;
  closeForm.value = {
    counted_amount: Number(s.expected_amount || 0),
    notes: '',
    deposit: false,
    deposit_amount: 0,
    deposit_bank_account_id: 0,
    deposit_reference: '',
  };
}

async function submitClose() {
  if (!closeTarget.value) return;
  const s = closeTarget.value;
  const payload = {
    counted_amount: Number(closeForm.value.counted_amount),
    notes: closeForm.value.notes || undefined,
    deposit_amount: closeForm.value.deposit ? Number(closeForm.value.deposit_amount) : undefined,
    deposit_bank_account_id: closeForm.value.deposit ? closeForm.value.deposit_bank_account_id : undefined,
    deposit_reference: closeForm.value.deposit ? closeForm.value.deposit_reference || undefined : undefined,
  };
  try {
    await api.post(`/cash-sessions/${s.id}/close`, payload);
    notify('Sesión cerrada', 'success');
    closeTarget.value = null;
    await loadAll();
  } catch (err) {
    notify((err as Error).message || 'Error al cerrar la sesión', 'error');
  }
}

function diff(s: CashSession) {
  if (s.status !== 'Cerrada') return null;
  return Number(s.counted_amount || 0) - Number(s.expected_amount || 0);
}

onMounted(loadAll);
</script>

<template>
  <div class="flex flex-col gap-5">
    <PageHeader title="Caja y sesiones" subtitle="Apertura, cierre y control de cajas" />

    <div class="grid gap-5 lg:grid-cols-3">
      <section class="card space-y-3 p-4">
        <h3 class="text-sm font-bold text-slate-800">Nueva caja</h3>
        <label class="form-label">
          Código
          <input v-model="regForm.code" class="input" placeholder="CAJ03" />
        </label>
        <label class="form-label">
          Nombre
          <input v-model="regForm.name" class="input" placeholder="Caja Sucursal" />
        </label>
        <button type="button" class="btn btn-accent w-full" @click="createRegister">Crear caja</button>
      </section>

      <section class="card space-y-3 p-4">
        <h3 class="text-sm font-bold text-slate-800">Abrir sesión</h3>
        <label class="form-label">
          Caja
          <select v-model.number="openingForm.cash_register_id" class="input">
            <option :value="0">Selecciona caja…</option>
            <option v-for="r in openRegisters" :key="r.id" :value="r.id">{{ r.code }} · {{ r.name }}</option>
          </select>
        </label>
        <label class="form-label">
          Monto de apertura
          <input v-model.number="openingForm.opening_amount" type="number" min="0" step="0.01" class="input" />
        </label>
        <label class="form-label">
          Aperturista (opcional)
          <input v-model="openingForm.opened_by" class="input" placeholder="Nombre" />
        </label>
        <button type="button" class="btn btn-accent w-full" @click="openSession">Abrir sesión</button>
      </section>

      <section class="card overflow-hidden">
        <div class="border-b border-slate-100 px-4 py-3">
          <h3 class="text-sm font-bold text-slate-800">Cajas</h3>
        </div>
        <ul class="divide-y divide-slate-100">
          <li v-for="r in registers" :key="r.id" class="flex items-center justify-between px-4 py-2.5">
            <div>
              <p class="text-sm font-medium text-slate-800">{{ r.code }} · {{ r.name }}</p>
              <p class="text-xs text-slate-500">{{ Number(r.is_active) === 1 ? 'Activa' : 'Inactiva' }}</p>
            </div>
            <StatusBadge :label="sessions.some((s) => s.cash_register_id === r.id && s.status === 'Abierta') ? 'Sesión abierta' : 'Sin sesión'" :color="sessions.some((s) => s.cash_register_id === r.id && s.status === 'Abierta') ? 'accent' : 'neutral'" />
          </li>
        </ul>
        <EmptyState v-if="registers.length === 0" title="Sin cajas" description="Crea una caja para poder abrir sesiones." />
      </section>
    </div>

    <section class="card overflow-hidden">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
        <h3 class="text-sm font-bold text-slate-800">Sesiones</h3>
        <div class="flex gap-1 rounded-lg bg-slate-100 p-1">
          <button
            v-for="opt in ['Abierta', 'Cerrada', 'Todas']"
            :key="opt"
            type="button"
            class="rounded-md px-3 py-1 text-xs font-semibold transition"
            :class="filterStatus === opt ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'"
            @click="filterStatus = opt"
          >
            {{ opt }}
          </button>
        </div>
      </div>
      <div class="overflow-x-auto">
        <table class="table-base">
          <thead>
            <tr>
              <th>Caja</th>
              <th>Abierta por</th>
              <th>Apertura</th>
              <th class="text-right">Monto inicial</th>
              <th class="text-right">Esperado</th>
              <th class="text-right">Contado</th>
              <th class="text-right">Diferencia</th>
              <th>Estado</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="s in filteredSessions" :key="s.id">
              <td class="font-medium text-slate-800">{{ s.register_code || s.cash_register_name }}</td>
              <td class="text-slate-600">{{ s.opened_by || '—' }}</td>
              <td class="text-slate-600">{{ fmtDateTime(s.opened_at) }}</td>
              <td class="text-right text-slate-600">{{ money(s.opening_amount) }}</td>
              <td class="text-right font-semibold text-slate-900">{{ money(s.expected_amount) }}</td>
              <td class="text-right text-slate-600">{{ s.status === 'Cerrada' ? money(s.counted_amount) : '—' }}</td>
              <td class="text-right" :class="diff(s) !== null && diff(s) !== 0 ? 'font-semibold text-red-600' : 'text-slate-600'">
                {{ s.status === 'Cerrada' ? money(diff(s)) : '—' }}
              </td>
              <td>
                <StatusBadge :label="s.status" :color="s.status === 'Abierta' ? 'accent' : s.status === 'Cerrada' ? 'success' : 'neutral'" />
              </td>
              <td>
                <button v-if="s.status === 'Abierta'" type="button" class="btn btn-ghost btn-sm text-amber-700" @click="startClose(s)">Cerrar</button>
              </td>
            </tr>
          </tbody>
        </table>
        <EmptyState v-if="filteredSessions.length === 0" :title="filterStatus === 'Abierta' ? 'No hay sesiones abiertas' : 'Sin sesiones'" :description="filterStatus === 'Abierta' ? 'Abre una sesión para empezar a registrar movimientos de caja.' : 'Aún no hay sesiones registradas.'" />
      </div>
    </section>

    <div v-if="closeTarget" class="card space-y-4 p-4 ring-1 ring-amber-200">
      <h3 class="text-sm font-bold text-slate-800">
        Cerrar sesión · {{ closeTarget.register_code || closeTarget.cash_register_name }}
      </h3>
      <div class="grid gap-3 md:grid-cols-3">
        <label class="form-label">
          Monto contado
          <input v-model.number="closeForm.counted_amount" type="number" step="0.01" class="input" />
        </label>
        <div class="form-label">
          <span class="block text-xs font-semibold text-slate-500">Esperado</span>
          <div class="input flex items-center bg-slate-50">{{ money(closeTarget.expected_amount) }}</div>
        </div>
        <div class="form-label">
          <span class="block text-xs font-semibold text-slate-500">Diferencia</span>
          <div class="input flex items-center bg-slate-50" :class="{ 'text-red-600': Number(closeForm.counted_amount) !== Number(closeTarget.expected_amount || 0) }">
            {{ money(Number(closeForm.counted_amount) - Number(closeTarget.expected_amount || 0)) }}
          </div>
        </div>
      </div>
      <label class="form-label">
        Observaciones de cierre
        <input v-model="closeForm.notes" class="input" placeholder="Opcional" />
      </label>
      <div class="space-y-2 rounded-lg border border-slate-100 p-3">
        <label class="flex items-center gap-2 text-sm text-slate-700">
          <input v-model="closeForm.deposit" type="checkbox" class="h-4 w-4 rounded" />
          Generar depósito bancario al cerrar
        </label>
        <div v-if="closeForm.deposit" class="grid gap-3 md:grid-cols-3">
          <label class="form-label">
            Monto a depositar
            <input v-model.number="closeForm.deposit_amount" type="number" min="0" step="0.01" class="input" />
          </label>
          <label class="form-label">
            Cuenta destino
            <select v-model.number="closeForm.deposit_bank_account_id" class="input">
              <option :value="0">Cuenta…</option>
              <option v-for="b in bankAccounts" :key="b.id" :value="b.id">{{ b.bank_name }} · {{ b.account_number }}</option>
            </select>
          </label>
          <label class="form-label">
            Referencia
            <input v-model="closeForm.deposit_reference" class="input" placeholder="Opcional" />
          </label>
        </div>
      </div>
      <div class="flex justify-end gap-2">
        <button type="button" class="btn btn-ghost" @click="closeTarget = null">Cancelar</button>
        <button type="button" class="btn btn-accent" @click="submitClose">Confirmar cierre</button>
      </div>
    </div>
  </div>
</template>
