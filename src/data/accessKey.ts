import type { TrophyId } from "./trophies";

/** Quantas casas tem a chave de acesso do perfil secreto (uma por easter egg). */
export const KEY_LENGTH = 10;

/**
 * Fragmentos que já existem no site, NA ORDEM DAS CASAS (o 1º easter egg é a 1ª casa).
 * `egg` é o id salvo em `eggs` quando a pessoa encontra o easter egg.
 */
export const FRAGMENTS: { egg: string; digit: number; trophy: TrophyId }[] = [
  { egg: "hold", digit: 4, trophy: "hold" },
];
