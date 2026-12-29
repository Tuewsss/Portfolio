import Link from "next/link";
import { LatestCommit } from "@/components/LatestCommit";
import { LinkPill } from "@/components/LinkPill";
import shell from "@/components/shell.module.css";
import { ThemeToggle } from "@/components/ThemeToggle";
import { CONTACT, PROFILE } from "@/data/profile";
import { PROJECTS } from "@/data/projects";
import { UPDATES } from "@/data/updates";
import { getCurrentYear, shortDate } from "@/lib/date";
import styles from "./page.module.css";

const LATEST_UPDATES = [...UPDATES].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);

// Só aparecem os contatos preenchidos em data/profile.ts.
const CONTACT_LINKS = [
  { label: "GitHub", href: CONTACT.github },
  { label: "LinkedIn", href: CONTACT.linkedin },
  { label: "Instagram", href: CONTACT.instagram },
  { label: "e-mail", href: CONTACT.email && `mailto:${CONTACT.email}` },
].filter((c) => c.href);

export default async function Home() {
  const currentYear = await getCurrentYear();

  return (
    <main className={shell.page}>
      <header className={shell.header}>
        <h1>{PROFILE.shortName}</h1>
        <ThemeToggle />
      </header>
      <p className={styles.intro}>{PROFILE.intro}</p>
      <LatestCommit />

      <section className={shell.section}>
        <h2>Agora</h2>
        <ul className={styles.list}>
          {LATEST_UPDATES.map((u) => (
            <li key={u.date + u.text} className={styles.update}>
              <time dateTime={u.date}>{shortDate(u.date, currentYear)}</time>
              <span>{u.text}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className={shell.section}>
        <h2>Projetos</h2>
        <ul className={styles.list}>
          {PROJECTS.map((p) => (
            <li key={p.id}>
              <Link className={styles.project} href={`/projetos/${p.id}`} prefetch>
                <b>
                  <LinkPill>{p.name}</LinkPill>
                </b>
                <span className={styles.meta}>{p.short}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {CONTACT_LINKS.length > 0 && (
        <footer className={styles.footer}>
          <p>
            Me encontre no{" "}
            {CONTACT_LINKS.map((c, i) => (
              <span key={c.label}>
                {i > 0 && (i === CONTACT_LINKS.length - 1 ? " e " : ", ")}
                <a href={c.href}>
                  <LinkPill>{c.label}</LinkPill>
                </a>
              </span>
            ))}
            .
          </p>
        </footer>
      )}
    </main>
  );
}
