"use server";
import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { chave, db, nickRepetido } from "@/lib/db";
import { lerEvento } from "@/lib/evento";
import { getAuthUser, loginDeTeste } from "@/lib/player";
import { apagarSessao, criarSessao } from "@/lib/sessao";
import type { Estado } from "@/lib/tipos";
import { nickSchema } from "@/lib/validation";

const FECHADO = { error: "As inscrições estão fechadas" };

export async function sair() {
  await apagarSessao("jogador");
  redirect("/");
}

/** Só com "npm run dev" e DEV_LOGIN=1. */
export async function entrarTeste(fd: FormData) {
  if (!loginDeTeste()) return;
  const n = Math.trunc(Number(fd.get("n"))) || 1;
  await criarSessao("jogador", { sub: `teste-${n}`, nome: `teste${n}`, avatar: `https://cdn.discordapp.com/embed/avatars/${n % 6}.png` });
  redirect("/");
}

export async function inscrever(_: Estado, fd: FormData): Promise<Estado> {
  const user = await getAuthUser();
  if (!user) return { error: "Entre com o Discord primeiro" };
  if (!lerEvento().inscricoesAbertas) return FECHADO;
  const nick = nickSchema.safeParse(String(fd.get("nick") ?? ""));
  if (!nick.success) return { error: nick.error.issues[0].message };
  try {
    db()
      .prepare(
        `INSERT INTO jogadores (id, discord_id, discord_nome, avatar_url, nick, nick_chave) VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT (discord_id) DO UPDATE SET discord_nome = excluded.discord_nome, avatar_url = excluded.avatar_url, nick = excluded.nick, nick_chave = excluded.nick_chave`,
      )
      .run(randomUUID(), user.discordId, user.discordName, user.avatarUrl, nick.data, chave(nick.data));
  } catch (e) {
    if (nickRepetido(e)) return { error: "Esse apelido já está em uso" };
    throw e;
  }
  revalidatePath("/", "layout");
  return { ok: "Inscrição salva" };
}

export async function desistir(): Promise<Estado> {
  const user = await getAuthUser();
  if (!user) return { error: "Entre com o Discord primeiro" };
  if (!lerEvento().inscricoesAbertas) return FECHADO;
  db().prepare("DELETE FROM jogadores WHERE discord_id = ?").run(user.discordId);
  revalidatePath("/", "layout");
  return { ok: "Inscrição cancelada" };
}
