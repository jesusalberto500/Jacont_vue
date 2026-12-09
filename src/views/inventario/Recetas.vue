<template>
  <div>
    <PageHeader
      eyebrow="Inventario"
      title="Recetas (BOM)"
      subtitle="Define los componentes por unidad de cada producto terminado que fabricas."
    >
      <template #actions>
        <button type="button" class="btn btn-accent" @click="createNew">Nueva receta</button>
      </template>
    </PageHeader>

    <section v-if="view !== 'list'" class="card card-padded mb-5">
      <div class="flex items-center justify-between gap-3">
        <div>
          <h2 class="section-title">{{ view === 'edit' ? 'Editar receta' : 'Nueva receta' }}</h2>
          <p class="mt-1 text-xs text-slate-400">Las cantidades son por 1 unidad base del producto terminado.</p>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" @click="backToList">Cancelar</button>
      </div>

      <div class="mt-4 grid gap-4 md:grid-cols-2">
        <div>
          <label class="label" for="bom-product">Producto terminado</label>
          <select id="bom-product" v-model="form.articleId" class="select" :disabled="view === 'edit'">
            <option :value="null">Seleccione un producto</option>
            <option v-for="article in finishedArticles" :key="article.id" :value="article.id">
              {{ article.code }} · {{ article.name }}
            </option>
          </select>
          <p v-if="!finishedArticles.length" class="field-hint text-amber-600">
            No hay artículos de tipo “Producto terminado”. Créelos en el catálogo de artículos.
          </p>
        </div>
        <div>
          <label class="label" for="bom-name">Nombre de la receta</label>
          <input id="bom-name" v-model="form.name" type="text" class="input" placeholder="Opcional" />
        </div>
        <div class="md:col-span-2">
          <label class="label" for="bom-notes">Comentario</label>
          <input id="bom-notes" v-model="form.notes" type="text" class="input" placeholder="Opcional" />
        </div>
      </div>

      <div class="mt-5">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-semibold text-slate-700">Componentes</h3>
          <button type="button" class="btn btn-secondary btn-sm" @click="addLine">Agregar componente</button>
        </div>
        <div class="mt-3 overflow-x-auto">
          <table class="table-base min-w-[640px]">
            <thead>
              <tr>
                <th>Componente</th>
                <th class="w-40 text-right">Cantidad</th>
                <th class="w-28">UM</th>
                <th class="w-20 text-right">Quitar</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="!form.items.length">
                <td colspan="4" class="empty-row">Agrega al menos un componente.</td>
              </tr>
              <tr v-for="(line, index) in form.items" :key="index">
                <td>
                  <select v-model="line.article_id" class="select">
                    <option :value="null">Seleccione un artículo</option>
                    <option v-for="article in componentArticles" :key="article.id" :value="article.id">
                      {{ article.code }} · {{ article.name }}
                    </option>
                  </select>
                </td>
                <td>
                  <input v-model.number="line.qty" type="number" min="0" step="0.0001" class="input text-right" />
                </td>
                <td>
                  <span class="text-xs text-slate-500">{{ uomFor(line.article_id) }}</span>
                </td>
                <td class="text-right">
                  <button type="button" class="btn btn-ghost btn-sm !text-red-600" @click="form.items.splice(index, 1)">Quitar</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <p v-if="formError" class="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{{ formError }}</p>

      <div class="mt-4 flex justify-end gap-2">
        <button type="button" class="btn btn-secondary" @click="backToList">Cancelar</button>
        <button type="button" class="btn btn-primary" :disabled="saving" @click="save">
          {{ saving ? 'Guardando…' : 'Guardar receta' }}
        </button>
      </div>
    </section>

    <section class="card">
      <div class="border-b border-slate-100 p-4">
        <label class="label" for="bom-search">Buscar</label>
        <input id="bom-search" v-model="search" type="search" class="input" placeholder="Producto o nombre de receta" />
      </div>
      <div class="overflow-x-auto">
        <table class="table-base min-w-[760px]">
          <thead>
            <tr>
              <th>Producto</th>
              <th>Receta</th>
              <th class="text-right">Componentes</th>
              <th class="text-right">Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td colspan="4" class="empty-row">Cargando recetas…</td>
            </tr>
            <tr v-else-if="!filteredBoms.length">
              <td colspan="4" class="p-0">
                <EmptyState
                  title="Sin recetas registradas"
                  description="Crea una receta para poder generar órdenes de producción."
                  action-label="Nueva receta"
                  @action="createNew"
                />
              </td>
            </tr>
            <template v-else>
              <tr v-for="bom in filteredBoms" :key="bom.id">
                <td>
                  <span class="font-semibold text-slate-800">{{ bom.article_name }}</span>
                  <span class="ml-1 text-xs text-slate-400">{{ bom.article_code }}</span>
                </td>
                <td>{{ bom.name || '—' }}</td>
                <td class="text-right">{{ bom.line_count ?? 0 }}</td>
                <td>
                  <div class="flex justify-end gap-1">
                    <button type="button" class="btn btn-ghost btn-sm" @click="editBom(bom)">Editar</button>
                    <button type="button" class="btn btn-ghost btn-sm !text-red-600" @click="pendingDelete = bom">Ocultar</button>
                  </div>
                </td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>
    </section>

    <div v-if="pendingDelete" class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div class="w-full max-w-md rounded-xl bg-white p-5 shadow-xl">
        <h3 class="text-base font-bold text-[#273e50]">Ocultar receta</h3>
        <p class="mt-2 text-sm text-slate-600">
          ¿Ocultar la receta de {{ pendingDelete.article_name }}? Se conservará el historial.
        </p>
        <div class="mt-4 flex justify-end gap-2">
          <button type="button" class="btn btn-secondary" @click="pendingDelete = null">Cancelar</button>
          <button type="button" class="btn btn-primary" :disabled="saving" @click="hideBom">Ocultar</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { api } from '../../services/api';
import { notify } from '../../composables/useToast';
import type { Article, Bom } from '../../types';
import PageHeader from '../../components/PageHeader.vue';
import EmptyState from '../../components/EmptyState.vue';

type DraftLine = { article_id: number | null; qty: number | string };

const view = ref<'list' | 'create' | 'edit'>('list');
const loading = ref(false);
const saving = ref(false);
const search = ref('');
const formError = ref('');
const boms = ref<Bom[]>([]);
const articles = ref<Article[]>([]);
const pendingDelete = ref<Bom | null>(null);

const form = ref(emptyForm());

function emptyForm() {
  return {
    id: null as number | null,
    articleId: null as number | null,
    name: '',
    notes: '',
    items: [] as DraftLine[]
  };
}

const finishedArticles = computed(() => articles.value.filter((a) => a.item_type === 'producto_terminado' && Number(a.is_active) === 1));
const componentArticles = computed(() => articles.value.filter((a) => a.item_type !== 'producto_terminado' && Number(a.is_active) === 1));
const filteredBoms = computed(() => {
  const term = search.value.trim().toLowerCase();
  if (!term) return boms.value;
  return boms.value.filter((b) => `${b.article_code} ${b.article_name} ${b.name || ''}`.toLowerCase().includes(term));
});

function uomFor(articleId: number | null) {
  const article = articles.value.find((a) => a.id === articleId);
  return article?.uom_base || '—';
}

async function loadArticles() {
  try {
    articles.value = (await api.get('/articles') as Article[]) || [];
  } catch (error: any) {
    notify(error.message || 'No se pudieron cargar los artículos', 'error');
  }
}

async function loadBoms() {
  loading.value = true;
  try {
    boms.value = (await api.get('/boms') as Bom[]) || [];
  } catch (error: any) {
    notify(error.message || 'No se pudieron cargar las recetas', 'error');
  } finally {
    loading.value = false;
  }
}

function createNew() {
  form.value = emptyForm();
  formError.value = '';
  view.value = 'create';
}

async function editBom(bom: Bom) {
  try {
    const full = await api.get(`/boms/${bom.id}`) as Bom;
    form.value = {
      id: full.id,
      articleId: full.article_id,
      name: full.name || '',
      notes: full.notes || '',
      items: (full.lines || []).map((line) => ({ article_id: line.component_article_id, qty: Number(line.qty) }))
    };
    formError.value = '';
    view.value = 'edit';
  } catch (error: any) {
    notify(error.message || 'No se pudo cargar la receta', 'error');
  }
}

function addLine() {
  form.value.items.push({ article_id: null, qty: 1 });
}

function backToList() {
  view.value = 'list';
  formError.value = '';
}

function validate() {
  if (!form.value.articleId) return 'Selecciona el producto terminado.';
  if (!form.value.items.length) return 'Agrega al menos un componente.';
  for (const line of form.value.items) {
    if (!line.article_id) return 'Selecciona el artículo de cada componente.';
    if (!Number(line.qty) || Number(line.qty) <= 0) return 'Cada componente debe tener una cantidad mayor que cero.';
  }
  return '';
}

async function save() {
  formError.value = validate();
  if (formError.value) return;
  saving.value = true;
  try {
    const payload = {
      article_id: form.value.articleId,
      name: form.value.name.trim(),
      notes: form.value.notes.trim(),
      items: form.value.items.map((line) => ({ article_id: line.article_id, qty: Number(line.qty) }))
    };
    if (form.value.id) {
      await api.put(`/boms/${form.value.id}`, payload);
      notify('Receta actualizada.', 'success');
    } else {
      await api.post('/boms', payload);
      notify('Receta creada.', 'success');
    }
    view.value = 'list';
    await loadBoms();
  } catch (error: any) {
    formError.value = error.message || 'No se pudo guardar la receta';
    notify(formError.value, 'error');
  } finally {
    saving.value = false;
  }
}

async function hideBom() {
  if (!pendingDelete.value) return;
  saving.value = true;
  try {
    await api.delete(`/boms/${pendingDelete.value.id}`);
    notify('Receta ocultada.', 'success');
    pendingDelete.value = null;
    await loadBoms();
  } catch (error: any) {
    notify(error.message || 'No se pudo ocultar la receta', 'error');
  } finally {
    saving.value = false;
  }
}

onMounted(async () => {
  await Promise.all([loadArticles(), loadBoms()]);
});
</script>
