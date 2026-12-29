import type { Metadata } from "next";
import { Newsreader } from "next/font/google";
import { PixelFilter } from "@/components/LinkPill";
import { THEME_SCRIPT } from "@/lib/theme";
import "./globals.css";

const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  axes: ["opsz"],
  fallback: ["Georgia", "serif"],
});

export const metadata: Metadata = {
  title: "Mateus — Portfólio",
  description: "Portfólio de Mateus Monteiro Mendes.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // O script do tema muda o <html> antes do React: por isso o suppressHydrationWarning.
    <html lang="pt-BR" className={newsreader.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        {children}
        <PixelFilter />
      </body>
    </html>
  );
}
