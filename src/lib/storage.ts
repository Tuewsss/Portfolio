import { useSyncExternalStore } from "react";
import type { TrophyId } from "@/data/trophies";

/** O que fica salvo no navegador entre uma visita e outra. */
export type SaveData = {
  /** Troféus da visita já ganhos. */
  tro: TrophyId[];
  /** Som ligado? (padrão: sim) */
  snd?: boolean;
  /** Já passou pelo boot alguma vez. */
  seen?: boolean;
  /** Já encontrou o projeto secreto. */
  secret?: boolean;
  /** Easter eggs encontrados (ex.: "hold" = segurou o Enter no boot). */
  eggs?: string[];
  /** Casas da chave de acesso já preenchidas (índices). */
  dial?: number[];
  /** Já abriu a apresentação (o Recrutador só a vê sozinha na primeira visita). */
  presented?: boolean;
};

const KEY = "mm-port";
const EMPTY: SaveData = { tro: [] };
const listeners = new Set<() => void>();
let cache: SaveData | null = null;

function read(): SaveData {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "{}") || {};
    return { ...raw, tro: Array.isArray(raw.tro) ? raw.tro : [] };
  } catch {
    return EMPTY;
  }
}

/** Dados salvos atuais (no servidor, sempre vazio). */
export function getSave(): SaveData {
  if (typeof window === "undefined") return EMPTY;
  return (cache ??= read());
}

/** Atualiza os dados salvos e avisa quem estiver usando `useSave`. */
export function updateSave(change: Partial<SaveData>): SaveData {
  cache = { ...getSave(), ...change };
  try {
    localStorage.setItem(KEY, JSON.stringify(cache));
  } catch {
    // navegador sem localStorage (modo privado, por exemplo): segue só em memória
  }
  listeners.forEach((l) => l());
  return cache;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Hook: dados salvos, atualizados automaticamente. */
export function useSave() {
  return useSyncExternalStore(subscribe, getSave, () => EMPTY);
}
