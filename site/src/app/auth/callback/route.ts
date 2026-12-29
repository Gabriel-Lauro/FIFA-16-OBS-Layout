import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { BASE, siteOrigin } from "@/lib/caminho";
import { COOKIE_ESTADO, buscarPerfil } from "@/lib/discord";
import { criarSessao } from "@/lib/sessao";

export async function GET(request: Request) {
  const origem = siteOrigin(request) + BASE;
  const q = new URL(request.url).searchParams;
  const loja = await cookies();
  const estado = loja.get(COOKIE_ESTADO)?.value;
  loja.delete({ name: COOKIE_ESTADO, path: BASE });
  const code = q.get("code");
  if (code && estado && q.get("state") === estado) {
    try {
      const u = await buscarPerfil(request, code);
      await criarSessao("jogador", { sub: u.discordId, nome: u.discordName, avatar: u.avatarUrl });
      return NextResponse.redirect(origem);
    } catch (e) {
      console.error("login do Discord:", e);
    }
  }
  return NextResponse.redirect(`${origem}/login?erro=1`);
}
