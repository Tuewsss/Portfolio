"use client";

import { useLayoutEffect } from "react";
import { THEME_KEY, type Theme } from "@/lib/theme";
import styles from "./ThemeToggle.module.css";

function savedTheme(): Theme | null {
  try {
    const theme = localStorage.getItem(THEME_KEY);
    return theme === "light" || theme === "dark" ? theme : null;
  } catch {
    return null;
  }
}

function toggle() {
  const root = document.documentElement;
  const current = root.dataset.theme ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  const next: Theme = current === "dark" ? "light" : "dark";
  root.dataset.theme = next;
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    // localStorage bloqueado: a troca vale só até recarregar.
  }
}

/** Botão com o nome do tema para o qual ele muda. O CSS escolhe a palavra, então ela já chega certa do servidor. */
export function ThemeToggle() {
  // Em desenvolvimento o React limpa o data-theme do <html> ao remontar; em produção isto não muda nada.
  useLayoutEffect(() => {
    const theme = savedTheme();
    if (theme) document.documentElement.dataset.theme = theme;
  }, []);

  return (
    <button type="button" className={styles.button} onClick={toggle}>
      <span className={styles.toDark}>Escuro</span>
      <span className={styles.toLight}>Claro</span>
    </button>
  );
}
