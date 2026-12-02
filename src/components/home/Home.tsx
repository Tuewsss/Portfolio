"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import type { Project } from "@/data/projects";
import { cx } from "@/lib/cx";
import { brandVars } from "@/lib/theme";
import { useMinute } from "@/lib/time";
import { Icon } from "../Icon";
import { Logo } from "../Logo";
import type { UserId } from "../Users";
import { ContactView } from "./ContactView";
import { IdeasView } from "./IdeasView";
import { ProfileView } from "./ProfileView";
import { ProjectsView, type ProjectsViewProps } from "./ProjectsView";
import styles from "./Home.module.css";

export type View = "projetos" | "ideias" | "perfil" | "contato";
export const VIEWS: View[] = ["projetos", "ideias", "perfil", "contato"];
const VIEW_NAMES: Record<View, string> = {
  projetos: "Projetos",
  ideias: "Ideias",
  perfil: "Perfil",
  contato: "Contato",
};

export type InputMode = "kbd" | "pad";
const HINTS: Record<InputMode, [string, string][]> = {
  kbd: [["Enter", "Abrir"], ["Esc", "Voltar"], ["← →", "Navegar"], ["Q E", "Abas"], ["C", "Central"]],
  pad: [["✕", "Abrir"], ["○", "Voltar"], ["◀ ▶", "Navegar"], ["L1 R1", "Abas"], ["PS", "Central"]],
};
const GREETING: Record<UserId, string> = { visitante: "visitante", recrutador: "recrutador(a)", lenda: "lenda" };

type HomeProps = Omit<ProjectsViewProps, "project"> & {
  view: View;
  onView: (v: View) => void;
  projects: Project[];
  user: UserId;
  hint: InputMode;
  trophies: number;
  soundOn: boolean;
  onSound: () => void;
  onControlCenter: () => void;
  /** Esconde a home (projeto aberto ou modo vista). */
  hidden: boolean;
};

export function Home(props: HomeProps) {
  const { view, projects, sel, user, hint, hidden } = props;
  const project = projects[sel] ?? projects[0];

  return (
    <main className={cx(styles.home, hidden && styles.hidden)} aria-label="Portfólio">
      <TopBar {...props} />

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

      <footer className={styles.hints}>
        <div className={styles.keys}>
          {HINTS[hint].map(([key, label]) => (
            <span className={styles.k} key={label}>
              <i className={cx(hint === "pad" && styles.round)}>{key}</i>
              {label}
            </span>
          ))}
        </div>
        <button className={styles.psb} onClick={props.onControlCenter} aria-label="Central de controle" data-cc-toggle>
          <Logo />
        </button>
        <div className={cx(styles.keys, styles.right)}>
          <span className={styles.k}>Olá, {GREETING[user]}</span>
        </div>
      </footer>
    </main>
  );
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

function TopBar({ view, onView, user, trophies, soundOn, onSound, onControlCenter }: HomeProps) {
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
        <div className={styles.clock}>
          {clock}
          {period && <small>{period}</small>}
        </div>
      </div>
    </header>
  );
}
