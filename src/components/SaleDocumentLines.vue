<template>
  <div>
    <div class="mb-3 flex items-center justify-end">
      <button type="button" class="btn btn-secondary btn-sm" @click="addLine">+ Agregar línea</button>
    </div>
    <div class="overflow-visible">
      <table class="table-base w-full min-w-[1050px] text-left">
        <thead class="bg-slate-50">
          <tr class="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <th class="w-28 px-3 py-3">Código</th>
            <th class="px-3 py-3">Producto</th>
            <th class="w-20 px-3 py-3 text-center">U/M</th>
            <th class="w-24 px-3 py-3 text-center">Cantidad</th>
            <th v-if="commercial" class="w-28 px-3 py-3 text-right">Precio</th>
            <th v-if="commercial" class="w-24 px-3 py-3 text-right">Descuento</th>
            <th v-if="commercial" class="w-40 px-3 py-3">Impuesto</th>
            <th v-if="commercial" class="w-28 px-3 py-3 text-right">Total</th>
            <th class="w-10 px-3 py-3"></th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          <tr v-if="!modelValue.length">
            <td :colspan="columnCount" class="empty-row">Agrega al menos un artículo.</td>
          </tr>
          <tr v-for="(line, index) in modelValue" :key="line.key">
            <td class="px-3 py-2">
              <input :value="line.code" type="text" class="input bg-slate-50 text-xs font-semibold" readonly placeholder="—" tabindex="-1" />
            </td>
            <td class="px-3 py-2">
              <ArticleSearchInput
                :model-value="line.search"
                placeholder="Buscar por código o nombre…"
                @update:model-value="(value: string) => setSearchText(index, value)"
                @search="clearArticleSelection(index)"
                @select="(article: Article) => selectArticle(index, article)"
                @clear="clearLine(index)"
              />
              <p v-if="line.name" class="mt-1 truncate text-xs text-slate-500">{{ line.name }}</p>
              <p v-if="line.article_id" class="mt-1 text-[11px] font-semibold" :class="line.error ? 'text-rose-600' : 'text-emerald-700'">
                {{ line.error || `Quedan ${formatQty(availableInUom(line))} ${line.uom || line.base_uom}` }}
              </p>
            </td>
            <td class="px-3 py-2 text-center">
              <select
                v-if="line.article_id"
                :value="line.uom"
                class="select w-28 !px-2 text-xs"
                @change="setUom(index, ($event.target as HTMLSelectElement).value)"
              >
                <option :value="line.base_uom || line.uom">{{ line.base_uom || line.uom }}</option>
                <option v-for="unit in conversionsFor(line)" :key="unit.id" :value="unit.abbr">
                  {{ unit.abbr }} · {{ formatQty(unit.conversion_factor) }} {{ line.base_uom }}
                </option>
              </select>
              <span v-else class="text-slate-400">—</span>
              <p v-if="line.article_id && Number(line.conversion_factor) !== 1" class="mt-1 text-[10px] text-slate-400">
                1 {{ line.uom }} = {{ formatQty(line.conversion_factor) }} {{ line.base_uom }}
              </p>
            </td>
            <td class="px-3 py-2 text-center">
              <input
                :value="line.qty"
                type="number"
                min="0.0001"
                step="any"
                class="input w-24 text-center"
                :class="exceedsAvailable(line) ? '!border-rose-300 !bg-rose-50' : ''"
                :disabled="!line.article_id"
                @input="setNumber(index, 'qty', $event)"
              />
              <span v-if="exceedsAvailable(line)" class="mt-1 block text-[10px] font-semibold text-rose-600">Excede el stock</span>
            </td>
            <td v-if="commercial" class="px-3 py-2 text-right">
              <input
                :value="line.unit_price"
                type="number"
                min="0"
                step="0.01"
                class="input w-24 text-right"
                :disabled="!line.article_id"
                @input="setNumber(index, 'unit_price', $event)"
              />
            </td>
            <td v-if="commercial" class="px-3 py-2 text-right">
              <input
                :value="line.discount_amount"
                type="number"
                min="0"
                step="0.01"
                class="input w-20 text-right"
                :disabled="!line.article_id"
                @input="setNumber(index, 'discount_amount', $event)"
              />
            </td>
            <td v-if="commercial" class="px-3 py-2">
              <TaxSearchInput
                :model-value="line.tax_id ?? null"
                :label="line.tax_name || ''"
                :disabled="!line.article_id"
                @select="(tax: Tax) => selectTax(index, tax)"
                @clear="clearTax(index)"
              />
              <span v-if="Number(line.tax_rate) > 0" class="mt-1 block text-[10px] text-slate-400">{{ money(lineTax(line)) }}</span>
            </td>
            <td v-if="commercial" class="px-3 py-2 text-right font-semibold text-slate-800">{{ money(lineTotal(line)) }}</td>
            <td class="px-3 py-2 text-center">
              <button type="button" class="icon-btn !h-8 !w-8 !text-red-400 hover:!bg-red-50 hover:!text-red-600" title="Quitar línea" @click="removeLine(index)">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { api } from '../services/api';
import ArticleSearchInput from './ArticleSearchInput.vue';
import TaxSearchInput from './TaxSearchInput.vue';
import type { Article, InventoryRow, SaleDocumentLineForm, Tax, UnitOfMeasure } from '../types';

const props = defineProps<{
  modelValue: SaleDocumentLineForm[];
  mode?: 'comercial' | 'despacho';
  warehouseId?: number | string | null;
}>();

const emit = defineEmits<{
  (event: 'update:modelValue', value: SaleDocumentLineForm[]): void;
  (event: 'change'): void;
}>();

let lineKey = 1;
const uomList = ref<UnitOfMeasure[]>([]);
const commercial = computed(() => props.mode !== 'despacho');
const columnCount = computed(() => (commercial.value ? 9 : 5));

function emptyLine(): SaleDocumentLineForm {
  return {
    key: lineKey++,
    search: '',
    available: undefined,
    error: '',
    article_id: null,
    code: '',
    name: '',
    uom: '',
    base_uom: '',
    conversion_factor: 1,
    base_unit_price: 0,
    qty: 1,
    unit_price: 0,
    discount_amount: 0,
    tax_id: null,
    tax_name: '',
    tax_rate: 0
  };
}

function emitRows(rows: SaleDocumentLineForm[]) {
  emit('update:modelValue', rows);
  emit('change');
}

function patchLine(index: number, patch: Partial<SaleDocumentLineForm>) {
  emitRows(props.modelValue.map((line, current) => (current === index ? { ...line, ...patch } : line)));
}

function addLine() {
  emitRows([...props.modelValue, emptyLine()]);
}

function removeLine(index: number) {
  emitRows(props.modelValue.filter((_, current) => current !== index));
}

function clearLine(index: number) {
  patchLine(index, emptyLine());
}

function setSearchText(index: number, value: string) {
  const current = props.modelValue[index];
  if (!current || value === current.search) return;
  patchLine(index, { search: value });
}

function clearArticleSelection(index: number) {
  const current = props.modelValue[index];
  if (!current) return;
  patchLine(index, {
    article_id: null,
    code: '',
    name: '',
    available: undefined,
    error: '',
    uom: '',
    base_uom: '',
    conversion_factor: 1,
    base_unit_price: 0,
    unit_price: 0,
    discount_amount: 0,
    tax_id: null,
    tax_name: '',
    tax_rate: 0
  });
}

function selectArticle(index: number, article: Article) {
  const baseUom = String(article.uom_base || 'UN').toUpperCase();
  const basePrice = Number(article.sale_price || 0);
  patchLine(index, {
    search: `${article.code} - ${article.purchase_name || article.name}`,
    article_id: article.id,
    code: article.code,
    name: article.sales_name || article.name,
    uom: baseUom,
    base_uom: baseUom,
    conversion_factor: 1,
    base_unit_price: basePrice,
    qty: Number(props.modelValue[index]?.qty || 1),
    unit_price: basePrice,
    discount_amount: 0,
    tax_id: article.tax_id ?? null,
    tax_name: article.tax_name || '',
    tax_rate: Number(article.tax_rate || 0),
    error: ''
  });
  void loadAvailable(index, article);
}

async function loadAvailable(index: number, article: Article) {
  const warehouseId = props.warehouseId;
  if (!warehouseId) {
    patchLine(index, { available: 0, error: 'Seleccione un almacén' });
    return;
  }
  try {
    const params = new URLSearchParams({ warehouse_id: String(warehouseId), q: article.code });
    const rows = await api.get(`/inventory?${params.toString()}`) as InventoryRow[];
    if (String(props.warehouseId) !== String(warehouseId)) return;
    const row = rows.find((item) => Number(item.article_id) === Number(article.id));
    if (!row) {
      patchLine(index, { available: 0, error: 'Sin stock en este almacén' });
      return;
    }
    patchLine(index, { available: Number(row.stock || 0), error: '' });
  } catch {
    patchLine(index, { available: 0, error: 'No se pudo consultar el stock' });
  }
}

function selectTax(index: number, tax: Tax) {
  patchLine(index, { tax_id: tax.id, tax_name: tax.name, tax_rate: Number(tax.rate || 0) });
}

function clearTax(index: number) {
  patchLine(index, { tax_id: null, tax_name: '', tax_rate: 0 });
}

function setNumber(index: number, field: 'qty' | 'unit_price' | 'discount_amount', event: Event) {
  const parsed = Number((event.target as HTMLInputElement).value);
  const value = Number.isFinite(parsed) ? parsed : 0;
  if (field === 'unit_price') {
    const factor = Number(props.modelValue[index]?.conversion_factor || 1) || 1;
    patchLine(index, { unit_price: value, base_unit_price: value / factor });
    return;
  }
  patchLine(index, { [field]: value });
}

function setUom(index: number, uom: string) {
  const line = props.modelValue[index];
  if (!line) return;
  const factor = uomFactor(line.base_uom || '', uom);
  patchLine(index, {
    uom,
    conversion_factor: factor,
    unit_price: round2(Number(line.base_unit_price || 0) * factor)
  });
}

function conversionsFor(line: SaleDocumentLineForm) {
  return uomList.value.filter((unit) => unit.base_abbr === line.base_uom);
}

function uomFactor(baseUom: string, uom: string) {
  if (!uom || uom === baseUom) return 1;
  const unit = uomList.value.find((candidate) => candidate.abbr === uom && candidate.base_abbr === baseUom);
  const factor = Number(unit?.conversion_factor || 1);
  return Number.isFinite(factor) && factor > 0 ? factor : 1;
}

function availableInUom(line: SaleDocumentLineForm) {
  const factor = Number(line.conversion_factor || 1) || 1;
  return Math.max(0, Number(line.available || 0) / factor);
}

function exceedsAvailable(line: SaleDocumentLineForm) {
  if (!line.article_id || line.available === undefined || Boolean(line.error)) return false;
  return Number(line.qty || 0) > availableInUom(line);
}

function formatQty(value: any) {
  return Number(value || 0).toLocaleString('es-DO', { maximumFractionDigits: 4 });
}

watch(() => props.warehouseId, () => {
  props.modelValue.forEach((line, index) => {
    if (!line.article_id || !line.code) return;
    void loadAvailable(index, { id: line.article_id, code: line.code, uom_base: line.base_uom } as Article);
  });
});

onMounted(async () => {
  try {
    uomList.value = await api.get('/uom') as UnitOfMeasure[];
  } catch {
    uomList.value = [];
  }
});

function lineSubtotal(line: SaleDocumentLineForm) {
  return Math.max(0, round2(Number(line.qty || 0) * Number(line.unit_price || 0) - Number(line.discount_amount || 0)));
}

function lineTax(line: SaleDocumentLineForm) {
  return round2(lineSubtotal(line) * Number(line.tax_rate || 0) / 100);
}

function lineTotal(line: SaleDocumentLineForm) {
  return round2(lineSubtotal(line) + lineTax(line));
}

function round2(value: number) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function money(value: any) {
  return `$${Number(value || 0).toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
</script>
