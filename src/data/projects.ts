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
  /** Cor do texto sobre o `surface` (escura em marca clara, clara em marca escura). */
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

/** Desenhos de cena em pixel (ver lib/pixelScenes.ts). */
export type SceneKind = "galaxy" | "rings" | "paper" | "clouds";

/**
 * Cena em pixel do cartão do projeto na tela Início (pontilhado 40×40, como o céu): o desenho do conceito do
 * projeto nas cores dele. `palette`: 5 cores, da mais escura à mais clara.
 */
export type Scene = { kind: SceneKind; palette: [string, string, string, string, string] };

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
  /** Cena em pixel do cartão na tela Início (quando o repositório dele aparece nas Novidades). */
  scene?: Scene;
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
    // Nuvem em pixel no céu azul da marca (Cloud e DevOps).
    scene: { kind: "clouds", palette: ["#0b3a66", "#165a96", "#237ec4", "#9cc8ec", "#ffffff"] },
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

  // ===== Projetos próprios (modelo base, 17/12) =====
  // PROVISÓRIO: textos escritos pelo Claude a partir dos READMEs e das pastas de apoio de cada projeto.
  // Cores e logos vêm da identidade que cada projeto já tem; o Mateus revisa tudo e troca quando quiser.
  // `repo` liga o projeto ao cartão do repositório na tela Início ("✕ Ver projeto").
  {
    id: "dispace",
    name: "DiSpace",
    word: "DISPACE",
    kind: "App para Windows",
    year: "2026",
    status: "Em desenvolvimento",
    // Paleta "terra e papel" do guia de design do DiSpace (nada de azul, preto ou branco puros).
    brand: {
      mark: "/brands/dispace/mark.png",
      primary: "#b05a2a",
      ink: "#4a3528",
      surface: "#f3eadb",
      gradient: ["#b8664a", "#e3a36f"],
      font: "bricolage",
    },
    accent: "#e3a36f",
    // Anéis de disco (o analisador de espaço) nas cores "terra e papel" da marca: argila → terracota → papel.
    scene: { kind: "rings", palette: ["#2a1a12", "#4a3528", "#b05a2a", "#dca277", "#f3eadb"] },
    palette: ["#b8664a", "#e3a36f", "#f3eadb", "#8e4a33", "#4a3528"],
    tone: "light",
    effect: "paper",
    solid: "#f3eadb",
    repo: "https://github.com/Tuewsss/DiSpace",
    demo: "https://dispace.pages.dev",
    desc: "Analisador de espaço em disco para Windows: mostra o que está pesando no SSD num mapa de blocos e ajuda a liberar espaço sem medo.",
    tags: ["Rust", "Tauri 2", "React", "TypeScript", "Vite", "Tailwind"],
    cards: [
      ["Progresso honesto", "A varredura mostra o que está fazendo de verdade, fase por fase."],
      ["Nada some de vez", "Tudo vai para a Lixeira, sempre com confirmação."],
      ["Atualiza sozinho", "Versões novas chegam pelo próprio app, com um clique."],
    ],
    problem:
      "Descobrir o que está ocupando o disco no Windows costuma ser lento e confuso. O DiSpace varre o disco em paralelo, mostra tudo num mapa de blocos por tamanho e deixa navegar pelas pastas sem se perder.",
    folders: [
      {
        name: "Varredura",
        sheets: [
          { title: "Em paralelo", text: "O Rust lê as pastas em várias threads, sem cair em loops." },
          { title: "Duas fases", text: "Primeiro lê os arquivos, depois organiza tudo, com progresso real." },
        ],
        tags: ["Rust", "Windows API"],
      },
      {
        name: "Mapa de blocos",
        sheets: [
          { title: "Tudo à vista", text: "Cada pasta vira um bloco do tamanho do espaço que ocupa, colorido por tipo de arquivo." },
          { title: "Leve", text: "A árvore inteira fica no Rust; a interface só pede o que vai mostrar." },
        ],
        tags: ["Canvas", "React"],
      },
      {
        name: "Publicação",
        sheets: [
          { title: "Instalador", text: "Gerado pelo GitHub Actions a cada versão, com site próprio para download." },
          { title: "Atualizações", text: "O app avisa quando há versão nova e se atualiza sem reinstalar." },
        ],
        tags: ["GitHub Actions", "Cloudflare Pages"],
      },
    ],
    role: "Criei o app do zero, do scanner em Rust à interface e ao site de download.",
  },
  {
    id: "trsrp-bot",
    name: "TRANSEX RP",
    word: "TRANSEX",
    kind: "Bot do Discord e site",
    year: "2026",
    status: "Em desenvolvimento",
    // Estética de papel em preto e branco (colagem, retícula, fita), como o site do servidor.
    brand: {
      mark: "/brands/trsrp-bot/mark.png",
      primary: "#4b4946",
      ink: "#1c1b1a",
      surface: "#f7f6f3",
      gradient: ["#1c1b1a", "#8e8a84"],
      font: "playfair",
    },
    accent: "#d6d1c8",
    // Folha de papel com linhas de texto e o coração vermelho da logo.
    scene: { kind: "paper", palette: ["#1c1b1a", "#4b4946", "#b8333a", "#e6dfd3", "#f7f6f3"] },
    palette: ["#4b4946", "#8e8a84", "#f7f6f3", "#4b4946", "#1c1b1a"],
    tone: "light",
    effect: "paper",
    solid: "#f7f6f3",
    repo: "https://github.com/Tuewsss/Trsrp-Bot",
    desc: "Bot do Discord e site do servidor TRANSEX RP, com estética de papel e um painel para configurar o bot pela web.",
    tags: ["Python", "discord.py", "FastAPI", "PostgreSQL", "Angular", "Tailwind"],
    cards: [
      ["Feito de papel", "Colagem, retícula, fitas e clipes no site inteiro."],
      ["Música no servidor", "O bot toca música nas chamadas, com fila e playlist."],
      ["Painel pela web", "Login com o Discord para configurar o bot sem comandos."],
    ],
    problem:
      "O servidor precisava de um bot feito sob medida e de um jeito simples de configurá-lo. O projeto recomeçou do zero: bot em Python, painel com login pelo Discord e um site com a cara do servidor.",
    folders: [
      {
        name: "Bot",
        sheets: [
          { title: "Música", text: "Toca nas chamadas com fila, playlist e controles só para quem está no mesmo canal." },
          { title: "Módulos", text: "Cada função lê a própria configuração no banco antes de agir." },
        ],
        tags: ["Python", "discord.py"],
      },
      {
        name: "Painel",
        sheets: [
          { title: "Login com Discord", text: "Só as pessoas autorizadas entram, e a segurança fica no servidor." },
          { title: "Tudo salvo", text: "O que muda no painel vai para o banco, com histórico de alterações." },
        ],
        tags: ["FastAPI", "PostgreSQL", "OAuth2"],
      },
      {
        name: "Site",
        sheets: [
          { title: "Papel", text: "Um kit próprio de fita, rasgado, polaroid e retícula, sem biblioteca de componentes." },
          { title: "Em capítulos", text: "A página inicial passa como folhas que sobem umas sobre as outras." },
        ],
        tags: ["Angular", "Tailwind"],
      },
    ],
    role: "Faço o projeto inteiro: bot, API, banco e site.",
  },
  {
    id: "portfolio",
    name: "Portfolio",
    word: "PORTFOLIO",
    kind: "Portfólio pessoal",
    year: "2026",
    status: "Em desenvolvimento",
    // O próprio site: cubo MM nos tons de azul do console.
    brand: {
      mark: "/brands/portfolio/mark.svg",
      primary: "#2f6bff",
      // Marca de fundo escuro: o texto sobre o `surface` é claro.
      ink: "#e6ecff",
      surface: "#0d1530",
      gradient: ["#2f6bff", "#8fb0ff"],
    },
    accent: "#2f6bff",
    // A mesma galáxia do céu da Início, em miniatura.
    scene: { kind: "galaxy", palette: ["#03060f", "#0a1a46", "#1f52d6", "#78aaff", "#ebf2ff"] },
    palette: ["#0a1430", "#16307a", "#2f6bff", "#0d1a3d", "#060b1a"],
    effect: "grid",
    repo: "https://github.com/Tuewsss/Portfolio",
    desc: "Este site: um portfólio com cara de console, com boot, perfis, troféus e segredos para quem explora.",
    tags: ["Next.js", "React", "TypeScript", "CSS Modules", "Canvas"],
    cards: [
      ["Ligar o console", "O boot desenha a logo em caracteres e carrega como um sistema."],
      ["Ao vivo", "GitHub, clima e música chegam de verdade na tela Início."],
      ["Para explorar", "Troféus e segredos escondidos pelo caminho."],
    ],
    problem:
      "Um portfólio comum é uma página que se lê e se fecha. A ideia aqui é que visitar seja uma experiência: ligar um console, escolher um perfil e descobrir o trabalho aos poucos.",
    folders: [
      {
        name: "Caracteres",
        sheets: [
          { title: "Motor próprio", text: "Formas viram caracteres que fogem do mouse, do toque e do controle." },
          { title: "Leve", text: "Desenha só o que está aceso e dorme quando nada se mexe." },
        ],
        tags: ["Canvas"],
      },
      {
        name: "Ao vivo",
        sheets: [
          { title: "Novidades", text: "Os repositórios com commit na semana aparecem sozinhos na tela Início." },
          { title: "Com cache", text: "As rotas guardam as respostas para não estourar o limite das APIs." },
        ],
        tags: ["GitHub API", "Open-Meteo", "Spotify"],
      },
    ],
    role: "Projeto, design e código: tudo feito por mim.",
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
