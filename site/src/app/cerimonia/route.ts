import { NextResponse } from "next/server";
import { BASE, siteOrigin } from "@/lib/caminho";
import { HTML } from "@/lib/cerimonia-html";
import { criarSessao, isAdmin, podeVerCerimonia, tokenValido } from "@/lib/sessao";

export const dynamic = "force-dynamic";

/** Só entra com a senha do admin ou com o link do OBS (?chave=), que apenas mostra. */
export async function GET(request: Request) {
  const base = siteOrigin(request) + BASE;
  const chave = new URL(request.url).searchParams.get("chave");
  if (chave && (await tokenValido("tela", chave))) {
    if (!(await isAdmin())) await criarSessao("tela");
    return NextResponse.redirect(`${base}/cerimonia`); // tira a chave do endereço
  }
  if (!(await podeVerCerimonia())) return NextResponse.redirect(`${base}/admin/login?para=cerimonia`);
  return new Response(HTML, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}
