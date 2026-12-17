export type Tier = "bronze" | "prata" | "ouro" | "platina";

export const TIER_COLORS: Record<Tier, string> = {
  bronze: "#d39a6a",
  prata: "#c9d2de",
  ouro: "#ecc95e",
  platina: "#b9d6ff",
};

/** Troféus da carreira (fixos, mostrados no perfil). */
export const CAREER: { tier: Tier; title: string; text: string }[] = [
  { tier: "platina", title: "Formado", text: "Análise e Desenvolvimento de Sistemas, colação em 15/09/2026" },
  { tier: "ouro", title: "Primeiro bot", text: "Bot do servidor TRANSEX RP, no Discord" },
  { tier: "prata", title: "Atendente com IA", text: "Bot de WhatsApp para delivery, em desenvolvimento" },
  { tier: "bronze", title: "Sempre estudando", text: "Trilha na Alura, com anotações abertas no GitHub" },
];

export type TrophyId = "start" | "open" | "tour" | "keys" | "cinema" | "edge" | "konami" | "hold" | "plat";

/** Troféus da visita (ganhos explorando o site, salvos no navegador). */
export const TROPHIES: { id: TrophyId; title: string; text: string; tier: Tier; hidden?: boolean }[] = [
  { id: "start", title: "Primeiro passo", text: "Ligou o console.", tier: "bronze" },
  { id: "open", title: "Curiosidade", text: "Abriu um projeto.", tier: "bronze" },
  { id: "tour", title: "Turista", text: "Visitou todas as abas.", tier: "prata" },
  { id: "keys", title: "Mãos no controle", text: "Navegou pelo teclado ou controle.", tier: "prata" },
  { id: "cinema", title: "Sessão de cinema", text: "Assistiu à apresentação até o fim.", tier: "bronze" },
  { id: "edge", title: "Borda do mapa", text: "Insistiu depois do último projeto.", tier: "ouro", hidden: true },
  { id: "konami", title: "Velha guarda", text: "Digitou o código mais famoso dos games.", tier: "ouro", hidden: true },
  { id: "hold", title: "O policial de ressaca", text: "Esperou o sistema carregar até o fim.", tier: "ouro", hidden: true },
  { id: "plat", title: "Platina", text: "Conseguiu todos os troféus.", tier: "platina" },
];
