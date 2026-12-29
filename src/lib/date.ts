import { cacheLife } from "next/cache";
import { LIVE } from "@/data/live";

const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/** Ano atual no fuso do Mateus. Em cache por um dia, para a página continuar estática. */
export async function getCurrentYear(): Promise<number> {
  "use cache";
  cacheLife("days");
  return Number(new Intl.DateTimeFormat("en-US", { timeZone: LIVE.timezone, year: "numeric" }).format(new Date()));
}

/** "2026-12-28" vira "28 dez", ou "28 dez 2026" quando o ano não é o atual. */
export function shortDate(date: string, currentYear: number): string {
  const [year, month, day] = date.split("-").map(Number);
  const text = `${day} ${MONTHS[month - 1]}`;
  return year === currentYear ? text : `${text} ${year}`;
}
