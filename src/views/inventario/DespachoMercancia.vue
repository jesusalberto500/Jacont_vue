<template>
  <div class="space-y-5">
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
          <button type="button" class="btn btn-secondary" :disabled="saving || voiding || printing" @click="backToList">Volver</button>
          <template v-if="view === 'create'">
            <button type="button" class="btn btn-secondary" :disabled="saving" @click="saveDraft">Guardar borrador</button>
            <button type="button" class="btn btn-accent" :disabled="saving" @click="handleSubmit">
              {{ saving ? 'Guardando…' : editingId ? 'Actualizar borrador' : 'Guardar y confirmar' }}
            </button>
          </template>
          <template v-else-if="selectedDelivery">
            <button
              v-if="selectedDelivery.status === 'Borrador'"
              type="button"
              class="btn btn-accent"
              :disabled="saving || voiding"
              @click="confirmSelected"
            >
              Confirmar salida
            </button>
            <button
              v-if="selectedDelivery.status === 'Borrador'"
              type="button"
              class="btn btn-primary"
              :disabled="saving || voiding"
              @click="editSelected"
            >
              Editar
            </button>
            <button type="button" class="btn btn-secondary" :disabled="printing || voiding" @click="openPrint(selectedDelivery)">
              {{ printing ? 'Preparando…' : 'Imprimir' }}
            </button>
            <div class="relative">
              <button
                type="button"
                class="btn btn-secondary"
                :disabled="voiding"
                :aria-expanded="moreOpen"
                aria-label="Más acciones"
                @click="moreOpen = !moreOpen"
              >
                Más acciones
              </button>
              <div
                v-if="moreOpen"
                class="absolute right-0 z-20 mt-1 w-52 overflow-hidden rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
                @click.stop="moreOpen = false"
              >
                <button
                  v-if="selectedDelivery.movement_number"
                  type="button"
                  class="block w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
                  @click="viewStockMovement(selectedDelivery)"
                >
                  Ver inventario
                </button>
                <button
                  v-if="selectedDelivery.status !== 'Anulada'"
                  type="button"
                  class="block w-full px-3 py-2 text-left text-sm text-rose-600 hover:bg-rose-50"
                  @click="voidDelivery(selectedDelivery)"
                >
                  Anular
                </button>
                <p v-if="!selectedDelivery.movement_number && selectedDelivery.status === 'Anulada'" class="px-3 py-2 text-xs text-slate-400">
                  No hay acciones adicionales.
                </p>
              </div>
            </div>
          </template>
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
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Con salida registrada</p>
          <p class="mt-1 text-2xl font-bold text-[#273e50]">{{ filteredDeliveries.filter((delivery) => delivery.movement_number).length }}</p>
        </div>
      </section>

      <section class="card overflow-hidden">
        <div class="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <input v-model="listSearch" type="search" class="input w-full sm:max-w-xs" placeholder="Buscar por número, pedido, factura o cliente…" />
          <select v-model="statusFilter" class="select w-full sm:w-44">
            <option value="">Todos los estados</option>
            <option v-for="status in statuses" :key="status" :value="status">{{ status }}</option>
          </select>
        </div>
        <div class="overflow-x-auto">
          <table class="table-base min-w-[1000px]">
            <thead>
              <tr>
                <th>Despacho #</th>
                <th>Pedido</th>
                <th>Factura</th>
                <th>Cliente</th>
                <th>Fecha</th>
                <th>Almacén</th>
                <th class="text-right">Ítems</th>
                <th>Estado</th>
                <th class="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="loading"><td colspan="9" class="empty-row">Cargando despachos…</td></tr>
              <tr v-else-if="!filteredDeliveries.length">
                <td colspan="9" class="p-0">
                  <EmptyState
                    :title="deliveries.length ? 'Sin resultados' : 'No hay despachos'"
                    :description="deliveries.length ? 'No hay despachos que coincidan con la búsqueda.' : 'Registra un despacho desde un pedido o directamente desde el almacén.'"
                    action-label="Nuevo despacho"
                    @action="openCreate"
                  />
                </td>
              </tr>
              <template v-else>
                <tr v-for="delivery in filteredDeliveries" :key="delivery.id">
                  <td><button type="button" class="font-bold text-[#273e50] hover:text-[#00b3a0]" @click="viewDetails(delivery)">{{ documentNumber(delivery) }}</button></td>
                  <td class="text-xs text-slate-500">{{ delivery.order_number || '—' }}</td>
                  <td class="text-xs text-slate-500">{{ delivery.invoice_number || '—' }}</td>
                  <td>{{ delivery.customer_name || '—' }}</td>
                  <td>{{ formatDate(delivery.date) }}</td>
                  <td>{{ delivery.warehouse_code || '—' }}</td>
                  <td class="text-right font-semibold">{{ delivery.item_count ?? (delivery.items || []).length }}</td>
                  <td><StatusBadge :status="delivery.status" /></td>
                  <td>
                    <div class="flex justify-end gap-1">
                      <button type="button" class="btn btn-ghost btn-sm text-[#00b3a0]" @click="openPrint(delivery)">Imprimir</button>
                      <button v-if="delivery.status === 'Borrador'" type="button" class="btn btn-ghost btn-sm text-emerald-600" @click="openEdit(delivery)">Editar</button>
                      <button v-if="delivery.movement_number" type="button" class="btn btn-ghost btn-sm text-[#00b3a0]" @click="viewStockMovement(delivery)">Inventario</button>
                      <button v-if="delivery.status !== 'Anulada'" type="button" class="btn btn-ghost btn-sm text-red-500" @click="voidDelivery(delivery)">Anular</button>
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
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h2 class="section-title">Datos del despacho</h2>
            <span class="text-xs font-semibold text-slate-500">{{ editingId ? documentNumber(selectedDelivery) : pendingNumber }}</span>
          </div>
          <div class="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <div>
              <label class="label" for="delivery-customer">Cliente</label>
              <select id="delivery-customer" v-model.number="form.customerId" class="select" :disabled="!!form.orderId || !!form.facturaId">
                <option :value="0" disabled>Seleccione un cliente</option>
                <option v-for="customer in customers" :key="customer.id" :value="customer.id">{{ customer.name }}{{ customer.rnc ? ` · ${customer.rnc}` : '' }}</option>
              </select>
            </div>
            <div>
              <label class="label" for="delivery-order">Pedido</label>
              <select id="delivery-order" v-model.number="form.orderId" class="select" :disabled="saving || !!editingId" @change="onOrderChange">
                <option :value="0">Sin pedido</option>
                <option v-for="order in availableOrders" :key="order.id" :value="order.id">
                  {{ order.internal_number || `PED-${String(order.id).padStart(6, '0')}` }} · {{ order.customer_name || '—' }}
                </option>
              </select>
            </div>
            <div>
              <label class="label" for="delivery-invoice">Factura</label>
              <select id="delivery-invoice" v-model.number="form.facturaId" class="select" :disabled="saving || !!editingId" @change="onInvoiceChange">
                <option :value="0">Sin factura</option>
                <option v-for="invoice in availableInvoices" :key="invoice.id" :value="invoice.id">
                  {{ invoice.internal_number || `VEN-${String(invoice.id).padStart(6, '0')}` }} · {{ invoice.customer_name || '—' }}
                </option>
              </select>
            </div>
            <div><label class="label" for="delivery-date">Fecha</label><input id="delivery-date" v-model="form.date" type="date" class="input" required /></div>
            <div>
              <label class="label" for="delivery-warehouse">Almacén</label>
              <select id="delivery-warehouse" v-model.number="form.warehouseId" class="select">
                <option :value="0" disabled>Seleccione un almacén</option>
                <option v-for="warehouse in activeWarehouses" :key="warehouse.id" :value="warehouse.id">{{ warehouse.code }} · {{ warehouse.name }}</option>
              </select>
            </div>
            <div><label class="label" for="delivered-to">Recibido por</label><input id="delivered-to" v-model="form.deliveredTo" class="input" placeholder="Nombre de quien recibe" /></div>
            <div class="md:col-span-2 xl:col-span-3">
              <label class="label" for="delivery-notes">Comentario de despacho</label>
              <input id="delivery-notes" v-model="form.notes" class="input" placeholder="Opcional" />
            </div>
          </div>
          <p class="mt-3 text-xs font-medium text-teal-700">
            El cliente se toma del pedido o factura cuando están seleccionados. Al confirmar se descuenta el stock y se deja constancia contable de la salida.
          </p>
          <p v-if="editingId" class="mt-1 text-xs text-slate-500">
            Al editar un borrador no se cambian el pedido ni la factura; para vincular otro documento cree un despacho nuevo.
          </p>
        </section>

        <div class="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
          <section class="card-padded">
            <h2 class="section-title">Artículos a despachar</h2>
            <p class="mt-1 text-xs text-slate-500">Solo cantidades y unidades base. Precio, descuento e impuestos no aplican a este documento.</p>
            <div class="mt-4"><SaleDocumentLines v-model="form.items" mode="despacho" :warehouse-id="form.warehouseId" /></div>
            <p v-if="formError" class="mt-3 text-sm font-medium text-rose-600">{{ formError }}</p>
          </section>
          <aside class="card-padded h-fit space-y-3">
            <h2 class="section-title">Resumen de impacto</h2>
            <div class="flex items-center justify-between text-sm text-slate-600"><span>Líneas</span><span class="font-semibold">{{ formItemCount }}</span></div>
            <div class="flex items-center justify-between text-sm text-slate-600"><span>Unidades base</span><span class="font-semibold">{{ formatQty(formBaseQty) }}</span></div>
            <div class="flex items-center justify-between text-sm text-slate-600"><span>Almacén</span><span class="font-semibold">{{ selectedWarehouseLabel }}</span></div>
            <div class="rounded-lg bg-slate-50 p-3 text-xs leading-relaxed text-slate-500">
              Este documento no muestra precios ni impuestos; la salida se registra al confirmar.
            </div>
          </aside>
        </div>
      </form>
    </template>

    <template v-else-if="view === 'details' && selectedDelivery">
      <div class="space-y-5">
        <section class="card-padded">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 class="text-xl font-bold text-[#273e50]">Despacho {{ documentNumber(selectedDelivery) }}</h2>
              <p class="mt-1 text-sm text-slate-500">{{ selectedDelivery.customer_name || 'Cliente no especificado' }} · {{ formatDate(selectedDelivery.date) }}</p>
            </div>
            <StatusBadge :status="selectedDelivery.status" />
          </div>

          <h3 class="section-title mt-6">Documentos vinculados</h3>
          <div class="mt-3 grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p class="text-xs text-slate-400">Pedido</p>
              <p class="font-semibold">{{ selectedDelivery.order_number || '—' }}</p>
              <button v-if="selectedDelivery.sale_order_id" type="button" class="text-xs font-semibold text-[#00b3a0]" @click="goToOrder(selectedDelivery.sale_order_id)">Ver pedido</button>
            </div>
            <div>
              <p class="text-xs text-slate-400">Factura</p>
              <p class="font-semibold">{{ selectedDelivery.invoice_number || '—' }}</p>
              <button v-if="selectedDelivery.sales_invoice_id" type="button" class="text-xs font-semibold text-[#00b3a0]" @click="goToInvoice(selectedDelivery.sales_invoice_id)">Ver factura</button>
            </div>
            <div><p class="text-xs text-slate-400">Almacén</p><p class="font-semibold">{{ warehouseLabel(selectedDelivery) }}</p></div>
            <div><p class="text-xs text-slate-400">Movimiento</p><p class="font-semibold">{{ selectedDelivery.movement_number || 'Pendiente' }}</p></div>
            <div><p class="text-xs text-slate-400">Recibido por</p><p class="font-semibold">{{ selectedDelivery.delivered_to || '—' }}</p></div>
            <div><p class="text-xs text-slate-400">Comentario</p><p class="font-semibold">{{ selectedDelivery.notes || '—' }}</p></div>
            <div v-if="selectedDelivery.confirmed_at"><p class="text-xs text-slate-400">Confirmado</p><p class="font-semibold">{{ formatDateTime(selectedDelivery.confirmed_at) }}</p></div>
            <div v-if="selectedDelivery.status === 'Anulada'">
              <p class="text-xs text-slate-400">Anulado</p>
              <p class="font-semibold">{{ formatDateTime(selectedDelivery.voided_at) }} · {{ selectedDelivery.void_reason || '—' }}</p>
            </div>
          </div>
        </section>

        <div class="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
          <section class="card overflow-hidden">
            <div class="border-b border-slate-200 p-4"><h2 class="section-title">Artículos despachados</h2></div>
            <div class="overflow-x-auto">
              <table class="table-base min-w-[760px]">
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Artículo</th>
                    <th>U/M</th>
                    <th class="text-right">Cantidad</th>
                    <th class="text-right">Cant. base</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-if="!detailItems.length"><td colspan="5" class="empty-row">Este despacho no tiene artículos registrados.</td></tr>
                  <tr v-for="item in detailItems" :key="item.id || 0">
                    <td class="font-mono text-xs">{{ item.code || '—' }}</td>
                    <td>{{ item.name || '—' }}</td>
                    <td>{{ item.uom || '—' }}</td>
                    <td class="text-right font-semibold">{{ formatQty(item.qty) }}</td>
                    <td class="text-right">{{ formatQty(item.base_qty ?? item.qty) }}</td>
                  </tr>
                </tbody>
                <tfoot>
                  <tr class="bg-slate-50 font-bold text-[#273e50]">
                    <td colspan="4" class="text-right">Total unidades base</td>
                    <td class="text-right">{{ formatQty(detailBaseQty) }}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>

          <aside class="card-padded h-fit space-y-3">
            <h2 class="section-title">Impacto del documento</h2>
            <div class="flex items-center justify-between text-sm text-slate-600"><span>Estado</span><StatusBadge :status="selectedDelivery.status" /></div>
            <div class="flex items-center justify-between text-sm text-slate-600"><span>Líneas</span><span class="font-semibold">{{ detailItems.length }}</span></div>
            <div class="flex items-center justify-between text-sm text-slate-600"><span>Unidades base</span><span class="font-semibold">{{ formatQty(detailBaseQty) }}</span></div>
            <div class="flex items-center justify-between text-sm text-slate-600"><span>Movimiento</span><span class="font-semibold">{{ selectedDelivery.movement_number || 'Pendiente' }}</span></div>
            <div class="rounded-lg bg-slate-50 p-3 text-xs leading-relaxed text-slate-500">
              Documento interno de salida. No genera CxC, precio ni impuestos; solo descuenta inventario.
            </div>
          </aside>
        </div>

        <DocumentRelationsTabs
          source-type="sales_delivery"
          :source-id="selectedDelivery.id"
          :source-number="documentNumber(selectedDelivery)"
        >
          <div class="flex flex-wrap gap-2 pt-4">
            <button v-if="selectedDelivery.sale_order_id" type="button" class="btn btn-secondary btn-sm" @click="goToOrder(selectedDelivery.sale_order_id)">Ver pedido</button>
            <button v-if="selectedDelivery.sales_invoice_id" type="button" class="btn btn-secondary btn-sm" @click="goToInvoice(selectedDelivery.sales_invoice_id)">Ver factura</button>
            <button v-if="selectedDelivery.movement_number" type="button" class="btn btn-secondary btn-sm" @click="viewStockMovement(selectedDelivery)">Ver movimiento de inventario</button>
            <p v-if="!selectedDelivery.sale_order_id && !selectedDelivery.sales_invoice_id && !selectedDelivery.movement_number" class="text-sm text-slate-400">
              Aún no hay documentos vinculados a este despacho.
            </p>
          </div>
        </DocumentRelationsTabs>
      </div>
    </template>

    <DespachoMercanciaPrint :open="!!printData" :data="printData" @close="printData = null" />

    <ReasonModal
      :open="!!voidTarget"
      title="Anular despacho"
      :message="voidMessage"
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
import type { Customer, SaleDelivery, SaleDocumentLineForm, SaleInvoice, SaleOrder, Warehouse } from '../../types';
import PageHeader from '../../components/PageHeader.vue';
import EmptyState from '../../components/EmptyState.vue';
import StatusBadge from '../../components/StatusBadge.vue';
import SaleDocumentLines from '../../components/SaleDocumentLines.vue';
import ReasonModal from '../../components/ReasonModal.vue';
import DocumentRelationsTabs from '../../components/accounting/DocumentRelationsTabs.vue';
import DespachoMercanciaPrint from './DespachoMercanciaPrint.vue';

const route = useRoute();
const router = useRouter();

const loading = ref(false);
const saving = ref(false);
const printing = ref(false);
const moreOpen = ref(false);
const listSearch = ref('');
const statusFilter = ref('');
const deliveries = ref<SaleDelivery[]>([]);
const orders = ref<SaleOrder[]>([]);
const invoices = ref<SaleInvoice[]>([]);
const customers = ref<Customer[]>([]);
const warehouses = ref<Warehouse[]>([]);
const selectedDelivery = ref<SaleDelivery | null>(null);
const view = ref<'list' | 'create' | 'details'>('list');
const editingId = ref<number | null>(null);
const formError = ref('');
const voidTarget = ref<SaleDelivery | null>(null);
const voiding = ref(false);
const printData = ref<any | null>(null);
let lineKey = 1;
const form = ref(createForm());

const statuses = computed(() => Array.from(new Set(deliveries.value.map((delivery) => delivery.status).filter(Boolean))));
const filteredDeliveries = computed(() => {
  const term = listSearch.value.trim().toLowerCase();
  return deliveries.value.filter((delivery) =>
    (!statusFilter.value || delivery.status === statusFilter.value)
    && (!term || `${documentNumber(delivery)} ${delivery.order_number || ''} ${delivery.invoice_number || ''} ${delivery.customer_name || ''}`.toLowerCase().includes(term))
  );
});
const availableOrders = computed(() => orders.value.filter((order) => order.status !== 'Anulada' || Number(order.id) === Number(form.value.orderId)));
const availableInvoices = computed(() => invoices.value.filter((invoice) =>
  invoice.status !== 'Anulada'
  && (!Number(invoice.delivery_id || 0) || Number(invoice.delivery_id) === Number(editingId.value))
));
const activeWarehouses = computed(() => warehouses.value.filter((warehouse) => Number(warehouse.is_active) === 1));
const pendingNumber = computed(() => 'Se asignará al guardar');
const headerTitle = computed(() => (view.value === 'list' ? 'Despachos de mercancía' : view.value === 'create' ? (editingId.value ? 'Editar despacho' : 'Nuevo despacho') : `Despacho ${documentNumber(selectedDelivery.value)}`));
const headerSubtitle = computed(() => (view.value === 'list' ? 'Salidas de inventario registradas por almacén.' : view.value === 'create' ? 'Confirma las cantidades que salen del almacén.' : 'Detalle del despacho y su movimiento de inventario.'));
const voidMessage = computed(() => voidTarget.value?.status === 'Confirmada'
  ? `Se anulará el despacho ${voidTarget.value ? documentNumber(voidTarget.value) : ''} y se revertirá la salida de inventario.`
  : `Se anulará el borrador de despacho ${voidTarget.value ? documentNumber(voidTarget.value) : ''}.`);
const formItems = computed(() => form.value.items.filter((item) => item.article_id || String(item.search || '').trim() || String(item.code || '').trim() || String(item.name || '').trim()));
const formItemCount = computed(() => formItems.value.filter((item) => item.article_id).length);
const formBaseQty = computed(() => formItems.value.reduce((sum, item) => sum + num(item.qty) * (num(item.conversion_factor) || 1), 0));
const selectedWarehouseLabel = computed(() => {
  const warehouse = activeWarehouses.value.find((candidate) => Number(candidate.id) === Number(form.value.warehouseId));
  return warehouse ? `${warehouse.code} · ${warehouse.name}` : '—';
});
const detailItems = computed(() => Array.isArray(selectedDelivery.value?.items) ? selectedDelivery.value.items : []);
const detailBaseQty = computed(() => detailItems.value.reduce((sum, item) => sum + num(item.base_qty ?? item.qty), 0));

function today() {
  return new Date().toISOString().slice(0, 10);
}

function num(value: any) {
  const amount = Number(value || 0);
  return Number.isFinite(amount) ? amount : 0;
}

function emptyLine(): SaleDocumentLineForm {
  return { key: lineKey++, search: '', article_id: null, code: '', name: '', uom: '', base_uom: '', conversion_factor: 1, qty: 1 };
}

function createForm() {
  return {
    customerId: 0,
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
  return delivery?.delivery_number || (delivery ? `DES${String(delivery.id).padStart(9, '0')}` : '—');
}

function formatDate(value?: string | null) {
  return value ? String(value).slice(0, 10) : '—';
}

function formatDateTime(value?: string | null) {
  if (!value) return 'Pendiente';
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) return String(value);
  return `${formatDate(String(value))} ${date.toLocaleTimeString('es-DO', { hour: '2-digit', minute: '2-digit' })}`;
}

function formatQty(value: any) {
  return num(value).toLocaleString('es-DO', { maximumFractionDigits: 4 });
}

function warehouseLabel(delivery: SaleDelivery) {
  if (delivery.warehouse_code && delivery.warehouse_name) return `${delivery.warehouse_name} (${delivery.warehouse_code})`;
  return delivery.warehouse_name || delivery.warehouse_code || '—';
}

function payload(status: string) {
  return {
    customer_id: form.value.customerId || null,
    sale_order_id: form.value.orderId || null,
    sales_invoice_id: form.value.facturaId || null,
    date: form.value.date,
    warehouse_id: form.value.warehouseId || null,
    delivered_to: form.value.deliveredTo || null,
    notes: form.value.notes || null,
    status,
    movement_type: 'salida_venta',
    items: formItems.value
      .filter((item) => item.article_id)
      .map((item) => ({
        article_id: item.article_id,
        code: item.code,
        name: item.name,
        uom: item.uom || item.base_uom || null,
        base_uom: item.base_uom || item.uom || null,
        conversion_factor: num(item.conversion_factor) || 1,
        base_qty: num(item.qty) * (num(item.conversion_factor) || 1),
        qty: num(item.qty)
      }))
  };
}

function validateForm() {
  if (!form.value.date) return 'La fecha es obligatoria.';
  if (!form.value.warehouseId) return 'Seleccione un almacén.';
  if (!form.value.customerId && !form.value.orderId && !form.value.facturaId) return 'Seleccione un cliente, pedido o factura.';
  const invalid = formItems.value.find((item) => !item.article_id);
  if (invalid) return `Seleccione el artículo correspondiente a "${invalid.search || invalid.name || invalid.code}".`;
  if (!formItems.value.some((item) => item.article_id && num(item.qty) > 0)) return 'Agregue al menos un artículo con cantidad.';
  return '';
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
    const [orderRows, invoiceRows, warehouseRows, customerRows] = await Promise.all([
      api.get('/sales-orders') as Promise<SaleOrder[]>,
      api.get('/sales-invoices') as Promise<SaleInvoice[]>,
      api.get('/warehouses') as Promise<Warehouse[]>,
      api.get('/customers') as Promise<Customer[]>
    ]);
    orders.value = orderRows || [];
    invoices.value = invoiceRows || [];
    warehouses.value = warehouseRows || [];
    customers.value = customerRows || [];
  } catch (error: any) {
    notify(error.message || 'No se pudieron cargar los catálogos', 'error');
  }
}

function openCreate() {
  editingId.value = null;
  selectedDelivery.value = null;
  form.value = createForm();
  formError.value = '';
  moreOpen.value = false;
  if (activeWarehouses.value.length) form.value.warehouseId = (activeWarehouses.value.find((warehouse) => Number(warehouse.is_default) === 1) || activeWarehouses.value[0]).id;
  const preselectedCustomer = Number(route.query.cliente || 0);
  if (preselectedCustomer) form.value.customerId = preselectedCustomer;
  const orderId = Number(route.query.pedido || route.query.order || 0);
  if (orderId) {
    form.value.orderId = orderId;
    const order = orders.value.find((candidate) => Number(candidate.id) === orderId);
    if (order) form.value.customerId = Number(order.customer_id || 0);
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
    form.value.customerId = Number(invoice.customer_id || 0);
    if (invoice.delivery_date) form.value.date = String(invoice.delivery_date).slice(0, 10);
    if (invoice.delivered_to) form.value.deliveredTo = invoice.delivered_to;
    if (invoice.delivery_notes) form.value.notes = invoice.delivery_notes;
    const sourceOrderId = Number(invoice.pedido_id || (['pedido', 'sales_order'].includes(invoice.source_type || '') ? invoice.source_id : 0) || 0);
    if (sourceOrderId) {
      form.value.orderId = sourceOrderId;
      const order = orders.value.find((candidate) => Number(candidate.id) === sourceOrderId);
      if (order) form.value.customerId = Number(order.customer_id || form.value.customerId || 0);
      await onOrderChange();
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
  if (order.customer_id) form.value.customerId = Number(order.customer_id);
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

function onInvoiceChange() {
  const invoiceId = Number(form.value.facturaId || 0);
  if (!invoiceId) return;
  void prefillFromInvoice(invoiceId);
}

function backToList() {
  moreOpen.value = false;
  view.value = 'list';
  selectedDelivery.value = null;
  void router.replace({ path: '/inventario/despachos' });
  void loadDeliveries();
}

async function openEdit(delivery: SaleDelivery, preloaded?: SaleDelivery) {
  formError.value = '';
  moreOpen.value = false;
  try {
    const detail = preloaded || await api.get(`/sales-deliveries/${delivery.id}`) as SaleDelivery;
    if (detail.status !== 'Borrador') {
      editingId.value = null;
      selectedDelivery.value = detail;
      view.value = 'details';
      notify('Solo se pueden editar despachos en estado Borrador', 'warning');
      return;
    }
    editingId.value = delivery.id;
    selectedDelivery.value = detail;
    form.value = {
      customerId: Number(detail.customer_id || 0),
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

function accountingWarning(saved: SaleDelivery) {
  const skipped = (saved as any)?.accounting?.skipped;
  if (!skipped) return false;
  notify('Despacho guardado, pero la contabilidad fue omitida. Revise la configuración contable.', 'warning');
  return true;
}

async function persist(status: string) {
  const validationError = validateForm();
  if (validationError) {
    formError.value = validationError;
    notify(validationError, 'warning');
    return;
  }
  saving.value = true;
  formError.value = '';
  try {
    const body = payload(status);
    const saved = editingId.value
      ? await api.put(`/sales-deliveries/${editingId.value}`, body) as SaleDelivery
      : await api.post('/sales-deliveries', body) as SaleDelivery;
    if (status === 'Confirmada' && saved.status !== 'Confirmada') {
      const confirmed = await api.post(`/sales-deliveries/${saved.id}/confirm`, {}) as SaleDelivery;
      if (!accountingWarning(confirmed)) notify(`Despacho ${documentNumber(saved)} guardado y confirmado`, 'success');
    } else if (!accountingWarning(saved)) {
      notify(`Despacho ${documentNumber(saved)} guardado`, 'success');
    }
    await loadDeliveries();
    view.value = 'list';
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
  if (editingId.value) {
    void persist('Borrador');
    return;
  }
  void persist('Confirmada');
}

async function confirmDelivery(delivery: SaleDelivery) {
  try {
    const confirmed = await api.post(`/sales-deliveries/${delivery.id}/confirm`, {}) as SaleDelivery;
    selectedDelivery.value = confirmed;
    await loadDeliveries();
    if (!accountingWarning(confirmed)) notify(`Salida de inventario registrada en ${documentNumber(confirmed)}`, 'success');
  } catch (error: any) {
    notify(error.message || 'No se pudo confirmar el despacho', 'error');
  }
}

function confirmSelected() {
  if (selectedDelivery.value) void confirmDelivery(selectedDelivery.value);
}

function voidDelivery(delivery: SaleDelivery) {
  moreOpen.value = false;
  voidTarget.value = delivery;
}

async function confirmVoid(reason: string) {
  if (!voidTarget.value) return;
  voiding.value = true;
  try {
    const voided = await api.post(`/sales-deliveries/${voidTarget.value.id}/void`, { reason }) as SaleDelivery;
    voidTarget.value = null;
    selectedDelivery.value = voided;
    await loadDeliveries();
    notify(`Despacho ${documentNumber(voided)} anulado`, 'success');
  } catch (error: any) {
    notify(error.message || 'No se pudo anular el despacho', 'error');
  } finally {
    voiding.value = false;
  }
}

async function openPrint(delivery?: SaleDelivery | null) {
  if (!delivery) return;
  printing.value = true;
  try {
    const full = delivery.items?.length ? delivery : await api.get(`/sales-deliveries/${delivery.id}`) as SaleDelivery;
    const customer = customers.value.find((candidate) => Number(candidate.id) === Number(full.customer_id)) || null;
    let accounting: any = null;
    if (full.status !== 'Borrador') {
      const movementLines = await api.get('/accounting/movements?source_type=sales_delivery') as any[];
      const lines = (movementLines || []).filter((line) => Number(line.source_id) === Number(full.id));
      if (lines.length) {
        try {
          const entry = await api.get(`/accounting/journal-entries/${lines[0].entry_id}`) as any;
          accounting = { ...entry, lines, period_code: lines[0].period_code };
        } catch {
          accounting = { entry_number: lines[0].entry_number, date: lines[0].date, status: lines[0].status, lines };
        }
      }
    }
    printData.value = { ...full, customer, accounting, generatedAt: new Date() };
  } catch (error: any) {
    notify(error.message || 'No se pudo preparar la impresión del despacho', 'error');
  } finally {
    printing.value = false;
  }
}

function goToOrder(orderId: number) {
  void router.push({ path: '/ventas/pedidos', query: { pedido: String(orderId), open: '1' } });
}

function goToInvoice(invoiceId: number) {
  void router.push({ path: '/ventas/facturas', query: { open: String(invoiceId) } });
}

function viewStockMovement(delivery: SaleDelivery) {
  void router.push({
    path: '/inventario/movimientos',
    query: { source_type: 'sales_delivery', source_id: String(delivery.id) }
  });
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
  const editRaw = String(route.query.edit || route.query.editar || '');
  const id = Number(route.query.despacho || editRaw || route.query.open || 0);
  if (!id) return;
  try {
    const detail = await api.get(`/sales-deliveries/${id}`) as SaleDelivery;
    if (editRaw && editRaw === String(id)) {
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
