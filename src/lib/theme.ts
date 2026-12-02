import type { CSSProperties } from "react";
import type { Brand } from "@/data/projects";
import { BRAND_FONTS } from "./brandFonts";
import type { Palette, Tone } from "@/data/themes";

/**
 * Marca como variáveis CSS (--b-*): cores, fonte (--b-font) e desenho de fundo (--b-backdrop),
 * para os estilos "com marca" do tile, cartões, palavra gigante e página do projeto.
 */
export function brandVars(b?: Brand): CSSProperties {
  if (!b) return {};
  return {
    "--b-primary": b.primary,
    "--b-ink": b.ink,
    "--b-surface": b.surface,
    "--b-g1": b.gradient[0],
    "--b-g2": b.gradient[1],
    ...(b.font && { "--b-font": BRAND_FONTS[b.font] }),
    ...(b.backdrop && { "--b-backdrop": `url("${b.backdrop}")` }),
  } as CSSProperties;
}

/** Fundo da página do projeto: claro ou escuro, sempre com as cores do projeto. */
export function journeyBackground(p: Palette, tone: Tone = "dark") {
  return tone === "light"
    ? `linear-gradient(160deg, ${p[2]} 0%, color-mix(in srgb, ${p[2]} 55%, ${p[1]}) 100%)`
    : `linear-gradient(160deg, ${p[0]} 0%, ${p[1]} 70%, color-mix(in srgb, ${p[1]} 70%, ${p[2]}) 100%)`;
}

/** Fundo de cena (enquanto não há GIF): céu em degradê, brilho no horizonte e chão. */
export function sceneBackground(p: Palette) {
  return [
    `radial-gradient(ellipse 70% 40% at 50% 61%, color-mix(in srgb, ${p[2]} 55%, transparent), transparent 70%)`,
    `linear-gradient(180deg, ${p[0]} 0%, ${p[1]} 36%, ${p[2]} 60.5%, ${p[3]} 61%, ${p[4]} 100%)`,
  ].join(", ");
}

/** Fundo do tile de um projeto: uma paisagem em miniatura. */
export function tileBackground(p: Palette) {
  return `linear-gradient(165deg, ${p[0]}, ${p[1]} 45%, ${p[2]} 70%, ${p[3]} 71%, ${p[4]})`;
}
