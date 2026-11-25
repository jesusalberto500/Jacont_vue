<template>
  <div>
    <PageHeader eyebrow="Ventas" title="Cuentas por cobrar" subtitle="Cartera de clientes, vencimientos y límites de crédito.">
      <template #actions>
        <button type="button" class="btn btn-secondary" @click="loadAll">Recargar</button>
        <button type="button" class="btn btn-secondary" @click="router.push('/ventas/recibos-ingreso')">Recibos de ingreso</button>
        <button type="button" class="btn btn-accent" @click="openPayment()">+ Registrar cobro</button>
      </template>
    </PageHeader>

    <section v-if="summary" class="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-6">
      <div class="card p-4">
        <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Saldo total</p>
        <p class="mt-2 text-xl font-bold text-[#273e50]">{{ money(summary.total_balance) }}</p>
      </div>
      <div class="card p-4">
        <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Vigente</p>
        <p class="mt-2 text-xl font-bold text-[#273e50]">{{ money(summary.current_balance) }}</p>
      </div>
      <div class="card p-4">
        <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">1-30 días</p>
        <p class="mt-2 text-xl font-bold text-amber-700">{{ money(summary.bucket_1_30) }}</p>
      </div>
      <div class="card p-4">
        <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">31-60 días</p>
        <p class="mt-2 text-xl font-bold text-amber-800">{{ money(summary.bucket_31_60) }}</p>
      </div>
      <div class="card p-4">
        <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">61-90 días</p>
        <p class="mt-2 text-xl font-bold text-orange-700">{{ money(summary.bucket_61_90) }}</p>
      </div>
      <div class="card p-4 ring-1 ring-red-200">
        <p class="text-[10px] font-bold uppercase tracking-wider text-red-500">+90 días</p>
        <p class="mt-2 text-xl font-bold text-red-700">{{ money(summary.bucket_90_plus) }}</p>
      </div>
    </section>

    <div class="grid gap-5">
      <section class="card overflow-hidden">
        <div class="border-b border-slate-200 p-4">
          <h2 class="section-title">Saldos por cliente</h2>
          <p class="mt-1 text-xs text-slate-400">Incluye exposición vs. límite de crédito.</p>
        </div>
        <div class="overflow-x-auto">
          <table class="table-base min-w-[620px]">
            <thead>
              <tr>
                <th>Cliente</th>
                <th class="text-right">Saldo</th>
                <th class="text-right">Límite</th>
                <th class="text-right">Disponible</th>
                <th class="text-right">Días vence</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="loading"><td colspan="5" class="empty-row">Cargando cartera...</td></tr>
              <tr v-else-if="!customerRows.length">
                <td colspan="5" class="p-0"><EmptyState title="Sin saldos por cobrar" description="Emite una factura a crédito para generar cartera." /></td>
              </tr>
              <tr v-for="customer in customerRows" v-else :key="customer.customer_id">
                <td class="font-medium text-slate-800">{{ customer.customer_name }}</td>
                <td class="text-right font-semibold text-[#273e50]">{{ money(customer.balance) }}</td>
                <td class="text-right text-slate-500">{{ customer.credit_limit ? money(customer.credit_limit) : 'Sin límite' }}</td>
                <td class="text-right" :class="availableCredit(customer) < 0 ? 'font-semibold text-red-600' : 'text-emerald-700'">
                  {{ customer.credit_limit ? money(availableCredit(customer)) : '-' }}
                </td>
                <td class="text-right" :class="Number(customer.days_overdue || 0) > 0 ? 'font-semibold text-red-600' : 'text-slate-500'">
                  {{ customer.days_overdue || 0 }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

    </div>

  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { api } from '../../services/api';
import { notify } from '../../composables/useToast';
import PageHeader from '../../components/PageHeader.vue';
import EmptyState from '../../components/EmptyState.vue';
import type { AgingSummary, ReceivableByCustomer } from '../../types';

const router = useRouter();
const loading = ref(false);
const summary = ref<AgingSummary | null>(null);
const customerRows = ref<ReceivableByCustomer[]>([]);

function money(value: unknown) {
  return new Intl.NumberFormat('es-DO', { style: 'currency', currency: 'DOP' }).format(Number(value || 0));
}

function availableCredit(customer: ReceivableByCustomer) {
  if (!customer.credit_limit) return 0;
  return Number(customer.credit_limit) - Number(customer.balance || 0);
}

function openPayment(id?: number) {
  if (id) router.push({ path: '/ventas/cobros/registrar', query: { ver: String(id) } });
  else router.push('/ventas/cobros/registrar');
}

async function loadAll() {
  loading.value = true;
  try {
    const [summaryData, customerData] = await Promise.all([
      api.get<AgingSummary>('/receivables/summary'),
      api.get<ReceivableByCustomer[]>('/receivables/customers')
    ]);
    summary.value = summaryData;
    customerRows.value = (customerData || []).filter((customer) => Number(customer.balance) > 0);
  } catch (error: any) {
    notify(error.message || 'No se pudo cargar la cartera', 'error');
  } finally {
    loading.value = false;
  }
}

onMounted(loadAll);
</script>
