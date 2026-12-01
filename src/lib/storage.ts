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
};

const KEY = "mm-port";

export function loadSave(): SaveData {
  if (typeof window === "undefined") return { tro: [] };
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "{}") || {};
    return { ...raw, tro: Array.isArray(raw.tro) ? raw.tro : [] };
  } catch {
    return { tro: [] };
  }
}

export function updateSave(change: Partial<SaveData>): SaveData {
  const next = { ...loadSave(), ...change };
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // navegador sem localStorage (modo privado, por exemplo): segue sem salvar
  }
  return next;
}
