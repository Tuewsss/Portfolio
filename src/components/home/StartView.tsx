"use client";

import { useMemo, type CSSProperties, type ReactNode } from "react";
import { LIVE } from "@/data/live";
import { commitBars, contributionGrid } from "@/lib/ascii/charts";
import { NETWORK_NAMES } from "@/data/posts";
import { PROFILE } from "@/data/profile";
import { cx } from "@/lib/cx";
import type { GitHub, Spotify } from "@/lib/live/types";
import { timeAgo, useLive, type LiveState } from "@/lib/live/useLive";
import { tintPalette, type NewsItem } from "@/lib/news";
import { brandVars, tileBackground } from "@/lib/theme";
import { useMinute } from "@/lib/time";
import { AsciiField } from "../ascii/AsciiField";
import { Icon } from "../Icon";
import { ProjectMark } from "../ProjectMark";
import { codeLink } from "./ProjectsView";
import tiles from "./ProjectsView.module.css";
import styles from "./StartView.module.css";

export type StartViewProps = {
  news: NewsItem[];
  /** Cartão selecionado na fileira Novidades. */
  newsSel: number;
  onNews: (i: number) => void;
  onOpenNews: () => void;
  github: LiveState<GitHub>;
  /** A aba está à vista (só então o Spotify é consultado). */
  active: boolean;
};

/**
 * Tela Início, como a home do PS5: a fileira Novidades no topo, o cartão em foco vira o destaque grande
 * (e tinge o fundo, no Console) e, embaixo, a fileira Agora.
 */
export function StartView({ news, newsSel, onNews, onOpenNews, github, active }: StartViewProps) {
  const nowMs = useMinute() * 60000;
  const item = news[newsSel] ?? news[0];

  return (
    <>
      <div className={tiles.row} aria-label="Novidades">
        {news.map((n, i) => (
          <div
            key={n.id}
            className={cx(tiles.slot, n.kind === "project" && n.project.brand && tiles.branded, i === newsSel && tiles.sel)}
            style={{ "--ac": n.color, ...(n.kind === "project" ? brandVars(n.project.brand) : {}) } as CSSProperties}
          >
            <button
              className={tiles.tile}
              data-news={i}
              data-glow
              style={n.kind === "project" && n.project.brand ? undefined : { background: tileBackground(tileColors(n)) }}
              aria-label={tileLabel(n)}
              aria-current={i === newsSel ? "true" : undefined}
              onClick={() => onNews(i)}
            >
              <TileArt item={n} />
            </button>
            <span className={tiles.tl}>{tileTitle(n)}</span>
          </div>
        ))}
        {!github && <div className={styles.ghost} aria-label="Carregando novidades do GitHub" />}
      </div>

      <div className={styles.stage}>
        <div className={styles.spot} key={item.id} aria-live="polite">
          <Spotlight item={item} nowMs={nowMs} onOpen={onOpenNews} />
        </div>
        {/* Só desenha com a aba à vista: o motor não fica rodando escondido. */}
        {active && item.kind === "repo" && <CommitChart key={`${item.id}-chart`} daily={item.repo.daily} />}
        {active && item.kind === "private" && <CommitChart key={`${item.id}-chart`} daily={item.activity.daily} />}
      </div>

      <section className={styles.now} aria-label="Agora">
        <h2 className={styles.nowTitle}>Agora</h2>
        <div className={styles.nowCards}>
          <SpotifyCard active={active} nowMs={nowMs} />
          <WorkCard />
          <CodeCard state={github} active={active} />
        </div>
      </section>
    </>
  );
}

// ===== fileira Novidades =====

function tileColors(n: NewsItem) {
  return n.kind === "project" ? n.project.palette : tintPalette(n.color);
}

const PRIVATE_TITLE = "Projeto privado";

function tileTitle(n: NewsItem) {
  if (n.kind === "project") return n.project.name;
  if (n.kind === "repo") return n.repo.repo;
  if (n.kind === "private") return PRIVATE_TITLE;
  return NETWORK_NAMES[n.post.network];
}

function tileLabel(n: NewsItem) {
  if (n.kind === "project") return `${n.project.name}, projeto em destaque`;
  if (n.kind === "repo") return `${n.repo.repo}, ${commitsText(n.repo.commitsInWindow)} no GitHub`;
  if (n.kind === "private") return `${PRIVATE_TITLE}, ${contributionsText(n.activity.inWindow)}`;
  return `Post no ${NETWORK_NAMES[n.post.network]}`;
}

function TileArt({ item }: { item: NewsItem }) {
  if (item.kind === "project") return <ProjectMark project={item.project} />;
  if (item.kind === "post") return <Icon name={item.post.network} />;
  const count = item.kind === "repo" ? item.repo.commitsInWindow : item.activity.inWindow;
  return (
    <>
      <Icon name={item.kind === "repo" ? "code" : "lock"} />
      {count > 0 && <span className={styles.badge}>{count}</span>}
    </>
  );
}

const commitsText = (n: number) => (n === 1 ? "1 commit" : `${n} commits`);
const contributionsText = (n: number) => (n === 1 ? "1 contribuição" : `${n} contribuições`);

/** "hoje", "ontem", "há 3 dias" para um dia sem hora ("AAAA-MM-DD", em UTC, como o GitHub conta). */
function daysAgo(day: string, nowMs: number) {
  if (!nowMs) return "";
  const today = new Date(nowMs).toISOString().slice(0, 10);
  const d = Math.round((Date.parse(today) - Date.parse(day)) / 86_400_000);
  if (d <= 0) return "hoje";
  if (d === 1) return "ontem";
  return `há ${d} dias`;
}

/** "há 2 h", "ontem"... ou "em 12 de nov." quando já virou data. */
function when(iso: string, nowMs: number) {
  if (!nowMs) return "";
  const ago = timeAgo(iso, nowMs);
  return /^\d/.test(ago) ? `em ${ago}` : ago;
}

// ===== destaque =====

function Spotlight({ item, nowMs, onOpen }: { item: NewsItem; nowMs: number; onOpen: () => void }) {
  if (item.kind === "project") {
    const p = item.project;
    const code = codeLink(p);
    return (
      <>
        <Meta label="Projeto em destaque" pill={p.status} extra={p.year} />
        <h2>{p.name}</h2>
        <p>{p.desc}</p>
        <div className="btns">
          <button className="btn pri" onClick={onOpen}>
            <i>✕</i> Abrir
          </button>
          {code && (
            <a className="btn gh" href={code} target="_blank" rel="noopener">
              Ver código
            </a>
          )}
        </div>
      </>
    );
  }

  if (item.kind === "repo") {
    const r = item.repo;
    const last = when(r.lastCommitAt, nowMs);
    return (
      <>
        <Meta label="GitHub" pill={r.language} />
        <h2>{r.repo}</h2>
        {r.description && <p>{r.description}</p>}
        <p className={styles.stat}>
          {r.commitsInWindow > 0
            ? `${commitsText(r.commitsInWindow)} em ${LIVE.github.windowDays} dias · último ${last}`
            : `Última atualização ${last}`}
        </p>
        <a className={styles.commit} href={r.lastCommitUrl} target="_blank" rel="noopener">
          {r.lastMessage}
        </a>
        {/* Repositório ligado a um projeto: ✕ abre a página do projeto; o GitHub vira o 2º botão. */}
        <div className="btns">
          {item.project ? (
            <>
              <button className="btn pri" onClick={onOpen}>
                <i>✕</i> Ver projeto
              </button>
              <a className="btn gh" href={r.url} target="_blank" rel="noopener">
                Abrir no GitHub
              </a>
            </>
          ) : (
            <a className="btn pri" href={r.url} target="_blank" rel="noopener">
              <i>✕</i> Abrir no GitHub
            </a>
          )}
        </div>
      </>
    );
  }

  if (item.kind === "private") {
    // Só números: nada de nome, mensagem ou link do repositório. O botão leva ao perfil (onde o calendário
    // também conta as contribuições privadas).
    const a = item.activity;
    return (
      <>
        <Meta label="GitHub" pill="Privado" />
        <h2>{PRIVATE_TITLE}</h2>
        <p>Trabalho em repositório privado: o código e os detalhes ficam fechados, só a contagem aparece.</p>
        <p className={styles.stat}>
          {contributionsText(a.inWindow)} em {LIVE.github.windowDays} dias
          {a.lastDay && ` · última ${daysAgo(a.lastDay, nowMs)}`}
        </p>
        <div className="btns">
          <button className="btn pri" onClick={onOpen}>
            <i>✕</i> Ver perfil no GitHub
          </button>
        </div>
      </>
    );
  }

  const post = item.post;
  const network = NETWORK_NAMES[post.network];
  const date = new Date(`${post.date}T12:00:00`).toLocaleDateString("pt-BR", { day: "numeric", month: "short" });
  return (
    <>
      <Meta label={network} extra={date} />
      <blockquote className={styles.quote}>{post.text}</blockquote>
      <div className="btns">
        <a className="btn pri" href={post.url} target="_blank" rel="noopener">
          <i>✕</i> Abrir no {network}
        </a>
      </div>
    </>
  );
}

/** Commits por dia do repositório em foco, em caracteres azuis (entram decodificando a cada troca). */
function CommitChart({ daily }: { daily: number[] }) {
  const shape = useMemo(() => commitBars(daily), [daily]);
  return (
    <figure className={styles.chart}>
      <AsciiField shape={shape} cell={9} decode={700} radius={110} force={14} />
      <figcaption>
        <span>{daily.length} dias atrás</span>
        <span>hoje</span>
      </figcaption>
    </figure>
  );
}

function Meta({ label, pill, extra }: { label: string; pill?: string | null; extra?: string }) {
  return (
    <div className="meta">
      <span className="dot" />
      <span>{label}</span>
      {pill && <span className="pill">{pill}</span>}
      {extra && <span>{extra}</span>}
    </div>
  );
}

// ===== fileira Agora =====

function NowCard({
  label,
  href,
  className,
  children,
}: {
  label: string;
  href?: string;
  className?: string;
  children: ReactNode;
}) {
  const body = (
    <>
      <span className={styles.label}>{label}</span>
      {children}
    </>
  );
  const cls = cx(styles.card, className);
  return href ? (
    <a className={cls} href={href} target="_blank" rel="noopener" data-now data-glow>
      {body}
    </a>
  ) : (
    <article className={cls} tabIndex={0} data-now data-glow>
      {body}
    </article>
  );
}

/** Carregando, ou a fonte falhou / não foi configurada. */
function Fallback<T>({ state, what }: { state: LiveState<T>; what: string }) {
  if (!state) return <div className={styles.skeleton} aria-label="Carregando" />;
  if (state.ok) return null;
  return <p className={styles.off}>{state.reason === "config" ? `${what} ainda não conectado` : `${what} fora do ar agora`}</p>;
}

function SpotifyCard({ active, nowMs }: { active: boolean; nowMs: number }) {
  const state = useLive<Spotify>(active ? "/api/spotify" : null, 30000);
  const s = state?.ok ? state.data : null;
  const track = s?.track ?? null;
  return (
    <NowCard
      label={s?.playing ? "Tocando agora" : track ? "Ouvido por último" : "Música"}
      href={track?.url}
      className={styles.music}
    >
      <Fallback state={state} what="Spotify" />
      {s && !track && <p className={styles.off}>Nada tocando por aqui</p>}
      {s && track && (
        <div className={styles.track}>
          {track.image && (
            // Capa vinda do Spotify: <img> simples, sem otimizar (domínio externo).
            // eslint-disable-next-line @next/next/no-img-element
            <img className={styles.cover} src={track.image} alt={`Capa de ${track.album}`} />
          )}
          <div className={styles.trackText}>
            <strong>{track.title}</strong>
            <span>{track.artists}</span>
            {!s.playing && s.playedAt && nowMs > 0 && <small>{timeAgo(s.playedAt, nowMs)}</small>}
          </div>
        </div>
      )}
      {s?.playing && (
        <div className={styles.progress}>
          <span style={{ "--p": s.progressMs / s.durationMs } as CSSProperties} />
        </div>
      )}
    </NowCard>
  );
}

function WorkCard() {
  return (
    <NowCard label="Trabalho atual" className={styles.work}>
      <strong className={styles.workTitle}>{PROFILE.work.title}</strong>
      <p className={styles.workText}>{PROFILE.work.text}</p>
    </NowCard>
  );
}

function CodeCard({ state, active }: { state: LiveState<GitHub>; active: boolean }) {
  const g = state?.ok ? state.data : null;
  const cal = g?.calendar;
  const days = cal?.days;
  const shape = useMemo(() => (days ? contributionGrid(days) : null), [days]);
  return (
    <NowCard label={g && !cal ? "Linguagens" : "Contribuições"} href={g?.url} className={styles.code}>
      <Fallback state={state} what="GitHub" />
      {active && shape && (
        <div className={styles.calendar}>
          <AsciiField shape={shape} rows={7} decode={600} radius={60} force={6} glow={0.5} />
        </div>
      )}
      {cal && (
        <p className={styles.stats}>
          <span>
            <strong>{cal.total}</strong> no último ano
          </span>
          <span>
            <strong>{cal.streak}</strong> {cal.streak === 1 ? "dia seguido" : "dias seguidos"}
          </span>
        </p>
      )}
      {g && !cal && <p className={styles.langs}>{g.languages.slice(0, 4).map((l) => l.name).join(" · ")}</p>}
    </NowCard>
  );
}
