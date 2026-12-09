<template>
  <div>
    <PageHeader
      eyebrow="Inventario"
      title="Salidas de inventario"
      subtitle="Ajustes negativos, mermas y consumos valorizados al CPP actual del almacén."
    >
      <template #actions>
        <button type="button" class="btn btn-accent" @click="openCreate">Nueva salida</button>
      </template>
    </PageHeader>

    <section v-if="showForm" class="card card-padded mb-5">
      <div class="flex items-center justify-between gap-3">
        <div>
          <h2 class="section-title">Nueva salida</h2>
          <p class="mt-1 text-xs text-slate-400">El stock se descuenta al confirmar. Asegúrate de revisar las cantidades.</p>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" @click="closeForm">Cancelar</button>
      </div>

      <div class="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div>
          <label class="label" for="exit-warehouse">Almacén</label>
          <select id="exit-warehouse" v-model="form.warehouseId" class="select">
            <option value="">Seleccione un almacén</option>
            <option v-for="warehouse in activeWarehouses" :key="warehouse.id" :value="warehouse.id">
              {{ warehouse.code }} · {{ warehouse.name }}
            </option>
          </select>
        </div>
        <div>
          <label class="label" for="exit-date">Fecha</label>
          <input id="exit-date" v-model="form.date" type="date" class="input" />
        </div>
        <div>
          <label class="label" for="exit-reason">Motivo</label>
          <select id="exit-reason" v-model="form.reason" class="select">
            <option value="Merma">Merma</option>
            <option value="Daño">Daño</option>
            <option value="Consumo interno">Consumo interno</option>
            <option value="Ajuste de inventario">Ajuste de inventario</option>
            <option value="Otro">Otro</option>
          </select>
        </div>
        <div>
          <label class="label" for="exit-notes">Comentario</label>
          <input id="exit-notes" v-model="form.notes" type="text" class="input" placeholder="Detalle opcional" />
        </div>
      </div>

      <div class="mt-5">
        <InventoryFlowLines v-model="lines" :warehouse-id="form.warehouseId" />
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
        <button type="button" class="btn btn-primary" :disabled="saving" @click="saveExit">
          {{ saving ? 'Guardando…' : 'Confirmar salida' }}
        </button>
      </div>
    </section>

    <section v-if="selectedExit" class="card card-padded mb-5">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 class="section-title">{{ selectedExit.exit_number }}</h2>
          <p class="mt-1 text-xs text-slate-400">
            {{ formatDate(selectedExit.date) }} · {{ selectedExit.warehouse_code }} · {{ selectedExit.warehouse_name }}
          </p>
          <p class="mt-1 text-sm text-slate-600">{{ selectedExit.reason }}{{ selectedExit.notes ? ` · ${selectedExit.notes}` : '' }}</p>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" @click="selectedExit = null">Cerrar detalle</button>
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
            <tr v-for="item in selectedExit.items || []" :key="item.id">
              <td>
                <span class="font-medium text-slate-800">{{ item.article_name }}</span>
                <span class="ml-1 text-xs text-slate-400">{{ item.article_code }}</span>
              </td>
              <td>{{ item.uom || '—' }}</td>
              <td class="text-right font-semibold text-rose-600">
                -{{ formatQty(item.qty) }} {{ item.uom || item.base_uom || '' }}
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
      <p class="mt-3 text-right text-lg font-bold text-[#273e50]">Total: {{ money(selectedExit.total_cost) }}</p>
    </section>

    <section class="card">
      <div class="border-b border-slate-100 p-4">
        <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          <div>
            <label class="label" for="exit-filter-warehouse">Almacén</label>
            <select id="exit-filter-warehouse" v-model="filters.warehouseId" class="select" @change="loadExits">
              <option value="">Todos</option>
              <option v-for="warehouse in activeWarehouses" :key="warehouse.id" :value="warehouse.id">
                {{ warehouse.code }} · {{ warehouse.name }}
              </option>
            </select>
          </div>
          <div>
            <label class="label" for="exit-filter-from">Desde</label>
            <input id="exit-filter-from" v-model="filters.from" type="date" class="input" @change="loadExits" />
          </div>
          <div>
            <label class="label" for="exit-filter-to">Hasta</label>
            <input id="exit-filter-to" v-model="filters.to" type="date" class="input" @change="loadExits" />
          </div>
          <div class="xl:col-span-2">
            <label class="label" for="exit-filter-search">Buscar</label>
            <input id="exit-filter-search" v-model="filters.search" type="text" class="input" placeholder="Documento, motivo o artículo" @input="scheduleSearch" />
          </div>
        </div>
      </div>

      <div class="overflow-x-auto">
        <table class="table-base min-w-[900px]">
          <thead>
            <tr>
              <th>Documento</th>
              <th>Fecha</th>
              <th>Almacén</th>
              <th>Motivo</th>
              <th class="text-right">Líneas</th>
              <th class="text-right">Unid. base</th>
              <th class="text-right">Costo total</th>
              <th>Estado</th>
              <th class="text-right">Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td colspan="9" class="empty-row">Cargando salidas…</td>
            </tr>
            <tr v-else-if="!exits.length">
              <td colspan="9" class="p-0">
                <EmptyState
                  title="Sin salidas registradas"
                  description="Registra mermas, daños o ajustes negativos para descontar inventario."
                  action-label="Nueva salida"
                  @action="openCreate"
                />
              </td>
            </tr>
            <template v-else>
              <tr v-for="exit in exits" :key="exit.id">
                <td class="font-bold text-[#273e50]">{{ exit.exit_number }}</td>
                <td>{{ formatDate(exit.date) }}</td>
                <td>{{ exit.warehouse_code }} · {{ exit.warehouse_name }}</td>
                <td>{{ exit.reason || '—' }}</td>
                <td class="text-right">{{ exit.item_count ?? 0 }}</td>
                <td class="text-right">{{ formatQty(exit.total_qty) }}</td>
                <td class="text-right font-semibold text-slate-800">{{ money(exit.total_cost) }}</td>
                <td>
                  <span class="badge bg-emerald-50 text-emerald-700">{{ exit.status }}</span>
                </td>
                <td>
                  <div class="flex justify-end gap-1">
                    <button type="button" class="btn btn-ghost btn-sm" @click="showDetails(exit)">Ver</button>
                    <button type="button" class="btn btn-ghost btn-sm !text-red-600" @click="removeExit(exit)">Eliminar</button>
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
import type { InventoryExit, InventoryFlowLine, Warehouse } from '../../types';
import PageHeader from '../../components/PageHeader.vue';
import EmptyState from '../../components/EmptyState.vue';
import InventoryFlowLines from '../../components/InventoryFlowLines.vue';

const warehouses = ref<Warehouse[]>([]);
const exits = ref<InventoryExit[]>([]);
const lines = ref<InventoryFlowLine[]>([]);
const selectedExit = ref<InventoryExit | null>(null);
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
  const preferred = warehouses.value.find((warehouse) => warehouse.is_default && warehouse.is_active)
    || warehouses.value.find((warehouse) => warehouse.is_active);
  return {
    warehouseId: preferred?.id || '',
    date: today(),
    reason: 'Merma',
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

async function loadExits() {
  window.clearTimeout(searchTimer);
  loading.value = true;
  try {
    const params = new URLSearchParams();
    if (filters.value.warehouseId) params.set('warehouse_id', String(filters.value.warehouseId));
    if (filters.value.from) params.set('from', filters.value.from);
    if (filters.value.to) params.set('to', filters.value.to);
    if (filters.value.search.trim()) params.set('q', filters.value.search.trim());
    const query = params.toString();
    exits.value = await api.get(`/inventory/exits${query ? `?${query}` : ''}`) as InventoryExit[];
  } catch (error: any) {
    notify(error.message || 'No se pudieron cargar las salidas', 'error');
  } finally {
    loading.value = false;
  }
}

function scheduleSearch() {
  window.clearTimeout(searchTimer);
  searchTimer = window.setTimeout(loadExits, 300);
}

function openCreate() {
  selectedExit.value = null;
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
  if (!form.value.warehouseId) return 'Seleccione el almacén de salida';
  if (!form.value.date) return 'Seleccione la fecha de la salida';
  if (!form.value.reason) return 'Seleccione el motivo de la salida';
  if (!lines.value.length) return 'Agregue al menos un artículo';
  for (const line of lines.value) {
    if (!line.article_id) return 'Seleccione un artículo en cada línea';
    const qty = Number(line.qty || 0);
    const factor = Number(line.conversion_factor || 1);
    if (!Number.isFinite(qty) || qty <= 0) return `La cantidad de ${line.code} debe ser mayor que cero`;
    if (!Number.isFinite(factor) || factor <= 0) return `La unidad de ${line.code} no es válida`;
    if (qty * factor > Number(line.available || 0) + 0.00005) return `La cantidad de ${line.code} excede el stock disponible`;
  }
  return '';
}

async function saveExit() {
  formError.value = validate();
  if (formError.value) return;
  saving.value = true;
  try {
    const saved = await api.post('/inventory/exits', {
      warehouse_id: form.value.warehouseId,
      date: form.value.date,
      reason: form.value.reason,
      notes: form.value.notes.trim(),
      items: lines.value.map((line) => ({
        article_id: line.article_id,
        qty: Number(line.qty || 0),
        uom: line.uom
      }))
    }) as InventoryExit;
    notify('Salida registrada. El inventario fue actualizado.', 'success');
    showForm.value = false;
    selectedExit.value = saved;
    await loadExits();
  } catch (error: any) {
    formError.value = error.message || 'No se pudo registrar la salida';
    notify(formError.value, 'error');
  } finally {
    saving.value = false;
  }
}

async function showDetails(exit: InventoryExit) {
  try {
    selectedExit.value = await api.get(`/inventory/exits/${exit.id}`) as InventoryExit;
  } catch (error: any) {
    notify(error.message || 'No se pudo cargar el detalle', 'error');
  }
}

async function removeExit(exit: InventoryExit) {
  if (!window.confirm(`¿Eliminar la salida ${exit.exit_number}? Se restaurará el stock.`)) return;
  try {
    await api.delete(`/inventory/exits/${exit.id}`);
    if (selectedExit.value?.id === exit.id) selectedExit.value = null;
    notify('Salida eliminada y stock restaurado.', 'success');
    await loadExits();
  } catch (error: any) {
    notify(error.message || 'No se pudo eliminar la salida', 'error');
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
  await loadExits();
});
</script>
