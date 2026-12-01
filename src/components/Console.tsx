"use client";

import { useCallback, useState } from "react";
import { Boot } from "./Boot";
import styles from "./Console.module.css";

export type Screen = "boot" | "users" | "home";

/** Controla em qual tela do "console" o visitante está. */
export function Console() {
  const [screen, setScreen] = useState<Screen>("boot");
  const toUsers = useCallback(() => setScreen("users"), []);

  return (
    <>
      {screen === "boot" && <Boot onDone={toUsers} />}

      {/* Provisório: a escolha de perfil é a próxima etapa da migração. */}
      {screen === "users" && (
        <section className={styles.placeholder} aria-label="Escolha de perfil">
          <h1>Quem vai explorar?</h1>
          <p>A escolha de perfil chega na próxima etapa.</p>
        </section>
      )}
    </>
  );
}
