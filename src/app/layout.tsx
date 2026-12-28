import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mateus — Portfólio",
  description: "Portfólio de Mateus Monteiro Mendes.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
