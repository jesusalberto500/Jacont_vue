<template>
  <header class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
    <div>
      <div v-if="eyebrow" class="mb-1 text-[11px] font-bold uppercase tracking-[0.18em] text-[#00b3a0]">{{ eyebrow }}</div>
      <h1 class="text-2xl font-bold tracking-tight text-[#273e50]">{{ title }}</h1>
      <p v-if="subtitle" class="mt-1 text-sm text-slate-500">{{ subtitle }}</p>
    </div>
    <div class="flex flex-wrap items-center gap-2">
      <slot name="actions"></slot>
    </div>
  </header>
</template>

<script setup lang="ts">
defineProps<{
  title: string;
  subtitle?: string;
  eyebrow?: string;
}>();
</script>
