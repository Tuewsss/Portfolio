/** Caracteres do mais apagado ao mais aceso (o espaço é "nada"). */
export const RAMP = " .:-=+*#%@";

/** Brilho mínimo para uma célula ganhar caractere. */
export const MIN_BRIGHTNESS = 0.08;

/**
 * Brilho (0–1) → posição na rampa. Nunca devolve o espaço: quem chama já pulou as células
 * apagadas. Ex.: 0,40 → "=", 0,65 → "*", 0,95 → "@".
 */
export function brightnessToIndex(b: number) {
  return Math.max(1, Math.min(RAMP.length - 1, Math.floor(b * (RAMP.length - 1)) + 1));
}
