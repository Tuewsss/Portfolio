// ====== EDITE AQUI: os projetos (a página inicial segue a ordem deste arquivo) ======

export type Project = {
  id: string;
  name: string;
  kind: string;
  year: string;
  status: string;
  /** Uma frase curta, para a lista da página inicial. */
  short: string;
  desc: string;
  tags: string[];
  /** O que eu fiz no projeto. */
  role: string;
  /** Caminho da logo, dentro de /public. Sem ela = projeto ainda sem logo. */
  mark?: string;
  /** Link do repositório; `null` = repositório privado (sem link). */
  repo: string | null;
  /** Link do sistema no ar / demonstração. */
  demo?: string;
};

// PROVISÓRIO: boa parte dos textos foi escrita pelo Claude; o Mateus revisa e troca.
export const PROJECTS: Project[] = [
  {
    id: "dispace",
    name: "DiSpace",
    kind: "App para Windows",
    year: "2026",
    status: "Em desenvolvimento",
    short: "Mostra o que está ocupando o disco no Windows",
    desc: "Analisador de espaço em disco para Windows: mostra o que está pesando no SSD num mapa de blocos e ajuda a liberar espaço sem medo.",
    tags: ["Rust", "Tauri 2", "React", "TypeScript", "Vite", "Tailwind"],
    role: "Criei o app do zero, do scanner em Rust à interface e ao site de download.",
    mark: "/brands/dispace/mark.png",
    repo: "https://github.com/Tuewsss/DiSpace",
    demo: "https://dispace.pages.dev",
  },
  {
    id: "ito",
    name: ".Ito",
    kind: "Monitor de hardware",
    year: "2026",
    status: "Em desenvolvimento",
    short: "Monitora o hardware do PC e explica os gargalos",
    desc: "Aplicativo leve para Windows que monitora o hardware do PC em tempo real, registra gargalos e erros e explica em palavras simples o que está acontecendo.",
    tags: ["C#", ".NET", "ASP.NET", "SQLite", "JavaScript", "HTML", "CSS"],
    role: "Faço o projeto inteiro: coleta dos sensores, análise e páginas.",
    repo: "https://github.com/Tuewsss/.Ito",
  },
  {
    id: "trsrp-bot",
    name: "TRANSEX RP",
    kind: "Bot do Discord e site",
    year: "2026",
    status: "Em desenvolvimento",
    short: "Bot do Discord com painel e site",
    desc: "Bot do Discord e site do servidor TRANSEX RP, com estética de papel e um painel para configurar o bot pela web.",
    tags: ["Python", "discord.py", "FastAPI", "PostgreSQL", "Angular", "Tailwind"],
    role: "Faço o projeto inteiro: bot, API, banco e site.",
    mark: "/brands/trsrp-bot/mark.png",
    repo: "https://github.com/Tuewsss/Trsrp-Bot",
  },
  {
    id: "oter-and-ocnar",
    name: "Oter and Ocnar",
    kind: "Temas para o VS Code",
    year: "2026",
    status: "Em desenvolvimento",
    short: "Temas minimalistas para o VS Code",
    desc: "Temas minimalistas para o VS Code, escuros (Oter) e claros (Ocnar): fundo limpo, código em tons de cinza e cor só onde ela ajuda.",
    tags: ["JavaScript", "VS Code"],
    role: "Criei os seis temas, os ícones da interface e os comandos da extensão.",
    mark: "/brands/oter-and-ocnar/mark.svg",
    repo: "https://github.com/Tuewsss/Oter-and-Ocnar",
  },
  {
    id: "hadvisory",
    name: "HAdvisory",
    kind: "Site institucional",
    year: "2026",
    status: "No ar",
    short: "Site de uma consultoria de Cloud e DevOps",
    desc: "Site institucional de uma consultoria de Cloud e DevOps, com o azul da marca, nuvens e uma descida suave até o contato.",
    tags: ["Next.js", "React", "TypeScript", "CSS", "Motion", "Lenis", "Português e inglês"],
    role: "Desenvolvi o site do zero a partir do template da cliente e o acompanhei nas revisões até a entrega.",
    mark: "/brands/hadvisory/mark.svg",
    repo: null,
  },
];
