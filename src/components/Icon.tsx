import type { ReactNode } from "react";
import { MONO } from "./brandPaths";

export type IconName = "chat" | "d20" | "logo" | "book" | "peak" | "cup" | "on" | "off" | "pad";

const PATHS: Record<IconName, ReactNode> = {
  pad: (
    <>
      <path d="M7.2 7h9.6a4.2 4.2 0 014.1 3.3l1 5a2.6 2.6 0 01-4.4 2.3L15.4 16H8.6l-2.1 1.6a2.6 2.6 0 01-4.4-2.3l1-5A4.2 4.2 0 017.2 7z" />
      <path d="M8 9.6v3M6.5 11.1h3" />
      <path d="M15.8 10.4h.01M17.8 12.2h.01" strokeWidth={2.4} />
    </>
  ),
  chat: (
    <>
      <path d="M4 5.5h16v10.5H10l-4.5 3.5V16H4z" />
      <path d="M8.5 10.8h.01M12 10.8h.01M15.5 10.8h.01" strokeWidth={2.6} />
    </>
  ),
  d20: (
    <>
      <path d="M12 2.8l8 4.6v9.2l-8 4.6-8-4.6V7.4z" />
      <path d="M12 7.6l4.2 7.2H7.8zM12 2.8v4.8M4 16.6l3.8-1.8M20 16.6l-3.8-1.8" />
    </>
  ),
  logo: (
    <>
      <circle cx="12" cy="12" r="8.6" />
      <path d={MONO.d} transform="translate(6.06 8.88) scale(0.00891)" fill="currentColor" strokeWidth={60} />
    </>
  ),
  book: <path d="M4 5.5h6a2 2 0 012 2V19a2 2 0 00-2-2H4zM20 5.5h-6a2 2 0 00-2 2V19a2 2 0 012-2h6z" />,
  peak: (
    <>
      <path d="M3 18.5l6-9 4 5 3-3 5 7z" />
      <circle cx="17" cy="6.5" r="1.6" />
    </>
  ),
  cup: <path d="M8 4h8v5a4 4 0 01-8 0zM8 6H5a3 3 0 003 4.5M16 6h3a3 3 0 01-3 4.5M12 13v4M8.5 20h7" />,
  on: (
    <>
      <path d="M4 9.5v5h4l5 4v-13l-5 4z" />
      <path d="M16.5 9a4 4 0 010 6M19 6.5a7.5 7.5 0 010 11" />
    </>
  ),
  off: (
    <>
      <path d="M4 9.5v5h4l5 4v-13l-5 4z" />
      <path d="M17 9.5l5 5M22 9.5l-5 5" />
    </>
  ),
};

export function Icon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      {PATHS[name]}
    </svg>
  );
}
