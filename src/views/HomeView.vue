<template>
  <div>
    <PageHeader
      eyebrow="Panel general"
      title="Resumen de operaciones"
      subtitle="Indicadores actualizados desde la base de datos de JACONT."
    >
      <template #actions>
        <router-link to="/compras/orden-compra" class="btn btn-accent">+ Nueva orden de compra</router-link>
      </template>
    </PageHeader>

    <div v-if="loading" class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
      <div v-for="index in 4" :key="index" class="card-padded">
        <div class="skeleton h-3 w-24"></div>
        <div class="skeleton mt-3 h-7 w-32"></div>
        <div class="skeleton mt-3 h-3 w-20"></div>
      </div>
    </div>

    <template v-else>
      <p v-if="error" class="mb-5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{{ error }}</p>

      <section class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <article v-for="stat in stats" :key="stat.label" class="stat-card">
          <div>
            <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">{{ stat.label }}</p>
            <p class="mt-2 text-2xl font-bold text-[#273e50]">{{ stat.value }}</p>
            <p class="mt-1 text-xs text-slate-400">{{ stat.hint }}</p>
          </div>
          <span class="rounded-xl p-2.5" :class="stat.iconClass">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" :d="stat.icon" />
            </svg>
          </span>
        </article>
      </section>

      <div class="mt-6 grid grid-cols-1 gap-5 xl:grid-cols-3">
        <section class="card overflow-hidden xl:col-span-2">
          <div class="flex items-center justify-between border-b border-slate-200 p-5">
            <div>
              <h2 class="text-base font-bold text-[#273e50]">Órdenes recientes</h2>
              <p class="mt-1 text-xs text-slate-400">Últimos documentos registrados en compras.</p>
            </div>
            <router-link to="/compras/orden-compra" class="text-sm font-semibold text-[#00b3a0] hover:text-[#273e50]">Ver todas</router-link>
          </div>
          <div class="overflow-x-auto">
            <table class="table-base min-w-[640px]">
              <thead>
                <tr>
                  <th>OC #</th>
                  <th>Proveedor</th>
                  <th>Fecha</th>
                  <th>Estado</th>
                  <th class="text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="!summary?.recent?.length">
                  <td colspan="5" class="p-0">
                    <EmptyState title="Sin actividad reciente" description="Crea tu primera orden de compra para verla aquí." action-label="Nueva orden" @action="goToOrders" />
                  </td>
                </tr>
                <template v-else>
                  <tr v-for="order in summary.recent" :key="order.id">
                    <td class="font-semibold text-[#273e50]">{{ order.order_number }}</td>
                    <td>{{ order.provider_name || '—' }}</td>
                    <td>{{ formatDate(order.date) }}</td>
                    <td><StatusBadge :status="order.status" /></td>
                    <td class="text-right font-semibold text-slate-800">{{ money(order.total) }}</td>
                  </tr>
                </template>
              </tbody>
            </table>
          </div>
        </section>

        <section class="card-padded">
          <h2 class="text-base font-bold text-[#273e50]">Accesos rápidos</h2>
          <p class="mt-1 text-xs text-slate-400">Operaciones frecuentes del sistema.</p>
          <div class="mt-4 space-y-2">
            <router-link v-for="action in quickActions" :key="action.to" :to="action.to" class="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-3 transition-colors hover:border-cyan-200 hover:bg-cyan-50/40">
              <span class="flex items-center gap-3">
                <span class="rounded-lg bg-slate-100 p-2 text-slate-600" :class="action.iconClass">
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" :d="action.icon" />
                  </svg>
                </span>
                <span class="text-sm font-semibold text-slate-700">{{ action.label }}</span>
              </span>
              <span class="text-slate-400">→</span>
            </router-link>
          </div>
        </section>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { api } from '../services/api';
import { notify } from '../composables/useToast';
import type { DashboardSummary } from '../types';
import PageHeader from '../components/PageHeader.vue';
import StatusBadge from '../components/StatusBadge.vue';
import EmptyState from '../components/EmptyState.vue';

const router = useRouter();
const loading = ref(true);
const error = ref('');
const summary = ref<DashboardSummary | null>(null);

const stats = computed(() => [
  {
    label: 'Órdenes de compra',
    value: String(summary.value?.orders.total_orders ?? 0),
    hint: `${summary.value?.orders.open_orders ?? 0} abiertas`,
    icon: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',
    iconClass: 'bg-blue-50 text-blue-600'
  },
  {
    label: 'Monto comprado',
    value: money(summary.value?.orders.total_amount ?? 0),
    hint: 'Total de órdenes',
    icon: 'M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1',
    iconClass: 'bg-emerald-50 text-emerald-600'
  },
  {
    label: 'Artículos activos',
    value: String(summary.value?.articles.total_articles ?? 0),
    hint: `${summary.value?.providers.total_providers ?? 0} proveedores`,
    icon: 'M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4',
    iconClass: 'bg-cyan-50 text-cyan-600'
  },
  {
    label: 'Facturas de compra',
    value: String(summary.value?.invoices.total_invoices ?? 0),
    hint: money(summary.value?.invoices.invoice_total ?? 0),
    icon: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',
    iconClass: 'bg-amber-50 text-amber-600'
  }
]);

const quickActions = [
  {
    to: '/compras/orden-compra',
    label: 'Registrar orden de compra',
    icon: 'M12 4v16m8-8H4',
    iconClass: 'text-blue-600'
  },
  {
    to: '/compras/facturas',
    label: 'Registrar factura simple',
    icon: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',
    iconClass: 'text-emerald-600'
  },
  {
    to: '/inventario/mercancia',
    label: 'Consultar inventario',
    icon: 'M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4',
    iconClass: 'text-cyan-600'
  },
  {
    to: '/compras/proveedores',
    label: 'Gestionar proveedores',
    icon: 'M17 20h5v-2a3 3 0 00-5.356-1.857M9 20H4v-2a3 3 0 015.356-1.857M15 7a3 3 0 11-6 0 3 3 0 016 0z',
    iconClass: 'text-amber-600'
  },
  {
    to: '/inventario/articulos',
    label: 'Catálogo de artículos',
    icon: 'M4 6h16M4 10h16M4 14h16M4 18h16',
    iconClass: 'text-slate-600'
  }
];

onMounted(loadSummary);

async function loadSummary() {
  loading.value = true;
  error.value = '';
  try {
    summary.value = await api.get('/dashboard/summary') as DashboardSummary;
  } catch (e: any) {
    error.value = e.message || 'No se pudo cargar el resumen.';
    notify(error.value, 'error');
  } finally {
    loading.value = false;
  }
}

function goToOrders() {
  router.push('/compras/orden-compra');
}

function money(value: any) {
  const amount = Number(value || 0);
  return `$${amount.toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatDate(value?: string | null) {
  if (!value) return '—';
  const raw = String(value);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? new Date(`${raw}T00:00:00`) : new Date(raw);
  if (Number.isNaN(date.getTime())) return raw;
  return new Intl.DateTimeFormat('es-DO', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(date);
}
</script>
