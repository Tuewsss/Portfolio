import type { Project } from "@/data/projects";

/**
 * Um capítulo (uma tela) da página do projeto. Padrão de todos os projetos, curto e sem imagens:
 * capa → a história → como funciona (pastas) → ficha.
 */
export type Chapter = { kind: "cover" } | { kind: "story" } | { kind: "folders" } | { kind: "sheet" };

export const CHAPTER_NAMES: Record<Chapter["kind"], string> = {
  cover: "Capa",
  story: "A história",
  folders: "Como funciona",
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
  if (p.folders?.length) list.push({ kind: "folders" });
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
