"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import type { Project } from "@/data/projects";
import { cx } from "@/lib/cx";
import type { RecentCommit, Weather } from "@/lib/live/types";
import { useLive } from "@/lib/live/useLive";
import { launchStar } from "@/lib/skyEvents";
import { brandVars } from "@/lib/theme";
import { useMinute } from "@/lib/time";
import { Icon } from "../Icon";
import { Logo } from "../Logo";
import { SkyIcon } from "../SkyIcon";
import type { UserId } from "../Users";
import { ContactView } from "./ContactView";
import { IdeasView } from "./IdeasView";
import { LiveSky } from "./LiveSky";
import { ProfileView } from "./ProfileView";
import { ProjectsView, type ProjectsViewProps } from "./ProjectsView";
import { StartView, type StartViewProps } from "./StartView";
import styles from "./Home.module.css";

export type View = "inicio" | "projetos" | "ideias" | "perfil" | "contato";
export const VIEWS: View[] = ["inicio", "projetos", "ideias", "perfil", "contato"];
const VIEW_NAMES: Record<View, string> = {
  inicio: "Início",
  projetos: "Projetos",
  ideias: "Ideias",
  perfil: "Perfil",
  contato: "Contato",
};


type HomeProps = Omit<ProjectsViewProps, "project"> &
  Omit<StartViewProps, "active" | "weather"> & {
  view: View;
  onView: (v: View) => void;
  projects: Project[];
  user: UserId;
  trophies: number;
  soundOn: boolean;
  onSound: () => void;
  onControlCenter: () => void;
  /** Esconde a home (projeto aberto ou modo vista). */
  hidden: boolean;
};

export function Home(props: HomeProps) {
  const { view, projects, sel, hidden } = props;
  const project = projects[sel] ?? projects[0];
  // Um pedido só para a barra de cima, o céu e a legenda da Início.
  const weatherState = useLive<Weather>("/api/clima", 10 * 60000);
  const weather = weatherState?.ok ? weatherState.data : null;
  const startOn = view === "inicio" && !hidden;
  const gh = props.github?.ok ? props.github.data : null;
  useNewCommitStars(gh?.recent);

  return (
    <main className={cx(styles.home, hidden && styles.hidden)} aria-label="Portfólio">
      <LiveSky
        active={startOn}
        weather={weather}
        starCount={gh?.calendar?.total ?? null}
        recent={gh?.recent ?? null}
      />
      <TopBar {...props} weather={weather} />

      {view === "projetos" && !project.solid && (
        <div
          className={cx(styles.big, project.brand && styles.branded)}
          aria-hidden="true"
          key={project.id}
          style={brandVars(project.brand)}
        >
          {[...project.word].map((c, i) => (
            <span key={i} style={{ "--i": i } as CSSProperties}>
              {c}
            </span>
          ))}
        </div>
      )}

      <Section id="inicio" view={view}>
        <StartView {...props} active={startOn} weather={weather} />
      </Section>
      <Section id="projetos" view={view}>
        <ProjectsView {...props} project={project} />
      </Section>
      <Section id="ideias" view={view}>
        <IdeasView />
      </Section>
      <Section id="perfil" view={view} scroll>
        <ProfileView />
      </Section>
      <Section id="contato" view={view} scroll>
        <ContactView />
      </Section>

      <footer className={styles.foot}>
        <button className={styles.psb} onClick={props.onControlCenter} aria-label="Central de controle" data-cc-toggle>
          <Logo />
        </button>
      </footer>
    </main>
  );
}

/**
 * Commit novo (chegou numa atualização do GitHub e não estava na anterior) vira uma estrela cadente.
 * A primeira resposta só marca o que já existe: a chuva da abertura é do LiveSky.
 */
function useNewCommitStars(recent: RecentCommit[] | undefined) {
  const seen = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (!recent) return;
    if (!seen.current) {
      seen.current = new Set(recent.map((c) => c.sha));
      return;
    }
    for (const c of recent) {
      if (seen.current.has(c.sha)) continue;
      seen.current.add(c.sha);
      launchStar();
    }
  }, [recent]);
}

function Section({ id, view, scroll, children }: { id: View; view: View; scroll?: boolean; children: ReactNode }) {
  const on = id === view;
  return (
    <section
      className={cx(styles.view, styles[id], scroll && styles.scroll, on && styles.on)}
      aria-label={VIEW_NAMES[id]}
      inert={!on}
    >
      {children}
    </section>
  );
}

function TopBar({
  view,
  onView,
  user,
  trophies,
  soundOn,
  onSound,
  onControlCenter,
  weather: w,
}: HomeProps & { weather: Weather | null }) {
  const navRef = useRef<HTMLElement>(null);
  const indRef = useRef<HTMLSpanElement>(null);
  const minute = useMinute();
  const now = minute ? new Date(minute * 60000) : null;
  const clock = now ? now.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : "";
  // AM de manhã; PM à tarde e à noite.
  const period = now ? (now.getHours() < 12 ? "AM" : "PM") : "";

  // A linha embaixo da aba ativa desliza até ela.
  useEffect(() => {
    const place = () => {
      const tab = navRef.current?.querySelector<HTMLElement>(`[data-view="${view}"]`);
      const ind = indRef.current;
      if (!tab || !ind) return;
      ind.style.left = `${tab.offsetLeft}px`;
      ind.style.width = `${tab.offsetWidth}px`;
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [view]);

  return (
    <header className={styles.top}>
      <nav className={styles.tabs} aria-label="Seções" ref={navRef}>
        {VIEWS.map((v) => (
          <button
            key={v}
            data-view={v}
            className={cx(styles.tab, v === view && styles.on)}
            aria-current={v === view ? "page" : undefined}
            onClick={() => onView(v)}
          >
            {VIEW_NAMES[v]}
          </button>
        ))}
        <span className={styles.ind} ref={indRef} />
      </nav>
      <div className={styles.status}>
        <button className={cx(styles.ib, styles.hideSm)} onClick={() => onView("perfil")} aria-label="Troféus">
          <Icon name="cup" />
          <span>{trophies}</span>
        </button>
        <button
          className={cx(styles.ib, styles.hideSm)}
          onClick={onSound}
          aria-label={soundOn ? "Desligar som" : "Ligar som"}
        >
          <Icon name={soundOn ? "on" : "off"} />
        </button>
        <button className={styles.me} onClick={onControlCenter} aria-label="Central de controle" data-cc-toggle>
          {user === "lenda" ? "★" : user[0].toUpperCase()}
        </button>
        {w && (
          <span
            className={cx(styles.weather, styles.hideSm)}
            title={`${w.label} · ${w.city}`}
            aria-label={`${w.label}, ${w.temp} graus em ${w.city}`}
          >
            <SkyIcon kind={w.kind} day={w.isDay} className={styles.sky} />
            {w.temp}°
          </span>
        )}
        <div className={styles.clock}>
          {clock}
          {period && <small>{period}</small>}
        </div>
      </div>
    </header>
  );
}
