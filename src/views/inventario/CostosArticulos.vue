<template>
  <div>
    <PageHeader
      eyebrow="Inventario"
      title="Costo de artículos"
      subtitle="Kardex de movimientos con costo de compra, CPP promedio, saldos y documentos relacionados."
    >
      <template #actions>
        <button type="button" class="btn btn-secondary" @click="loadCosts">Recargar</button>
      </template>
    </PageHeader>

    <section class="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <div class="card card-padded">
        <p class="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">Artículo</p>
        <p class="mt-2 truncate text-lg font-bold text-[#273e50]">
          {{ response?.article ? `${response.article.code} · ${response.article.name}` : 'Sin seleccionar' }}
        </p>
        <p class="mt-1 text-xs text-slate-400">
          {{ response?.article?.uom_base ? `Unidad base: ${response.article.uom_base}` : '——' }}
        </p>
      </div>
      <div class="card card-padded">
        <p class="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">Stock actual</p>
        <p class="mt-2 text-2xl font-bold text-[#273e50]">{{ formatQty(response?.current?.stock) }}</p>
        <p class="mt-1 text-xs text-slate-400">CPP vigente: {{ money4(response?.current?.cpp) }}</p>
      </div>
      <div class="card card-padded">
        <p class="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">Valor del inventario</p>
        <p class="mt-2 text-2xl font-bold text-[#273e50]">{{ money(response?.current?.stock_value) }}</p>
        <p class="mt-1 text-xs text-slate-400">Según saldo por almacén</p>
      </div>
      <div class="card card-padded">
        <p class="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">Movimientos filtrados</p>
        <p class="mt-2 text-2xl font-bold text-[#273e50]">{{ response?.summary?.movement_count || 0 }}</p>
        <p class="mt-1 text-xs text-slate-400">
          Compra {{ money(response?.summary?.purchase_cost) }} · CPP {{ money(response?.summary?.average_cost) }}
        </p>
      </div>
    </section>

    <section class="card">
      <div class="border-b border-slate-100 p-4">
        <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-6">
          <div>
            <label class="label" for="cost-article">Artículo</label>
            <select id="cost-article" v-model="articleId" class="select" @change="loadCosts">
              <option value="">Seleccione un artículo</option>
              <option v-for="article in articles" :key="article.id" :value="article.id">
                {{ article.code }} · {{ article.name }}
              </option>
            </select>
          </div>
          <div>
            <label class="label" for="cost-warehouse">Almacén</label>
            <select id="cost-warehouse" v-model="warehouseId" class="select" @change="loadCosts">
              <option value="">Todos</option>
              <option v-for="warehouse in warehouses" :key="warehouse.id" :value="warehouse.id">
                {{ warehouse.code }} · {{ warehouse.name }}
              </option>
            </select>
          </div>
          <div>
            <label class="label" for="cost-type">Tipo</label>
            <select id="cost-type" v-model="movementType" class="select" @change="loadCosts">
              <option value="">Todos</option>
              <option value="saldo_inicial">Saldo inicial</option>
              <option value="entrada_recepcion">Entrada por liquidación</option>
              <option value="salida_venta">Despacho de venta</option>
              <option value="salida_ajuste">Salida de inventario</option>
              <option value="transferencia_salida">Transferencia (salida)</option>
              <option value="transferencia_entrada">Transferencia (entrada)</option>
            </select>
          </div>
          <div>
            <label class="label" for="cost-from">Desde</label>
            <input id="cost-from" v-model="from" type="date" class="input" @change="loadCosts" />
          </div>
          <div>
            <label class="label" for="cost-to">Hasta</label>
            <input id="cost-to" v-model="to" type="date" class="input" @change="loadCosts" />
          </div>
          <div>
            <label class="label" for="cost-search">Buscar</label>
            <input id="cost-search" v-model="search" type="text" class="input" placeholder="Movimiento o documento" @input="scheduleSearch" />
          </div>
        </div>
      </div>

      <div class="overflow-x-auto">
        <table class="table-base min-w-[1240px]">
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Movimiento</th>
              <th>Almacén</th>
              <th class="text-right">Cantidad</th>
              <th class="text-right">Costo compra</th>
              <th class="text-right">CPP aplicado</th>
              <th class="text-right">Costo total</th>
              <th class="text-right">CPP posterior</th>
              <th class="text-right">Stock posterior</th>
              <th>Documento</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td colspan="10" class="py-6 text-center text-sm text-slate-400">Cargando kardex…</td>
            </tr>
            <tr v-else-if="!movements.length">
              <td colspan="10" class="py-6 text-center text-sm text-slate-400">
                Seleccione un artículo para ver su historial de costos.
              </td>
            </tr>
            <tr
              v-for="movement in movements"
              v-else
              :key="movement.id"
              class="cursor-pointer"
              :class="selected?.id === movement.id ? 'bg-cyan-50/60' : ''"
              @click="selected = movement"
            >
              <td class="whitespace-nowrap">{{ formatDate(movement.date) }}</td>
              <td>
                <span class="font-medium text-slate-800">{{ movementTypeLabel(movement.movement_type) }}</span>
                <span class="ml-1 text-xs text-slate-400">{{ movement.movement_number }}</span>
              </td>
              <td>{{ movement.warehouse_name }}</td>
              <td class="text-right font-semibold" :class="Number(movement.qty) < 0 ? 'text-rose-600' : 'text-emerald-700'">
                {{ formatQty(movement.qty) }}
              </td>
              <td class="text-right">{{ movement.purchase_unit_cost != null ? money4(movement.purchase_unit_cost) : '—' }}</td>
              <td class="text-right">{{ movement.average_unit_cost != null ? money4(movement.average_unit_cost) : '—' }}</td>
              <td class="text-right">{{ money(movement.total_cost) }}</td>
              <td class="text-right font-semibold text-[#273e50]">{{ money4(movement.cpp_after) }}</td>
              <td class="text-right">{{ formatQty(movement.qty_after) }}</td>
              <td>
                <button
                  v-if="documentPath(movement)"
                  type="button"
                  class="text-sm font-semibold text-[#0099a5] hover:underline"
                  @click.stop="openDocument(movement)"
                >
                  {{ movement.source_number || sourceTypeLabel(movement.source_type) }}
                </button>
                <span v-else class="text-sm text-slate-500">
                  {{ movement.source_number || sourceTypeLabel(movement.source_type) || '—' }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <DocumentRelationsTabs
      v-if="selected"
      class="mt-5"
      :source-type="accountingSourceType(selected.source_type)"
      :source-id="selected.source_id"
      :source-number="selected.source_number"
      subtitle="Documento de origen del movimiento seleccionado."
    >
      <div class="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div class="rounded-lg border border-slate-100 bg-slate-50/60 p-3">
          <p class="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400">Documento</p>
          <p class="mt-2 font-semibold text-slate-800">{{ selected.source_number || '—' }}</p>
          <p class="mt-1 text-xs text-slate-500">{{ sourceTypeLabel(selected.source_type) }}</p>
          <button
            v-if="documentPath(selected)"
            type="button"
            class="mt-2 text-sm font-semibold text-[#0099a5] hover:underline"
            @click="openDocument(selected)"
          >
            Abrir documento
          </button>
        </div>
        <div class="rounded-lg border border-slate-100 bg-slate-50/60 p-3">
          <p class="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400">Costo aplicado</p>
          <p class="mt-2 font-semibold text-slate-800">
            {{ selected.purchase_unit_cost != null ? money4(selected.purchase_unit_cost) : money4(selected.average_unit_cost) }}
          </p>
          <p class="mt-1 text-xs text-slate-500">
            {{ selected.purchase_unit_cost != null ? 'Costo de compra/liquidación' : 'CPP promedio ponderado' }}
          </p>
        </div>
        <div class="rounded-lg border border-slate-100 bg-slate-50/60 p-3">
          <p class="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400">CPP anterior / posterior</p>
          <p class="mt-2 font-semibold text-slate-800">{{ money4(selected.cpp_before) }} → {{ money4(selected.cpp_after) }}</p>
          <p class="mt-1 text-xs text-slate-500">Promedio ponderado luego del movimiento</p>
        </div>
        <div class="rounded-lg border border-slate-100 bg-slate-50/60 p-3">
          <p class="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400">Saldo posterior</p>
          <p class="mt-2 font-semibold text-slate-800">{{ formatQty(selected.qty_after) }} {{ selected.uom_base || '' }}</p>
          <p class="mt-1 text-xs text-slate-500">Valor: {{ money(selected.stock_value_after) }}</p>
        </div>
      </div>
    </DocumentRelationsTabs>

    <EmptyState
      v-else
      title="Sin movimientos seleccionados"
      description="Seleccione una fila del kardex para ver el documento relacionado y el detalle del costo."
    />
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { api } from '../../services/api';
import { notify } from '../../composables/useToast';
import PageHeader from '../../components/PageHeader.vue';
import EmptyState from '../../components/EmptyState.vue';
import DocumentRelationsTabs from '../../components/accounting/DocumentRelationsTabs.vue';
import type { Article, Warehouse } from '../../types';

interface CostMovement {
  id: number;
  date: string;
  movement_number: string | null;
  movement_type: string;
  warehouse_id: number;
  warehouse_name: string;
  article_id: number;
  article_name: string;
  article_code: string;
  uom_base: string | null;
  qty: number | string;
  unit_cost: number | string;
  total_cost: number | string;
  source_type: string | null;
  source_id: number | string | null;
  source_number: string | null;
  purchase_unit_cost: number | string | null;
  average_unit_cost: number | string | null;
  cost_basis: string | null;
  cpp_before: number | string;
  cpp_after: number | string;
  qty_after: number | string;
  stock_value_after: number | string;
}

interface ArticleCostResponse {
  article: Article | null;
  warehouse: Warehouse | null;
  current: { stock: number | string; cpp: number | string; stock_value: number | string } | null;
  summary: { movement_count: number; purchase_cost: number | string; average_cost: number | string } | null;
  movements: CostMovement[];
}

const route = useRoute();
const router = useRouter();

const articles = ref<Article[]>([]);
const warehouses = ref<Warehouse[]>([]);
const articleId = ref<number | string>('');
const warehouseId = ref<number | string>('');
const movementType = ref('');
const from = ref('');
const to = ref('');
const search = ref('');
const loading = ref(false);
const movements = ref<CostMovement[]>([]);
const selected = ref<CostMovement | null>(null);
const response = ref<ArticleCostResponse | null>(null);
let searchTimer: number | undefined;

const documentRoutes: Record<string, string> = {
  goods_receipt: '/inventario/recepciones',
  purchase_invoice: '/compras/facturas',
  sales_invoice: '/ventas/facturas',
  sales_invoice_edit: '/ventas/facturas',
  sales_invoice_void: '/ventas/facturas',
  sales_delivery: '/inventario/despachos',
  sales_delivery_edit: '/inventario/despachos',
  sales_delivery_void: '/inventario/despachos',
  credit_note: '/ventas/notas-credito',
  inventory_exit: '/inventario/salidas',
  inventory_transfer: '/inventario/transferencias'
};

async function loadArticles() {
  try {
    articles.value = await api.get('/articles') as Article[];
    const queryArticleId = Number(route.query.article_id);
    const queried = articles.value.find((article) => article.id === queryArticleId);
    articleId.value = queried?.id || articles.value[0]?.id || '';
  } catch (error: any) {
    notify(error.message || 'No se pudieron cargar los artículos', 'error');
  }
}

async function loadWarehouses() {
  try {
    warehouses.value = await api.get('/warehouses') as Warehouse[];
  } catch (error: any) {
    notify(error.message || 'No se pudieron cargar los almacenes', 'error');
  }
}

async function loadCosts() {
  window.clearTimeout(searchTimer);
  if (!articleId.value) {
    movements.value = [];
    selected.value = null;
    response.value = null;
    return;
  }

  loading.value = true;
  try {
    const params = new URLSearchParams();
    params.set('article_id', String(articleId.value));
    if (warehouseId.value) params.set('warehouse_id', String(warehouseId.value));
    if (movementType.value) params.set('movement_type', movementType.value);
    if (from.value) params.set('from', from.value);
    if (to.value) params.set('to', to.value);
    if (search.value.trim()) params.set('q', search.value.trim());

    const result = await api.get(`/inventory/article-costs?${params.toString()}`) as ArticleCostResponse;
    response.value = result;
    movements.value = result.movements || [];
    selected.value = movements.value.find((movement) => movement.id === selected.value?.id)
      || movements.value[movements.value.length - 1]
      || null;
  } catch (error: any) {
    notify(error.message || 'No se pudo cargar el costo de artículos', 'error');
  } finally {
    loading.value = false;
  }
}

function scheduleSearch() {
  window.clearTimeout(searchTimer);
  searchTimer = window.setTimeout(loadCosts, 300);
}

function movementTypeLabel(value?: string | null) {
  if (value === 'saldo_inicial') return 'Saldo inicial';
  if (value === 'entrada_recepcion') return 'Entrada por liquidación';
  if (value === 'salida_venta') return 'Despacho de venta';
  if (value === 'salida_ajuste') return 'Salida de inventario';
  if (value === 'transferencia_salida') return 'Transferencia (salida)';
  if (value === 'transferencia_entrada') return 'Transferencia (entrada)';
  return 'Otro movimiento';
}

function sourceTypeLabel(value?: string | null) {
  const labels: Record<string, string> = {
    goods_receipt: 'Liquidación de mercancía',
    purchase_invoice: 'Factura de compra',
    sales_invoice: 'Factura de venta',
    sales_invoice_edit: 'Edición de factura',
    sales_invoice_void: 'Anulación de factura',
    sales_delivery: 'Despacho de venta',
    sales_delivery_edit: 'Edición de despacho',
    sales_delivery_void: 'Anulación de despacho',
    credit_note: 'Nota de crédito',
    inventory_exit: 'Salida de inventario',
    inventory_transfer: 'Transferencia',
    anulacion_factura_compra: 'Anulación de compra',
    migration: 'Migración'
  };
  return value ? (labels[value] || value) : '';
}

function accountingSourceType(value?: string | null) {
  if (!value) return '';
  if (value.startsWith('sales_invoice')) return 'sales_invoice';
  if (value.startsWith('sales_delivery')) return 'sales_delivery';
  if (value === 'anulacion_factura_compra') return 'purchase_invoice';
  return value;
}

function documentPath(movement: CostMovement) {
  const base = documentRoutes[movement.source_type || ''];
  if (!base || !movement.source_id) return '';
  return `${base}?open=${movement.source_id}`;
}

function openDocument(movement: CostMovement) {
  const path = documentPath(movement);
  if (path) router.push(path);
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
  if (route.query.warehouse_id) warehouseId.value = String(route.query.warehouse_id);
  await Promise.all([loadArticles(), loadWarehouses()]);
  await loadCosts();
});
</script>
