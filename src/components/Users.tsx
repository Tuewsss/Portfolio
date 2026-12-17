"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { cx } from "@/lib/cx";
import { wait } from "@/lib/motion";
import type { Burst } from "./ascii/AsciiField";
import { Icon } from "./Icon";
import { ProfilesBackdrop } from "./ProfilesBackdrop";
import styles from "./Users.module.css";

export type UserId = "visitante" | "recrutador" | "lenda";

const USERS: {
  id: UserId;
  letter: string;
  name: string;
  desc: string;
  colors: [string, string];
  /** colors[0] em matiz e saturação (para os caracteres do fundo). */
  hs: [number, number];
}[] = [
  {
    id: "recrutador",
    letter: "R",
    name: "Recrutador(a)",
    desc: "Quero conhecer o Mateus",
    colors: ["#2bb8a0", "#0b2c2a"],
    hs: [170, 62],
  },
  {
    id: "visitante",
    letter: "V",
    name: "Visitante",
    desc: "Quero ver os projetos",
    colors: ["#2f6bff", "#0c1a44"],
    hs: [222, 100],
  },
  {
    id: "lenda",
    letter: "★",
    name: "Lenda",
    desc: "Desbloqueado pelo código",
    colors: ["#ecc95e", "#4a3a10"],
    hs: [45, 80],
  },
];

/** Perfil bloqueado: luz cinza e caracteres sem cor. */
const LOCKED = { color: "#6b7180", hs: [222, 0] as [number, number] };

/** Depois de escolher: a cor do perfil se espalha, a onda corre pela tela e aí segue para o console. */
const SPREAD_MS = 320;
const CHOOSE_MS = 950;

type UsersProps = {
  /** O perfil secreto "Lenda" já foi liberado (chave de acesso completa). */
  legendUnlocked: boolean;
  /** Escolheu um perfil. Retorna false se não entrou (perfil bloqueado abre a chave de acesso). */
  onChoose: (id: UserId) => boolean;
};

/** "Quem vai explorar?": escolha de perfil, como na tela de usuários de um console. */
export function Users({ legendUnlocked, onChoose }: UsersProps) {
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

  const [burst, setBurst] = useState<Burst | null>(null);
  const [spread, setSpread] = useState(false);

  const choose = (el: HTMLElement, u: UserId, i: number) => {
    if (pressed !== null) return;
    if (u === "lenda" && !legendUnlocked) {
      onChoose(u); // abre a chave de acesso
      return;
    }
    // Efeito de apertar o botão + a cor do perfil tomando a tela; depois a onda sai do avatar.
    const r = (el.querySelector(`.${styles.av}`) ?? el).getBoundingClientRect();
    setSpread(true);
    setPressed(i);
    window.setTimeout(() => setBurst({ x: r.left + r.width / 2, y: r.top + r.height / 2 }), wait(SPREAD_MS));
    window.setTimeout(() => onChoose(u), wait(CHOOSE_MS));
  };

  const current = USERS[act];
  const lockedNow = current.id === "lenda" && !legendUnlocked;
  const light = lockedNow ? LOCKED : { color: current.colors[0], hs: current.hs };

  return (
    <section className={styles.users} aria-label="Escolha de perfil">
      <ProfilesBackdrop color={light.color} hue={light.hs[0]} saturation={light.hs[1]} spread={spread} burst={burst} />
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
                  )}
                  style={{ "--i": i } as CSSProperties}
                  onFocus={() => setAct(i)}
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
      </div>
    </section>
  );
}
