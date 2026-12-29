import { z } from "zod";
import { db } from "@/lib/db";
import { avatarSeguro } from "@/lib/player";

/** Entrega a foto do Discord pelo próprio site: o 3D não aceita imagem de outro domínio. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = z.string().uuid().safeParse((await params).id);
  if (!id.success) return new Response(null, { status: 404 });
  const p = db().prepare("SELECT avatar_url AS url FROM jogadores WHERE id = ?").get(id.data);
  const url = avatarSeguro(p?.url);
  if (!url) return new Response(null, { status: 404 });
  const r = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(8000) }).catch(() => null);
  const tipo = r?.headers.get("content-type") ?? "";
  if (!r?.ok || !/^image\/(png|jpeg|webp|gif)$/.test(tipo)) return new Response(null, { status: 404 });
  return new Response(r.body, { headers: { "Content-Type": tipo, "Cache-Control": "public, max-age=3600", "X-Content-Type-Options": "nosniff" } });
}
