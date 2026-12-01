"use client";

import { useEffect, useRef } from "react";
import { wait } from "@/lib/motion";
import { Logo } from "./Logo";
import styles from "./Boot.module.css";

type BootProps = {
  /** Chamado quando a abertura termina (1 segundo depois de abrir o site). */
  onDone: () => void;
};

/** Abertura: a logo no fundo preto por 1 segundo e segue sozinha para a escolha de perfil. */
export function Boot({ onDone }: BootProps) {
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });

  useEffect(() => {
    const t = window.setTimeout(() => done.current(), wait(1000) || 50);
    return () => window.clearTimeout(t);
  }, []);

  return (
    <section className={styles.boot} aria-label="Mateus Mendes">
      <Logo className={styles.logo} />
    </section>
  );
}
