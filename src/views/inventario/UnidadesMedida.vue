<template>
  <div>
    <PageHeader
      eyebrow="Inventario"
      title="Unidades de medida"
      subtitle="Catálogo de unidades principales y conversiones globales aplicables a todos los artículos."
    >
      <template #actions>
        <button type="button" class="btn btn-accent" :disabled="editingId === -1" @click="startCreate">+ Nueva unidad</button>
      </template>
    </PageHeader>

    <section class="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div class="stat-card">
        <div>
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Unidades</p>
          <p class="mt-1 text-2xl font-bold text-[#273e50]">{{ units.length }}</p>
        </div>
        <span class="rounded-lg bg-blue-50 p-2 text-blue-600">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 6l3 1m0 0l-3 9a5 5 0 006 0l3-9M6 7l3-1m-3 1l-3-1m6 0l3 1m0 0l3 9a5 5 0 006 0l3-9m-3 1l-3-1" />
          </svg>
        </span>
      </div>
      <div class="stat-card">
        <div>
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Principales</p>
          <p class="mt-1 text-2xl font-bold text-[#273e50]">{{ primaryCount }}</p>
        </div>
        <span class="rounded-lg bg-emerald-50 p-2 text-emerald-600">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
          </svg>
        </span>
      </div>
      <div class="stat-card">
        <div>
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Conversiones</p>
          <p class="mt-1 text-2xl font-bold text-[#273e50]">{{ derivedCount }}</p>
        </div>
        <span class="rounded-lg bg-cyan-50 p-2 text-cyan-600">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
          </svg>
        </span>
      </div>
    </section>

    <p v-if="error" class="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{{ error }}</p>

    <section class="card overflow-hidden">
      <div class="border-b border-slate-200 p-4">
        <div class="relative w-full sm:max-w-sm">
          <svg xmlns="http://www.w3.org/2000/svg" class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input v-model="search" type="search" class="input pl-9" placeholder="Buscar unidad o abreviatura…" />
        </div>
      </div>
      <div class="overflow-x-auto">
        <table class="table-base min-w-[900px]">
          <thead>
            <tr>
              <th>Unidad</th>
              <th>Abrev.</th>
              <th>Equivale a</th>
              <th>Factor</th>
              <th>Relación</th>
              <th class="text-center">Artículos</th>
              <th class="text-right">Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="editingId === -1" class="bg-cyan-50/40">
              <td>
                <input v-model="draft.name" type="text" class="input" placeholder="Ej. Docena" @keydown.enter.prevent="saveDraft" @keydown.esc="cancelEdit" />
              </td>
              <td>
                <input v-model="draft.abbr" type="text" class="input uppercase" placeholder="DZ" @keydown.enter.prevent="saveDraft" @keydown.esc="cancelEdit" />
              </td>
              <td>
                <select v-model="draft.base_abbr" class="select">
                  <option value="">Unidad principal</option>
                  <option v-for="unit in primaryUnitsForDraft" :key="unit.id" :value="unit.abbr">{{ unit.name }} ({{ unit.abbr }})</option>
                </select>
              </td>
              <td>
                <input v-if="draft.base_abbr" v-model.number="draft.conversion_factor" type="number" step="0.0001" min="0.0001" class="input text-center" @keydown.enter.prevent="saveDraft" @keydown.esc="cancelEdit" />
                <span v-else class="text-sm text-slate-400">—</span>
              </td>
              <td class="text-sm italic text-slate-500">{{ relationText(draft) }}</td>
              <td class="text-center text-slate-400">—</td>
              <td>
                <div class="flex justify-end gap-1">
                  <button type="button" class="btn btn-ghost btn-sm !text-emerald-600" :disabled="saving" @click="saveDraft">{{ saving ? '…' : 'Guardar' }}</button>
                  <button type="button" class="btn btn-ghost btn-sm" @click="cancelEdit">Cancelar</button>
                </div>
              </td>
            </tr>

            <template v-for="unit in filteredUnits" :key="unit.id">
              <tr v-if="editingId === unit.id" class="bg-cyan-50/40">
                <td><input v-model="draft.name" type="text" class="input" @keydown.enter.prevent="saveDraft" @keydown.esc="cancelEdit" /></td>
                <td><input v-model="draft.abbr" type="text" class="input uppercase" @keydown.enter.prevent="saveDraft" @keydown.esc="cancelEdit" /></td>
                <td>
                  <select v-model="draft.base_abbr" class="select" :disabled="draftUsedAsBase">
                    <option value="">Unidad principal</option>
                    <option v-for="base in primaryUnitsForDraft" :key="base.id" :value="base.abbr">{{ base.name }} ({{ base.abbr }})</option>
                  </select>
                  <span v-if="draftUsedAsBase" class="mt-1 block text-[10px] text-amber-700">Es base de otras unidades</span>
                </td>
                <td>
                  <input v-if="draft.base_abbr" v-model.number="draft.conversion_factor" type="number" step="0.0001" min="0.0001" class="input text-center" @keydown.enter.prevent="saveDraft" @keydown.esc="cancelEdit" />
                  <span v-else class="text-sm text-slate-400">—</span>
                </td>
                <td class="text-sm italic text-slate-500">{{ relationText(draft) }}</td>
                <td class="text-center">{{ countArticlesUsing(unit.abbr) }}</td>
                <td>
                  <div class="flex justify-end gap-1">
                    <button type="button" class="btn btn-ghost btn-sm !text-emerald-600" :disabled="saving" @click="saveDraft">{{ saving ? '…' : 'Guardar' }}</button>
                    <button type="button" class="btn btn-ghost btn-sm" @click="cancelEdit">Cancelar</button>
                  </div>
                </td>
              </tr>
              <tr v-else>
                <td class="font-medium text-[#273e50]">{{ unit.name }}</td>
                <td><span class="badge bg-slate-100 text-[#273e50]">{{ unit.abbr }}</span></td>
                <td>
                  <span v-if="unit.base_abbr" class="font-semibold text-cyan-700">{{ baseName(unit.base_abbr) }} ({{ unit.base_abbr }})</span>
                  <span v-else class="badge bg-emerald-50 text-emerald-700">Principal</span>
                </td>
                <td class="font-bold">{{ unit.base_abbr ? Number(unit.conversion_factor) : '—' }}</td>
                <td class="italic text-slate-500">{{ relationText(unit) }}</td>
                <td class="text-center">{{ countArticlesUsing(unit.abbr) }}</td>
                <td>
                  <div class="flex justify-end gap-1">
                    <button type="button" class="btn btn-ghost btn-sm" @click="startEdit(unit)">Editar</button>
                    <button type="button" class="btn btn-ghost btn-sm !text-red-500 hover:!bg-red-50" @click="deleteUnit(unit)">Eliminar</button>
                  </div>
                </td>
              </tr>
            </template>

            <tr v-if="loading">
              <td colspan="7" class="empty-row">Cargando unidades…</td>
            </tr>
            <tr v-else-if="units.length === 0 && editingId !== -1">
              <td colspan="7" class="p-0">
                <EmptyState title="No hay unidades registradas" description="Crea la primera unidad principal para comenzar." action-label="Nueva unidad" @action="startCreate" />
              </td>
            </tr>
            <tr v-else-if="filteredUnits.length === 0 && editingId !== -1">
              <td colspan="7" class="empty-row">No se encontraron unidades para “{{ search }}”.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { api } from '../../services/api';
import { notify } from '../../composables/useToast';
import type { Article, UnitOfMeasure } from '../../types';
import PageHeader from '../../components/PageHeader.vue';
import EmptyState from '../../components/EmptyState.vue';

const loading = ref(false);
const saving = ref(false);
const error = ref('');
const search = ref('');
const units = ref<UnitOfMeasure[]>([]);
const articles = ref<Article[]>([]);
const editingId = ref<number | null>(null);
const draft = ref(emptyDraft());

function emptyDraft() {
  return {
    id: null as number | null,
    name: '',
    abbr: '',
    base_abbr: '',
    conversion_factor: 1
  };
}

const primaryUnitsForDraft = computed(() => units.value.filter((unit) => !unit.base_abbr && unit.id !== draft.value.id));
const editingUnit = computed(() => units.value.find((unit) => unit.id === editingId.value));
const draftUsedAsBase = computed(() => {
  const original = editingUnit.value;
  if (!original) return false;
  return units.value.some((unit) => unit.base_abbr === original.abbr);
});
const filteredUnits = computed(() => {
  const term = search.value.trim().toLowerCase();
  if (!term) return units.value;
  return units.value.filter((unit) => `${unit.name} ${unit.abbr} ${unit.base_abbr || ''}`.toLowerCase().includes(term));
});
const primaryCount = computed(() => units.value.filter((unit) => !unit.base_abbr).length);
const derivedCount = computed(() => units.value.filter((unit) => Boolean(unit.base_abbr)).length);

onMounted(loadAll);

async function loadAll() {
  loading.value = true;
  error.value = '';
  try {
    const [uomRows, articleRows] = await Promise.all([
      api.get('/uom'),
      api.get('/articles')
    ]);
    units.value = uomRows as UnitOfMeasure[];
    articles.value = articleRows as Article[];
  } catch (e: any) {
    error.value = e.message || 'No se pudieron cargar los datos.';
    notify(error.value, 'error');
  } finally {
    loading.value = false;
  }
}

function baseName(abbr: string) {
  return units.value.find((unit) => unit.abbr === abbr)?.name || abbr;
}

function countArticlesUsing(abbr: string) {
  return articles.value.filter((article) => article.uom_base === abbr).length;
}

function relationText(unit: any) {
  if (!unit.base_abbr) return '—';
  return `1 ${unit.abbr || '?'} = ${Number(unit.conversion_factor) || 0} ${unit.base_abbr}`;
}

function startCreate() {
  editingId.value = -1;
  draft.value = emptyDraft();
  error.value = '';
}

function startEdit(unit: UnitOfMeasure) {
  editingId.value = unit.id;
  draft.value = {
    id: unit.id,
    name: unit.name,
    abbr: unit.abbr,
    base_abbr: unit.base_abbr || '',
    conversion_factor: Number(unit.conversion_factor) || 1
  };
  error.value = '';
}

function cancelEdit() {
  editingId.value = null;
  error.value = '';
}

async function saveDraft() {
  const name = draft.value.name.trim();
  const abbr = draft.value.abbr.trim().toUpperCase();
  const baseAbbr = draft.value.base_abbr || null;
  const conversionFactor = baseAbbr ? Number(draft.value.conversion_factor) : 1;

  if (!name || !abbr) {
    error.value = 'Nombre y abreviatura son obligatorios.';
    notify(error.value, 'warning');
    return;
  }
  const duplicate = units.value.find((unit) => String(unit.abbr).toUpperCase() === abbr && unit.id !== draft.value.id);
  if (duplicate) {
    error.value = `Ya existe una unidad con la abreviatura "${abbr}".`;
    notify(error.value, 'warning');
    return;
  }
  if (draftUsedAsBase.value && baseAbbr) {
    error.value = 'Esta unidad es base de otras unidades y no puede convertirse en equivalente.';
    notify(error.value, 'warning');
    return;
  }
  if (baseAbbr && (!Number.isFinite(conversionFactor) || conversionFactor <= 0)) {
    error.value = 'La cantidad equivalente debe ser mayor a 0.';
    notify(error.value, 'warning');
    return;
  }

  saving.value = true;
  error.value = '';
  try {
    const payload = { name, abbr, base_abbr: baseAbbr, conversion_factor: conversionFactor };
    if (draft.value.id) {
      await api.put(`/uom/${draft.value.id}`, payload);
      notify('Unidad actualizada correctamente.');
    } else {
      await api.post('/uom', payload);
      notify('Unidad creada correctamente.');
    }
    await loadAll();
    editingId.value = null;
  } catch (e: any) {
    error.value = e.message || 'No se pudo guardar la unidad.';
    notify(error.value, 'error');
  } finally {
    saving.value = false;
  }
}

async function deleteUnit(unit: UnitOfMeasure) {
  if (!window.confirm(`¿Eliminar la unidad "${unit.name} (${unit.abbr})"?`)) return;
  error.value = '';
  try {
    await api.delete(`/uom/${unit.id}`);
    notify('Unidad eliminada correctamente.');
    await loadAll();
  } catch (e: any) {
    error.value = e.message || 'No se pudo eliminar la unidad.';
    notify(error.value, 'error');
  }
}
</script>
