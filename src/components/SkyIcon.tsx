import type { WeatherKind } from "@/lib/live/types";
import { cx } from "@/lib/cx";
import styles from "./SkyIcon.module.css";

/** Desenho do tempo: sol ou lua, nuvem, chuva e raio, conforme o clima. */
export function SkyIcon({ kind, day, className }: { kind: WeatherKind; day: boolean; className?: string }) {
  const sun = day ? (
    <g className={styles.sun}>
      <circle cx="20" cy="20" r="7" />
      {Array.from({ length: 8 }, (_, i) => (
        <path key={i} d="M20 6v4" transform={`rotate(${i * 45} 20 20)`} />
      ))}
    </g>
  ) : (
    <path className={styles.moon} d="M25 9a11 11 0 1 0 6 18 9 9 0 0 1-6-18z" />
  );
  const cloud = <path className={styles.cloud} d="M14 38h22a7 7 0 0 0 0-14 10 10 0 0 0-19-2 8 8 0 0 0-3 16z" />;
  const drops = (
    <g className={styles.drops}>
      <path d="M18 42l-2 5M26 42l-2 5M34 42l-2 5" />
    </g>
  );
  return (
    <svg className={cx(styles.sky, className)} viewBox="0 0 48 50" aria-hidden="true">
      {(kind === "clear" || kind === "partly") && sun}
      {kind !== "clear" && cloud}
      {(kind === "rain" || kind === "storm") && drops}
      {kind === "storm" && <path className={styles.bolt} d="M27 36l-5 8h5l-3 6" />}
    </svg>
  );
}
