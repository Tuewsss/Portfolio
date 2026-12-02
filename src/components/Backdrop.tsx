"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { Theme } from "@/data/themes";
import { cx } from "@/lib/cx";
import { isReduced } from "@/lib/motion";
import { brandVars, sceneBackground } from "@/lib/theme";
import { SceneEffect } from "./journey/SceneEffect";
import styles from "./Backdrop.module.css";

type BackdropProps = {
  theme: Theme;
  /** Fundo desfocado e escuro (boot e escolha de perfil). */
  dim?: boolean;
};

/** Deslocamento máximo do parallax, em px. Tem de ser menor que a sobra do fundo (40px). */
const REACH = 24;

/**
 * Fundo da tela inteira. Mostra o GIF da cena (quando houver) ou um céu em degradê,
 * com troca suave (crossfade) a cada mudança de cena.
 */
export function Backdrop({ theme, dim }: BackdropProps) {
  // Guarda a cena anterior por baixo enquanto a nova aparece.
  const [layers, setLayers] = useState<Theme[]>([theme]);
  const top = layers[layers.length - 1];
  if (top.id !== theme.id) setLayers([top, theme]);

  useEffect(() => {
    document.documentElement.style.setProperty("--ac", theme.accent);
  }, [theme.accent]);

  // Fundo claro: avisa o resto da tela para trocar o texto branco por escuro (classe scene-light).
  const light = !!theme.solid && !dim;
  useEffect(() => {
    document.documentElement.classList.toggle("scene-light", light);
  }, [light]);

  const ref = useRef<HTMLDivElement>(null);

  // Parallax: o fundo desliza devagar no sentido contrário ao do mouse, como se estivesse mais longe.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let tx = 0,
      ty = 0, // alvo (-1..1)
      x = 0,
      y = 0, // posição atual
      raf = 0;

    const loop = () => {
      x += (tx - x) * 0.06;
      y += (ty - y) * 0.06;
      el.style.setProperty("--px", `${(-x * REACH).toFixed(2)}px`);
      el.style.setProperty("--py", `${(-y * REACH).toFixed(2)}px`);
      // Para de gastar quadros quando já chegou ao alvo.
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.001 ? requestAnimationFrame(loop) : 0;
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      if (isReduced()) {
        tx = ty = 0;
      } else {
        tx = (e.clientX / window.innerWidth) * 2 - 1;
        ty = (e.clientY / window.innerHeight) * 2 - 1;
      }
      if (!raf) raf = requestAnimationFrame(loop);
    };

    window.addEventListener("pointermove", onMove);
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={ref} className={cx(styles.backdrop, dim && styles.dim)} aria-hidden="true">
      {layers.map((t) => (
        <div key={t.id} className={styles.layer} style={{ background: t.solid ?? sceneBackground(t.palette) }}>
          {/* No fundo liso, o nome faz parte do fundo: é ele que se mexe com o mouse. */}
          {t.solid && t.name && (
            <div className={styles.hero} style={brandVars(t.brand)}>
              <strong>{t.name.split(" ")[0]}</strong>
              <span>{t.name.split(" ").slice(1).join(" ")}</span>
            </div>
          )}
          {t.media && <Image className={styles.media} src={t.media} alt="" fill unoptimized priority />}
          {!t.media && !t.solid && t.effect && t.effect !== "none" && (
            <div className={styles.sky}>
              <SceneEffect effect={t.effect} seed={t.id} span={2} />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
