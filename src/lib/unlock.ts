import { TIER_COLORS, TROPHIES, type TrophyId } from "@/data/trophies";
import { sfx } from "./sound";
import { getSave, updateSave } from "./storage";
import { pushToast } from "./toasts";

/** Desbloqueia um troféu da visita (uma vez só), com notificação e som. */
export function unlock(id: TrophyId) {
  const save = getSave();
  if (save.tro.includes(id)) return;
  const tro = [...save.tro, id];
  updateSave({ tro });

  const trophy = TROPHIES.find((t) => t.id === id);
  if (!trophy) return;
  pushToast({ icon: "cup", color: TIER_COLORS[trophy.tier], small: "Troféu desbloqueado", title: trophy.title });
  sfx.trophy();

  // Ganhou todos os outros? Platina.
  if (id !== "plat" && TROPHIES.every((t) => t.id === "plat" || tro.includes(t.id))) {
    window.setTimeout(() => unlock("plat"), 1800);
  }
}
