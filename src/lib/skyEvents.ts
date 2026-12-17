// Pedidos de estrela cadente para o céu da Início (LiveSky). Quem pede não precisa conhecer o céu:
// commit novo, troca de cartão na fileira ou a chuva de estrelas da abertura chamam `launchStar()`.

type Listener = () => void;
const listeners = new Set<Listener>();

/** Pede uma estrela (o céu enfileira e solta uma de cada vez; com movimento reduzido, ignora). */
export function launchStar() {
  for (const l of listeners) l();
}

/** O céu escuta os pedidos. Devolve a função que para de escutar. */
export function onStar(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
