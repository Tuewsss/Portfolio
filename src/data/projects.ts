import type { IconName } from "@/components/Icon";
import type { Effect, Palette, Tone } from "./themes";

export type Project = {
  id: string;
  name: string;
  /** Palavra que aparece gigante no fundo quando o projeto está selecionado. */
  word: string;
  kind: string;
  year: string;
  status: string;
  icon: IconName;
  /** Cor de destaque do projeto. */
  accent: string;
  /** Cores do tile e do fundo enquanto não houver GIF. */
  palette: Palette;
  /** Página do projeto: fundo claro ou escuro (padrão: escuro). */
  tone?: Tone;
  /** Página do projeto: efeito que lembra o projeto (nuvens, estrelas...). */
  effect?: Effect;
  /** GIF do sistema rodando, dentro de /public (ex.: "/media/atende.gif"). */
  media?: string;
  /** Link do repositório. Se faltar, usa o GitHub do perfil. */
  repo?: string;
  /** Link do sistema no ar / demonstração. */
  demo?: string;
  desc: string;
  tags: string[];
  /** Cartões curtos ao lado do detalhe: [título, texto]. */
  cards: [string, string][];
  /** A história: qual problema o projeto resolve. */
  problem?: string;
  /** Como funciona, em passos. */
  steps?: { title: string; text: string }[];
  features?: string[];
  /** Galeria: cada item vira um capítulo da página (GIF ou imagem em /public). */
  gallery?: { src: string; caption: string }[];
  /** O que eu fiz no projeto. */
  role?: string;
  /** O que eu aprendi com ele. */
  learnings?: string[];
  /** Projeto escondido: só aparece depois de encontrado. */
  secret?: boolean;
};

export const PROJECTS: Project[] = [
  {
    id: "atende",
    name: "Atendente com IA",
    word: "ATENDE",
    kind: "Bot de WhatsApp",
    year: "2026",
    status: "Em desenvolvimento",
    icon: "chat",
    accent: "#4fe0a8",
    palette: ["#03121a", "#0a2c35", "#2c6e64", "#0b2627", "#06171a"],
    tone: "dark",
    effect: "glow",
    steps: [
      { title: "Cliente manda mensagem", text: "Escreve do jeito dele no WhatsApp, sem menu numerado." },
      { title: "A IA entende", text: "Identifica o pedido e deixa claro que é um bot." },
      { title: "Pedido montado", text: "Adiciona, remove, soma o valor e confere o estoque." },
      { title: "Dono recebe pronto", text: "Só o pedido organizado, sem repetir preço o dia todo." },
    ],
    desc: "Um atendente de WhatsApp com IA para um delivery de bebidas: conversa como gente, monta o pedido e entrega ao dono tudo organizado.",
    tags: ["WhatsApp", "IA com Groq", "Painel web", "Controle de estoque", "Memória de clientes"],
    cards: [
      ["Sem menu numerado", "O cliente escreve do jeito dele, e o bot avisa que é um bot."],
      ["Pedido pronto", "Adiciona, remove, soma o valor e sugere promoções."],
      ["Lembra de quem voltou", "Quem já conversou não responde tudo de novo."],
    ],
    problem:
      "O dono vende e entrega sozinho, pelo WhatsApp comum, e passa o dia repetindo preço, estoque e total de pedido em vez de vender.",
    features: [
      "Conversa de forma natural, sem menus numerados, e deixa claro que é um bot",
      "Monta o pedido: adiciona e remove itens, mostra o valor e sugere promoções",
      "Lembra quem já conversou, sem repetir a pergunta de maioridade",
      "Controla o estoque, com uma página web para o dono atualizar",
      "Entrega ao dono só o pedido pronto e organizado",
    ],
  },
  {
    id: "trsrp",
    name: "TRANSEX RP",
    word: "TRSRP",
    kind: "Bot de Discord + site",
    year: "2026",
    status: "Em desenvolvimento",
    icon: "d20",
    accent: "#e9e4da",
    palette: ["#4d6681", "#97abbd", "#ece6db", "#5d6a75", "#2f3943"],
    tone: "light",
    effect: "paper",
    steps: [
      { title: "O bot trabalha", text: "Funcionalidades dedicadas à comunidade do servidor." },
      { title: "Dados ao vivo", text: "O bot envia as informações dos players para o backend." },
      { title: "O site mostra", text: "Páginas dos players com a estética de papel do servidor." },
    ],
    desc: "Bot e site para um servidor de roleplay: o bot trabalha para a comunidade e o site mostra quem faz parte dela, com estética de papel.",
    tags: ["Discord", "Bot", "Front-end", "Back-end"],
    cards: [
      ["Bot do servidor", "Dedicado à comunidade, com várias funcionalidades."],
      ["Site de papel", "Branco, com textura e efeitos no estilo da identidade do servidor."],
      ["Dados ao vivo", "O bot alimenta o backend com informações dos players."],
    ],
    problem:
      "Um servidor de roleplay precisa de um lugar para mostrar quem são os players e de um bot que trabalhe para a comunidade, não só para brincar.",
    features: [
      "Bot dedicado ao servidor, com várias funcionalidades",
      "Site branco com efeito de papel, no estilo da logo do servidor",
      "Páginas com informações sobre os players",
      "Backend que recebe dados do bot",
    ],
  },
  {
    id: "port",
    name: "Este portfólio",
    word: "PORTFÓLIO",
    kind: "Experiência web",
    year: "2026",
    status: "No ar",
    icon: "logo",
    accent: "#2f6bff",
    palette: ["#02040b", "#0a1533", "#2d4890", "#0d1634", "#060a1c"],
    tone: "dark",
    effect: "stars",
    steps: [
      { title: "Boot", text: "Qualquer botão liga o console." },
      { title: "Perfil", text: "A pessoa escolhe quem vai explorar." },
      { title: "Projetos", text: "Cada projeto é apresentado como um jogo." },
      { title: "Segredos", text: "Troféus e easter eggs para quem procura." },
    ],
    desc: "Um portfólio que se comporta como um console ligado pela primeira vez: boot, perfil, troféus e alguns segredos para quem explora.",
    tags: ["React", "Next.js", "TypeScript", "Web Audio", "Gamepad API"],
    cards: [
      ["Feito como um console", "Boot, escolha de perfil e projetos como jogos."],
      ["Joga com controle", "Conecte um controle e navegue pelo direcional."],
      ["Tem segredos", "Alguns troféus só aparecem para quem procura."],
    ],
    problem:
      "Portfólio costuma ser uma lista de links. Eu queria que a visita fosse uma primeira experiência, com calma e com surpresa.",
    features: [
      "Boot, escolha de perfil e home inspirados em interface de console",
      "Navegação por mouse, teclado e controle de videogame",
      "Sons sintetizados na hora, troféus e segredos",
    ],
  },
  {
    id: "notas",
    name: "Caderno aberto",
    word: "NOTAS",
    kind: "Estudos no GitHub",
    year: "2026",
    status: "Em andamento",
    icon: "book",
    accent: "#9fd0ff",
    palette: ["#2a5b8b", "#5d8fb9", "#d3e3e8", "#55743a", "#2d4620"],
    tone: "light",
    effect: "clouds",
    steps: [
      { title: "Estuda", text: "Assiste à aula, começando pelos fundamentos da web." },
      { title: "Anota", text: "Transforma a aula em anotação em Markdown." },
      { title: "Publica", text: "Sobe para o GitHub, aberto para quem quiser acompanhar." },
    ],
    desc: "Minhas anotações de estudo em Markdown, publicadas no GitHub, começando pelos fundamentos da web.",
    tags: ["Markdown", "Git", "GitHub", "Alura"],
    cards: [
      ["Estudo que fica", "Cada aula vira anotação."],
      ["Do começo", "Começa por como a internet funciona."],
      ["Em público", "Aberto para quem quiser acompanhar."],
    ],
    problem:
      "O que a gente estuda sozinho some da memória. Escrever e publicar transforma estudo em algo que fica e que outras pessoas podem ver.",
    features: [
      "Um arquivo .md que cresce a cada aula",
      "Começa pelo curso da Alura sobre os fundamentos da web",
      "Publicado no GitHub para acompanhar a evolução",
    ],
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
