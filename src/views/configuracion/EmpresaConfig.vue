<template>
  <div>
    <PageHeader
      eyebrow="Configuración"
      title="Datos de la empresa"
      subtitle="Información fiscal que se imprime en facturas y comprobantes."
    >
      <template #actions>
        <button type="submit" form="company-form" class="btn btn-primary" :disabled="saving">
          {{ saving ? 'Guardando…' : 'Guardar cambios' }}
        </button>
      </template>
    </PageHeader>

    <form id="company-form" class="card-padded mx-auto max-w-4xl space-y-6" @submit.prevent="handleSave">
      <section>
        <h2 class="section-title">Identificación fiscal</h2>
        <div class="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <label class="label" for="company-name">Razón social</label>
            <input id="company-name" v-model="form.name" type="text" class="input" placeholder="Nombre de la empresa" required />
          </div>
          <div>
            <label class="label" for="company-rnc">RNC</label>
            <input id="company-rnc" v-model="form.rnc" type="text" class="input" placeholder="Ej. 131234567" />
          </div>
          <div>
            <label class="label" for="company-trade">Nombre comercial</label>
            <input id="company-trade" v-model="form.trade_name" type="text" class="input" placeholder="Opcional" />
          </div>
          <div>
            <label class="label" for="company-currency">Moneda</label>
            <select id="company-currency" v-model="form.currency" class="select">
              <option value="DOP">DOP - Peso dominicano</option>
              <option value="USD">USD - Dólar</option>
              <option value="EUR">EUR - Euro</option>
            </select>
          </div>
        </div>
      </section>

      <section>
        <h2 class="section-title">Contacto</h2>
        <div class="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <label class="label" for="company-phone">Teléfono</label>
            <input id="company-phone" v-model="form.phone" type="text" class="input" placeholder="Ej. 809-000-0000" />
          </div>
          <div>
            <label class="label" for="company-email">Correo</label>
            <input id="company-email" v-model="form.email" type="email" class="input" placeholder="empresa@correo.com" />
          </div>
          <div class="md:col-span-2">
            <label class="label" for="company-address">Dirección</label>
            <textarea id="company-address" v-model="form.address" class="input min-h-[90px]" placeholder="Calle, sector, municipio, provincia" />
          </div>
        </div>
      </section>

      <section>
        <h2 class="section-title">Facturación</h2>
        <div class="mt-4">
          <label class="label" for="company-footer">Pie de factura</label>
          <textarea id="company-footer" v-model="form.invoice_footer" class="input min-h-[90px]" placeholder="Texto legal o condiciones de pago" />
        </div>
      </section>

      <p v-if="formError" class="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{{ formError }}</p>

      <div class="flex justify-end gap-2 border-t border-slate-200 pt-5">
        <button type="submit" class="btn btn-primary" :disabled="saving">{{ saving ? 'Guardando…' : 'Guardar cambios' }}</button>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { api } from '../../services/api';
import { notify } from '../../composables/useToast';
import type { CompanySettings } from '../../types';
import PageHeader from '../../components/PageHeader.vue';

const saving = ref(false);
const formError = ref('');
const form = ref<CompanySettings>(emptyForm());

function emptyForm(): CompanySettings {
  return {
    id: 1,
    rnc: '',
    name: '',
    trade_name: '',
    address: '',
    phone: '',
    email: '',
    currency: 'DOP',
    invoice_footer: ''
  };
}

onMounted(loadSettings);

async function loadSettings() {
  try {
    const data = await api.get('/company-settings') as CompanySettings;
    if (data) form.value = { ...emptyForm(), ...data };
  } catch (error: any) {
    notify(error.message || 'No se pudieron cargar los datos de la empresa', 'error');
  }
}

async function handleSave() {
  if (!form.value.name.trim()) {
    formError.value = 'La razón social es obligatoria.';
    notify(formError.value, 'warning');
    return;
  }
  saving.value = true;
  formError.value = '';
  try {
    const saved = await api.put('/company-settings', form.value) as CompanySettings;
    form.value = { ...form.value, ...saved };
    notify('Datos de la empresa actualizados correctamente.');
  } catch (error: any) {
    formError.value = error.message || 'No se pudieron guardar los datos.';
    notify(formError.value, 'error');
  } finally {
    saving.value = false;
  }
}
</script>
