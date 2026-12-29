import Link from "next/link";
import { PROFILE } from "@/data/profile";
import { LinkPill } from "./LinkPill";
import styles from "./PageHeader.module.css";
import shell from "./shell.module.css";
import { ThemeToggle } from "./ThemeToggle";

/** Topo das páginas internas: o nome volta ao início. */
export function PageHeader() {
  return (
    <header className={shell.header}>
      <Link href="/" className={styles.home}>
        <LinkPill>{PROFILE.shortName}</LinkPill>
      </Link>
      <ThemeToggle />
    </header>
  );
}
