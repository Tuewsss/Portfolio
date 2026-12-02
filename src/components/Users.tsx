"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { cx } from "@/lib/cx";
import { Icon } from "./Icon";
import styles from "./Users.module.css";

export type UserId = "visitante" | "recrutador" | "lenda";

const USERS: {
  id: UserId;
  letter: string;
  name: string;
  desc: string;
  colors: [string, string];
}[] = [
  {
    id: "recrutador",
    letter: "R",
    name: "Recrutador(a)",
    desc: "Quero conhecer o Mateus",
    colors: ["#2bb8a0", "#0b2c2a"],
  },
  {
    id: "visitante",
    letter: "V",
    name: "Visitante",
    desc: "Quero ver os projetos",
    colors: ["#2f6bff", "#0c1a44"],
  },
  {
    id: "lenda",
    letter: "★",
    name: "Lenda",
    desc: "Desbloqueado pelo código",
    colors: ["#ecc95e", "#4a3a10"],
  },
];

type UsersProps = {
  /** O perfil secreto "Lenda" já foi liberado (código Konami). */
  legendUnlocked: boolean;
  /** Dica que aparece embaixo (ex.: ao tentar o perfil bloqueado). */
  whisper: string;
  /** Escolheu um perfil. Retorna false se foi recusado (perfil bloqueado). */
  onChoose: (id: UserId) => boolean;
  /** Apaga a dica quando a pessoa troca de perfil. */
  onClearWhisper: () => void;
};

/** "Quem vai explorar?": escolha de perfil, como na tela de usuários de um console. */
export function Users({
  legendUnlocked,
  whisper,
  onChoose,
  onClearWhisper,
}: UsersProps) {
  useEffect(() => {
    const t = window.setTimeout(
      () =>
        document
          .querySelectorAll<HTMLElement>("[data-user]")[1]
          ?.focus({ preventScroll: true }),
      400,
    );
    return () => window.clearTimeout(t);
  }, []);

  const [act, setAct] = useState(1);
  const [pressed, setPressed] = useState<number | null>(null);

  const wasActive = useRef(false);
  const drag = useRef<{ x: number; moved: boolean } | null>(null);
  const dragged = useRef(false);

  /** Centraliza o perfil `i` (e leva o foco junto, para o teclado seguir). */
  const go = (i: number) => {
    const n = Math.max(0, Math.min(USERS.length - 1, i));
    if (n === act) return;
    setAct(n);
    onClearWhisper();
    document
      .querySelectorAll<HTMLElement>("[data-user]")
      [n]?.focus({ preventScroll: true });
  };

  const onDown = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    drag.current = { x: e.clientX, moved: false };
    dragged.current = false;
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) < 50) return;
    // Arrastar para a direita traz o perfil da esquerda, e vice-versa.
    go(act + (dx > 0 ? -1 : 1));
    d.x = e.clientX;
    d.moved = true;
    dragged.current = true;
  };
  const onUp = () => {
    drag.current = null;
  };

  // O balanço fica na lista de classes controlada pelo React: se fosse só no DOM, qualquer
  // re-render apagaria a classe e a animação de entrada (fadeup) recomeçaria, sumindo o perfil.
  const [shook, setShook] = useState<number | null>(null);
  const shake = (el: HTMLElement, i: number) => {
    if (shook === i) {
      el.classList.remove(styles.shake);
      el.getBoundingClientRect(); // força o navegador a reiniciar a animação
      el.classList.add(styles.shake);
    } else setShook(i);
  };

  const choose = (el: HTMLElement, u: UserId, i: number) => {
    if (pressed !== null) return;
    const locked = u === "lenda" && !legendUnlocked;
    if (locked) {
      onChoose(u);
      shake(el, i);
      return;
    }
    // Efeito de apertar o botão; a escolha vale logo depois.
    setPressed(i);
    window.setTimeout(() => onChoose(u), 450);
  };

  return (
    <section className={styles.users} aria-label="Escolha de perfil">
      <div>
        <h1>Quem vai explorar?</h1>
        <p className={styles.sub}>Escolha um perfil para começar.</p>
        <div className={styles.stage}>
          <div
            className={styles.list}
            style={{ "--act": act } as CSSProperties}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            onPointerLeave={onUp}
            onClickCapture={(e) => {
              if (dragged.current) {
                e.stopPropagation();
                e.preventDefault();
                dragged.current = false;
              }
            }}
          >
            {USERS.map((u, i) => {
              const locked = u.id === "lenda" && !legendUnlocked;
              return (
                <button
                  key={u.id}
                  data-user
                  className={cx(
                    styles.user,
                    locked && styles.lock,
                    act === i && styles.on,
                    pressed === i && styles.press,
                  shook === i && styles.shake,
                  )}
                  style={{ "--i": i } as CSSProperties}
                  onFocus={() => {
                    if (act !== i) onClearWhisper();
                    setAct(i);
                  }}
                  onPointerDown={() => (wasActive.current = act === i)}
                  onClick={(e) => {
                    // Clique do mouse num perfil que não está no centro só o traz para o centro.
                    if (e.detail > 0 && !wasActive.current) return;
                    choose(e.currentTarget, u.id, i);
                  }}
                >
                  <Icon name="pad" className={styles.pad} />
                  <span
                    className={styles.av}
                    style={
                      locked
                        ? undefined
                        : ({
                            "--a1": u.colors[0],
                            "--a2": u.colors[1],
                          } as CSSProperties)
                    }
                  >
                    {locked ? "?" : u.letter}
                  </span>
                  <span className={styles.nm}>
                    {locked ? "Bloqueado" : u.name}
                  </span>
                  <span className={styles.ds}>
                    {locked ? "Perfil secreto" : u.desc}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        <div className={styles.whisper}>{whisper}</div>
      </div>
    </section>
  );
}
