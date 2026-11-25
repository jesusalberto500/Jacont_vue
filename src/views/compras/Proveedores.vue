<template>
  <div>
    <PageHeader
      eyebrow="Compras"
      :title="view === 'list' ? 'Proveedores' : form.id ? 'Editar proveedor' : 'Nuevo proveedor'"
      :subtitle="view === 'list' ? 'Administra suministros, datos fiscales y condiciones de pago.' : 'Completa la información fiscal, ubicación y contacto del proveedor.'"
    >
      <template #actions>
        <button v-if="view === 'list'" type="button" class="btn btn-accent" @click="openCreate">+ Nuevo proveedor</button>
        <template v-else>
          <button type="button" class="btn btn-secondary" @click="backToList">Cancelar</button>
          <button type="submit" form="provider-form" class="btn btn-primary" :disabled="saving">
            {{ saving ? 'Guardando…' : 'Guardar proveedor' }}
          </button>
        </template>
      </template>
    </PageHeader>

    <template v-if="view === 'list'">
      <section class="card overflow-hidden">
        <div class="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div class="relative w-full sm:max-w-sm">
            <svg xmlns="http://www.w3.org/2000/svg" class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input v-model="search" type="search" class="input pl-9" placeholder="Buscar por nombre, RNC o contacto…" />
          </div>
          <p class="text-xs font-medium text-slate-400">{{ filteredProviders.length }} proveedor(es)</p>
        </div>
        <div class="overflow-x-auto">
          <table class="table-base min-w-[820px]">
            <thead>
              <tr>
                <th>RNC / RUT</th>
                <th>Proveedor</th>
                <th>Régimen</th>
                <th>Contacto</th>
                <th class="text-center">Plazo</th>
                <th class="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="loading">
                <td colspan="6" class="empty-row">Cargando proveedores…</td>
              </tr>
              <tr v-else-if="!filteredProviders.length">
                <td colspan="6" class="p-0">
                  <EmptyState title="No hay proveedores" description="Registra el primer proveedor para crear órdenes de compra." action-label="Nuevo proveedor" @action="openCreate" />
                </td>
              </tr>
              <template v-else>
                <tr v-for="provider in filteredProviders" :key="provider.id">
                  <td class="font-semibold text-slate-800">{{ provider.rnc_rut || provider.rif || '—' }}</td>
                  <td>
                    <p class="font-medium text-[#273e50]">{{ provider.name }}</p>
                    <p v-if="provider.email" class="text-xs text-slate-400">{{ provider.email }}</p>
                  </td>
                  <td>{{ provider.tax_regime || '—' }}</td>
                  <td>
                    <p>{{ provider.contact_name || '—' }}</p>
                    <p v-if="provider.phone" class="text-xs text-slate-400">{{ provider.phone }}</p>
                  </td>
                  <td class="text-center">{{ provider.payment_term ?? 30 }} días</td>
                  <td>
                    <div class="flex justify-end gap-1">
                      <button type="button" class="btn btn-ghost btn-sm" @click="editProvider(provider)">Editar</button>
                      <button type="button" class="btn btn-ghost btn-sm !text-red-500 hover:!bg-red-50" @click="deleteProvider(provider)">Eliminar</button>
                    </div>
                  </td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>
      </section>
    </template>

    <form v-else id="provider-form" class="card-padded mx-auto max-w-5xl space-y-6" @submit.prevent="handleSave">
      <section>
        <h2 class="section-title">Identificación fiscal</h2>
        <div class="mt-4 grid gap-4 md:grid-cols-3">
          <div>
            <label class="label" for="provider-rnc">RNC / RUT</label>
            <div class="flex gap-2">
              <input id="provider-rnc" v-model="form.rnc_rut" type="text" class="input" placeholder="Ej. 131996035" required />
              <button type="button" class="btn btn-secondary btn-sm shrink-0" :disabled="rncLoading" @click="validateRnc">
                {{ rncLoading ? 'Consultando…' : 'Validar RNC' }}
              </button>
            </div>
          </div>
          <div class="md:col-span-2">
            <label class="label" for="provider-name">Nombre o razón social</label>
            <input id="provider-name" v-model="form.name" type="text" class="input" required />
          </div>
          <div>
            <label class="label" for="provider-person">Tipo de persona</label>
            <select id="provider-person" v-model="form.person_type" class="select">
              <option value="Física">Persona física</option>
              <option value="Jurídica">Persona jurídica</option>
            </select>
          </div>
          <div>
            <label class="label" for="provider-regime">Régimen fiscal</label>
            <select id="provider-regime" v-model="form.tax_regime" class="select">
              <option value="Ordinario">Régimen ordinario</option>
              <option value="Simplificado">Régimen simplificado (RST)</option>
              <option value="Exento">Exento</option>
            </select>
          </div>
          <div>
            <label class="label" for="provider-term">Plazo de pago (días)</label>
            <input id="provider-term" v-model.number="form.payment_term" type="number" min="0" class="input" />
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
            <label class="label" for="provider-province">Provincia</label>
            <input id="provider-province" v-model="form.province" type="text" class="input" />
          </div>
          <div>
            <label class="label" for="provider-municipality">Municipio</label>
            <input id="provider-municipality" v-model="form.municipality" type="text" class="input" />
          </div>
          <div>
            <label class="label" for="provider-sector">Ciudad / sector</label>
            <input id="provider-sector" v-model="form.city_sector" type="text" class="input" />
          </div>
          <div class="md:col-span-2">
            <label class="label" for="provider-street">Calle y número</label>
            <input id="provider-street" v-model="form.street_number" type="text" class="input" />
          </div>
          <div>
            <label class="label" for="provider-zip">Código postal</label>
            <input id="provider-zip" v-model="form.zip_code" type="text" class="input" />
          </div>
        </div>
      </section>

      <section class="border-t border-slate-200 pt-6">
        <h2 class="section-title">Contacto</h2>
        <div class="mt-4 grid gap-4 md:grid-cols-3">
          <div>
            <label class="label" for="provider-contact">Nombre de contacto</label>
            <input id="provider-contact" v-model="form.contact_name" type="text" class="input" />
          </div>
          <div>
            <label class="label" for="provider-phone">Teléfono</label>
            <input id="provider-phone" v-model="form.phone" type="text" class="input" />
          </div>
          <div>
            <label class="label" for="provider-email">Email</label>
            <input id="provider-email" v-model="form.email" type="email" class="input" />
          </div>
        </div>
      </section>

      <p v-if="formError" class="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{{ formError }}</p>

      <div class="flex justify-end gap-2 border-t border-slate-200 pt-5">
        <button type="button" class="btn btn-secondary" @click="backToList">Cancelar</button>
        <button type="submit" class="btn btn-primary" :disabled="saving">{{ saving ? 'Guardando…' : 'Guardar proveedor' }}</button>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { api } from '../../services/api';
import { notify } from '../../composables/useToast';
import type { DgiiRncResult, Provider } from '../../types';
import PageHeader from '../../components/PageHeader.vue';
import EmptyState from '../../components/EmptyState.vue';

type View = 'list' | 'create' | 'edit';

const view = ref<View>('list');
const loading = ref(false);
const saving = ref(false);
const formError = ref('');
const search = ref('');
const providers = ref<Provider[]>([]);

const form = ref(emptyForm());
const rncLoading = ref(false);
const rncResult = ref<DgiiRncResult | null>(null);

function emptyForm() {
  return {
    id: null as number | null,
    rnc_rut: '',
    name: '',
    person_type: 'Física',
    tax_regime: 'Ordinario',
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

const filteredProviders = computed(() => {
  const term = search.value.trim().toLowerCase();
  if (!term) return providers.value;
  return providers.value.filter((provider) =>
    `${provider.name} ${provider.rnc_rut || ''} ${provider.rif || ''} ${provider.contact_name || ''} ${provider.email || ''}`
      .toLowerCase()
      .includes(term)
  );
});

onMounted(loadProviders);

async function loadProviders() {
  loading.value = true;
  try {
    providers.value = await api.get('/providers') as Provider[];
  } catch (error: any) {
    notify(error.message || 'No se pudieron cargar los proveedores', 'error');
  } finally {
    loading.value = false;
  }
}

function openCreate() {
  form.value = emptyForm();
  formError.value = '';
  rncResult.value = null;
  view.value = 'create';
}

function editProvider(provider: Provider) {
  form.value = {
    id: provider.id,
    rnc_rut: provider.rnc_rut || provider.rif || '',
    name: provider.name || '',
    person_type: provider.person_type || 'Física',
    tax_regime: provider.tax_regime || 'Ordinario',
    payment_term: Number(provider.payment_term ?? 30),
    province: provider.province || '',
    municipality: provider.municipality || '',
    city_sector: provider.city_sector || '',
    street_number: provider.street_number || '',
    zip_code: provider.zip_code || '',
    contact_name: provider.contact_name || '',
    phone: provider.phone || '',
    email: provider.email || ''
  };
  formError.value = '';
  rncResult.value = null;
  view.value = 'edit';
}

function backToList() {
  view.value = 'list';
  formError.value = '';
  loadProviders();
}

async function validateRnc() {
  const rnc = (form.value.rnc_rut || '').replace(/[^0-9]/g, '');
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
  if (!form.value.name.trim() || !form.value.rnc_rut.trim()) {
    formError.value = 'El nombre y el RNC/RUT son obligatorios.';
    notify(formError.value, 'warning');
    return;
  }

  saving.value = true;
  formError.value = '';
  try {
    if (form.value.id) {
      await api.put(`/providers/${form.value.id}`, form.value);
      notify('Proveedor actualizado correctamente.');
    } else {
      await api.post('/providers', form.value);
      notify('Proveedor creado correctamente.');
    }
    view.value = 'list';
    await loadProviders();
  } catch (error: any) {
    formError.value = error.message || 'No se pudo guardar el proveedor.';
    notify(formError.value, 'error');
  } finally {
    saving.value = false;
  }
}

async function deleteProvider(provider: Provider) {
  if (!window.confirm(`¿Eliminar el proveedor "${provider.name}"?`)) return;
  try {
    await api.delete(`/providers/${provider.id}`);
    notify('Proveedor eliminado correctamente.');
    await loadProviders();
  } catch (error: any) {
    notify(error.message || 'No se pudo eliminar el proveedor', 'error');
  }
}
</script>
