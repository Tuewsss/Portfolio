"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { BOOT_LINES, BOOT_PROMPT, BOOT_TITLE, EGG_HOLD } from "@/data/boot";
import { PROJECTS } from "@/data/projects";
import { TROPHIES } from "@/data/trophies";
import { drawCube, type ShapeDrawer } from "@/lib/ascii/sample";
import { cx } from "@/lib/cx";
import { isReduced } from "@/lib/motion";
import { getSave, updateSave } from "@/lib/storage";
import { AsciiField } from "./ascii/AsciiField";
import { Logo } from "./Logo";
import { MemoryDump } from "./MemoryDump";
import styles from "./Boot.module.css";

type BootProps = {
  /** Chamado quando a pessoa entra (depois do Enter e do cubo nítido). */
  onDone: () => void;
};

/**
 * cursor → decode (cubo nasce) → lines (terminal) → ready (espera o Enter) → logo (cubo nítido) → out.
 * "egg": segurou o Enter por 15 s (despejo de memória); de lá, Enter volta ao "ready".
 */
type Stage = "cursor" | "decode" | "lines" | "ready" | "logo" | "out" | "egg";
type Line = { tag: boolean; head?: string; text: string };
/** Como a pessoa vai entrar (muda o convite). */
type Input = "kbd" | "touch" | "pad";

const ORDER: Stage[] = ["cursor", "decode", "lines", "ready", "logo", "out"];

/** Linha do tempo (ms desde a abertura): cubo começa a nascer, quanto dura, e o terminal. */
const DECODE_AT = 400;
const DECODE_MS = 1200;
const LINES_AT = 1500;
/** Digitação: ms por letra e pausa entre linhas. */
const CHAR_MS = 9;
const LINE_GAP = 60;
/** Depois do Enter: o cubo nítido pulsa por este tempo, e a saída com desfoque. */
const LOGO_MS = 1000;
const OUT_MS = 380;
/** Segurar: a barra aparece depois deste tempo (antes disso, soltar = entrar). */
const HOLD_SHOW = 1500;
const HOLD_MS = EGG_HOLD.seconds * 1000;
/** Quadradinhos da barra: 7 deixa "[ ####### ]" com a mesma largura de "[ loading ]" (o texto não pula). */
const HOLD_CELLS = 7;

/** Cubo da abertura: ocupa a área do cubo nítido (o canvas tem 15% de sobra em cada lado). */
const bootCube: ShapeDrawer = (ctx, cols, rows) => drawCube(ctx, cols, rows, { size: 1 / 1.3 });

/** Linhas do terminal com os números verdadeiros da visita (nada vem da rede). */
function buildLines(): Line[] {
  const save = getSave();
  const fill = (s: string) =>
    s
      .replace("{projetos}", String(PROJECTS.filter((p) => !p.secret).length))
      .replace("{trofeus}", String(save.tro.length))
      .replace("{total}", String(TROPHIES.length));
  return [
    { tag: false, head: BOOT_TITLE, text: ` · ${BOOT_LINES.subtitle}` },
    ...BOOT_LINES.steps.map((s) => ({ tag: true, text: fill(s) })),
  ];
}

/** Quando cada linha começa a ser digitada (ms depois da etapa "lines") e o tempo total. */
function lineTimes(lines: Line[]) {
  let at = 0;
  const starts = lines.map((l) => {
    const start = at;
    at += ((l.head?.length ?? 0) + l.text.length) * CHAR_MS + LINE_GAP;
    return start;
  });
  return { starts, total: at };
}

type Run = {
  lines: Line[];
  stage: Stage;
  /** Linhas já prontas, sem digitação (adiantou, voltou do easter egg ou movimento reduzido). */
  instant: boolean;
  input: Input;
  /** Barra do "segurar": quantos quadradinhos cheios (-1 = sem barra). */
  hold: number;
};

/**
 * Abertura como um console ligando: cursor piscando → o cubo MM nasce em caracteres azuis e fica
 * na tela enquanto o "sistema" carrega → "[ loading ] pressione Enter para entrar" → o cubo nítido
 * pulsa → escolha de perfil.
 * Apertar durante a carga adianta até o convite; apertar no convite entra. Conta ao SOLTAR, para não
 * acionar a tela seguinte. Segurar 15 s no convite abre o easter egg 1 (despejo de memória).
 */
export function Boot({ onDone }: BootProps) {
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });
  /** O despejo de memória terminou (a partir daí, Enter volta ao convite). */
  const dumpDone = useRef(false);

  const [run, setRun] = useState<Run>({ lines: [], stage: "cursor", instant: false, input: "kbd", hold: -1 });

  useEffect(() => {
    const reduced = isReduced();
    const lines = buildLines();
    let input: Input = matchMedia("(pointer: coarse)").matches ? "touch" : "kbd";
    if (navigator.getGamepads?.().find(Boolean)) input = "pad";

    let stage: Stage = "cursor";
    let instant = reduced;
    let hold = -1;
    const set = (next: Stage) => {
      stage = next;
      setRun({ lines, stage, instant, input, hold });
    };

    let timers: number[] = [];
    const at = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms));
    const clear = () => {
      timers.forEach((t) => window.clearTimeout(t));
      timers = [];
    };

    if (reduced) at(0, () => set("ready"));
    else {
      at(DECODE_AT, () => set("decode"));
      at(LINES_AT, () => set("lines"));
      at(LINES_AT + lineTimes(lines).total + 150, () => set("ready"));
    }

    /** Soltou depois de um aperto curto: adianta até o convite, entra, ou volta do easter egg. */
    const confirm = () => {
      if (stage === "egg") {
        if (!dumpDone.current) return;
        dumpDone.current = false;
        instant = true;
        set("ready");
        return;
      }
      if (ORDER.indexOf(stage) >= ORDER.indexOf("logo")) return;
      clear();
      if (stage !== "ready") {
        instant = true; // termina o cubo e as linhas na hora
        set("ready");
        return;
      }
      set("logo");
      const logoMs = reduced ? 400 : LOGO_MS;
      at(logoMs, () => set("out"));
      at(logoMs + OUT_MS, () => done.current());
    };

    // ===== apertar e soltar (teclado, ponteiro e controle passam por aqui) =====
    let pressing: string | null = null; // quem está apertando agora
    let pressedAt = 0;
    let holdFrom: number | null = null; // só conta o "segurar" se o aperto começou no convite
    let eggFired = false;

    const press = (who: string) => {
      if (pressing) return;
      pressing = who;
      pressedAt = performance.now();
      holdFrom = stage === "ready" ? pressedAt : null;
      eggFired = false;
    };
    const release = (who: string, cancel = false) => {
      if (pressing !== who) return;
      pressing = null;
      const long = holdFrom !== null && performance.now() - pressedAt >= HOLD_SHOW;
      holdFrom = null;
      if (hold >= 0) {
        hold = -1;
        set(stage); // a barra esvazia
      }
      if (cancel || eggFired || long) return; // segurou e desistiu: não entra
      confirm();
    };

    /** Barra do "segurar" e o disparo do easter egg, a cada quadro. */
    const tickHold = (now: number) => {
      if (holdFrom === null || stage !== "ready") return;
      const held = now - holdFrom;
      if (held >= HOLD_MS) {
        holdFrom = null;
        eggFired = true;
        hold = -1;
        const eggs = getSave().eggs ?? [];
        if (!eggs.includes("hold")) updateSave({ eggs: [...eggs, "hold"] });
        set("egg");
        return;
      }
      const cells = held < HOLD_SHOW ? -1 : Math.floor((held / HOLD_MS) * HOLD_CELLS);
      if (cells !== hold) {
        hold = cells;
        set(stage);
      }
    };

    // Teclado: Enter ou Espaço (a repetição automática da tecla é ignorada).
    const CONFIRM_KEYS = new Set(["Enter", "NumpadEnter", "Space"]);
    const keyDown = (e: KeyboardEvent) => {
      if (!CONFIRM_KEYS.has(e.code)) return;
      e.preventDefault();
      if (!e.repeat) press(`key:${e.code}`);
    };
    const keyUp = (e: KeyboardEvent) => release(`key:${e.code}`);

    // Mouse e toque (link do easter egg fica de fora).
    const pointerDown = (e: PointerEvent) => {
      if ((e.target as Element).closest?.("a")) return;
      if (e.pointerType === "touch" && input !== "touch") {
        input = "touch";
        if (stage !== "cursor") set(stage);
      }
      press("pointer");
    };
    const pointerUp = () => release("pointer");
    const pointerCancel = () => release("pointer", true);
    const noMenu = (e: Event) => e.preventDefault(); // segurar o dedo não abre o menu do navegador

    // Controle: ✕ (0) ou Options (9). Botão que já estava apertado ao abrir é ignorado até ser solto.
    let raf = 0;
    let before: boolean[] | null = null;
    const poll = (now: number) => {
      raf = requestAnimationFrame(poll);
      tickHold(now);
      const pad = navigator.getGamepads?.().find(Boolean);
      if (!pad) return;
      if (input !== "pad") {
        input = "pad";
        if (stage !== "cursor") set(stage);
      }
      const buttons = pad.buttons.map((b) => b.pressed);
      before ??= buttons;
      for (const i of [0, 9]) {
        if (buttons[i] && !before[i]) press(`pad:${i}`);
        if (!buttons[i] && before[i]) release(`pad:${i}`);
      }
      before = buttons;
    };
    raf = requestAnimationFrame(poll);

    window.addEventListener("keydown", keyDown);
    window.addEventListener("keyup", keyUp);
    window.addEventListener("pointerdown", pointerDown);
    window.addEventListener("pointerup", pointerUp);
    window.addEventListener("pointercancel", pointerCancel);
    window.addEventListener("contextmenu", noMenu);
    return () => {
      clear();
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
      window.removeEventListener("pointerdown", pointerDown);
      window.removeEventListener("pointerup", pointerUp);
      window.removeEventListener("pointercancel", pointerCancel);
      window.removeEventListener("contextmenu", noMenu);
    };
  }, []);

  const { lines, stage, instant, input, hold } = run;
  const reached = (s: Stage) => ORDER.indexOf(stage) >= ORDER.indexOf(s);
  const { starts } = lineTimes(lines);
  const prompt = BOOT_PROMPT[input];
  const tag = reached("logo")
    ? "[ ok ]"
    : hold >= 0
      ? `[ ${"#".repeat(hold)}${"-".repeat(HOLD_CELLS - hold)} ]`
      : "[ loading ]";

  return (
    <section
      className={cx(styles.boot, instant && styles.instant, stage === "out" && styles.out)}
      aria-label="Iniciando o portfólio de Mateus Mendes"
    >
      {stage === "egg" ? (
        <MemoryDump
          input={input}
          onFinished={() => {
            dumpDone.current = true;
          }}
        />
      ) : (
        <div className={styles.stack}>
          <div className={styles.mark}>
            {stage === "cursor" && <span className={styles.cursor} aria-hidden />}
            {reached("decode") && (
              <AsciiField
                className={cx(styles.ascii, reached("logo") && styles.faded)}
                shape={bootCube}
                cell={7}
                decode={instant ? 0 : DECODE_MS}
                radius={110}
                force={16}
              />
            )}
            {reached("logo") && <Logo className={styles.logo} />}
          </div>

          <div className={cx(styles.term, reached("ready") && styles.typed)}>
            <ol>
              {reached("lines") &&
                lines.map((l, i) => {
                  const n = (l.head?.length ?? 0) + l.text.length;
                  return (
                    <li
                      key={i}
                      className={styles.line}
                      style={{ "--d": `${starts[i]}ms`, "--n": n, "--t": `${n * CHAR_MS}ms` } as CSSProperties}
                    >
                      {l.tag && <span className={styles.tag}>[ ok ]</span>}
                      <span className={styles.text}>
                        {l.head && <b>{l.head}</b>}
                        {l.text}
                      </span>
                    </li>
                  );
                })}
            </ol>
            {reached("ready") && (
              <button className={cx(styles.prompt, reached("logo") && styles.pressed)} aria-label="Entrar no console">
                <span className={cx(styles.wait, reached("logo") && styles.done, hold >= 0 && styles.holding)}>
                  {tag}
                </span>
                {prompt.before}
                {prompt.key && <kbd>{prompt.key}</kbd>}
                {prompt.after}
                <i className={styles.caret} aria-hidden />
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
