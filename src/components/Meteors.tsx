"use client";

import { useMemo, type CSSProperties } from "react";
import styles from "./Meteors.module.css";

// Gerador pseudoaleatório com semente: a mesma chuva para a mesma semente.
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Chuva de estrelas cadentes (recompensa do código Konami). */
export function Meteors({ seed }: { seed: number }) {
  const list = useMemo(() => {
    const r = seeded(seed);
    return Array.from({ length: 30 }, () => ({
      left: 20 + r() * 90,
      top: r() * 34,
      delay: r() * 4,
      duration: 0.7 + r() * 0.6,
      length: 80 + r() * 90,
    }));
  }, [seed]);

  return (
    <div className={styles.sky} aria-hidden="true">
      {list.map((m, i) => (
        <span
          key={i}
          style={
            {
              left: `${m.left}%`,
              top: `${m.top}%`,
              width: m.length,
              animationDelay: `${m.delay}s`,
              animationDuration: `${m.duration}s`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
