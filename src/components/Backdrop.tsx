"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import type { Theme } from "@/data/themes";
import { cx } from "@/lib/cx";
import { sceneBackground } from "@/lib/theme";
import styles from "./Backdrop.module.css";

type BackdropProps = {
  theme: Theme;
  /** Fundo desfocado e escuro (boot e escolha de perfil). */
  dim?: boolean;
};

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

  return (
    <div className={cx(styles.backdrop, dim && styles.dim)} aria-hidden="true">
      {layers.map((t) => (
        <div key={t.id} className={styles.layer} style={{ background: sceneBackground(t.palette) }}>
          {t.media && <Image className={styles.media} src={t.media} alt="" fill unoptimized priority />}
        </div>
      ))}
    </div>
  );
}
