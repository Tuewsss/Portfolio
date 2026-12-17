// ====== EDITE AQUI: a apresentação (modo espectador) ======
// O que estiver vazio ("") fica escondido: a apresentação funciona sem esperar o conteúdo.

export const PRESENTATION = {
  /** Cena "Quem sou": a fala, uma frase por linha (digitadas uma de cada vez). */
  phrase: [
    "Oi, gente.",
    "Meu nome é Mateus.",
    "Sou formado em Análise e Desenvolvimento de Sistemas.",
    "Sou um grande fã de jogos e quero ser um grande programador.",
  ],
  /** Palavra da fala que ganha um controle em caracteres ao lado (vazio = sem controle). */
  padWord: "jogos",
  /**
   * Vídeo opcional da cena "Quem sou" (ex.: "/media/apresentacao.mp4", arquivo em public/).
   * Com ele, o vídeo toca no lugar do cubo e a fala acima vira a legenda.
   */
  video: "",
  /** Currículo em PDF (ex.: "/curriculo-mateus-mendes.pdf", arquivo em public/). Vazio = sem botão. */
  resume: "",
  /** Cena final. */
  end: {
    title: "Obrigado por assistir.",
    text: "Agora o console é seu: projetos, ideias, troféus e o que eu ando fazendo.",
  },
};
