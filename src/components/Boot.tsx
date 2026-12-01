"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { PROFILE } from "@/data/profile";
import { prefersReducedMotion, sfx, unlockAudio } from "@/lib/sound";
import { loadSave, updateSave } from "@/lib/storage";
import { Logo } from "./Logo";
import styles from "./Boot.module.css";

type BootProps = {
  /** Chamado quando a animação de saída termina. */
  onDone: () => void;
};

const noSubscribe = () => () => {};

/**
 * Tela de boot: qualquer tecla, clique/toque ou botão do controle "liga o console".
 * Quem já passou por aqui antes vê "Bem-vindo de volta".
 */
export function Boot({ onDone }: BootProps) {
  // Lido só no navegador; no servidor assume primeira visita.
  const returning = useSyncExternalStore(noSubscribe, () => !!loadSave().seen, () => false);
  const [leaving, setLeaving] = useState(false);
  const started = useRef(false);
  const timer = useRef<number | undefined>(undefined);

  const start = useCallback(() => {
    if (started.current) return;
    started.current = true;
    unlockAudio();
    sfx.boot();
    updateSave({ seen: true });
    setLeaving(true);
    timer.current = window.setTimeout(onDone, prefersReducedMotion() ? 50 : 1300);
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
    <section className={`${styles.boot} ${leaving ? styles.leaving : ""}`} aria-label="Início">
      <div className={styles.wrap}>
        <div className={styles.bar} />
        <Logo className={styles.logo} />
        <div className={styles.name}>{PROFILE.name}</div>
        <div className={styles.press}>
          <i>✕</i>
          <span>{returning ? "Bem-vindo de volta. Pressione qualquer botão" : "Pressione qualquer botão"}</span>
        </div>
        <div className={styles.sub}>Melhor com som. Funciona com mouse, teclado ou controle.</div>
      </div>
    </section>
  );
}
