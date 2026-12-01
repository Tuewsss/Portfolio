import type { CSSProperties } from "react";
import { IDEAS } from "@/data/ideas";
import styles from "./IdeasView.module.css";

/** Quatro cartões, um para cada símbolo do controle. */
export function IdeasView() {
  return (
    <>
      <div className={styles.head}>
        <h2>Quatro ideias que guiam o que eu construo</h2>
        <p>Cada botão do controle tem um símbolo. Aqui, cada símbolo guarda um jeito de pensar.</p>
      </div>
      <div className={styles.ideas}>
        {IDEAS.map((idea) => (
          <button
            key={idea.symbol}
            className={styles.idea}
            data-idea
            data-glow
            style={{ "--sc": idea.color } as CSSProperties}
          >
            <span className={styles.shp}>{idea.symbol}</span>
            <span>
              <h3>{idea.title}</h3>
              <p>{idea.text}</p>
            </span>
          </button>
        ))}
      </div>
    </>
  );
}
