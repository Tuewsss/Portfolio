"use client";

import { useEffect, useRef } from "react";
import { getFocus, trackFocus } from "@/lib/ascii/focus";
import { MIN_BRIGHTNESS, RAMP, brightnessToIndex } from "@/lib/ascii/ramp";
import { CELL_ASPECT, sampleShape, type ShapeDrawer } from "@/lib/ascii/sample";
import { cx } from "@/lib/cx";
import { isReduced } from "@/lib/motion";
import styles from "./AsciiField.module.css";

/** Números do motor, para medir desempenho (enviados a cada meio segundo). */
export type AsciiStats = {
  /** Quadros por segundo do navegador. */
  fps: number;
  /** Tempo médio de desenho de um quadro, em ms. */
  ms: number;
  /** Células com caractere. */
  cells: number;
};

type AsciiFieldProps = {
  /** Função que desenha a forma (estável: fora do componente ou com useCallback). */
  shape: ShapeDrawer;
  /** Altura da célula em px (a largura é 0,62 disso). */
  cell?: number;
  /** Alternativa a `cell`: quantas linhas cabem na altura (a célula acompanha o tamanho da área). */
  rows?: number;
  /**
   * Entrada por "decodificação", em ms: cada célula aparece com caracteres sorteados e trava no
   * certo, de baixo para cima. Começa quando o campo é montado. Ignorada com movimento reduzido.
   */
  decode?: number;
  /** Raio de alcance do foco, em px. */
  radius?: number;
  /** Deslocamento máximo de uma célula empurrada, em px. */
  force?: number;
  /** Matiz da cor (222 = azul do portfólio). */
  hue?: number;
  /** Saturação da cor, em %. */
  saturation?: number;
  /** Quanto o foco acende os caracteres por perto (somado ao brilho). */
  glow?: number;
  /**
   * Onda: sai deste ponto (px da tela) assim que chega, empurra os caracteres para fora e os
   * apaga (viram "." e somem) depois que ela passa.
   */
  burst?: Burst | null;
  /**
   * Cor de destaque numa região (ex.: a cor do perfil em foco): os caracteres perto de (x, y)
   * (0–1 da área) ganham essa cor, rareando até `radius` (fração do lado maior). Troca de cor flui.
   */
  accent?: Accent | null;
  /** "reveal" mostra a imagem escondida e a grade por trás dos caracteres. */
  mode?: "normal" | "reveal";
  className?: string;
  onStats?: (stats: AsciiStats) => void;
};

export type Burst = { x: number; y: number };
export type Accent = { hue: number; saturation: number; x: number; y: number; radius: number };

/** Tons de cor por caractere (do mais escuro ao mais claro). */
const LEVELS = 8;
/** Mola que traz a célula de volta (fração por quadro a 60 fps). */
const SPRING = 0.12;
/** Onda: velocidade (px por ms), distância em que o caractere se apaga depois que ela passa, empurrão. */
const BURST_SPEED = 2.6;
const BURST_FADE = 320;
const BURST_PUSH = 70;
/** Cintilação: amplitude no brilho. */
const TWINKLE = 0.05;
/** Sem nada se mexendo, redesenha só a cada X ms (para a cintilação continuar, gastando pouco). */
const IDLE_MS = 66;
/** Decodificação: parte do tempo em que a célula fica sorteando antes de travar. */
const SCRAMBLE = 0.35;
/** Decodificação: troca do caractere sorteado a cada X ms. */
const SCRAMBLE_TICK = 55;

/**
 * Uma forma desenhada em caracteres azuis que fogem do foco (mouse, dedo ou analógico)
 * e acendem perto dele. Canvas decorativo: fica escondido de leitores de tela.
 */
export function AsciiField({
  shape,
  cell = 10,
  rows: fitRows,
  decode = 0,
  radius = 140,
  force = 22,
  hue = 222,
  saturation = 100,
  glow: glowAmount = 0.35,
  burst = null,
  accent = null,
  mode = "normal",
  className,
  onStats,
}: AsciiFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  /** Opções que mudam sem refazer a grade (lidas a cada quadro). */
  const live = useRef({ radius, force, glowAmount, burst, accent, mode, onStats, dirty: true });

  useEffect(() => {
    live.current = { radius, force, glowAmount, burst, accent, mode, onStats, dirty: true };
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const stopTracking = trackFocus();

    // ===== grade =====
    let dpr = 1;
    let cellH = cell; // altura da célula em px da página
    let cols = 0;
    let rows = 0;
    let cw = 0; // tamanho de uma célula em pixels do canvas
    let ch = 0;
    let padX = 0;
    let padY = 0;
    let grid = new Float32Array(0); // brilho de todas as células (para o modo "reveal")
    let atlas: HTMLCanvasElement | null = null;
    // Cor de destaque: atlas próprio e a cor atual (que flui até a pedida).
    let accentAtlas: HTMLCanvasElement | null = null;
    let accHue = -1;
    let accSat = 0;
    let accRad = -1; // raio atual da região (flui até o pedido, rápido: a "contaminação")
    // Onda: qual foi recebida e quando começou.
    let burstSeen: Burst | null = null;
    let burstAt = 0;
    // Só as células com caractere, em listas paralelas (rápido de percorrer a cada quadro).
    let n = 0;
    let px = new Float32Array(0); // canto da célula, em pixels do canvas
    let py = new Float32Array(0);
    let mx = new Float32Array(0); // centro da célula, em px da página (para medir a distância ao foco)
    let my = new Float32Array(0);
    let base = new Float32Array(0);
    let ox = new Float32Array(0); // deslocamento atual (px da página)
    let oy = new Float32Array(0);
    let glow = new Float32Array(0);
    let fade = new Float32Array(0); // 1 = normal; 0 = apagado pela onda
    let phase = new Float32Array(0);
    let lock = new Float32Array(0); // decodificação: ms (desde a montagem) em que a célula trava

    const introStart = performance.now();
    const intro = decode > 0 && !isReduced() ? decode : 0;

    const build = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!w || !h) return;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);

      cellH = fitRows ? h / fitRows : cell;
      const cellW = cellH * CELL_ASPECT;
      cols = Math.max(1, Math.floor(w / cellW));
      rows = Math.max(1, Math.floor(h / cellH));
      padX = (w - cols * cellW) / 2;
      padY = (h - rows * cellH) / 2;
      cw = Math.ceil(cellW * dpr);
      ch = Math.ceil(cellH * dpr);

      grid = sampleShape(shape, cols, rows);
      n = 0;
      for (let i = 0; i < grid.length; i++) if (grid[i] >= MIN_BRIGHTNESS) n++;
      px = new Float32Array(n);
      py = new Float32Array(n);
      mx = new Float32Array(n);
      my = new Float32Array(n);
      base = new Float32Array(n);
      ox = new Float32Array(n);
      oy = new Float32Array(n);
      glow = new Float32Array(n);
      fade = new Float32Array(n).fill(1);
      phase = new Float32Array(n);
      lock = new Float32Array(n);
      let k = 0;
      for (let i = 0; i < grid.length; i++) {
        if (grid[i] < MIN_BRIGHTNESS) continue;
        const c = i % cols;
        const r = (i / cols) | 0;
        px[k] = (padX + c * cellW) * dpr;
        py[k] = (padY + r * cellH) * dpr;
        mx[k] = padX + (c + 0.5) * cellW;
        my[k] = padY + (r + 0.5) * cellH;
        base[k] = grid[i];
        phase[k] = Math.random() * Math.PI * 2;
        // De baixo para cima, com um pouco de sorte para a borda não ficar reta.
        const order = 1 - r / rows;
        lock[k] = intro * (SCRAMBLE + (1 - SCRAMBLE) * (order * 0.8 + Math.random() * 0.2));
        k++;
      }

      atlas = buildAtlas(cw, ch, cellH * dpr, hue, saturation);
      accentAtlas = null;
      accHue = -1;
      accRad = -1;
      live.current.dirty = true;
    };

    /** Leva a cor de destaque até a pedida (caminho mais curto no círculo das cores). Devolve se mudou. */
    const flowAccent = (dt: number) => {
      const a = live.current.accent;
      if (!a || !atlas) return false;
      // Raio: ~250 ms para chegar (a cor se espalhando pela tela).
      let grew = false;
      if (accRad < 0 || isReduced()) {
        grew = accRad !== a.radius;
        accRad = a.radius;
      } else if (Math.abs(a.radius - accRad) > 0.002) {
        accRad += (a.radius - accRad) * (1 - Math.pow(0.0001, dt / 0.25));
        grew = true;
      }
      if (accHue < 0 || isReduced()) {
        if (accHue === a.hue && accSat === a.saturation && accentAtlas) return grew;
        accHue = a.hue;
        accSat = a.saturation;
      } else {
        const k = 1 - Math.pow(0.0001, dt / 0.4); // ~400 ms
        const dh = ((a.hue - accHue + 540) % 360) - 180;
        const ds = a.saturation - accSat;
        if (Math.abs(dh) < 0.5 && Math.abs(ds) < 0.5 && accentAtlas) return grew;
        accHue = (accHue + dh * k + 360) % 360;
        accSat += ds * k;
      }
      accentAtlas = buildAtlas(cw, ch, cellH * dpr, accHue, accSat);
      return true;
    };

    // ===== desenho =====
    const draw = (t: number, still: boolean) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (!atlas) return;

      if (live.current.mode === "reveal") {
        // A "imagem escondida": cada célula pintada com o próprio brilho, mais a grade.
        const cellW = cellH * CELL_ASPECT;
        for (let i = 0; i < grid.length; i++) {
          if (grid[i] < 0.02) continue;
          const v = Math.round(grid[i] * 255);
          ctx.fillStyle = `rgb(${v} ${v} ${v})`;
          ctx.fillRect(
            Math.round((padX + (i % cols) * cellW) * dpr),
            Math.round((padY + ((i / cols) | 0) * cellH) * dpr),
            cw,
            ch,
          );
        }
        ctx.strokeStyle = "rgb(120 150 255 / 0.12)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let c = 0; c <= cols; c++) {
          const x = Math.round((padX + c * cellW) * dpr) + 0.5;
          ctx.moveTo(x, padY * dpr);
          ctx.lineTo(x, (padY + rows * cellH) * dpr);
        }
        for (let r = 0; r <= rows; r++) {
          const y = Math.round((padY + r * cellH) * dpr) + 0.5;
          ctx.moveTo(padX * dpr, y);
          ctx.lineTo((padX + cols * cellW) * dpr, y);
        }
        ctx.stroke();
        ctx.globalAlpha = 0.45;
      }

      const since = t - introStart;
      const decoding = intro > 0 && since < intro;
      // Brilho geral sobe durante a decodificação (começa fraco).
      const dim = decoding ? 0.45 + 0.55 * (since / intro) : 1;
      const tick = Math.floor(since / SCRAMBLE_TICK);
      const tw = still ? 0 : t * 0.002;

      // Região da cor de destaque (em px da página).
      const acc = live.current.accent;
      const useAcc = !!acc && !!accentAtlas;
      const ax = acc ? acc.x * canvas.clientWidth : 0;
      const ay = acc ? acc.y * canvas.clientHeight : 0;
      const ar = acc ? Math.max(0.001, accRad) * Math.max(canvas.clientWidth, canvas.clientHeight) : 1;

      for (let i = 0; i < n; i++) {
        let ci: number;
        let b: number;
        if (decoding && since < lock[i]) {
          if (since < lock[i] - intro * SCRAMBLE) continue; // ainda não apareceu
          // Sorteando: um caractere qualquer, apagado, que troca a cada tick.
          ci = 1 + (((i * 2654435761) ^ (tick * 40503)) >>> 0) % (RAMP.length - 1);
          b = 0.3 + 0.25 * base[i];
        } else {
          b = (base[i] + glow[i]) * dim * fade[i];
          if (!still) b += TWINKLE * Math.sin(tw + phase[i]);
          if (b < MIN_BRIGHTNESS) continue;
          ci = brightnessToIndex(b);
        }
        const lv = Math.min(LEVELS - 1, Math.floor(Math.min(1, b) * LEVELS));
        // Destaque pontilhado: quanto mais perto do centro, mais células com a cor do destaque.
        let src = atlas;
        if (useAcc && phase[i] / (Math.PI * 2) < 1 - Math.hypot(mx[i] - ax, my[i] - ay) / ar) src = accentAtlas!;
        ctx.drawImage(src, ci * cw, lv * ch, cw, ch, (px[i] + ox[i] * dpr) | 0, (py[i] + oy[i] * dpr) | 0, cw, ch);
      }
      ctx.globalAlpha = 1;
    };

    // ===== movimento =====
    /** Empurra e acende as células perto do foco; devolve o maior passo do quadro (0 = tudo parado). */
    const step = (dt: number, t: number) => {
      const { radius: R, force: F, glowAmount: G, burst: B } = live.current;
      const f = getFocus();
      const rect = canvas.getBoundingClientRect();
      const fx = f.x - rect.left;
      const fy = f.y - rect.top;
      const on = f.source !== "none" && !B;
      if (B !== burstSeen) {
        burstSeen = B;
        burstAt = t;
      }
      const front = B ? (t - burstAt) * BURST_SPEED : 0;
      const bx = B ? B.x - rect.left : 0;
      const by = B ? B.y - rect.top : 0;
      const k = 1 - Math.pow(1 - SPRING, dt * 60);
      let moved = 0;
      for (let i = 0; i < n; i++) {
        let tx = 0;
        let ty = 0;
        let tg = 0;
        if (on) {
          const dx = mx[i] - fx;
          const dy = my[i] - fy;
          const d = Math.hypot(dx, dy);
          if (d < R && d > 0.001) {
            const p = (1 - d / R) ** 2;
            tx = (dx / d) * F * p;
            ty = (dy / d) * F * p;
            tg = G * p;
          }
        }
        if (B) {
          // A onda já passou por aqui? Empurra para fora e vai apagando.
          const dx = mx[i] - bx;
          const dy = my[i] - by;
          const d = Math.hypot(dx, dy) || 1;
          const past = front - d;
          if (past > 0) {
            const p = Math.min(1, past / BURST_FADE);
            fade[i] = 1 - p;
            tx = (dx / d) * BURST_PUSH * p;
            ty = (dy / d) * BURST_PUSH * p;
            tg = 0.5 * (1 - p); // acende na passagem da onda
          }
        }
        const sx = (tx - ox[i]) * k;
        const sy = (ty - oy[i]) * k;
        ox[i] += sx;
        oy[i] += sy;
        glow[i] += (tg - glow[i]) * k;
        const m = Math.abs(sx) + Math.abs(sy);
        if (m > moved) moved = m;
      }
      return moved;
    };

    // ===== laço =====
    let raf = 0;
    let last = performance.now();
    let lastDraw = 0;
    let visible = true;
    let frames = 0;
    let drawTime = 0;
    let draws = 0;
    let statsAt = last;

    const frame = (t: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      if (document.hidden || !visible) return;
      frames++;

      const still = isReduced();
      const moved = still ? 0 : step(dt, t);
      const decoding = intro > 0 && t - introStart < intro + 50;
      const bursting = !!live.current.burst && !still;
      const flowing = flowAccent(dt);
      const busy = moved > 0.02 || decoding || bursting || flowing || live.current.dirty;
      // Movimento reduzido: desenha uma vez e só redesenha se algo mudar.
      // Parado: redesenha devagar (cintilação). Mexendo ou decodificando: todo quadro.
      if (busy || (!still && t - lastDraw >= IDLE_MS)) {
        const t0 = performance.now();
        draw(t, still);
        drawTime += performance.now() - t0;
        draws++;
        lastDraw = t;
        live.current.dirty = false;
      }

      if (t - statsAt >= 500) {
        live.current.onStats?.({
          fps: Math.round((frames * 1000) / (t - statsAt)),
          ms: draws ? Math.round((drawTime / draws) * 100) / 100 : 0,
          cells: n,
        });
        frames = 0;
        draws = 0;
        drawTime = 0;
        statsAt = t;
      }
    };

    build();
    raf = requestAnimationFrame(frame);

    const ro = new ResizeObserver(build);
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
    });
    io.observe(canvas);
    // Movimento reduzido pode ser ligado a qualquer momento (sistema ou central de controle).
    const markDirty = () => {
      live.current.dirty = true;
    };
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    media.addEventListener("change", markDirty);
    const mo = new MutationObserver(markDirty);
    mo.observe(document.body, { attributes: true, attributeFilter: ["class"] });

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      media.removeEventListener("change", markDirty);
      stopTracking();
    };
  }, [shape, cell, fitRows, decode, hue, saturation]);

  return <canvas ref={canvasRef} className={cx(styles.field, className)} aria-hidden />;
}

/**
 * Cada caractere da rampa pré-desenhado em LEVELS tons de azul, lado a lado num canvas pequeno.
 * Copiar um pedaço dele (drawImage) é bem mais rápido que escrever texto em cada célula.
 */
function buildAtlas(cw: number, ch: number, fontPx: number, hue: number, saturation: number) {
  const atlas = document.createElement("canvas");
  atlas.width = cw * RAMP.length;
  atlas.height = ch * LEVELS;
  const g = atlas.getContext("2d")!;
  g.font = `${Math.round(fontPx * 0.95)}px ui-monospace, "Cascadia Mono", Consolas, monospace`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  for (let lv = 0; lv < LEVELS; lv++) {
    g.fillStyle = `hsl(${hue} ${saturation}% ${38 + (42 * lv) / (LEVELS - 1)}%)`;
    for (let ci = 1; ci < RAMP.length; ci++) {
      g.fillText(RAMP[ci], ci * cw + cw / 2, lv * ch + ch / 2);
    }
  }
  return atlas;
}
