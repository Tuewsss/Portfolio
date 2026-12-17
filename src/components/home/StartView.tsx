"use client";

import { useEffect, useMemo, useRef, type CSSProperties, type ReactNode } from "react";
import { LIVE } from "@/data/live";
import { commitBars } from "@/lib/ascii/charts";
import { NETWORK_NAMES } from "@/data/posts";
import type { Scene } from "@/data/projects";
import { SCENE_SIZE, paintScene } from "@/lib/pixelScenes";
import { PROFILE } from "@/data/profile";
import { cx } from "@/lib/cx";
import type { GitHub, RecentCommit, Spotify, Weather } from "@/lib/live/types";
import { timeAgo, useLive, type LiveState } from "@/lib/live/useLive";
import { projectOfRepo, tintPalette, type NewsItem } from "@/lib/news";
import { launchStar } from "@/lib/skyEvents";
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
  /** Clima atual (legenda do céu). */
  weather: Weather | null;
};

/**
 * Tela Início, como a home do PS5: a fileira Novidades no topo, o cartão em foco vira o destaque grande
 * (e tinge o fundo, no Console) e, embaixo, a fileira Agora.
 */
export function StartView({ news, newsSel, onNews, onOpenNews, github, active, weather }: StartViewProps) {
  const nowMs = useMinute() * 60000;
  const item: NewsItem | undefined = news[newsSel] ?? news[0];
  const recent = github?.ok ? github.data.recent : null;

  // Trocar de cartão na fileira lança uma estrela no céu (só com a aba à vista; a primeira montagem não conta).
  const shown = useRef<string | null>(null);
  useEffect(() => {
    if (!item || !active) return;
    if (shown.current && shown.current !== item.id) launchStar();
    shown.current = item.id;
  }, [item, active]);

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
              <TileArt item={n} selected={i === newsSel} />
            </button>
            <span className={tiles.tl}>{tileTitle(n)}</span>
          </div>
        ))}
        {!github && <div className={styles.ghost} aria-label="Carregando novidades do GitHub" />}
      </div>

      {/* Fileira vazia (GitHub carregando ou fora do ar): o palco fica vazio, sem destaque. */}
      <div className={styles.stage}>
        {item && (
          <div className={styles.spot} key={item.id} aria-live="polite">
            <Spotlight item={item} nowMs={nowMs} onOpen={onOpenNews} active={active} />
          </div>
        )}
        <div className={styles.skyInfo}>
          <CommitNotice recent={recent} nowMs={nowMs} />
          <SkyCaption weather={weather} nowMs={nowMs} />
        </div>
      </div>

      <section className={styles.now} aria-label="Agora">
        <h2 className={styles.nowTitle}>Agora</h2>
        <div className={styles.nowCards}>
          <SpotifyCard active={active} nowMs={nowMs} />
          <WorkCard />
          <CodeCard state={github} />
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

/**
 * Arte do cartão. Repositório ligado a um projeto com cena: a cena em pixel do projeto. O número no canto
 * vira "39 commits" no cartão selecionado.
 */
function TileArt({ item, selected }: { item: NewsItem; selected: boolean }) {
  if (item.kind === "project") return <ProjectMark project={item.project} />;
  if (item.kind === "post") return <Icon name={item.post.network} />;
  const count = item.kind === "repo" ? item.repo.commitsInWindow : item.activity.inWindow;
  const scene = item.kind === "repo" ? item.project?.scene : undefined;
  const unit = item.kind === "repo" ? (count === 1 ? "commit" : "commits") : count === 1 ? "contribuição" : "contribuições";
  return (
    <>
      {scene ? <PixelScene scene={scene} /> : <Icon name={item.kind === "repo" ? "code" : "lock"} />}
      {count > 0 && (
        <span className={styles.badge}>
          {count}
          {selected && ` ${unit}`}
        </span>
      )}
    </>
  );
}

/** Cena em pixel do projeto (40×40, desenhada uma vez; o CSS amplia sem suavizar). */
function PixelScene({ scene }: { scene: Scene }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (ctx) paintScene(ctx, scene);
  }, [scene]);
  return <canvas ref={ref} className={styles.scene} width={SCENE_SIZE} height={SCENE_SIZE} aria-hidden="true" />;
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

function Spotlight({
  item,
  nowMs,
  onOpen,
  active,
}: {
  item: NewsItem;
  nowMs: number;
  onOpen: () => void;
  /** Só desenha o pulso com a aba à vista: o motor não fica rodando escondido. */
  active: boolean;
}) {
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
        {/* Descrição em português do projeto ligado; a do GitHub fica de reserva. */}
        {(item.project?.desc ?? r.description) && <p>{item.project?.desc ?? r.description}</p>}
        <Pulse
          stat={
            r.commitsInWindow > 0
              ? `${commitsText(r.commitsInWindow)} em ${LIVE.github.windowDays} dias · último ${last}`
              : `Última atualização ${last}`
          }
          daily={r.daily}
          active={active}
        >
          <a className={styles.commit} href={r.lastCommitUrl} target="_blank" rel="noopener">
            {r.lastMessage}
          </a>
        </Pulse>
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
        <Pulse
          stat={`${contributionsText(a.inWindow)} em ${LIVE.github.windowDays} dias${a.lastDay ? ` · última ${daysAgo(a.lastDay, nowMs)}` : ""}`}
          daily={a.daily}
          active={active}
        />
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

/**
 * Painel escuro com os números do cartão em foco e o pulso: commits por dia em caracteres azuis
 * (entram decodificando a cada troca, porque o destaque é remontado).
 */
function Pulse({ stat, daily, active, children }: { stat: string; daily: number[]; active: boolean; children?: ReactNode }) {
  const shape = useMemo(() => commitBars(daily), [daily]);
  return (
    <div className={styles.pulse}>
      <div className={styles.pulseHead}>
        <span className={styles.stat}>{stat}</span>
        <span className={styles.pulseLabel}>pulso · {daily.length} dias</span>
      </div>
      <div className={styles.chart} aria-hidden="true">
        {active && <AsciiField shape={shape} cell={9} decode={700} radius={90} force={10} />}
      </div>
      {children}
    </div>
  );
}

/**
 * Último commit das 24 h ("> novo commit · Portfolio · há 2 h"), acima da legenda do céu. Quando chega um
 * commit novo, o aviso entra de novo (a key é o commit) junto com a estrela no céu.
 */
function CommitNotice({ recent, nowMs }: { recent: RecentCommit[] | null; nowMs: number }) {
  const latest = recent?.at(-1);
  if (!latest || !nowMs || nowMs - Date.parse(latest.at) > LIVE.github.recentHours * 3_600_000) return null;
  const name = projectOfRepo(latest.repoUrl)?.name ?? latest.repo;
  return (
    <p className={styles.notice} key={latest.sha} role="status">
      &gt; novo commit · {name} · {timeAgo(latest.at, nowMs)}
    </p>
  );
}

/** Legenda do céu: de onde ele é e a hora de lá (o céu mostra a cidade do Mateus, não a do visitante). */
function SkyCaption({ weather, nowMs }: { weather: Weather | null; nowMs: number }) {
  if (!nowMs) return null;
  const time = new Date(nowMs).toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: LIVE.weather.timezone,
  });
  const city = LIVE.weather.city.split(",")[0];
  return (
    <p className={styles.caption}>
      céu agora em {city} · {time}
      {weather && ` · ${weather.label.toLowerCase()}`}
    </p>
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
  aside,
  children,
}: {
  label: string;
  href?: string;
  className?: string;
  /** Imagem à esquerda (capa da música): o rótulo e o texto vão para a coluna ao lado. */
  aside?: ReactNode;
  children: ReactNode;
}) {
  const text = (
    <>
      <span className={styles.label}>{label}</span>
      {children}
    </>
  );
  const body = aside ? (
    <div className={styles.withAside}>
      {aside}
      <div className={styles.asideText}>{text}</div>
    </div>
  ) : (
    text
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

/** Enquanto a fonte carrega. Se ela falhar (ou faltar a chave), o cartão some: a tela principal nunca diz "fora do ar". */
function Loading() {
  return <div className={styles.skeleton} aria-label="Carregando" />;
}

function SpotifyCard({ active, nowMs }: { active: boolean; nowMs: number }) {
  const state = useLive<Spotify>(active ? "/api/spotify" : null, 30000);
  if (state && !state.ok) return null;
  const s = state?.ok ? state.data : null;
  const track = s?.track ?? null;
  return (
    <NowCard
      label={s?.playing ? "Tocando agora" : track ? "Ouvido por último" : "Música"}
      href={track?.url}
      className={styles.music}
      aside={
        track?.image ? (
          // Capa vinda do Spotify: <img> simples, sem otimizar (domínio externo).
          // eslint-disable-next-line @next/next/no-img-element
          <img className={styles.cover} src={track.image} alt={`Capa de ${track.album}`} />
        ) : undefined
      }
    >
      {!state && <Loading />}
      {s && !track && <p className={styles.off}>Nada tocando por aqui</p>}
      {s && track && (
        <>
          <strong className={styles.cardTitle}>{track.title}</strong>
          <span className={styles.cardText}>
            {track.artists}
            {!s.playing && s.playedAt && nowMs > 0 && ` · ${timeAgo(s.playedAt, nowMs)}`}
          </span>
        </>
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
    <NowCard label="Trabalho atual">
      <strong className={styles.cardTitle}>{PROFILE.work.title}</strong>
      <span className={styles.cardText}>{PROFILE.work.text}</span>
    </NowCard>
  );
}

function CodeCard({ state }: { state: LiveState<GitHub> }) {
  if (state && !state.ok) return null;
  const g = state?.ok ? state.data : null;
  const cal = g?.calendar;
  return (
    <NowCard label={g && !cal ? "Linguagens" : "Contribuições"} href={g?.url}>
      {!state && <Loading />}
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
      {cal && <span className={styles.cardText}>Cada contribuição é uma estrela do céu.</span>}
      {g && !cal && <p className={styles.langs}>{g.languages.slice(0, 4).map((l) => l.name).join(" · ")}</p>}
    </NowCard>
  );
}
