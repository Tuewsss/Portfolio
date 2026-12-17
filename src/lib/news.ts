import { POSTS, type Network, type Post } from "@/data/posts";
import { PROJECTS, type Project } from "@/data/projects";
import { SCENES, type Palette, type Theme } from "@/data/themes";
import type { GitHub, RepoActivity } from "./live/types";

/** Um cartão da fileira Novidades da tela Início. */
export type NewsItem =
  | { kind: "project"; id: string; color: string; project: Project }
  | { kind: "repo"; id: string; color: string; repo: RepoActivity }
  | { kind: "post"; id: string; color: string; post: Post };

/** Cores das linguagens (as mesmas do GitHub). */
const LANGUAGE_COLORS: Record<string, string> = {
  TypeScript: "#3178c6",
  JavaScript: "#f1e05a",
  Python: "#3572a5",
  Java: "#b07219",
  "C#": "#178600",
  CSS: "#663399",
  HTML: "#e34c26",
  Go: "#00add8",
  Rust: "#dea584",
  PHP: "#4f5d95",
  Lua: "#000080",
  Shell: "#89e051",
  Kotlin: "#a97bff",
  Dart: "#00b4ab",
  Vue: "#41b883",
};

export const NETWORK_COLORS: Record<Network, string> = {
  x: "#e7e9ea",
  linkedin: "#0a66c2",
  instagram: "#e1306c",
};

/** Projeto do 1º cartão (fixo): o primeiro que não é secreto. */
export const FEATURED = PROJECTS.find((p) => !p.secret) ?? PROJECTS[0];

/**
 * Cartões da fileira: o projeto em destaque primeiro (fixo) e depois repositórios e posts misturados,
 * do mais recente para o mais antigo.
 */
export function buildNews(github: GitHub | null): NewsItem[] {
  const dated: { date: string; item: NewsItem }[] = [
    ...(github?.activity ?? []).map((repo) => ({
      date: repo.lastCommitAt,
      item: {
        kind: "repo" as const,
        id: `repo-${repo.repo}`,
        color: (repo.language && LANGUAGE_COLORS[repo.language]) || "#2f6bff",
        repo,
      },
    })),
    ...POSTS.map((post) => ({
      // Data sem hora: meio-dia, para não virar "ontem" pelo fuso.
      date: new Date(`${post.date}T12:00:00`).toISOString(),
      item: { kind: "post" as const, id: `post-${post.url}`, color: NETWORK_COLORS[post.network], post },
    })),
  ];
  dated.sort((a, b) => b.date.localeCompare(a.date));

  const featured: NewsItem = {
    kind: "project",
    id: `project-${FEATURED.id}`,
    color: FEATURED.brand?.primary ?? FEATURED.accent,
    project: FEATURED,
  };
  return [featured, ...dated.map((d) => d.item)];
}

/** Quanto da cor do cartão entra em cada faixa do fundo (céu alto, meio, horizonte, chão perto, longe). */
const TINT = [16, 26, 44, 20, 12];

/** Paleta escura da Início tingida com uma cor (fundo e tile de repositórios e posts). */
export function tintPalette(color: string): Palette {
  return SCENES.inicio.palette.map((base, i) => `color-mix(in srgb, ${color} ${TINT[i]}%, ${base})`) as Palette;
}

/** Fundo da Início quando o cartão está em foco: sempre escuro, na cor dele (troca com crossfade no Backdrop). */
export function newsTheme(item: NewsItem | undefined): Theme {
  if (!item) return SCENES.inicio;
  return { id: `inicio-${item.id}`, accent: item.color, palette: tintPalette(item.color) };
}
