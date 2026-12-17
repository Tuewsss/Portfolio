"use client";

import { useEffect, useRef } from "react";
import { LIVE } from "@/data/live";
import {
  ditherIndex,
  grayPalette,
  mixPalette,
  packPalette,
  palette,
  seeded,
  smoothstep,
  valueNoise,
} from "@/lib/ascii/dither";
import { cx } from "@/lib/cx";
import type { RecentCommit, Weather, WeatherKind } from "@/lib/live/types";
import { isReduced } from "@/lib/motion";
import { moonPhase, sunState } from "@/lib/sky";
import { launchStar, onStar } from "@/lib/skyEvents";
import styles from "./LiveSky.module.css";

type LiveSkyProps = {
  /** A tela Início está à vista (fora dela o céu some e para de desenhar). */
  active: boolean;
  weather: Weather | null;
  /** Contribuições do último ano: cada uma é uma estrela fixa (null = sem calendário, usa um número padrão). */
  starCount: number | null;
  /** Commits das últimas 24 h: viram uma chuva de estrelas ao abrir a Início (null = ainda carregando). */
  recent: RecentCommit[] | null;
};

// ===== paletas (do escuro ao claro) =====
const NIGHT = palette(["#03060f", "#0a1a46", "#1f52d6", "#78aaff", "#ebf2ff"]);
const SUNSET = palette(["#1e0e30", "#542260", "#c45470", "#f6986c", "#ffe2bc"]);
const DAY = palette(["#2658c6", "#4a80de", "#98baf0", "#dee9fa", "#ffffff"]);

/** Quanto do céu as nuvens cobrem e quanto a paleta puxa para o cinza, por tipo de tempo. */
const WEATHER: Record<WeatherKind, { cover: number; gray: number; rain: number }> = {
  clear: { cover: 0.1, gray: 0, rain: 0 },
  partly: { cover: 0.45, gray: 0.05, rain: 0 },
  cloud: { cover: 0.8, gray: 0.15, rain: 0 },
  fog: { cover: 0.9, gray: 0.3, rain: 0 },
  rain: { cover: 0.85, gray: 0.25, rain: 45 },
  storm: { cover: 0.95, gray: 0.35, rain: 75 },
  snow: { cover: 0.8, gray: 0.2, rain: 0 },
};

/** Estrelas fixas sem calendário do GitHub, e os limites (poucas não aparecem; muitas viram ruído). */
const STARS_DEFAULT = 200;
const STARS_MIN = 60;
const STARS_MAX = 1500;
/** Chuva de estrelas da abertura: no máximo X estrelas (dia de muitos commits não vira tempestade). */
const SHOWER_MAX = 12;
/** Intervalo mínimo entre duas estrelas cadentes, em ms (uma de cada vez). */
const SHOT_GAP = 600;
const clampStars = (n: number | null) => Math.max(STARS_MIN, Math.min(STARS_MAX, n ?? STARS_DEFAULT));
/** Cores do cometa (dia): da cabeça ao fim da cauda. */
const FLAME = packPalette(palette(["#fffbe8", "#ffe07a", "#ffad3b", "#ff6a2b", "#d8361f"]));
/** Tamanho do pixel do céu, em px da tela (celular ou máquina fraca: maior, para pesar menos). */
const PIXEL = 3;
const PIXEL_LOW = 4;
/** Quadro mais caro que isso (média, em ms): passa a desenhar a 30 fps. */
const SLOW_FRAME = 7;
/** Movimento reduzido: o céu é redesenhado parado, só para acompanhar o sol (a cada X ms). */
const STILL_EVERY = 60_000;

type Star = { x: number; y: number; phase: number; speed: number; mask: number };
type Drop = { x: number; y: number; v: number };
/** Estrela cadente (noite) ou cometa (dia): posição e velocidade em px do canvas por quadro de 60 fps. */
type Shot = { x: number; y: number; vx: number; vy: number; comet: boolean };

/**
 * Onde fica o céu "aceso", em frações da tela. Tela deitada: a metade da direita (o texto fica à esquerda).
 * Tela em pé (celular): o texto ocupa a largura toda, então o céu aceso é a faixa de cima.
 */
type Layout = {
  portrait: boolean;
  /** Centro da galáxia. */
  galaxyX: number;
  galaxyY: number;
  /** Arco do sol e da lua: altura no horizonte e quanto sobe. */
  arcY: number;
  arcRise: number;
  /** Área da chuva: à direita de `rainLeft` e acima de `rainBottom`. */
  rainLeft: number;
  rainBottom: number;
};

const WIDE: Layout = { portrait: false, galaxyX: 0.72, galaxyY: 0.36, arcY: 0.62, arcRise: 0.5, rainLeft: 0.52, rainBottom: 0.74 };
const TALL: Layout = { portrait: true, galaxyX: 0.76, galaxyY: 0.12, arcY: 0.24, arcRise: 0.15, rainLeft: 0, rainBottom: 0.26 };

/** Quanto o céu da noite acende em cada ponto (0,28 atrás do texto → 1 no céu livre; a faixa de baixo apaga). */
function skyMask(layout: Layout, fx: number, fy: number) {
  const bottom = 1 - 0.6 * smoothstep(0.7, 0.9, fy);
  const open = layout.portrait ? 1 - smoothstep(0.14, 0.3, fy) : smoothstep(0.3, 0.64, fx);
  return (0.28 + 0.72 * open) * bottom;
}

/**
 * O mesmo para o céu do dia, que é claro: a zona livre começa mais longe do texto e atrás dele o brilho
 * vai a zero, para sobrar só o azul mais escuro da paleta (o pontilhado não salpica tons claros no texto).
 */
function dayMask(layout: Layout, fx: number, fy: number) {
  const bottom = 1 - 0.6 * smoothstep(0.7, 0.9, fy);
  return (layout.portrait ? 1 - smoothstep(0.12, 0.26, fy) : smoothstep(0.44, 0.72, fx)) * bottom;
}

/**
 * Céu em pixel (pontilhado) atrás da tela Início, ao vivo: a hora e o sol de verdade da cidade do Mateus
 * (noite com galáxia e lua na fase certa, pôr do sol, dia com nuvens) e o clima atual (nuvens, cinza, chuva).
 * Estrelas = commits: cada contribuição do ano é uma estrela fixa e cada commit vira uma estrela cadente
 * (de dia, um cometa flamejante), pedida por `launchStar()` (lib/skyEvents).
 * O céu é o palco, não o ator: escurece atrás do texto (metade esquerda) e embaixo (fileira Agora), e fica
 * calmo enquanto uma estrela passa (uma coisa se mexe forte por vez).
 */
export function LiveSky({ active, weather, starCount, recent }: LiveSkyProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stars = clampStars(starCount);
  const live = useRef({ active, kind: (weather?.kind ?? "clear") as WeatherKind, stars, dirty: true });
  const kick = useRef<() => void>(() => {});
  const showered = useRef(false);

  useEffect(() => {
    live.current = { active, kind: weather?.kind ?? "clear", stars, dirty: true };
    kick.current();
  }, [active, weather?.kind, stars]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    // ===== campos calculados uma vez por tamanho de tela =====
    let w = 0;
    let h = 0;
    let img: ImageData | null = null;
    let out = new Uint32Array(0);
    let buf = new Float32Array(0);
    let spiral = new Float32Array(0); // ângulo do braço da galáxia (sem o giro do tempo)
    let core = new Float32Array(0); // brilho do centro da galáxia
    let arms = new Float32Array(0); // alcance dos braços
    let mask = new Float32Array(0); // zona escura: atrás do texto e da fileira Agora
    let dayOpen = new Float32Array(0); // zona escura do dia (mais forte)
    let noiseX = new Float32Array(0); // ruído que se repete na largura (desliza para o lado)
    let noiseY = new Float32Array(0); // ruído que se repete na altura (desliza para cima)
    let clouds = new Float32Array(0); // nuvens, repetem na largura
    let speedX = 0;
    let speedY = 0;
    let layout = WIDE;
    let stars: Star[] = [];
    let starsFor = 0; // quantas estrelas o céu desenhou da última vez (refaz se o total mudar)
    let drops: Drop[] = [];
    let shots: Shot[] = [];
    let pending = 0; // estrelas pedidas esperando a vez
    let lastShot = 0;

    /** Estrelas fixas, sempre nos mesmos lugares (semente fixa): uma estrela nova aparece, as outras ficam. */
    const buildStars = (count: number) => {
      const rand = seeded(7);
      stars = Array.from({ length: count }, () => {
        const x = rand() * w;
        const y = rand() * h * 0.8;
        // Estrela atrás do texto fica fraca, mas não some (mais forte que a zona escura do resto do céu).
        return { x, y, phase: rand() * Math.PI * 2, speed: 0.5 + rand(), mask: Math.min(1, skyMask(layout, x / w, y / h) * 1.1) };
      });
      starsFor = count;
    };

    const setup = () => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const low = rect.width < 760 || (navigator.hardwareConcurrency || 8) <= 4;
      const px = low ? PIXEL_LOW : PIXEL;
      w = Math.ceil(rect.width / px);
      h = Math.ceil(rect.height / px);
      canvas.width = w;
      canvas.height = h;
      img = ctx.createImageData(w, h);
      out = new Uint32Array(img.data.buffer);
      const n = w * h;
      buf = new Float32Array(n);
      spiral = new Float32Array(n);
      core = new Float32Array(n);
      arms = new Float32Array(n);
      mask = new Float32Array(n);
      dayOpen = new Float32Array(n);
      noiseX = new Float32Array(n);
      noiseY = new Float32Array(n);
      clouds = new Float32Array(n);

      // Galáxia no céu livre; a altura é achatada (elipse).
      layout = h > w ? TALL : WIDE;
      const sc = Math.min(w, h);
      const cx = w * layout.galaxyX;
      const cy = h * layout.galaxyY;
      // Períodos inteiros na grade do ruído: o campo fecha na borda e pode deslizar sem emenda.
      const p1 = Math.max(2, Math.round(w * 0.06));
      const p2 = Math.max(2, Math.round(h * 0.15));
      const c1 = Math.max(2, Math.round(w * 0.018));
      const c2 = Math.max(2, Math.round(w * 0.045));
      speedX = (0.25 * w) / p1; // px por segundo
      speedY = (0.15 * h) / p2;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = y * w + x;
          const dx = (x - cx) / sc;
          const dy = ((y - cy) / sc) * 1.7;
          const r = Math.hypot(dx, dy);
          spiral[i] = 2 * Math.atan2(dy, dx) - r * 11;
          core[i] = Math.exp(-r * 7);
          arms[i] = Math.exp(-r * 3.2) * 0.7;
          mask[i] = skyMask(layout, x / w, y / h);
          dayOpen[i] = dayMask(layout, x / w, y / h);
          noiseX[i] = valueNoise((x * p1) / w, y * 0.06, p1);
          noiseY[i] = valueNoise(x * 0.15, (y * p2) / h, 0, p2);
          clouds[i] = 0.65 * valueNoise((x * c1) / w, y * 0.035, c1) + 0.35 * valueNoise((x * c2) / w, y * 0.08, c2);
        }
      }

      buildStars(live.current.stars);
      shots = [];
      const rand = seeded(4);
      drops = Array.from({ length: 75 }, () => ({
        x: w * (layout.rainLeft + rand() * (1 - layout.rainLeft)),
        y: rand() * h * layout.rainBottom,
        v: 1.6 + rand() * 1.4,
      }));
      live.current.dirty = true;
    };

    // ===== um quadro =====
    /** `t`: relógio do céu em segundos (anda mais devagar enquanto uma estrela passa); `calm`: 0–1. */
    const draw = (t: number, now: number, calm: number) => {
      if (!img) return;
      const { kind } = live.current;
      if (live.current.stars !== starsFor) buildStars(live.current.stars);
      const wx = WEATHER[kind];
      const sun = sunState(now, LIVE.weather.latitude, LIVE.weather.longitude);
      const light = smoothstep(-6, 8, sun.elevation); // 0 = noite, 1 = dia
      dayLight = light;
      const dusk = Math.max(0, 1 - Math.abs(sun.elevation - 1) / 9); // pôr e nascer do sol
      const pal = packPalette(
        grayPalette(mixPalette(mixPalette(NIGHT, DAY, light), SUNSET, dusk * 0.85), wx.gray),
      );
      const night = 1 - light;
      const turn = t * 0.06;
      const sx = Math.floor(t * speedX) % w;
      const sy = Math.floor(t * speedY) % h;
      const sc = Math.floor(t * 0.8) % w; // nuvens: 0,8 px por segundo
      const cloudAt = 0.78 - wx.cover * 0.4;

      for (let y = 0; y < h; y++) {
        const row = y * w;
        const rowY = ((y - sy + h) % h) * w;
        const dayBase = 0.2 + 0.45 * (y / h);
        for (let x = 0; x < w; x++) {
          const i = row + x;
          let xi = x + sx;
          if (xi >= w) xi -= w;
          let ci = x + sc;
          if (ci >= w) ci -= w;
          const cloud = smoothstep(cloudAt, cloudAt + 0.14, clouds[row + ci]);
          const m = mask[i];
          let b = 0;
          if (night > 0.01) {
            const n = noiseX[row + xi] * 0.6 + noiseY[rowY + x] * 0.4;
            const a = 0.5 + 0.5 * Math.cos(spiral[i] + turn);
            const galaxy = core[i] + a * a * a * arms[i] * n + n * 0.1;
            // De noite as nuvens tapam a galáxia e aparecem como sombras apagadas.
            b += night * (galaxy * (1 - 0.75 * cloud) + cloud * 0.2) * m;
          }
          if (light > 0.01) b += light * (dayBase + cloud * 0.85) * dayOpen[i];
          buf[i] = b;
        }
      }

      // Estrelas: somem de dia e atrás das nuvens; piscam menos enquanto uma estrela cadente passa.
      if (night > 0.01) {
        const twinkle = 0.45 * (1 - 0.7 * calm);
        for (const s of stars) {
          const i = Math.floor(s.y) * w + Math.floor(s.x);
          const covered = smoothstep(cloudAt, cloudAt + 0.14, clouds[Math.floor(s.y) * w + ((Math.floor(s.x) + sc) % w)]);
          const v = (1 - twinkle + twinkle * Math.sin(t * 2 * s.speed + s.phase)) * s.mask * night * (1 - 0.85 * covered);
          if (v * 1.15 > buf[i]) buf[i] = v * 1.15;
        }
      }

      // Sol (de dia) e lua (de noite), num arco sobre a metade da direita.
      if (sun.day !== null) body(sun.day, 6, (dx, dy, d) => (d < 6 ? 1.35 : 0.45 * Math.exp(-(((d - 6) / 14) ** 2))));
      if (sun.night !== null) {
        const phase = moonPhase(now);
        const k = Math.cos(2 * Math.PI * phase);
        body(sun.night, 7, (dx, dy, d) => {
          if (d >= 7) return 0.1 * Math.exp(-(((d - 7) / 18) ** 2));
          // Lado aceso: crescente à direita, minguante à esquerda (de perto do equador, a diferença some).
          const edge = Math.sqrt(Math.max(1e-6, 1 - (dy / 7) ** 2));
          const lit = (phase < 0.5 ? dx : -dx) / 7 / edge > k;
          return lit ? 1.1 : 0.18;
        });
      }

      for (let y = 0; y < h; y++) {
        const row = y * w;
        for (let x = 0; x < w; x++) out[row + x] = pal[ditherIndex(buf[row + x], x, y)];
      }

      // Chuva: gotas só na área do céu livre, nunca sobre o texto nem sobre a fileira Agora.
      if (wx.rain) {
        const color = pal[light > 0.5 ? 1 : 3];
        const left = w * layout.rainLeft;
        const bottom = h * layout.rainBottom;
        for (let k = 0; k < wx.rain; k++) {
          const d = drops[k];
          for (let j = 0; j < 3; j++) {
            const X = Math.floor(d.x + j * 0.2);
            const Y = Math.floor(d.y - j);
            if (X >= left && X < w && Y >= 0 && Y < bottom) out[Y * w + X] = color;
          }
        }
      }

      for (const s of shots) {
        if (s.comet) drawComet(s, pal);
        else drawShootingStar(s, pal);
      }

      ctx.putImageData(img, 0, 0);

      function body(progress: number, radius: number, glow: (dx: number, dy: number, d: number) => number) {
        const bx = w * (0.5 + 0.46 * progress);
        const by = h * (layout.arcY - layout.arcRise * Math.sin(Math.PI * progress));
        const reach = radius + 40;
        for (let y = Math.max(0, Math.floor(by - reach)); y < Math.min(h, by + reach); y++) {
          for (let x = Math.max(0, Math.floor(bx - reach)); x < Math.min(w, bx + reach); x++) {
            const dx = x - bx;
            const dy = y - by;
            const d = Math.hypot(dx, dy);
            if (d > reach) continue;
            const i = y * w + x;
            const v = glow(dx, dy, d);
            buf[i] = d < radius ? v : buf[i] + v * mask[i];
          }
        }
      }
    };

    const moveRain = (step: number) => {
      const wx = WEATHER[live.current.kind];
      for (let k = 0; k < wx.rain; k++) {
        const d = drops[k];
        d.y += d.v * step;
        d.x -= d.v * 0.2 * step;
        if (d.y > h * layout.rainBottom || d.x < w * layout.rainLeft) {
          d.y = -4;
          d.x = w * (layout.rainLeft + 0.03 + Math.random() * (1.02 - layout.rainLeft));
        }
      }
    };

    // ===== estrelas cadentes e cometas =====
    let dayLight = 0; // luz do dia no último quadro (decide estrela ou cometa)

    /**
     * Quanto a estrela ainda aparece (1 → 0) perto do fim do caminho: ela se apaga antes de chegar ao texto
     * (tela deitada: metade da esquerda e fileira Agora; em pé: abaixo da faixa de cima).
     */
    const fade = (s: Shot) => {
      const f = layout.portrait
        ? Math.min((h * 0.27 - s.y) / (h * 0.06), (s.x + 4) / (w * 0.1))
        : Math.min((s.x - w * 0.46) / (w * 0.08), (h * 0.7 - s.y) / (h * 0.08));
      return f < 0 ? 0 : f > 1 ? 1 : f;
    };

    const spawn = () => {
      const comet = dayLight > 0.5;
      // Velocidade proporcional ao tamanho do canvas; o cometa é mais lento e pesado.
      const speed = Math.max(0.5, w / 480) * (comet ? 0.55 : 1);
      const r = Math.random;
      // Nasce abaixo da barra de cima (não passa por trás do relógio e do clima).
      shots.push(
        layout.portrait
          ? { x: w * (0.45 + r() * 0.6), y: h * (0.04 + r() * 0.05), vx: -(1 + r() * 0.5) * speed, vy: (0.45 + r() * 0.2) * speed, comet }
          : { x: w * (0.62 + r() * 0.4), y: h * (0.1 + r() * 0.1), vx: -(1.6 + r() * 0.8) * speed, vy: (0.9 + r() * 0.4) * speed, comet },
      );
    };

    const moveShots = (step: number) => {
      for (const s of shots) {
        s.x += s.vx * step;
        s.y += s.vy * step;
      }
      shots = shots.filter((s) => fade(s) > 0 && s.y < h + 4);
    };

    const put = (x: number, y: number, color: number) => {
      const X = Math.round(x);
      const Y = Math.round(y);
      if (X >= 0 && X < w && Y >= 0 && Y < h) out[Y * w + X] = color;
    };

    /** Noite: cabeça branca, cauda mais grossa perto dela e azul que rareia (pontilhada) até sumir. */
    const drawShootingStar = (s: Shot, pal: Uint32Array) => {
      const len = Math.max(12, Math.round(w * 0.075));
      const f = fade(s);
      const n = Math.hypot(s.vx, s.vy);
      const ux = s.vx / n;
      const uy = s.vy / n;
      for (let k = len; k >= 0; k--) {
        const x = s.x - ux * k;
        const y = s.y - uy * k;
        const rest = (1 - k / len) * f * 1.25;
        if (rest < (((Math.round(x) * 7 + Math.round(y) * 3) & 15) / 18)) continue;
        put(x, y, pal[k < len * 0.35 ? 4 : 3]);
        if (k < len * 0.4) put(x - uy, y + ux, pal[3]); // segunda linha: a cauda engrossa perto da cabeça
      }
      if (f > 0.3) {
        // Cabeça em cruz, com brilho em volta.
        put(s.x + 1, s.y, pal[4]);
        put(s.x, s.y + 1, pal[4]);
        put(s.x - 1, s.y, pal[3]);
        put(s.x, s.y - 1, pal[3]);
      }
    };

    /** Dia: cometa flamejante, cabeça clara e cauda larga em fogo (amarelo → laranja → vermelho) que tremula. */
    const drawComet = (s: Shot, pal: Uint32Array) => {
      const len = Math.max(14, Math.round(w * 0.09));
      const f = fade(s);
      const n = Math.hypot(s.vx, s.vy);
      const ux = s.vx / n;
      const uy = s.vy / n;
      for (let k = len; k >= 1; k--) {
        const t = k / len;
        const half = (1 - t) * 2.4;
        for (let o = -Math.ceil(half); o <= Math.ceil(half); o++) {
          const flicker = Math.random();
          if (Math.abs(o) > half + flicker * 0.6 - 0.3) continue;
          // A ponta da cauda solta faíscas: quanto mais longe da cabeça, mais buracos.
          if (flicker > (1 - t * 0.85) * f * 1.25) continue;
          const tone = Math.min(4, Math.floor(t * 4.2 + Math.abs(o) * 0.5 + flicker * 0.9));
          put(s.x - ux * k - uy * o, s.y - uy * k + ux * o, FLAME[tone]);
        }
      }
      // Cabeça: um disco quase branco por cima da cauda.
      if (f > 0.3) {
        for (let dy = -2; dy <= 2; dy++)
          for (let dx = -2; dx <= 2; dx++) if (dx * dx + dy * dy <= 4.5) put(s.x + dx, s.y + dy, dx * dx + dy * dy <= 1 ? pal[4] : FLAME[0]);
      }
    };

    // ===== laço =====
    let raf = 0;
    let timer = 0;
    let last = 0;
    let lastStill = 0;
    let cost = 0;
    let slow = false;
    let clock = 0; // relógio do céu, em segundos
    let calm = 0;

    const stop = () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      raf = timer = 0;
    };

    const loop = (stamp: number) => {
      raf = 0;
      if (!live.current.active || document.hidden) {
        // Fora da Início as estrelas pedidas não esperam: ao voltar, o céu começa limpo.
        pending = 0;
        shots = [];
        return;
      }
      const now = Date.now();
      if (isReduced()) {
        // Parado: desenha uma vez e só redesenha quando o sol andou ou o tempo mudou. Sem estrelas cadentes.
        pending = 0;
        shots = [];
        if (live.current.dirty || now - lastStill > STILL_EVERY) {
          draw(0, now, 0);
          lastStill = now;
          live.current.dirty = false;
        }
        timer = window.setTimeout(() => {
          timer = 0;
          raf = requestAnimationFrame(loop);
        }, 1000);
        return;
      }
      const gap = stamp - last;
      if (!slow || gap >= 30) {
        const start = performance.now();
        const step = last ? Math.min(3, gap / 16.7) : 1; // quadros de 60 fps desde o último desenho
        // Uma coisa se mexe forte por vez: com estrela no céu, a galáxia, as nuvens e o piscar desaceleram.
        calm += ((shots.length || pending ? 1 : 0) - calm) * Math.min(1, step * 0.06);
        clock += (step / 60) * (1 - 0.7 * calm);
        if (pending && stamp - lastShot > SHOT_GAP && w) {
          spawn();
          pending--;
          lastShot = stamp;
        }
        moveRain(step);
        moveShots(step);
        draw(clock, now, calm);
        last = stamp;
        live.current.dirty = false;
        cost = cost * 0.95 + (performance.now() - start) * 0.05;
        if (cost > SLOW_FRAME) slow = true;
      }
      raf = requestAnimationFrame(loop);
    };

    kick.current = () => {
      if (!raf && !timer && live.current.active && !document.hidden) raf = requestAnimationFrame(loop);
    };

    const onVisible = () => {
      if (document.hidden) stop();
      else {
        last = 0;
        kick.current();
      }
    };

    const ro = new ResizeObserver(() => {
      setup();
      if (raf || timer) {
        stop();
        kick.current();
      } else if (live.current.active) kick.current();
    });
    ro.observe(canvas);
    document.addEventListener("visibilitychange", onVisible);
    const stopListening = onStar(() => {
      if (!live.current.active || isReduced()) return;
      pending = Math.min(pending + 1, SHOWER_MAX);
      kick.current();
    });

    return () => {
      stop();
      stopListening();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisible);
      kick.current = () => {};
    };
  }, []);

  // Ao abrir a Início (uma vez por visita): cada commit das últimas 24 h vira uma estrela, uma atrás da outra.
  // Fica depois do efeito do canvas, que é quem escuta os pedidos.
  useEffect(() => {
    if (!active || showered.current || !recent) return;
    showered.current = true;
    for (let k = 0; k < Math.min(recent.length, SHOWER_MAX); k++) launchStar();
  }, [active, recent]);

  return <canvas ref={canvasRef} className={cx(styles.sky, active && styles.on)} aria-hidden="true" />;
}
