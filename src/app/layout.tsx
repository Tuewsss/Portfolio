import type { Metadata } from "next";
import { Manrope, Outfit } from "next/font/google";
import "./globals.css";

// Outfit: títulos finos e grandes. Manrope: interface e textos.
const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
  weight: ["200", "300", "400", "500", "600", "700"],
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Mateus — Portfólio",
  description:
    "Portfólio com cara de console: projetos como jogos, troféus e easter eggs. Navegue com mouse, teclado ou controle.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${outfit.variable} ${manrope.variable}`}>
      <body>{children}</body>
    </html>
  );
}
