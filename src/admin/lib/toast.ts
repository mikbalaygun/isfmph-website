// Simple event-based toast notification system — no external deps.

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastEvent {
  id: string;
  type: ToastType;
  message: string;
}

const TOAST_EVENT = 'admin:toast';

let counter = 0;

function buildId(): string {
  counter += 1;
  return `toast-${Date.now()}-${counter}`;
}

function emit(type: ToastType, message: string): void {
  const detail: ToastEvent = { id: buildId(), type, message };
  window.dispatchEvent(new CustomEvent<ToastEvent>(TOAST_EVENT, { detail }));
}

export const toast = {
  success: (message: string) => emit('success', message),
  error: (message: string) => emit('error', message),
  warning: (message: string) => emit('warning', message),
  info: (message: string) => emit('info', message),
};

export function onToast(handler: (event: ToastEvent) => void): () => void {
  const listener = (e: Event) => {
    handler((e as CustomEvent<ToastEvent>).detail);
  };
  window.addEventListener(TOAST_EVENT, listener);
  return () => window.removeEventListener(TOAST_EVENT, listener);
}
