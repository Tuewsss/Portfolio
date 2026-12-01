"use client";

import { useEffect, useRef } from "react";
import styles from "./Cursor.module.css";

/**
 * Anel que segue o mouse (só em telas com mouse) e luz que acompanha o ponteiro
 * nos elementos com `data-glow` (via variáveis --mx/--my).
 */
export function Cursor() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ring = ref.current;
    if (!ring) return;
    let px = -100,
      py = -100,
      qx = -100,
      qy = -100,
      raf = 0;

    const onMove = (e: PointerEvent) => {
      px = e.clientX;
      py = e.clientY;
      const target = e.target as Element;
      ring.classList.toggle(styles.over, !!target.closest?.("button,a,input,textarea"));
      const glow = target.closest?.<HTMLElement>("[data-glow]");
      if (glow) {
        const r = glow.getBoundingClientRect();
        glow.style.setProperty("--mx", `${px - r.left}px`);
        glow.style.setProperty("--my", `${py - r.top}px`);
      }
    };
    const loop = () => {
      qx += (px - qx) * 0.22;
      qy += (py - qy) * 0.22;
      ring.style.transform = `translate(${qx}px, ${qy}px) translate(-50%, -50%)`;
      raf = requestAnimationFrame(loop);
    };

    window.addEventListener("pointermove", onMove);
    raf = requestAnimationFrame(loop);
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  return <div ref={ref} className={styles.cursor} aria-hidden="true" />;
}
