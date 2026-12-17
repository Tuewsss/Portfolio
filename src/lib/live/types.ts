// Formatos que as rotas /api/clima, /api/github e /api/spotify devolvem.
// Usados no servidor (quem busca) e no navegador (quem mostra).

/** Resposta padrão: deu certo, falta configurar a chave, ou a fonte falhou. */
export type Live<T> = { ok: true; data: T } | { ok: false; reason: "config" | "error" };

export type WeatherKind = "clear" | "partly" | "cloud" | "fog" | "rain" | "storm" | "snow";

export type Weather = {
  city: string;
  temp: number;
  feels: number;
  humidity: number;
  /** km/h */
  wind: number;
  label: string;
  kind: WeatherKind;
  isDay: boolean;
  max: number;
  min: number;
};

export type Commit = {
  repo: string;
  sha: string;
  message: string;
  url: string;
  /** ISO */
  date: string;
};

export type ContributionDay = {
  date: string;
  count: number;
  /** 0 (nada) a 4 (muito) */
  level: 0 | 1 | 2 | 3 | 4;
};

/** Um repositório público com atividade recente (um cartão da fileira Novidades). */
export type RepoActivity = {
  repo: string;
  url: string;
  description: string | null;
  language: string | null;
  /** Commits nos últimos `LIVE.github.windowDays` dias (0 = só entrou porque a semana ficou vazia). */
  commitsInWindow: number;
  /** ISO */
  lastCommitAt: string;
  lastMessage: string;
  lastCommitUrl: string;
  /** Commits por dia nos últimos `LIVE.github.historyDays` dias: o primeiro é o mais antigo, o último é hoje. */
  daily: number[];
};

/**
 * Contribuições em repositórios PRIVADOS: só números. Nunca nome, mensagem ou link (a consulta nem pede).
 * Os dias são em UTC (o GitHub arredonda o período para dias inteiros em UTC).
 */
export type PrivateActivity = {
  /** Contribuições nos últimos `LIVE.github.windowDays` dias. */
  inWindow: number;
  /** "AAAA-MM-DD" do último dia com contribuição nos `historyDays` dias (null = nenhuma). */
  lastDay: string | null;
  /** Contribuições por dia: o primeiro é o mais antigo, o último é hoje. */
  daily: number[];
};

/** Um commit recente: vira estrela cadente no céu da Início. */
export type RecentCommit = {
  repo: string;
  /** Link do repositório (liga ao projeto do portfólio). */
  repoUrl: string;
  /** Identifica o commit: o navegador sabe se ele é novo. */
  sha: string;
  /** ISO */
  at: string;
};

export type GitHub = {
  user: string;
  url: string;
  /** Commits públicos das últimas `LIVE.github.recentHours` horas, do mais antigo para o mais novo. */
  recent: RecentCommit[];
  /** Só com GITHUB_TOKEN e com "Private contributions" ligado no perfil. Null se faltar ou a resposta não passar na checagem. */
  private: PrivateActivity | null;
  /**
   * Repositórios com commit na janela, do mais recente para o mais antigo.
   * Se ninguém teve commit na janela, vem só o repositório mais recente (com commitsInWindow 0).
   */
  activity: RepoActivity[];
  languages: { name: string; count: number }[];
  /** Só com GITHUB_TOKEN (o calendário vem da API GraphQL). */
  calendar: { total: number; streak: number; days: ContributionDay[] } | null;
};

export type Track = {
  title: string;
  artists: string;
  album: string;
  image: string | null;
  url: string;
};

export type Spotify =
  | { playing: true; track: Track; progressMs: number; durationMs: number }
  | { playing: false; track: Track | null; /** ISO de quando tocou */ playedAt: string | null };
