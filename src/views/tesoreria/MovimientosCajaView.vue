<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { api } from '../../services/api';
import { notify } from '../../composables/useToast';
import PageHeader from '../../components/PageHeader.vue';
import EmptyState from '../../components/EmptyState.vue';
import StatusBadge from '../../components/StatusBadge.vue';
import type { CashMovement, CashRegister, CashSession } from '../../types';

const loading = ref(true);
const movements = ref<CashMovement[]>([]);
const openSessions = ref<CashSession[]>([]);
const registers = ref<CashRegister[]>([]);

const filterSession = ref(0);
const filterRegister = ref(0);
const dateFrom = ref('');
const dateTo = ref('');

const form = ref({
  cash_session_id: 0,
  date: today(),
  type: 'ingreso',
  amount: 0,
  description: '',
});

function today() {
  return new Date().toISOString().slice(0, 10);
}

function money(n?: number | null) {
  return new Intl.NumberFormat('es-DO', { style: 'currency', currency: 'DOP' }).format(Number(n || 0));
}

async function loadAll() {
  loading.value = true;
  try {
    const [movData, sessData, regData] = await Promise.all([
      api.get<CashMovement[]>('/cash-movements'),
      api.get<CashSession[]>('/cash-sessions?status=Abierta'),
      api.get<CashRegister[]>('/cash-registers'),
    ]);
    movements.value = movData;
    openSessions.value = sessData;
    registers.value = regData;
  } catch (err) {
    notify((err as Error).message || 'Error al cargar movimientos', 'error');
  } finally {
    loading.value = false;
  }
}

const sessionOf = computed(() => {
  const map = new Map<number, CashSession>();
  for (const s of openSessions.value) map.set(s.cash_register_id, s);
  return map;
});

const filtered = computed(() => {
  let list = movements.value;
  if (filterSession.value) list = list.filter((m) => m.cash_session_id === filterSession.value);
  if (filterRegister.value) {
    const s = sessionOf.value.get(filterRegister.value);
    if (s) list = list.filter((m) => m.cash_session_id === s.id);
    else list = list.filter((m) => false);
  }
  if (dateFrom.value) list = list.filter((m) => m.date.slice(0, 10) >= dateFrom.value);
  if (dateTo.value) list = list.filter((m) => m.date.slice(0, 10) <= dateTo.value);
  return list;
});

const net = computed(() =>
  filtered.value.reduce((acc, m) => acc + (m.type === 'ingreso' ? Number(m.amount) : -Number(m.amount)), 0)
);

async function submitMovement() {
  if (!form.value.cash_session_id || !form.value.date || Number(form.value.amount) <= 0) {
    notify('Selecciona una sesión abierta y un monto mayor a cero', 'error');
    return;
  }
  try {
    await api.post('/cash-movements', {
      cash_session_id: form.value.cash_session_id,
      date: form.value.date,
      type: form.value.type,
      amount: Number(form.value.amount),
      description: form.value.description || undefined,
    });
    notify('Movimiento registrado', 'success');
    form.value = { cash_session_id: 0, date: today(), type: 'ingreso', amount: 0, description: '' };
    await loadAll();
  } catch (err) {
    notify((err as Error).message || 'Error al registrar el movimiento', 'error');
  }
}

onMounted(loadAll);
</script>

<template>
  <div class="flex flex-col gap-5">
    <PageHeader
      title="Movimientos de caja"
      subtitle="Ingresos y egresos por sesión de caja"
      :actions="[{ label: 'Nuevo movimiento', onClick: () => notify('Usa el formulario de registro', 'info') }]"
    />

    <section class="card space-y-3 p-4">
      <h3 class="text-sm font-bold text-slate-800">Registrar movimiento manual</h3>
      <div class="grid gap-3 md:grid-cols-5">
        <label class="form-label">
          Sesión abierta
          <select v-model.number="form.cash_session_id" class="input">
            <option :value="0">Selecciona…</option>
            <option v-for="s in openSessions" :key="s.id" :value="s.id">
              {{ s.register_code || s.cash_register_name }} · abierta {{ s.opened_at.slice(0, 10) }}
            </option>
          </select>
        </label>
        <label class="form-label">
          Fecha
          <input v-model="form.date" type="date" class="input" />
        </label>
        <label class="form-label">
          Tipo
          <select v-model="form.type" class="input">
            <option value="ingreso">Ingreso</option>
            <option value="egreso">Egreso</option>
          </select>
        </label>
        <label class="form-label">
          Monto
          <input v-model.number="form.amount" type="number" min="0" step="0.01" class="input" />
        </label>
        <label class="form-label">
          Descripción
          <input v-model="form.description" class="input" placeholder="Ej. compra de material" />
        </label>
      </div>
      <div class="flex justify-end">
        <button type="button" class="btn btn-accent" @click="submitMovement">Registrar</button>
      </div>
      <p v-if="openSessions.length === 0" class="text-xs font-semibold text-amber-700">
        No hay sesiones de caja abiertas. Abre una sesión en la vista Caja para registrar movimientos.
      </p>
    </section>

    <section class="card overflow-hidden">
      <div class="flex flex-wrap items-center gap-3 border-b border-slate-100 px-4 py-3">
        <h3 class="text-sm font-bold text-slate-800">Historial</h3>
        <select v-model.number="filterRegister" class="input input-sm w-44">
          <option :value="0">Todas las cajas</option>
          <option v-for="r in registers" :key="r.id" :value="r.id">{{ r.code }}</option>
        </select>
        <input v-model="dateFrom" type="date" class="input input-sm w-40" />
        <span class="text-xs text-slate-400">a</span>
        <input v-model="dateTo" type="date" class="input input-sm w-40" />
        <div class="ml-auto text-sm text-slate-600">
          Neto: <strong :class="net >= 0 ? 'text-emerald-700' : 'text-red-600'">{{ money(net) }}</strong>
        </div>
      </div>
      <div class="overflow-x-auto">
        <table class="table-base">
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Caja</th>
              <th>Tipo</th>
              <th class="text-right">Monto</th>
              <th>Descripción</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="m in filtered" :key="m.id">
              <td class="text-slate-600">{{ m.date.slice(0, 10) }}</td>
              <td class="font-medium text-slate-800">{{ m.register_code || m.cash_register_name }}</td>
              <td>
                <StatusBadge :label="m.type" :color="m.type === 'ingreso' ? 'success' : 'danger'" />
              </td>
              <td class="text-right font-semibold" :class="m.type === 'ingreso' ? 'text-emerald-700' : 'text-red-600'">
                {{ m.type === 'ingreso' ? '+' : '−' }} {{ money(m.amount) }}
              </td>
              <td class="text-slate-600">{{ m.description || '—' }}</td>
            </tr>
          </tbody>
        </table>
        <EmptyState v-if="filtered.length === 0" title="Sin movimientos" description="Los cobros de efectivo, egresos y depósitos generan movimientos de caja automáticamente." />
      </div>
    </section>
  </div>
</template>
