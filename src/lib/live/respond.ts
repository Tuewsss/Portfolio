import { connection } from "next/server";
import type { Live } from "./types";

/**
 * Resposta das rotas ao vivo. Roda sempre na hora do pedido (connection), e o cache
 * fica nas funções de busca ("use cache"): assim um erro nunca vira página estática.
 */
export async function respond<T>(load: () => Promise<T>, configured = true): Promise<Response> {
  await connection();
  let body: Live<T>;
  if (!configured) {
    body = { ok: false, reason: "config" };
  } else {
    try {
      body = { ok: true, data: await load() };
    } catch (err) {
      console.error("[ao vivo]", err);
      body = { ok: false, reason: "error" };
    }
  }
  return Response.json(body, { headers: { "Cache-Control": "no-store" } });
}
