import { isAdmin, podeVerCerimonia } from "@/lib/sessao";
import { avancar, desfazer, estadoCerimonia } from "@/lib/evento";
import { z } from "zod";

export const dynamic = "force-dynamic";
const semCache = { headers: { "Cache-Control": "no-store" } };

export async function GET() {
  if (!(await podeVerCerimonia())) return new Response("Não autorizado", { status: 401 });
  return Response.json(estadoCerimonia(await isAdmin()), semCache);
}

const pedido = z.object({ acao: z.enum(["avancar", "desfazer"]), id: z.string(), n: z.number().int().min(0) });

export async function POST(request: Request) {
  if (!(await isAdmin())) return new Response("Não autorizado", { status: 401 });
  const p = pedido.safeParse(await request.json().catch(() => null));
  if (!p.success) return new Response("Pedido inválido", { status: 400 });
  // Se a tela estava atrasada, nada muda e ela recebe o estado atual.
  (p.data.acao === "avancar" ? avancar : desfazer)(p.data.id, p.data.n);
  return Response.json(estadoCerimonia(true), semCache);
}
