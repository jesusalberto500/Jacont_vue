import { ref } from 'vue';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface ToastMessage {
  id: number;
  message: string;
  type: ToastType;
}

const toasts = ref<ToastMessage[]>([]);
let sequence = 0;

export function removeToast(id: number) {
  toasts.value = toasts.value.filter((toast) => toast.id !== id);
}

export function notify(message: string, type: ToastType = 'success', duration = 4200) {
  const id = ++sequence;
  toasts.value.push({ id, message, type });
  if (duration > 0) {
    window.setTimeout(() => removeToast(id), duration);
  }
  return id;
}

export function useToast() {
  return { toasts, notify, removeToast };
}
