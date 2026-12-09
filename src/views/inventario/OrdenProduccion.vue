<template>
  <div>
    <PageHeader
      eyebrow="Inventario"
      title="Producción · Producto terminado"
      subtitle="Consume materia prima al CPP, capitaliza mano de obra y CIF, y recibe el producto terminado."
    >
      <template #actions>
        <button type="button" class="btn btn-accent" @click="openCreate">Nueva orden</button>
      </template>
    </PageHeader>

    <section v-if="showForm" class="card card-padded mb-5">
      <div class="flex items-center justify-between gap-3">
        <div>
          <h2 class="section-title">{{ form.id ? 'Editar orden' : 'Nueva orden de producción' }}</h2>
          <p class="mt-1 text-xs text-slate-400">Los materiales se toman de la receta activa del producto y se escalan por la cantidad.</p>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" @click="closeForm">Cancelar</button>
      </div>

      <div class="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div class="xl:col-span-2">
          <label class="label" for="op-product">Producto terminado</label>
          <select id="op-product" v-model="form.articleId" class="select" :disabled="Boolean(form.id)">
            <option :value="null">Seleccione un producto</option>
            <option v-for="article in finishedArticles" :key="article.id" :value="article.id">
              {{ article.code }} · {{ article.name }}
            </option>
          </select>
        </div>
        <div>
          <label class="label" for="op-warehouse">Almacén</label>
          <select id="op-warehouse" v-model="form.warehouseId" class="select">
            <option :value="null">Seleccione un almacén</option>
            <option v-for="warehouse in activeWarehouses" :key="warehouse.id" :value="warehouse.id">
              {{ warehouse.code }} · {{ warehouse.name }}
            </option>
          </select>
        </div>
        <div>
          <label class="label" for="op-date">Fecha</label>
          <input id="op-date" v-model="form.date" type="date" class="input" />
        </div>
        <div>
          <label class="label" for="op-qty">Cantidad a producir (unidad base)</label>
          <input id="op-qty" v-model.number="form.qty" type="number" min="0" step="0.0001" class="input text-right" />
        </div>
        <div class="xl:col-span-3">
          <label class="label" for="op-notes">Comentario</label>
          <input id="op-notes" v-model="form.notes" type="text" class="input" placeholder="Opcional" />
        </div>
      </div>

      <p v-if="!finishedArticles.length" class="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-700">
        No hay artículos de tipo “Producto terminado”. Créelos en el catálogo de artículos.
      </p>
      <p v-if="formError" class="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{{ formError }}</p>

      <div class="mt-4 flex justify-end gap-2">
        <button type="button" class="btn btn-secondary" @click="closeForm">Cancelar</button>
        <button type="button" class="btn btn-primary" :disabled="saving" @click="save">
          {{ saving ? 'Guardando…' : (form.id ? 'Guardar cambios' : 'Crear orden') }}
        </button>
      </div>
    </section>

    <section v-if="selectedOrder" class="card card-padded mb-5">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div class="flex items-center gap-2">
            <h2 class="section-title">{{ selectedOrder.order_number }}</h2>
            <StatusBadge :status="selectedOrder.status" />
          </div>
          <p class="mt-1 text-xs text-slate-400">
            {{ formatDate(selectedOrder.date) }} · {{ selectedOrder.warehouse_code }} · {{ selectedOrder.warehouse_name }}
          </p>
          <p class="mt-1 text-sm text-slate-600">
            {{ selectedOrder.article_name }} <span class="text-xs text-slate-400">{{ selectedOrder.article_code }}</span>
            · {{ formatQty(selectedOrder.qty) }} {{ selectedOrder.article_uom || 'UN' }}
          </p>
        </div>
        <div class="flex flex-wrap items-center justify-end gap-2">
          <button v-if="selectedOrder.status === 'Borrador'" type="button" class="btn btn-secondary btn-sm" @click="editOrder(selectedOrder)">Editar</button>
          <button v-if="selectedOrder.status === 'Borrador'" type="button" class="btn btn-primary btn-sm" :disabled="acting" @click="confirmOrder">Confirmar</button>
          <button v-if="selectedOrder.status === 'Confirmada'" type="button" class="btn btn-primary btn-sm" :disabled="acting" @click="finishOrder">Finalizar</button>
          <button v-if="['Borrador','Confirmada'].includes(selectedOrder.status)" type="button" class="btn btn-ghost btn-sm !text-red-600" @click="openVoid">Anular</button>
          <button type="button" class="btn btn-secondary btn-sm" @click="openPrint(selectedOrder)">Imprimir</button>
          <button type="button" class="btn btn-ghost btn-sm" @click="selectedOrder = null">Cerrar</button>
        </div>
      </div>

      <div class="mt-5 grid gap-4 lg:grid-cols-3">
        <div class="lg:col-span-2">
          <h3 class="text-sm font-semibold text-slate-700">Materiales</h3>
          <div class="mt-2 overflow-x-auto">
            <table class="table-base min-w-[560px]">
              <thead>
                <tr>
                  <th>Artículo</th>
                  <th class="text-right">Cant. base</th>
                  <th class="text-right">Costo unit.</th>
                  <th class="text-right">Costo total</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="!selectedOrder.materials?.length">
                  <td colspan="4" class="empty-row">Sin materiales.</td>
                </tr>
                <tr v-for="material in selectedOrder.materials || []" :key="material.id">
                  <td>
                    <span class="font-medium text-slate-800">{{ material.article_name }}</span>
                    <span class="ml-1 text-xs text-slate-400">{{ material.article_code }}</span>
                  </td>
                  <td class="text-right">{{ formatQty(material.base_qty) }}</td>
                  <td class="text-right">{{ money4(material.unit_cost) }}</td>
                  <td class="text-right font-semibold text-slate-800">{{ money(material.total_cost) }}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="mt-4 flex items-center justify-between">
            <h3 class="text-sm font-semibold text-slate-700">Mano de obra y CIF</h3>
            <span class="text-xs text-slate-400">Se capitalizan al finalizar</span>
          </div>
          <div class="mt-2 overflow-x-auto">
            <table class="table-base min-w-[480px]">
              <thead>
                <tr>
                  <th>Tipo</th>
                  <th>Descripción</th>
                  <th class="text-right">Monto</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="!selectedOrder.costs?.length">
                  <td colspan="3" class="empty-row">Sin costos agregados.</td>
                </tr>
                <tr v-for="cost in selectedOrder.costs || []" :key="cost.id">
                  <td>
                    <span class="badge" :class="cost.kind === 'overhead' ? 'bg-amber-50 text-amber-700' : 'bg-cyan-50 text-cyan-700'">
                      {{ cost.kind === 'overhead' ? 'CIF' : 'Mano de obra' }}
                    </span>
                  </td>
                  <td>{{ cost.description || '—' }}</td>
                  <td class="text-right font-semibold text-slate-800">{{ money(cost.amount) }}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div v-if="['Borrador','Confirmada'].includes(selectedOrder.status)" class="mt-4 grid gap-2 rounded-xl bg-slate-50 p-3 sm:grid-cols-[130px_1fr_130px_auto] sm:items-end">
            <div>
              <label class="label" for="cost-kind">Tipo</label>
              <select id="cost-kind" v-model="costForm.kind" class="select">
                <option value="labor">Mano de obra</option>
                <option value="overhead">CIF</option>
              </select>
            </div>
            <div>
              <label class="label" for="cost-desc">Descripción</label>
              <input id="cost-desc" v-model="costForm.description" type="text" class="input" placeholder="Opcional" />
            </div>
            <div>
              <label class="label" for="cost-amount">Monto</label>
              <input id="cost-amount" v-model.number="costForm.amount" type="number" min="0" step="0.01" class="input text-right" />
            </div>
            <button type="button" class="btn btn-secondary" :disabled="acting" @click="addCost">Agregar costo</button>
          </div>
        </div>

        <div class="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
          <h3 class="text-sm font-semibold text-slate-700">Resumen de costo</h3>
          <dl class="mt-3 space-y-2 text-sm">
            <div class="flex justify-between"><dt class="text-slate-500">Materiales</dt><dd class="font-semibold">{{ money(selectedOrder.total_materials) }}</dd></div>
            <div class="flex justify-between"><dt class="text-slate-500">Mano de obra</dt><dd class="font-semibold">{{ money(selectedOrder.total_labor) }}</dd></div>
            <div class="flex justify-between"><dt class="text-slate-500">CIF</dt><dd class="font-semibold">{{ money(selectedOrder.total_overhead) }}</dd></div>
            <div class="mt-2 flex justify-between border-t border-slate-200 pt-2 text-base"><dt class="font-bold text-[#273e50]">Costo total</dt><dd class="font-bold text-[#273e50]">{{ money(selectedOrder.total_cost) }}</dd></div>
            <div class="flex justify-between"><dt class="text-slate-500">Costo unitario</dt><dd class="font-semibold">{{ money4(selectedOrder.unit_cost) }}</dd></div>
          </dl>
          <p v-if="selectedOrder.notes" class="mt-3 text-xs text-slate-500">{{ selectedOrder.notes }}</p>
        </div>
      </div>
    </section>

    <section class="card">
      <div class="border-b border-slate-100 p-4">
        <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <div>
            <label class="label" for="op-filter-status">Estado</label>
            <select id="op-filter-status" v-model="filters.status" class="select" @change="loadOrders">
              <option value="">Todos</option>
              <option value="Borrador">Borrador</option>
              <option value="Confirmada">Confirmada</option>
              <option value="Terminada">Terminada</option>
            </select>
          </div>
          <div>
            <label class="label" for="op-filter-from">Desde</label>
            <input id="op-filter-from" v-model="filters.from" type="date" class="input" @change="loadOrders" />
          </div>
          <div>
            <label class="label" for="op-filter-to">Hasta</label>
            <input id="op-filter-to" v-model="filters.to" type="date" class="input" @change="loadOrders" />
          </div>
          <div>
            <label class="label" for="op-filter-search">Buscar</label>
            <input id="op-filter-search" v-model="filters.search" type="text" class="input" placeholder="Orden o producto" @input="scheduleSearch" />
          </div>
        </div>
      </div>
      <div class="overflow-x-auto">
        <table class="table-base min-w-[900px]">
          <thead>
            <tr>
              <th>Orden</th>
              <th>Fecha</th>
              <th>Producto</th>
              <th class="text-right">Cantidad</th>
              <th class="text-right">Costo total</th>
              <th class="text-right">Costo unit.</th>
              <th>Estado</th>
              <th class="text-right">Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td colspan="8" class="empty-row">Cargando órdenes…</td>
            </tr>
            <tr v-else-if="!orders.length">
              <td colspan="8" class="p-0">
                <EmptyState
                  title="Sin órdenes de producción"
                  description="Genera una orden a partir de una receta para fabricar producto terminado."
                  action-label="Nueva orden"
                  @action="openCreate"
                />
              </td>
            </tr>
            <template v-else>
              <tr v-for="order in orders" :key="order.id">
                <td class="font-bold text-[#273e50]">{{ order.order_number }}</td>
                <td>{{ formatDate(order.date) }}</td>
                <td>
                  <span class="font-medium text-slate-800">{{ order.article_name }}</span>
                  <span class="ml-1 text-xs text-slate-400">{{ order.article_code }}</span>
                </td>
                <td class="text-right">{{ formatQty(order.qty) }}</td>
                <td class="text-right font-semibold text-slate-800">{{ money(order.total_cost) }}</td>
                <td class="text-right">{{ money4(order.unit_cost) }}</td>
                <td><StatusBadge :status="order.status" /></td>
                <td>
                  <div class="flex justify-end gap-1">
                    <button type="button" class="btn btn-ghost btn-sm" @click="showDetails(order)">Ver</button>
                    <button type="button" class="btn btn-ghost btn-sm" @click="openPrint(order)">Imprimir</button>
                  </div>
                </td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>
    </section>

    <div v-if="voiding" class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div class="w-full max-w-md rounded-xl bg-white p-5 shadow-xl">
        <h3 class="text-base font-bold text-[#273e50]">Anular orden {{ selectedOrder?.order_number }}</h3>
        <p class="mt-2 text-xs text-slate-500">Si la orden estaba confirmada, se devuelve el material al inventario y se revierte la contabilidad.</p>
        <label class="label mt-3" for="void-reason">Motivo</label>
        <input id="void-reason" v-model="voidReason" type="text" class="input" placeholder="Motivo de la anulación" />
        <div class="mt-4 flex justify-end gap-2">
          <button type="button" class="btn btn-secondary" @click="voiding = false">Cancelar</button>
          <button type="button" class="btn btn-primary" :disabled="acting" @click="voidOrder">Anular</button>
        </div>
      </div>
    </div>

    <OrdenProduccionPrint :open="printOpen" :data="printData" @close="printOpen = false" />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { api } from '../../services/api';
import { notify } from '../../composables/useToast';
import type { Article, ProductionOrder, Warehouse } from '../../types';
import PageHeader from '../../components/PageHeader.vue';
import EmptyState from '../../components/EmptyState.vue';
import StatusBadge from '../../components/StatusBadge.vue';
import OrdenProduccionPrint from './OrdenProduccionPrint.vue';

const orders = ref<ProductionOrder[]>([]);
const articles = ref<Article[]>([]);
const warehouses = ref<Warehouse[]>([]);
const selectedOrder = ref<ProductionOrder | null>(null);
const loading = ref(false);
const saving = ref(false);
const acting = ref(false);
const showForm = ref(false);
const formError = ref('');
const voiding = ref(false);
const voidReason = ref('');
const printOpen = ref(false);
const printData = ref<ProductionOrder | null>(null);
const filters = ref({ status: '', from: '', to: '', search: '' });
const costForm = ref({ kind: 'labor' as 'labor' | 'overhead', description: '', amount: 0 });
const form = ref(emptyForm());
let searchTimer: number | undefined;

const finishedArticles = computed(() => articles.value.filter((a) => a.item_type === 'producto_terminado' && Number(a.is_active) === 1));
const activeWarehouses = computed(() => warehouses.value.filter((w) => Number(w.is_active) === 1));

function today() {
  return new Date().toISOString().slice(0, 10);
}

function emptyForm() {
  const preferred = warehouses.value.find((w) => w.is_default && w.is_active) || warehouses.value.find((w) => w.is_active);
  return {
    id: null as number | null,
    articleId: null as number | null,
    warehouseId: (preferred?.id ?? null) as number | null,
    date: today(),
    qty: 1 as number | string,
    notes: ''
  };
}

async function loadArticles() {
  try {
    articles.value = (await api.get('/articles') as Article[]) || [];
  } catch (error: any) {
    notify(error.message || 'No se pudieron cargar los artículos', 'error');
  }
}

async function loadWarehouses() {
  try {
    warehouses.value = (await api.get('/warehouses') as Warehouse[]) || [];
  } catch (error: any) {
    notify(error.message || 'No se pudieron cargar los almacenes', 'error');
  }
}

async function loadOrders() {
  window.clearTimeout(searchTimer);
  loading.value = true;
  try {
    const params = new URLSearchParams();
    if (filters.value.status) params.set('status', filters.value.status);
    if (filters.value.from) params.set('from', filters.value.from);
    if (filters.value.to) params.set('to', filters.value.to);
    if (filters.value.search.trim()) params.set('q', filters.value.search.trim());
    const query = params.toString();
    orders.value = (await api.get(`/production-orders${query ? `?${query}` : ''}`) as ProductionOrder[]) || [];
  } catch (error: any) {
    notify(error.message || 'No se pudieron cargar las órdenes', 'error');
  } finally {
    loading.value = false;
  }
}

function scheduleSearch() {
  window.clearTimeout(searchTimer);
  searchTimer = window.setTimeout(loadOrders, 300);
}

function openCreate() {
  form.value = emptyForm();
  formError.value = '';
  showForm.value = true;
}

function closeForm() {
  showForm.value = false;
  formError.value = '';
}

function editOrder(order: ProductionOrder) {
  form.value = {
    id: order.id,
    articleId: order.article_id,
    warehouseId: order.warehouse_id,
    date: order.date.slice(0, 10),
    qty: order.qty,
    notes: order.notes || ''
  };
  formError.value = '';
  showForm.value = true;
}

function validate() {
  if (!form.value.articleId) return 'Selecciona el producto terminado.';
  if (!form.value.warehouseId) return 'Selecciona el almacén.';
  if (!form.value.date) return 'Selecciona la fecha.';
  if (!Number(form.value.qty) || Number(form.value.qty) <= 0) return 'La cantidad debe ser mayor que cero.';
  return '';
}

async function save() {
  formError.value = validate();
  if (formError.value) return;
  saving.value = true;
  try {
    const payload = {
      article_id: form.value.articleId,
      warehouse_id: form.value.warehouseId,
      date: form.value.date,
      qty: Number(form.value.qty),
      notes: form.value.notes.trim()
    };
    const saved = form.value.id
      ? await api.put(`/production-orders/${form.value.id}`, payload) as ProductionOrder
      : await api.post('/production-orders', payload) as ProductionOrder;
    notify(form.value.id ? 'Orden actualizada.' : 'Orden creada.', 'success');
    showForm.value = false;
    selectedOrder.value = saved;
    await loadOrders();
  } catch (error: any) {
    formError.value = error.message || 'No se pudo guardar la orden';
    notify(formError.value, 'error');
  } finally {
    saving.value = false;
  }
}

async function showDetails(order: ProductionOrder) {
  try {
    selectedOrder.value = await api.get(`/production-orders/${order.id}`) as ProductionOrder;
  } catch (error: any) {
    notify(error.message || 'No se pudo cargar la orden', 'error');
  }
}

async function refreshSelected() {
  if (!selectedOrder.value) return;
  selectedOrder.value = await api.get(`/production-orders/${selectedOrder.value.id}`) as ProductionOrder;
}

async function confirmOrder() {
  if (!selectedOrder.value) return;
  acting.value = true;
  try {
    selectedOrder.value = await api.post(`/production-orders/${selectedOrder.value.id}/confirm`, {}) as ProductionOrder;
    notify('Orden confirmada. Se consumieron los materiales.', 'success');
    await loadOrders();
  } catch (error: any) {
    notify(error.message || 'No se pudo confirmar la orden', 'error');
  } finally {
    acting.value = false;
  }
}

async function addCost() {
  if (!selectedOrder.value) return;
  if (!Number(costForm.value.amount) || Number(costForm.value.amount) <= 0) {
    notify('Indica un monto mayor que cero.', 'warning');
    return;
  }
  acting.value = true;
  try {
    selectedOrder.value = await api.post(`/production-orders/${selectedOrder.value.id}/costs`, {
      kind: costForm.value.kind,
      description: costForm.value.description.trim(),
      amount: Number(costForm.value.amount)
    }) as ProductionOrder;
    costForm.value = { kind: 'labor', description: '', amount: 0 };
    notify('Costo agregado.', 'success');
  } catch (error: any) {
    notify(error.message || 'No se pudo agregar el costo', 'error');
  } finally {
    acting.value = false;
  }
}

async function finishOrder() {
  if (!selectedOrder.value) return;
  acting.value = true;
  try {
    selectedOrder.value = await api.post(`/production-orders/${selectedOrder.value.id}/finish`, {}) as ProductionOrder;
    notify('Orden finalizada. Producto terminado recibido en inventario.', 'success');
    await loadOrders();
  } catch (error: any) {
    notify(error.message || 'No se pudo finalizar la orden', 'error');
  } finally {
    acting.value = false;
  }
}

function openVoid() {
  voidReason.value = '';
  voiding.value = true;
}

async function voidOrder() {
  if (!selectedOrder.value) return;
  acting.value = true;
  try {
    await api.post(`/production-orders/${selectedOrder.value.id}/void`, { reason: voidReason.value.trim() });
    notify('Orden anulada.', 'success');
    voiding.value = false;
    selectedOrder.value = null;
    await loadOrders();
  } catch (error: any) {
    notify(error.message || 'No se pudo anular la orden', 'error');
  } finally {
    acting.value = false;
  }
}

async function openPrint(order: ProductionOrder) {
  try {
    printData.value = await api.get(`/production-orders/${order.id}`) as ProductionOrder;
    printOpen.value = true;
  } catch (error: any) {
    notify(error.message || 'No se pudo preparar la impresión', 'error');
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
  await Promise.all([loadArticles(), loadWarehouses()]);
  form.value = emptyForm();
  await loadOrders();
});
</script>
