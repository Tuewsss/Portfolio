"use client";

import { LIVE } from "@/data/live";
import type { GitHub } from "@/lib/live/types";
import { timeAgo, useLive } from "@/lib/live/useLive";
import styles from "./LatestCommit.module.css";

function commitText(repo: string, at: string): string {
  const when = timeAgo(at, Date.now());
  // Depois de uma semana, timeAgo devolve uma data ("12 de nov.").
  return `Último commit ${/^\d/.test(when) ? `em ${when}` : when}, em ${repo}`;
}

/** Último commit público. O espaço da linha fica reservado, para a página não pular quando o texto chega. */
export function LatestCommit() {
  const live = useLive<GitHub>("/api/github", LIVE.github.pollMs);
  const latest = live?.ok ? live.data.activity[0] : undefined;

  return <p className={styles.line}>{latest && commitText(latest.repo, latest.lastCommitAt)}</p>;
}
