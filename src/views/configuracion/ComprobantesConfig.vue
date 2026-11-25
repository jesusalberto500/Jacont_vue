<template>
  <div class="space-y-6">
    <PageHeader
      eyebrow="Configuración"
      title="Comprobantes y secuencias NCF"
      subtitle="Administra los tipos de comprobante fiscal y los rangos autorizados para emitir facturas."
    />

    <section class="card overflow-hidden">
      <div class="flex items-center justify-between border-b border-slate-200 p-4">
        <div>
          <h2 class="section-title">Tipos de comprobante</h2>
          <p class="mt-1 text-xs text-slate-400">Solo los tipos activos pueden emitirse.</p>
        </div>
      </div>

      <div class="overflow-x-auto">
        <table class="table-base min-w-[760px]">
          <thead>
            <tr>
              <th>Código</th>
              <th>Nombre</th>
              <th>Dirección</th>
              <th>Electrónico</th>
              <th>Estado</th>
              <th class="text-right">Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td colspan="6" class="empty-row">Cargando comprobantes…</td>
            </tr>
            <tr v-else-if="!types.length">
              <td colspan="6" class="empty-row">No hay tipos de comprobante.</td>
            </tr>
            <template v-else>
              <tr v-for="item in types" :key="item.id">
                <td class="font-semibold text-slate-800">{{ item.code }}</td>
                <td class="font-medium text-[#273e50]">{{ item.name }}</td>
                <td class="capitalize">{{ item.direction }}</td>
                <td>{{ Number(item.is_electronic) === 1 ? 'Sí' : 'No' }}</td>
                <td><StatusBadge :status="Number(item.is_active) === 1 ? 'Activo' : 'Inactivo'" /></td>
                <td>
                  <div class="flex justify-end gap-1">
                    <button type="button" class="btn btn-ghost btn-sm" @click="editType(item)">Editar</button>
                    <button type="button" class="btn btn-ghost btn-sm !text-red-500 hover:!bg-red-50" @click="deleteType(item)">Eliminar</button>
                  </div>
                </td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>

      <form class="border-t border-slate-200 p-4" @submit.prevent="saveType">
        <div class="grid gap-3 md:grid-cols-2 lg:grid-cols-6">
          <div>
            <label class="label" for="type-code">Código</label>
            <input id="type-code" v-model="typeForm.code" type="text" class="input" placeholder="31" required />
          </div>
          <div class="lg:col-span-2">
            <label class="label" for="type-name">Nombre</label>
            <input id="type-name" v-model="typeForm.name" type="text" class="input" placeholder="Factura de Crédito Fiscal" required />
          </div>
          <div>
            <label class="label" for="type-direction">Dirección</label>
            <select id="type-direction" v-model="typeForm.direction" class="select">
              <option value="venta">Venta</option>
              <option value="compra">Compra</option>
            </select>
          </div>
          <div>
            <label class="label" for="type-active">Estado</label>
            <select id="type-active" v-model="typeForm.active" class="select">
              <option :value="true">Activo</option>
              <option :value="false">Inactivo</option>
            </select>
          </div>
          <div class="flex items-end gap-2">
            <button type="submit" class="btn btn-primary w-full" :disabled="typeSaving">
              {{ typeSaving ? 'Guardando…' : typeForm.id ? 'Actualizar' : 'Agregar' }}
            </button>
          </div>
        </div>
        <label class="mt-3 flex items-center gap-2 text-sm font-medium text-slate-700">
          <input v-model="typeForm.is_electronic" type="checkbox" class="h-4 w-4 rounded border-slate-300" />
          Comprobante electrónico
        </label>
        <div class="mt-2 flex items-center justify-between gap-3">
          <p v-if="typeError" class="text-sm font-medium text-red-600">{{ typeError }}</p>
          <button v-if="typeForm.id" type="button" class="btn btn-ghost btn-sm" @click="resetTypeForm">Cancelar edición</button>
        </div>
      </form>
    </section>

    <section class="card overflow-hidden">
      <div class="flex items-center justify-between border-b border-slate-200 p-4">
        <div>
          <h2 class="section-title">Secuencias NCF</h2>
          <p class="mt-1 text-xs text-slate-400">El próximo NCF se consume de forma correlativa al emitir.</p>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" @click="loadAll">Recargar</button>
      </div>

      <div class="overflow-x-auto">
        <table class="table-base min-w-[980px]">
          <thead>
            <tr>
              <th>Tipo</th>
              <th>Sucursal</th>
              <th>Prefijo</th>
              <th>Rango</th>
              <th>Próximo NCF</th>
              <th>Vigencia</th>
              <th>Demo</th>
              <th>Estado</th>
              <th class="text-right">Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td colspan="9" class="empty-row">Cargando secuencias…</td>
            </tr>
            <tr v-else-if="!sequences.length">
              <td colspan="9" class="empty-row">No hay secuencias registradas.</td>
            </tr>
            <template v-else>
              <tr v-for="item in sequences" :key="item.id">
                <td class="font-semibold text-slate-800">{{ item.comprobante_code }} · {{ item.comprobante_name }}</td>
                <td>{{ item.branch_code }} · {{ item.branch_name }}</td>
                <td class="font-mono">{{ item.prefix }}</td>
                <td>{{ item.start_number }} - {{ item.end_number }}</td>
                <td class="font-mono font-semibold text-[#273e50]">{{ item.next_ncf }}</td>
                <td class="text-xs">{{ formatDate(item.valid_from) }} → {{ formatDate(item.valid_until) }}</td>
                <td>{{ Number(item.is_demo) === 1 ? 'Sí' : 'No' }}</td>
                <td><StatusBadge :status="Number(item.is_active) === 1 ? 'Activo' : 'Inactivo'" /></td>
                <td>
                  <div class="flex justify-end gap-1">
                    <button type="button" class="btn btn-ghost btn-sm" @click="editSequence(item)">Editar</button>
                    <button type="button" class="btn btn-ghost btn-sm !text-red-500 hover:!bg-red-50" @click="deleteSequence(item)">Eliminar</button>
                  </div>
                </td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>

      <form class="border-t border-slate-200 p-4" @submit.prevent="saveSequence">
        <div class="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <label class="label" for="seq-type">Tipo de comprobante</label>
            <select id="seq-type" v-model.number="seqForm.comprobante_type_id" class="select" required>
              <option :value="0" disabled>Seleccione…</option>
              <option v-for="type in types" :key="type.id" :value="type.id">{{ type.code }} · {{ type.name }}</option>
            </select>
          </div>
          <div>
            <label class="label" for="seq-branch">Sucursal</label>
            <select id="seq-branch" v-model.number="seqForm.branch_id" class="select" required>
              <option :value="0" disabled>Seleccione…</option>
              <option v-for="branch in branches" :key="branch.id" :value="branch.id">{{ branch.code }} · {{ branch.name }}</option>
            </select>
          </div>
          <div>
            <label class="label" for="seq-prefix">Prefijo</label>
            <input id="seq-prefix" v-model="seqForm.prefix" type="text" class="input uppercase" placeholder="B01" required />
          </div>
          <div>
            <label class="label" for="seq-next">Próximo número</label>
            <input id="seq-next" v-model.number="seqForm.next_number" type="number" min="1" class="input text-right" required />
          </div>
          <div>
            <label class="label" for="seq-start">Inicial</label>
            <input id="seq-start" v-model.number="seqForm.start_number" type="number" min="1" class="input text-right" required />
          </div>
          <div>
            <label class="label" for="seq-end">Final</label>
            <input id="seq-end" v-model.number="seqForm.end_number" type="number" min="1" class="input text-right" required />
          </div>
          <div>
            <label class="label" for="seq-from">Vigente desde</label>
            <input id="seq-from" v-model="seqForm.valid_from" type="date" class="input" />
          </div>
          <div>
            <label class="label" for="seq-until">Vigente hasta</label>
            <input id="seq-until" v-model="seqForm.valid_until" type="date" class="input" />
          </div>
        </div>
        <div class="mt-3 flex flex-wrap items-center gap-4">
          <label class="flex items-center gap-2 text-sm font-medium text-slate-700">
            <input v-model="seqForm.is_demo" type="checkbox" class="h-4 w-4 rounded border-slate-300" />
            Rango demo (pruebas)
          </label>
          <label class="flex items-center gap-2 text-sm font-medium text-slate-700">
            <input v-model="seqForm.active" type="checkbox" class="h-4 w-4 rounded border-slate-300" />
            Activa
          </label>
          <div class="ml-auto flex items-center gap-2">
            <button v-if="seqForm.id" type="button" class="btn btn-ghost btn-sm" @click="resetSequenceForm">Cancelar edición</button>
            <button type="submit" class="btn btn-primary" :disabled="seqSaving">
              {{ seqSaving ? 'Guardando…' : seqForm.id ? 'Actualizar secuencia' : 'Agregar secuencia' }}
            </button>
          </div>
        </div>
        <p v-if="seqError" class="mt-2 text-sm font-medium text-red-600">{{ seqError }}</p>
      </form>

      <details class="border-t border-slate-200 p-4">
        <summary class="cursor-pointer text-sm font-semibold text-[#273e50]">Importar secuencias (JSON)</summary>
        <p class="mt-2 text-xs text-slate-400">Formato: arreglo de objetos con comprobante_code, branch_code, prefix, start_number, end_number, next_number, valid_from, valid_until e is_demo.</p>
        <textarea v-model="importText" class="input mt-2 min-h-[140px] font-mono text-xs" spellcheck="false" />
        <div class="mt-2 flex items-center justify-between gap-2">
          <p v-if="importError" class="text-sm font-medium text-red-600">{{ importError }}</p>
          <button type="button" class="btn btn-accent ml-auto" :disabled="importing" @click="importSequences">
            {{ importing ? 'Importando…' : 'Importar secuencias' }}
          </button>
        </div>
      </details>
    </section>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { api } from '../../services/api';
import { notify } from '../../composables/useToast';
import type { Branch, ComprobanteType, DocumentSequence } from '../../types';
import PageHeader from '../../components/PageHeader.vue';
import StatusBadge from '../../components/StatusBadge.vue';

const loading = ref(false);
const typeSaving = ref(false);
const seqSaving = ref(false);
const importing = ref(false);
const typeError = ref('');
const seqError = ref('');
const importError = ref('');
const types = ref<ComprobanteType[]>([]);
const branches = ref<Branch[]>([]);
const sequences = ref<DocumentSequence[]>([]);
const typeForm = ref(emptyType());
const seqForm = ref(emptySequence());
const importText = ref(`[
  { "comprobante_code": "31", "branch_code": "SUC01", "prefix": "B01", "start_number": 1, "end_number": 500, "next_number": 1, "valid_from": "2026-01-01", "valid_until": "2026-12-31", "is_demo": 1 }
]`);

function emptyType() {
  return {
    id: null as number | null,
    code: '',
    name: '',
    direction: 'venta',
    is_electronic: false,
    active: true
  };
}

function emptySequence() {
  return {
    id: null as number | null,
    comprobante_type_id: 0,
    branch_id: 0,
    prefix: '',
    start_number: 1,
    end_number: 0,
    next_number: 1,
    valid_from: '',
    valid_until: '',
    is_demo: true,
    active: true
  };
}

onMounted(loadAll);

async function loadAll() {
  loading.value = true;
  try {
    const [typeRows, branchRows, sequenceRows] = await Promise.all([
      api.get('/comprobante-types') as Promise<ComprobanteType[]>,
      api.get('/branches') as Promise<Branch[]>,
      api.get('/document-sequences') as Promise<DocumentSequence[]>
    ]);
    types.value = typeRows;
    branches.value = branchRows;
    sequences.value = sequenceRows;
    if (!seqForm.value.comprobante_type_id && types.value.length) {
      seqForm.value.comprobante_type_id = types.value[0].id;
    }
    if (!seqForm.value.branch_id && branches.value.length) {
      seqForm.value.branch_id = branches.value[0].id;
    }
  } catch (error: any) {
    notify(error.message || 'No se pudo cargar la configuración de comprobantes', 'error');
  } finally {
    loading.value = false;
  }
}

function resetTypeForm() {
  typeForm.value = emptyType();
  typeError.value = '';
}

function editType(item: ComprobanteType) {
  typeForm.value = {
    id: item.id,
    code: item.code,
    name: item.name,
    direction: item.direction,
    is_electronic: Number(item.is_electronic) === 1,
    active: Number(item.is_active) === 1
  };
  typeError.value = '';
}

async function saveType() {
  if (!typeForm.value.code.trim() || !typeForm.value.name.trim()) {
    typeError.value = 'El código y el nombre son obligatorios.';
    return;
  }
  typeSaving.value = true;
  typeError.value = '';
  try {
    const payload = {
      code: typeForm.value.code,
      name: typeForm.value.name,
      direction: typeForm.value.direction,
      is_electronic: typeForm.value.is_electronic ? 1 : 0,
      is_active: typeForm.value.active
    };
    if (typeForm.value.id) {
      await api.put(`/comprobante-types/${typeForm.value.id}`, payload);
      notify('Tipo de comprobante actualizado correctamente.');
    } else {
      await api.post('/comprobante-types', payload);
      notify('Tipo de comprobante creado correctamente.');
    }
    resetTypeForm();
    await loadAll();
  } catch (error: any) {
    typeError.value = error.message || 'No se pudo guardar el tipo de comprobante.';
    notify(typeError.value, 'error');
  } finally {
    typeSaving.value = false;
  }
}

async function deleteType(item: ComprobanteType) {
  if (!window.confirm(`¿Eliminar el comprobante "${item.code} - ${item.name}"?`)) return;
  try {
    await api.delete(`/comprobante-types/${item.id}`);
    notify('Tipo de comprobante eliminado correctamente.');
    await loadAll();
  } catch (error: any) {
    notify(error.message || 'No se pudo eliminar el tipo de comprobante', 'error');
  }
}

function resetSequenceForm() {
  seqForm.value = emptySequence();
  if (types.value.length) seqForm.value.comprobante_type_id = types.value[0].id;
  if (branches.value.length) seqForm.value.branch_id = branches.value[0].id;
  seqError.value = '';
}

function editSequence(item: DocumentSequence) {
  seqForm.value = {
    id: item.id,
    comprobante_type_id: item.comprobante_type_id,
    branch_id: item.branch_id,
    prefix: item.prefix,
    start_number: Number(item.start_number),
    end_number: Number(item.end_number),
    next_number: Number(item.next_number),
    valid_from: item.valid_from || '',
    valid_until: item.valid_until || '',
    is_demo: Number(item.is_demo) === 1,
    active: Number(item.is_active) === 1
  };
  seqError.value = '';
}

async function saveSequence() {
  if (!seqForm.value.comprobante_type_id || !seqForm.value.branch_id || !seqForm.value.prefix.trim()) {
    seqError.value = 'Tipo, sucursal y prefijo son obligatorios.';
    return;
  }
  if (Number(seqForm.value.end_number) < Number(seqForm.value.start_number)) {
    seqError.value = 'El número final no puede ser menor al inicial.';
    return;
  }
  if (Number(seqForm.value.next_number) < Number(seqForm.value.start_number) || Number(seqForm.value.next_number) > Number(seqForm.value.end_number)) {
    seqError.value = 'El próximo número debe estar dentro del rango.';
    return;
  }
  seqSaving.value = true;
  seqError.value = '';
  try {
    const payload = {
      comprobante_type_id: seqForm.value.comprobante_type_id,
      branch_id: seqForm.value.branch_id,
      prefix: seqForm.value.prefix,
      start_number: Number(seqForm.value.start_number),
      end_number: Number(seqForm.value.end_number),
      next_number: Number(seqForm.value.next_number),
      valid_from: seqForm.value.valid_from || null,
      valid_until: seqForm.value.valid_until || null,
      is_demo: seqForm.value.is_demo ? 1 : 0,
      is_active: seqForm.value.active
    };
    if (seqForm.value.id) {
      await api.put(`/document-sequences/${seqForm.value.id}`, payload);
      notify('Secuencia actualizada correctamente.');
    } else {
      await api.post('/document-sequences', payload);
      notify('Secuencia creada correctamente.');
    }
    resetSequenceForm();
    await loadAll();
  } catch (error: any) {
    seqError.value = error.message || 'No se pudo guardar la secuencia.';
    notify(seqError.value, 'error');
  } finally {
    seqSaving.value = false;
  }
}

async function deleteSequence(item: DocumentSequence) {
  if (!window.confirm(`¿Eliminar la secuencia ${item.prefix} (${item.comprobante_code})?`)) return;
  try {
    await api.delete(`/document-sequences/${item.id}`);
    notify('Secuencia eliminada correctamente.');
    await loadAll();
  } catch (error: any) {
    notify(error.message || 'No se pudo eliminar la secuencia', 'error');
  }
}

async function importSequences() {
  importError.value = '';
  let items: any[] = [];
  try {
    const parsed = JSON.parse(importText.value);
    items = Array.isArray(parsed) ? parsed : [];
  } catch {
    importError.value = 'El JSON no es válido.';
    return;
  }
  if (!items.length) {
    importError.value = 'Debe incluir al menos una secuencia.';
    return;
  }
  importing.value = true;
  try {
    const result = await api.post('/document-sequences/import', { items }) as { imported: number };
    notify(`Secuencias importadas: ${result.imported}`);
    await loadAll();
  } catch (error: any) {
    importError.value = error.message || 'No se pudieron importar las secuencias.';
    notify(importError.value, 'error');
  } finally {
    importing.value = false;
  }
}

function formatDate(value?: string | null) {
  return value || '—';
}
</script>
