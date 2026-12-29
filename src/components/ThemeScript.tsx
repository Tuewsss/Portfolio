"use client";

import { THEME_SCRIPT } from "@/lib/theme";

/** Script do tema, no <head>. No navegador o tipo vira texto, porque lá ele já rodou e o React avisaria à toa. */
export function ThemeScript() {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }}
    />
  );
}
