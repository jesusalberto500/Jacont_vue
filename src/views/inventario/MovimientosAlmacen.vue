<template>
  <div>
    <PageHeader
      eyebrow="Inventario"
      title="Movimientos de almacén"
      subtitle="Historial de entradas, salidas y transferencias que modificaron stock y costo promedio."
    >
      <template #actions>
        <button type="button" class="btn btn-secondary" @click="loadMovements">Recargar</button>
      </template>
    </PageHeader>

    <section class="mb-5 grid gap-4 sm:grid-cols-3">
      <div class="card card-padded">
        <p class="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">Movimientos</p>
        <p class="mt-2 text-2xl font-bold text-[#273e50]">{{ movements.length }}</p>
      </div>
      <div class="card card-padded">
        <p class="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">Unidades netas</p>
        <p class="mt-2 text-2xl font-bold text-[#273e50]">{{ formatQty(totalQty) }}</p>
      </div>
      <div class="card card-padded">
        <p class="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">Costo neto</p>
        <p class="mt-2 text-2xl font-bold text-[#273e50]">{{ money(totalCost) }}</p>
      </div>
    </section>

    <section class="card">
      <div class="border-b border-slate-100 p-4">
        <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          <div>
            <label class="label" for="movement-warehouse">Almacén</label>
            <select id="movement-warehouse" v-model="warehouseId" class="select" @change="loadMovements">
              <option value="">Todos</option>
              <option v-for="warehouse in warehouses" :key="warehouse.id" :value="warehouse.id">
                {{ warehouse.code }} · {{ warehouse.name }}
              </option>
            </select>
          </div>
          <div>
            <label class="label" for="movement-type">Tipo</label>
            <select id="movement-type" v-model="movementType" class="select" @change="loadMovements">
              <option value="">Todos</option>
              <option value="entrada_recepcion">Entrada por liquidación</option>
              <option value="saldo_inicial">Saldo inicial</option>
              <option value="salida_ajuste">Salida de inventario</option>
              <option value="salida_venta">Despacho de venta</option>
              <option value="transferencia_salida">Transferencia (salida)</option>
              <option value="transferencia_entrada">Transferencia (entrada)</option>
            </select>
          </div>
          <div>
            <label class="label" for="movement-from">Desde</label>
            <input id="movement-from" v-model="from" type="date" class="input" @change="loadMovements" />
          </div>
          <div>
            <label class="label" for="movement-to">Hasta</label>
            <input id="movement-to" v-model="to" type="date" class="input" @change="loadMovements" />
          </div>
          <div>
            <label class="label" for="movement-search">Buscar</label>
            <input id="movement-search" v-model="search" type="text" class="input" placeholder="Artículo, origen o movimiento" @input="scheduleSearch" />
          </div>
        </div>
      </div>

      <div class="overflow-x-auto">
        <table class="table-base min-w-[1000px]">
          <thead>
            <tr>
              <th>Movimiento</th>
              <th>Fecha</th>
              <th>Almacén</th>
              <th>Artículo</th>
              <th>Tipo</th>
              <th class="text-right">Cantidad</th>
              <th class="text-right">Costo unitario</th>
              <th class="text-right">Costo total</th>
              <th>Origen</th>
              <th>Notas</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td colspan="10" class="empty-row">Cargando movimientos…</td>
            </tr>
            <tr v-else-if="!movements.length">
              <td colspan="10" class="p-0">
                <EmptyState
                  title="Sin movimientos"
                  description="No hay movimientos para los filtros seleccionados."
                />
              </td>
            </tr>
            <template v-else>
              <tr v-for="movement in movements" :key="movement.id">
                <td class="font-bold text-[#273e50]">{{ movement.movement_number }}</td>
                <td>{{ formatDate(movement.date) }}</td>
                <td>{{ movement.warehouse_name }}</td>
                <td>
                  <span class="font-medium text-slate-800">{{ movement.article_name }}</span>
                  <span class="ml-1 text-xs text-slate-400">{{ movement.article_code }}</span>
                </td>
                <td>
                  <span class="badge" :class="movementTypeClass(movement.movement_type)">
                    {{ movementTypeLabel(movement.movement_type) }}
                  </span>
                </td>
                <td class="text-right font-semibold" :class="Number(movement.qty) < 0 ? 'text-rose-600' : 'text-emerald-700'">{{ formatQty(movement.qty) }}</td>
                <td class="text-right">{{ money4(movement.unit_cost) }}</td>
                <td class="text-right font-semibold" :class="Number(movement.total_cost) < 0 ? 'text-rose-600' : 'text-slate-800'">{{ money(movement.total_cost) }}</td>
                <td>{{ movement.source_number || movement.source_type || '—' }}</td>
                <td>{{ movement.notes || '—' }}</td>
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
import { useRoute } from 'vue-router';
import { api } from '../../services/api';
import { notify } from '../../composables/useToast';
import type { InventoryMovement, Warehouse } from '../../types';
import PageHeader from '../../components/PageHeader.vue';
import EmptyState from '../../components/EmptyState.vue';

const route = useRoute();

const movements = ref<InventoryMovement[]>([]);
const warehouses = ref<Warehouse[]>([]);
const warehouseId = ref<number | string>('');
const sourceId = ref<number | string>('');
const movementType = ref('');
const from = ref('');
const to = ref('');
const search = ref('');
const loading = ref(false);
let searchTimer: number | undefined;

const totalQty = computed(() => movements.value.reduce((sum, row) => sum + Number(row.qty || 0), 0));
const totalCost = computed(() => movements.value.reduce((sum, row) => sum + Number(row.total_cost || 0), 0));

async function loadWarehouses() {
  try {
    warehouses.value = await api.get('/warehouses') as Warehouse[];
  } catch (error: any) {
    notify(error.message || 'No se pudieron cargar los almacenes', 'error');
  }
}

async function loadMovements() {
  window.clearTimeout(searchTimer);
  loading.value = true;
  try {
    const params = new URLSearchParams();
    if (warehouseId.value) params.set('warehouse_id', String(warehouseId.value));
    if (sourceId.value) params.set('source_id', String(sourceId.value));
    if (movementType.value) params.set('movement_type', movementType.value);
    if (from.value) params.set('from', from.value);
    if (to.value) params.set('to', to.value);
    if (search.value.trim()) params.set('q', search.value.trim());
    const query = params.toString();
    movements.value = await api.get(`/inventory/movements${query ? `?${query}` : ''}`) as InventoryMovement[];
  } catch (error: any) {
    notify(error.message || 'No se pudieron cargar los movimientos', 'error');
  } finally {
    loading.value = false;
  }
}

function scheduleSearch() {
  window.clearTimeout(searchTimer);
  searchTimer = window.setTimeout(loadMovements, 300);
}

function movementTypeLabel(value?: string | null) {
  if (value === 'saldo_inicial') return 'Saldo inicial';
  if (value === 'salida_ajuste') return 'Salida de inventario';
  if (value === 'salida_venta') return 'Despacho de venta';
  if (value === 'transferencia_salida') return 'Transferencia (salida)';
  if (value === 'transferencia_entrada') return 'Transferencia (entrada)';
  if (value === 'entrada_recepcion') return 'Entrada por liquidación';
  return 'Otro movimiento';
}

function movementTypeClass(value?: string | null) {
  if (value === 'saldo_inicial') return 'bg-amber-50 text-amber-700';
  if (value === 'salida_ajuste') return 'bg-rose-50 text-rose-700';
  if (value === 'salida_venta') return 'bg-red-50 text-red-700';
  if (value === 'transferencia_salida') return 'bg-orange-50 text-orange-700';
  if (value === 'transferencia_entrada') return 'bg-sky-50 text-sky-700';
  if (value === 'entrada_recepcion') return 'bg-emerald-50 text-emerald-700';
  return 'bg-slate-100 text-slate-600';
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
  const source = Number(route.query.source_id);
  if (Number.isFinite(source) && source > 0) sourceId.value = source;
  if (route.query.movement_type) movementType.value = String(route.query.movement_type);
  await loadWarehouses();
  await loadMovements();
});
</script>
