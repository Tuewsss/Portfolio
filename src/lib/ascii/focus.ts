import { useSyncExternalStore } from "react";

/** De onde veio o ponto de foco. "none": ninguém apontando (os caracteres voltam ao lugar). */
export type FocusSource = "mouse" | "touch" | "pad" | "none";

/** Ponto de foco em coordenadas da tela (px, como clientX/clientY). */
export type FocusPoint = { x: number; y: number; source: FocusSource };

const NONE: FocusPoint = { x: 0, y: 0, source: "none" };
const listeners = new Set<() => void>();
let state: FocusPoint = NONE;

/** Ponto atual, para ler a cada quadro sem re-renderizar. */
export function getFocus() {
  return state;
}

export function setFocus(next: FocusPoint) {
  state = next;
  listeners.forEach((l) => l());
}

export function subscribeFocus(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Hook: ponto de foco atualizado (re-renderiza a cada movimento; use só em interfaces leves). */
export function useFocus() {
  return useSyncExternalStore(subscribeFocus, getFocus, () => NONE);
}

// ===== rastreamento (mouse, toque e controle) =====

/** Velocidade do foco pelo analógico, em telas por segundo. */
const PAD_SPEED = 0.6;
/** Zona morta do analógico. */
const DEADZONE = 0.15;

let users = 0;
let stop: (() => void) | null = null;

/**
 * Liga o rastreamento enquanto alguém precisar (contagem de uso). Devolve a função que desliga.
 * Mouse: segue o ponteiro. Toque: o dedo é o foco enquanto encosta. Controle: o analógico mais
 * inclinado (esquerdo ou direito) empurra o foco, com curva quadrática.
 */
export function trackFocus() {
  if (users++ === 0) stop = start();
  return () => {
    if (--users === 0) {
      stop?.();
      stop = null;
    }
  };
}

function start() {
  const onMove = (e: PointerEvent) => {
    if (e.pointerType === "mouse") setFocus({ x: e.clientX, y: e.clientY, source: "mouse" });
  };
  // Toque por eventos de toque, não de ponteiro: quando o navegador assume o arrasto (rolagem),
  // o ponteiro é cancelado, mas o touchmove continua chegando.
  const onTouch = (e: TouchEvent) => {
    const t = e.touches[0];
    if (t) setFocus({ x: t.clientX, y: t.clientY, source: "touch" });
    else if (state.source === "touch") setFocus({ ...state, source: "none" });
  };
  const onLeave = () => {
    if (state.source === "mouse") setFocus({ ...state, source: "none" });
  };

  let raf = 0;
  let last = 0;
  const poll = (t: number) => {
    raf = requestAnimationFrame(poll);
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
    last = t;
    const pad = navigator.getGamepads?.().find(Boolean);
    if (!pad) return;

    const lx = pad.axes[0] ?? 0;
    const ly = pad.axes[1] ?? 0;
    const rx = pad.axes[2] ?? 0;
    const ry = pad.axes[3] ?? 0;
    const [ax, ay] = Math.hypot(rx, ry) > Math.hypot(lx, ly) ? [rx, ry] : [lx, ly];
    const mag = Math.hypot(ax, ay);
    if (mag <= DEADZONE) return;

    const k = ((Math.min(1, mag) - DEADZONE) / (1 - DEADZONE)) ** 2 / mag;
    const w = window.innerWidth;
    const h = window.innerHeight;
    // Começa do centro se ninguém estava apontando; senão continua de onde o foco está.
    const from = state.source === "none" ? { x: w / 2, y: h / 2 } : state;
    const step = Math.max(w, h) * PAD_SPEED * dt;
    setFocus({
      x: Math.min(w, Math.max(0, from.x + ax * k * step)),
      y: Math.min(h, Math.max(0, from.y + ay * k * step)),
      source: "pad",
    });
  };
  raf = requestAnimationFrame(poll);

  const touchEvents = ["touchstart", "touchmove", "touchend", "touchcancel"] as const;
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("pointerdown", onMove, { passive: true });
  touchEvents.forEach((t) => window.addEventListener(t, onTouch, { passive: true }));
  document.documentElement.addEventListener("mouseleave", onLeave);
  window.addEventListener("blur", onLeave);

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerdown", onMove);
    touchEvents.forEach((t) => window.removeEventListener(t, onTouch));
    document.documentElement.removeEventListener("mouseleave", onLeave);
    window.removeEventListener("blur", onLeave);
  };
}
