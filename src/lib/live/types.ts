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

export type GitHub = {
  user: string;
  url: string;
  commits: Commit[];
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
