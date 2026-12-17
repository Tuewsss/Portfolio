import type { Scene, SceneKind } from "@/data/projects";
import { ditherIndex, packPalette, palette, seeded, valueNoise } from "./ascii/dither";

/** Lado da cena, em pixels (o CSS amplia sem suavizar). */
export const SCENE_SIZE = 40;

type Brightness = (x: number, y: number) => number;

/** Coração (a curva clássica): negativo dentro. `cx`, `cy` e `size` em pixels da cena. */
function inHeart(x: number, y: number, cx: number, cy: number, size: number) {
  const hx = (x - cx) / size;
  const hy = -(y - cy) / size;
  const q = hx * hx + hy * hy - 1;
  return q * q * q - hx * hx * hy * hy * hy < 0;
}

/** Brilho (0–1+) de cada desenho. O pontilhado transforma em uma das 5 cores da paleta. */
function drawer(kind: SceneKind): Brightness {
  const c = SCENE_SIZE / 2;
  const polar = (x: number, y: number) => {
    const dx = (x - c) / c;
    const dy = (y - c) / c;
    return { r: Math.hypot(dx, dy), a: Math.atan2(dy, dx) };
  };

  if (kind === "galaxy") {
    // Espiral de 2 braços e um punhado de estrelas.
    const rand = seeded(11);
    const stars = new Set(Array.from({ length: 14 }, () => Math.floor(rand() * SCENE_SIZE * SCENE_SIZE)));
    return (x, y) => {
      if (stars.has(y * SCENE_SIZE + x)) return 1.25;
      const { r, a } = polar(x, y);
      const arm = (0.5 + 0.5 * Math.cos(2 * a - r * 7)) ** 3;
      // Mais clara que a do céu: no cartão pequeno, a galáxia apagada vira só um fundo escuro.
      return (Math.exp(-r * 2.6) + arm * Math.exp(-r * 1.3) * 0.9 * valueNoise(x * 0.3, y * 0.3)) * 1.35 + 0.06;
    };
  }

  if (kind === "rings") {
    // Disco visto de cima: anéis (as trilhas), o furo do eixo e uma fatia acesa (o espaço que está pesando).
    return (x, y) => {
      const { r, a } = polar(x, y);
      if (r < 0.14) return 0.05;
      if (r > 0.96) return 0.02;
      const slice = a > -1.9 && a < -0.9 ? 0.35 : 0;
      return (0.55 + 0.45 * Math.cos(r * 16)) * (1 - r * 0.55) * (0.6 + 0.4 * valueNoise(a * 3, r * 4)) + 0.05 + slice;
    };
  }

  if (kind === "paper") {
    // Folha clara com linhas de texto escuras e o coração vermelho embaixo.
    return (x, y) => {
      if (inHeart(x, y, 20, 28, 7)) return 0.72;
      const line = (y === 8 && x > 6 && x < 34) || (y === 12 && x > 6 && x < 34) || (y === 16 && x > 6 && x < 26);
      if (line) return 0.36;
      return 1.08 + 0.14 * valueNoise(x * 0.18, y * 0.18);
    };
  }

  // clouds: céu clareando para baixo e uma nuvem gorda no meio.
  return (x, y) => {
    const blob =
      Math.hypot((x - 14) / 9, (y - 22) / 6) < 1 ||
      Math.hypot((x - 24) / 10, (y - 19) / 8) < 1 ||
      Math.hypot((x - 30) / 7, (y - 24) / 5) < 1;
    if (blob) return y > 25 ? 1.05 : 1.3;
    return 0.42 + 0.3 * (y / SCENE_SIZE) + 0.08 * valueNoise(x * 0.2, y * 0.2);
  };
}

/** Desenha a cena num canvas de `SCENE_SIZE` × `SCENE_SIZE` (desenho único, parado). */
export function paintScene(ctx: CanvasRenderingContext2D, scene: Scene) {
  const img = ctx.createImageData(SCENE_SIZE, SCENE_SIZE);
  const out = new Uint32Array(img.data.buffer);
  const pal = packPalette(palette(scene.palette));
  const bright = drawer(scene.kind);
  for (let y = 0; y < SCENE_SIZE; y++)
    for (let x = 0; x < SCENE_SIZE; x++) out[y * SCENE_SIZE + x] = pal[ditherIndex(Math.max(0, bright(x, y)), x, y)];
  ctx.putImageData(img, 0, 0);
}
