// Sol e lua de verdade para um lugar (as contas aproximadas da NOAA: erro de poucos minutos, sobra para um céu em pixel).

const RAD = Math.PI / 180;
const DAY_MS = 86_400_000;
/** Dias desde 1/1/2000 ao meio-dia UTC (J2000). */
const daysSinceJ2000 = (ms: number) => ms / DAY_MS + 2440587.5 - 2451545;

export type SunState = {
  /** Altura do sol acima do horizonte, em graus (negativo = abaixo). */
  elevation: number;
  /** De dia: 0 no nascer, 0,5 ao meio-dia solar, 1 no pôr do sol. De noite: null. */
  day: number | null;
  /** De noite: 0 no pôr do sol, 1 no nascer seguinte. De dia: null. */
  night: number | null;
};

/** Onde está o sol agora, visto de (latitude, longitude). */
export function sunState(ms: number, latitude: number, longitude: number): SunState {
  const d = daysSinceJ2000(ms);
  const g = (357.529 + 0.98560028 * d) * RAD; // anomalia média
  const q = 280.459 + 0.98564736 * d; // longitude média
  const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD; // longitude eclíptica
  const e = (23.439 - 0.00000036 * d) * RAD; // inclinação da Terra
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)) / RAD; // ascensão reta, graus
  const dec = Math.asin(Math.sin(e) * Math.sin(L)); // declinação, rad
  const gmst = 18.697374558 + 24.06570982441908 * d; // tempo sideral de Greenwich, horas
  let hourAngle = ((((gmst * 15 + longitude - ra) % 360) + 540) % 360) - 180; // -180..180, graus
  const lat = latitude * RAD;
  const elevation = Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(hourAngle * RAD)) / RAD;
  // Ângulo do pôr do sol (meio arco do dia), em graus.
  const half = Math.acos(Math.max(-1, Math.min(1, -Math.tan(lat) * Math.tan(dec)))) / RAD;
  if (Math.abs(hourAngle) < half) return { elevation, day: (hourAngle + half) / (2 * half), night: null };
  hourAngle = (hourAngle - half + 360) % 360;
  return { elevation, day: null, night: hourAngle / (360 - 2 * half) };
}

/** Fase da lua: 0 = nova, 0,25 = quarto crescente, 0,5 = cheia, 0,75 = quarto minguante. */
export function moonPhase(ms: number): number {
  // Lua nova de referência: 6/1/2000 18:14 UTC (5,26 dias depois de J2000).
  const age = (daysSinceJ2000(ms) - 5.26) / 29.530588853;
  return age - Math.floor(age);
}
