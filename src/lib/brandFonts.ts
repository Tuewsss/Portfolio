import { Bricolage_Grotesque, Nunito_Sans, Playfair_Display } from "next/font/google";

// Fontes das marcas dos projetos: só entram na página do projeto que as usa (sem preload no site todo).
// Fonte com licença pendente NÃO entra aqui: usa-se uma gratuita parecida até a licença sair.

/** Parecida com a Avenir (HAdvisory). Trocar pela Avenir LT Pro quando a licença estiver resolvida. */
const nunitoSans = Nunito_Sans({
  subsets: ["latin"],
  weight: ["400", "600", "700", "800"],
  preload: false,
  display: "swap",
});

/** Títulos do DiSpace (guia de design do projeto). */
const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["700", "800"],
  preload: false,
  display: "swap",
});

/** Títulos do TRANSEX RP (o site dele usa Playfair Display). */
const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["700", "800"],
  preload: false,
  display: "swap",
});

export const BRAND_FONTS = {
  "nunito-sans": nunitoSans.style.fontFamily,
  bricolage: bricolage.style.fontFamily,
  playfair: playfair.style.fontFamily,
} as const;

export type BrandFont = keyof typeof BRAND_FONTS;
