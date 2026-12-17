import type { ContributionDay } from "@/lib/live/types";
import type { ShapeDrawer } from "./sample";

// Gráficos com dados reais, desenhados como formas para o motor de caracteres (1 pixel = 1 célula).
// Cada função devolve um ShapeDrawer: crie com useMemo, para a forma só mudar quando os dados mudarem.

const gray = (ctx: CanvasRenderingContext2D, v: number) => {
  const c = Math.round(Math.min(1, v) * 255);
  ctx.fillStyle = `rgb(${c} ${c} ${c})`;
};

/**
 * Commits por dia em barras: uma coluna por dia, do mais antigo (esquerda) até hoje (direita).
 * Dia sem commit vira um "." no chão, para a linha do tempo aparecer inteira.
 * A altura usa raiz quadrada: um dia com 30 commits não esmaga os dias com 2.
 */
export function commitBars(daily: number[]): ShapeDrawer {
  const max = Math.max(1, ...daily);
  return (ctx, cols, rows) => {
    const slot = cols / daily.length;
    const width = Math.max(1, Math.round(slot * 0.7));
    daily.forEach((count, i) => {
      const x = Math.round(i * slot + (slot - width) / 2);
      if (count === 0) {
        gray(ctx, 0.16);
        ctx.fillRect(x, rows - 1, width, 1);
        return;
      }
      const h = Math.max(1, Math.round((rows - 1) * (0.12 + 0.88 * Math.sqrt(count / max))));
      // Corpo da barra mais apagado; o topo e o dia de hoje mais acesos.
      const today = i === daily.length - 1;
      gray(ctx, today ? 0.8 : 0.6);
      ctx.fillRect(x, rows - h, width, h);
      gray(ctx, 1);
      ctx.fillRect(x, rows - h, width, 1);
    });
  };
}

const LEVEL_TONES = [0.14, 0.4, 0.6, 0.8, 1];
const DAY = 86_400_000;

/**
 * Calendário de contribuições: 7 linhas (domingo em cima) e uma coluna por semana, terminando nesta semana.
 * Mostra quantas semanas couberem na largura (cada semana ocupa 2 colunas: o quadrado e um espaço).
 */
export function contributionGrid(days: ContributionDay[]): ShapeDrawer {
  return (ctx, cols, rows) => {
    if (!days.length) return;
    const weeks = Math.max(1, Math.floor(cols / 2));
    const cellH = rows / 7;
    const lastDate = Date.parse(`${days[days.length - 1].date}T00:00:00Z`);
    const lastDow = new Date(lastDate).getUTCDay();
    const offset = cols - weeks * 2; // sobra: encosta o calendário na direita (hoje fica no canto)
    for (const d of days) {
      const t = Date.parse(`${d.date}T00:00:00Z`);
      const back = Math.round((lastDate - t) / DAY);
      const weekFromEnd = Math.floor((back + (6 - lastDow)) / 7);
      if (weekFromEnd >= weeks) continue;
      const dow = new Date(t).getUTCDay();
      gray(ctx, LEVEL_TONES[d.level]);
      ctx.fillRect(offset + (weeks - 1 - weekFromEnd) * 2, Math.round(dow * cellH), 1, Math.max(1, Math.round(cellH)));
    }
  };
}
