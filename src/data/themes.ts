import type { Brand } from "./projects";

/** 5 cores: céu (topo, meio, horizonte) e chão (perto, longe). */
export type Palette = [string, string, string, string, string];

/** Efeito visual que acompanha o projeto na página dele. */
export type Effect = "clouds" | "stars" | "glow" | "paper" | "grid" | "none";

/** Fundo claro (texto escuro) ou escuro (texto claro). */
export type Tone = "light" | "dark";

/** Cena de fundo: cor de destaque, paleta e, opcionalmente, um GIF em /public e um efeito no céu. */
export type Theme = {
  id: string;
  accent: string;
  palette: Palette;
  media?: string;
  effect?: Effect;
  /** Fundo liso: substitui o céu em degradê e o efeito. */
  solid?: string;
  /** Nome mostrado no meio do fundo liso, com as cores e a fonte da marca. */
  name?: string;
  brand?: Brand;
};

/** Cenas das telas que não são projeto. */
export const SCENES = {
  start: { id: "start", accent: "#2f6bff", palette: ["#02040b", "#0a1533", "#2d4890", "#0d1634", "#060a1c"] },
  /** Base da tela Início: cada cartão em foco tinge esta paleta com a cor dele (lib/news.ts). */
  inicio: { id: "inicio", accent: "#2f6bff", palette: ["#03050d", "#0b1430", "#26386e", "#0c1430", "#05091a"] },
  ideias: { id: "ideias", accent: "#8fb0ff", palette: ["#04060e", "#111a36", "#3a4f88", "#111833", "#080c1d"] },
  perfil: { id: "perfil", accent: "#9cc6ff", palette: ["#0a1220", "#1d3552", "#8aacc4", "#1b2d45", "#0e1828"] },
  contato: { id: "contato", accent: "#ffc89a", palette: ["#0b1a2e", "#2d5277", "#dcbb96", "#25323f", "#121a22"] },
} satisfies Record<string, Theme>;
