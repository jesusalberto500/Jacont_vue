<template>
  <div v-if="open" class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" @click.self="$emit('cancel')">
    <div class="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
      <h3 class="text-lg font-bold text-slate-900">{{ title }}</h3>
      <p class="mt-2 text-sm text-slate-600">{{ message }}</p>
      <label class="label mt-4" for="void-reason">Motivo de la anulación</label>
      <textarea
        id="void-reason"
        v-model="reason"
        rows="3"
        class="input resize-none"
        :class="{ 'border-red-400': error }"
        placeholder="Ej. Error en el documento"
        @input="error = ''"
      />
      <p v-if="error" class="mt-1 text-xs text-red-600">{{ error }}</p>
      <div class="mt-5 flex justify-end gap-2">
        <button type="button" class="btn btn-secondary" :disabled="busy" @click="$emit('cancel')">Cancelar</button>
        <button type="button" class="btn btn-danger" :disabled="busy" @click="confirm">
          {{ busy ? 'Anulando…' : confirmLabel }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';

const props = defineProps<{
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  busy?: boolean;
}>();

const emit = defineEmits<{
  (event: 'cancel'): void;
  (event: 'confirm', reason: string): void;
}>();

const reason = ref('');
const error = ref('');

watch(() => props.open, (open) => {
  if (open) {
    reason.value = '';
    error.value = '';
  }
});

function confirm() {
  const value = reason.value.trim();
  if (value.length < 4) {
    error.value = 'Indique un motivo de al menos 4 caracteres.';
    return;
  }
  emit('confirm', value);
}
</script>
