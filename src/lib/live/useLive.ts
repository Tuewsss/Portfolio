"use client";

import { useEffect, useState } from "react";
import type { Live } from "./types";

/** Estado no navegador: carregando (null) ou a resposta da rota. */
export type LiveState<T> = Live<T> | null;

/**
 * Busca uma rota ao vivo (/api/...) e repete a cada `everyMs`.
 * Pausa com a aba escondida e busca de novo quando ela volta.
 * `url` null = parado (mantém o último dado), para só buscar quando a tela estiver à vista.
 */
export function useLive<T>(url: string | null, everyMs: number): LiveState<T> {
  const [state, setState] = useState<LiveState<T>>(null);

  useEffect(() => {
    if (!url) return;
    let alive = true;
    let timer = 0;

    const load = async () => {
      window.clearTimeout(timer);
      try {
        const res = await fetch(url, { cache: "no-store" });
        const json = (await res.json()) as Live<T>;
        // Uma atualização que falhou não apaga o último dado bom (a tela continua como estava).
        if (alive) setState((s) => (json.ok || !s?.ok ? json : s));
      } catch {
        // Sem rede: mantém o último dado bom; só mostra erro se nunca carregou.
        if (alive) setState((s) => s ?? { ok: false, reason: "error" });
      }
      if (alive && !document.hidden) timer = window.setTimeout(load, everyMs);
    };

    const onVisible = () => {
      if (!document.hidden) load();
      else window.clearTimeout(timer);
    };

    load();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      alive = false;
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [url, everyMs]);

  return state;
}

/** "agora", "há 5 min", "há 3 h", "ontem", "há 4 dias", "12 de nov." */
export function timeAgo(iso: string, nowMs: number): string {
  const diff = Math.max(0, nowMs - new Date(iso).getTime());
  const min = Math.floor(diff / 60000);
  if (min < 1) return "agora";
  if (min < 60) return `há ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `há ${h} h`;
  const d = Math.floor(h / 24);
  if (d === 1) return "ontem";
  if (d < 7) return `há ${d} dias`;
  return new Date(iso).toLocaleDateString("pt-BR", { day: "numeric", month: "short" });
}
