<script setup lang="ts">
const props = defineProps<{
  preview: any;
  error: string;
  loading: boolean;
  ready: boolean;
}>();

const emit = defineEmits<{ validate: [] }>();

function money(value: number | string | null | undefined) {
  return new Intl.NumberFormat('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(value || 0));
}
</script>

<template>
  <section class="card-padded">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 class="section-title">Validación del asiento</h2>
        <p class="mt-1 text-xs text-slate-500">Previsualiza el asiento antes de guardar y exige que el debe iguale al haber.</p>
      </div>
      <button type="button" class="btn btn-secondary btn-sm" :disabled="props.loading" @click="emit('validate')">
        {{ props.loading ? 'Validando…' : 'Validar asiento' }}
      </button>
    </div>

    <p v-if="props.error" class="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
      {{ props.error }}
    </p>

    <template v-if="props.preview">
      <div class="mt-3 flex flex-wrap items-center gap-3">
        <span
          class="rounded-full px-2.5 py-1 text-xs font-bold"
          :class="props.preview.balanced ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'"
        >
          {{ props.preview.balanced ? 'Cuadrado' : 'Descuadrado' }}
        </span>
        <span class="text-xs text-slate-600">Debe {{ money(props.preview.debitTotal) }} · Haber {{ money(props.preview.creditTotal) }}</span>
        <span v-if="!props.preview.balanced" class="text-xs font-semibold text-red-600">
          Diferencia {{ money(props.preview.difference) }}
        </span>
        <span v-if="props.preview.period?.code" class="text-xs text-slate-500">Período {{ props.preview.period.code }}</span>
      </div>

      <div class="mt-3 overflow-x-auto rounded-lg border border-slate-200">
        <table class="min-w-full divide-y divide-slate-200 text-xs">
          <thead class="bg-slate-50 text-left text-slate-500">
            <tr>
              <th class="px-3 py-2 font-semibold">Cuenta</th>
              <th class="px-3 py-2 font-semibold">Descripción</th>
              <th class="px-3 py-2 text-right font-semibold">Debe</th>
              <th class="px-3 py-2 text-right font-semibold">Haber</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-for="(line, index) in props.preview.lines" :key="index">
              <td class="px-3 py-2 font-medium text-slate-700">{{ line.accountCode }} · {{ line.accountName }}</td>
              <td class="px-3 py-2 text-slate-600">{{ line.description || '-' }}</td>
              <td class="px-3 py-2 text-right text-slate-700">{{ money(line.debit) }}</td>
              <td class="px-3 py-2 text-right text-slate-700">{{ money(line.credit) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>

    <p v-else-if="!props.ready" class="mt-3 text-xs font-medium text-amber-600">
      Valida el asiento antes de guardar la factura.
    </p>
  </section>
</template>
