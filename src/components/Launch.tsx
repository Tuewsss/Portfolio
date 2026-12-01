"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Project } from "@/data/projects";
import { cx } from "@/lib/cx";
import { wait } from "@/lib/motion";
import { tileBackground } from "@/lib/theme";
import { codeLink } from "./home/ProjectsView";
import { Logo } from "./Logo";
import styles from "./Launch.module.css";

type LaunchProps = {
  project: Project;
  /** Posição do tile clicado: a animação parte dele. */
  from: DOMRect;
  onClose: () => void;
  onNext: () => void;
};

/**
 * Projeto aberto: o tile cresce até a tela inteira, o logo "respira" e o conteúdo aparece.
 * (Esta página vai ser redesenhada; por enquanto segue a versão base.)
 */
export function Launch({ project: p, from, onClose, onNext }: LaunchProps) {
  // 0: no tile · 1: tela cheia · 2: logo · 3: conteúdo
  const [phase, setPhase] = useState(0);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const go = (n: number) => setPhase((x) => Math.max(x, n));
    let raf = requestAnimationFrame(() => {
      raf = requestAnimationFrame(() => go(1));
    });
    const a = window.setTimeout(() => go(2), wait(650));
    const b = window.setTimeout(() => {
      go(3);
      bodyRef.current?.focus({ preventScroll: true });
    }, wait(1450));
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(a);
      window.clearTimeout(b);
    };
  }, []);

  const bg: CSSProperties =
    phase >= 1
      ? { left: 0, top: 0, width: "100vw", height: "100vh", borderRadius: 0 }
      : { left: from.left, top: from.top, width: from.width, height: from.height, borderRadius: 22, transition: "none" };
  const code = codeLink(p);

  return (
    <div
      className={cx(styles.launch, phase >= 2 && styles.logo, phase >= 3 && styles.body)}
      role="dialog"
      aria-modal="true"
      aria-label={p.name}
      style={{ "--ac": p.accent } as CSSProperties}
    >
      <div className={styles.bg} style={{ ...bg, background: tileBackground(p.palette) }} />
      <div className={styles.splash}>
        <Logo />
      </div>

      <div className={styles.content} id="launch-body" tabIndex={-1} ref={bodyRef}>
        <div className={styles.inner}>
          <div className={styles.close}>
            <button className="btn gh" onClick={onClose}>
              <i>○</i> Voltar
            </button>
          </div>

          <header className={styles.hero}>
            <div className="meta">
              <span className="dot" />
              <span>{p.kind}</span>
              <span className="pill">{p.status}</span>
              <span>{p.year}</span>
            </div>
            <h1>{p.name}</h1>
            <p className={styles.lead}>{p.desc}</p>
          </header>

          <div className={styles.grid}>
            {p.problem && (
              <section className="card" style={{ "--i": 0 } as CSSProperties}>
                <h3>O problema</h3>
                <p>{p.problem}</p>
              </section>
            )}
            {p.features && (
              <section className="card" style={{ "--i": 1 } as CSSProperties}>
                <h3>O que ele faz</h3>
                <ul className={styles.check}>
                  {p.features.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
              </section>
            )}
            <section className="card" style={{ "--i": 2 } as CSSProperties}>
              <h3>Por dentro</h3>
              <div className={styles.chips}>
                {p.tags.map((t) => (
                  <span className="chip" key={t}>
                    {t}
                  </span>
                ))}
              </div>
            </section>
            <section className="card" style={{ "--i": 3 } as CSSProperties}>
              <h3>Status</h3>
              <p>{p.status}</p>
              <div className={cx(styles.pbar, p.status === "No ar" && styles.done)}>
                <i />
              </div>
            </section>
          </div>

          <div className="btns">
            {code && (
              <a className="btn gh" href={code} target="_blank" rel="noopener">
                Ver código
              </a>
            )}
            <button className="btn gh" onClick={onNext}>
              Próximo projeto <i>▶</i>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
