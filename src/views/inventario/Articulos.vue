<template>
  <div>
    <PageHeader
      eyebrow="Inventario"
      :title="view === 'list' ? 'Catálogo de artículos' : form.id ? 'Editar artículo' : 'Nuevo artículo'"
      :subtitle="view === 'list' ? 'Consulta códigos, nombres comerciales, unidad base y estado.' : 'Define la identificación del artículo y sus nombres para cada documento.'"
    >
      <template #actions>
        <template v-if="view === 'list'">
          <button type="button" class="btn btn-secondary" @click="viewCosts()">Ver costo de artículos</button>
          <button type="button" class="btn btn-accent" @click="createNew">+ Nuevo artículo</button>
        </template>
        <template v-else>
          <button type="button" class="btn btn-secondary" @click="backToList">Cancelar</button>
          <button type="submit" form="article-form" class="btn btn-primary" :disabled="saving">{{ saving ? 'Guardando…' : 'Guardar artículo' }}</button>
        </template>
      </template>
    </PageHeader>

    <template v-if="view === 'list'">
      <section class="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div class="stat-card">
          <div>
            <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Artículos</p>
            <p class="mt-1 text-2xl font-bold text-[#273e50]">{{ items.length }}</p>
          </div>
          <span class="rounded-lg bg-blue-50 p-2 text-blue-600">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </svg>
          </span>
        </div>
        <div class="stat-card">
          <div>
            <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Activos</p>
            <p class="mt-1 text-2xl font-bold text-[#273e50]">{{ activeCount }}</p>
          </div>
          <span class="rounded-lg bg-emerald-50 p-2 text-emerald-600">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </span>
        </div>
        <div class="stat-card">
          <div>
            <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Unidades en uso</p>
            <p class="mt-1 text-2xl font-bold text-[#273e50]">{{ unitsInUse }}</p>
          </div>
          <span class="rounded-lg bg-cyan-50 p-2 text-cyan-600">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 6l3 1m0 0l-3 9a5 5 0 006 0l3-9M6 7l3-1m-3 1l-3-1m6 0l3 1m0 0l3 9a5 5 0 006 0l3-9m-3 1l-3-1" />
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
            <input v-model="search" type="search" class="input pl-9" placeholder="Buscar por código, nombre, lote o línea de negocio…" />
          </div>
          <p class="text-xs font-medium text-slate-400">{{ filteredItems.length }} artículo(s)</p>
        </div>
        <div class="overflow-x-auto">
          <table class="table-base min-w-[1100px]">
            <thead>
              <tr>
                <th>Código</th>
                <th>Nombre</th>
                <th>Lote</th>
                <th>Línea de negocio</th>
                <th>P. venta</th>
                <th>N. venta</th>
                <th>N. compra</th>
                <th>Unidad base</th>
                <th>Impuesto</th>
                <th>Estado</th>
                <th class="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="loading">
                <td colspan="11" class="empty-row">Cargando artículos…</td>
              </tr>
              <tr v-else-if="!filteredItems.length">
                <td colspan="11" class="p-0">
                  <EmptyState title="No hay artículos" description="Crea el primer artículo para utilizarlo en compras y ventas." action-label="Nuevo artículo" @action="createNew" />
                </td>
              </tr>
              <template v-else>
                <tr v-for="item in filteredItems" :key="item.id">
                  <td class="font-semibold text-slate-800">{{ item.code }}</td>
                  <td>
                    <p class="font-medium text-[#273e50]">{{ item.name }}</p>
                    <p v-if="item.alias" class="text-xs text-slate-400">{{ item.alias }}</p>
                  </td>
                  <td>{{ item.lote || '—' }}</td>
                  <td>{{ item.linea_negocio_name || '—' }}</td>
                  <td>{{ item.sales_name || '—' }}</td>
                  <td class="font-semibold text-[#273e50]">{{ formatPrice(item.sale_price) }}</td>
                  <td>{{ item.purchase_name || '—' }}</td>
                  <td><span class="badge bg-slate-100 text-slate-600">{{ item.uom_base || '—' }}</span></td>
                  <td>
                    <span v-if="item.tax_name" class="badge bg-cyan-50 text-cyan-700">{{ item.tax_name }}</span>
                    <span v-else class="text-xs text-slate-400">Sin impuesto</span>
                  </td>
                  <td><StatusBadge :status="Number(item.is_active) === 1 ? 'Activa' : 'Inactivo'" /></td>
                  <td>
                    <div class="flex justify-end gap-1">
                      <button type="button" class="btn btn-ghost btn-sm !text-cyan-700 hover:!bg-cyan-50" @click="viewCosts(item.id)">Costos</button>
                      <button type="button" class="btn btn-ghost btn-sm" @click="editArticle(item)">Editar</button>
                      <button type="button" class="btn btn-ghost btn-sm !text-red-500 hover:!bg-red-50" @click="deleteItem(item)">Eliminar</button>
                    </div>
                  </td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>
      </section>
    </template>

    <form v-else id="article-form" class="card-padded mx-auto max-w-5xl space-y-6" @submit.prevent="handleSave">
      <section>
        <h2 class="section-title">Identificación</h2>
        <div class="mt-4 grid gap-4 md:grid-cols-3">
          <div>
            <label class="label" for="article-code">Código</label>
            <input id="article-code" v-model="form.code" type="text" class="input" required />
          </div>
          <div>
            <label class="label" for="article-name">Nombre</label>
            <input id="article-name" v-model="form.name" type="text" class="input" required />
          </div>
          <div>
            <label class="label" for="article-alias">Alias</label>
            <input id="article-alias" v-model="form.alias" type="text" class="input" placeholder="Opcional" />
          </div>
        </div>
      </section>

      <section class="border-t border-slate-200 pt-6">
        <h2 class="section-title">Nombres por documento</h2>
        <div class="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <label class="label" for="article-sales">Nombre para venta</label>
            <input id="article-sales" v-model="form.sales_name" type="text" class="input" placeholder="Aparecerá en documentos de venta" />
          </div>
          <div>
            <label class="label" for="article-purchase">Nombre para compra</label>
            <input id="article-purchase" v-model="form.purchase_name" type="text" class="input" placeholder="Aparecerá en documentos de compra" />
          </div>
        </div>
      </section>

      <section class="border-t border-slate-200 pt-6">
        <h2 class="section-title">Clasificación</h2>
        <div class="mt-4 grid gap-4 md:grid-cols-3">
          <div>
            <label class="label" for="article-lote">Lote</label>
            <input id="article-lote" v-model="form.lote" type="text" class="input" placeholder="Opcional" />
          </div>
          <div>
            <label class="label" for="article-item-type">Tipo de artículo</label>
            <select id="article-item-type" v-model="form.itemType" class="select">
              <option value="mercancia">Mercancía</option>
              <option value="materia_prima">Materia prima</option>
              <option value="producto_proceso">Producto en proceso</option>
              <option value="producto_terminado">Producto terminado</option>
            </select>
            <p class="field-hint">Determina la cuenta de inventario y su uso en producción.</p>
          </div>
          <div>
            <label class="label" for="article-business-line">Línea de negocio</label>
            <select id="article-business-line" v-model="form.lineaNegocioId" class="select">
              <option :value="null">Sin línea de negocio</option>
              <option v-for="line in businessLineOptions" :key="line.id" :value="line.id">
                {{ line.code }} - {{ line.name }}
              </option>
            </select>
            <router-link to="/configuracion/lineas-negocio" class="mt-1 inline-block text-xs font-medium text-[#00b3a0] hover:underline">
              Administrar líneas de negocio
            </router-link>
          </div>
        </div>
      </section>

      <section class="border-t border-slate-200 pt-6">
        <h2 class="section-title">Unidad, precio y estado</h2>
        <div class="mt-4 grid gap-4 md:grid-cols-3">
          <div>
            <label class="label" for="article-uom">Unidad de medida base</label>
            <select id="article-uom" v-model="form.uomBase" class="select">
              <option v-for="unit in uomOptions" :key="unit.abbr" :value="unit.abbr">{{ unit.name }} ({{ unit.abbr }})</option>
            </select>
          </div>
          <div>
            <label class="label" for="article-price">Precio de venta</label>
            <input id="article-price" v-model.number="form.salePrice" type="number" min="0" step="0.0001" class="input text-right" />
            <p class="field-hint">Sin impuesto. Se usa como base al facturar.</p>
          </div>
          <div>
            <label class="label" for="article-active">Estado</label>
            <select id="article-active" v-model="form.active" class="select">
              <option :value="true">Activo</option>
              <option :value="false">Inactivo</option>
            </select>
            <p class="field-hint">Los artículos inactivos no aparecen en la búsqueda de compras.</p>
          </div>
        </div>
      </section>

      <section class="border-t border-slate-200 pt-6">
        <h2 class="section-title">Impuesto por defecto</h2>
        <p class="mt-1 text-xs text-slate-400">Se preseleccionará al agregar el artículo en una orden de compra.</p>
        <div class="mt-4 max-w-md">
          <label class="label" for="article-tax">Impuesto</label>
          <TaxSearchInput
            id="article-tax"
            v-model="form.taxId"
            :label="form.taxName"
            placeholder="Sin impuesto o buscar impuesto…"
            @select="form.taxName = $event.name"
            @clear="form.taxName = ''"
          />
        </div>
      </section>

      <section class="border-t border-slate-200 pt-6">
        <h2 class="section-title">Conversiones disponibles</h2>
        <p class="mt-1 text-xs text-slate-400">Según la unidad base, el artículo puede comprarse en estas unidades.</p>
        <div v-if="availableConversions.length" class="mt-3 flex flex-wrap gap-2">
          <span v-for="unit in availableConversions" :key="unit.id" class="rounded-md border border-cyan-100 bg-cyan-50 px-3 py-1.5 text-sm text-cyan-800">
            1 {{ unit.abbr }} = {{ Number(unit.conversion_factor) }} {{ unit.base_abbr }}
          </span>
        </div>
        <p v-else class="mt-3 text-sm text-slate-400">No hay conversiones globales para la unidad {{ form.uomBase }}.</p>
      </section>

      <p v-if="formError" class="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{{ formError }}</p>

      <div class="flex justify-end gap-2 border-t border-slate-200 pt-5">
        <button type="button" class="btn btn-secondary" @click="backToList">Cancelar</button>
        <button type="submit" class="btn btn-primary" :disabled="saving">{{ saving ? 'Guardando…' : 'Guardar artículo' }}</button>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { api } from '../../services/api';
import { notify } from '../../composables/useToast';
import type { Article, BusinessLine, UnitOfMeasure } from '../../types';
import PageHeader from '../../components/PageHeader.vue';
import EmptyState from '../../components/EmptyState.vue';
import StatusBadge from '../../components/StatusBadge.vue';
import TaxSearchInput from '../../components/TaxSearchInput.vue';

type View = 'list' | 'create' | 'edit';

const router = useRouter();

const view = ref<View>('list');
const saving = ref(false);
const loading = ref(false);
const formError = ref('');
const search = ref('');
const availableUoms = ref<UnitOfMeasure[]>([]);
const availableBusinessLines = ref<BusinessLine[]>([]);
const items = ref<Article[]>([]);
const form = ref(emptyForm());

function emptyForm() {
  return {
    id: null as number | null,
    code: '',
    name: '',
    alias: '',
    sales_name: '',
    purchase_name: '',
    lote: '',
    itemType: 'mercancia' as Article['item_type'],
    lineaNegocioId: null as number | null,
    uomBase: 'UN',
    salePrice: 0,
    taxId: null as number | null,
    taxName: '',
    active: true
  };
}

const uomOptions = computed(() => {
  const options = [...availableUoms.value];
  if (form.value.uomBase && !options.some((unit) => unit.abbr === form.value.uomBase)) {
    options.push({ id: -1, name: form.value.uomBase, abbr: form.value.uomBase, conversion_factor: 1 });
  }
  return options;
});

const availableConversions = computed(() => availableUoms.value.filter((unit) => unit.base_abbr && unit.base_abbr === form.value.uomBase));
const businessLineOptions = computed(() => {
  const selectedId = form.value.lineaNegocioId;
  return availableBusinessLines.value.filter((line) => Number(line.is_active) === 1 || line.id === selectedId);
});
const filteredItems = computed(() => {
  const term = search.value.trim().toLowerCase();
  if (!term) return items.value;
  return items.value.filter((item) =>
    `${item.code} ${item.name} ${item.alias || ''} ${item.sales_name || ''} ${item.purchase_name || ''} ${item.lote || ''} ${item.linea_negocio_code || ''} ${item.linea_negocio_name || ''} ${item.tax_name || ''}`.toLowerCase().includes(term)
  );
});

const activeCount = computed(() => items.value.filter((item) => Number(item.is_active) === 1).length);
const unitsInUse = computed(() => new Set(items.value.map((item) => item.uom_base).filter(Boolean)).size);

onMounted(async () => {
  await Promise.all([loadUoms(), loadItems(), loadBusinessLines()]);
});

async function loadBusinessLines() {
  try {
    availableBusinessLines.value = await api.get('/business-lines?include_inactive=1') as BusinessLine[];
  } catch (error: any) {
    notify(error.message || 'No se pudieron cargar las líneas de negocio', 'error');
  }
}

async function loadUoms() {
  try {
    availableUoms.value = await api.get('/uom') as UnitOfMeasure[];
  } catch (error: any) {
    notify(error.message || 'No se pudieron cargar las unidades', 'error');
  }
}

async function loadItems() {
  loading.value = true;
  try {
    items.value = await api.get('/articles') as Article[];
  } catch (error: any) {
    notify(error.message || 'No se pudieron cargar los artículos', 'error');
  } finally {
    loading.value = false;
  }
}

function viewCosts(articleId?: number) {
  router.push(articleId ? `/inventario/costos-articulos?article_id=${articleId}` : '/inventario/costos-articulos');
}

function createNew() {
  form.value = emptyForm();
  formError.value = '';
  view.value = 'create';
}

function editArticle(article: Article) {
  form.value = {
    id: article.id,
    code: article.code,
    name: article.name,
    alias: article.alias || '',
    sales_name: article.sales_name || '',
    purchase_name: article.purchase_name || '',
    lote: article.lote || '',
    itemType: article.item_type || 'mercancia',
    lineaNegocioId: article.linea_negocio_id ?? null,
    uomBase: article.uom_base || 'UN',
    salePrice: Number(article.sale_price ?? 0),
    taxId: article.tax_id ?? null,
    taxName: article.tax_name || '',
    active: Number(article.is_active) === 1
  };
  formError.value = '';
  view.value = 'edit';
}

function backToList() {
  view.value = 'list';
  formError.value = '';
  loadItems();
}

async function handleSave() {
  if (!form.value.code.trim() || !form.value.name.trim()) {
    formError.value = 'El código y el nombre son obligatorios.';
    notify(formError.value, 'warning');
    return;
  }

  saving.value = true;
  formError.value = '';
  try {
    const payload = {
      code: form.value.code,
      name: form.value.name,
      alias: form.value.alias,
      sales_name: form.value.sales_name,
      purchase_name: form.value.purchase_name,
      lote: form.value.lote,
      item_type: form.value.itemType,
      linea_negocio_id: form.value.lineaNegocioId,
      uom: form.value.uomBase,
      sale_price: Number(form.value.salePrice) || 0,
      tax_id: form.value.taxId,
      active: form.value.active
    };

    if (form.value.id) {
      await api.put(`/articles/${form.value.id}`, payload);
      notify('Artículo actualizado correctamente.');
    } else {
      await api.post('/articles', payload);
      notify('Artículo creado correctamente.');
    }
    view.value = 'list';
    await loadItems();
  } catch (error: any) {
    formError.value = error.message || 'No se pudo guardar el artículo.';
    notify(formError.value, 'error');
  } finally {
    saving.value = false;
  }
}

async function deleteItem(item: Article) {
  if (!window.confirm(`¿Eliminar el artículo "${item.code} - ${item.name}"?`)) return;
  try {
    await api.delete(`/articles/${item.id}`);
    notify('Artículo eliminado correctamente.');
    await loadItems();
  } catch (error: any) {
    notify(error.message || 'No se pudo eliminar el artículo', 'error');
  }
}

function formatPrice(value?: number | null) {
  return Number(value || 0).toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
</script>
