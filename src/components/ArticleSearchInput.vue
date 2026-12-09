<template>
  <div ref="root" class="relative">
    <div class="relative">
      <svg xmlns="http://www.w3.org/2000/svg" class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
      </svg>
      <input
        ref="inputRef"
        :value="modelValue"
        type="text"
        :disabled="disabled"
        :placeholder="placeholder"
        class="input pl-9 pr-9"
        autocomplete="off"
        role="combobox"
        :aria-expanded="open"
        aria-autocomplete="list"
        @input="onInput"
        @focus="onFocus"
        @keydown.down.prevent="move(1)"
        @keydown.up.prevent="move(-1)"
        @keydown.enter.prevent="chooseActive"
        @keydown.esc="close"
        @blur="onBlur"
      />
      <span v-if="loading" class="absolute right-3 top-1/2 -translate-y-1/2">
        <svg class="h-4 w-4 animate-spin text-slate-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden="true">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>
        </svg>
      </span>
      <button
        v-else-if="modelValue && !disabled"
        type="button"
        class="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
        aria-label="Limpiar búsqueda"
        @click="clear"
      >
        ×
      </button>
    </div>

    <div
      v-if="open && (results.length || (!loading && query.length > 0))"
      class="absolute z-40 mt-1 max-h-64 w-full overflow-auto rounded-xl border border-slate-200 bg-white py-1 shadow-xl"
      role="listbox"
    >
      <button
        v-for="(article, index) in results"
        :key="article.id"
        type="button"
        role="option"
        :aria-selected="index === activeIndex"
        class="flex w-full items-start justify-between gap-3 px-3 py-2.5 text-left transition-colors"
        :class="index === activeIndex ? 'bg-[#00e0c7]/10' : 'hover:bg-slate-50'"
        @mousedown.prevent="select(article)"
      >
        <span class="min-w-0">
          <span class="block text-sm font-semibold text-[#273e50]">{{ article.code }}</span>
          <span class="block truncate text-sm text-slate-600">{{ article.purchase_name || article.name }}</span>
          <span v-if="classificationLabel(article)" class="block truncate text-xs text-slate-400">{{ classificationLabel(article) }}</span>
        </span>
        <span class="flex shrink-0 flex-col items-end gap-1">
          <span class="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-500">{{ article.uom_base || 'UN' }}</span>
          <span v-if="article.stock !== undefined && article.stock !== null" class="rounded-md px-2 py-0.5 text-[11px] font-semibold" :class="Number(article.stock) > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-600'">
            Quedan {{ formatQty(article.stock) }}
          </span>
        </span>
      </button>
      <p v-if="!results.length && !loading" class="px-3 py-4 text-center text-sm text-slate-400">
        No se encontraron artículos para “{{ query }}”.
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { api } from '../services/api';
import type { Article } from '../types';

const props = withDefaults(defineProps<{
  modelValue?: string;
  placeholder?: string;
  disabled?: boolean;
}>(), {
  modelValue: '',
  placeholder: 'Buscar por código, nombre, lote o línea de negocio…',
  disabled: false
});

const emit = defineEmits<{
  (event: 'update:modelValue', value: string): void;
  (event: 'select', article: Article): void;
  (event: 'clear'): void;
  (event: 'search', value: string): void;
}>();

const root = ref<HTMLElement | null>(null);
const inputRef = ref<HTMLInputElement | null>(null);
const results = ref<Article[]>([]);
const loading = ref(false);
const open = ref(false);
const activeIndex = ref(0);
const query = ref(props.modelValue || '');
let timer: ReturnType<typeof setTimeout> | null = null;
let requestToken = 0;

const hasValue = computed(() => Boolean(props.modelValue));

function classificationLabel(article: Article) {
  return [
    article.lote ? `Lote: ${article.lote}` : '',
    article.linea_negocio_name ? `Línea: ${article.linea_negocio_code ? `${article.linea_negocio_code} - ` : ''}${article.linea_negocio_name}` : ''
  ].filter(Boolean).join(' · ');
}

function onInput(event: Event) {
  const value = (event.target as HTMLInputElement).value;
  query.value = value;
  emit('update:modelValue', value);
  activeIndex.value = 0;
  if (timer) clearTimeout(timer);
  if (!value.trim()) {
    results.value = [];
    open.value = false;
    emit('clear');
    return;
  }
  emit('search', value);
  timer = setTimeout(() => search(value), 220);
}

function onFocus() {
  if (query.value.trim() && results.value.length) open.value = true;
}

function close() {
  open.value = false;
}

function onBlur() {
  setTimeout(() => {
    open.value = false;
  }, 140);
}

async function search(term: string) {
  const token = ++requestToken;
  loading.value = true;
  try {
    const rows = await api.get(`/articles/search?q=${encodeURIComponent(term.trim())}`) as Article[];
    if (token !== requestToken) return;
    const seen = new Set<number>();
    results.value = rows.filter((article) => {
      if (seen.has(article.id)) return false;
      seen.add(article.id);
      return true;
    });
    open.value = true;
    activeIndex.value = 0;
  } catch {
    if (token !== requestToken) return;
    results.value = [];
    open.value = true;
  } finally {
    if (token === requestToken) loading.value = false;
  }
}

function move(direction: number) {
  if (!results.value.length) return;
  open.value = true;
  activeIndex.value = (activeIndex.value + direction + results.value.length) % results.value.length;
}

async function searchByCode(term: string) {
  const token = ++requestToken;
  loading.value = true;
  try {
    const article = await api.get(`/articles/code/${encodeURIComponent(term)}`) as Article;
    if (token !== requestToken) return;
    select(article);
  } catch {
    if (token !== requestToken) return;
    await search(term);
  } finally {
    if (token === requestToken) loading.value = false;
  }
}

function chooseActive() {
  if (open.value && results.value[activeIndex.value]) {
    select(results.value[activeIndex.value]);
    return;
  }
  const term = query.value.trim();
  if (term) void searchByCode(term);
}

watch(results, (rows) => {
  const exact = rows.find((article) => article.code.toLowerCase() === query.value.trim().toLowerCase());
  if (exact) select(exact);
});

function select(article: Article) {
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
  requestToken += 1;
  loading.value = false;
  const label = `${article.code} - ${article.purchase_name || article.name}`;
  query.value = label;
  emit('update:modelValue', label);
  emit('select', article);
  results.value = [];
  open.value = false;
  inputRef.value?.blur();
}

function clear() {
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
  requestToken += 1;
  loading.value = false;
  query.value = '';
  results.value = [];
  open.value = false;
  emit('update:modelValue', '');
  emit('clear');
  inputRef.value?.focus();
}

function formatQty(value: any) {
  return Number(value || 0).toLocaleString('es-DO', { maximumFractionDigits: 4 });
}

function onDocumentClick(event: MouseEvent) {
  if (root.value && !root.value.contains(event.target as Node)) open.value = false;
}

onMounted(() => document.addEventListener('mousedown', onDocumentClick));
onBeforeUnmount(() => {
  document.removeEventListener('mousedown', onDocumentClick);
  if (timer) clearTimeout(timer);
});

defineExpose({ focus: () => inputRef.value?.focus(), hasValue });
</script>
