"use client";

import { useEffect, useEffectEvent, useImperativeHandle, useRef, useState, type RefObject } from "react";
import { FRAGMENTS, KEY_LENGTH } from "@/data/accessKey";
import { slotState } from "@/lib/accessKey";
import { cx } from "@/lib/cx";
import { sfx } from "@/lib/sound";
import { getSave, updateSave, useSave, type SaveData } from "@/lib/storage";
import styles from "./KeyDial.module.css";

/** O que o Console comanda no discador (setas e analógico do controle). */
export type DialControls = { move: (dx: number, dy: number) => void };

type KeyDialProps = {
  controls: RefObject<DialControls | null>;
  onClose: () => void;
};

type Guess = (number | null)[];

/** Teclado numérico: 1–9 em três linhas; na última, o 0 no meio e o apagar à direita. */
const KEYS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0];
const ERASE = KEYS.length;
const keyPos = (i: number) => (i === ERASE ? { r: 3, c: 2 } : i === 9 ? { r: 3, c: 1 } : { r: Math.floor(i / 3), c: i % 3 });
const keyAt = (r: number, c: number) => (r >= 3 ? (c === 2 ? ERASE : 9) : r * 3 + c);

const noGuess = (): Guess => Array(KEY_LENGTH).fill(null);

/** Casa em que o próximo número entra: a primeira ainda não preenchida nem chutada. */
const cursorAt = (s: SaveData, g: Guess) =>
  g.findIndex((v, i) => v === null && slotState(s, i) !== "typed");

/**
 * Chave de acesso do perfil secreto: 10 casas, uma por easter egg.
 * - Casa com fragmento encontrado: o número aparece apagado e a pessoa o digita (só aceita o certo).
 * - Casa sem fragmento: a pessoa pode chutar. O chute não diz se acertou; a chave inteira só é
 *   conferida com as 10 casas cheias (assim não dá para descobrir casa por casa).
 */
export function KeyDial({ controls, onClose }: KeyDialProps) {
  const save = useSave();
  const [guess, setGuess] = useState<Guess>(noGuess);
  const [miss, setMiss] = useState(0);
  const [wrongKey, setWrongKey] = useState(false);
  const [done, setDone] = useState(false);
  const closing = useRef(false);

  const cursor = cursorAt(save, guess);
  const found = FRAGMENTS.filter((f) => save.eggs?.includes(f.egg)).length;

  function fail(clear: boolean) {
    sfx.error();
    setMiss((m) => m + 1);
    if (clear) {
      setGuess(noGuess());
      setWrongKey(true);
    }
  }

  /** Casas todas cheias: confere os chutes. */
  function check(s: SaveData, g: Guess) {
    if (cursorAt(s, g) >= 0) return;
    const right = g.every((v, i) => slotState(s, i) === "typed" || FRAGMENTS[i]?.digit === v);
    if (!right) return fail(true);
    updateSave({ dial: Array.from({ length: KEY_LENGTH }, (_, i) => i) });
    setGuess(noGuess());
    closing.current = true;
    setDone(true);
    sfx.ok();
    window.setTimeout(onClose, 1400);
  }

  function enter(d: number) {
    if (closing.current) return;
    const s = getSave();
    const i = cursorAt(s, guess);
    if (i < 0) return;
    setWrongKey(false);
    if (slotState(s, i) === "found") {
      if (FRAGMENTS[i].digit !== d) return fail(false);
      sfx.ok();
      check(updateSave({ dial: [...(s.dial ?? []), i] }), guess);
      return;
    }
    const g = guess.with(i, d);
    setGuess(g);
    sfx.move();
    check(s, g);
  }

  /** Apaga o último chute. */
  function erase() {
    if (closing.current) return;
    const last = guess.findLastIndex((v) => v !== null);
    if (last < 0) return;
    setGuess(guess.with(last, null));
    setWrongKey(false);
    sfx.back();
  }

  useImperativeHandle(controls, () => ({
    move(dx, dy) {
      const keys = [...document.querySelectorAll<HTMLElement>("[data-key]")];
      const cur = keys.indexOf(document.activeElement as HTMLElement);
      const { r, c } = keyPos(cur < 0 ? 4 : cur);
      const nr = Math.max(0, Math.min(3, r + dy));
      const nc = Math.max(0, Math.min(2, c + dx));
      const next = keys[keyAt(nr, nc)];
      if (next && next !== keys[cur]) {
        next.focus({ preventScroll: true });
        sfx.move();
      }
    },
  }));

  // Começa no 5 (meio do teclado); números do teclado digitam direto, Backspace apaga.
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (/^[0-9]$/.test(e.key)) {
      e.preventDefault();
      enter(Number(e.key));
    } else if (e.key === "Backspace") {
      e.preventDefault();
      erase();
    }
  });
  useEffect(() => {
    document.querySelectorAll<HTMLElement>("[data-key]")[4]?.focus({ preventScroll: true });
    const keyDown = (e: KeyboardEvent) => {
      if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) onKey(e);
    };
    window.addEventListener("keydown", keyDown);
    return () => window.removeEventListener("keydown", keyDown);
  }, []);

  const status = done
    ? "acesso liberado"
    : wrongKey
      ? "chave incorreta"
      : cursor < 0
        ? ""
        : slotState(save, cursor) === "found"
          ? "digite o número da casa acesa"
          : "casa sem fragmento: arrisque um número";

  return (
    <div
      className={styles.dial}
      role="dialog"
      aria-modal="true"
      aria-label="Chave de acesso do perfil secreto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={styles.panel}>
        <p className={styles.head}>
          <b>MM-OS</b> · chave de acesso
        </p>
        <p className={styles.count}>
          fragmentos encontrados: {found} de {KEY_LENGTH}
        </p>

        <ol key={miss} className={cx(styles.slots, miss > 0 && styles.miss, done && styles.open)}>
          {Array.from({ length: KEY_LENGTH }, (_, i) => {
            const state = slotState(save, i);
            const g = guess[i];
            const shown = state !== "missing" ? FRAGMENTS[i].digit : g ?? "·";
            const label =
              state === "typed"
                ? "preenchida"
                : state === "found"
                  ? `número ${FRAGMENTS[i].digit}, falta digitar`
                  : g !== null
                    ? `chute ${g}`
                    : "vazia";
            return (
              <li
                key={i}
                className={cx(
                  styles.slot,
                  styles[state],
                  state === "missing" && g !== null && styles.guess,
                  i === cursor && !done && styles.active,
                )}
                aria-label={`Casa ${i + 1}: ${label}`}
              >
                {shown}
              </li>
            );
          })}
        </ol>

        <p className={cx(styles.status, done && styles.ok, wrongKey && styles.bad)} aria-live="polite">
          <span className={styles.tag}>{done ? "[ ok ]" : wrongKey ? "[ !! ]" : "[ .. ]"}</span> {status}
        </p>

        <div className={styles.keys}>
          {KEYS.map((d) => (
            <button key={d} data-key className={styles.key} onClick={() => enter(d)}>
              {d}
            </button>
          ))}
          <button data-key className={cx(styles.key, styles.erase)} onClick={erase} aria-label="Apagar o último número">
            ⌫
          </button>
        </div>

        <button className={styles.exit} onClick={onClose}>
          <kbd>Esc</kbd> sair
        </button>
      </div>
    </div>
  );
}
