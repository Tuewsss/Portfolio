export type Theme = "light" | "dark";

export const THEME_KEY = "theme";

/**
 * Roda no <head>, antes da primeira pintura: aplica o tema salvo para a tela não piscar.
 * Sem escolha salva (ou com o localStorage bloqueado), vale o tema do sistema, pelo CSS.
 */
export const THEME_SCRIPT = `try{var t=localStorage.getItem("${THEME_KEY}");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;
