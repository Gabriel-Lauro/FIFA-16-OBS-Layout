import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { BASE } from "@/lib/caminho";
import { COOKIE_ESTADO, enderecoDeLogin } from "@/lib/discord";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  // o Discord devolve este valor; se vier diferente, o login não começou neste navegador
  const estado = randomBytes(24).toString("base64url");
  const destino = enderecoDeLogin(request, estado);
  (await cookies()).set(COOKIE_ESTADO, estado, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: BASE, maxAge: 600 });
  return NextResponse.redirect(destino);
}
