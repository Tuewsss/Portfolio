import type { ReactNode } from "react";
import { MONO } from "./brandPaths";

export type IconName =
  | "chat"
  | "d20"
  | "logo"
  | "book"
  | "peak"
  | "cup"
  | "on"
  | "off"
  | "pad"
  | "x"
  | "linkedin"
  | "instagram"
  | "code"
  | "lock"
  | "play"
  | "pause"
  | "prev"
  | "next"
  | "mail"
  | "file";

const PATHS: Record<IconName, ReactNode> = {
  play: <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />,
  pause: <path d="M8.5 5.5v13M15.5 5.5v13" strokeWidth={2.6} />,
  prev: <path d="M6.5 5.5v13M18 5.5v13L9 12z" />,
  next: <path d="M17.5 5.5v13M6 5.5v13l9-6.5z" />,
  mail: (
    <>
      <rect x="3.5" y="5.5" width="17" height="13" rx="2.5" />
      <path d="M4.5 7l7.5 6 7.5-6" />
    </>
  ),
  file: (
    <>
      <path d="M6.5 3.5h7l4 4v13h-11z" />
      <path d="M13.5 3.5v4h4M12 10.5v6M9.5 14l2.5 2.5 2.5-2.5" />
    </>
  ),
  x: <path d="M5 4.5h4l10 15h-4zM19 4.5l-5.6 6.4M5 19.5l5.6-6.4" />,
  linkedin: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="3.5" />
      <path d="M8 10.5V16M12 16v-5.5M12 13a2.5 2.5 0 015 0v3" />
      <path d="M8 7.6h.01" strokeWidth={2.6} />
    </>
  ),
  instagram: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <circle cx="12" cy="12" r="3.8" />
      <path d="M16.9 7.1h.01" strokeWidth={2.6} />
    </>
  ),
  code: <path d="M8.5 7.5L4 12l4.5 4.5M15.5 7.5L20 12l-4.5 4.5M13.5 5.5l-3 13" />,
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
      <path d="M8.5 10.5V8a3.5 3.5 0 017 0v2.5M12 14.5v2.2" />
    </>
  ),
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
