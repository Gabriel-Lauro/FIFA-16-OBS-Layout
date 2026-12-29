import "server-only";
import { lerSessao } from "./sessao";

export type AuthUser = { discordId: string; discordName: string; avatarUrl: string | null };

export const loginDeTeste = () => process.env.NODE_ENV !== "production" && process.env.DEV_LOGIN === "1";

/** Só aceita imagem do CDN do Discord. */
export function avatarSeguro(url: unknown): string | null {
  try {
    const u = new URL(String(url));
    return u.protocol === "https:" && u.hostname === "cdn.discordapp.com" ? u.href : null;
  } catch {
    return null;
  }
}

export async function getAuthUser(): Promise<AuthUser | null> {
  const s = await lerSessao("jogador");
  if (!s?.sub) return null;
  return { discordId: s.sub, discordName: String(s.nome), avatarUrl: avatarSeguro(s.avatar) };
}
