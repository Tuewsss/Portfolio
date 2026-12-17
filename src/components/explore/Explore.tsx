"use client";

import type { CSSProperties, ReactNode } from "react";
import { cx } from "@/lib/cx";
import { useMinute } from "@/lib/time";
import type { GitHub, Spotify, Weather, WeatherKind } from "@/lib/live/types";
import { timeAgo, useLive, type LiveState } from "@/lib/live/useLive";
import styles from "./Explore.module.css";

/**
 * O "Explore": linhas de cartões com o que está acontecendo agora
 * (hora, clima, música, código). Cada cartão busca a sua rota e se vira sozinho se ela falhar.
 */
export function Explore() {
  const minute = useMinute();
  const nowMs = minute * 60000;
  // Os dois cartões de código usam a mesma resposta: uma busca só.
  const github = useLive<GitHub>("/api/github", 10 * 60000);

  return (
    <div className={styles.explore}>
      <Row title="Agora">
        <ClockCard nowMs={nowMs} />
        <WeatherCard />
        <SpotifyCard nowMs={nowMs} />
      </Row>
      <Row title="Código">
        <CommitsCard state={github} nowMs={nowMs} />
        <ActivityCard state={github} />
      </Row>
    </div>
  );
}

function Row({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={styles.row} aria-label={title}>
      <h2 className={styles.rowTitle}>{title}</h2>
      <div className={styles.cards}>{children}</div>
    </section>
  );
}

function Card({
  label,
  className,
  wide,
  href,
  children,
}: {
  label: string;
  className?: string;
  wide?: boolean;
  href?: string;
  children: ReactNode;
}) {
  const body = (
    <>
      <span className={styles.label}>{label}</span>
      {children}
    </>
  );
  const cls = cx(styles.card, wide && styles.wide, className);
  return href ? (
    <a className={cls} href={href} target="_blank" rel="noreferrer">
      {body}
    </a>
  ) : (
    <article className={cls}>{body}</article>
  );
}

/** Cartão enquanto carrega, ou quando a fonte falhou / não foi configurada. */
function Fallback<T>({ state, what }: { state: LiveState<T>; what: string }) {
  if (!state) return <div className={styles.skeleton} aria-label="Carregando" />;
  if (state.ok) return null;
  return (
    <p className={styles.off}>
      <span className={styles.offDot} />
      {state.reason === "config" ? `${what} ainda não conectado` : `${what} fora do ar agora`}
    </p>
  );
}

// ===== hora =====

function ClockCard({ nowMs }: { nowMs: number }) {
  const now = nowMs ? new Date(nowMs) : null;
  const h = now?.getHours() ?? 12;
  const part = h < 5 ? "Madrugada" : h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
  return (
    <Card label="Hoje" className={styles.clock}>
      <strong className={styles.big}>
        {now ? now.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : "--:--"}
      </strong>
      <p className={styles.line}>
        {now ? now.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" }) : " "}
      </p>
      <p className={styles.sub}>{now ? part : " "}</p>
    </Card>
  );
}

// ===== clima =====

function WeatherCard() {
  const state = useLive<Weather>("/api/clima", 10 * 60000);
  const w = state?.ok ? state.data : null;
  return (
    <Card label="Clima" className={cx(styles.weather, w && styles[`sky_${w.kind}`], w && !w.isDay && styles.night)}>
      <Fallback state={state} what="Clima" />
      {w && (
        <>
          <div className={styles.weatherTop}>
            <strong className={styles.big}>{w.temp}°</strong>
            <SkyIcon kind={w.kind} day={w.isDay} />
          </div>
          <p className={styles.line}>{w.label}</p>
          <p className={styles.sub}>
            {w.city} · ↑{w.max}° ↓{w.min}°
          </p>
          <p className={styles.sub}>
            Sensação {w.feels}° · Umidade {w.humidity}% · Vento {w.wind} km/h
          </p>
        </>
      )}
    </Card>
  );
}

function SkyIcon({ kind, day }: { kind: WeatherKind; day: boolean }) {
  const sun = day ? (
    <g className={styles.sun}>
      <circle cx="20" cy="20" r="7" />
      {Array.from({ length: 8 }, (_, i) => (
        <path key={i} d="M20 6v4" transform={`rotate(${i * 45} 20 20)`} />
      ))}
    </g>
  ) : (
    <path className={styles.moon} d="M25 9a11 11 0 1 0 6 18 9 9 0 0 1-6-18z" />
  );
  const cloud = <path className={styles.cloudShape} d="M14 38h22a7 7 0 0 0 0-14 10 10 0 0 0-19-2 8 8 0 0 0-3 16z" />;
  const drops = (
    <g className={styles.drops}>
      <path d="M18 42l-2 5M26 42l-2 5M34 42l-2 5" />
    </g>
  );
  return (
    <svg className={styles.sky} viewBox="0 0 48 50" aria-hidden="true">
      {(kind === "clear" || kind === "partly") && sun}
      {kind !== "clear" && cloud}
      {(kind === "rain" || kind === "storm") && drops}
      {kind === "storm" && <path className={styles.bolt} d="M27 36l-5 8h5l-3 6" />}
    </svg>
  );
}

// ===== música =====

function SpotifyCard({ nowMs }: { nowMs: number }) {
  const state = useLive<Spotify>("/api/spotify", 30000);
  const s = state?.ok ? state.data : null;
  const track = s?.track ?? null;
  return (
    <Card label={s?.playing ? "Ouvindo agora" : "Música"} className={styles.music} href={track?.url}>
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
            <strong className={styles.trackTitle}>{track.title}</strong>
            <span className={styles.line}>{track.artists}</span>
            <span className={styles.sub}>
              {s.playing ? (
                <span className={styles.eq} aria-label="Tocando">
                  <i />
                  <i />
                  <i />
                </span>
              ) : (
                s.playedAt && nowMs > 0 && `Ouvi ${timeAgo(s.playedAt, nowMs)}`
              )}
            </span>
          </div>
        </div>
      )}
      {s?.playing && (
        <div className={styles.progress}>
          <span style={{ "--p": s.progressMs / s.durationMs } as CSSProperties} />
        </div>
      )}
    </Card>
  );
}

// ===== código =====

function CommitsCard({ state, nowMs }: { state: LiveState<GitHub>; nowMs: number }) {
  const g = state?.ok ? state.data : null;
  return (
    <Card label="Últimos commits" wide className={styles.commits}>
      <Fallback state={state} what="GitHub" />
      {g && (
        <ol className={styles.commitList}>
          {g.commits.map((c) => (
            <li key={c.url}>
              <a href={c.url} target="_blank" rel="noreferrer">
                <span className={styles.repo}>{c.repo}</span>
                <span className={styles.msg}>{c.message}</span>
                <time className={styles.sub} dateTime={c.date}>
                  {nowMs > 0 ? timeAgo(c.date, nowMs) : ""}
                </time>
              </a>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}

function ActivityCard({ state }: { state: LiveState<GitHub> }) {
  const g = state?.ok ? state.data : null;
  const cal = g?.calendar;
  // Últimas 26 semanas: cabe no cartão sem ficar miúdo.
  const days = cal ? cal.days.slice(-26 * 7) : [];
  const max = g ? Math.max(1, ...g.languages.map((l) => l.count)) : 1;

  return (
    <Card label={cal ? "Contribuições" : "Linguagens"} className={styles.activity} href={g?.url}>
      <Fallback state={state} what="GitHub" />
      {cal && (
        <>
          <div className={styles.stats}>
            <span>
              <strong>{cal.total}</strong> no último ano
            </span>
            <span>
              <strong>{cal.streak}</strong> {cal.streak === 1 ? "dia seguido" : "dias seguidos"}
            </span>
          </div>
          <div className={styles.heat} aria-label={`${cal.total} contribuições no último ano`}>
            {days.map((d) => (
              <i key={d.date} data-l={d.level} title={`${d.count} em ${d.date}`} />
            ))}
          </div>
        </>
      )}
      {g && !cal && (
        <ul className={styles.langs}>
          {g.languages.slice(0, 5).map((l) => (
            <li key={l.name}>
              <span>{l.name}</span>
              <span className={styles.bar}>
                <span style={{ "--p": l.count / max } as CSSProperties} />
              </span>
              <span className={styles.sub}>{l.count}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
