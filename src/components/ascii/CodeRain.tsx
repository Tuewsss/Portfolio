"use client";

import { useEffect, useRef } from "react";
import { SNIPPETS } from "@/data/snippets";
import { getFocus, trackFocus } from "@/lib/ascii/focus";
import { cx } from "@/lib/cx";
import { isReduced } from "@/lib/motion";
import styles from "./AsciiField.module.css";

/** Tamanho da letra, altura da linha e largura de uma coluna (px). */
const FONT = 12;
const LINE = 20;
const COL_W = 300;
/** Quanto a chuva anda contra o foco (px, para cada lado). */
const PARALLAX = 18;
/** A chuva é lenta: 30 quadros por segundo bastam. */
const FRAME_MS = 33;

/** Palavras realçadas em azul (como num editor) e números/cores num azul mais claro. */
const TOKENS =
  /(\b(?:const|let|export|function|return|if|new|type|use client|display|transform|animation|color|background|opacity|font|margin|padding)\b)|(#[0-9a-f]{3,8}\b|--[a-z-]+|\b\d+(?:\.\d+)?(?:px|ms|s|em|vw|%)?)/gi;
const COLORS = { plain: "#6c7894", key: "#5b8cff", value: "#a9c0ff" };

/** Cada linha de código pré-desenhada uma vez com as cores; depois é só copiar a imagem. */
function renderLine(text: string, dpr: number) {
  const canvas = document.createElement("canvas");
  const g = canvas.getContext("2d")!;
  const font = `${FONT * dpr}px ui-monospace, "Cascadia Mono", Consolas, monospace`;
  g.font = font;
  canvas.width = Math.ceil(g.measureText(text).width) + 2;
  canvas.height = Math.ceil(LINE * dpr);
  g.font = font;
  g.textBaseline = "middle";
  let x = 0;
  let at = 0;
  const put = (s: string, color: string) => {
    g.fillStyle = color;
    g.fillText(s, x, canvas.height / 2);
    x += g.measureText(s).width;
  };
  for (const m of text.matchAll(TOKENS)) {
    if (m.index > at) put(text.slice(at, m.index), COLORS.plain);
    put(m[0], m[1] ? COLORS.key : COLORS.value);
    at = m.index + m[0].length;
  }
  if (at < text.length) put(text.slice(at), COLORS.plain);
  return canvas;
}

type Column = { x: number; speed: number; offset: number; start: number; stride: number };

/**
 * Colunas de trechos de código do próprio portfólio subindo devagar ao fundo, como se o
 * sistema estivesse trabalhando. Anda um pouco contra o foco (parallax). Decorativa.
 */
export function CodeRain({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const stopTracking = trackFocus();

    let dpr = 1;
    let w = 0;
    let h = 0;
    let sprites: HTMLCanvasElement[] = [];
    let columns: Column[] = [];
    let px = 0; // parallax atual (suavizado)
    let py = 0;
    let dirty = true;

    const build = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      if (!w || !h) return;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      sprites = SNIPPETS.map((s) => renderLine(s, dpr));
      const count = Math.max(2, Math.round(w / COL_W));
      const strides = [1, 3, 5, 7, 9, 11];
      columns = Array.from({ length: count }, (_, i) => ({
        x: (i * w) / count + 12 + Math.random() * 24,
        speed: 9 + Math.random() * 10,
        offset: Math.random() * SNIPPETS.length * LINE,
        start: Math.floor(Math.random() * SNIPPETS.length),
        stride: strides[i % strides.length],
      }));
      dirty = true;
    };

    const draw = (t: number) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const n = sprites.length;
      if (!n) return;
      const visible = Math.ceil(h / LINE) + 2;
      for (const [c, col] of columns.entries()) {
        const scroll = col.offset + (t / 1000) * col.speed;
        const first = Math.floor(scroll / LINE);
        const y0 = -(scroll % LINE);
        for (let r = 0; r < visible; r++) {
          const row = first + r;
          // Algumas linhas em branco, para não virar um bloco de texto.
          if (((row * 2654435761) ^ (c * 40503)) % 5 === 0) continue;
          const sprite = sprites[(((col.start + row * col.stride) % n) + n) % n];
          ctx.drawImage(sprite, Math.round((col.x + px) * dpr), Math.round((y0 + r * LINE + py) * dpr));
        }
      }
    };

    let raf = 0;
    let lastDraw = 0;
    const frame = (t: number) => {
      raf = requestAnimationFrame(frame);
      if (document.hidden) return;
      const still = isReduced();
      if (still) {
        if (dirty) draw(0);
        dirty = false;
        return;
      }
      if (t - lastDraw < FRAME_MS) return;
      lastDraw = t;
      const f = getFocus();
      const tx = f.source === "none" ? 0 : -(f.x / w - 0.5) * 2 * PARALLAX;
      const ty = f.source === "none" ? 0 : -(f.y / h - 0.5) * PARALLAX;
      px += (tx - px) * 0.08;
      py += (ty - py) * 0.08;
      draw(t);
    };

    build();
    raf = requestAnimationFrame(frame);
    const ro = new ResizeObserver(build);
    ro.observe(canvas);
    const markDirty = () => {
      dirty = true;
    };
    const mo = new MutationObserver(markDirty);
    mo.observe(document.body, { attributes: true, attributeFilter: ["class"] });

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      mo.disconnect();
      stopTracking();
    };
  }, []);

  return <canvas ref={ref} className={cx(styles.field, className)} aria-hidden />;
}
