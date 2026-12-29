// ====== EDITE AQUI: seus dados e links ======

export const PROFILE = {
  name: "Mateus Monteiro Mendes",
  /** Nome curto: título da página inicial. */
  shortName: "Mateus Mendes",
  /** Apresentação no começo da página inicial. */
  intro:
    "Sou desenvolvedor de sistemas e moro no interior da Paraíba. Faço aplicativos, bots e sites, e escrevo aqui sobre o que estou construindo.",
  role: "Analista e Desenvolvedor de Sistemas",
  city: "Mãe d'Água",
  education: "Análise e Desenvolvimento de Sistemas",
  school: "UNIFIP",
  graduation: "Setembro de 2026",
  studyingNow: "Alura",
  tools: ["VS Code", "Figma", "Git e GitHub"],
  /**
   * Da mais antiga para a mais recente. `period` e `text` vazios ("") ainda faltam: não mostrar na tela.
   * `project` = id em data/projects.ts.
   */
  experience: [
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
};

/** Links de contato. Deixe vazio ("") o que não quiser mostrar. */
export const CONTACT = {
  email: "",
  github: "https://github.com/Tuewsss",
  linkedin: "",
  instagram: "",
};
