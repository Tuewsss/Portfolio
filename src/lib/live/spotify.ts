import { cacheLife } from "next/cache";
import type { Spotify, Track } from "./types";

/** As três chaves existem? (sem elas o card mostra "não configurado") */
export const spotifyConfigured = () =>
  Boolean(process.env.SPOTIFY_CLIENT_ID && process.env.SPOTIFY_CLIENT_SECRET && process.env.SPOTIFY_REFRESH_TOKEN);

/** Troca o refresh token (guardado no .env.local) por um token de acesso, que vale 1 h. */
async function getAccessToken(): Promise<string> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 3000, expire: 3500 });

  const id = process.env.SPOTIFY_CLIENT_ID!;
  const secret = process.env.SPOTIFY_CLIENT_SECRET!;
  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: process.env.SPOTIFY_REFRESH_TOKEN! }),
  });
  if (!res.ok) throw new Error(`Spotify (token) respondeu ${res.status}`);
  return (await res.json()).access_token;
}

type SpotifyTrack = {
  name: string;
  artists: { name: string }[];
  album: { name: string; images: { url: string; width: number }[] };
  external_urls: { spotify: string };
};

function toTrack(t: SpotifyTrack): Track {
  // A menor capa com pelo menos 300 px (a lista vem da maior para a menor).
  const images = t.album.images;
  const image = [...images].reverse().find((i) => i.width >= 300) ?? images[0];
  return {
    title: t.name,
    artists: t.artists.map((a) => a.name).join(", "),
    album: t.album.name,
    image: image?.url ?? null,
    url: t.external_urls.spotify,
  };
}

/** O que está tocando agora; se nada, a última música ouvida. Cache curto (15 s). */
export async function getSpotify(): Promise<Spotify> {
  "use cache";
  cacheLife({ stale: 15, revalidate: 15, expire: 60 });

  const auth = { Authorization: `Bearer ${await getAccessToken()}` };

  const now = await fetch("https://api.spotify.com/v1/me/player/currently-playing", { headers: auth });
  if (now.status === 200) {
    const json = await now.json();
    // Podcasts e anúncios vêm sem "item" de música: tratamos como "nada tocando".
    if (json.is_playing && json.item?.type === "track") {
      return { playing: true, track: toTrack(json.item), progressMs: json.progress_ms, durationMs: json.item.duration_ms };
    }
  } else if (now.status !== 204) {
    throw new Error(`Spotify (tocando agora) respondeu ${now.status}`);
  }

  const recent = await fetch("https://api.spotify.com/v1/me/player/recently-played?limit=1", { headers: auth });
  if (!recent.ok) throw new Error(`Spotify (recentes) respondeu ${recent.status}`);
  const item = (await recent.json()).items?.[0];
  return { playing: false, track: item ? toTrack(item.track) : null, playedAt: item?.played_at ?? null };
}
