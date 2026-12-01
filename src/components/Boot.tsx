"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cx } from "@/lib/cx";
import { wait } from "@/lib/motion";
import { sfx, unlockAudio } from "@/lib/sound";
import { useSave } from "@/lib/storage";
import { Logo, Wordmark } from "./Logo";
import styles from "./Boot.module.css";

type BootProps = {
  /** Chamado quando a animação de saída termina. */
  onDone: () => void;
};

/**
 * Tela de boot: qualquer tecla, clique/toque ou botão do controle "liga o console".
 * Quem já passou por aqui antes vê "Bem-vindo de volta".
 */
export function Boot({ onDone }: BootProps) {
  const returning = !!useSave().seen;
  const [leaving, setLeaving] = useState(false);
  const started = useRef(false);
  const timer = useRef<number | undefined>(undefined);

  const start = useCallback(() => {
    if (started.current) return;
    started.current = true;
    unlockAudio();
    sfx.boot();
    setLeaving(true);
    timer.current = window.setTimeout(onDone, wait(1300) || 50);
  }, [onDone]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Teclas modificadoras sozinhas (Ctrl, Alt, Shift...) não ligam o console.
      if (["Control", "Alt", "Shift", "Meta", "Tab"].includes(e.key)) return;
      e.preventDefault();
      start();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", start);

    // Controle: qualquer botão apertado (que não estava apertado ao abrir a página).
    let frame = 0;
    let held: boolean[] | null = null;
    const poll = () => {
      frame = requestAnimationFrame(poll);
      const pad = navigator.getGamepads?.().find(Boolean);
      if (!pad) return;
      const now = pad.buttons.map((b) => b.pressed);
      if (held && now.some((p, i) => p && !held![i])) start();
      held = now;
    };
    frame = requestAnimationFrame(poll);

    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", start);
      cancelAnimationFrame(frame);
    };
  }, [start]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <section className={cx(styles.boot, leaving && styles.leaving)} aria-label="Início">
      <div className={styles.wrap}>
        <div className={styles.lockup}>
          <Logo className={styles.mark} />
          <span className={styles.divider} />
          <div className={styles.words}>
            <h1 className={styles.title}>
              <Wordmark className={styles.wordmark} />
            </h1>
            <div className={styles.tag}>Desenvolvedor de sistemas · Portfólio</div>
          </div>
        </div>
        <div className={styles.press}>
          {returning ? "Bem-vindo de volta · Pressione qualquer botão" : "Pressione qualquer botão"}
        </div>
      </div>
      <div className={styles.sub}>Melhor com som. Funciona com mouse, teclado ou controle.</div>
    </section>
  );
}
