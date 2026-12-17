// Textos da abertura (boot). Regra: só dados verdadeiros e locais, sem chamar nada na rede.
// {projetos}, {trofeus} e {total} são trocados pelos números da visita.

/** Primeira linha (cabeçalho do "sistema"). */
export const BOOT_TITLE = "MM-OS v1.0";

/** O sistema carregando (igual em toda visita). */
export const BOOT_LINES = {
  subtitle: "iniciando console",
  steps: [
    "carregando perfil do sistema",
    "projetos carregados: {projetos}",
    "troféus: {trofeus} de {total}",
    "interface pronta",
  ],
};

/** Convite no fim da carga, conforme o jeito de entrar (a tecla aparece numa caixinha). */
export const BOOT_PROMPT = {
  kbd: { before: "pressione ", key: "Enter", after: " para entrar" },
  pad: { before: "pressione ", key: "✕", after: " para entrar" },
  touch: { before: "toque para entrar", key: "", after: "" },
};

/**
 * Easter egg 1: segurar o botão de entrar por 15 s. O "sistema" despeja código fictício e, na tela
 * final, cada linha esconde uma letra da frase (lida de cima para baixo). A resposta (4, de Resident
 * Evil 4) é o 1º número da chave de acesso do perfil secreto — e nunca aparece escrita.
 */
export const EGG_HOLD = {
  /** Segundos segurando. */
  seconds: 15,
  phrase: "O NÚMERO DA MELHOR FRANQUIA",
  header: "MM-OS · despejo de memória (modo de depuração)",
  link: {
    text: "// ref: pt.wikipedia.org/wiki/Resident_Evil_4",
    href: "https://pt.wikipedia.org/wiki/Resident_Evil_4",
  },
  found: "fragmento 1 da chave de acesso encontrado",
  back: {
    kbd: { before: "pressione ", key: "Enter", after: " para voltar" },
    pad: { before: "pressione ", key: "✕", after: " para voltar" },
    touch: { before: "toque para voltar", key: "", after: "" },
  },
};
