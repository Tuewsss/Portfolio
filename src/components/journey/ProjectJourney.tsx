"use client";

import Image from "next/image";
import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type Ref,
} from "react";
import { CONTACT } from "@/data/profile";
import type { Project } from "@/data/projects";
import { SCENES } from "@/data/themes";
import { cx } from "@/lib/cx";
import { wait } from "@/lib/motion";
import { sfx } from "@/lib/sound";
import { journeyBackground } from "@/lib/theme";
import { Icon } from "../Icon";
import { Logo } from "../Logo";
import { buildJourney, CHAPTER_NAMES, type Chapter } from "./chapters";
import { SceneEffect } from "./SceneEffect";
import styles from "./ProjectJourney.module.css";

/** O que o Console pode mandar a página fazer (teclado e controle). */
export type JourneyControls = {
  move: (dir: -1 | 1) => void;
  /** Fecha a página, voltando para o projeto em que a pessoa parou. */
  close: () => void;
};

type ProjectJourneyProps = {
  /** Projetos na ordem da viagem (sem o secreto). */
  projects: Project[];
  /** Índice do projeto em que a viagem começa. */
  start: number;
  /** Posição do tile clicado: a abertura parte dele. */
  from: DOMRect;
  controls?: Ref<JourneyControls>;
  /** Fechou; informa em qual projeto a pessoa parou. */
  onClose: (projectIndex: number) => void;
};

const codeOf = (p: Project) => p.repo || CONTACT.github;

/**
 * Página do projeto: a tela fica fixa e a história anda para o lado, capítulo por capítulo.
 * No fim de cada projeto, um degradê leva às cores do próximo.
 */
export function ProjectJourney({ projects, start, from, controls, onClose }: ProjectJourneyProps) {
  const { segments, owner, total } = useMemo(() => buildJourney(projects), [projects]);
  const startAt = segments.find((s) => s.type === "project" && s.pi === start)?.start ?? 0;

  const [index, setIndex] = useState(startAt);
  // 0: no tile · 1: tela cheia · 2: logo · 3: página
  const [phase, setPhase] = useState(0);
  const [bump, setBump] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const lastWheel = useRef(0);
  const pointerX = useRef<number | null>(null);

  const move = useCallback(
    (dir: -1 | 1) => {
      const next = index + dir;
      if (next < 0 || next >= total) {
        setBump((b) => b + 1);
        sfx.error();
        return;
      }
      setIndex(next);
      sfx.move();
    },
    [index, total],
  );

  useImperativeHandle(controls, () => ({ move, close: () => onClose(owner[index]) }), [move, onClose, owner, index]);

  // Abertura: tile cresce → logo respira → página aparece.
  useEffect(() => {
    const go = (n: number) => setPhase((x) => Math.max(x, n));
    let raf = requestAnimationFrame(() => {
      raf = requestAnimationFrame(() => go(1));
    });
    const a = window.setTimeout(() => go(2), wait(650));
    const b = window.setTimeout(() => {
      go(3);
      rootRef.current?.focus({ preventScroll: true });
    }, wait(1450));
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(a);
      window.clearTimeout(b);
    };
  }, []);

  // Tranco quando não dá para andar mais.
  useEffect(() => {
    const el = trackRef.current;
    if (!bump || !el) return;
    el.classList.remove(styles.bump);
    el.getBoundingClientRect();
    el.classList.add(styles.bump);
  }, [bump]);

  const pi = owner[index];
  const current = projects[pi];
  const opening = projects[start];
  const seg = segments.find((s) => index >= s.start && index < s.start + (s.type === "project" ? s.chapters.length : 1))!;
  // Cor da interface fixa: na passagem, a esquerda segue o projeto que acaba e a direita o próximo.
  const leftTone = seg.type === "end" ? "dark" : seg.type === "bridge" ? seg.from.tone : current.tone;
  const rightTone = seg.type === "end" ? "dark" : seg.type === "bridge" ? seg.to.tone : current.tone;
  const label =
    seg.type === "project"
      ? CHAPTER_NAMES[seg.chapters[index - seg.start].kind]
      : seg.type === "bridge"
        ? "A seguir"
        : "Fim";

  const openBg: CSSProperties =
    phase >= 1
      ? { left: 0, top: 0, width: "100vw", height: "100vh", borderRadius: 0 }
      : { left: from.left, top: from.top, width: from.width, height: from.height, borderRadius: 22, transition: "none" };

  /** Gestos: rodinha do mouse/trackpad e arrastar (celular). */
  const onWheel = (e: React.WheelEvent) => {
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(d) < 20 || e.timeStamp - lastWheel.current < 650) return;
    lastWheel.current = e.timeStamp;
    move(d > 0 ? 1 : -1);
  };

  return (
    <div
      className={cx(styles.journey, phase >= 2 && styles.logo, phase >= 3 && styles.ready)}
      role="dialog"
      aria-modal="true"
      aria-label={current.name}
      style={{ "--ac": current.accent } as CSSProperties}
    >
      <div className={styles.opening} style={{ ...openBg, background: journeyBackground(opening.palette, opening.tone) }} />
      <div className={styles.splash}>
        <Logo />
      </div>

      <div
        className={styles.stage}
        ref={rootRef}
        tabIndex={-1}
        onWheel={onWheel}
        onPointerDown={(e) => (pointerX.current = e.clientX)}
        onPointerUp={(e) => {
          if (pointerX.current === null) return;
          const dx = e.clientX - pointerX.current;
          pointerX.current = null;
          if (Math.abs(dx) > 60) move(dx < 0 ? 1 : -1);
        }}
      >
        <div className={styles.track} ref={trackRef} style={{ transform: `translate3d(${-index * 100}vw, 0, 0)` }}>
          {segments.map((s) => {
            if (s.type === "bridge") {
              const active = index === s.start;
              return (
                <div
                  key={`b-${s.from.id}`}
                  className={cx(styles.bridge, active && styles.active, s.to.tone === "light" && styles.light)}
                  style={{ background: journeyBackground(s.from.palette, s.from.tone) }}
                  inert={!active}
                >
                  <div className={styles.bridgeTo} style={{ background: journeyBackground(s.to.palette, s.to.tone) }} />
                  <div className={styles.bridgeText}>
                    <span className={styles.rv} style={{ "--d": 0 } as CSSProperties}>
                      A seguir
                    </span>
                    <h2 className={styles.rv} style={{ "--d": 1 } as CSSProperties}>
                      {s.to.name}
                    </h2>
                    <p className={styles.rv} style={{ "--d": 2 } as CSSProperties}>
                      {s.to.kind} <i>→</i>
                    </p>
                  </div>
                </div>
              );
            }

            if (s.type === "end") {
              const active = index === s.start;
              return (
                <div
                  key="end"
                  className={cx(styles.panel, styles.end, active && styles.active)}
                  style={{ background: journeyBackground(SCENES.start.palette) }}
                  inert={!active}
                >
                  <SceneEffect effect="stars" seed="fim" span={1} />
                  <div className={styles.center}>
                    <span className={cx(styles.kicker, styles.rv)}>Fim da viagem</span>
                    <h2 className={cx(styles.huge, styles.rv)} style={{ "--d": 1 } as CSSProperties}>
                      Você viu todos os projetos.
                    </h2>
                    <div className={cx("btns", styles.rv)} style={{ "--d": 2 } as CSSProperties}>
                      <button className="btn pri" onClick={() => onClose(pi)}>
                        <i>○</i> Voltar aos projetos
                      </button>
                    </div>
                  </div>
                </div>
              );
            }

            const p = s.project;
            const near = Math.abs(index - s.start) <= s.chapters.length + 1;
            return (
              <section
                key={p.id}
                className={cx(styles.group, p.tone === "light" && styles.light)}
                style={
                  {
                    width: `${s.chapters.length * 100}vw`,
                    background: journeyBackground(p.palette, p.tone),
                    "--ac": p.accent,
                  } as CSSProperties
                }
              >
                {p.media && near && (
                  <Image className={styles.ambient} src={p.media} alt="" fill unoptimized />
                )}
                <SceneEffect effect={p.effect ?? "none"} seed={p.id} span={s.chapters.length} />
                {s.chapters.map((ch, ci) => {
                  const at = s.start + ci;
                  return (
                    <Panel key={ci} active={index === at} near={Math.abs(index - at) <= 1}>
                      <ChapterView project={p} chapter={ch} step={ci + 1} steps={s.chapters.length} onClose={() => onClose(pi)} />
                    </Panel>
                  );
                })}
              </section>
            );
          })}
        </div>

        {/* ===== fixo na tela ===== */}
        <div
          className={cx(
            styles.hud,
            leftTone === "light" && styles.leftLight,
            rightTone === "light" && styles.rightLight,
          )}
        >
          <button className={cx("btn gh", styles.back, styles.l)} onClick={() => onClose(pi)}>
            <i>○</i> Voltar
          </button>
          <div className={cx(styles.counter, styles.r)}>
            Projeto {pi + 1} de {projects.length}
          </div>

          <button
            className={cx(styles.arrow, styles.prev, styles.l)}
            onClick={() => move(-1)}
            aria-label="Anterior"
            disabled={index === 0}
          >
            ‹
          </button>
          <button
            className={cx(styles.arrow, styles.next, styles.r)}
            onClick={() => move(1)}
            aria-label="Próximo"
            disabled={index === total - 1}
          >
            ›
          </button>

          <div className={cx(styles.progress, styles.l)}>
            <div>
              <b>{seg.type === "bridge" ? seg.to.name : current.name}</b>
              <span>{label}</span>
            </div>
            {seg.type === "project" && (
              <div className={styles.dots}>
                {seg.chapters.map((_, i) => (
                  <i key={i} className={cx(seg.start + i === index && styles.on)} />
                ))}
              </div>
            )}
            <small className={styles.r}>← → para andar · Esc para voltar</small>
          </div>
        </div>
      </div>
    </div>
  );
}

function Panel({ active, near, children }: { active: boolean; near: boolean; children: ReactNode }) {
  return (
    <div className={cx(styles.panel, active && styles.active)} inert={!active}>
      {near ? children : null}
    </div>
  );
}

const reveal = (d: number) => ({ "--d": d }) as CSSProperties;

/** Conteúdo de cada capítulo. */
function ChapterView({
  project: p,
  chapter,
  step,
  steps,
  onClose,
}: {
  project: Project;
  chapter: Chapter;
  step: number;
  steps: number;
  onClose: () => void;
}) {
  const kicker = (
    <span className={cx(styles.kicker, styles.rv)} style={reveal(0)}>
      {String(step).padStart(2, "0")} / {String(steps).padStart(2, "0")} · {CHAPTER_NAMES[chapter.kind]}
    </span>
  );

  switch (chapter.kind) {
    case "cover":
      return (
        <div className={styles.cover}>
          <div>
            <div className={cx("meta", styles.rv)} style={reveal(0)}>
              <span className="dot" />
              <span>{p.kind}</span>
              <span className="pill">{p.status}</span>
              <span>{p.year}</span>
            </div>
            <h1 className={cx(styles.title, styles.rv)} style={reveal(1)}>
              {p.name}
            </h1>
            <p className={cx(styles.lead, styles.rv)} style={reveal(2)}>
              {p.desc}
            </p>
            <span className={cx(styles.swipe, styles.rv)} style={reveal(3)}>
              Passe para o lado <i>→</i>
            </span>
          </div>
          <div className={cx(styles.showcase, styles.rv)} style={reveal(2)}>
            {p.media ? (
              <BrowserFrame src={p.media} label={p.name} />
            ) : (
              <div className={styles.emblem}>
                <Icon name={p.icon} />
              </div>
            )}
          </div>
        </div>
      );

    case "story":
      return (
        <div className={styles.story}>
          {kicker}
          <p className={cx(styles.big, styles.rv)} style={reveal(1)}>
            {p.problem}
          </p>
        </div>
      );

    case "steps":
      return (
        <div className={styles.steps}>
          {kicker}
          <ol>
            {p.steps!.map((s, i) => (
              <li key={s.title} className={styles.rv} style={reveal(i + 1)}>
                <span className={styles.num}>{i + 1}</span>
                <b>{s.title}</b>
                <small>{s.text}</small>
              </li>
            ))}
          </ol>
        </div>
      );

    case "features":
      return (
        <div className={styles.features}>
          {kicker}
          <ul>
            {p.features!.map((f, i) => (
              <li key={f} className={styles.rv} style={reveal(i + 1)}>
                {f}
              </li>
            ))}
          </ul>
        </div>
      );

    case "media":
      return (
        <div className={styles.media}>
          {kicker}
          <div className={styles.rv} style={reveal(1)}>
            <BrowserFrame src={chapter.item.src} label={chapter.item.caption} />
          </div>
          <p className={styles.rv} style={reveal(2)}>
            {chapter.item.caption}
            <span>
              {chapter.n} de {chapter.total}
            </span>
          </p>
        </div>
      );

    case "role":
      return (
        <div className={styles.role}>
          {kicker}
          <div className={styles.cols}>
            {p.role && (
              <div className={styles.rv} style={reveal(1)}>
                <h3>Meu papel</h3>
                <p>{p.role}</p>
              </div>
            )}
            {p.learnings?.length ? (
              <div className={styles.rv} style={reveal(2)}>
                <h3>O que aprendi</h3>
                <ul>
                  {p.learnings.map((l) => (
                    <li key={l}>{l}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </div>
      );

    case "sheet": {
      const code = codeOf(p);
      return (
        <div className={styles.sheet}>
          {kicker}
          <h2 className={cx(styles.sheetTitle, styles.rv)} style={reveal(1)}>
            {p.name}
          </h2>
          <dl className={styles.stats}>
            <div className={styles.rv} style={reveal(2)}>
              <dt>Status</dt>
              <dd>{p.status}</dd>
              <span className={cx(styles.bar, p.status === "No ar" && styles.done)}>
                <i />
              </span>
            </div>
            <div className={styles.rv} style={reveal(3)}>
              <dt>Tipo</dt>
              <dd>{p.kind}</dd>
            </div>
            <div className={styles.rv} style={reveal(4)}>
              <dt>Ano</dt>
              <dd>{p.year}</dd>
            </div>
          </dl>
          <div className={cx(styles.chips, styles.rv)} style={reveal(5)}>
            {p.tags.map((t) => (
              <span className="chip" key={t}>
                {t}
              </span>
            ))}
          </div>
          <div className={cx("btns", styles.rv)} style={reveal(6)}>
            {p.demo && (
              <a className="btn pri" href={p.demo} target="_blank" rel="noopener">
                Ver ao vivo
              </a>
            )}
            {code && (
              <a className="btn gh" href={code} target="_blank" rel="noopener">
                Ver código
              </a>
            )}
            <button className="btn gh" onClick={onClose}>
              <i>○</i> Voltar aos projetos
            </button>
          </div>
        </div>
      );
    }
  }
}

/** Janela de navegador com o GIF/print do sistema rodando. */
function BrowserFrame({ src, label }: { src: string; label: string }) {
  return (
    <figure className={styles.frame}>
      <div className={styles.frameBar}>
        <i />
        <i />
        <i />
      </div>
      <div className={styles.frameBody}>
        <Image src={src} alt={label} fill unoptimized />
      </div>
    </figure>
  );
}
