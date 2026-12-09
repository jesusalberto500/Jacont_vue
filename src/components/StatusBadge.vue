<template>
  <span class="badge" :class="classes">
    <span class="h-1.5 w-1.5 rounded-full" :class="dotClass" aria-hidden="true"></span>
    {{ status || 'Sin estado' }}
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{ status?: string | null }>();

const normalized = computed(() => (props.status || '').toLowerCase());

const classes = computed(() => {
  if (['borrador', 'draft', 'sobrepagada'].includes(normalized.value)) return 'bg-amber-50 text-amber-700';
  if (['abierta', 'pendiente', 'por recibir', 'emitida'].includes(normalized.value)) return 'bg-blue-50 text-blue-700';
  if (['aprobada', 'en proceso', 'convertida', 'parcial', 'confirmada'].includes(normalized.value)) return 'bg-cyan-50 text-cyan-700';
  if (['recibida', 'pagada', 'activa', 'activo', 'abierto', 'contabilizado', 'terminada', 'finalizada', 'completada'].includes(normalized.value)) return 'bg-emerald-50 text-emerald-700';
  if (['anulada', 'anulado', 'cancelada', 'vencida', 'inactivo', 'cerrado'].includes(normalized.value)) return 'bg-red-50 text-red-700';
  return 'bg-slate-100 text-slate-600';
});

const dotClass = computed(() => {
  if (['borrador', 'draft', 'sobrepagada'].includes(normalized.value)) return 'bg-amber-500';
  if (['abierta', 'pendiente', 'por recibir', 'emitida'].includes(normalized.value)) return 'bg-blue-500';
  if (['aprobada', 'en proceso', 'convertida', 'parcial', 'confirmada'].includes(normalized.value)) return 'bg-cyan-500';
  if (['recibida', 'pagada', 'activa', 'activo', 'abierto', 'contabilizado', 'terminada', 'finalizada', 'completada'].includes(normalized.value)) return 'bg-emerald-500';
  if (['anulada', 'anulado', 'cancelada', 'vencida', 'inactivo', 'cerrado'].includes(normalized.value)) return 'bg-red-500';
  return 'bg-slate-400';
});
</script>
