// ====== EDITE AQUI: de onde vêm os dados "ao vivo" da tela Início ======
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
    /** Máximo de repositórios consultados (os que receberam push mais recente). */
    repos: 8,
    /** Janela da fileira Novidades: repositório sem commit nestes dias não aparece. */
    windowDays: 7,
    /** Dias de histórico desenhados no destaque de cada repositório. */
    historyDays: 30,
    /** Commits destas últimas horas viram estrelas cadentes ao abrir a Início. */
    recentHours: 24,
    /** De quanto em quanto tempo a tela procura commit novo (o servidor guarda a resposta por 2,5 min). */
    pollMs: 150_000,
  },
};
