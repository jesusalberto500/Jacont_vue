<template>
  <div>
    <PageHeader
      eyebrow="Inventario"
      title="Transferencias entre almacenes"
      subtitle="Mueve stock entre ubicaciones conservando el costo y recalculando el CPP del almacén destino."
    >
      <template #actions>
        <button type="button" class="btn btn-accent" @click="openCreate">Nueva transferencia</button>
      </template>
    </PageHeader>

    <section v-if="showForm" class="card card-padded mb-5">
      <div class="flex items-center justify-between gap-3">
        <div>
          <h2 class="section-title">Nueva transferencia</h2>
          <p class="mt-1 text-xs text-slate-400">El stock sale del almacén origen y entra al destino con el mismo costo unitario.</p>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" @click="closeForm">Cancelar</button>
      </div>

      <div class="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div>
          <label class="label" for="transfer-from">Almacén origen</label>
          <select id="transfer-from" v-model="form.fromWarehouseId" class="select">
            <option value="">Seleccione el origen</option>
            <option v-for="warehouse in activeWarehouses" :key="warehouse.id" :value="warehouse.id">
              {{ warehouse.code }} · {{ warehouse.name }}
            </option>
          </select>
        </div>
        <div>
          <label class="label" for="transfer-to">Almacén destino</label>
          <select id="transfer-to" v-model="form.toWarehouseId" class="select">
            <option value="">Seleccione el destino</option>
            <option v-for="warehouse in activeWarehouses" :key="warehouse.id" :value="warehouse.id">
              {{ warehouse.code }} · {{ warehouse.name }}
            </option>
          </select>
        </div>
        <div>
          <label class="label" for="transfer-date">Fecha</label>
          <input id="transfer-date" v-model="form.date" type="date" class="input" />
        </div>
        <div>
          <label class="label" for="transfer-notes">Comentario</label>
          <input id="transfer-notes" v-model="form.notes" type="text" class="input" placeholder="Detalle opcional" />
        </div>
      </div>

      <div class="mt-5">
        <InventoryFlowLines v-model="lines" :warehouse-id="form.fromWarehouseId" />
      </div>

      <div class="mt-4 flex flex-col gap-3 rounded-xl bg-slate-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <p class="text-sm text-slate-500">{{ lines.length }} línea(s) · {{ formatQty(totalQty) }} unidad(es) base</p>
        <p class="text-lg font-bold text-[#273e50]">Costo total: {{ money(totalCost) }}</p>
      </div>

      <div v-if="formError" class="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
        {{ formError }}
      </div>

      <div class="mt-4 flex justify-end gap-2">
        <button type="button" class="btn btn-secondary" @click="closeForm">Cancelar</button>
        <button type="button" class="btn btn-primary" :disabled="saving" @click="saveTransfer">
          {{ saving ? 'Guardando…' : 'Confirmar transferencia' }}
        </button>
      </div>
    </section>

    <section v-if="selectedTransfer" class="card card-padded mb-5">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 class="section-title">{{ selectedTransfer.transfer_number }}</h2>
          <p class="mt-1 text-xs text-slate-400">{{ formatDate(selectedTransfer.date) }}</p>
          <p class="mt-1 text-sm text-slate-600">
            {{ selectedTransfer.from_warehouse_code }} · {{ selectedTransfer.from_warehouse_name }}
            <span class="mx-2 text-slate-300">→</span>
            {{ selectedTransfer.to_warehouse_code }} · {{ selectedTransfer.to_warehouse_name }}
          </p>
          <p v-if="selectedTransfer.notes" class="mt-1 text-sm text-slate-500">{{ selectedTransfer.notes }}</p>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" @click="selectedTransfer = null">Cerrar detalle</button>
      </div>
      <div class="mt-4 overflow-x-auto">
        <table class="table-base min-w-[720px]">
          <thead>
            <tr>
              <th>Artículo</th>
              <th>UM</th>
              <th class="text-right">Cantidad</th>
              <th class="text-right">Costo unitario</th>
              <th class="text-right">Costo total</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in selectedTransfer.items || []" :key="item.id">
              <td>
                <span class="font-medium text-slate-800">{{ item.article_name }}</span>
                <span class="ml-1 text-xs text-slate-400">{{ item.article_code }}</span>
              </td>
              <td>{{ item.uom || '—' }}</td>
              <td class="text-right font-semibold text-slate-800">
                {{ formatQty(item.qty) }} {{ item.uom || item.base_uom || '' }}
                <p v-if="Number(item.conversion_factor || 1) !== 1" class="text-[11px] font-medium text-slate-400">
                  = {{ formatQty(item.base_qty) }} {{ item.base_uom }}
                </p>
              </td>
              <td class="text-right">{{ money4(item.unit_cost) }}</td>
              <td class="text-right font-semibold text-slate-800">{{ money(item.total_cost) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="mt-3 text-right text-lg font-bold text-[#273e50]">Total: {{ money(selectedTransfer.total_cost) }}</p>
    </section>

    <section class="card">
      <div class="border-b border-slate-100 p-4">
        <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          <div>
            <label class="label" for="transfer-filter-warehouse">Almacén</label>
            <select id="transfer-filter-warehouse" v-model="filters.warehouseId" class="select" @change="loadTransfers">
              <option value="">Todos</option>
              <option v-for="warehouse in activeWarehouses" :key="warehouse.id" :value="warehouse.id">
                {{ warehouse.code }} · {{ warehouse.name }}
              </option>
            </select>
          </div>
          <div>
            <label class="label" for="transfer-filter-from">Desde</label>
            <input id="transfer-filter-from" v-model="filters.from" type="date" class="input" @change="loadTransfers" />
          </div>
          <div>
            <label class="label" for="transfer-filter-to">Hasta</label>
            <input id="transfer-filter-to" v-model="filters.to" type="date" class="input" @change="loadTransfers" />
          </div>
          <div class="xl:col-span-2">
            <label class="label" for="transfer-filter-search">Buscar</label>
            <input id="transfer-filter-search" v-model="filters.search" type="text" class="input" placeholder="Documento, almacén o artículo" @input="scheduleSearch" />
          </div>
        </div>
      </div>

      <div class="overflow-x-auto">
        <table class="table-base min-w-[960px]">
          <thead>
            <tr>
              <th>Documento</th>
              <th>Fecha</th>
              <th>Origen</th>
              <th>Destino</th>
              <th class="text-right">Líneas</th>
              <th class="text-right">Unid. base</th>
              <th class="text-right">Costo total</th>
              <th>Estado</th>
              <th class="text-right">Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td colspan="9" class="empty-row">Cargando transferencias…</td>
            </tr>
            <tr v-else-if="!transfers.length">
              <td colspan="9" class="p-0">
                <EmptyState
                  title="Sin transferencias registradas"
                  description="Mueve mercancía entre almacenes manteniendo su costo unitario."
                  action-label="Nueva transferencia"
                  @action="openCreate"
                />
              </td>
            </tr>
            <template v-else>
              <tr v-for="transfer in transfers" :key="transfer.id">
                <td class="font-bold text-[#273e50]">{{ transfer.transfer_number }}</td>
                <td>{{ formatDate(transfer.date) }}</td>
                <td>{{ transfer.from_warehouse_code }} · {{ transfer.from_warehouse_name }}</td>
                <td>{{ transfer.to_warehouse_code }} · {{ transfer.to_warehouse_name }}</td>
                <td class="text-right">{{ transfer.item_count ?? 0 }}</td>
                <td class="text-right">{{ formatQty(transfer.total_qty) }}</td>
                <td class="text-right font-semibold text-slate-800">{{ money(transfer.total_cost) }}</td>
                <td>
                  <span class="badge bg-emerald-50 text-emerald-700">{{ transfer.status }}</span>
                </td>
                <td>
                  <div class="flex justify-end gap-1">
                    <button type="button" class="btn btn-ghost btn-sm" @click="showDetails(transfer)">Ver</button>
                    <button type="button" class="btn btn-ghost btn-sm !text-red-600" @click="removeTransfer(transfer)">Eliminar</button>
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
import { computed, onMounted, ref } from 'vue';
import { api } from '../../services/api';
import { notify } from '../../composables/useToast';
import type { InventoryFlowLine, InventoryTransfer, Warehouse } from '../../types';
import PageHeader from '../../components/PageHeader.vue';
import EmptyState from '../../components/EmptyState.vue';
import InventoryFlowLines from '../../components/InventoryFlowLines.vue';

const warehouses = ref<Warehouse[]>([]);
const transfers = ref<InventoryTransfer[]>([]);
const lines = ref<InventoryFlowLine[]>([]);
const selectedTransfer = ref<InventoryTransfer | null>(null);
const loading = ref(false);
const saving = ref(false);
const showForm = ref(false);
const formError = ref('');
const filters = ref({ warehouseId: '', from: '', to: '', search: '' });
let searchTimer: number | undefined;

const form = ref(emptyForm());

const activeWarehouses = computed(() => warehouses.value.filter((warehouse) => Boolean(warehouse.is_active)));
const totalQty = computed(() => lines.value.reduce((sum, line) => sum + (Number(line.qty || 0) * Number(line.conversion_factor || 1)), 0));
const totalCost = computed(() => lines.value.reduce((sum, line) => sum + (Number(line.qty || 0) * Number(line.unit_cost || 0)), 0));

function today() {
  return new Date().toISOString().slice(0, 10);
}

function emptyForm() {
  const active = warehouses.value.filter((warehouse) => Boolean(warehouse.is_active));
  const preferred = active.find((warehouse) => warehouse.is_default) || active[0];
  const destination = active.find((warehouse) => warehouse.id !== preferred?.id) || active[1];
  return {
    fromWarehouseId: preferred?.id || '',
    toWarehouseId: destination?.id || '',
    date: today(),
    notes: ''
  };
}

async function loadWarehouses() {
  try {
    warehouses.value = await api.get('/warehouses') as Warehouse[];
  } catch (error: any) {
    notify(error.message || 'No se pudieron cargar los almacenes', 'error');
  }
}

async function loadTransfers() {
  window.clearTimeout(searchTimer);
  loading.value = true;
  try {
    const params = new URLSearchParams();
    if (filters.value.warehouseId) params.set('warehouse_id', String(filters.value.warehouseId));
    if (filters.value.from) params.set('from', filters.value.from);
    if (filters.value.to) params.set('to', filters.value.to);
    if (filters.value.search.trim()) params.set('q', filters.value.search.trim());
    const query = params.toString();
    transfers.value = await api.get(`/inventory/transfers${query ? `?${query}` : ''}`) as InventoryTransfer[];
  } catch (error: any) {
    notify(error.message || 'No se pudieron cargar las transferencias', 'error');
  } finally {
    loading.value = false;
  }
}

function scheduleSearch() {
  window.clearTimeout(searchTimer);
  searchTimer = window.setTimeout(loadTransfers, 300);
}

function openCreate() {
  selectedTransfer.value = null;
  form.value = emptyForm();
  lines.value = [];
  formError.value = '';
  showForm.value = true;
}

function closeForm() {
  showForm.value = false;
  formError.value = '';
}

function validate() {
  if (!form.value.fromWarehouseId) return 'Seleccione el almacén origen';
  if (!form.value.toWarehouseId) return 'Seleccione el almacén destino';
  if (String(form.value.fromWarehouseId) === String(form.value.toWarehouseId)) return 'El almacén origen y destino deben ser diferentes';
  if (!form.value.date) return 'Seleccione la fecha de la transferencia';
  if (!lines.value.length) return 'Agregue al menos un artículo';
  for (const line of lines.value) {
    if (!line.article_id) return 'Seleccione un artículo en cada línea';
    const qty = Number(line.qty || 0);
    const factor = Number(line.conversion_factor || 1);
    if (!Number.isFinite(qty) || qty <= 0) return `La cantidad de ${line.code} debe ser mayor que cero`;
    if (!Number.isFinite(factor) || factor <= 0) return `La unidad de ${line.code} no es válida`;
    if (qty * factor > Number(line.available || 0) + 0.00005) return `La cantidad de ${line.code} excede el stock disponible en origen`;
  }
  return '';
}

async function saveTransfer() {
  formError.value = validate();
  if (formError.value) return;
  saving.value = true;
  try {
    const saved = await api.post('/inventory/transfers', {
      from_warehouse_id: form.value.fromWarehouseId,
      to_warehouse_id: form.value.toWarehouseId,
      date: form.value.date,
      notes: form.value.notes.trim(),
      items: lines.value.map((line) => ({
        article_id: line.article_id,
        qty: Number(line.qty || 0),
        uom: line.uom
      }))
    }) as InventoryTransfer;
    notify('Transferencia registrada. El inventario fue actualizado.', 'success');
    showForm.value = false;
    selectedTransfer.value = saved;
    await loadTransfers();
  } catch (error: any) {
    formError.value = error.message || 'No se pudo registrar la transferencia';
    notify(formError.value, 'error');
  } finally {
    saving.value = false;
  }
}

async function showDetails(transfer: InventoryTransfer) {
  try {
    selectedTransfer.value = await api.get(`/inventory/transfers/${transfer.id}`) as InventoryTransfer;
  } catch (error: any) {
    notify(error.message || 'No se pudo cargar el detalle', 'error');
  }
}

async function removeTransfer(transfer: InventoryTransfer) {
  if (!window.confirm(`¿Eliminar la transferencia ${transfer.transfer_number}? Se revertirá el stock en origen y destino.`)) return;
  try {
    await api.delete(`/inventory/transfers/${transfer.id}`);
    if (selectedTransfer.value?.id === transfer.id) selectedTransfer.value = null;
    notify('Transferencia eliminada y stock restaurado.', 'success');
    await loadTransfers();
  } catch (error: any) {
    notify(error.message || 'No se pudo eliminar la transferencia', 'error');
  }
}

function money(value: any) {
  return `$${Number(value || 0).toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function money4(value: any) {
  return `$${Number(value || 0).toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`;
}

function formatQty(value: any) {
  return Number(value || 0).toLocaleString('es-DO', { maximumFractionDigits: 4 });
}

function formatDate(value?: string | null) {
  if (!value) return '—';
  const raw = String(value).slice(0, 10);
  const [year, month, day] = raw.split('-');
  if (!year || !month || !day) return raw;
  return `${day}/${month}/${year}`;
}

onMounted(async () => {
  await loadWarehouses();
  form.value = emptyForm();
  await loadTransfers();
});
</script>
