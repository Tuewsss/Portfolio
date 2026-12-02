import type { Project } from "@/data/projects";
import { Icon } from "./Icon";

/**
 * Símbolo do projeto: a marca dele (SVG em /public) ou, sem marca, o ícone.
 * Sempre um <svg>, para os tamanhos do CSS (`.tile svg`, `.emblem svg`) valerem nos dois casos.
 */
export function ProjectMark({ project, className }: { project: Project; className?: string }) {
  if (project.brand) {
    return (
      <svg className={className} viewBox="0 0 1 1" aria-hidden="true">
        <image href={project.brand.mark} width="1" height="1" />
      </svg>
    );
  }
  return <Icon name={project.icon ?? "peak"} className={className} />;
}
