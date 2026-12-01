"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { cx } from "@/lib/cx";
import { removeToast, useToasts, type Toast } from "@/lib/toasts";
import { Icon } from "./Icon";
import styles from "./Toasts.module.css";

/** Notificações no canto da tela (troféus, controle conectado, etc.). */
export function Toasts() {
  const toasts = useToasts();
  return (
    <div className={styles.toasts} aria-live="polite">
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} />
      ))}
    </div>
  );
}

function ToastItem({ toast }: { toast: Toast }) {
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const out = window.setTimeout(() => setLeaving(true), 4200);
    const gone = window.setTimeout(() => removeToast(toast.id), 4800);
    return () => {
      window.clearTimeout(out);
      window.clearTimeout(gone);
    };
  }, [toast.id]);

  return (
    <div className={cx(styles.toast, leaving && styles.out)}>
      <span className="ti" style={{ "--tc": toast.color } as CSSProperties}>
        <Icon name={toast.icon} />
      </span>
      <span>
        <small>{toast.small}</small>
        <b>{toast.title}</b>
      </span>
    </div>
  );
}
