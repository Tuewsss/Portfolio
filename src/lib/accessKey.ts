import { FRAGMENTS, KEY_LENGTH } from "@/data/accessKey";
import type { SaveData } from "./storage";

/** Como está cada casa: preenchida, encontrada (número aparece apagado) ou ainda escondida. */
export type SlotState = "typed" | "found" | "missing";

export function slotState(save: SaveData, i: number): SlotState {
  if (save.dial?.includes(i)) return "typed";
  const f = FRAGMENTS[i];
  return f && save.eggs?.includes(f.egg) ? "found" : "missing";
}

/** O perfil secreto abre com as 10 casas preenchidas. */
export function isLegendUnlocked(save: SaveData) {
  return Array.from({ length: KEY_LENGTH }, (_, i) => slotState(save, i)).every((s) => s === "typed");
}
