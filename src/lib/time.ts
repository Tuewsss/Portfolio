import { useSyncExternalStore } from "react";

function subscribe(onChange: () => void) {
  const id = window.setInterval(onChange, 5000);
  return () => window.clearInterval(id);
}

const currentMinute = () => Math.floor(Date.now() / 60000);

/** Hook: o minuto atual (atualiza sozinho). Use `new Date(minute * 60000)`. */
export function useMinute() {
  return useSyncExternalStore(subscribe, currentMinute, () => 0);
}
