<template>
  <div>
    <PageHeader
      eyebrow="Ventas"
      :title="view === 'list' ? 'Clientes' : form.id ? 'Editar cliente' : 'Nuevo cliente'"
      :subtitle="view === 'list' ? 'Administra la cartera, datos fiscales y límites de crédito.' : 'Completa la información fiscal, ubicación y condiciones comerciales.'"
    >
      <template #actions>
        <button v-if="view === 'list'" type="button" class="btn btn-accent" @click="openCreate">+ Nuevo cliente</button>
        <template v-else>
          <button type="button" class="btn btn-secondary" @click="backToList">Cancelar</button>
          <button type="submit" form="customer-form" class="btn btn-primary" :disabled="saving">{{ saving ? 'Guardando…' : 'Guardar cliente' }}</button>
        </template>
      </template>
    </PageHeader>

    <template v-if="view === 'list'">
      <section class="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div class="stat-card">
          <div>
            <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Clientes</p>
            <p class="mt-1 text-2xl font-bold text-[#273e50]">{{ customers.length }}</p>
          </div>
          <span class="rounded-lg bg-blue-50 p-2 text-blue-600">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M9 20H4v-2a3 3 0 015.356-1.857M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </span>
        </div>
        <div class="stat-card">
          <div>
            <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Con crédito</p>
            <p class="mt-1 text-2xl font-bold text-[#273e50]">{{ creditCount }}</p>
          </div>
          <span class="rounded-lg bg-emerald-50 p-2 text-emerald-600">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </span>
        </div>
        <div class="stat-card">
          <div>
            <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Límite total</p>
            <p class="mt-1 text-2xl font-bold text-[#273e50]">{{ money(creditTotal) }}</p>
          </div>
          <span class="rounded-lg bg-cyan-50 p-2 text-cyan-600">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1" />
            </svg>
          </span>
        </div>
      </section>

      <section class="card overflow-hidden">
        <div class="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div class="relative w-full sm:max-w-sm">
            <svg xmlns="http://www.w3.org/2000/svg" class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input v-model="search" type="search" class="input pl-9" placeholder="Buscar por nombre, RNC o teléfono…" />
          </div>
          <p class="text-xs font-medium text-slate-400">{{ filteredCustomers.length }} cliente(s)</p>
        </div>
        <div class="overflow-x-auto">
          <table class="table-base min-w-[860px]">
            <thead>
              <tr>
                <th>RNC / Cédula</th>
                <th>Cliente</th>
                <th>Comprobante</th>
                <th>Contacto</th>
                <th class="text-center">Crédito</th>
                <th class="text-right">Límite</th>
                <th class="text-right">Plazo</th>
                <th class="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="loading">
                <td colspan="8" class="empty-row">Cargando clientes…</td>
              </tr>
              <tr v-else-if="!filteredCustomers.length">
                <td colspan="8" class="p-0">
                  <EmptyState title="No hay clientes" description="Registra el primer cliente para iniciar la cartera de ventas." action-label="Nuevo cliente" @action="openCreate" />
                </td>
              </tr>
              <template v-else>
                <tr v-for="customer in filteredCustomers" :key="customer.id">
                  <td class="font-semibold text-slate-800">{{ customer.rnc || '—' }}</td>
                  <td>
                    <p class="font-medium text-[#273e50]">{{ customer.name }}</p>
                    <p v-if="customer.email" class="text-xs text-slate-400">{{ customer.email }}</p>
                  </td>
                  <td>{{ comprobanteLabel(customer.comprobante_type) }}</td>
                  <td>
                    <p>{{ customer.contact_name || '—' }}</p>
                    <p v-if="customer.phone" class="text-xs text-slate-400">{{ customer.phone }}</p>
                  </td>
                  <td class="text-center">
                    <span class="badge" :class="Number(customer.has_credit) === 1 ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'">
                      {{ Number(customer.has_credit) === 1 ? 'Sí' : 'No' }}
                    </span>
                  </td>
                  <td class="text-right font-semibold text-slate-800">{{ money(customer.credit_limit) }}</td>
                  <td class="text-right">{{ Number(customer.payment_term ?? 30) }} días</td>
                  <td>
                    <div class="flex justify-end gap-1">
                      <button type="button" class="btn btn-ghost btn-sm" @click="editCustomer(customer)">Editar</button>
                      <button type="button" class="btn btn-ghost btn-sm !text-red-500 hover:!bg-red-50" @click="deleteCustomer(customer)">Eliminar</button>
                    </div>
                  </td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>
      </section>
    </template>

    <form v-else id="customer-form" class="card-padded mx-auto max-w-5xl space-y-6" @submit.prevent="handleSave">
      <section>
        <h2 class="section-title">Identificación fiscal</h2>
        <div class="mt-4 grid gap-4 md:grid-cols-3">
          <div>
            <label class="label" for="customer-rnc">RNC / Cédula</label>
            <div class="flex gap-2">
              <input id="customer-rnc" v-model="form.rnc" type="text" class="input" placeholder="Ej. 131996035" />
              <button type="button" class="btn btn-secondary btn-sm shrink-0" :disabled="rncLoading" @click="validateRnc">
                {{ rncLoading ? 'Consultando…' : 'Validar RNC' }}
              </button>
            </div>
          </div>
          <div class="md:col-span-2">
            <label class="label" for="customer-name">Nombre / razón social</label>
            <input id="customer-name" v-model="form.name" type="text" class="input" required />
          </div>
          <div>
            <label class="label" for="customer-person">Tipo de persona</label>
            <select id="customer-person" v-model="form.person_type" class="select">
              <option value="Física">Persona física</option>
              <option value="Jurídica">Persona jurídica</option>
            </select>
          </div>
          <div>
            <label class="label" for="customer-regime">Régimen fiscal</label>
            <select id="customer-regime" v-model="form.tax_regime" class="select">
              <option value="Ordinario">Régimen ordinario</option>
              <option value="Simplificado">Régimen simplificado (RST)</option>
              <option value="Exento">Exento</option>
            </select>
          </div>
          <div>
            <label class="label" for="customer-comprobante">Tipo de comprobante</label>
            <select id="customer-comprobante" v-model="form.comprobante_type" class="select">
              <option v-for="option in comprobantes" :key="option.value" :value="option.value">{{ option.label }}</option>
            </select>
          </div>
        </div>
        <div v-if="rncResult" class="mt-4">
          <div v-if="rncResult.found" class="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3">
            <p class="text-sm font-semibold text-emerald-800">{{ rncResult.nombre_razon_social || 'Contribuyente registrado' }}</p>
            <p v-if="rncResult.nombre_comercial && rncResult.nombre_comercial !== rncResult.nombre_razon_social" class="mt-0.5 text-xs text-emerald-700">
              Nombre comercial: {{ rncResult.nombre_comercial }}
            </p>
            <div class="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-emerald-700">
              <span v-if="rncResult.cedula_rnc">RNC: {{ rncResult.cedula_rnc }}</span>
              <span v-if="rncResult.estado">Estado: {{ rncResult.estado }}</span>
              <span v-if="rncResult.regimen_de_pagos">Régimen: {{ rncResult.regimen_de_pagos }}</span>
              <span v-if="rncResult.administracion_local">{{ rncResult.administracion_local }}</span>
            </div>
            <p v-if="rncResult.actividad_economica" class="mt-2 text-xs text-emerald-700">Actividad: {{ rncResult.actividad_economica }}</p>
            <button v-if="rncResult.nombre_razon_social && form.name.trim().toUpperCase() !== rncResult.nombre_razon_social.toUpperCase()" type="button" class="btn btn-accent btn-sm mt-3" @click="useRncName">
              Usar este nombre
            </button>
          </div>
          <p v-else class="text-sm font-medium text-red-600">{{ rncResult.message || 'El RNC no se encuentra inscrito como contribuyente ante la DGII.' }}</p>
        </div>
      </section>

      <section class="border-t border-slate-200 pt-6">
        <h2 class="section-title">Ubicación</h2>
        <div class="mt-4 grid gap-4 md:grid-cols-3">
          <div>
            <label class="label" for="customer-province">Provincia</label>
            <input id="customer-province" v-model="form.province" type="text" class="input" />
          </div>
          <div>
            <label class="label" for="customer-municipality">Municipio</label>
            <input id="customer-municipality" v-model="form.municipality" type="text" class="input" />
          </div>
          <div>
            <label class="label" for="customer-sector">Ciudad / sector</label>
            <input id="customer-sector" v-model="form.city_sector" type="text" class="input" />
          </div>
          <div class="md:col-span-2">
            <label class="label" for="customer-street">Calle y número</label>
            <input id="customer-street" v-model="form.street_number" type="text" class="input" />
          </div>
          <div>
            <label class="label" for="customer-zip">Código postal</label>
            <input id="customer-zip" v-model="form.zip_code" type="text" class="input" />
          </div>
        </div>
      </section>

      <section class="border-t border-slate-200 pt-6">
        <h2 class="section-title">Contacto y crédito</h2>
        <div class="mt-4 grid gap-4 md:grid-cols-3">
          <div>
            <label class="label" for="customer-contact">Nombre de contacto</label>
            <input id="customer-contact" v-model="form.contact_name" type="text" class="input" />
          </div>
          <div>
            <label class="label" for="customer-phone">Teléfono</label>
            <input id="customer-phone" v-model="form.phone" type="text" class="input" />
          </div>
          <div>
            <label class="label" for="customer-email">Email</label>
            <input id="customer-email" v-model="form.email" type="email" class="input" />
          </div>
        </div>

        <div class="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p class="text-sm font-bold text-slate-700">Crédito comercial</p>
              <p class="text-xs text-slate-500">Habilita un límite de ventas a crédito para este cliente.</p>
            </div>
            <label class="inline-flex cursor-pointer items-center gap-2">
              <input v-model="form.has_credit" type="checkbox" class="peer sr-only" />
              <span class="relative h-6 w-11 rounded-full bg-slate-300 transition-colors peer-checked:bg-[#00e0c7] peer-focus-visible:ring-2 peer-focus-visible:ring-[#00b3a0] peer-focus-visible:ring-offset-2 after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-transform after:content-[''] peer-checked:after:translate-x-5"></span>
              <span class="text-sm font-medium text-slate-600">{{ form.has_credit ? 'Habilitado' : 'Deshabilitado' }}</span>
            </label>
          </div>
          <div v-if="form.has_credit" class="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label class="label" for="customer-limit">Límite de crédito</label>
              <div class="relative">
                <span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-400">$</span>
                <input id="customer-limit" v-model.number="form.credit_limit" type="number" min="0" step="0.01" class="input pl-7 text-right" />
              </div>
            </div>
            <div>
              <label class="label" for="customer-term">Plazo de pago (días)</label>
              <input id="customer-term" v-model.number="form.payment_term" type="number" min="0" step="1" class="input text-right" />
            </div>
          </div>
        </div>
      </section>

      <p v-if="formError" class="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{{ formError }}</p>

      <div class="flex justify-end gap-2 border-t border-slate-200 pt-5">
        <button type="button" class="btn btn-secondary" @click="backToList">Cancelar</button>
        <button type="submit" class="btn btn-primary" :disabled="saving">{{ saving ? 'Guardando…' : 'Guardar cliente' }}</button>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { api } from '../../services/api';
import { notify } from '../../composables/useToast';
import type { Customer, DgiiRncResult } from '../../types';
import PageHeader from '../../components/PageHeader.vue';
import EmptyState from '../../components/EmptyState.vue';

type View = 'list' | 'create' | 'edit';

const comprobantes = [
  { value: '31', label: '31 · Factura de crédito fiscal electrónica' },
  { value: '32', label: '32 · Factura de consumo electrónica' },
  { value: '33', label: '33 · Nota de débito electrónica' },
  { value: '34', label: '34 · Nota de crédito electrónica' },
  { value: '41', label: '41 · Compras electrónico' },
  { value: '43', label: '43 · Gastos menores electrónico' },
  { value: '44', label: '44 · Regímenes especiales electrónico' },
  { value: '45', label: '45 · Gubernamental electrónico' }
];

const view = ref<View>('list');
const loading = ref(false);
const saving = ref(false);
const formError = ref('');
const search = ref('');
const customers = ref<Customer[]>([]);
const form = ref(emptyForm());
const rncLoading = ref(false);
const rncResult = ref<DgiiRncResult | null>(null);

function emptyForm() {
  return {
    id: null as number | null,
    rnc: '',
    name: '',
    person_type: 'Física',
    tax_regime: 'Ordinario',
    comprobante_type: '31',
    has_credit: false,
    credit_limit: 0,
    payment_term: 30,
    province: '',
    municipality: '',
    city_sector: '',
    street_number: '',
    zip_code: '',
    contact_name: '',
    phone: '',
    email: ''
  };
}

const filteredCustomers = computed(() => {
  const term = search.value.trim().toLowerCase();
  if (!term) return customers.value;
  return customers.value.filter((customer) =>
    `${customer.name} ${customer.rnc || ''} ${customer.contact_name || ''} ${customer.phone || ''} ${customer.email || ''}`
      .toLowerCase()
      .includes(term)
  );
});

const creditCount = computed(() => customers.value.filter((customer) => Number(customer.has_credit) === 1).length);
const creditTotal = computed(() => customers.value.reduce((total, customer) => total + Number(customer.credit_limit || 0), 0));

onMounted(loadCustomers);

async function loadCustomers() {
  loading.value = true;
  try {
    customers.value = await api.get('/customers') as Customer[];
  } catch (error: any) {
    notify(error.message || 'No se pudieron cargar los clientes', 'error');
  } finally {
    loading.value = false;
  }
}

function comprobanteLabel(value?: string | null) {
  return comprobantes.find((option) => option.value === value)?.label.split(' · ')[0] || value || '—';
}

function openCreate() {
  form.value = emptyForm();
  formError.value = '';
  rncResult.value = null;
  view.value = 'create';
}

function editCustomer(customer: Customer) {
  form.value = {
    id: customer.id,
    rnc: customer.rnc || '',
    name: customer.name || '',
    person_type: customer.person_type || 'Física',
    tax_regime: customer.tax_regime || 'Ordinario',
    comprobante_type: customer.comprobante_type || '31',
    has_credit: Number(customer.has_credit) === 1,
    credit_limit: Number(customer.credit_limit || 0),
    payment_term: Number(customer.payment_term ?? 30),
    province: customer.province || '',
    municipality: customer.municipality || '',
    city_sector: customer.city_sector || '',
    street_number: customer.street_number || '',
    zip_code: customer.zip_code || '',
    contact_name: customer.contact_name || '',
    phone: customer.phone || '',
    email: customer.email || ''
  };
  formError.value = '';
  rncResult.value = null;
  view.value = 'edit';
}

function backToList() {
  view.value = 'list';
  formError.value = '';
  loadCustomers();
}

async function validateRnc() {
  const rnc = (form.value.rnc || '').replace(/[^0-9]/g, '');
  if (rnc.length < 9) {
    rncResult.value = { found: false, rnc, message: 'Ingresa un RNC o cédula válido (mínimo 9 dígitos).' };
    return;
  }
  rncLoading.value = true;
  rncResult.value = null;
  try {
    const data = await api.get(`/dgii/rnc/${rnc}`) as DgiiRncResult | null;
    rncResult.value = data;
    if (data?.found && data.nombre_razon_social && !form.value.name.trim()) {
      form.value.name = data.nombre_razon_social;
    }
  } catch (error) {
    rncResult.value = {
      found: false,
      rnc,
      message: error instanceof Error ? error.message : 'No se pudo consultar la DGII.'
    };
  } finally {
    rncLoading.value = false;
  }
}

function useRncName() {
  if (rncResult.value?.nombre_razon_social) {
    form.value.name = rncResult.value.nombre_razon_social;
  }
}

async function handleSave() {
  if (!form.value.name.trim()) {
    formError.value = 'El nombre o razón social es obligatorio.';
    notify(formError.value, 'warning');
    return;
  }

  saving.value = true;
  formError.value = '';
  try {
    if (form.value.id) {
      await api.put(`/customers/${form.value.id}`, form.value);
      notify('Cliente actualizado correctamente.');
    } else {
      await api.post('/customers', form.value);
      notify('Cliente creado correctamente.');
    }
    view.value = 'list';
    await loadCustomers();
  } catch (error: any) {
    formError.value = error.message || 'No se pudo guardar el cliente.';
    notify(formError.value, 'error');
  } finally {
    saving.value = false;
  }
}

async function deleteCustomer(customer: Customer) {
  if (!window.confirm(`¿Eliminar el cliente "${customer.name}"?`)) return;
  try {
    await api.delete(`/customers/${customer.id}`);
    notify('Cliente eliminado correctamente.');
    await loadCustomers();
  } catch (error: any) {
    notify(error.message || 'No se pudo eliminar el cliente', 'error');
  }
}

function money(value: any) {
  const amount = Number(value || 0);
  return `$${amount.toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
</script>
