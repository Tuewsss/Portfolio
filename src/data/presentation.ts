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
  /** Cena "Formação": onde estudou e os troféus da carreira que aparecem (títulos de CAREER, em data/trophies.ts). */
  education: {
    school: "UNIFIP",
    trophies: ["Formado", "Sempre estudando"],
  },
  /**
   * Cena "Experiência": linha do tempo, da mais antiga para a mais recente. O "Trabalho atual" (PROFILE.work)
   * entra sozinho no fim. `period` e `text` vazios ficam escondidos. `project` = id em data/projects.ts
   * (o ponto ganha a cor da marca).
   */
  experience: {
    title: "Por onde passei",
    steps: [
      { role: "Estágio back-end", place: "Neuroteks", period: "", text: "", project: "" },
      // PROVISÓRIO: texto escrito pelo Claude a partir do projeto da HAdvisory, troque pelo seu.
      {
        role: "Primeiro freela",
        place: "HAdvisory",
        period: "",
        text: "Site institucional de uma consultoria de Cloud e DevOps, do layout ao ar.",
        project: "hadvisory",
      },
    ],
  },
  /** Cena "Como eu trabalho": título e subtítulo (os números vêm do GitHub, ao vivo). */
  work: {
    title: "Meu ritmo no GitHub",
    text: "Números de verdade, contando também os repositórios privados. Cada ponto aceso é um dia com código.",
  },
  /** Currículo em PDF (ex.: "/curriculo-mateus-mendes.pdf", arquivo em public/). Vazio = sem botão. */
  resume: "",
  /** Cena final. */
  end: {
    title: "Obrigado por assistir.",
    text: "Agora o console é seu: projetos, ideias, troféus e o que eu ando fazendo.",
  },
};
