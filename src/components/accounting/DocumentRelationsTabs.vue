<template>
  <section class="card-padded" :class="sectionClass">
    <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200">
      <div class="flex flex-wrap gap-1">
        <button
          type="button"
          class="border-b-2 px-3 py-2 text-sm font-semibold transition-colors"
          :class="active === 'related' ? 'border-[#00b3a0] text-[#273e50]' : 'border-transparent text-slate-500 hover:text-slate-700'"
          @click="active = 'related'"
        >
          Documentos relacionados
        </button>
        <button
          type="button"
          class="border-b-2 px-3 py-2 text-sm font-semibold transition-colors"
          :class="active === 'accounting' ? 'border-[#00b3a0] text-[#273e50]' : 'border-transparent text-slate-500 hover:text-slate-700'"
          @click="active = 'accounting'"
        >
          Asiento contable
        </button>
      </div>
      <span v-if="sourceNumber" class="text-xs text-slate-400">Vinculados a {{ sourceNumber }}</span>
    </div>

    <div v-show="active === 'related'">
      <p v-if="subtitle" class="mt-4 text-xs text-slate-400">{{ subtitle }}</p>
      <slot />
    </div>

    <DocumentAccountingTab
      v-show="active === 'accounting'"
      :source-type="sourceType"
      :source-id="sourceId"
      :source-number="sourceNumber"
    />
  </section>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import DocumentAccountingTab from './DocumentAccountingTab.vue';

const props = withDefaults(defineProps<{
  sourceType?: string | null;
  sourceId?: number | string | null;
  sourceNumber?: string | null;
  subtitle?: string;
  sectionClass?: string;
}>(), {
  sourceType: '',
  sourceId: null,
  sourceNumber: '',
  subtitle: '',
  sectionClass: ''
});

const active = ref<'related' | 'accounting'>('related');

watch(() => [props.sourceType, props.sourceId, props.sourceNumber], () => {
  active.value = 'related';
});
</script>
