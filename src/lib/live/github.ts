import { cacheLife } from "next/cache";
import { LIVE } from "@/data/live";
import type { Commit, ContributionDay, GitHub } from "./types";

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
  if (!res.ok) throw new Error(`GitHub respondeu ${res.status} em ${path}`);
  return res.json();
}

type Repo = { name: string; full_name: string; fork: boolean; private: boolean; language: string | null };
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

/** Commits recentes (só repositórios públicos), linguagens e calendário. Cache de 10 min no servidor. */
export async function getGitHub(): Promise<GitHub> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 600, expire: 3600 });

  const { user, repos: repoCount, commits: commitCount } = LIVE.github;

  // /users/:user/repos só lista repositórios públicos, mesmo com token: nada privado vaza.
  const repos = (await get<Repo[]>(`/users/${user}/repos?sort=pushed&per_page=30`)).filter((r) => !r.fork && !r.private);

  const lists = await Promise.all(
    repos.slice(0, repoCount).map(async (r) => {
      const list = await get<RepoCommit[]>(`/repos/${r.full_name}/commits?author=${user}&per_page=${commitCount}`).catch(
        () => [] as RepoCommit[], // repositório vazio responde 409
      );
      return list.map<Commit>((c) => ({
        repo: r.name,
        message: c.commit.message.split("\n")[0],
        url: c.html_url,
        date: c.commit.author.date,
      }));
    }),
  );
  const commits = lists
    .flat()
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, commitCount);

  const counts = new Map<string, number>();
  for (const r of repos) if (r.language) counts.set(r.language, (counts.get(r.language) ?? 0) + 1);
  const languages = [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);

  return {
    user,
    url: `https://github.com/${user}`,
    commits,
    languages,
    calendar: await getCalendar(user),
  };
}
