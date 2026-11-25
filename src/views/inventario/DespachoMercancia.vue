<template>
  <div>
    <PageHeader
      :eyebrow="view === 'list' ? 'Inventario' : 'Despacho de mercancía'"
      :title="headerTitle"
      :subtitle="headerSubtitle"
    >
      <template #actions>
        <button v-if="view === 'list'" type="button" class="btn btn-accent" @click="openCreate">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          Nuevo despacho
        </button>
        <template v-else>
          <button type="button" class="btn btn-secondary" @click="backToList">Volver</button>
          <button v-if="view === 'create'" type="button" class="btn btn-secondary" :disabled="saving" @click="saveDraft">Guardar borrador</button>
          <button v-if="view === 'create'" type="button" class="btn btn-primary" :disabled="saving" @click="handleSubmit">
            {{ saving ? 'Guardando…' : editingId ? 'Guardar cambios' : 'Guardar y confirmar' }}
          </button>
          <button v-if="view === 'details' && selectedDelivery?.status !== 'Confirmada'" type="button" class="btn btn-secondary" @click="editSelected">Editar</button>
          <button v-if="view === 'details' && selectedDelivery?.status === 'Borrador'" type="button" class="btn btn-primary" @click="confirmSelected">Confirmar salida</button>
        </template>
      </template>
    </PageHeader>

    <template v-if="view === 'list'">
      <section class="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div class="stat-card">
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Despachos</p>
          <p class="mt-1 text-2xl font-bold text-[#273e50]">{{ filteredDeliveries.length }}</p>
        </div>
        <div class="stat-card">
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Borradores</p>
          <p class="mt-1 text-2xl font-bold text-amber-600">{{ deliveries.filter((delivery) => delivery.status === 'Borrador').length }}</p>
        </div>
        <div class="stat-card">
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Artículos despachados</p>
          <p class="mt-1 text-2xl font-bold text-[#273e50]">{{ deliveredItems }}</p>
        </div>
      </section>

      <section class="card overflow-hidden">
        <div class="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <input v-model="listSearch" type="search" class="input w-full sm:max-w-xs" placeholder="Buscar por número o cliente…" />
          <select v-model="statusFilter" class="select w-full sm:w-44">
            <option value="">Todos los estados</option>
            <option v-for="status in statuses" :key="status" :value="status">{{ status }}</option>
          </select>
        </div>
        <div class="overflow-x-auto">
          <table class="table-base min-w-[800px]">
            <thead>
              <tr>
                <th>Despacho #</th>
                <th>Pedido</th>
                <th>Cliente</th>
                <th>Fecha</th>
                <th>Almacén</th>
                <th class="text-right">Ítems</th>
                <th>Estado</th>
                <th class="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="loading"><td colspan="8" class="empty-row">Cargando despachos…</td></tr>
              <tr v-else-if="!filteredDeliveries.length">
                <td colspan="8" class="p-0">
                  <EmptyState title="No hay despachos" description="Registra un despacho desde un pedido para descontar el inventario." action-label="Nuevo despacho" @action="openCreate" />
                </td>
              </tr>
              <template v-else>
                <tr v-for="delivery in filteredDeliveries" :key="delivery.id">
                  <td><button type="button" class="font-bold text-[#273e50] hover:text-[#00b3a0]" @click="viewDetails(delivery)">{{ documentNumber(delivery) }}</button></td>
                  <td class="text-xs text-slate-500">{{ delivery.sale_order_id ? `#${delivery.sale_order_id}` : '—' }}</td>
                  <td>{{ delivery.customer_name || '—' }}</td>
                  <td>{{ formatDate(delivery.date) }}</td>
                  <td>{{ delivery.warehouse_code || (delivery.warehouse_id ? `#${delivery.warehouse_id}` : '—') }}</td>
                  <td class="text-right font-semibold">{{ delivery.item_count ?? (delivery.items || []).length }}</td>
                  <td><StatusBadge :status="delivery.status" /></td>
                  <td>
                    <div class="flex justify-end gap-1">
                      <button v-if="delivery.status === 'Borrador'" type="button" class="btn btn-ghost btn-sm text-emerald-600" @click="openEdit(delivery)">Editar</button>
                      <button type="button" class="btn btn-ghost btn-sm text-[#00b3a0]" @click="viewStockMovement(delivery)">Inventario</button>
                      <button v-if="delivery.status === 'Borrador'" type="button" class="btn btn-ghost btn-sm text-red-500" @click="voidDelivery(delivery)">Anular</button>
                    </div>
                  </td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>
      </section>
    </template>

    <template v-else-if="view === 'create'">
      <form id="delivery-form" class="space-y-5" @submit.prevent="handleSubmit">
        <section class="card-padded">
          <h2 class="section-title">Datos del despacho</h2>
          <div class="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <div class="md:col-span-2">
              <label class="label" for="delivery-order">Pedido</label>
              <select id="delivery-order" v-model.number="form.orderId" class="select" @change="onOrderChange">
                <option :value="0">Sin pedido</option>
                <option v-for="order in availableOrders" :key="order.id" :value="order.id">
                  {{ order.internal_number || `PED-${String(order.id).padStart(6, '0')}` }} · {{ order.customer_name || '—' }}
                </option>
              </select>
            </div>
            <div><label class="label" for="delivery-date">Fecha</label><input id="delivery-date" v-model="form.date" type="date" class="input" required /></div>
            <div>
              <label class="label" for="delivery-warehouse">Almacén</label>
              <select id="delivery-warehouse" v-model.number="form.warehouseId" class="select">
                <option v-for="warehouse in activeWarehouses" :key="warehouse.id" :value="warehouse.id">{{ warehouse.code }} · {{ warehouse.name }}</option>
              </select>
            </div>
            <div><label class="label" for="delivered-to">Recibido por</label><input id="delivered-to" v-model="form.deliveredTo" class="input" placeholder="Nombre de quien recibe" /></div>
            <div class="md:col-span-2 xl:col-span-3">
              <label class="label" for="delivery-notes">Notas de despacho</label>
              <input id="delivery-notes" v-model="form.notes" class="input" placeholder="Opcional" />
            </div>
          </div>
          <p class="mt-3 text-xs font-medium text-teal-700">Al confirmar se registra la salida de inventario de los artículos listados.</p>
        </section>

        <section class="card-padded">
          <h2 class="section-title">Artículos a despachar</h2>
          <div class="mt-4"><SaleDocumentLines v-model="form.items" mode="despacho" :warehouse-id="form.warehouseId" /></div>
          <p v-if="formError" class="mt-3 text-sm font-medium text-rose-600">{{ formError }}</p>
        </section>
      </form>
    </template>

    <template v-else-if="view === 'details' && selectedDelivery">
      <div class="space-y-5">
        <section class="card-padded">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 class="text-xl font-bold text-[#273e50]">{{ documentNumber(selectedDelivery) }}</h2>
              <p class="mt-1 text-sm text-slate-500">{{ selectedDelivery.customer_name || '—' }} · {{ formatDate(selectedDelivery.date) }}</p>
            </div>
            <StatusBadge :status="selectedDelivery.status" />
          </div>
          <div class="mt-5 grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <div><p class="text-xs text-slate-400">Pedido</p><p class="font-semibold">{{ selectedDelivery.sale_order_id ? `#${selectedDelivery.sale_order_id}` : '—' }}</p></div>
            <div><p class="text-xs text-slate-400">Factura</p><p class="font-semibold">{{ selectedDelivery.sales_invoice_id ? `#${selectedDelivery.sales_invoice_id}` : '—' }}</p></div>
            <div><p class="text-xs text-slate-400">Recibido por</p><p class="font-semibold">{{ selectedDelivery.delivered_to || '—' }}</p></div>
            <div><p class="text-xs text-slate-400">Notas</p><p class="font-semibold">{{ selectedDelivery.notes || '—' }}</p></div>
          </div>
        </section>

        <section class="card overflow-hidden">
          <div class="border-b border-slate-200 p-4"><h2 class="section-title">Artículos</h2></div>
          <div class="overflow-x-auto">
            <table class="table-base">
              <thead><tr><th>Código</th><th>Artículo</th><th>U/M</th><th class="text-right">Cantidad</th></tr></thead>
              <tbody>
                <tr v-for="item in selectedDelivery.items || []" :key="item.id || 0">
                  <td class="font-mono text-xs">{{ item.code || '—' }}</td>
                  <td>{{ item.name || '—' }}</td>
                  <td>{{ item.uom || '—' }}</td>
                  <td class="text-right font-semibold">{{ formatQty(item.qty) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <DocumentRelationsTabs
          source-type="sales_delivery"
          :source-id="selectedDelivery.id"
          :source-number="documentNumber(selectedDelivery)"
        >
          <div class="flex flex-wrap gap-2 pt-4">
            <button v-if="selectedDelivery.sale_order_id" type="button" class="btn btn-secondary btn-sm" @click="goToOrder(selectedDelivery.sale_order_id)">Ver pedido</button>
            <button v-if="selectedDelivery.sales_invoice_id" type="button" class="btn btn-secondary btn-sm" @click="goToInvoice(selectedDelivery.sales_invoice_id)">Ver factura</button>
            <button type="button" class="btn btn-secondary btn-sm" @click="viewStockMovement(selectedDelivery)">Ver movimiento de inventario</button>
          </div>
        </DocumentRelationsTabs>
      </div>
    </template>

    <ReasonModal
      :open="!!voidTarget"
      title="Anular despacho"
      :message="`Se anulará el despacho ${voidTarget ? documentNumber(voidTarget) : ''} y se revertirá la salida de inventario.`"
      confirm-label="Anular despacho"
      :busy="voiding"
      @cancel="voidTarget = null"
      @confirm="confirmVoid"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { api } from '../../services/api';
import { notify } from '../../composables/useToast';
import type { SaleDelivery, SaleDocumentLineForm, SaleInvoice, SaleOrder, Warehouse } from '../../types';
import PageHeader from '../../components/PageHeader.vue';
import EmptyState from '../../components/EmptyState.vue';
import StatusBadge from '../../components/StatusBadge.vue';
import SaleDocumentLines from '../../components/SaleDocumentLines.vue';
import ReasonModal from '../../components/ReasonModal.vue';
import DocumentRelationsTabs from '../../components/accounting/DocumentRelationsTabs.vue';

const route = useRoute();
const router = useRouter();

const loading = ref(false);
const saving = ref(false);
const listSearch = ref('');
const statusFilter = ref('');
const deliveries = ref<SaleDelivery[]>([]);
const orders = ref<SaleOrder[]>([]);
const warehouses = ref<Warehouse[]>([]);
const selectedDelivery = ref<SaleDelivery | null>(null);
const view = ref<'list' | 'create' | 'details'>('list');
const editingId = ref<number | null>(null);
const formError = ref('');
const voidTarget = ref<SaleDelivery | null>(null);
const voiding = ref(false);
let lineKey = 1;
const form = ref(createForm());

const statuses = computed(() => Array.from(new Set(deliveries.value.map((delivery) => delivery.status).filter(Boolean))));
const filteredDeliveries = computed(() => {
  const term = listSearch.value.trim().toLowerCase();
  return deliveries.value.filter((delivery) =>
    (!statusFilter.value || delivery.status === statusFilter.value)
    && (!term || `${documentNumber(delivery)} ${delivery.customer_name || ''}`.toLowerCase().includes(term))
  );
});
const deliveredItems = computed(() => deliveries.value.reduce((total, delivery) => total + Number(delivery.item_count ?? (delivery.items || []).length), 0));
const availableOrders = computed(() => orders.value.filter((order) => order.status !== 'Anulada'));
const activeWarehouses = computed(() => warehouses.value.filter((warehouse) => Number(warehouse.is_active) === 1));
const headerTitle = computed(() => (view.value === 'list' ? 'Despachos de mercancía' : view.value === 'create' ? (editingId.value ? 'Editar despacho' : 'Nuevo despacho') : documentNumber(selectedDelivery.value)));
const headerSubtitle = computed(() => (view.value === 'list' ? 'Salidas de inventario asociadas a pedidos o facturas.' : view.value === 'create' ? 'Confirma las cantidades que salen del almacén.' : 'Detalle del despacho y su movimiento de inventario.'));

function today() {
  return new Date().toISOString().slice(0, 10);
}

function emptyLine(): SaleDocumentLineForm {
  return { key: lineKey++, search: '', article_id: null, code: '', name: '', uom: '', base_uom: '', conversion_factor: 1, qty: 1 };
}

function createForm() {
  return {
    orderId: 0,
    facturaId: 0,
    date: today(),
    warehouseId: 0,
    deliveredTo: '',
    notes: '',
    items: [emptyLine()] as SaleDocumentLineForm[]
  };
}

function documentNumber(delivery: SaleDelivery | null) {
  return delivery?.delivery_number || (delivery ? `DES-${String(delivery.id).padStart(6, '0')}` : '—');
}

function formatDate(value?: string | null) {
  return value ? String(value).slice(0, 10) : '—';
}

function formatQty(value: any) {
  return Number(value || 0).toLocaleString('es-DO', { maximumFractionDigits: 4 });
}

function payload(status: string) {
  return {
    sale_order_id: form.value.orderId || null,
    sales_invoice_id: form.value.facturaId || null,
    date: form.value.date,
    warehouse_id: form.value.warehouseId || null,
    delivered_to: form.value.deliveredTo || null,
    notes: form.value.notes || null,
    status,
    movement_type: 'salida_venta',
    items: form.value.items
      .filter((item) => item.article_id)
      .map((item) => ({
        article_id: item.article_id,
        code: item.code,
        name: item.name,
        uom: item.uom || item.base_uom || null,
        base_uom: item.base_uom || item.uom || null,
        conversion_factor: Number(item.conversion_factor || 1) || 1,
        base_qty: Number(item.qty || 0) * (Number(item.conversion_factor || 1) || 1),
        qty: Number(item.qty || 0)
      }))
  };
}

async function loadDeliveries() {
  loading.value = true;
  try {
    deliveries.value = (await api.get('/sales-deliveries') as SaleDelivery[]) || [];
  } catch (error: any) {
    notify(error.message || 'No se pudieron cargar los despachos', 'error');
  } finally {
    loading.value = false;
  }
}

async function loadCatalogs() {
  try {
    const [orderRows, warehouseRows] = await Promise.all([
      api.get('/sales-orders') as Promise<SaleOrder[]>,
      api.get('/warehouses') as Promise<Warehouse[]>
    ]);
    orders.value = orderRows || [];
    warehouses.value = warehouseRows || [];
  } catch (error: any) {
    notify(error.message || 'No se pudieron cargar los catálogos', 'error');
  }
}

function openCreate() {
  editingId.value = null;
  form.value = createForm();
  formError.value = '';
  if (activeWarehouses.value.length) form.value.warehouseId = (activeWarehouses.value.find((warehouse) => Number(warehouse.is_default) === 1) || activeWarehouses.value[0]).id;
  const orderId = Number(route.query.pedido || route.query.order || 0);
  if (orderId) {
    form.value.orderId = orderId;
    onOrderChange();
  }
  const invoiceId = Number(route.query.factura || 0);
  if (invoiceId) void prefillFromInvoice(invoiceId);
  view.value = 'create';
}

async function prefillFromInvoice(invoiceId: number) {
  try {
    const invoice = await api.get(`/sales-invoices/${invoiceId}`) as SaleInvoice;
    form.value.facturaId = invoice.id;
    if (invoice.delivery_date) form.value.date = String(invoice.delivery_date).slice(0, 10);
    if (invoice.delivered_to) form.value.deliveredTo = invoice.delivered_to;
    if (invoice.delivery_notes) form.value.notes = invoice.delivery_notes;
    if (invoice.pedido_id || (['pedido', 'sales_order'].includes(invoice.source_type || '') ? invoice.source_id : 0)) {
      form.value.orderId = Number(invoice.pedido_id || invoice.source_id || 0);
    }
    const rows = (invoice.items || []).map((item) => ({
      key: lineKey++,
      search: `${item.code || ''} · ${item.name || ''}`,
      article_id: Number(item.article_id || 0) || null,
      code: item.code || '',
      name: item.name || '',
      uom: item.uom || item.base_uom || '',
      base_uom: item.base_uom || item.uom || '',
      conversion_factor: Number(item.conversion_factor || 1) || 1,
      qty: Number(item.qty || 0)
    }));
    if (rows.length) form.value.items = rows;
  } catch (error: any) {
    notify(error.message || 'No se pudo cargar la factura', 'error');
  }
}

async function onOrderChange() {
  const summary = orders.value.find((candidate) => candidate.id === form.value.orderId);
  if (!summary) return;
  let order = summary;
  if (!order.items?.length) {
    try {
      order = await api.get(`/sales-orders/${order.id}`) as SaleOrder;
    } catch {
      order = summary;
    }
  }
  if (order.warehouse_id) form.value.warehouseId = Number(order.warehouse_id);
  if (order.delivery_date) form.value.date = String(order.delivery_date).slice(0, 10);
  const rows = (order.items || [])
    .filter((item) => Number(item.qty_pendiente_despachar ?? item.qty ?? 0) > 0.00005)
    .map((item) => ({
      key: lineKey++,
      search: `${item.code || ''} · ${item.name || ''}`,
      article_id: item.article_id ?? null,
      code: item.code || '',
      name: item.name || '',
      uom: item.uom || item.base_uom || '',
      base_uom: item.base_uom || item.uom || '',
      conversion_factor: Number(item.conversion_factor || 1) || 1,
      qty: Number(item.qty_pendiente_despachar ?? item.qty ?? 0)
    }));
  if (rows.length) form.value.items = rows;
  else notify('El pedido ya está despachado en su totalidad.', 'error');
}

function backToList() {
  view.value = 'list';
  selectedDelivery.value = null;
  void router.replace({ path: '/inventario/despachos' });
}

async function openEdit(delivery: SaleDelivery, preloaded?: SaleDelivery) {
  editingId.value = delivery.id;
  formError.value = '';
  try {
    const detail = preloaded || await api.get(`/sales-deliveries/${delivery.id}`) as SaleDelivery;
    selectedDelivery.value = detail;
    form.value = {
      orderId: Number(detail.sale_order_id || 0),
      facturaId: Number(detail.sales_invoice_id || 0),
      date: String(detail.date || today()).slice(0, 10),
      warehouseId: Number(detail.warehouse_id || 0),
      deliveredTo: detail.delivered_to || '',
      notes: detail.notes || '',
      items: (detail.items || []).map((item) => ({
        key: lineKey++,
        search: `${item.code || ''} · ${item.name || ''}`,
        article_id: item.article_id ?? null,
        code: item.code || '',
        name: item.name || '',
        uom: item.uom || item.base_uom || '',
        base_uom: item.base_uom || item.uom || '',
        conversion_factor: Number(item.conversion_factor || 1) || 1,
        qty: Number(item.qty || 0)
      }))
    };
    if (!form.value.items.length) form.value.items = [emptyLine()];
    view.value = 'create';
  } catch (error: any) {
    notify(error.message || 'No se pudo cargar el despacho', 'error');
  }
}

async function viewDetails(delivery: SaleDelivery) {
  try {
    selectedDelivery.value = await api.get(`/sales-deliveries/${delivery.id}`) as SaleDelivery;
  } catch {
    selectedDelivery.value = delivery;
  }
  view.value = 'details';
}

async function persist(status: string) {
  saving.value = true;
  formError.value = '';
  try {
    const body = payload(status);
    const saved = editingId.value
      ? await api.put(`/sales-deliveries/${editingId.value}`, body) as SaleDelivery
      : await api.post('/sales-deliveries', body) as SaleDelivery;
    if (status === 'Confirmada' && saved.status !== 'Confirmada') {
      await api.post(`/sales-deliveries/${saved.id}/confirm`, {});
    }
    await loadDeliveries();
    view.value = 'list';
    notify(`Despacho ${saved.delivery_number || `#${saved.id}`} guardado`, 'success');
  } catch (error: any) {
    formError.value = error.message || 'No se pudo guardar el despacho';
    notify(formError.value, 'error');
  } finally {
    saving.value = false;
  }
}

function saveDraft() {
  void persist('Borrador');
}

function handleSubmit() {
  if (!form.value.items.some((item) => item.article_id && Number(item.qty) > 0)) {
    formError.value = 'Agregue al menos un artículo con cantidad.';
    notify(formError.value, 'warning');
    return;
  }
  void persist('Confirmada');
}

async function confirmDelivery(delivery: SaleDelivery) {
  try {
    await api.post(`/sales-deliveries/${delivery.id}/confirm`, {});
    await loadDeliveries();
    await viewDetails(delivery);
    notify('Salida de inventario registrada', 'success');
  } catch (error: any) {
    notify(error.message || 'No se pudo confirmar el despacho', 'error');
  }
}

function confirmSelected() {
  if (selectedDelivery.value) void confirmDelivery(selectedDelivery.value);
}

function voidDelivery(delivery: SaleDelivery) {
  voidTarget.value = delivery;
}

async function confirmVoid(reason: string) {
  if (!voidTarget.value) return;
  voiding.value = true;
  try {
    await api.post(`/sales-deliveries/${voidTarget.value.id}/void`, { reason });
    voidTarget.value = null;
    await loadDeliveries();
    notify('Despacho anulado', 'success');
  } catch (error: any) {
    notify(error.message || 'No se pudo anular el despacho', 'error');
  } finally {
    voiding.value = false;
  }
}

function goToOrder(orderId: number) {
  void router.push({ path: '/ventas/pedidos', query: { pedido: String(orderId), open: '1' } });
}

function goToInvoice(invoiceId: number) {
  void router.push({ path: '/ventas/facturas', query: { factura: String(invoiceId), open: '1' } });
}

function viewStockMovement(delivery: SaleDelivery) {
  void router.push({ path: '/inventario/movimientos', query: { source_id: String(delivery.id), movement_type: 'salida_venta' } });
}

function editSelected() {
  if (selectedDelivery.value) void openEdit(selectedDelivery.value);
}

async function openFromQuery() {
  const hasOrigin = Boolean(route.query.pedido || route.query.order || route.query.factura);
  const openRaw = String(route.query.open || '');
  if (hasOrigin && (openRaw === '1' || openRaw === 'true')) {
    openCreate();
    return;
  }
  const id = Number(route.query.despacho || route.query.open || route.query.edit);
  if (!id) return;
  try {
    const detail = await api.get(`/sales-deliveries/${id}`) as SaleDelivery;
    if (String(route.query.edit || route.query.editar || '') === String(id)) {
      await openEdit(detail, detail);
      return;
    }
    selectedDelivery.value = detail;
    view.value = 'details';
  } catch (error: any) {
    notify(error.message || 'No se pudo abrir el despacho', 'error');
  }
}

watch(() => route.query, () => { void openFromQuery(); }, { deep: true });

onMounted(async () => {
  await Promise.all([loadCatalogs(), loadDeliveries()]);
  await openFromQuery();
});
</script>
