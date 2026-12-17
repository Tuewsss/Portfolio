"use client";

import Image from "next/image";
import {
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type Ref,
} from "react";
import type { Project } from "@/data/projects";
import { SCENES } from "@/data/themes";
import { cx } from "@/lib/cx";
import { isReduced, wait } from "@/lib/motion";
import { sfx } from "@/lib/sound";
import { brandVars, journeyBackground } from "@/lib/theme";
import { codeLink } from "../home/ProjectsView";
import { Logo } from "../Logo";
import { ProjectMark } from "../ProjectMark";
import { buildJourney, CHAPTER_NAMES, type Chapter } from "./chapters";
import { Folders } from "./Folders";
import { SceneEffect } from "./SceneEffect";
import styles from "./ProjectJourney.module.css";

/** O que o Console pode mandar a página fazer (teclado e controle). */
export type JourneyControls = {
  /** Pula para o começo do projeto anterior (-1) ou do próximo (1). */
  jump: (dir: -1 | 1) => void;
  /** Desliza até o próximo capítulo (no capítulo das pastas, abre/fecha a pasta em foco). */
  next: () => void;
  /** ↑ ↓: troca a pasta em foco. Devolve false se não há pastas na tela. */
  pick: (dir: -1 | 1) => boolean;
  /** Fecha a página, voltando para o projeto em que a pessoa parou. */
  close: () => void;
};

type ProjectJourneyProps = {
  /** Projetos na ordem da viagem (sem o secreto). */
  projects: Project[];
  /** Índice do projeto em que a viagem começa. */
  start: number;
  /** Posição do tile clicado: a cor do projeto se espalha a partir dele. */
  from: DOMRect;
  controls?: Ref<JourneyControls>;
  /** Fechou; informa em qual projeto a pessoa parou. */
  onClose: (projectIndex: number) => void;
};

// ===== sensação da "câmera" =====
/** Velocidade máxima segurando ← → ou o analógico, em telas por segundo (calma, para analisar). */
const SPEED = 0.42;
/** Quão rápido a velocidade chega ao máximo / volta a zero (maior = mais seco). */
const ACCEL = 5;
/** Suavidade da câmera seguindo o alvo (menor = mais "flutuante"). */
const FOLLOW = 4.5;
/** Zona morta do analógico. */
const DEADZONE = 0.15;

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/**
 * Página do projeto: a tela fica fixa e a história corre para o lado, livre, como mover a câmera
 * com o analógico. Os capítulos vão aparecendo conforme chegam na tela; no fim de cada projeto,
 * um degradê leva às cores do próximo.
 */
export function ProjectJourney({ projects, start, from, controls, onClose }: ProjectJourneyProps) {
  const { segments, owner, total } = useMemo(() => buildJourney(projects), [projects]);
  const startAt = segments.find((s) => s.type === "project" && s.pi === start)?.start ?? 0;
  const projectStarts = useMemo(
    () => segments.flatMap((s) => (s.type === "project" ? [s.start] : [])),
    [segments],
  );

  // Tela mais próxima do centro (só muda quando cruza a metade: atualiza a interface fixa).
  const [index, setIndex] = useState(startAt);
  // 0: no tile · 1: a cor toma a tela · 2: logos · 3: página
  const [phase, setPhase] = useState(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLElement>(null);
  /** Pasta aberta no "Como funciona" (chave: projeto + índice). */
  const [folder, setFolder] = useState<string | null>(null);

  /** Estado da câmera (fora do React: muda a cada quadro). Posições em "telas" (1 = 100vw). */
  const cam = useRef({
    x: startAt,
    target: startAt,
    vel: 0,
    keys: 0,
    hold: 0,
    idx: startAt,
    drag: null as null | { x0: number; t0: number; lastX: number; lastT: number; v: number },
  });

  const max = total - 1;
  const glideTo = (pos: number) => {
    cam.current.target = clamp(pos, 0, max);
  };

  /** Botões das pastas do capítulo parado na tela (vazio se a câmera está andando ou não há pastas). */
  const visibleFolders = () => {
    const c = cam.current;
    if (Math.abs(c.target - c.idx) > 0.3) return [];
    return [...(stageRef.current?.querySelectorAll<HTMLElement>(`[data-at="${c.idx}"] [data-folder]`) ?? [])];
  };

  useImperativeHandle(controls, () => ({
    jump: controlsJump,
    next: () => {
      // Pastas na tela: ✕ abre/fecha a pasta em foco (ou a aberta, ou a primeira). Para seguir, segura →.
      const list = visibleFolders();
      if (list.length) {
        const openEl = list.find((b) => b.getAttribute("aria-expanded") === "true");
        const el = list.find((b) => b === document.activeElement) ?? openEl ?? list[0];
        el.focus({ preventScroll: true });
        el.click();
        return;
      }
      glideTo(Math.floor(cam.current.target + 0.5) + 1);
      sfx.move();
    },
    pick: (dir) => {
      const list = visibleFolders();
      if (!list.length) return false;
      const cur = list.indexOf(document.activeElement as HTMLElement);
      const from = cur >= 0 ? cur : list.findIndex((b) => b.getAttribute("aria-expanded") === "true");
      const el = list[from < 0 ? 0 : clamp(from + dir, 0, list.length - 1)];
      el.focus({ preventScroll: true });
      // Com uma pasta aberta, trocar já abre a outra (folhear rápido pelo controle).
      if (folder && el.getAttribute("aria-expanded") !== "true") el.click();
      else sfx.move();
      return true;
    },
    // Esc / ○ fecha primeiro a pasta aberta e só depois a página.
    close: () => {
      if (folder) {
        setFolder(null);
        sfx.back();
      } else onClose(owner[cam.current.idx]);
    },
  }));

  // Abertura: ondas de cor saem do tile → logos (a minha e a do projeto) → página aparece.
  useEffect(() => {
    const go = (n: number) => setPhase((x) => Math.max(x, n));
    let raf = requestAnimationFrame(() => {
      raf = requestAnimationFrame(() => go(1));
    });
    const a = window.setTimeout(() => go(2), wait(850));
    const b = window.setTimeout(() => {
      go(3);
      stageRef.current?.focus({ preventScroll: true });
    }, wait(2700));
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(a);
      window.clearTimeout(b);
    };
  }, []);

  // Teclado: segurar ← → anda (o Console cuida do resto: Esc, L1/R1, Enter).
  useEffect(() => {
    const held = new Set<string>();
    const update = () => {
      cam.current.keys = (held.has("ArrowRight") ? 1 : 0) - (held.has("ArrowLeft") ? 1 : 0);
    };
    const down = (e: KeyboardEvent) => {
      if (/INPUT|TEXTAREA/.test((e.target as HTMLElement).tagName)) return;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        held.add(e.key);
        update();
      }
    };
    const up = (e: KeyboardEvent) => {
      held.delete(e.key);
      update();
    };
    const reset = () => {
      held.clear();
      update();
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", reset);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", reset);
    };
  }, []);

  // O "motor" da câmera: um quadro por vez.
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      const c = cam.current;

      // Controle: analógico (direito ou esquerdo) proporcional, direcional no máximo.
      let stick = 0;
      const pad = navigator.getGamepads?.().find(Boolean);
      if (pad) {
        const rx = pad.axes[2] ?? 0;
        const lx = pad.axes[0] ?? 0;
        const ax = Math.abs(rx) > Math.abs(lx) ? rx : lx;
        if (Math.abs(ax) > DEADZONE) stick = Math.sign(ax) * ((Math.abs(ax) - DEADZONE) / (1 - DEADZONE)) ** 2;
        if (pad.buttons[14]?.pressed) stick = -1;
        if (pad.buttons[15]?.pressed) stick = 1;
      }

      const drive = clamp(c.keys + c.hold + stick, -1, 1);
      c.vel += (drive * SPEED - c.vel) * (1 - Math.exp(-dt * ACCEL));
      if (!c.drag) c.target += c.vel * dt;

      // Limites com um leve elástico nas pontas.
      const inside = clamp(c.target, 0, max);
      if (!c.drag && Math.abs(c.vel) < 0.01) c.target += (inside - c.target) * (1 - Math.exp(-dt * 8));
      else c.target = clamp(c.target, -0.05, max + 0.05);

      c.x = isReduced() ? c.target : c.x + (c.target - c.x) * (1 - Math.exp(-dt * FOLLOW));

      const track = trackRef.current;
      if (track) {
        track.style.transform = `translate3d(${-c.x * 100}vw, 0, 0)`;
        track.style.setProperty("--x", String(c.x * 100));
      }

      const idx = clamp(Math.round(c.x), 0, max);
      if (idx !== c.idx) {
        c.idx = idx;
        setIndex(idx);
        setFolder(null); // saiu do capítulo: a pasta aberta fecha
      }

      // Barra de progresso do projeto atual.
      const seg = segments.find((s) => s.type === "project" && s.pi === owner[idx]);
      if (seg && seg.type === "project" && barRef.current) {
        const span = Math.max(1, seg.chapters.length - 1);
        barRef.current.style.width = `${clamp((c.x - seg.start) / span, 0, 1) * 100}%`;
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [segments, owner, max]);

  // Os textos aparecem conforme entram na tela (e somem ao sair, para reaparecer na volta).
  const ready = phase >= 3;
  useEffect(() => {
    const stage = stageRef.current;
    if (!ready || !stage) return;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.target.classList.toggle(styles.in, e.isIntersecting)),
      { rootMargin: "0px -8% 0px -8%", threshold: 0.12 },
    );
    stage.querySelectorAll(`.${styles.rv}`).forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [ready, segments]);

  // ===== gestos =====
  const onWheel = (e: React.WheelEvent) => {
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    const px = e.deltaMode === 1 ? d * 40 : d;
    const c = cam.current;
    c.target = clamp(c.target + (px / window.innerWidth) * 0.85, -0.05, max + 0.05);
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as Element).closest("button,a")) return;
    const c = cam.current;
    c.drag = { x0: e.clientX, t0: c.target, lastX: e.clientX, lastT: e.timeStamp, v: 0 };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = cam.current.drag;
    if (!d) return;
    const w = window.innerWidth;
    cam.current.target = clamp(d.t0 - (e.clientX - d.x0) / w, -0.05, max + 0.05);
    const dt = (e.timeStamp - d.lastT) / 1000;
    if (dt > 0) d.v = (-(e.clientX - d.lastX) / w / dt) * 0.6 + d.v * 0.4;
    d.lastX = e.clientX;
    d.lastT = e.timeStamp;
  };
  const onPointerUp = () => {
    const c = cam.current;
    if (!c.drag) return;
    c.target = clamp(c.target + c.drag.v * 0.35, 0, max); // um pouco de embalo ao soltar
    c.drag = null;
  };

  /** Tab num botão fora da tela: a câmera vai até ele. */
  const onFocusIn = (e: React.FocusEvent) => {
    const at = (e.target as Element).closest<HTMLElement>("[data-at]")?.dataset.at;
    if (at !== undefined && Math.abs(Number(at) - cam.current.target) > 0.4) glideTo(Number(at));
  };

  // ===== interface fixa =====
  const pi = owner[index];
  const current = projects[pi];
  const opening = projects[start];
  const seg = segments.find(
    (s) => index >= s.start && index < s.start + (s.type === "project" ? s.chapters.length : 1),
  )!;
  // Na passagem, a esquerda segue o projeto que acaba e a direita o próximo.
  const leftTone = seg.type === "end" ? "dark" : seg.type === "bridge" ? seg.from.tone : current.tone;
  const rightTone = seg.type === "end" ? "dark" : seg.type === "bridge" ? seg.to.tone : current.tone;
  const label =
    seg.type === "project"
      ? CHAPTER_NAMES[seg.chapters[index - seg.start].kind]
      : seg.type === "bridge"
        ? "A seguir"
        : "Fim";

  // Na capa o convite "Segure →" já explica como andar: a dica do rodapé só entra depois.
  const onCover = seg.type === "project" && seg.chapters[index - seg.start].kind === "cover";
  // Nas pastas, ✕ abre a pasta em vez de avançar: a dica avisa.
  const onFolders = seg.type === "project" && seg.chapters[index - seg.start].kind === "folders";
  // Com um projeto só, contador e L1/R1 não têm o que fazer.
  const many = projects.length > 1;

  // Ondas da abertura, uma atrás da outra: duas cores do projeto e, por último, o fundo da página.
  const waves = [
    opening.brand?.gradient[0] ?? opening.palette[0],
    opening.brand?.gradient[1] ?? opening.accent,
    journeyBackground(opening.palette, opening.tone),
  ];
  const origin = { "--ox": `${from.left + from.width / 2}px`, "--oy": `${from.top + from.height / 2}px` } as CSSProperties;

  const setHold = (dir: -1 | 0 | 1) => {
    cam.current.hold = dir;
  };
  const stepScreen = (dir: -1 | 1) => glideTo(Math.round(cam.current.target) + dir);

  return (
    <div
      className={cx(styles.journey, phase >= 2 && styles.logo, ready && styles.ready)}
      role="dialog"
      aria-modal="true"
      aria-label={current.name}
      style={{ "--ac": current.accent, ...brandVars(current.brand) } as CSSProperties}
    >
      <div className={cx(styles.opening, phase >= 1 && styles.spread)} style={origin} aria-hidden="true">
        {waves.map((background, n) => (
          <div key={n} className={styles.wave} style={{ background, "--n": n } as CSSProperties} />
        ))}
      </div>
      <div
        className={cx(styles.splash, opening.tone === "light" && styles.splashLight)}
        style={brandVars(opening.brand)}
      >
        <div className={styles.duo}>
          <Logo />
          {/* projeto com marca: a minha logo e o símbolo da marca lado a lado, como uma parceria */}
          {opening.brand && (
            <>
              <i aria-hidden="true">×</i>
              <Image src={opening.brand.mark} alt={opening.name} width={200} height={200} unoptimized priority />
            </>
          )}
        </div>
      </div>

      <div
        className={styles.stage}
        ref={stageRef}
        tabIndex={-1}
        onWheel={onWheel}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onFocus={onFocusIn}
      >
        <div className={styles.track} ref={trackRef} style={{ "--x": startAt * 100 } as CSSProperties}>
          {segments.map((s) => {
            if (s.type === "bridge") {
              return (
                <div
                  key={`b-${s.from.id}`}
                  data-at={s.start}
                  className={cx(styles.bridge, s.to.tone === "light" && styles.light)}
                  style={{ background: journeyBackground(s.from.palette, s.from.tone), "--p": s.start * 100 } as CSSProperties}
                >
                  <div className={styles.bridgeTo} style={{ background: journeyBackground(s.to.palette, s.to.tone) }} />
                  <div className={cx(styles.bridgeText, styles.par)} style={{ "--depth": -0.12 } as CSSProperties}>
                    <span className={styles.rv}>A seguir</span>
                    <h2 className={styles.rv} style={reveal(1)}>
                      {s.to.name}
                    </h2>
                    <p className={styles.rv} style={reveal(2)}>
                      {s.to.kind} <i>→</i>
                    </p>
                  </div>
                </div>
              );
            }

            if (s.type === "end") {
              return (
                <div
                  key="end"
                  data-at={s.start}
                  className={cx(styles.panel, styles.end)}
                  style={{ background: journeyBackground(SCENES.start.palette), "--p": s.start * 100 } as CSSProperties}
                >
                  <SceneEffect effect="stars" seed="fim" span={1} />
                  <div className={styles.center}>
                    <span className={cx(styles.kicker, styles.rv)}>Fim da viagem</span>
                    <h2 className={cx(styles.huge, styles.rv)} style={reveal(1)}>
                      Você viu todos os projetos.
                    </h2>
                    <div className={cx("btns", styles.rv)} style={reveal(2)}>
                      <button className="btn pri" onClick={() => onClose(owner[cam.current.idx])}>
                        <i>○</i> Voltar aos projetos
                      </button>
                    </div>
                  </div>
                </div>
              );
            }

            const p = s.project;
            const near = index >= s.start - 2 && index <= s.start + s.chapters.length + 1;
            return (
              <section
                key={p.id}
                className={cx(
                  styles.group,
                  p.tone === "light" && styles.light,
                  p.brand && styles.branded,
                  p.brand?.font && styles.brandFont,
                )}
                style={
                  {
                    width: `${s.chapters.length * 100}vw`,
                    background: journeyBackground(p.palette, p.tone),
                    "--ac": p.accent,
                    "--g": s.start * 100,
                    ...brandVars(p.brand),
                  } as CSSProperties
                }
              >
                {p.media && near && (
                  <div className={styles.ambient}>
                    <Image src={p.media} alt="" fill unoptimized />
                  </div>
                )}
                <div className={styles.far}>
                  <SceneEffect effect={p.effect ?? "none"} seed={p.id} span={s.chapters.length} />
                </div>
                {s.chapters.map((ch, ci) => {
                  const at = s.start + ci;
                  return (
                    <div key={ci} className={styles.panel} data-at={at} style={{ "--p": at * 100 } as CSSProperties}>
                      <ChapterView
                        project={p}
                        chapter={ch}
                        step={ci + 1}
                        steps={s.chapters.length}
                        near={Math.abs(index - at) <= 1}
                        onClose={() => onClose(pi)}
                        onExplore={() => {
                          glideTo(at + 1);
                          sfx.move();
                        }}
                        openFolder={folder?.startsWith(`${p.id}:`) ? Number(folder.split(":")[1]) : -1}
                        onFolder={(i) => {
                          setFolder(i < 0 ? null : `${p.id}:${i}`);
                          if (i < 0) sfx.back();
                          else sfx.ok();
                        }}
                      />
                    </div>
                  );
                })}
              </section>
            );
          })}
        </div>

        {/* ===== fixo na tela ===== */}
        <div className={cx(styles.hud, leftTone === "light" && styles.leftLight, rightTone === "light" && styles.rightLight)}>
          <button className={cx("btn gh", styles.back, styles.l)} onClick={() => onClose(owner[cam.current.idx])}>
            <i>○</i> Voltar
          </button>
          {many && (
            <div className={cx(styles.counter, styles.r)}>
              Projeto {pi + 1} de {projects.length}
            </div>
          )}

          <HoldButton
            dir={-1}
            className={cx(styles.arrow, styles.prev, styles.l, index === 0 && styles.off)}
            onHold={setHold}
            onStep={stepScreen}
          >
            ‹
          </HoldButton>
          <HoldButton dir={1} className={cx(styles.arrow, styles.next, styles.r)} onHold={setHold} onStep={stepScreen}>
            ›
          </HoldButton>

          <div className={cx(styles.progress, styles.l)}>
            <div className={styles.where}>
              <b>{seg.type === "bridge" ? seg.to.name : current.name}</b>
              <span>{label}</span>
            </div>
            <span className={styles.track2}>
              <i ref={barRef} />
            </span>
            {many && (
              <div className={styles.skip}>
                <button onClick={() => controlsJump(-1)} aria-label="Projeto anterior">
                  <kbd>L1</kbd> Anterior
                </button>
                <button onClick={() => controlsJump(1)} aria-label="Próximo projeto">
                  Próximo <kbd>R1</kbd>
                </button>
              </div>
            )}
          </div>
          <small className={cx(styles.hint, styles.r, onCover && styles.off)}>
            {onFolders ? "✕ abre a pasta · ↑ ↓ troca · Segure → para seguir" : "Segure ← → ou arraste · Esc volta"}
          </small>
        </div>
      </div>
    </div>
  );

  /** Mesmo pulo de projeto do L1/R1, para os botões da tela. */
  function controlsJump(dir: -1 | 1) {
    const c = cam.current;
    const cur = owner[clamp(Math.round(c.target), 0, max)];
    const dest =
      dir > 0
        ? (projectStarts[cur + 1] ?? max)
        : (projectStarts[Math.round(c.target) > projectStarts[cur] ? cur : cur - 1] ?? 0);
    glideTo(dest);
    sfx.move();
  }
}

const reveal = (d: number) => ({ "--d": d }) as CSSProperties;

/** Seta na tela: segurar anda como o analógico; pelo teclado (Enter), desliza uma tela. */
function HoldButton({
  dir,
  className,
  onHold,
  onStep,
  children,
}: {
  dir: -1 | 1;
  className: string;
  onHold: (dir: -1 | 0 | 1) => void;
  onStep: (dir: -1 | 1) => void;
  children: ReactNode;
}) {
  const stop = () => onHold(0);
  return (
    <button
      className={className}
      aria-label={dir < 0 ? "Andar para a esquerda (segure)" : "Andar para a direita (segure)"}
      onPointerDown={(e) => {
        e.stopPropagation();
        onHold(dir);
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onClick={(e) => {
        if (e.detail === 0) onStep(dir);
      }}
    >
      {children}
    </button>
  );
}

/** Conteúdo de cada capítulo. */
function ChapterView({
  project: p,
  chapter,
  step,
  steps,
  near,
  onClose,
  onExplore,
  openFolder,
  onFolder,
}: {
  project: Project;
  chapter: Chapter;
  step: number;
  steps: number;
  near: boolean;
  onClose: () => void;
  /** Clique no convite da capa: desliza até o próximo capítulo. */
  onExplore: () => void;
  /** Índice da pasta aberta deste projeto (-1: nenhuma). */
  openFolder: number;
  onFolder: (i: number) => void;
}) {
  const kicker = (
    <span className={cx(styles.kicker, styles.rv)}>
      {String(step).padStart(2, "0")} / {String(steps).padStart(2, "0")} · {CHAPTER_NAMES[chapter.kind]}
    </span>
  );

  switch (chapter.kind) {
    case "cover":
      return (
        <div className={styles.cover}>
          {/* depth negativo: sai pela esquerda junto da capa, sem invadir a história */}
          {p.brand?.backdrop && (
            <span className={cx(styles.watermark, styles.soft, styles.par)} style={{ "--depth": -0.2 } as CSSProperties} />
          )}
          <div className={styles.par} style={{ "--depth": -0.05 } as CSSProperties}>
            <div className={cx("meta", styles.rv)}>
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
            {/* o invólucro cuida da entrada; o botão fica livre para as transições dele */}
            <div className={styles.rv} style={reveal(3)}>
              <button className={styles.explore} onClick={onExplore}>
                <span className={styles.byKeys}>
                  Segure <kbd aria-label="seta para a direita">→</kbd> para explorar
                </span>
                <span className={styles.byTouch}>Arraste para explorar</span>
              </button>
            </div>
          </div>
          <div className={cx(styles.showcase, styles.par)} style={{ "--depth": -0.16 } as CSSProperties}>
            <div className={styles.rv} style={reveal(2)}>
              {p.media ? (
                <BrowserFrame src={p.media} label={p.name} near={near} />
              ) : p.brand?.logo ? (
                <div className={styles.brandCard}>
                  <Image src={p.brand.logo} alt={`Logo da ${p.name}`} width={640} height={203} unoptimized />
                </div>
              ) : (
                <div className={styles.emblem}>
                  <ProjectMark project={p} />
                </div>
              )}
            </div>
          </div>
        </div>
      );

    case "story":
      return (
        <div className={styles.story}>
          {p.brand?.backdrop && <span className={cx(styles.watermark, styles.par)} style={{ "--depth": 0.35 } as CSSProperties} />}
          <span className={cx(styles.halo, styles.par)} style={{ "--depth": 0.2 } as CSSProperties} />
          <div className={styles.par} style={{ "--depth": -0.07 } as CSSProperties}>
            {p.brand && (
              <div className={cx(styles.storyMark, styles.rv)}>
                <ProjectMark project={p} />
              </div>
            )}
            {kicker}
            {/* palavra por palavra: cada uma entra com um pequeno atraso */}
            <p className={cx(styles.big, styles.words, styles.rv)}>
              {p.problem!.split(" ").flatMap((w, i) => [
                <span key={i} style={{ "--w": i } as CSSProperties}>
                  {w}
                </span>,
                " ",
              ])}
            </p>
          </div>
        </div>
      );

    case "folders":
      return (
        <div className={styles.how}>
          {kicker}
          <p className={cx(styles.howHint, styles.rv)} style={reveal(1)}>
            Abra uma pasta para ver como funciona.
          </p>
          <div className={styles.rv} style={reveal(2)}>
            <Folders folders={p.folders!} open={openFolder} onToggle={onFolder} />
          </div>
        </div>
      );

    case "sheet": {
      const code = codeLink(p);
      return (
        <div className={styles.sheet}>
          {kicker}
          <div className={cx(styles.sheetHead, styles.rv)} style={reveal(1)}>
            <span className={styles.sheetMark}>
              <ProjectMark project={p} />
            </span>
            <div>
              <h2>{p.name}</h2>
              <p>
                {p.kind} · {p.year} · {p.status}
              </p>
            </div>
          </div>
          {p.role && (
            <p className={cx(styles.roleLine, styles.rv)} style={reveal(2)}>
              {p.role}
            </p>
          )}
          {p.learnings?.length ? (
            <ul className={cx(styles.learn, styles.rv)} style={reveal(2)}>
              {p.learnings.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          ) : null}
          <div className={cx(styles.chips, styles.rv)} style={reveal(3)}>
            {p.tags.map((t) => (
              <span className="chip" key={t}>
                {t}
              </span>
            ))}
          </div>
          <div className={cx("btns", styles.rv)} style={reveal(4)}>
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

/** Janela de navegador com o GIF do sistema rodando (só carrega perto da câmera). */
function BrowserFrame({ src, label, near }: { src: string; label: string; near: boolean }) {
  return (
    <figure className={styles.frame}>
      <div className={styles.frameBar}>
        <i />
        <i />
        <i />
      </div>
      <div className={styles.frameBody}>{near && <Image src={src} alt={label} fill unoptimized />}</div>
    </figure>
  );
}
