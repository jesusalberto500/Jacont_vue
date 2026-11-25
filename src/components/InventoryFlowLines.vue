<template>
  <div>
    <div class="overflow-x-auto rounded-xl border border-slate-100">
      <table class="table-base min-w-[1020px]">
        <thead>
          <tr>
            <th class="min-w-[280px]">Artículo</th>
            <th class="min-w-[140px]">UM</th>
            <th class="text-right">Disponible</th>
            <th class="text-right">Cantidad</th>
            <th class="text-right">Costo unitario</th>
            <th class="text-right">Costo total</th>
            <th class="text-right">Acción</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="!modelValue.length">
            <td colspan="7" class="empty-row">Agrega al menos un artículo para continuar.</td>
          </tr>
          <tr v-for="(line, index) in modelValue" :key="index">
            <td>
              <ArticleSearchInput
                :model-value="line.search"
                :disabled="!warehouseId"
                placeholder="Código o nombre del artículo"
                @update:model-value="(value: string) => setSearch(index, value)"
                @select="(article: Article) => resolveArticle(index, article)"
                @clear="clearLine(index)"
              />
              <p v-if="line.name" class="mt-1 truncate text-xs text-slate-500">{{ line.name }}</p>
              <p v-if="line.error" class="mt-1 text-xs font-medium text-rose-600">{{ line.error }}</p>
            </td>
            <td>
              <select
                v-if="line.article_id"
                :value="line.uom"
                class="select"
                @change="setUom(index, ($event.target as HTMLSelectElement).value)"
              >
                <option :value="line.base_uom">{{ line.base_uom }}</option>
                <option v-for="unit in conversionsFor(line)" :key="unit.id" :value="unit.abbr">
                  {{ unit.abbr }} · {{ formatQty(unit.conversion_factor) }} {{ line.base_uom }}
                </option>
              </select>
              <span v-else class="text-slate-400">—</span>
              <p v-if="line.article_id && Number(line.conversion_factor) !== 1" class="mt-1 text-[11px] text-slate-500">
                1 {{ line.uom }} = {{ formatQty(line.conversion_factor) }} {{ line.base_uom }}
              </p>
            </td>
            <td class="text-right">
              <template v-if="line.article_id">
                <span>{{ formatQty(line.available) }} {{ line.base_uom }}</span>
                <p v-if="Number(line.conversion_factor) !== 1" class="mt-1 text-[11px] text-slate-400">
                  ≈ {{ formatQty(availableInUom(line)) }} {{ line.uom }}
                </p>
              </template>
              <span v-else>—</span>
            </td>
            <td class="text-right">
              <input
                :value="line.qty"
                type="number"
                min="0"
                step="any"
                class="input w-28 text-right"
                :class="exceedsAvailable(line) ? '!border-rose-300 !bg-rose-50' : ''"
                @input="setQty(index, ($event.target as HTMLInputElement).value)"
              />
              <p v-if="exceedsAvailable(line)" class="mt-1 text-[11px] font-medium text-rose-600">Excede el stock</p>
            </td>
            <td class="text-right">
              <span v-if="line.loading" class="text-xs text-slate-400">Cargando…</span>
              <span v-else>{{ line.article_id ? money4(line.unit_cost) : '—' }}</span>
            </td>
            <td class="text-right font-semibold text-slate-800">
              {{ line.article_id ? money(lineTotal(line)) : '—' }}
            </td>
            <td class="text-right">
              <button type="button" class="btn btn-ghost btn-sm !text-red-600" @click="removeLine(index)">
                Quitar
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <div class="mt-3 flex items-center justify-between gap-3">
      <p class="text-xs text-slate-400">
        El costo se toma del CPP actual por unidad base y se convierte a la UM seleccionada.
      </p>
      <button type="button" class="btn btn-secondary btn-sm" :disabled="!warehouseId" @click="addLine">
        Agregar artículo
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { api } from '../services/api';
import ArticleSearchInput from './ArticleSearchInput.vue';
import type { Article, InventoryFlowLine, InventoryRow, UnitOfMeasure } from '../types';

const props = defineProps<{
  modelValue: InventoryFlowLine[];
  warehouseId: number | string;
}>();

const emit = defineEmits<{
  (event: 'update:modelValue', value: InventoryFlowLine[]): void;
  (event: 'change'): void;
}>();

const rows = computed(() => props.modelValue);
const uomList = ref<UnitOfMeasure[]>([]);
let refreshToken = 0;

function emptyLine(): InventoryFlowLine {
  return {
    article_id: null,
    search: '',
    code: '',
    name: '',
    base_uom: '',
    uom: '',
    conversion_factor: 1,
    available: 0,
    base_unit_cost: 0,
    unit_cost: 0,
    qty: 1
  };
}

function emitRows(next: InventoryFlowLine[]) {
  emit('update:modelValue', next);
  emit('change');
}

function patchLine(index: number, patch: Partial<InventoryFlowLine>) {
  emitRows(rows.value.map((line, current) => current === index ? { ...line, ...patch } : line));
}

function addLine() {
  if (!props.warehouseId) return;
  emitRows([...rows.value, emptyLine()]);
}

function removeLine(index: number) {
  emitRows(rows.value.filter((_, current) => current !== index));
}

function setSearch(index: number, value: string) {
  const line = rows.value[index];
  if (!line) return;
  if (value !== line.search) {
    patchLine(index, {
      search: value,
      article_id: null,
      code: '',
      name: '',
      base_uom: '',
      uom: '',
      conversion_factor: 1,
      available: 0,
      base_unit_cost: 0,
      unit_cost: 0,
      loading: false,
      error: ''
    });
    return;
  }
  patchLine(index, { search: value });
}

function setQty(index: number, value: string) {
  patchLine(index, { qty: value, error: '' });
}

function setUom(index: number, value: string) {
  const line = rows.value[index];
  if (!line) return;
  const factor = uomFactor(line.base_uom, value);
  patchLine(index, {
    uom: value,
    conversion_factor: factor,
    unit_cost: Number(line.base_unit_cost || 0) * factor,
    error: ''
  });
}

function clearLine(index: number) {
  patchLine(index, emptyLine());
}

function lineTotal(line: InventoryFlowLine) {
  return Number(line.qty || 0) * Number(line.unit_cost || 0);
}

function baseQty(line: InventoryFlowLine) {
  return Number(line.qty || 0) * Number(line.conversion_factor || 1);
}

function availableInUom(line: InventoryFlowLine) {
  return Number(line.available || 0) / Number(line.conversion_factor || 1);
}

function exceedsAvailable(line: InventoryFlowLine) {
  return Boolean(line.article_id) && baseQty(line) > Number(line.available || 0) + 0.00005;
}

function conversionsFor(line: InventoryFlowLine) {
  return uomList.value.filter((unit) => unit.base_abbr === line.base_uom);
}

function uomFactor(baseUom: string, uom: string) {
  if (!uom || uom === baseUom) return 1;
  const unit = uomList.value.find((candidate) => candidate.abbr === uom && candidate.base_abbr === baseUom);
  const factor = Number(unit?.conversion_factor || 1);
  return Number.isFinite(factor) && factor > 0 ? factor : 1;
}

async function loadArticleStock(index: number, article: Article) {
  const warehouseId = props.warehouseId;
  const current = rows.value[index];
  const sameArticle = Boolean(current)
    && Number(current.article_id) === Number(article.id)
    && Boolean(current.base_uom)
    && Boolean(current.uom);
  const baseUom = (sameArticle && current ? current.base_uom : article.uom_base || 'UN').toUpperCase();
  const uom = sameArticle && current ? current.uom : baseUom;
  const factor = uomFactor(baseUom, uom);
  const base = {
    article_id: article.id,
    search: article.code,
    code: article.code,
    name: article.purchase_name || article.name,
    base_uom: baseUom,
    uom,
    conversion_factor: factor
  };

  if (!warehouseId) {
    patchLine(index, {
      ...base,
      available: 0,
      base_unit_cost: 0,
      unit_cost: 0,
      error: 'Seleccione un almacén'
    });
    return;
  }

  patchLine(index, {
    ...base,
    loading: true,
    error: ''
  });

  try {
    const params = new URLSearchParams({ warehouse_id: String(warehouseId), q: article.code });
    const inventory = await api.get(`/inventory?${params.toString()}`) as InventoryRow[];
    if (String(props.warehouseId) !== String(warehouseId)) return;
    const row = inventory.find((item) => Number(item.article_id) === Number(article.id));
    if (!row) {
      patchLine(index, {
        available: 0,
        base_unit_cost: 0,
        unit_cost: 0,
        loading: false,
        error: 'El artículo no tiene stock en este almacén'
      });
      return;
    }
    const baseUnitCost = Number(row.cpp || 0);
    patchLine(index, {
      available: Number(row.stock || 0),
      base_unit_cost: baseUnitCost,
      unit_cost: baseUnitCost * factor,
      loading: false,
      error: ''
    });
  } catch (error: any) {
    if (String(props.warehouseId) !== String(warehouseId)) return;
    patchLine(index, {
      available: 0,
      base_unit_cost: 0,
      unit_cost: 0,
      loading: false,
      error: error.message || 'No se pudo consultar el stock'
    });
  }
}

function resolveArticle(index: number, article: Article) {
  void loadArticleStock(index, article);
}

watch(() => props.warehouseId, async (warehouseId) => {
  const token = ++refreshToken;
  const snapshot = rows.value.map((line) => ({ ...line }));
  for (let index = 0; index < snapshot.length; index += 1) {
    const line = snapshot[index];
    if (!line.article_id || !line.code) {
      patchLine(index, { available: 0, unit_cost: 0 });
      continue;
    }
    if (!warehouseId) {
      patchLine(index, { available: 0, unit_cost: 0, error: 'Seleccione un almacén' });
      continue;
    }
    const article = {
      id: line.article_id,
      code: line.code,
      name: line.name,
      uom_base: line.base_uom || line.uom
    } as Article;
    await loadArticleStock(index, article);
    if (token !== refreshToken) return;
  }
});

onMounted(async () => {
  try {
    uomList.value = await api.get('/uom') as UnitOfMeasure[];
  } catch {
    uomList.value = [];
  }
});

function money(value: any) {
  return `$${Number(value || 0).toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function money4(value: any) {
  return `$${Number(value || 0).toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`;
}

function formatQty(value: any) {
  return Number(value || 0).toLocaleString('es-DO', { maximumFractionDigits: 4 });
}
</script>
