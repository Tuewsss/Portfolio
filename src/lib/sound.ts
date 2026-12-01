import { loadSave } from "./storage";

// Sons sintetizados na hora com a Web Audio API (nenhum arquivo de áudio).

let ctx: AudioContext | null = null;

/** Cria/retoma o contexto de áudio. Precisa ser chamado após um gesto do usuário. */
export function unlockAudio() {
  try {
    if (!ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      ctx = new AC();
    }
    if (ctx.state === "suspended") void ctx.resume();
  } catch {
    // sem suporte a áudio: segue em silêncio
  }
}

function soundOn() {
  return loadSave().snd !== false;
}

function tone(
  freq: number,
  dur: number,
  type: OscillatorType = "sine",
  vol = 0.03,
  delay = 0,
  toFreq?: number,
) {
  if (!ctx || !soundOn()) return;
  try {
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (toFreq) osc.frequency.exponentialRampToValueAtTime(toFreq, t + dur);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(vol, t + Math.min(0.02, dur / 4));
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  } catch {
    // ignora falhas de áudio
  }
}

export const sfx = {
  move: () => tone(1500, 0.05, "sine", 0.02),
  ok: () => {
    tone(660, 0.14, "sine", 0.04);
    tone(990, 0.22, "sine", 0.035, 0.06);
  },
  back: () => tone(560, 0.14, "sine", 0.03, 0, 380),
  boot: () => {
    [261.6, 392, 523.3, 659.3, 784].forEach((f, i) => tone(f, 2.6, "sine", 0.022, i * 0.09));
    tone(1046.5, 1.8, "triangle", 0.012, 0.5);
  },
  trophy: () => {
    [784, 988, 1319].forEach((f, i) => tone(f, 0.45, "triangle", 0.035, i * 0.09));
  },
  error: () => tone(220, 0.18, "square", 0.015),
};

export function prefersReducedMotion() {
  return typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}
