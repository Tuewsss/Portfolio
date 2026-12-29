// ====== EDITE AQUI: as atualizações da seção "Agora" ======
// A página inicial mostra as 5 mais recentes. A ordem no arquivo não importa.

export type Update = {
  /** AAAA-MM-DD */
  date: string;
  text: string;
};

export const UPDATES: Update[] = [
  { date: "2026-12-28", text: "Recomecei este site do zero. Saiu o console de videogame, entrou o blog." },
  { date: "2026-12-18", text: "Terminei a apresentação dos projetos na versão antiga do portfólio." },
  { date: "2026-12-17", text: "Fiz um motor que desenha formas com caracteres e reage ao mouse." },
];
