"use client";

import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { FRAGMENTS } from "@/data/accessKey";
import { LIVE } from "@/data/live";
import { PROJECTS, type Project } from "@/data/projects";
import { SCENES, type Theme } from "@/data/themes";
import { isLegendUnlocked } from "@/lib/accessKey";
import type { GitHub } from "@/lib/live/types";
import { useLive } from "@/lib/live/useLive";
import { isReduced } from "@/lib/motion";
import { buildNews, newsTheme } from "@/lib/news";
import { sfx, unlockAudio } from "@/lib/sound";
import { getSave, updateSave, useSave } from "@/lib/storage";
import { pushToast } from "@/lib/toasts";
import { unlock } from "@/lib/unlock";
import { Backdrop } from "./Backdrop";
import { Boot } from "./Boot";
import { ControlCenter, type ControlAction } from "./ControlCenter";
import { Cursor } from "./Cursor";
import { Home, VIEWS, type View } from "./home/Home";
import { ProjectJourney, type JourneyControls } from "./journey/ProjectJourney";
import { KeyDial, type DialControls } from "./KeyDial";
import { Meteors } from "./Meteors";
import { Presentation, type PresentationControls } from "./presentation/Presentation";
import { Toasts } from "./Toasts";
import { Users, type UserId } from "./Users";

type Screen = "boot" | "users" | "home";
/** Ações do "controle", vindas do teclado ou do gamepad. */
type Action = "left" | "right" | "up" | "down" | "ok" | "back" | "l1" | "r1" | "home";

const KEYMAP: Record<string, Action> = {
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "up",
  ArrowDown: "down",
  Enter: "ok",
  " ": "ok",
  Escape: "back",
  Backspace: "back",
  q: "l1",
  Q: "l1",
  "[": "l1",
  e: "r1",
  E: "r1",
  "]": "r1",
  c: "home",
  C: "home",
};

// Botões no layout padrão de gamepad (✕ ○ L1 R1, direcional, PS e Options).
const PADMAP: Record<number, Action> = {
  0: "ok",
  1: "back",
  4: "l1",
  5: "r1",
  12: "up",
  13: "down",
  14: "left",
  15: "right",
  16: "home",
  9: "home",
};

const KONAMI = ["arrowup", "arrowup", "arrowdown", "arrowdown", "arrowleft", "arrowright", "arrowleft", "arrowright", "b", "a"];

/** Projetos visíveis agora (o secreto só depois de encontrado). */
const visibleProjects = () => PROJECTS.filter((p) => !p.secret || getSave().secret);

const all = <T extends HTMLElement>(selector: string) => [...document.querySelectorAll<T>(selector)];

/** Move o foco entre os elementos de uma lista (com volta ao início). */
function cycleFocus(selector: string, dir: -1 | 1, wrap = true) {
  const list = all(selector);
  if (!list.length) return null;
  const cur = list.indexOf(document.activeElement as HTMLElement);
  let next = cur < 0 ? (dir > 0 ? 0 : list.length - 1) : cur + dir;
  next = wrap ? (next + list.length) % list.length : Math.max(0, Math.min(list.length - 1, next));
  list[next].focus({ preventScroll: true });
  return list[next];
}

/**
 * O "console": guarda o estado da visita e traduz teclado, mouse e controle
 * em ações (navegar, abrir, voltar, trocar de aba...).
 */
export function Console() {
  const save = useSave();
  const [screen, setScreen] = useState<Screen>("boot");
  const [user, setUser] = useState<UserId>("visitante");
  const [view, setView] = useState<View>("inicio");
  const [sel, setSel] = useState(0);
  const [newsSel, setNewsSel] = useState(0);
  const [overlay, setOverlay] = useState<"launch" | "cc" | "dial" | "show" | null>(null);
  /** Projeto aberto: de onde veio o tile (animação) e de qual aba (para devolver o foco ao fechar). */
  const [launch, setLaunch] = useState<{ project: Project; from: DOMRect; origin: View } | null>(null);
  const [calm, setCalm] = useState(false);
  const [zenSince, setZenSince] = useState(0);
  const [nudge, setNudge] = useState(0);
  const [edgeWhisper, setEdgeWhisper] = useState("");
  const [newSlot, setNewSlot] = useState(-1);
  const [meteors, setMeteors] = useState(0);

  const lastInput = useRef<"kbd" | "pad" | "mouse">("kbd");
  const navCount = useRef(0);
  const edgeHits = useRef(0);
  const visited = useRef(new Set<View>());
  const konamiKeys = useRef<string[]>([]);
  const journey = useRef<JourneyControls>(null);
  const dial = useRef<DialControls>(null);
  const show = useRef<PresentationControls>(null);

  const projects = useMemo(() => PROJECTS.filter((p) => !p.secret || save.secret), [save.secret]);
  /** Projetos da página de apresentação (o secreto não entra na viagem). */
  const journeyProjects = useMemo(() => PROJECTS.filter((p) => !p.secret), []);
  const soundOn = save.snd !== false;

  // Novidades da tela Início. A busca começa depois do boot (o boot só mostra dados locais).
  const github = useLive<GitHub>(screen === "boot" ? null : "/api/github", LIVE.github.pollMs);
  const news = useMemo(() => buildNews(github?.ok ? github.data : null), [github]);
  /** Cartão selecionado, ajustado se a fileira encolher numa atualização. */
  const nsel = Math.min(newsSel, news.length - 1);

  useEffect(() => {
    document.body.classList.toggle("calm", calm);
  }, [calm]);

  // Troféus dos easter eggs: entregues ao chegar nos perfis (não aparecem por cima do boot).
  useEffect(() => {
    if (screen !== "users") return;
    const s = getSave();
    for (const f of FRAGMENTS) if (s.eggs?.includes(f.egg)) unlock(f.trophy);
  }, [screen]);

  // ===== ações =====

  function setInput(src: "kbd" | "pad" | "mouse") {
    lastInput.current = src;
  }

  function countNav() {
    navCount.current++;
    if (lastInput.current !== "mouse" && navCount.current >= 8) unlock("keys");
  }

  function goView(v: View, sound = true) {
    if (v === view) return;
    setView(v);
    visited.current.add(v);
    if (visited.current.size >= VIEWS.length) unlock("tour");
    if (sound) sfx.move();
  }

  function select(i: number, sound = true) {
    const list = visibleProjects();
    i = Math.max(0, Math.min(list.length - 1, i));
    setSel(i);
    if (sound && i !== sel) sfx.move();
    requestAnimationFrame(() => {
      const tile = all("[data-tile]")[i];
      if (!tile) return;
      tile.scrollIntoView({ inline: "nearest", block: "nearest", behavior: isReduced() ? "auto" : "smooth" });
      if (lastInput.current !== "mouse") tile.focus({ preventScroll: true });
    });
  }

  /** Mostra o projeto secreto "Fora do mapa". */
  function reveal(byEdge: boolean) {
    if (!getSave().secret) {
      updateSave({ secret: true });
      const last = visibleProjects().length - 1;
      setNewSlot(last);
      if (screen === "home" && view === "projetos") select(last, false);
    }
    if (byEdge) unlock("edge");
  }

  /** Insistiu em ir para a direita depois do último projeto. */
  function hitEdge() {
    setNudge((n) => n + 1);
    sfx.error();
    if (getSave().secret) return;
    edgeHits.current++;
    if (edgeHits.current === 2) setEdgeWhisper("Tem certeza que acabou?");
    if (edgeHits.current >= 3) {
      setEdgeWhisper("");
      reveal(true);
    }
  }

  function launchProject(p: Project, tile: HTMLElement, origin: View) {
    setLaunch({ project: p, from: tile.getBoundingClientRect(), origin });
    setOverlay("launch");
    sfx.ok();
    unlock("open");
  }

  function openProject(i = sel) {
    const p = visibleProjects()[i];
    const tile = all("[data-tile]")[i];
    if (!p || p.secret || !tile) return;
    launchProject(p, tile, "projetos");
  }

  /** Fecha a página do projeto e seleciona, na home, o projeto em que a pessoa parou. */
  function closeProject(i = sel) {
    const origin = launch?.origin;
    setOverlay(null);
    setLaunch(null);
    sfx.back();
    if (origin === "inicio") {
      requestAnimationFrame(() => all("[data-news]")[nsel]?.focus({ preventScroll: true }));
      return;
    }
    if (i !== sel) select(i, false);
    else requestAnimationFrame(() => all("[data-tile]")[i]?.focus({ preventScroll: true }));
  }

  // ===== tela Início =====

  function selectNews(i: number, sound = true) {
    i = Math.max(0, Math.min(news.length - 1, i));
    setNewsSel(i);
    if (sound && i !== nsel) sfx.move();
    requestAnimationFrame(() => {
      const tile = all("[data-news]")[i];
      if (!tile) return;
      tile.scrollIntoView({ inline: "nearest", block: "nearest", behavior: isReduced() ? "auto" : "smooth" });
      if (lastInput.current !== "mouse") tile.focus({ preventScroll: true });
    });
  }

  /**
   * ✕ no cartão: projeto (ou repositório ligado a um projeto) abre a página do projeto; repositório e post abrem
   * o link numa aba nova; o cartão privado abre o perfil do GitHub (nunca o repositório).
   */
  function openNews(i = nsel) {
    const item = news[i];
    if (!item) return;
    const project = item.kind === "project" || item.kind === "repo" ? item.project : undefined;
    if (project) {
      const tile = all("[data-news]")[i];
      if (tile) launchProject(project, tile, "inicio");
      return;
    }
    const url =
      item.kind === "repo"
        ? item.repo.url
        : item.kind === "post"
          ? item.post.url
          : github?.ok
            ? github.data.url
            : null;
    if (!url) return;
    // Pelo controle, o navegador pode bloquear a aba nova (aperto de botão não conta como gesto do usuário).
    window.open(url, "_blank", "noopener");
    sfx.ok();
  }

  function clickNews(i: number) {
    lastInput.current = "mouse";
    if (i !== nsel) selectNews(i);
    else openNews(i);
  }

  /** Setas e ✕ na Início: fileira Novidades (selecionada) ou fileira Agora (foco do navegador). */
  function actStart(a: Action): boolean {
    const inNow = !!(document.activeElement as HTMLElement | null)?.closest?.("[data-now]");
    if (inNow) {
      if (a === "left" || a === "right") {
        const card = cycleFocus("[data-now]", a === "left" ? -1 : 1, false);
        card?.scrollIntoView({ inline: "nearest", block: "nearest", behavior: isReduced() ? "auto" : "smooth" });
        sfx.move();
        countNav();
      } else if (a === "up") selectNews(nsel);
      else if (a === "ok") (document.activeElement as HTMLElement).click();
      else return a === "down";
      return true;
    }
    if (a === "left" || a === "right") {
      selectNews(nsel + (a === "left" ? -1 : 1));
      countNav();
    } else if (a === "down") {
      const card = all("[data-now]")[0];
      card?.focus({ preventScroll: true });
      card?.scrollIntoView({ block: "nearest", behavior: isReduced() ? "auto" : "smooth" });
      sfx.move();
    } else if (a === "ok") openNews();
    else return false;
    return true;
  }

  function controlCenter(open: boolean, quiet = false) {
    if (open && screen !== "home") return;
    setOverlay(open ? "cc" : null);
    if (open) sfx.ok();
    else if (!quiet) sfx.back();
  }

  function setSound(on: boolean) {
    updateSave({ snd: on });
    if (on) {
      unlockAudio();
      sfx.ok();
    }
  }

  function startZen() {
    controlCenter(false, true);
    setZenSince(Date.now());
    sfx.ok();
  }

  function endZen() {
    if (!zenSince || Date.now() - zenSince < 600) return false;
    setZenSince(0);
    sfx.back();
    return true;
  }

  // ===== apresentação (modo espectador) =====

  function openShow() {
    updateSave({ presented: true });
    setOverlay("show");
  }

  /** Sai da apresentação para o portfólio (foco no primeiro cartão da Início). */
  function closeShow() {
    setOverlay(null);
    sfx.ok();
    if (view === "inicio") requestAnimationFrame(() => all("[data-news]")[nsel]?.focus({ preventScroll: true }));
  }

  function onControl(a: ControlAction) {
    if (a === "show") {
      controlCenter(false, true);
      openShow();
      sfx.ok();
    }
    if (a === "snd") setSound(!soundOn);
    if (a === "calm") setCalm((c) => !c);
    if (a === "zen") startZen();
    if (a === "tro") {
      controlCenter(false, true);
      goView("perfil");
    }
    if (a === "boot") {
      // Reiniciar = ligar o console de novo: o Recrutador volta a ver a apresentação ao entrar.
      updateSave({ presented: false });
      controlCenter(false, true);
      setScreen("boot");
    }
    if (a === "x") controlCenter(false);
  }

  function chooseUser(u: UserId) {
    if (u === "lenda" && !isLegendUnlocked(getSave())) {
      sfx.ok();
      setOverlay("dial");
      return false;
    }
    sfx.ok();
    setUser(u);
    setScreen("home");
    setView("inicio");
    visited.current.add("inicio");
    // Recrutador na primeira visita: assiste à apresentação antes (depois, cai na Início como todos).
    if (u === "recrutador" && !getSave().presented) openShow();
    window.setTimeout(() => unlock("start"), 1400);
    return true;
  }

  /** Fecha a chave de acesso e devolve o foco ao perfil secreto. */
  function closeDial() {
    setOverlay(null);
    sfx.back();
    requestAnimationFrame(() => all("[data-user]")[2]?.focus({ preventScroll: true }));
  }

  function clickTile(i: number) {
    lastInput.current = "mouse";
    if (i !== sel) return select(i);
    if (visibleProjects()[i]?.secret) select(0);
    else openProject(i);
  }

  function checkKonami(key: string) {
    konamiKeys.current = [...konamiKeys.current, key.toLowerCase()].slice(-KONAMI.length);
    if (konamiKeys.current.join() !== KONAMI.join()) return;
    konamiKeys.current = [];
    setMeteors(Date.now());
    window.setTimeout(() => setMeteors(0), 6000);
    unlock("konami");
    reveal(false);
  }

  /** Executa uma ação do "controle". Retorna true se ela foi usada. */
  function act(a: Action, src: "kbd" | "pad"): boolean {
    setInput(src);
    if (zenSince) {
      endZen();
      return true;
    }
    if (screen === "boot") return false;

    if (overlay === "dial") {
      if (a === "back" || a === "home") closeDial();
      else if (a === "left" || a === "right") dial.current?.move(a === "left" ? -1 : 1, 0);
      else if (a === "up" || a === "down") dial.current?.move(0, a === "up" ? -1 : 1);
      else if (a === "ok") (document.activeElement as HTMLElement | null)?.closest<HTMLElement>("[data-key]")?.click();
      else return false;
      return true;
    }

    if (screen === "users") {
      if (a === "left" || a === "right") {
        cycleFocus("[data-user]", a === "left" ? -1 : 1);
        sfx.move();
        return true;
      }
      if (a === "ok") {
        const users = all("[data-user]");
        (users.find((u) => u === document.activeElement) ?? users[0])?.click();
        return true;
      }
      return false;
    }

    if (overlay === "show") {
      const p = show.current;
      if (!p) return false;
      if (a === "back" || a === "home") p.back();
      else if (a === "l1" || a === "r1") p.step(a === "l1" ? -1 : 1);
      else if (a === "left" || a === "right") {
        const dir = a === "left" ? -1 : 1;
        if (!p.move(dir)) p.step(dir);
      } else if (a === "ok") p.ok();
      else return false;
      return true;
    }

    if (overlay === "launch") {
      // Página do projeto: ← → (segurar) e o analógico são lidos pela própria página, como uma câmera.
      if (a === "back" || a === "home") {
        if (journey.current) journey.current.close();
        else closeProject();
      } else if (a === "l1" || a === "r1") journey.current?.jump(a === "l1" ? -1 : 1);
      else if (a === "ok") journey.current?.next();
      else if (a === "up" || a === "down") return journey.current?.pick(a === "up" ? -1 : 1) ?? false;
      else if (a === "left" || a === "right") countNav();
      else return false;
      return true;
    }

    if (overlay === "cc") {
      if (a === "back" || a === "home") controlCenter(false);
      else if (a === "left" || a === "right") {
        cycleFocus("[data-cc]", a === "left" ? -1 : 1);
        sfx.move();
      } else if (a === "ok") {
        const items = all("[data-cc]");
        (items.find((b) => b === document.activeElement) ?? items[0])?.click();
      } else return false;
      return true;
    }

    if (a === "home") {
      controlCenter(true);
      return true;
    }
    if (a === "l1" || a === "r1") {
      const i = VIEWS.indexOf(view) + (a === "l1" ? -1 : 1);
      goView(VIEWS[(i + VIEWS.length) % VIEWS.length]);
      countNav();
      return true;
    }
    if (a === "back") {
      if (view === "inicio") return false;
      goView("inicio");
      return true;
    }

    if (view === "inicio") return actStart(a);

    if (view === "projetos") {
      if (a === "left") select(sel - 1);
      else if (a === "right") {
        if (sel >= visibleProjects().length - 1) hitEdge();
        else select(sel + 1);
      } else if (a === "ok") {
        if (visibleProjects()[sel]?.secret) select(0);
        else openProject();
      } else return false;
      if (a !== "ok") countNav();
      return true;
    }

    if (view === "ideias" && (a === "left" || a === "right")) {
      const card = cycleFocus("[data-idea]", a === "left" ? -1 : 1, false);
      card?.scrollIntoView({ inline: "center", block: "nearest", behavior: isReduced() ? "auto" : "smooth" });
      sfx.move();
      countNav();
      return true;
    }
    return false;
  }

  // ===== entrada: teclado, controle e mouse =====

  const onKeyDown = useEffectEvent((ev: KeyboardEvent) => {
    checkKonami(ev.key);
    const target = ev.target as HTMLElement;
    if (/INPUT|TEXTAREA|SELECT/.test(target.tagName)) {
      if (ev.key === "Escape") target.blur();
      return;
    }
    if (ev.metaKey || ev.ctrlKey || ev.altKey || screen === "boot") return;
    if (overlay === "dial" && ev.key === "Backspace") return; // no discador, apaga (não fecha)
    const a = KEYMAP[ev.key];
    if (!a) return;

    // Enter num cartão da Início: o que não está selecionado só seleciona; o selecionado abre.
    if (a === "ok" && target.dataset?.news !== undefined && !zenSince) {
      ev.preventDefault();
      setInput("kbd");
      const i = Number(target.dataset.news);
      if (i !== nsel) selectNews(i);
      else openNews(i);
      return;
    }

    // Enter/Espaço em um botão ou link comum: deixa o navegador clicar.
    const isTile = target.hasAttribute?.("data-tile");
    if (a === "ok" && !zenSince && target.closest?.("button,a") && !isTile) return;
    // Enter em um tile que não é o selecionado: só seleciona.
    if (a === "ok" && isTile && Number(target.dataset.tile) !== sel) {
      ev.preventDefault();
      setInput("kbd");
      select(Number(target.dataset.tile));
      return;
    }
    if (act(a, "kbd")) ev.preventDefault();
  });

  const onPadButton = useEffectEvent((a: Action) => {
    if (screen === "boot") return;
    unlockAudio();
    act(a, "pad");
    if (screen === "home" && (a === "left" || a === "right" || a === "l1" || a === "r1")) unlock("keys");
  });

  const onPadConnected = useEffectEvent((name: string) => {
    setInput("pad");
    pushToast({ icon: "logo", color: "#7fa4ff", small: "Controle conectado", title: name.split("(")[0].trim().slice(0, 30) || "Controle" });
    sfx.ok();
  });

  const onPointerDown = useEffectEvent((ev: PointerEvent) => {
    unlockAudio();
    if (zenSince) {
      endZen();
      return;
    }
    const target = ev.target as Element;
    if (overlay === "cc" && !target.closest?.("[data-cc-panel],[data-cc-toggle]")) {
      controlCenter(false);
    }
  });

  useEffect(() => {
    const keyDown = (e: KeyboardEvent) => onKeyDown(e);
    const pointerDown = (e: PointerEvent) => onPointerDown(e);
    const connected = (e: GamepadEvent) => onPadConnected(e.gamepad.id);
    window.addEventListener("keydown", keyDown);
    window.addEventListener("pointerdown", pointerDown);
    window.addEventListener("gamepadconnected", connected);

    // Controle: lê os botões a cada quadro e dispara só quando um botão é apertado.
    const held: Record<number, boolean> = {};
    let stickAt = 0;
    let stickYAt = 0;
    let raf = 0;
    const poll = (t: number) => {
      raf = requestAnimationFrame(poll);
      const pad = navigator.getGamepads?.().find(Boolean);
      if (!pad) return;
      for (const key of Object.keys(PADMAP)) {
        const i = Number(key);
        const pressed = !!pad.buttons[i]?.pressed;
        if (pressed && !held[i]) onPadButton(PADMAP[i]);
        held[i] = pressed;
      }
      const x = pad.axes[0] ?? 0;
      if (Math.abs(x) > 0.6) {
        if (t - stickAt > 240) {
          stickAt = t;
          onPadButton(x < 0 ? "left" : "right");
        }
      } else stickAt = 0;
      // ↑↓ pelo analógico (troca de fileira na Início), só quando ele está mais inclinado na vertical.
      const y = pad.axes[1] ?? 0;
      if (Math.abs(y) > 0.6 && Math.abs(y) > Math.abs(x)) {
        if (t - stickYAt > 240) {
          stickYAt = t;
          onPadButton(y < 0 ? "up" : "down");
        }
      } else stickYAt = 0;
    };
    raf = requestAnimationFrame(poll);

    return () => {
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("pointerdown", pointerDown);
      window.removeEventListener("gamepadconnected", connected);
      cancelAnimationFrame(raf);
    };
  }, []);

  // ===== tela =====

  const theme: Theme =
    screen !== "home"
      ? SCENES.start
      : view === "inicio"
        ? newsTheme(news[nsel])
        : view === "projetos"
          ? (projects[sel] ?? projects[0])
          : SCENES[view];

  return (
    <>
      <Backdrop theme={theme} dim={screen !== "home"} />
      <div className={zenSince ? "shade off" : "shade"} />
      <div className="grain" />
      {meteors > 0 && <Meteors seed={meteors} />}

      {screen === "boot" && (
        <Boot
          onDone={() => {
            updateSave({ seen: true });
            setScreen("users");
          }}
        />
      )}

      {screen === "users" && (
        <Users legendUnlocked={isLegendUnlocked(save)} onChoose={chooseUser} />
      )}

      {screen === "users" && overlay === "dial" && <KeyDial controls={dial} onClose={closeDial} />}

      {screen === "home" && (
        <Home
          view={view}
          onView={(v) => goView(v)}
          news={news}
          newsSel={nsel}
          onNews={clickNews}
          onOpenNews={() => openNews()}
          github={github}
          projects={projects}
          sel={sel}
          onTile={clickTile}
          onOpen={() => openProject()}
          onFirst={() => select(0)}
          onZen={startZen}
          nudge={nudge}
          edgeWhisper={edgeWhisper}
          newSlot={newSlot}
          user={user}
          trophies={save.tro.length}
          soundOn={soundOn}
          onSound={() => setSound(!soundOn)}
          onControlCenter={() => controlCenter(overlay !== "cc")}
          hidden={overlay === "launch" || overlay === "show" || zenSince > 0}
        />
      )}

      {screen === "home" && overlay === "show" && <Presentation controls={show} github={github?.ok ? github.data : null} onClose={closeShow} />}

      {overlay === "launch" && launch && (
        <ProjectJourney
          projects={journeyProjects}
          start={Math.max(0, journeyProjects.indexOf(launch.project))}
          from={launch.from}
          controls={journey}
          onClose={(i) => closeProject(i)}
        />
      )}

      <ControlCenter
        open={overlay === "cc"}
        soundOn={soundOn}
        calm={calm}
        trophies={save.tro.length}
        featureShow={user === "recrutador"}
        onAction={onControl}
      />
      <Toasts />
      {zenSince > 0 && <div className="zen-hint">Pressione qualquer tecla para voltar</div>}
      <Cursor />
    </>
  );
}
