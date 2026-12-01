import { useSyncExternalStore } from "react";
import type { IconName } from "@/components/Icon";

/** Notificação no estilo console (troféu, controle conectado, convite copiado...). */
export type Toast = { id: number; icon: IconName; color: string; small: string; title: string };

const EMPTY: Toast[] = [];
const listeners = new Set<() => void>();
let toasts: Toast[] = EMPTY;
let lastId = 0;

const emit = () => listeners.forEach((l) => l());

export function pushToast(toast: Omit<Toast, "id">) {
  toasts = [...toasts, { ...toast, id: ++lastId }];
  emit();
}

export function removeToast(id: number) {
  toasts = toasts.filter((t) => t.id !== id);
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useToasts() {
  return useSyncExternalStore(subscribe, () => toasts, () => EMPTY);
}
