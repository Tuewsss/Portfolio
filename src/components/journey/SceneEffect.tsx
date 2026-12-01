"use client";

import { useMemo, type CSSProperties } from "react";
import type { Effect } from "@/data/themes";
import { seedOf, seeded } from "@/lib/random";
import styles from "./SceneEffect.module.css";

type SceneEffectProps = {
  effect: Effect;
  /** Semente (id do projeto): o mesmo projeto sempre tem o mesmo céu. */
  seed: string;
  /** Quantos capítulos (telas) o efeito cobre: mais telas, mais elementos. */
  span: number;
};

/** Efeito que acompanha o projeto ao longo da página: nuvens, estrelas, brilho, papel ou grade. */
export function SceneEffect({ effect, seed, span }: SceneEffectProps) {
  const items = useMemo(() => {
    const r = seeded(seedOf(seed));
    const count = effect === "clouds" ? span * 3 : effect === "glow" ? span * 2 : effect === "stars" ? span * 70 : 0;
    return Array.from({ length: count }, () => ({
      x: r() * 100, // % da largura
      y: r(), // 0 a 1 (cada efeito decide a faixa de altura)
      size: r(),
      delay: r() * -40,
      speed: 0.6 + r() * 0.8,
    }));
  }, [effect, seed, span]);

  if (effect === "none") return null;

  return (
    <div className={`${styles.effect} ${styles[effect]}`} aria-hidden="true">
      {effect === "clouds" &&
        items.map((c, i) => (
          <span
            key={i}
            className={styles.cloud}
            style={
              {
                left: `${c.x}%`,
                top: `${8 + c.y * 70}%`,
                "--s": 0.6 + c.size * 1.2,
                animationDelay: `${c.delay}s`,
                animationDuration: `${50 / c.speed}s`,
              } as CSSProperties
            }
          />
        ))}

      {effect === "stars" &&
        items.map((s, i) => (
          <span
            key={i}
            className={styles.star}
            style={
              {
                left: `${s.x}%`,
                top: `${s.y * 80}%`,
                "--s": `${1 + s.size * 1.8}px`,
                animationDelay: `${s.delay / 10}s`,
                animationDuration: `${2 + s.speed * 3}s`,
              } as CSSProperties
            }
          />
        ))}

      {effect === "glow" &&
        items.map((g, i) => (
          <span
            key={i}
            className={styles.orb}
            style={
              {
                left: `${g.x}%`,
                top: `${10 + g.y * 70}%`,
                "--s": 0.6 + g.size,
                animationDelay: `${g.delay}s`,
                animationDuration: `${24 / g.speed}s`,
              } as CSSProperties
            }
          />
        ))}

      {effect === "grid" && <span className={styles.floor} />}
    </div>
  );
}
