import "server-only";
import { SignJWT, jwtVerify, type JWTPayload } from "jose";
import { cookies } from "next/headers";
import { BASE } from "./caminho";

/** Cookies assinados. `tipo` impede que a sessão de um jogador sirva como a do admin. "tela" é o link do OBS: só vê a cerimônia. */
type Tipo = "jogador" | "admin" | "tela";
const nomeCookie = (t: Tipo) => `fifa_${t}`;
const HORAS: Record<Tipo, number> = { jogador: 24 * 60, admin: 12, tela: 24 * 30 };

function segredo() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET ausente ou curto demais");
  return new TextEncoder().encode(s);
}

export const assinar = (tipo: Tipo, dados: JWTPayload = {}) =>
  new SignJWT(dados).setProtectedHeader({ alg: "HS256" }).setAudience(tipo).setIssuedAt().setExpirationTime(`${HORAS[tipo]}h`).sign(segredo());

export async function criarSessao(tipo: Tipo, dados: JWTPayload = {}) {
  const token = await assinar(tipo, dados);
  (await cookies()).set(nomeCookie(tipo), token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    // o jogador volta do site do Discord, por isso "lax"
    sameSite: tipo === "admin" ? "strict" : "lax",
    path: BASE,
    maxAge: HORAS[tipo] * 3600,
  });
}
export async function apagarSessao(tipo: Tipo) {
  (await cookies()).delete({ name: nomeCookie(tipo), path: BASE });
}
export async function tokenValido(tipo: Tipo, token: string): Promise<JWTPayload | null> {
  try {
    return (await jwtVerify(token, segredo(), { audience: tipo, algorithms: ["HS256"] })).payload;
  } catch {
    return null;
  }
}
export async function lerSessao(tipo: Tipo): Promise<JWTPayload | null> {
  const token = (await cookies()).get(nomeCookie(tipo))?.value;
  return token ? tokenValido(tipo, token) : null;
}
export const isAdmin = async () => !!(await lerSessao("admin"));
export const podeVerCerimonia = async () => (await isAdmin()) || !!(await lerSessao("tela"));
