import { CELL_ASPECT, drawCube } from "./sample";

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
