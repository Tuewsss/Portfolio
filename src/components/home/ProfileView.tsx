"use client";

import type { CSSProperties } from "react";
import { PROFILE } from "@/data/profile";
import { CAREER, TIER_COLORS, TROPHIES, type Tier } from "@/data/trophies";
import { cx } from "@/lib/cx";
import { useSave } from "@/lib/storage";
import { useMinute } from "@/lib/time";
import { Icon } from "../Icon";
import styles from "./ProfileView.module.css";

const tierName = (t: Tier) => t[0].toUpperCase() + t.slice(1);

/** Idade ("nível"), fração do ano até o próximo aniversário e dias restantes. */
function levelInfo(birth: string, now: Date) {
  const b = new Date(`${birth}T12:00:00`);
  const thisYear = new Date(now.getFullYear(), b.getMonth(), b.getDate(), 12);
  const last = now < thisYear ? new Date(now.getFullYear() - 1, b.getMonth(), b.getDate(), 12) : thisYear;
  const next = new Date(last.getFullYear() + 1, b.getMonth(), b.getDate(), 12);
  return {
    age: last.getFullYear() - b.getFullYear(),
    progress: (now.getTime() - last.getTime()) / (next.getTime() - last.getTime()),
    days: Math.ceil((next.getTime() - now.getTime()) / 864e5),
  };
}

const RING = 2 * Math.PI * 62;

/** Cartão de jogador, troféus da carreira e troféus desta visita. */
export function ProfileView() {
  const save = useSave();
  const minute = useMinute();
  const { age, progress, days } = levelInfo(PROFILE.birthDate, new Date(minute * 60000));
  const got = save.tro.length;

  return (
    <div className={styles.grid}>
      <div className={cx("card", styles.player)}>
        <div className={styles.ring}>
          <svg viewBox="0 0 136 136" aria-hidden="true">
            <circle cx="68" cy="68" r="62" fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="4" />
            <circle
              cx="68"
              cy="68"
              r="62"
              fill="none"
              stroke="#fff"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={RING}
              strokeDashoffset={RING * (1 - progress)}
            />
          </svg>
          <span className={styles.ini}>{PROFILE.name[0]}</span>
          <span className={styles.lvl}>Nível {age}</span>
        </div>
        <h2>{PROFILE.name}</h2>
        <p className={styles.role}>{PROFILE.role}</p>
        <p className={styles.next}>
          Próximo nível em {days} {days === 1 ? "dia" : "dias"}
        </p>
        <dl className={styles.kv}>
          <div>
            <dt>Formação</dt>
            <dd>{PROFILE.education}</dd>
          </div>
          <div>
            <dt>Colação de grau</dt>
            <dd>{PROFILE.graduation}</dd>
          </div>
          <div>
            <dt>Estudando agora</dt>
            <dd>{PROFILE.studyingNow}</dd>
          </div>
          <div>
            <dt>Ferramentas</dt>
            <dd>{PROFILE.tools.join(" · ")}</dd>
          </div>
          <div>
            <dt>Base</dt>
            <dd>{PROFILE.city}</dd>
          </div>
        </dl>
      </div>

      <div className={styles.side}>
        <div className="card">
          <h3>Troféus da carreira</h3>
          <ul className={styles.list}>
            {CAREER.map((c) => (
              <li key={c.title}>
                <span className="ti" style={{ "--tc": TIER_COLORS[c.tier] } as CSSProperties}>
                  <Icon name="cup" />
                </span>
                <span>
                  <b>{c.title}</b>
                  <small>{c.text}</small>
                </span>
                <span className={styles.tier}>{tierName(c.tier)}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="card">
          <h3>Seus troféus nesta visita</h3>
          <div className={styles.prog}>
            <span className={styles.bar}>
              <i style={{ width: `${(got / TROPHIES.length) * 100}%` }} />
            </span>
            <span>
              {got} de {TROPHIES.length}
            </span>
          </div>
          <ul className={styles.list}>
            {TROPHIES.map((t) => {
              const won = save.tro.includes(t.id);
              const show = won || !t.hidden;
              return (
                <li key={t.id} className={cx(!won && styles.off)}>
                  <span className="ti" style={{ "--tc": won ? TIER_COLORS[t.tier] : "#8a90a0" } as CSSProperties}>
                    <Icon name="cup" />
                  </span>
                  <span>
                    <b>{show ? t.title : "Troféu oculto"}</b>
                    <small>{show ? t.text : "Continue explorando."}</small>
                  </span>
                  <span className={styles.tier}>{tierName(t.tier)}</span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}
