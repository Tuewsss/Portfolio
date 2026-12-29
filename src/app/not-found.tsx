import type { Metadata } from "next";
import Link from "next/link";
import { LinkPill } from "@/components/LinkPill";
import { PageHeader } from "@/components/PageHeader";
import shell from "@/components/shell.module.css";
import { PROFILE } from "@/data/profile";

export const metadata: Metadata = { title: `Página não encontrada — ${PROFILE.shortName}` };

export default function NotFound() {
  return (
    <main className={shell.page}>
      <PageHeader />
      <h1>Página não encontrada</h1>
      <p>
        Este endereço não existe ou mudou de lugar.{" "}
        <Link href="/">
          <LinkPill>Voltar ao início</LinkPill>
        </Link>
      </p>
    </main>
  );
}
