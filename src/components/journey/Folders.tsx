import type { CSSProperties } from "react";
import type { Folder } from "@/data/projects";
import { cx } from "@/lib/cx";
import styles from "./Folders.module.css";

type FoldersProps = {
  folders: Folder[];
  /** Pasta aberta (-1: nenhuma). */
  open: number;
  /** Abre a pasta `i`; -1 fecha. */
  onToggle: (i: number) => void;
};

/**
 * "Como funciona" em pastas de vidro: fechadas, mostram as folhas por trás do vidro;
 * ao abrir, a frente tomba e as folhas sobem em leque com as informações.
 */
export function Folders({ folders, open, onToggle }: FoldersProps) {
  return (
    <div className={cx(styles.shelf, open >= 0 && styles.hasOpen)}>
      {folders.map((f, i) => {
        const isOpen = i === open;
        const n = f.sheets.length;
        return (
          <div key={f.name} className={cx(styles.slot, isOpen && styles.open)} style={{ "--i": i } as CSSProperties}>
            <button
              className={styles.folder}
              data-folder={i}
              aria-expanded={isOpen}
              aria-label={`${f.name}: ${isOpen ? "fechar" : "abrir"} pasta`}
              onClick={() => onToggle(isOpen ? -1 : i)}
            >
              <span className={styles.back} />
              {f.sheets.map((s, k) => (
                <span
                  key={s.title}
                  className={styles.paper}
                  style={{ "--k": k, "--off": k - (n - 1) / 2 } as CSSProperties}
                >
                  <b>{s.title}</b>
                  <small>{s.text}</small>
                </span>
              ))}
              <span className={styles.front}>
                <b>{f.name}</b>
                <small>
                  {n} {n === 1 ? "item" : "itens"}
                </small>
              </span>
            </button>
            {f.tags?.length ? (
              <div className={styles.tags} aria-hidden={!isOpen}>
                {f.tags.map((t) => (
                  <span key={t}>{t}</span>
                ))}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
