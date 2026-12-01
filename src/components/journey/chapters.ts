import type { Project } from "@/data/projects";

/** Um capítulo (uma tela) da página do projeto. */
export type Chapter =
  | { kind: "cover" }
  | { kind: "story" }
  | { kind: "steps" }
  | { kind: "features" }
  | { kind: "media"; item: { src: string; caption: string }; n: number; total: number }
  | { kind: "role" }
  | { kind: "sheet" };

export const CHAPTER_NAMES: Record<Chapter["kind"], string> = {
  cover: "Capa",
  story: "A história",
  steps: "Como funciona",
  features: "O que ele faz",
  media: "Galeria",
  role: "Meu papel",
  sheet: "Ficha",
};

/** Um trecho da faixa horizontal: um projeto inteiro, a passagem entre dois ou o fim. */
export type Segment =
  | { type: "project"; project: Project; pi: number; start: number; chapters: Chapter[] }
  | { type: "bridge"; from: Project; to: Project; pi: number; start: number }
  | { type: "end"; pi: number; start: number };

/** Capítulos de um projeto: só entram os que têm conteúdo. */
export function chaptersOf(p: Project): Chapter[] {
  const list: Chapter[] = [{ kind: "cover" }];
  if (p.problem) list.push({ kind: "story" });
  if (p.steps?.length) list.push({ kind: "steps" });
  if (p.features?.length) list.push({ kind: "features" });
  p.gallery?.forEach((item, i, all) => list.push({ kind: "media", item, n: i + 1, total: all.length }));
  if (p.role || p.learnings?.length) list.push({ kind: "role" });
  list.push({ kind: "sheet" });
  return list;
}

/**
 * Monta a faixa inteira: projeto → passagem → projeto → ... → fim.
 * Cada tela ocupa 100vw; `start` é a posição da primeira tela de cada trecho.
 */
export function buildJourney(projects: Project[]) {
  const segments: Segment[] = [];
  /** Para cada tela: a qual projeto pertence. */
  const owner: number[] = [];
  let pos = 0;

  projects.forEach((project, pi) => {
    const chapters = chaptersOf(project);
    segments.push({ type: "project", project, pi, start: pos, chapters });
    chapters.forEach(() => owner.push(pi));
    pos += chapters.length;

    const next = projects[pi + 1];
    if (next) {
      segments.push({ type: "bridge", from: project, to: next, pi, start: pos });
      owner.push(pi);
      pos += 1;
    }
  });

  const last = projects.length - 1;
  segments.push({ type: "end", pi: last, start: pos });
  owner.push(last);
  pos += 1;

  return { segments, owner, total: pos };
}
