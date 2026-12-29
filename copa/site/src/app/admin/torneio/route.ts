import { isAdmin } from "@/lib/sessao";
import { ler, lerEvento } from "@/lib/evento";
import { gerarTorneio } from "@/lib/torneio-db";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdmin())) return new Response("Não autorizado", { status: 401 });
  const { sorteio } = lerEvento();
  if (!sorteio || !ler(sorteio.h).fim) return new Response("O sorteio ainda não terminou", { status: 409 });
  return new Response(Buffer.from(gerarTorneio(sorteio)), {
    headers: { "Content-Type": "application/octet-stream", "Content-Disposition": 'attachment; filename="copa-do-mundo.db"', "Cache-Control": "no-store" },
  });
}
