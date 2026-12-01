"use client";

import { useEffect, type CSSProperties } from "react";
import { cx } from "@/lib/cx";
import styles from "./Users.module.css";

export type UserId = "visitante" | "recrutador" | "lenda";

const USERS: { id: UserId; letter: string; name: string; desc: string; colors: [string, string] }[] = [
  { id: "visitante", letter: "V", name: "Visitante", desc: "Quero ver os projetos", colors: ["#2f6bff", "#0c1a44"] },
  { id: "recrutador", letter: "R", name: "Recrutador(a)", desc: "Quero conhecer o Mateus", colors: ["#2bb8a0", "#0b2c2a"] },
  { id: "lenda", letter: "★", name: "Lenda", desc: "Desbloqueado pelo código", colors: ["#ecc95e", "#4a3a10"] },
];

type UsersProps = {
  /** O perfil secreto "Lenda" já foi liberado (código Konami). */
  legendUnlocked: boolean;
  /** Dica que aparece embaixo (ex.: ao tentar o perfil bloqueado). */
  whisper: string;
  /** Escolheu um perfil. Retorna false se foi recusado (perfil bloqueado). */
  onChoose: (id: UserId) => boolean;
};

/** "Quem vai explorar?": escolha de perfil, como na tela de usuários de um console. */
export function Users({ legendUnlocked, whisper, onChoose }: UsersProps) {
  useEffect(() => {
    const t = window.setTimeout(
      () => document.querySelector<HTMLElement>("[data-user]")?.focus({ preventScroll: true }),
      400,
    );
    return () => window.clearTimeout(t);
  }, []);

  const shake = (el: HTMLElement) => {
    el.classList.remove(styles.shake);
    el.getBoundingClientRect(); // força o navegador a reiniciar a animação
    el.classList.add(styles.shake);
  };

  return (
    <section className={styles.users} aria-label="Escolha de perfil">
      <div>
        <h1>Quem vai explorar?</h1>
        <p className={styles.sub}>Escolha um perfil para começar.</p>
        <div className={styles.list}>
          {USERS.map((u, i) => {
            const locked = u.id === "lenda" && !legendUnlocked;
            return (
              <button
                key={u.id}
                data-user
                className={cx(styles.user, locked && styles.lock)}
                style={{ "--i": i } as CSSProperties}
                onClick={(e) => {
                  if (!onChoose(u.id)) shake(e.currentTarget);
                }}
              >
                <span
                  className={styles.av}
                  style={locked ? undefined : ({ "--a1": u.colors[0], "--a2": u.colors[1] } as CSSProperties)}
                >
                  {locked ? "?" : u.letter}
                </span>
                <span className={styles.nm}>{locked ? "Bloqueado" : u.name}</span>
                <span className={styles.ds}>{locked ? "Perfil secreto" : u.desc}</span>
              </button>
            );
          })}
        </div>
        <div className={styles.whisper}>{whisper}</div>
      </div>
    </section>
  );
}
