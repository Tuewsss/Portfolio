import type { SceneKind } from "@/data/projects";
import { seeded } from "./dither";
import { CELL_ASPECT, drawCube, type ShapeDrawer } from "./sample";

// Desenhos para o motor de caracteres, feitos só com linhas e círculos do canvas (sem imagens).
// Tons de cinza: quanto mais claro, mais "aceso" o caractere.

/**
 * Passa a desenhar em unidades quadradas (1 unidade = altura de uma célula), para círculos não
 * saírem achatados. Devolve a largura e a altura da área nessas unidades.
 */
function squareUnits(ctx: CanvasRenderingContext2D, cols: number, rows: number) {
  ctx.setTransform(1 / CELL_ASPECT, 0, 0, 1, 0, 0);
  return { w: cols * CELL_ASPECT, h: rows };
}

const gray = (v: number) => {
  const c = Math.round(v * 255);
  return `rgb(${c} ${c} ${c})`;
};

/** Um controle de videogame genérico, com centro em (x, y) e tamanho `s` (unidades quadradas). */
export function drawPad(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.save();
  ctx.translate(x, y);

  // corpo + as duas pegadas
  ctx.fillStyle = gray(0.55);
  ctx.beginPath();
  ctx.roundRect(-0.8 * s, -0.36 * s, 1.6 * s, 0.56 * s, 0.24 * s);
  ctx.fill();
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(side * 0.56 * s, 0.24 * s, 0.27 * s, 0.46 * s, side * -0.38, 0, Math.PI * 2);
    ctx.fill();
  }

  // direcional (cruz) à esquerda e os quatro botões: vazados (em caracteres, buraco lê melhor)
  ctx.fillStyle = gray(0);
  const arm = 0.27 * s;
  const thick = 0.1 * s;
  ctx.fillRect(-0.47 * s - arm / 2, -0.1 * s - thick / 2, arm, thick);
  ctx.fillRect(-0.47 * s - thick / 2, -0.1 * s - arm / 2, thick, arm);

  for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
    ctx.beginPath();
    ctx.arc(0.47 * s + dx * 0.14 * s, -0.1 * s + dy * 0.14 * s, 0.06 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  // dois analógicos: um anel escuro com o topo do analógico bem aceso
  for (const side of [-1, 1]) {
    ctx.fillStyle = gray(0);
    ctx.beginPath();
    ctx.arc(side * 0.22 * s, 0.17 * s, 0.15 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = gray(0.95);
    ctx.beginPath();
    ctx.arc(side * 0.22 * s, 0.17 * s, 0.09 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Capelo de formatura, com centro do tampo em (x, y) e tamanho `s` (unidades quadradas).
 * Vai de -0,3·s (ponta de cima do tampo) a 0,72·s (fundo da copa) na vertical.
 */
export function drawCap(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.save();
  ctx.translate(x, y);

  // copa (embaixo do tampo)
  ctx.fillStyle = gray(0.45);
  ctx.beginPath();
  ctx.moveTo(-0.46 * s, 0.08 * s);
  ctx.lineTo(-0.46 * s, 0.5 * s);
  ctx.quadraticCurveTo(0, 0.86 * s, 0.46 * s, 0.5 * s);
  ctx.lineTo(0.46 * s, 0.08 * s);
  ctx.closePath();
  ctx.fill();

  // tampo: losango em perspectiva, bem aceso
  ctx.fillStyle = gray(0.95);
  ctx.beginPath();
  ctx.moveTo(0, -0.3 * s);
  ctx.lineTo(0.85 * s, 0);
  ctx.lineTo(0, 0.3 * s);
  ctx.lineTo(-0.85 * s, 0);
  ctx.closePath();
  ctx.fill();

  // botão no centro e a borla caindo pela direita
  ctx.fillStyle = gray(0.3);
  ctx.beginPath();
  ctx.ellipse(0, 0, 0.08 * s, 0.05 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = gray(0.7);
  ctx.lineWidth = 0.05 * s;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0.62 * s, 0.07 * s);
  ctx.lineTo(0.62 * s, 0.48 * s);
  ctx.stroke();
  ctx.fillStyle = gray(0.85);
  ctx.fillRect(0.56 * s, 0.46 * s, 0.12 * s, 0.2 * s);
  ctx.restore();
}

/** Chão quadriculado em perspectiva, da linha do horizonte (`top`, 0–1) até embaixo. */
export function drawHorizon(ctx: CanvasRenderingContext2D, w: number, h: number, top: number) {
  const y0 = h * top;
  const depth = h - y0;
  const cx = w / 2;
  ctx.lineWidth = 1;

  // linhas que fogem para o centro do horizonte
  const lines = 9;
  for (let k = -lines; k <= lines; k++) {
    ctx.strokeStyle = gray(0.3);
    ctx.beginPath();
    ctx.moveTo(cx + k * w * 0.05, y0);
    ctx.lineTo(cx + k * w * 0.22, h);
    ctx.stroke();
  }
  // linhas de lado a lado, cada vez mais juntas perto do horizonte (e mais apagadas)
  const steps = 5;
  for (let j = 0; j <= steps; j++) {
    const p = (j / steps) ** 2;
    ctx.strokeStyle = gray(0.16 + 0.3 * p);
    ctx.beginPath();
    ctx.moveTo(0, y0 + depth * p);
    ctx.lineTo(w, y0 + depth * p);
    ctx.stroke();
  }
}

/**
 * Fundo da tela de perfis. Tela deitada: chão quadriculado embaixo, cubo MM no canto de cima à
 * direita (um pouco cortado na borda) e um controle embaixo à esquerda. Tela em pé (celular):
 * só o cubo, embaixo à direita.
 */
export function drawProfilesScene(ctx: CanvasRenderingContext2D, cols: number, rows: number) {
  const portrait = cols * CELL_ASPECT < rows;
  if (portrait) {
    ctx.globalAlpha = 0.6;
    drawCube(ctx, cols, rows, { size: 0.8, x: 0.86, y: 0.88 });
    return;
  }
  const { w, h } = squareUnits(ctx, cols, rows);
  drawHorizon(ctx, w, h, 0.86);
  drawPad(ctx, w * 0.1, h * 0.64, h * 0.26);

  ctx.globalAlpha = 0.65;
  drawCube(ctx, cols, rows, { size: 0.56, x: 0.87, y: 0.34 });
}

// ===== desenhos dos projetos (cena de cada projeto na apresentação) =====
// Os mesmos conceitos das cenas em pixel dos cartões (lib/pixelScenes.ts), agora em caracteres.
// Cada um recebe o centro (x, y) e o raio `s` (unidades quadradas) e cabe num quadrado de lado 2·s.

/** Quanto do lado menor da área o desenho ocupa (a área do AsciiField sobra 15% em cada lado). */
const ART_FILL = 0.95 / 1.3;

/** Galáxia de dois braços com o núcleo aceso e algumas estrelas soltas (Portfolio). */
function drawGalaxy(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  const core = ctx.createRadialGradient(x, y, 0, x, y, s * 0.38);
  core.addColorStop(0, gray(1));
  core.addColorStop(1, gray(0));
  ctx.fillStyle = core;
  ctx.fillRect(x - s, y - s, 2 * s, 2 * s);

  const rand = seeded(7);
  const dots = 150;
  for (const arm of [0, Math.PI]) {
    for (let i = 0; i < dots; i++) {
      const p = i / dots;
      const r = s * (0.14 + p * 0.84);
      const a = arm + p * Math.PI * 2.2 + (rand() - 0.5) * 0.35;
      ctx.fillStyle = gray((0.9 - p * 0.55) * (0.7 + rand() * 0.3));
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8, s * (0.055 - p * 0.03), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (let i = 0; i < 12; i++) {
    const a = rand() * Math.PI * 2;
    const r = s * (0.5 + rand() * 0.5);
    ctx.fillStyle = gray(0.75 + rand() * 0.25);
    ctx.fillRect(x + Math.cos(a) * r, y + Math.sin(a) * r, 1, 1);
  }
}

/** Disco visto de cima: trilhas, o eixo no meio e uma fatia acesa, o espaço que está pesando (DiSpace). */
function drawRings(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.lineWidth = s * 0.07;
  for (let k = 0; k < 6; k++) {
    ctx.strokeStyle = gray(0.7 - k * 0.07);
    ctx.beginPath();
    ctx.arc(x, y, s * (0.3 + k * 0.13), 0, Math.PI * 2);
    ctx.stroke();
  }
  // fatia acesa: soma luz por cima das trilhas
  ctx.globalCompositeOperation = "lighter";
  ctx.fillStyle = gray(0.35);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.arc(x, y, s, -1.9, -0.9);
  ctx.closePath();
  ctx.fill();
  ctx.globalCompositeOperation = "source-over";
  // eixo: um anel bem aceso com o furo vazio
  ctx.strokeStyle = gray(0.95);
  ctx.lineWidth = s * 0.06;
  ctx.beginPath();
  ctx.arc(x, y, s * 0.13, 0, Math.PI * 2);
  ctx.stroke();
}

/** Coração (duas curvas), com a ponta de cima do meio em (x, y) e largura 2·s. */
function heart(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.bezierCurveTo(x - s * 0.1, y - s * 0.6, x - s, y - s * 0.5, x - s, y + s * 0.05);
  ctx.bezierCurveTo(x - s, y + s * 0.55, x - s * 0.35, y + s * 0.8, x, y + s * 1.15);
  ctx.bezierCurveTo(x + s * 0.35, y + s * 0.8, x + s, y + s * 0.55, x + s, y + s * 0.05);
  ctx.bezierCurveTo(x + s, y - s * 0.5, x + s * 0.1, y - s * 0.6, x, y);
  ctx.fill();
}

/** Onde fica o coração da folha, em fração da área (para a cor de destaque acertar nele). */
export const PAPER_HEART = { y: 0.5 + 0.36 * ART_FILL * 0.5, radius: 0.13 };

/** Folha de papel inclinada, com linhas de texto e o coração embaixo (TRANSEX RP). */
function drawPaper(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.07);
  ctx.fillStyle = gray(0.4);
  ctx.beginPath();
  ctx.roundRect(-0.62 * s, -0.86 * s, 1.24 * s, 1.72 * s, 0.06 * s);
  ctx.fill();
  // linhas de texto: buracos escuros na folha
  ctx.fillStyle = gray(0.08);
  for (const [top, width] of [[-0.6, 0.9], [-0.42, 0.9], [-0.24, 0.6]]) ctx.fillRect(-0.45 * s, top * s, width * s, 0.08 * s);
  ctx.fillStyle = gray(1);
  heart(ctx, 0, 0.2 * s, 0.3 * s);
  ctx.restore();
}

/** Nuvem gorda com a base mais escura e uma nuvenzinha atrás (HAdvisory). */
function drawClouds(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  const cloud = (cx: number, cy: number, k: number) => {
    ctx.beginPath();
    ctx.arc(cx - 0.36 * k, cy + 0.08 * k, 0.32 * k, 0, Math.PI * 2);
    ctx.arc(cx + 0.04 * k, cy - 0.12 * k, 0.46 * k, 0, Math.PI * 2);
    ctx.arc(cx + 0.44 * k, cy + 0.12 * k, 0.28 * k, 0, Math.PI * 2);
    ctx.roundRect(cx - 0.68 * k, cy + 0.05 * k, 1.38 * k, 0.35 * k, 0.17 * k);
    ctx.fill();
  };
  ctx.fillStyle = gray(0.45);
  cloud(x - 0.45 * s, y - 0.6 * s, 0.42 * s);
  ctx.fillStyle = gray(0.92);
  cloud(x, y + 0.12 * s, s * 1.15);
  // sombra embaixo: escurece só onde há nuvem (o fundo preto continua preto)
  ctx.globalCompositeOperation = "multiply";
  ctx.fillStyle = gray(0.6);
  ctx.fillRect(x - s, y + 0.42 * s, 2 * s, s);
  ctx.globalCompositeOperation = "source-over";
}

const ART_DRAW: Record<SceneKind, typeof drawGalaxy> = {
  galaxy: drawGalaxy,
  rings: drawRings,
  paper: drawPaper,
  clouds: drawClouds,
};

/** Desenho do projeto centrado na área. Uma função por tipo, criada uma vez (o AsciiField pede função estável). */
export const PROJECT_ART = Object.fromEntries(
  Object.entries(ART_DRAW).map(([kind, draw]) => [
    kind,
    ((ctx, cols, rows) => {
      const { w, h } = squareUnits(ctx, cols, rows);
      draw(ctx, w / 2, h / 2, (Math.min(w, h) / 2) * ART_FILL);
    }) satisfies ShapeDrawer,
  ]),
) as Record<SceneKind, ShapeDrawer>;
