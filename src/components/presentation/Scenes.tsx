"use client";

import { Fragment, useEffect, useMemo, useRef, type CSSProperties } from "react";
import { PRESENTATION } from "@/data/presentation";
import { CONTACT, PROFILE } from "@/data/profile";
import { PROJECTS } from "@/data/projects";
import { CAREER, TIER_COLORS, type Tier } from "@/data/trophies";
import { contributionGrid } from "@/lib/ascii/charts";
import { CELL_ASPECT, drawCube, type ShapeDrawer } from "@/lib/ascii/sample";
import { drawCap, drawPad } from "@/lib/ascii/shapes";
import { cx } from "@/lib/cx";
import type { GitHub } from "@/lib/live/types";
import { AsciiField, type Burst } from "../ascii/AsciiField";
import { Icon, type IconName } from "../Icon";
import styles from "./Presentation.module.css";

// ===== lista de cenas =====
// Cada cena tem um relógio próprio (`t`, em ms): o que aparece depende só dele, então pausar congela tudo.
// Para criar uma cena: uma linha em SCENES e um caso em SceneView.

/** Cena 1: quando a fala começa, ms por letra, pausa entre frases e o tempo parado no fim. */
const TEXT_AT = 1700;
const CHAR_MS = 36;
const LINE_GAP = 420;
const HOLD_MS = 2800;

function introTimeline() {
  let at = TEXT_AT;
  const starts = PRESENTATION.phrase.map((s) => {
    const start = at;
    at += s.length * CHAR_MS + LINE_GAP;
    return start;
  });
  return { starts, duration: at + HOLD_MS };
}
const INTRO = introTimeline();

/** O controle em caracteres aparece quando a palavra `padWord` termina de ser digitada. */
const PAD_LINE = PRESENTATION.padWord ? PRESENTATION.phrase.findIndex((s) => s.includes(PRESENTATION.padWord)) : -1;
const PAD_AT =
  PAD_LINE < 0
    ? Infinity
    : INTRO.starts[PAD_LINE] +
      (PRESENTATION.phrase[PAD_LINE].indexOf(PRESENTATION.padWord) + PRESENTATION.padWord.length) * CHAR_MS;

/** Cena 3: a linha do tempo começa a correr aqui e leva STEP_MS para chegar a cada parada. */
const LINE_AT = 1100;
const STEP_MS = 1400;
const STEPS = [
  ...PRESENTATION.experience.steps,
  { role: "Agora", place: PROFILE.work.title, period: "", text: PROFILE.work.text, project: "" },
];

export type SceneId = "intro" | "education" | "experience" | "work" | "end";

/** Cenas na ordem. `duration` infinita = espera a pessoa (a cena final). */
export const SCENES: { id: SceneId; label: string; duration: number }[] = [
  { id: "intro", label: "Quem sou", duration: INTRO.duration },
  { id: "education", label: "Formação", duration: 7000 },
  { id: "experience", label: "Experiência", duration: LINE_AT + STEP_MS * STEPS.length + 2600 },
  { id: "work", label: "Como eu trabalho", duration: 9500 },
  { id: "end", label: "Fim", duration: Infinity },
];

// ===== desenhos em caracteres =====

const cube: ShapeDrawer = (ctx, cols, rows) => drawCube(ctx, cols, rows, { size: 1 / 1.3 });

/** Desenha em unidades quadradas (círculos não saem achatados) e devolve a largura nessas unidades. */
function square(ctx: CanvasRenderingContext2D, cols: number) {
  ctx.setTransform(1 / CELL_ASPECT, 0, 0, 1, 0, 0);
  return cols * CELL_ASPECT;
}

/** Controle centrado na área (o desenho vai de -0,36 a 0,70 do tamanho na vertical). */
const padShape: ShapeDrawer = (ctx, cols, rows) => {
  const w = square(ctx, cols);
  const s = Math.min(w / 1.75, rows / 1.15);
  drawPad(ctx, w / 2, rows / 2 - 0.17 * s, s);
};

/** Capelo centrado na área (vai de -0,3 a 0,72 do tamanho na vertical). */
const capShape: ShapeDrawer = (ctx, cols, rows) => {
  const w = square(ctx, cols);
  const s = Math.min(w / 1.8, rows / 1.1);
  drawCap(ctx, w / 2, rows / 2 - 0.21 * s, s);
};

// ===== ajudantes =====

/** Quantas letras de uma frase já foram digitadas no instante `t`. */
const typed = (t: number, start: number, length: number) =>
  Math.max(0, Math.min(length, Math.floor((t - start) / CHAR_MS)));

/** Entra subindo quando o relógio da cena passa de `at`. */
const rise = (t: number, at: number) => cx(styles.rise, t >= at && styles.in);

/** Número que conta de 0 até `value` em `ms`, a partir de `at` (com freada no fim). */
function countUp(value: number, t: number, at: number, ms = 1000) {
  const p = Math.max(0, Math.min(1, (t - at) / ms));
  return Math.round(value * (1 - (1 - p) ** 3));
}

const num = (n: number) => n.toLocaleString("pt-BR");

const TIER_NAMES: Record<Tier, string> = { bronze: "Bronze", prata: "Prata", ouro: "Ouro", platina: "Platina" };

const LINKS: { label: string; href: string; icon: IconName }[] = (
  [
    { label: "E-mail", href: CONTACT.email ? `mailto:${CONTACT.email}` : "", icon: "mail" },
    { label: "GitHub", href: CONTACT.github, icon: "code" },
    { label: "LinkedIn", href: CONTACT.linkedin, icon: "linkedin" },
    { label: "Instagram", href: CONTACT.instagram, icon: "instagram" },
  ] as const
).filter((l) => l.href);

// ===== cenas =====

type SceneViewProps = {
  id: SceneId;
  /** Número da cena na barra ("01", "02"...). */
  num: string;
  /** Relógio da cena (ms). Infinity = tudo pronto (movimento reduzido). */
  t: number;
  /** Saindo da cena: a onda que desfaz os caracteres. */
  burst: Burst | null;
  paused: boolean;
  github: GitHub | null;
  onClose: () => void;
  onReplay: () => void;
};

export function SceneView(props: SceneViewProps) {
  switch (props.id) {
    case "intro":
      return <IntroScene {...props} />;
    case "education":
      return <EducationScene {...props} />;
    case "experience":
      return <ExperienceScene {...props} />;
    case "work":
      return <WorkScene {...props} />;
    case "end":
      return <EndScene {...props} />;
  }
}

/** Cena 1 — Quem sou: cubo em caracteres, nome e a fala digitada (com o controle em "fã de jogos"). */
function IntroScene({ num: n, t, burst, paused }: SceneViewProps) {
  const { phrase, video } = PRESENTATION;
  // Linha com o cursor: a última que já começou a ser digitada.
  let current = -1;
  INTRO.starts.forEach((s, i) => {
    if (t >= s) current = i;
  });

  return (
    <div className={styles.intro}>
      <div className={styles.art} data-burst>
        {video ? (
          <IntroVideo src={video} paused={paused} />
        ) : (
          <AsciiField className={styles.field} shape={cube} cell={8} decode={1300} radius={130} force={18} burst={burst} />
        )}
      </div>

      <div className={cx(styles.copy, styles.fade)}>
        <p className={cx(styles.kicker, rise(t, 300))}>{n} · Quem sou</p>
        <h1 className={cx(styles.name, rise(t, 600))}>{PROFILE.name}</h1>
        <p className={cx(styles.role, rise(t, 900))}>
          {PROFILE.role} · {PROFILE.city}
        </p>

        <p className="sr-only">{phrase.join(" ")}</p>
        <div className={styles.lines} aria-hidden>
          {phrase.map((s, i) => {
            const k = typed(t, INTRO.starts[i], s.length);
            return (
              <Fragment key={i}>
                <p className={styles.line}>
                  {s.slice(0, k)}
                  {i === current && <i className={styles.caret} />}
                  <span className={styles.ghost}>{s.slice(k)}</span>
                </p>
                {i === PAD_LINE && (
                  <div className={styles.pad}>
                    {t >= PAD_AT && (
                      <AsciiField className={styles.padField} shape={padShape} cell={6} decode={700} radius={60} force={6} burst={burst} />
                    )}
                  </div>
                )}
              </Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/** Vídeo opcional da cena 1 (o Mateus grava quando puder): acompanha a pausa do player. */
function IntroVideo({ src, paused }: { src: string; paused: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (paused) v.pause();
    else v.play().catch(() => {});
  }, [paused]);
  return <video ref={ref} className={styles.video} src={src} playsInline preload="auto" />;
}

/** Cena 2 — Formação: capelo em caracteres, o curso e os troféus da carreira (como troféus de console). */
function EducationScene({ num: n, t, burst }: SceneViewProps) {
  const { school, trophies } = PRESENTATION.education;
  const cards = trophies.map((title) => CAREER.find((c) => c.title === title)).filter((c) => c !== undefined);

  return (
    <div className={styles.intro}>
      <div className={cx(styles.art, styles.capArt)} data-burst>
        <AsciiField className={styles.field} shape={capShape} cell={8} decode={1100} radius={130} force={18} burst={burst} />
      </div>

      <div className={cx(styles.copy, styles.fade)}>
        <p className={cx(styles.kicker, rise(t, 300))}>{n} · Formação</p>
        <h2 className={cx(styles.title, rise(t, 600))}>{PROFILE.education}</h2>
        <p className={cx(styles.role, rise(t, 1000))}>
          {school} · formado em {PROFILE.graduation.toLowerCase()}
        </p>

        <div className={styles.trophies}>
          {cards.map((c, i) => (
            <div
              key={c.title}
              className={cx(styles.trophy, rise(t, 1900 + i * 1300))}
              style={{ "--tc": TIER_COLORS[c.tier] } as CSSProperties}
            >
              <span className="ti">
                <Icon name="cup" />
              </span>
              <span>
                <small>Troféu {TIER_NAMES[c.tier]}</small>
                <b>{c.title}</b>
                <span>{c.text}</span>
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Cena 3 — Experiência: linha do tempo que corre e acende cada parada (a última é o trabalho atual). */
function ExperienceScene({ num: n, t }: SceneViewProps) {
  const total = STEP_MS * STEPS.length;
  const p = Math.max(0, Math.min(1, (t - LINE_AT) / total));

  return (
    <div className={cx(styles.experience, styles.fade)}>
      <p className={cx(styles.kicker, rise(t, 300))}>{n} · Experiência</p>
      <h2 className={cx(styles.title, rise(t, 600))}>{PRESENTATION.experience.title}</h2>

      <ol className={styles.timeline} style={{ "--p": p } as CSSProperties}>
        {STEPS.map((s, i) => {
          const on = p >= (i + 0.5) / STEPS.length;
          const color = PROJECTS.find((x) => x.id === s.project)?.brand?.primary ?? "var(--blue)";
          return (
            <li
              key={i}
              className={cx(styles.stop, on && styles.lit, i === STEPS.length - 1 && styles.now)}
              style={{ "--dc": color } as CSSProperties}
            >
              <i className={styles.dot} aria-hidden />
              <small>{s.role}</small>
              <b>{s.place}</b>
              {s.period && <em>{s.period}</em>}
              {s.text && <span>{s.text}</span>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Cena 5 — Como eu trabalho: o calendário do ano em caracteres e os números do GitHub, ao vivo. */
function WorkScene({ num: n, t, burst, github }: SceneViewProps) {
  const days = github?.calendar?.days;
  const grid = useMemo(() => (days?.length ? contributionGrid(days) : null), [days]);

  const stats: { value: number; label: string }[] = [];
  if (github) {
    const { calendar, activity, private: priv } = github;
    const week = activity.reduce((sum, r) => sum + r.commitsInWindow, 0) + (priv?.inWindow ?? 0);
    const repos = activity.filter((r) => r.commitsInWindow > 0).length;
    if (calendar) stats.push({ value: calendar.total, label: "contribuições no último ano" });
    if (week > 0) stats.push({ value: week, label: "contribuições nos últimos 7 dias" });
    if (repos > 0) stats.push({ value: repos, label: repos === 1 ? "repositório ativo na semana" : "repositórios ativos na semana" });
    if (calendar && calendar.streak > 1) stats.push({ value: calendar.streak, label: "dias seguidos com contribuição" });
  }
  const languages = github?.languages.slice(0, 4).map((l) => l.name) ?? [];

  return (
    <div className={styles.work}>
      <div className={styles.fade}>
        <p className={cx(styles.kicker, rise(t, 300))}>{n} · Como eu trabalho</p>
        <h2 className={cx(styles.title, rise(t, 600))}>{github ? PRESENTATION.work.title : "Ferramentas do dia a dia"}</h2>
        {github && <p className={cx(styles.role, rise(t, 900))}>{PRESENTATION.work.text}</p>}
      </div>

      {grid && (
        <div className={styles.calendar} data-burst>
          <AsciiField className={styles.padField} shape={grid} rows={7} decode={1400} radius={90} force={8} burst={burst} />
        </div>
      )}

      <div className={styles.fade}>
        {stats.length > 0 && (
          <dl className={styles.stats}>
            {stats.map((s, i) => (
              <div key={s.label} className={rise(t, 1500 + i * 250)}>
                <dt>{s.label}</dt>
                <dd>{num(countUp(s.value, t, 1500 + i * 250))}</dd>
              </div>
            ))}
          </dl>
        )}
        <div className={cx(styles.chips, rise(t, 3400))}>
          {languages.length > 0 && (
            <span>
              <small>Linguagens</small>
              {languages.map((l) => (
                <b key={l} className="chip">
                  {l}
                </b>
              ))}
            </span>
          )}
          <span>
            <small>Ferramentas</small>
            {PROFILE.tools.map((l) => (
              <b key={l} className="chip">
                {l}
              </b>
            ))}
          </span>
        </div>
      </div>
    </div>
  );
}

/** Cena final — fica parada esperando a pessoa: explorar o portfólio, currículo, contatos, ver de novo. */
function EndScene({ burst, onClose, onReplay }: SceneViewProps) {
  const { end, resume } = PRESENTATION;
  return (
    <div className={styles.end}>
      <div className={styles.endCube} data-burst>
        <AsciiField className={styles.field} shape={cube} cell={6} decode={900} radius={90} force={12} burst={burst} />
      </div>
      <div className={styles.fade}>
        <p className={styles.kicker}>Fim</p>
        <h2 className={styles.endTitle}>{end.title}</h2>
        <p className={styles.endText}>{end.text}</p>
        <div className={cx("btns", styles.endBtns)}>
          <button className="btn pri" data-end onClick={onClose}>
            Explorar o portfólio
          </button>
          {resume && (
            <a className="btn gh" data-end href={resume} download>
              <Icon name="file" className={styles.btnIcon} /> Baixar currículo
            </a>
          )}
          <button className="btn gh" data-end onClick={onReplay}>
            Ver de novo
          </button>
        </div>
        {LINKS.length > 0 && (
          <div className={styles.links}>
            {LINKS.map((l) => (
              <a key={l.label} className={styles.link} data-end href={l.href} target="_blank" rel="noopener" aria-label={l.label} title={l.label}>
                <Icon name={l.icon} />
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
