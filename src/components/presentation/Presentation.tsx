"use client";

import {
  useEffect,
  useEffectEvent,
  useImperativeHandle,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from "react";
import { cx } from "@/lib/cx";
import type { GitHub } from "@/lib/live/types";
import { isReduced } from "@/lib/motion";
import { sfx } from "@/lib/sound";
import { unlock } from "@/lib/unlock";
import type { Burst } from "../ascii/AsciiField";
import { Icon } from "../Icon";
import { SCENES, SceneView } from "./Scenes";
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
  /** Dados do GitHub (cena "Como eu trabalho"); null = cena só com as ferramentas. */
  github: GitHub | null;
  /** Sai da apresentação (botão "Explorar o portfólio" ou Esc na cena final). */
  onClose: () => void;
};

/** Saída de uma cena: a onda desfaz os caracteres e o texto some com desfoque. */
const LEAVE_MS = 450;
/** A barra de controles some depois deste tempo sem mexer em nada. */
const BAR_IDLE = 2500;
const END = SCENES.length - 1;

const two = (n: number) => String(n).padStart(2, "0");

/**
 * Modo espectador: uma apresentação do Mateus que passa sozinha, como o "modo demonstração" de um
 * console. Cenas com tempo (a fala é digitada conforme o relógio da cena, então pausar congela tudo),
 * saída com a onda desfazendo os caracteres e entrada com a decodificação. Controles de player
 * embaixo (somem parados). Movimento reduzido: páginas paradas com "Próxima".
 */
export function Presentation({ controls, github, onClose }: PresentationProps) {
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
        <SceneView
          id={scene.id}
          num={two(index + 1)}
          t={reduced ? Infinity : t}
          burst={burst}
          paused={paused}
          github={github}
          onClose={onClose}
          onReplay={() => go(0)}
        />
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

