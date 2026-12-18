"use client";

import { useEffect } from "react";
import { TROPHIES } from "@/data/trophies";
import { cx } from "@/lib/cx";
import styles from "./ControlCenter.module.css";

export type ControlAction = "show" | "snd" | "calm" | "zen" | "tro" | "boot" | "x";

type ControlCenterProps = {
  open: boolean;
  soundOn: boolean;
  calm: boolean;
  trophies: number;
  /** Destaca a "Apresentação" (o Recrutador): vira o primeiro item, com a cor de destaque. */
  featureShow: boolean;
  onAction: (a: ControlAction) => void;
};

/** Central de controle (avatar, botão central ou tecla C): apresentação, som, movimento, modo vista... */
export function ControlCenter({ open, soundOn, calm, trophies, featureShow, onAction }: ControlCenterProps) {
  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(
      () => document.querySelector<HTMLElement>("[data-cc]")?.focus({ preventScroll: true }),
      60,
    );
    return () => window.clearTimeout(t);
  }, [open]);

  const show: [ControlAction, string, string, string] = ["show", "▶", "Apresentação", "Conheça o Mateus"];
  const items: [ControlAction, string, string, string][] = [
    ...(featureShow ? [show] : []),
    ["snd", soundOn ? "♪" : "–", "Som", soundOn ? "Ligado" : "Desligado"],
    ["calm", "◐", "Movimento", calm ? "Reduzido" : "Completo"],
    ["zen", "◭", "Modo vista", "Esconde a interface"],
    ["tro", "★", "Troféus", `${trophies} de ${TROPHIES.length}`],
    ...(featureShow ? [] : [show]),
    ["boot", "↻", "Reiniciar", "Ligar o console de novo"],
    ["x", "×", "Fechar", "Esc ou ○"],
  ];

  return (
    <div className={cx(styles.cc, open && styles.on)} data-cc-panel aria-label="Central de controle" inert={!open}>
      <h4>Central de controle</h4>
      <div className={styles.row}>
        {items.map(([id, sym, title, sub]) => (
          <button
            key={id}
            className={cx(styles.item, id === "show" && featureShow && styles.featured)}
            data-cc={id}
            onClick={() => onAction(id)}
          >
            <span>{sym}</span>
            <span>
              <b>{title}</b>
              <small>{sub}</small>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
