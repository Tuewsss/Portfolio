// ====== EDITE AQUI: posts das redes sociais que aparecem na tela Início ======
// Cada post vira um cartão na fileira Novidades, misturado com os repositórios do GitHub por data
// (o mais recente primeiro). Ordem do arquivo não importa.

export type Network = "x" | "linkedin" | "instagram";

export type Post = {
  network: Network;
  /** Link do post. */
  url: string;
  /** Trecho curto (1 ou 2 frases). */
  text: string;
  /** Data do post: AAAA-MM-DD. */
  date: string;
};

export const NETWORK_NAMES: Record<Network, string> = {
  x: "X",
  linkedin: "LinkedIn",
  instagram: "Instagram",
};

// Exemplo:
// { network: "linkedin", url: "https://www.linkedin.com/posts/...", text: "Terminei o site da HAdvisory!", date: "2026-12-10" },
export const POSTS: Post[] = [];
