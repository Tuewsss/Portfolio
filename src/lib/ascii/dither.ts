// Pontilhado (dithering) em pixel: um brilho (0–1+) vira uma de 5 cores da paleta, com a matriz de Bayer 4×4
// decidindo, pixel a pixel, se o tom sobe para o próximo. Usado pelo céu ao vivo da tela Início.

/** Matriz de Bayer 4×4 (limiar = (valor + 0,5) / 16). */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const THRESHOLD = BAYER.map((v) => (v + 0.5) / 16);

/** Quantos tons o brilho 1 alcança (o resto da escala fica para o que brilha mais que 1). */
const SPREAD = 3.2;

export type Rgb = [number, number, number];
/** 5 cores, do mais escuro ao mais claro. */
export type DitherPalette = [Rgb, Rgb, Rgb, Rgb, Rgb];

/** Tom (0–4) do pixel (x, y) para um brilho. */
export function ditherIndex(brightness: number, x: number, y: number): number {
  const v = brightness * SPREAD;
  if (v <= 0) return 0;
  const floor = Math.floor(v);
  const level = floor + (v - floor > THRESHOLD[((y & 3) << 2) | (x & 3)] ? 1 : 0);
  return level > 4 ? 4 : level;
}

export function hexToRgb(hex: string): Rgb {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export const palette = (hexes: [string, string, string, string, string]) => hexes.map(hexToRgb) as DitherPalette;

/** Mistura duas paletas (t = 0 → a, 1 → b). */
export function mixPalette(a: DitherPalette, b: DitherPalette, t: number): DitherPalette {
  return a.map((c, i) => c.map((v, k) => v + (b[i][k] - v) * t)) as DitherPalette;
}

/** Puxa a paleta para o cinza (t = 0 → igual, 1 → cinza puro). */
export function grayPalette(p: DitherPalette, t: number): DitherPalette {
  return p.map(([r, g, b]) => {
    const l = r * 0.3 + g * 0.59 + b * 0.11;
    return [r + (l - r) * t, g + (l - g) * t, b + (l - b) * t];
  }) as DitherPalette;
}

/** Paleta em inteiros de 32 bits, no formato do ImageData (para escrever um pixel de uma vez). */
export function packPalette(p: DitherPalette): Uint32Array {
  return Uint32Array.from(p, ([r, g, b]) => ((255 << 24) | (Math.round(b) << 16) | (Math.round(g) << 8) | Math.round(r)) >>> 0);
}

// ===== ruído =====

export const smoothstep = (a: number, b: number, x: number) => {
  const t = x <= a ? 0 : x >= b ? 1 : (x - a) / (b - a);
  return t * t * (3 - 2 * t);
};

function hash(i: number, j: number) {
  const n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

const mod = (n: number, p: number) => ((n % p) + p) % p;

/**
 * Ruído suave (value noise) que se repete a cada `periodX` × `periodY` unidades da grade (0 = não repete).
 * Repetir deixa o céu deslizar sem emenda: o campo é calculado uma vez e só o deslocamento muda.
 */
export function valueNoise(x: number, y: number, periodX = 0, periodY = 0) {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const fx = x - i;
  const fy = y - j;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const i0 = periodX ? mod(i, periodX) : i;
  const i1 = periodX ? mod(i + 1, periodX) : i + 1;
  const j0 = periodY ? mod(j, periodY) : j;
  const j1 = periodY ? mod(j + 1, periodY) : j + 1;
  const top = hash(i0, j0) * (1 - u) + hash(i1, j0) * u;
  const bottom = hash(i0, j1) * (1 - u) + hash(i1, j1) * u;
  return top * (1 - v) + bottom * v;
}

/** Sorteio com semente (sempre a mesma sequência para a mesma semente). */
export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
