// ====== EDITE AQUI: de onde vêm os dados "ao vivo" ======
// As chaves (tokens) ficam no .env, nunca aqui.

export const LIVE = {
  /** Fuso do Mateus: define o "hoje" do gráfico de commits. */
  timezone: "America/Fortaleza",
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
