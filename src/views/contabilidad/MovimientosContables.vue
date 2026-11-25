<template>
  <div>
    <PageHeader
      eyebrow="Contabilidad · Libro de movimientos"
      title="Movimientos contables"
      subtitle="Todos los movimientos generados por documentos y asientos manuales, con su cuenta, origen y asiento relacionado."
    />

    <section class="card-padded mb-5">
      <div class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div>
          <label class="label" for="mv-search">Buscar</label>
          <input id="mv-search" v-model="filters.q" type="search" class="input" placeholder="Asiento, documento, cuenta…" />
        </div>
        <div>
          <label class="label" for="mv-origin">Origen</label>
          <select id="mv-origin" v-model="filters.origin" class="select">
            <option value="">Todos</option>
            <option value="auto">Generado por documento</option>
            <option value="manual">Asiento manual</option>
          </select>
        </div>
        <div>
          <label class="label" for="mv-source">Tipo de documento</label>
          <select id="mv-source" v-model="filters.source_type" class="select">
            <option value="">Todos</option>
            <option v-for="option in sourceTypeOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
          </select>
        </div>
        <div>
          <label class="label" for="mv-account">Cuenta</label>
          <select id="mv-account" v-model.number="filters.account_id" class="select">
            <option :value="0">Todas</option>
            <option v-for="account in accounts" :key="account.id" :value="account.id">{{ account.code }} — {{ account.name }}</option>
          </select>
        </div>
        <div>
          <label class="label" for="mv-status">Estado</label>
          <select id="mv-status" v-model="filters.status" class="select">
            <option value="">Todos</option>
            <option value="Borrador">Borrador</option>
            <option value="Contabilizado">Contabilizado</option>
            <option value="Anulado">Anulado</option>
          </select>
        </div>
        <div>
          <label class="label" for="mv-from">Desde</label>
          <input id="mv-from" v-model="filters.from" type="date" class="input" />
        </div>
        <div>
          <label class="label" for="mv-to">Hasta</label>
          <input id="mv-to" v-model="filters.to" type="date" class="input" />
        </div>
        <div class="flex items-end gap-2">
          <button type="button" class="btn btn-primary" :disabled="loading" @click="loadMovements">{{ loading ? 'Buscando…' : 'Buscar' }}</button>
          <button type="button" class="btn btn-ghost" @click="clearFilters">Limpiar</button>
          <button type="button" class="btn btn-ghost" :disabled="rebuilding" @click="rebuildPostings">{{ rebuilding ? 'Generando…' : 'Generar movimientos pendientes' }}</button>
        </div>
      </div>
    </section>

    <section class="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div class="stat-card">
        <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Movimientos</p>
        <p class="mt-1 text-2xl font-bold text-[#273e50]">{{ movements.length }}</p>
      </div>
      <div class="stat-card">
        <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Total débito</p>
        <p class="mt-1 text-2xl font-bold text-[#273e50]">{{ money(totalDebit) }}</p>
      </div>
      <div class="stat-card">
        <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Total crédito</p>
        <p class="mt-1 text-2xl font-bold text-[#273e50]">{{ money(totalCredit) }}</p>
      </div>
    </section>

    <section class="card overflow-hidden">
      <div class="overflow-x-auto">
        <table class="table-base min-w-[1200px]">
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Asiento</th>
              <th>Origen</th>
              <th>Documento</th>
              <th>Cuenta</th>
              <th>Descripción</th>
              <th class="text-right">Débito</th>
              <th class="text-right">Crédito</th>
              <th>Estado</th>
              <th class="text-right">Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading"><td colspan="10" class="empty-row">Cargando movimientos…</td></tr>
            <tr v-else-if="!movements.length"><td colspan="10" class="empty-row">No hay movimientos para los filtros seleccionados.</td></tr>
            <tr v-for="movement in movements" v-else :key="movement.line_id">
              <td>{{ formatDate(movement.date) }}</td>
              <td class="font-semibold text-slate-800">{{ movement.entry_number }}</td>
              <td>
                <span class="badge" :class="movement.origin === 'Manual' ? 'bg-violet-50 text-violet-700' : 'bg-cyan-50 text-cyan-700'">
                  {{ movement.origin }}
                </span>
              </td>
              <td>
                <div class="font-medium text-[#273e50]">{{ documentLabel(movement) }}</div>
                <div class="text-[10px] text-slate-400">{{ documentNumber(movement) }}</div>
              </td>
              <td>
                <div class="font-medium text-[#273e50]">{{ movement.account_code }}</div>
                <div class="text-[10px] text-slate-400">{{ movement.account_name }}</div>
              </td>
              <td>{{ movement.line_description || movement.entry_description || '—' }}</td>
              <td class="text-right">{{ money(movement.debit) }}</td>
              <td class="text-right">{{ money(movement.credit) }}</td>
              <td><StatusBadge :status="movement.status" /></td>
              <td>
                <div class="flex justify-end gap-1">
                  <button type="button" class="btn btn-ghost btn-sm" @click="viewEntry(movement)">Ver asiento</button>
                  <button
                    v-if="documentRoute(movement)"
                    type="button"
                    class="btn btn-ghost btn-sm !text-[#00b3a0]"
                    @click="openDocument(movement)"
                  >
                    Abrir documento
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { api } from '../../services/api';
import { notify } from '../../composables/useToast';
import PageHeader from '../../components/PageHeader.vue';
import StatusBadge from '../../components/StatusBadge.vue';

type Movement = {
  line_id: number;
  line_no: number;
  account_id: number;
  account_code: string;
  account_name: string;
  line_description: string | null;
  debit: number;
  credit: number;
  entry_id: number;
  entry_number: string;
  date: string;
  entry_description: string | null;
  status: string;
  source_type: string | null;
  source_id: number | null;
  source_number: string | null;
  period_code: string | null;
  origin: string;
};

type AccountOption = { id: number; code: string; name: string };

const router = useRouter();
const loading = ref(false);
const rebuilding = ref(false);
const movements = ref<Movement[]>([]);
const accounts = ref<AccountOption[]>([]);
const filters = reactive({
  q: '',
  origin: '',
  source_type: '',
  account_id: 0,
  status: '',
  from: '',
  to: ''
});

const sourceLabels: Record<string, string> = {
  sales_invoice: 'Factura de venta',
  sales_delivery: 'Despacho de venta',
  credit_note: 'Nota de crédito',
  customer_payment: 'Recibo de cobro',
  purchase_invoice: 'Factura de compra',
  goods_receipt: 'Entrada de almacén',
  supplier_payment: 'Pago a proveedor',
  cash_movement: 'Movimiento de caja',
  bank_deposit: 'Depósito bancario',
  accounting_reversal: 'Reversión contable',
  manual: 'Asiento manual'
};

const documentRoutes: Record<string, string> = {
  sales_invoice: '/ventas/facturas',
  sales_delivery: '/inventario/despachos',
  credit_note: '/ventas/notas-credito',
  customer_payment: '/ventas/cobros/registrar',
  purchase_invoice: '/compras/facturas',
  goods_receipt: '/inventario/recepciones',
  supplier_payment: '/compras/pagos/registrar',
  cash_movement: '/tesoreria/movimientos-caja',
  bank_deposit: '/tesoreria/depositos'
};

const documentQueryKeys: Record<string, string> = {
  sales_invoice: 'open',
  sales_delivery: 'open',
  credit_note: 'open',
  customer_payment: 'ver',
  purchase_invoice: 'open',
  goods_receipt: 'open',
  supplier_payment: 'ver',
  cash_movement: 'open',
  bank_deposit: 'open'
};

const sourceTypeOptions = Object.entries(sourceLabels).map(([value, label]) => ({ value, label }));
const totalDebit = computed(() => movements.value.reduce((sum, item) => sum + Number(item.debit || 0), 0));
const totalCredit = computed(() => movements.value.reduce((sum, item) => sum + Number(item.credit || 0), 0));

onMounted(async () => {
  await loadAccounts();
  await loadMovements();
});

async function loadAccounts() {
  try {
    accounts.value = await api.get('/accounting/accounts') as AccountOption[];
  } catch (error: any) {
    notify(error.message || 'No se pudieron cargar las cuentas', 'error');
  }
}

async function loadMovements() {
  loading.value = true;
  try {
    const params = new URLSearchParams();
    if (filters.q.trim()) params.set('q', filters.q.trim());
    if (filters.origin) params.set('origin', filters.origin);
    if (filters.source_type) params.set('source_type', filters.source_type);
    if (filters.account_id) params.set('account_id', String(filters.account_id));
    if (filters.status) params.set('status', filters.status);
    if (filters.from) params.set('from', filters.from);
    if (filters.to) params.set('to', filters.to);
    const suffix = params.toString() ? `?${params.toString()}` : '';
    movements.value = await api.get(`/accounting/movements${suffix}`) as Movement[];
  } catch (error: any) {
    notify(error.message || 'No se pudieron cargar los movimientos contables', 'error');
  } finally {
    loading.value = false;
  }
}

async function rebuildPostings() {
  if (!window.confirm('¿Generar los movimientos contables pendientes de los documentos ya creados?')) return;
  rebuilding.value = true;
  try {
    const result = await api.post('/accounting/rebuild-postings', {}) as any;
    await loadMovements();
    const data = result || {};
    notify(`Creados ${data.created || 0}, reutilizados ${data.reused || 0}, omitidos ${data.skipped || 0}, errores ${data.errors || 0}`, 'success');
  } catch (error: any) {
    notify(error.message || 'No se pudieron generar los movimientos pendientes', 'error');
  } finally {
    rebuilding.value = false;
  }
}

function clearFilters() {
  filters.q = '';
  filters.origin = '';
  filters.source_type = '';
  filters.account_id = 0;
  filters.status = '';
  filters.from = '';
  filters.to = '';
  loadMovements();
}

function money(value: number) {
  return Number(value || 0).toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatDate(value: string) {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('es-DO');
}

function documentLabel(movement: Movement) {
  if (!movement.source_type) return 'Asiento manual';
  return sourceLabels[movement.source_type] || movement.source_type;
}

function documentNumber(movement: Movement) {
  if (!movement.source_type) return 'Sin documento';
  return movement.source_number || (movement.source_id ? `#${movement.source_id}` : '—');
}

function documentRoute(movement: Movement) {
  if (!movement.source_type) return '';
  return documentRoutes[movement.source_type] || '';
}

function viewEntry(movement: Movement) {
  router.push({ path: '/contabilidad/asientos', query: { entry: String(movement.entry_id) } });
}

function openDocument(movement: Movement) {
  const path = documentRoute(movement);
  const key = documentQueryKeys[movement.source_type || ''];
  if (!path || !key || !movement.source_id) {
    if (path) router.push(path);
    return;
  }
  router.push({ path, query: { [key]: String(movement.source_id) } });
}
</script>
