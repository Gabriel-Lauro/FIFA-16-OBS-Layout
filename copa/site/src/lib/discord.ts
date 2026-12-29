import "server-only";
import { z } from "zod";
import { BASE, siteOrigin } from "./caminho";
import type { AuthUser } from "./player";

export const COOKIE_ESTADO = "fifa_oauth";
export const voltaDoDiscord = (request: Request) => `${siteOrigin(request)}${BASE}/auth/callback`;

export function enderecoDeLogin(request: Request, estado: string): string {
  const id = process.env.DISCORD_CLIENT_ID;
  if (!id) throw new Error("DISCORD_CLIENT_ID ausente");
  const q = new URLSearchParams({ client_id: id, response_type: "code", redirect_uri: voltaDoDiscord(request), scope: "identify", state: estado });
  return `https://discord.com/oauth2/authorize?${q}`;
}

const usuario = z.object({ id: z.string().regex(/^\d{5,25}$/), username: z.string(), global_name: z.string().nullish(), avatar: z.string().regex(/^\w+$/).nullish() });

/** Troca o código pelo perfil. O token do Discord é usado uma vez e não fica guardado. */
export async function buscarPerfil(request: Request, code: string): Promise<AuthUser> {
  const espera = () => AbortSignal.timeout(10_000);
  const t = await fetch("https://discord.com/api/v10/oauth2/token", {
    method: "POST",
    body: new URLSearchParams({
      client_id: process.env.DISCORD_CLIENT_ID ?? "",
      client_secret: process.env.DISCORD_CLIENT_SECRET ?? "",
      grant_type: "authorization_code",
      code,
      redirect_uri: voltaDoDiscord(request),
    }),
    signal: espera(),
  });
  if (!t.ok) throw new Error(`Discord recusou o código (${t.status})`);
  const { access_token } = z.object({ access_token: z.string() }).parse(await t.json());
  const r = await fetch("https://discord.com/api/v10/users/@me", { headers: { Authorization: `Bearer ${access_token}` }, signal: espera() });
  if (!r.ok) throw new Error(`Discord não devolveu o perfil (${r.status})`);
  const u = usuario.parse(await r.json());
  const avatarUrl = u.avatar
    ? `https://cdn.discordapp.com/avatars/${u.id}/${u.avatar}.png?size=256`
    : `https://cdn.discordapp.com/embed/avatars/${Number((BigInt(u.id) >> BigInt(22)) % BigInt(6))}.png`;
  return { discordId: u.id, discordName: u.global_name || u.username, avatarUrl };
}
