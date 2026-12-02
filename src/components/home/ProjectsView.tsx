"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { CONTACT } from "@/data/profile";
import type { Project } from "@/data/projects";
import { cx } from "@/lib/cx";
import { brandVars, tileBackground } from "@/lib/theme";
import { ProjectMark } from "../ProjectMark";
import styles from "./ProjectsView.module.css";

export type ProjectsViewProps = {
  projects: Project[];
  /** Projeto selecionado (índice e objeto). */
  sel: number;
  project: Project;
  onTile: (i: number) => void;
  onOpen: () => void;
  onFirst: () => void;
  onZen: () => void;
  /** Muda a cada "batida" na borda da fileira (anima o tranco). */
  nudge: number;
  /** Frase que aparece ao insistir na borda. */
  edgeWhisper: string;
  /** Índice do tile que acabou de aparecer (anima a entrada). */
  newSlot: number;
};

const SYMBOLS = ["△", "○", "✕", "□"];

/** Link para o código: o repositório do projeto ou, se não houver, o GitHub do perfil. Privado (`null`): nenhum. */
export function codeLink(p: Project) {
  if (p.repo === null) return "";
  return p.repo || CONTACT.github;
}

/** Fileira de tiles no topo, detalhe do selecionado embaixo e cartões ao lado. */
export function ProjectsView({
  projects,
  sel,
  project: p,
  onTile,
  onOpen,
  onFirst,
  onZen,
  nudge,
  edgeWhisper,
  newSlot,
}: ProjectsViewProps) {
  const rowRef = useRef<HTMLDivElement>(null);

  // Tranco na fileira quando não há mais projetos para a direita.
  useEffect(() => {
    const row = rowRef.current;
    if (!nudge || !row) return;
    row.classList.remove(styles.nudge);
    row.getBoundingClientRect();
    row.classList.add(styles.nudge);
  }, [nudge]);

  const code = codeLink(p);

  return (
    <>
      <div className={styles.row} ref={rowRef}>
        {projects.map((q, i) => (
          <div
            key={q.id}
            className={cx(
              styles.slot,
              q.brand && styles.branded,
              i === sel && styles.sel,
              i === newSlot && styles.isNew,
            )}
            style={{ "--ac": q.accent, ...brandVars(q.brand) } as CSSProperties}
          >
            <button
              className={styles.tile}
              data-tile={i}
              data-glow
              style={q.brand ? undefined : { background: tileBackground(q.palette) }}
              aria-label={q.name}
              aria-current={i === sel ? "true" : undefined}
              onClick={() => onTile(i)}
            >
              <ProjectMark project={q} />
            </button>
            <span className={styles.tl}>{q.name}</span>
          </div>
        ))}
      </div>

      <div className={cx(styles.whis, edgeWhisper && styles.on)}>{edgeWhisper}</div>

      <div className={styles.stage}>
        <div className={styles.detail} key={p.id} aria-live="polite">
          <div className="meta">
            <span className="dot" />
            <span>{p.kind}</span>
            <span className="pill">{p.status}</span>
            <span>{p.year}</span>
          </div>
          <h2>{p.name}</h2>
          <p>{p.desc}</p>
          <div className="btns">
            {p.secret ? (
              <>
                <button className="btn pri" onClick={onFirst}>
                  <i>✕</i> Voltar ao início
                </button>
                <button className="btn gh" onClick={onZen}>
                  Ficar e ver a vista
                </button>
              </>
            ) : (
              <>
                <button className="btn pri" onClick={onOpen}>
                  <i>✕</i> Abrir
                </button>
                {code && (
                  <a className="btn gh" href={code} target="_blank" rel="noopener">
                    Ver código
                  </a>
                )}
              </>
            )}
          </div>
        </div>

        <div
          className={cx(styles.cards, p.brand && styles.branded)}
          key={`${p.id}-cards`}
          style={brandVars(p.brand)}
        >
          {p.cards.map(([title, text], i) => (
            <div className={styles.gc} key={title} data-glow style={{ "--i": i } as CSSProperties}>
              <span className={styles.sh}>{SYMBOLS[i]}</span>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
