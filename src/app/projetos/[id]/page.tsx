import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LinkPill } from "@/components/LinkPill";
import { PageHeader } from "@/components/PageHeader";
import shell from "@/components/shell.module.css";
import { PROFILE } from "@/data/profile";
import { PROJECTS } from "@/data/projects";
import styles from "./page.module.css";

// Sem tela de carregamento: as páginas são estáticas, e assim um endereço errado responde 404 de verdade.
export const instant = false;

export function generateStaticParams() {
  return PROJECTS.map(({ id }) => ({ id }));
}

async function findProject(params: PageProps<"/projetos/[id]">["params"]) {
  const { id } = await params;
  return PROJECTS.find((p) => p.id === id) ?? notFound();
}

export async function generateMetadata({ params }: PageProps<"/projetos/[id]">): Promise<Metadata> {
  const project = await findProject(params);
  return { title: `${project.name} — ${PROFILE.shortName}`, description: project.desc };
}

export default async function ProjectPage({ params }: PageProps<"/projetos/[id]">) {
  const project = await findProject(params);
  const links = [
    { label: "Ver o projeto", href: project.demo },
    { label: "Código no GitHub", href: project.repo },
  ].filter((l) => l.href);

  return (
    <main className={shell.page}>
      <PageHeader />
      <h1>{project.name}</h1>
      <p className={styles.meta}>{[project.kind, project.year, project.status].join(" · ")}</p>
      <p className={styles.desc}>{project.desc}</p>

      <section className={shell.section}>
        <h2>O que eu fiz</h2>
        <p className={styles.text}>{project.role}</p>
      </section>

      <section className={shell.section}>
        <h2>Tecnologias</h2>
        <p className={styles.text}>{project.tags.join(", ")}</p>
      </section>

      {links.length > 0 && (
        <section className={shell.section}>
          <h2>Links</h2>
          <ul className={styles.links}>
            {links.map((l) => (
              <li key={l.label}>
                <a href={l.href!}>
                  <LinkPill>{l.label}</LinkPill>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
