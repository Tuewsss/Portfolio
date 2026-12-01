export type Idea = {
  /** Símbolo do controle: △ ○ ✕ □ */
  symbol: string;
  color: string;
  title: string;
  text: string;
};

export const IDEAS: Idea[] = [
  {
    symbol: "△",
    color: "#3ddbd9",
    title: "Primeira vez, toda vez",
    text: "Uma boa interface faz a pessoa sentir que está descobrindo algo, mesmo na décima visita. Surpresa pequena e bem colocada vale mais que muito efeito.",
  },
  {
    symbol: "○",
    color: "#ff6b78",
    title: "Automatize o chato, humanize o resto",
    text: "O código faz a conta, confere o estoque e organiza o pedido. A conversa continua com cara de gente.",
  },
  {
    symbol: "✕",
    color: "#7fa4ff",
    title: "Simples por fora, cuidadoso por dentro",
    text: "Minimalismo não é tirar coisas, é deixar só o que trabalha. Todo detalhe que fica precisa de um motivo.",
  },
  {
    symbol: "□",
    color: "#f78fd6",
    title: "Aprender em público",
    text: "Anotar, publicar e errar à vista. Um repositório de estudos diz mais sobre quem eu sou do que uma lista de cursos.",
  },
];
