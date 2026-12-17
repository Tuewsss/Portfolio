// ====== EDITE AQUI: de onde vêm os dados "ao vivo" do Explore ======
// As chaves (tokens) ficam no .env.local, nunca aqui. Veja o modelo na pasta de apoio.

export const LIVE = {
  /** Clima: cidade mostrada e coordenadas usadas na previsão (Open-Meteo, sem chave). */
  weather: {
    city: "Mãe d'Água, PB",
    latitude: -7.2586,
    longitude: -37.4269,
    timezone: "America/Fortaleza",
  },
  /** GitHub: só repositórios públicos entram nos commits. */
  github: {
    user: "Tuewsss",
    /** Quantos repositórios (os mais recentes) consultar para montar a lista de commits. */
    repos: 3,
    /** Quantos commits mostrar. */
    commits: 6,
  },
};
