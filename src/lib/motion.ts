/** Movimento reduzido: preferência do sistema ou o botão da central de controle. */
export function isReduced() {
  if (typeof window === "undefined") return false;
  return (
    matchMedia("(prefers-reduced-motion: reduce)").matches ||
    document.body.classList.contains("calm")
  );
}

/** Tempo de animação: zero quando o movimento está reduzido. */
export function wait(ms: number) {
  return isReduced() ? 0 : ms;
}
