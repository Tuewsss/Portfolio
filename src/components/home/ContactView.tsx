"use client";

import { useState, type FormEvent } from "react";
import { CONTACT } from "@/data/profile";
import { sfx } from "@/lib/sound";
import { pushToast } from "@/lib/toasts";
import styles from "./ContactView.module.css";

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

const LINKS = [
  { label: "E-mail", value: CONTACT.email, href: CONTACT.email ? `mailto:${CONTACT.email}` : "" },
  { label: "GitHub", value: CONTACT.github, href: CONTACT.github },
  { label: "LinkedIn", value: CONTACT.linkedin, href: CONTACT.linkedin },
  { label: "Instagram", value: CONTACT.instagram, href: CONTACT.instagram },
].filter((l) => l.value);

/** "Convidar para a party": links de contato e um recado que vai para a área de transferência. */
export function ContactView() {
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [mailto, setMailto] = useState("");

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const n = name.trim();
    const m = message.trim();
    if (!n || !m) return;
    const text = `Olá, Mateus! Aqui é ${n}.\n\n${m}`;
    const ok = await copy(text);
    if (CONTACT.email) {
      setMailto(
        `mailto:${CONTACT.email}?subject=${encodeURIComponent("Convite pelo portfólio")}&body=${encodeURIComponent(text)}`,
      );
    }
    pushToast({
      icon: "chat",
      color: "#7fa4ff",
      small: ok ? "Convite copiado" : "Copie o texto do campo",
      title: ok ? (CONTACT.email ? `Cole no e-mail para ${CONTACT.email}` : "Pronto para colar") : "A cópia automática foi bloqueada",
    });
    sfx.ok();
  };

  return (
    <div className={styles.party}>
      <div className={styles.head}>
        <h2>Convidar para a party</h2>
        <p>Tem um projeto, uma vaga ou uma ideia? Manda um convite.</p>
      </div>

      <div className="card">
        <div className={styles.links}>
          {LINKS.length ? (
            LINKS.map((l) => (
              <div className={styles.lk} key={l.label}>
                <a href={l.href} target="_blank" rel="noopener">
                  <small>{l.label}</small>
                  <span>{l.value.replace(/^https?:\/\/(www\.)?/, "")}</span>
                </a>
                <CopyButton text={l.value} />
              </div>
            ))
          ) : (
            <p className={styles.note}>Os links de contato aparecem aqui assim que forem preenchidos.</p>
          )}
        </div>
      </div>

      <form className={`card ${styles.form}`} onSubmit={onSubmit}>
        <h3>Deixar um recado</h3>
        <label htmlFor="fn">Seu nome</label>
        <input id="fn" autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} />
        <label htmlFor="fm">Mensagem</label>
        <textarea id="fm" required value={message} onChange={(e) => setMessage(e.target.value)} />
        <div className="btns">
          <button className="btn pri" type="submit">
            Preparar convite
          </button>
          {mailto && (
            <a className="btn gh" href={mailto}>
              Abrir no e-mail
            </a>
          )}
        </div>
        <p className={styles.note}>O texto vai para sua área de transferência, pronto para colar no e-mail ou na mensagem.</p>
      </form>
    </div>
  );
}

function CopyButton({ text }: { text: string }) {
  const [label, setLabel] = useState("Copiar");
  return (
    <button
      className={styles.mini}
      onClick={async () => {
        setLabel((await copy(text)) ? "Copiado" : "Selecione e copie");
        window.setTimeout(() => setLabel("Copiar"), 1800);
      }}
    >
      {label}
    </button>
  );
}
