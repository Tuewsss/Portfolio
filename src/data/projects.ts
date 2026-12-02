import type { IconName } from "@/components/Icon";
import type { BrandFont } from "@/lib/brandFonts";
import type { Effect, Palette, Tone } from "./themes";

/**
 * Identidade visual do projeto (logo, cores, fonte e efeito de fundo da marca de quem pediu o projeto).
 * Quando existe, o tile, o detalhe da home e a página do projeto usam a marca.
 */
export type Brand = {
  /** Símbolo quadrado da marca (tile e capa): SVG em /public. */
  mark: string;
  /** Logo completa, horizontal: SVG em /public. */
  logo?: string;
  /** Cor principal da marca. */
  primary: string;
  /** Cor dos títulos sobre fundo claro. */
  ink: string;
  /** Fundo da marca. */
  surface: string;
  /** Degradê da marca: [início, fim]. */
  gradient: [string, string];
  /** Fonte da marca na página do projeto (ver lib/brandFonts.ts). */
  font?: BrandFont;
  /** Desenho de fundo da marca, grande e translúcido (SVG em /public). */
  backdrop?: string;
};

/** Pasta de vidro do "Como funciona": ao abrir, as folhas sobem com as informações. */
export type Folder = {
  name: string;
  sheets: { title: string; text: string }[];
  /** Etiquetas no fim da pasta (ex.: tecnologias). */
  tags?: string[];
};

export type Project = {
  id: string;
  name: string;
  /** Palavra que aparece gigante no fundo quando o projeto está selecionado. */
  word: string;
  kind: string;
  year: string;
  status: string;
  /** Ícone do tile quando o projeto não tem marca própria. */
  icon?: IconName;
  /** Logo, cores, fonte e efeito de fundo da marca do projeto. */
  brand?: Brand;
  /** Cor de destaque do projeto. */
  accent: string;
  /** Cores do tile e do fundo enquanto não houver GIF. */
  palette: Palette;
  /** Página do projeto: fundo claro ou escuro (padrão: escuro). */
  tone?: Tone;
  /** Página do projeto: efeito que lembra o projeto (nuvens, estrelas...). */
  effect?: Effect;
  /** Fundo liso na home (no lugar do céu), com o nome da empresa no meio. */
  solid?: string;
  /** GIF do sistema rodando, dentro de /public (ex.: "/media/atende.gif"). */
  media?: string;
  /** Link do repositório. Se faltar, usa o GitHub do perfil; `null` = repositório privado (sem botão). */
  repo?: string | null;
  /** Link do sistema no ar / demonstração. */
  demo?: string;
  desc: string;
  tags: string[];
  /** Cartões curtos ao lado do detalhe: [título, texto]. */
  cards: [string, string][];
  /** A história: qual problema o projeto resolve. */
  problem?: string;
  /** Como funciona: pastas de vidro que se abrem. */
  folders?: Folder[];
  /** O que eu fiz no projeto (aparece na ficha). */
  role?: string;
  /** O que eu aprendi com ele (aparece na ficha). */
  learnings?: string[];
  /** Projeto escondido: só aparece depois de encontrado. */
  secret?: boolean;
};

export const PROJECTS: Project[] = [
  {
    id: "hadvisory",
    name: "HAdvisory Consulting",
    word: "HADVISORY",
    kind: "Site institucional",
    year: "2026",
    status: "No ar",
    brand: {
      mark: "/brands/hadvisory/mark.svg",
      logo: "/brands/hadvisory/logo.svg",
      primary: "#237ec4",
      ink: "#071842",
      surface: "#ffffff",
      gradient: ["#2d388a", "#00aeef"],
      font: "nunito-sans",
      backdrop: "/brands/hadvisory/fundo.svg",
    },
    accent: "#4fa3df",
    // Céu da marca: azul no alto clareando até o horizonte quase branco; chão em azul fundo (texto branco legível).
    palette: ["#1b5fa0", "#4fa3df", "#e3f1fc", "#1d5f9e", "#0b2a55"],
    tone: "light",
    effect: "clouds",
    solid: "#ffffff",
    repo: null,
    desc: "Site institucional de uma consultoria de Cloud e DevOps, com o azul da marca, nuvens e uma descida suave até o contato.",
    tags: ["Next.js", "React", "TypeScript", "CSS", "Motion", "Lenis", "Português e inglês"],
    cards: [
      ["Nas nuvens", "A nuvem da logo guia a página do começo ao fim."],
      ["Português e inglês", "O site inteiro troca de idioma com um clique."],
      ["Fiel ao template", "Ajustado seção por seção com as revisões da cliente."],
    ],
    problem:
      "A HAdvisory precisava explicar serviços técnicos, como Cloud, DevOps e segurança, para quem decide na empresa, sem cair no site de tecnologia frio de sempre, e com a nuvem da logo no centro da história.",
    folders: [
      {
        name: "Arquitetura Cloud",
        sheets: [
          { title: "Tudo conectado", text: "Aplicações, dados, redes, segurança e custos projetados para funcionar juntos." },
          { title: "Infra como código", text: "Com Terraform, a infraestrutura fica organizada e fácil de replicar." },
        ],
        tags: ["AWS", "Terraform", "FinOps"],
      },
      {
        name: "DevOps",
        sheets: [
          { title: "Menos trabalho manual", text: "Tarefas repetitivas viram automação, com mais previsibilidade." },
          { title: "Entrega contínua", text: "Do código ao ar com Git, CI/CD e containers." },
        ],
        tags: ["Kubernetes", "Docker", "CI/CD"],
      },
      {
        name: "Segurança",
        sheets: [
          { title: "Desde o início", text: "A segurança entra no primeiro desenho da arquitetura." },
          { title: "Em camadas", text: "Acessos, redes, dados e aplicações protegidos sem travar a operação." },
        ],
        tags: ["IAM", "Zero Trust", "WAF"],
      },
      {
        name: "Monitoramento",
        sheets: [
          { title: "De olho no ambiente", text: "Métricas, logs e alertas para agir antes que o problema cresça." },
          { title: "NOC 24/7", text: "Acompanhamento todos os dias, a qualquer hora, ou treino da equipe da empresa." },
        ],
        tags: ["Alertas", "Dashboards", "NOC"],
      },
    ],
    role: "Desenvolvi o site do zero a partir do template da cliente e o acompanhei nas revisões até a entrega.",
  },
  {
    id: "borda",
    name: "Fora do mapa",
    word: "404",
    kind: "Área secreta",
    year: "????",
    status: "Encontrado",
    icon: "peak",
    accent: "#ffd9a0",
    palette: ["#33587f", "#86a3b8", "#ecd2a8", "#666838", "#3c3e23"],
    secret: true,
    desc: "Você chegou à borda da web. Daqui pra frente não tem mais projeto, só a vista. Voltar ao início ou ficar um pouco?",
    tags: [],
    cards: [
      ["Achou", "Pouca gente passa do último projeto."],
      ["Respira", "Às vezes a melhor interface é nenhuma."],
    ],
  },
];
