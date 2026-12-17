"use client";

import {
  Fragment,
  useEffect,
  useEffectEvent,
  useImperativeHandle,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from "react";
import { PRESENTATION } from "@/data/presentation";
import { CONTACT, PROFILE } from "@/data/profile";
import { CELL_ASPECT, drawCube, type ShapeDrawer } from "@/lib/ascii/sample";
import { drawPad } from "@/lib/ascii/shapes";
import { cx } from "@/lib/cx";
import { isReduced } from "@/lib/motion";
import { sfx } from "@/lib/sound";
import { unlock } from "@/lib/unlock";
import { AsciiField, type Burst } from "../ascii/AsciiField";
import { Icon, type IconName } from "../Icon";
import styles from "./Presentation.module.css";

/** O que o Console manda para o player (teclado e controle passam pelo Console). */
export type PresentationControls = {
  /** ✕ / Espaço: pausa e continua (na cena final, aperta o botão em foco). */
  ok: () => void;
  /** L1/R1 e setas: cena anterior ou próxima. */
  step: (dir: -1 | 1) => void;
  /** Setas na cena final: troca o botão em foco. Devolve false fora dela. */
  move: (dir: -1 | 1) => boolean;
  /** Esc / ○: pula para o fim; na cena final, sai para o portfólio. */
  back: () => void;
};

type PresentationProps = {
  controls: RefObject<PresentationControls | null>;
  /** Sai da apresentação (botão "Explorar o portfólio" ou Esc na cena final). */
  onClose: () => void;
};

// ===== linha do tempo =====

/** Cena "Quem sou": quando a fala começa, ms por letra, pausa entre frases e o tempo parado no fim. */
const TEXT_AT = 1700;
const CHAR_MS = 36;
const LINE_GAP = 420;
const HOLD_MS = 2800;
/** Saída de uma cena: a onda desfaz os caracteres e o texto some com desfoque. */
const LEAVE_MS = 450;
/** A barra de controles some depois deste tempo sem mexer em nada. */
const BAR_IDLE = 2500;

/** Quando cada frase começa a ser digitada e quanto dura a cena. */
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

type SceneId = "intro" | "end";
/** Cenas na ordem. `duration` infinita = espera a pessoa (a cena final). */
const SCENES: { id: SceneId; label: string; duration: number }[] = [
  { id: "intro", label: "Quem sou", duration: INTRO.duration },
  { id: "end", label: "Fim", duration: Infinity },
];
const END = SCENES.length - 1;

/** Quantas letras de uma frase já foram digitadas no instante `t`. */
const typed = (t: number, start: number, length: number) =>
  Math.max(0, Math.min(length, Math.floor((t - start) / CHAR_MS)));

// ===== desenhos em caracteres =====

const introCube: ShapeDrawer = (ctx, cols, rows) => drawCube(ctx, cols, rows, { size: 1 / 1.3 });
const endCube: ShapeDrawer = (ctx, cols, rows) => drawCube(ctx, cols, rows, { size: 1 / 1.3 });
/** Controle centrado na área (o desenho vai de -0,36 a 0,70 do tamanho na vertical). */
const padShape: ShapeDrawer = (ctx, cols, rows) => {
  ctx.setTransform(1 / CELL_ASPECT, 0, 0, 1, 0, 0);
  const w = cols * CELL_ASPECT;
  const s = Math.min(w / 1.75, rows / 1.15);
  drawPad(ctx, w / 2, rows / 2 - 0.17 * s, s);
};

const LINKS: { label: string; href: string; icon: IconName }[] = (
  [
    { label: "E-mail", href: CONTACT.email ? `mailto:${CONTACT.email}` : "", icon: "mail" },
    { label: "GitHub", href: CONTACT.github, icon: "code" },
    { label: "LinkedIn", href: CONTACT.linkedin, icon: "linkedin" },
    { label: "Instagram", href: CONTACT.instagram, icon: "instagram" },
  ] as const
).filter((l) => l.href);

const two = (n: number) => String(n).padStart(2, "0");

/**
 * Modo espectador: uma apresentação do Mateus que passa sozinha, como o "modo demonstração" de um
 * console. Cenas com tempo (a fala é digitada conforme o relógio da cena, então pausar congela tudo),
 * saída com a onda desfazendo os caracteres e entrada com a decodificação. Controles de player
 * embaixo (somem parados). Movimento reduzido: páginas paradas com "Próxima".
 */
export function Presentation({ controls, onClose }: PresentationProps) {
  const [reduced] = useState(isReduced);
  const [index, setIndex] = useState(0);
  /** Relógio da cena atual (ms), atualizado ~30 vezes por segundo. */
  const [t, setT] = useState(0);
  const [paused, setPaused] = useState(false);
  const [idle, setIdle] = useState(false);
  /** Saindo da cena: a onda parte do centro do desenho em caracteres. */
  const [leaving, setLeaving] = useState<{ burst: Burst | null } | null>(null);

  const rootRef = useRef<HTMLElement>(null);
  const elapsed = useRef(0);
  const shown = useRef(0);
  const switching = useRef(false);
  const leaveTimer = useRef(0);
  const idleTimer = useRef(0);

  const scene = SCENES[index];
  const atEnd = index === END;

  /** Mostra a barra de controles e recomeça a contagem para escondê-la. */
  function poke() {
    setIdle(false);
    window.clearTimeout(idleTimer.current);
    idleTimer.current = window.setTimeout(() => setIdle(true), BAR_IDLE);
  }

  function commit(i: number, earn: boolean) {
    switching.current = false;
    elapsed.current = 0;
    shown.current = 0;
    setIndex(i);
    setT(0);
    setLeaving(null);
    if (i !== END) return;
    if (earn) unlock("cinema");
    requestAnimationFrame(() =>
      rootRef.current?.querySelector<HTMLElement>("[data-end]")?.focus({ preventScroll: true }),
    );
  }

  /**
   * Vai para a cena `i`. `natural` = chegou pelo fim do tempo (ou "Próxima" no movimento reduzido):
   * só assim chegar ao fim vale o troféu.
   */
  function go(i: number, natural = false) {
    i = Math.max(0, Math.min(END, i));
    if (i === index || switching.current) return;
    poke();
    const earn = natural && i === END;
    if (reduced) {
      commit(i, earn);
      return;
    }
    const el = rootRef.current?.querySelector("[data-burst]");
    const r = el?.getBoundingClientRect();
    switching.current = true;
    setLeaving({ burst: r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null });
    leaveTimer.current = window.setTimeout(() => commit(i, earn), LEAVE_MS);
    sfx.move();
  }

  function togglePause() {
    poke();
    setPaused((p) => !p);
  }

  useImperativeHandle(controls, () => ({
    ok() {
      poke();
      if (atEnd) {
        const items = [...(rootRef.current?.querySelectorAll<HTMLElement>("[data-end]") ?? [])];
        (items.find((b) => b === document.activeElement) ?? items[0])?.click();
      } else if (reduced) go(index + 1, true);
      else togglePause();
    },
    step(dir) {
      go(index + dir, reduced && dir > 0);
    },
    move(dir) {
      if (!atEnd) return false;
      poke();
      const items = [...(rootRef.current?.querySelectorAll<HTMLElement>("[data-end]") ?? [])];
      if (!items.length) return true;
      const cur = items.indexOf(document.activeElement as HTMLElement);
      const next = cur < 0 ? 0 : Math.max(0, Math.min(items.length - 1, cur + dir));
      items[next].focus({ preventScroll: true });
      sfx.move();
      return true;
    },
    back() {
      if (atEnd) onClose();
      else go(END);
    },
  }));

  // ===== relógio da cena =====
  const tick = useEffectEvent((dt: number) => {
    elapsed.current += dt;
    if (elapsed.current >= scene.duration) {
      go(index + 1, true);
      return;
    }
    if (elapsed.current - shown.current >= 33) {
      shown.current = elapsed.current;
      setT(elapsed.current);
    }
  });

  const timed = !paused && !reduced && !leaving && Number.isFinite(scene.duration);
  useEffect(() => {
    if (!timed) return;
    let raf = 0;
    let last = performance.now();
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(100, now - last); // aba escondida não "pula" a cena
      last = now;
      tick(dt);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [timed, index]);

  // ===== barra que some, pausa com a aba escondida, foco inicial =====
  const onActivity = useEffectEvent(poke);
  const onVisibility = useEffectEvent(() => {
    if (document.hidden && !reduced) setPaused(true);
  });

  useEffect(() => {
    idleTimer.current = window.setTimeout(() => setIdle(true), BAR_IDLE);
    const focus = window.setTimeout(() => rootRef.current?.focus({ preventScroll: true }), 60);
    const activity = () => onActivity();
    const visibility = () => onVisibility();
    window.addEventListener("pointermove", activity);
    window.addEventListener("pointerdown", activity);
    window.addEventListener("keydown", activity);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      window.clearTimeout(idleTimer.current);
      window.clearTimeout(leaveTimer.current);
      window.clearTimeout(focus);
      window.removeEventListener("pointermove", activity);
      window.removeEventListener("pointerdown", activity);
      window.removeEventListener("keydown", activity);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);

  /** Quanto de cada segmento da barra de progresso está cheio (0–1). */
  const progress = (i: number) => {
    if (i < index) return 1;
    if (i > index) return 0;
    if (reduced || !Number.isFinite(scene.duration)) return 1;
    return Math.min(1, t / scene.duration);
  };

  const burst = leaving?.burst ?? null;
  const barHidden = idle && !paused && !atEnd && !reduced;

  return (
    <section
      ref={rootRef}
      tabIndex={-1}
      className={cx(styles.show, barHidden && styles.idle)}
      aria-label="Apresentação do Mateus"
    >
      <div key={index} className={cx(styles.scene, leaving && styles.leaving)} role="group" aria-label={scene.label}>
        {scene.id === "intro" ? (
          <IntroScene t={reduced ? Infinity : t} burst={burst} paused={paused} />
        ) : (
          <EndScene burst={burst} onClose={onClose} onReplay={() => go(0)} />
        )}
      </div>

      {paused && (
        <div className={styles.pausedTag} aria-live="polite">
          <Icon name="pause" /> Pausado
        </div>
      )}

      <div className={styles.bar}>
        <div className={styles.ctls}>
          {!reduced && (
            <button
              className={styles.ctl}
              onClick={togglePause}
              disabled={atEnd}
              aria-label={paused ? "Continuar" : "Pausar"}
              title={paused ? "Continuar (Espaço)" : "Pausar (Espaço)"}
            >
              <Icon name={paused ? "play" : "pause"} />
            </button>
          )}
          <button
            className={styles.ctl}
            onClick={() => go(index - 1)}
            disabled={index === 0}
            aria-label="Cena anterior"
            title="Cena anterior (←)"
          >
            <Icon name="prev" />
          </button>
          {reduced ? (
            <button className={cx("btn", "pri", styles.nextText)} onClick={() => go(index + 1, true)} disabled={atEnd}>
              Próxima
            </button>
          ) : (
            <button
              className={styles.ctl}
              onClick={() => go(index + 1)}
              disabled={atEnd}
              aria-label="Próxima cena"
              title="Próxima cena (→)"
            >
              <Icon name="next" />
            </button>
          )}
        </div>

        <div className={styles.track}>
          <div className={styles.label}>
            <b>{two(index + 1)}</b> {scene.label}
          </div>
          <div className={styles.segments}>
            {SCENES.map((s, i) => (
              <button
                key={s.id}
                className={styles.seg}
                onClick={() => go(i)}
                aria-label={`Ir para a cena ${two(i + 1)}: ${s.label}`}
                aria-current={i === index ? "step" : undefined}
              >
                <i style={{ "--p": progress(i) } as CSSProperties} />
              </button>
            ))}
          </div>
        </div>

        {!atEnd && (
          <button className={styles.skip} onClick={() => go(END)}>
            Pular para o fim <kbd>Esc</kbd>
          </button>
        )}
      </div>
    </section>
  );
}

// ===== cenas =====

type SceneProps = { burst: Burst | null };

/** Cena 1 — Quem sou: cubo em caracteres, nome e a fala digitada (com o controle em "fã de jogos"). */
function IntroScene({ t, burst, paused }: SceneProps & { t: number; paused: boolean }) {
  const { phrase, video } = PRESENTATION;
  // Linha com o cursor: a última que já começou a ser digitada.
  let current = -1;
  INTRO.starts.forEach((s, i) => {
    if (t >= s) current = i;
  });

  return (
    <div className={styles.intro}>
      <div className={styles.cube} data-burst>
        {video ? (
          <IntroVideo src={video} paused={paused} />
        ) : (
          <AsciiField className={styles.field} shape={introCube} cell={8} decode={1300} radius={130} force={18} burst={burst} />
        )}
      </div>

      <div className={cx(styles.copy, styles.fade)}>
        <p className={cx(styles.kicker, styles.rise, t >= 300 && styles.in)}>01 · Quem sou</p>
        <h1 className={cx(styles.name, styles.rise, t >= 600 && styles.in)}>{PROFILE.name}</h1>
        <p className={cx(styles.role, styles.rise, t >= 900 && styles.in)}>
          {PROFILE.role} · {PROFILE.city}
        </p>

        <p className="sr-only">{phrase.join(" ")}</p>
        <div className={styles.lines} aria-hidden>
          {phrase.map((s, i) => {
            const n = typed(t, INTRO.starts[i], s.length);
            return (
              <Fragment key={i}>
                <p className={styles.line}>
                  {s.slice(0, n)}
                  {i === current && <i className={styles.caret} />}
                  <span className={styles.ghost}>{s.slice(n)}</span>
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

/** Cena final — fica parada esperando a pessoa: explorar o portfólio, currículo, contatos, ver de novo. */
function EndScene({ burst, onClose, onReplay }: SceneProps & { onClose: () => void; onReplay: () => void }) {
  const { end, resume } = PRESENTATION;
  return (
    <div className={styles.end}>
      <div className={styles.endCube} data-burst>
        <AsciiField className={styles.field} shape={endCube} cell={6} decode={900} radius={90} force={12} burst={burst} />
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
