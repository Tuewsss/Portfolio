import { cacheLife } from "next/cache";
import { LIVE } from "@/data/live";
import type { Commit, ContributionDay, GitHub, PrivateActivity, RepoActivity } from "./types";

const API = "https://api.github.com";

function headers(): HeadersInit {
  const token = process.env.GITHUB_TOKEN;
  return {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${API}${path}`, { headers: headers() });
  if (!res.ok) throw Object.assign(new Error(`GitHub respondeu ${res.status} em ${path}`), { status: res.status });
  return res.json();
}

type Repo = {
  name: string;
  full_name: string;
  html_url: string;
  description: string | null;
  fork: boolean;
  private: boolean;
  language: string | null;
  /** ISO */
  pushed_at: string;
};
type RepoCommit = { sha: string; html_url: string; commit: { message: string; author: { date: string } } };

const LEVELS: Record<string, ContributionDay["level"]> = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};

/** Calendário de contribuições do último ano (precisa de token: só existe na API GraphQL). */
async function getCalendar(user: string): Promise<GitHub["calendar"]> {
  if (!process.env.GITHUB_TOKEN) return null;
  const query = `query($login: String!) {
    user(login: $login) {
      contributionsCollection {
        contributionCalendar {
          totalContributions
          weeks { contributionDays { date contributionCount contributionLevel } }
        }
      }
    }
  }`;
  const res = await fetch(`${API}/graphql`, {
    method: "POST",
    headers: { ...headers(), "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables: { login: user } }),
  });
  if (!res.ok) throw new Error(`GitHub GraphQL respondeu ${res.status}`);
  const json = await res.json();
  const cal = json.data?.user?.contributionsCollection?.contributionCalendar;
  if (!cal) throw new Error("GitHub GraphQL sem calendário");

  const days: ContributionDay[] = cal.weeks.flatMap(
    (w: { contributionDays: { date: string; contributionCount: number; contributionLevel: string }[] }) =>
      w.contributionDays.map((d) => ({ date: d.date, count: d.contributionCount, level: LEVELS[d.contributionLevel] ?? 0 })),
  );

  // Sequência: dias seguidos com contribuição, contando de hoje para trás (hoje vazio ainda não quebra).
  let streak = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    if (days[i].count > 0) streak++;
    else if (i < days.length - 1) break;
  }

  return { total: cal.totalContributions, streak, days };
}

const DAY = 86_400_000;

/**
 * Contribuições privadas por dia, SÓ CONTAGENS: `restrictedContributionsCount` é o número de contribuições que
 * quem consulta não pode ver (o token só enxerga repositórios públicos). A consulta não pede nenhum campo com
 * nome, mensagem ou link de repositório. Um apelido por dia (d0..dN) numa consulta só (custa 1 ponto).
 * Os períodos são dias inteiros em UTC: o GitHub arredonda `from`/`to` para o dia, e um período no fuso local
 * pegaria dois dias.
 * Qualquer resposta fora do esperado (erro, campo faltando, número estranho) vira null: o cartão não aparece.
 */
async function getPrivate(user: string, now: number): Promise<PrivateActivity | null> {
  if (!process.env.GITHUB_TOKEN) return null;
  const { windowDays, historyDays } = LIVE.github;
  const utcDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);
  const days = Array.from({ length: historyDays }, (_, i) => utcDay(now - (historyDays - 1 - i) * DAY));
  const fields = days
    .map((d, i) => `d${i}: contributionsCollection(from: "${d}T00:00:00Z", to: "${d}T23:59:59Z") { restrictedContributionsCount }`)
    .join("\n");

  try {
    const res = await fetch(`${API}/graphql`, {
      method: "POST",
      headers: { ...headers(), "Content-Type": "application/json" },
      body: JSON.stringify({ query: `query($login: String!) { user(login: $login) { ${fields} } }`, variables: { login: user } }),
    });
    if (!res.ok) throw new Error(`GitHub GraphQL respondeu ${res.status}`);
    const json = await res.json();
    if (json.errors) throw new Error("GitHub GraphQL devolveu erros");
    const u = json.data?.user;
    const daily = days.map((_, i) => u?.[`d${i}`]?.restrictedContributionsCount);
    // Checagem antes de exibir: só inteiros de 0 a 1000 por dia (nada além de números passa).
    if (!daily.every((n): n is number => Number.isInteger(n) && n >= 0 && n <= 1000)) {
      throw new Error("Contagem privada fora do esperado");
    }
    const last = daily.findLastIndex((n) => n > 0);
    return {
      inWindow: daily.slice(-windowDays).reduce((a, b) => a + b, 0),
      lastDay: last >= 0 ? days[last] : null,
      daily,
    };
  } catch (e) {
    console.error("[github] contribuições privadas:", (e as Error).message);
    return null;
  }
}

/** "AAAA-MM-DD" no fuso do Mateus (o "hoje" do gráfico é o dia dele, não o do servidor). */
const dayKey = new Intl.DateTimeFormat("en-CA", {
  timeZone: LIVE.weather.timezone,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
}).format;

/** Junta os commits de um repositório num cartão: contagem na janela, último commit e commits por dia. */
function toActivity(r: Repo, list: Commit[], days: string[], windowDays: number): RepoActivity | null {
  const last = list[0];
  if (!last) return null;
  const daily = days.map(() => 0);
  for (const c of list) {
    const i = days.indexOf(dayKey(new Date(c.date)));
    if (i >= 0) daily[i]++;
  }
  return {
    repo: r.name,
    url: r.html_url,
    description: r.description,
    language: r.language,
    commitsInWindow: daily.slice(-windowDays).reduce((a, b) => a + b, 0),
    lastCommitAt: last.date,
    lastMessage: last.message,
    lastCommitUrl: last.url,
    daily,
  };
}

/**
 * Atividade por repositório (só públicos), commits recentes, linguagens e calendário.
 * Cache no servidor: 2,5 min com token (o céu mostra commit novo quase na hora; ~10 pedidos por atualização,
 * longe do limite de 5.000 por hora). Sem token o limite é 60 por hora: fica em 10 min.
 */
export async function getGitHub(): Promise<GitHub> {
  "use cache";
  if (process.env.GITHUB_TOKEN) cacheLife({ stale: 60, revalidate: 150, expire: 3600 });
  else cacheLife({ stale: 300, revalidate: 600, expire: 3600 });

  const { user, repos: repoCount, windowDays, historyDays, recentHours } = LIVE.github;
  const now = Date.now();
  const since = new Date(now - historyDays * DAY).toISOString();
  // Dias do gráfico, do mais antigo até hoje.
  const days = Array.from({ length: historyDays }, (_, i) => dayKey(new Date(now - (historyDays - 1 - i) * DAY)));

  // /users/:user/repos só lista repositórios públicos, mesmo com token: nada privado vaza.
  const repos = (await get<Repo[]>(`/users/${user}/repos?sort=pushed&per_page=30`)).filter((r) => !r.fork && !r.private);

  const commitsOf = async (r: Repo, query: string) => {
    // Repositório vazio responde 409: conta como "sem commits". Qualquer outra falha (ex.: limite de 60 pedidos
    // por hora sem token) derruba a resposta inteira, para um resultado incompleto não ficar 10 min no cache.
    const list = await get<RepoCommit[]>(`/repos/${r.full_name}/commits?author=${user}&${query}`).catch((e) => {
      if ((e as { status?: number }).status === 409) return [] as RepoCommit[];
      throw e;
    });
    return list.map<Commit>((c) => ({
      repo: r.name,
      sha: c.sha,
      message: c.commit.message.split("\n")[0],
      url: c.html_url,
      date: c.commit.author.date,
    }));
  };

  // Uma consulta por repositório que recebeu push no período (economiza o limite da API sem token: 60 por hora).
  // Limite: 100 commits por repositório no período (acima disso, o gráfico conta só os 100 mais recentes).
  // O repositório com o nome do usuário é o README do perfil, não um projeto: fica de fora.
  const recent = repos.filter((r) => r.pushed_at >= since && r.name !== user).slice(0, repoCount);
  const lists = await Promise.all(recent.map((r) => commitsOf(r, `since=${since}&per_page=100`)));

  // Commits das últimas horas, de todos os repositórios: as estrelas cadentes (do mais antigo ao mais novo).
  const recentFrom = new Date(now - recentHours * 3_600_000).toISOString();
  const recentCommits = recent
    .flatMap((r, i) => lists[i].filter((c) => c.date >= recentFrom).map((c) => ({ repo: r.name, repoUrl: r.html_url, sha: c.sha, at: c.date })))
    .sort((a, b) => a.at.localeCompare(b.at));

  let activity = recent
    .map((r, i) => toActivity(r, lists[i], days, windowDays))
    .filter((a): a is RepoActivity => a !== null)
    .sort((a, b) => b.lastCommitAt.localeCompare(a.lastCommitAt));

  // A fileira nunca fica vazia: sem commit na janela, mostra o repositório mais recente ("última atualização há...").
  if (!activity.some((a) => a.commitsInWindow > 0)) {
    const latest = repos.find((r) => r.name !== user);
    if (!activity.length && latest) {
      const a = toActivity(latest, await commitsOf(latest, "per_page=1"), days, windowDays);
      activity = a ? [a] : [];
    }
    activity = activity.slice(0, 1);
  } else {
    activity = activity.filter((a) => a.commitsInWindow > 0);
  }

  const counts = new Map<string, number>();
  for (const r of repos) if (r.language) counts.set(r.language, (counts.get(r.language) ?? 0) + 1);
  const languages = [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);

  const [calendar, priv] = await Promise.all([getCalendar(user), getPrivate(user, now)]);
  return {
    user,
    url: `https://github.com/${user}`,
    recent: recentCommits,
    private: priv,
    activity,
    languages,
    calendar,
  };
}
