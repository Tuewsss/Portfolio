import { cacheLife } from "next/cache";
import { LIVE } from "@/data/live";
import type { Weather, WeatherKind } from "./types";

/** Códigos WMO do Open-Meteo → texto em português e tipo de céu. */
function describe(code: number): { label: string; kind: WeatherKind } {
  if (code === 0) return { label: "Céu limpo", kind: "clear" };
  if (code === 1) return { label: "Quase sem nuvens", kind: "clear" };
  if (code === 2) return { label: "Parcialmente nublado", kind: "partly" };
  if (code === 3) return { label: "Nublado", kind: "cloud" };
  if (code === 45 || code === 48) return { label: "Neblina", kind: "fog" };
  if (code >= 51 && code <= 57) return { label: "Garoa", kind: "rain" };
  if (code === 61 || code === 80) return { label: "Chuva fraca", kind: "rain" };
  if (code === 63 || code === 81) return { label: "Chuva", kind: "rain" };
  if (code === 65 || code === 82 || code === 66 || code === 67) return { label: "Chuva forte", kind: "rain" };
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return { label: "Neve", kind: "snow" };
  if (code >= 95) return { label: "Trovoada", kind: "storm" };
  return { label: "Tempo instável", kind: "cloud" };
}

/** Clima atual da cidade (cache de 30 min no servidor). Lança erro se a fonte falhar, para o erro não ficar guardado. */
export async function getWeather(): Promise<Weather> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 1800, expire: 7200 });

  const { city, latitude, longitude, timezone } = LIVE.weather;
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    timezone,
    current: "temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day",
    daily: "temperature_2m_max,temperature_2m_min",
    forecast_days: "1",
  });
  const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
  if (!res.ok) throw new Error(`Open-Meteo respondeu ${res.status}`);
  const json = await res.json();
  const c = json.current;

  return {
    city,
    temp: Math.round(c.temperature_2m),
    feels: Math.round(c.apparent_temperature),
    humidity: Math.round(c.relative_humidity_2m),
    wind: Math.round(c.wind_speed_10m),
    isDay: c.is_day === 1,
    max: Math.round(json.daily.temperature_2m_max[0]),
    min: Math.round(json.daily.temperature_2m_min[0]),
    ...describe(c.weather_code),
  };
}
