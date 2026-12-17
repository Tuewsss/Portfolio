"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { EGG_HOLD } from "@/data/boot";
import { isReduced } from "@/lib/motion";
import styles from "./MemoryDump.module.css";

type MemoryDumpProps = {
  /** Como a pessoa está jogando (muda o convite de voltar). */
  input: "kbd" | "pad" | "touch";
  /** O despejo terminou e a frase está na tela (agora Enter volta). */
  onFinished: () => void;
};

/** Pedaços de "código" fictício, curtos (estilo assembly/console). */
const FRAGMENTS = [
  "mov r1, r2", "jmp 0x7c00", "push ebp", "call init", "xor eax, eax", "ld a, (hl)", "0x00ff", "0xdead",
  "0x1f3a", "nop", "ret", "int 0x80", "cmp r3, 0", "jne loop", "sys.boot()", "mem[0x2c]", "load(perfil)",
  "sync()", "flag = 1", "ptr++", "buf[i]", "seg 07", "ack", "crc 9b2e", "irq 3", "dma ok", "tick()",
  "vram 0x0", "hash(a1)", "fd 0x3", "i <<= 2", "sp -= 8", "loop:", "halt", "0b1011", "err 0", "pc = 0x9f",
];

/** Gerador de números com semente: o despejo sai igual em toda visita. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Uma linha de código com mais ou menos `size` letras. */
function codeLine(rand: () => number, size: number) {
  let s = "";
  while (s.length < size) s += (s ? ", " : "") + FRAGMENTS[Math.floor(rand() * FRAGMENTS.length)];
  return s;
}

type PageLine = { left: string; letter?: string; right?: string };

/** Código que passa rápido + a página final, com uma letra da frase em cada linha (palavras separadas por uma linha sem letra). */
function buildDump(phrase: string) {
  const rand = seeded(4);
  const noise = Array.from({ length: 140 }, () => codeLine(rand, 18 + Math.floor(rand() * 22)));
  const page: PageLine[] = [];
  phrase.split(" ").forEach((word, w) => {
    if (w > 0) page.push({ left: codeLine(rand, 14 + Math.floor(rand() * 20)) });
    for (const letter of word) {
      page.push({
        left: codeLine(rand, 4 + Math.floor(rand() * 20)) + "  ",
        letter,
        right: "  " + codeLine(rand, 6 + Math.floor(rand() * 12)),
      });
    }
  });
  return { noise, page };
}

/** Tempo do código passando rápido, e de cada linha da página final aparecendo. */
const NOISE_MS = 3200;
const LINE_MS = 45;

/**
 * Easter egg 1: o "sistema" despeja a memória. Primeiro o código passa rápido; depois para numa
 * página em que uma letra solta em cada linha, de cima para baixo, forma a charada.
 */
export function MemoryDump({ input, onFinished }: MemoryDumpProps) {
  const { noise, page } = useMemo(() => buildDump(EGG_HOLD.phrase), []);
  const [phase, setPhase] = useState<"noise" | "page" | "done">("noise");
  const [shown, setShown] = useState(0);
  const finished = useRef(onFinished);
  useEffect(() => {
    finished.current = onFinished;
  });

  useEffect(() => {
    const timers: number[] = [];
    const at = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms));
    const noiseMs = isReduced() ? 0 : NOISE_MS;
    const lineMs = isReduced() ? 0 : LINE_MS;
    at(noiseMs, () => setPhase("page"));
    for (let i = 1; i <= page.length; i++) at(noiseMs + i * lineMs, () => setShown(i));
    at(noiseMs + (page.length + 4) * lineMs, () => {
      setPhase("done");
      finished.current();
    });
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [page.length]);

  const back = EGG_HOLD.back[input];

  return (
    <div className={styles.dump} role="log" aria-label="Despejo de memória">
      {phase === "noise" ? (
        <ol className={styles.noise} aria-hidden>
          {noise.map((l, i) => (
            <li key={i}>{l}</li>
          ))}
        </ol>
      ) : (
        <div className={styles.page}>
          <p className={styles.header}>{EGG_HOLD.header}</p>
          <ol>
            {/* as letras da charada ficam com a mesma cara do resto do código (pedido do Mateus: difícil de achar) */}
            {page.slice(0, shown).map((l, i) => (
              <li key={i}>
                {l.left}
                {l.letter}
                {l.right}
              </li>
            ))}
          </ol>
          {phase === "done" && (
            <div className={styles.footer}>
              <a href={EGG_HOLD.link.href} target="_blank" rel="noopener noreferrer">
                {EGG_HOLD.link.text}
              </a>
              <p>
                <span className={styles.key}>[ chave ]</span> {EGG_HOLD.found}
              </p>
              <p className={styles.back}>
                {back.before}
                {back.key && <kbd>{back.key}</kbd>}
                {back.after}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
