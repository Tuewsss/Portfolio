"use client";

import { useMemo, useSyncExternalStore, type CSSProperties } from "react";
import { drawProfilesScene } from "@/lib/ascii/shapes";
import { cx } from "@/lib/cx";
import { AsciiField, type Burst } from "./ascii/AsciiField";
import { CodeRain } from "./ascii/CodeRain";
import styles from "./ProfilesBackdrop.module.css";

type ProfilesBackdropProps = {
  /** Cor do perfil em foco (a luz e os caracteres perto do centro ganham essa cor). */
  color: string;
  /** A mesma cor, em matiz e saturação, para os caracteres. */
  hue: number;
  saturation: number;
  /** Escolheu: a cor do perfil se espalha por todos os caracteres (antes da onda). */
  spread: boolean;
  /** Onda ao escolher um perfil. */
  burst: Burst | null;
};

const narrowQuery = "(max-width: 700px)";
const subscribeNarrow = (cb: () => void) => {
  const m = matchMedia(narrowQuery);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

/**
 * Fundo vivo da tela de perfis, em camadas (do fundo para a frente): chuva de código bem apagada,
 * luz na cor do perfil e formas em caracteres que fogem e acendem perto do foco (os do meio da
 * tela ganham a cor do perfil).
 */
export function ProfilesBackdrop({ color, hue, saturation, spread, burst }: ProfilesBackdropProps) {
  const narrow = useSyncExternalStore(subscribeNarrow, () => matchMedia(narrowQuery).matches, () => false);
  // 0,42 = só o meio da tela; 1,6 = a tela toda (a partir do centro, alcança os cantos).
  const accent = useMemo(
    () => ({ hue, saturation, x: 0.5, y: 0.58, radius: spread ? 1.6 : 0.42 }),
    [hue, saturation, spread],
  );

  return (
    <div className={cx(styles.backdrop, spread && styles.spread, burst && styles.leaving)} style={{ "--light": color } as CSSProperties} aria-hidden>
      <CodeRain className={styles.rain} />
      <div className={styles.light} />
      <AsciiField
        className={styles.shapes}
        shape={drawProfilesScene}
        cell={narrow ? 14 : 12}
        radius={narrow ? 120 : 170}
        force={18}
        glow={0.75}
        burst={burst}
        accent={accent}
      />
    </div>
  );
}
