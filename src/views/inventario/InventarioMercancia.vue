<template>
  <div>
    <PageHeader
      eyebrow="Inventario"
      title="Inventario de mercancía"
      subtitle="Existencias y costo promedio ponderado por almacén o consolidado."
    >
      <template #actions>
        <button type="button" class="btn btn-secondary" @click="loadInventory">Recargar</button>
      </template>
    </PageHeader>

    <section class="mb-5 grid gap-4 sm:grid-cols-3">
      <div class="card card-padded">
        <p class="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">Artículos</p>
        <p class="mt-2 text-2xl font-bold text-[#273e50]">{{ inventory.length }}</p>
      </div>
      <div class="card card-padded">
        <p class="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">Unidades en stock</p>
        <p class="mt-2 text-2xl font-bold text-[#273e50]">{{ formatQty(totalStock) }}</p>
      </div>
      <div class="card card-padded">
        <p class="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">Valor del inventario</p>
        <p class="mt-2 text-2xl font-bold text-[#273e50]">{{ money(totalValue) }}</p>
      </div>
    </section>

    <section class="card">
      <div class="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-end lg:justify-between">
        <div class="grid flex-1 gap-3 sm:grid-cols-2">
          <div>
            <label class="label" for="inventory-warehouse">Almacén</label>
            <select id="inventory-warehouse" v-model="warehouseId" class="select" @change="loadInventory">
              <option value="">Todos los almacenes</option>
              <option v-for="warehouse in warehouses" :key="warehouse.id" :value="warehouse.id">
                {{ warehouse.code }} · {{ warehouse.name }}
              </option>
            </select>
          </div>
          <div>
            <label class="label" for="inventory-search">Buscar</label>
            <input id="inventory-search" v-model="search" type="text" class="input" placeholder="Código o nombre del artículo" @input="scheduleSearch" />
          </div>
        </div>
        <div class="text-right text-xs text-slate-400">
          {{ activeWarehouseLabel }}
        </div>
      </div>

      <div class="overflow-x-auto">
        <table class="table-base min-w-[860px]">
          <thead>
            <tr>
              <th>Código</th>
              <th>Artículo</th>
              <th>Almacén</th>
              <th class="text-right">Stock</th>
              <th class="text-right">CPP</th>
              <th class="text-right">Valor</th>
              <th>Actualizado</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td colspan="7" class="empty-row">Cargando inventario…</td>
            </tr>
            <tr v-else-if="!inventory.length">
              <td colspan="7" class="p-0">
                <EmptyState
                  title="Sin existencias"
                  description="No hay stock para el almacén o la búsqueda seleccionada."
                />
              </td>
            </tr>
            <template v-else>
              <tr v-for="row in inventory" :key="`${row.warehouse_id || 'all'}-${row.article_id}`">
                <td class="font-bold text-[#273e50]">{{ row.code }}</td>
                <td>
                  <span class="font-medium text-slate-800">{{ row.name }}</span>
                  <span class="ml-1 text-xs text-slate-400">{{ row.uom_base }}</span>
                </td>
                <td>{{ row.warehouse_name }}</td>
                <td class="text-right font-semibold text-slate-800">{{ formatQty(row.stock) }}</td>
                <td class="text-right">{{ money4(row.cpp) }}</td>
                <td class="text-right font-semibold text-slate-800">{{ money(row.stock_value) }}</td>
                <td>{{ formatDate(row.updated_at) }}</td>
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
import type { InventoryRow, Warehouse } from '../../types';
import PageHeader from '../../components/PageHeader.vue';
import EmptyState from '../../components/EmptyState.vue';

const inventory = ref<InventoryRow[]>([]);
const warehouses = ref<Warehouse[]>([]);
const warehouseId = ref<number | string>('');
const search = ref('');
const loading = ref(false);
let searchTimer: number | undefined;

const totalStock = computed(() => inventory.value.reduce((sum, row) => sum + Number(row.stock || 0), 0));
const totalValue = computed(() => inventory.value.reduce((sum, row) => sum + Number(row.stock_value || 0), 0));
const activeWarehouseLabel = computed(() => {
  const warehouse = warehouses.value.find((row) => row.id === Number(warehouseId.value));
  return warehouse ? `${warehouse.code} · ${warehouse.name}` : 'Consolidado de todos los almacenes';
});

async function loadWarehouses() {
  try {
    warehouses.value = await api.get('/warehouses') as Warehouse[];
  } catch (error: any) {
    notify(error.message || 'No se pudieron cargar los almacenes', 'error');
  }
}

async function loadInventory() {
  window.clearTimeout(searchTimer);
  loading.value = true;
  try {
    const params = new URLSearchParams();
    if (warehouseId.value) params.set('warehouse_id', String(warehouseId.value));
    if (search.value.trim()) params.set('q', search.value.trim());
    const query = params.toString();
    inventory.value = await api.get(`/inventory${query ? `?${query}` : ''}`) as InventoryRow[];
  } catch (error: any) {
    notify(error.message || 'No se pudo cargar el inventario', 'error');
  } finally {
    loading.value = false;
  }
}

function scheduleSearch() {
  window.clearTimeout(searchTimer);
  searchTimer = window.setTimeout(loadInventory, 300);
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
  await loadInventory();
});
</script>
