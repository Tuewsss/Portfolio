import { CUBE } from "@/components/brandPaths";

/** Largura de uma célula em relação à altura (proporção de uma fonte monoespaçada). */
export const CELL_ASPECT = 0.62;

/**
 * Desenha uma forma em tons de cinza num canvas escondido em que 1 pixel = 1 célula.
 * Branco = caractere aceso; preto = vazio. Deve ser uma função estável (fora do componente
 * ou com useCallback): trocar a função refaz a amostra.
 */
export type ShapeDrawer = (ctx: CanvasRenderingContext2D, cols: number, rows: number) => void;

/** Roda o desenho no canvas escondido e devolve o brilho (0–1) de cada célula, linha por linha. */
export function sampleShape(draw: ShapeDrawer, cols: number, rows: number): Float32Array<ArrayBuffer> {
  const canvas = document.createElement("canvas");
  canvas.width = cols;
  canvas.height = rows;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, cols, rows);
  ctx.save();
  draw(ctx, cols, rows);
  ctx.restore();

  const data = ctx.getImageData(0, 0, cols, rows).data;
  const out = new Float32Array(cols * rows);
  for (let i = 0; i < out.length; i++) out[i] = data[i * 4] / 255;
  return out;
}

/** Onde a forma fica na grade: tamanho (1 = encosta na borda menor) e centro (0–1 em cada eixo). */
export type Placement = { size?: number; x?: number; y?: number };

let cubePaths: { top: Path2D; left: Path2D; right: Path2D } | null = null;

/**
 * O cubo MM, cada face num tom de cinza (topo claro, esquerda média, direita escura).
 * Os "M" aparecem sozinhos: o preenchimento evenodd deixa os furos das letras vazios.
 * Centro fora de 0–1 ou tamanho > 1 cortam o cubo na borda.
 */
export function drawCube(ctx: CanvasRenderingContext2D, cols: number, rows: number, place: Placement = {}) {
  const { size = 0.8, x = 0.5, y = 0.5 } = place;
  cubePaths ??= { top: new Path2D(CUBE.top), left: new Path2D(CUBE.left), right: new Path2D(CUBE.right) };

  // Na grade, 1 pixel horizontal vale CELL_ASPECT de um vertical: compensa para não esticar o cubo.
  const s = Math.min((cols * CELL_ASPECT) / CUBE.width, rows / CUBE.height) * size;
  const sx = s / CELL_ASPECT;
  const sy = s;
  ctx.setTransform(sx, 0, 0, sy, x * cols - (CUBE.x + CUBE.width / 2) * sx, y * rows - (CUBE.y + CUBE.height / 2) * sy);

  const faces: [Path2D, number][] = [
    [cubePaths.top, 0.95],
    [cubePaths.left, 0.65],
    [cubePaths.right, 0.4],
  ];
  for (const [path, tone] of faces) {
    const v = Math.round(tone * 255);
    ctx.fillStyle = `rgb(${v} ${v} ${v})`;
    ctx.fill(path, "evenodd");
  }
}
