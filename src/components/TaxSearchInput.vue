<template>
  <div ref="root" class="relative">
    <div class="relative">
      <input
        ref="inputRef"
        :value="query"
        type="text"
        :disabled="disabled"
        :placeholder="placeholder"
        class="input pr-8"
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
      <span v-if="loading" class="absolute right-2.5 top-1/2 -translate-y-1/2">
        <svg class="h-4 w-4 animate-spin text-slate-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden="true">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>
        </svg>
      </span>
      <button
        v-else-if="modelValue && !disabled"
        type="button"
        class="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
        aria-label="Quitar impuesto"
        @click="clear"
      >
        ×
      </button>
    </div>

    <div
      v-if="open && (results.length || (!loading && query.length > 0))"
      class="absolute z-40 mt-1 max-h-60 w-full overflow-auto rounded-xl border border-slate-200 bg-white py-1 shadow-xl"
      role="listbox"
    >
      <button
        v-for="(tax, index) in results"
        :key="tax.id"
        type="button"
        role="option"
        :aria-selected="index === activeIndex"
        class="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left transition-colors"
        :class="index === activeIndex ? 'bg-[#00e0c7]/10' : 'hover:bg-slate-50'"
        @mousedown.prevent="select(tax)"
      >
        <span class="min-w-0">
          <span class="block text-sm font-semibold text-[#273e50]">{{ tax.name }}</span>
          <span class="block text-xs text-slate-400">{{ tax.code }}</span>
        </span>
        <span class="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">{{ formatRate(tax.rate) }}</span>
      </button>
      <p v-if="!results.length && !loading" class="px-3 py-4 text-center text-sm text-slate-400">
        No se encontraron impuestos para “{{ query }}”.
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { api } from '../services/api';
import type { Tax } from '../types';

const props = withDefaults(defineProps<{
  modelValue?: number | null;
  label?: string;
  placeholder?: string;
  disabled?: boolean;
}>(), {
  modelValue: null,
  label: '',
  placeholder: 'Buscar impuesto…',
  disabled: false
});

const emit = defineEmits<{
  (event: 'update:modelValue', value: number | null): void;
  (event: 'select', tax: Tax): void;
  (event: 'clear'): void;
}>();

const root = ref<HTMLElement | null>(null);
const inputRef = ref<HTMLInputElement | null>(null);
const results = ref<Tax[]>([]);
const loading = ref(false);
const open = ref(false);
const activeIndex = ref(0);
const query = ref(props.label || '');
let timer: ReturnType<typeof setTimeout> | null = null;

watch(() => props.label, (label) => {
  if (!open.value) query.value = label || '';
});

function onInput(event: Event) {
  const value = (event.target as HTMLInputElement).value;
  query.value = value;
  activeIndex.value = 0;
  emit('update:modelValue', null);
  emit('clear');
  if (timer) clearTimeout(timer);
  if (!value.trim()) {
    results.value = [];
    open.value = false;
    return;
  }
  timer = setTimeout(() => search(value), 200);
}

function onFocus() {
  loadAll();
}

function close() {
  open.value = false;
  query.value = props.label || '';
}

function onBlur() {
  setTimeout(() => {
    open.value = false;
    query.value = props.label || '';
  }, 140);
}

async function loadAll() {
  loading.value = true;
  try {
    const rows = await api.get('/taxes') as Tax[];
    results.value = rows.filter((tax) => Number(tax.is_active) === 1);
    open.value = true;
    activeIndex.value = 0;
  } catch {
    results.value = [];
  } finally {
    loading.value = false;
  }
}

async function search(term: string) {
  loading.value = true;
  try {
    const rows = await api.get(`/taxes/search?q=${encodeURIComponent(term.trim())}`) as Tax[];
    results.value = rows;
    open.value = true;
    activeIndex.value = 0;
  } catch {
    results.value = [];
    open.value = true;
  } finally {
    loading.value = false;
  }
}

function move(direction: number) {
  if (!results.value.length) return;
  open.value = true;
  activeIndex.value = (activeIndex.value + direction + results.value.length) % results.value.length;
}

function chooseActive() {
  if (open.value && results.value[activeIndex.value]) select(results.value[activeIndex.value]);
}

function select(tax: Tax) {
  query.value = tax.name;
  emit('update:modelValue', tax.id);
  emit('select', tax);
  results.value = [];
  open.value = false;
  inputRef.value?.blur();
}

function clear() {
  query.value = '';
  results.value = [];
  open.value = false;
  emit('update:modelValue', null);
  emit('clear');
  inputRef.value?.focus();
}

function formatRate(value: number) {
  return `${Number(value || 0).toLocaleString('es-DO', { maximumFractionDigits: 2 })}%`;
}

function onDocumentClick(event: MouseEvent) {
  if (root.value && !root.value.contains(event.target as Node)) {
    open.value = false;
    query.value = props.label || '';
  }
}

onMounted(() => document.addEventListener('mousedown', onDocumentClick));
onBeforeUnmount(() => {
  document.removeEventListener('mousedown', onDocumentClick);
  if (timer) clearTimeout(timer);
});
</script>
