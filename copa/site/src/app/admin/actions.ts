"use server";
import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { chave, db, nickRepetido } from "@/lib/db";
import * as ev from "@/lib/evento";
import { apagarSessao, criarSessao, isAdmin } from "@/lib/sessao";
import type { Estado } from "@/lib/tipos";
import { nickSchema } from "@/lib/validation";

const MAX = 5;
const MINUTOS = 15;
const NAO = { error: "Sua sessão expirou. Entre de novo" };

const atualizar = () => revalidatePath("/", "layout");
const resposta = (erro: string | null, ok: string): Estado => {
  atualizar();
  return erro ? { error: erro } : { ok };
};

export async function adminLogin(_: Estado, fd: FormData): Promise<Estado> {
  const h = await headers();
  const ip = h.get("cf-connecting-ip") ?? h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",").at(-1)?.trim() ?? "desconhecido";
  const agora = Date.now();
  db().prepare("DELETE FROM tentativas_admin WHERE em < ?").run(agora - MINUTOS * 60_000);
  const { n } = db().prepare("SELECT count(*) AS n FROM tentativas_admin WHERE ip = ?").get(ip) as { n: number };
  if (n >= MAX) return { error: `Muitas tentativas. Tente de novo em ${MINUTOS} minutos.` };
  const senha = String(fd.get("password") ?? "");
  const hash = process.env.ADMIN_PASSWORD_HASH;
  if (!hash || !senha || !(await bcrypt.compare(senha, hash))) {
    db().prepare("INSERT INTO tentativas_admin VALUES (?, ?)").run(ip, agora);
    return { error: "Senha incorreta" };
  }
  db().prepare("DELETE FROM tentativas_admin WHERE ip = ?").run(ip);
  await criarSessao("admin");
  redirect(fd.get("para") === "cerimonia" ? "/cerimonia" : "/admin");
}

export async function adminSair() {
  await apagarSessao("admin");
  redirect("/admin/login");
}

export async function editarJogador(_: Estado, fd: FormData): Promise<Estado> {
  if (!(await isAdmin())) return NAO;
  const id = z.string().uuid().safeParse(fd.get("id"));
  const nick = nickSchema.safeParse(String(fd.get("nick") ?? ""));
  if (!id.success) return { error: "Jogador inválido" };
  if (!nick.success) return { error: nick.error.issues[0].message };
  try {
    const r = db().prepare("UPDATE jogadores SET nick = ?, nick_chave = ? WHERE id = ?").run(nick.data, chave(nick.data), id.data);
    if (!r.changes) return { error: "Esse jogador não existe mais" };
  } catch (e) {
    if (nickRepetido(e)) return { error: "Esse apelido já está em uso" };
    throw e;
  }
  // com o sorteio preparado, troca o nome na vaga também
  const erro = ev.mudarEvento((e) =>
    e.sorteio ? { sorteio: { ...e.sorteio, vagas: e.sorteio.vagas.map((v) => (v.playerId === id.data ? { ...v, nick: nick.data } : v)) } } : {},
  );
  return resposta(erro, "Apelido salvo");
}

export async function apagarJogador(_: Estado, fd: FormData): Promise<Estado> {
  if (!(await isAdmin())) return NAO;
  const id = z.string().uuid().safeParse(fd.get("id"));
  if (!id.success) return { error: "Jogador inválido" };
  db().prepare("DELETE FROM jogadores WHERE id = ?").run(id.data);
  // com o sorteio preparado, um bot assume a vaga e fica com o mesmo time
  const erro = ev.mudarEvento((e) => {
    if (!e.sorteio) return {};
    const { vagas } = e.sorteio;
    return { sorteio: { ...e.sorteio, vagas: vagas.map((v) => (v.playerId === id.data ? { nick: ev.botLivre(vagas), playerId: null } : v)) } };
  });
  return resposta(erro, "Jogador apagado");
}

export async function alternarInscricoes(): Promise<Estado> {
  if (!(await isAdmin())) return NAO;
  return resposta(
    ev.mudarEvento((e) => (e.sorteio ? { error: "Descarte o sorteio antes de reabrir as inscrições" } : { inscricoesAbertas: !e.inscricoesAbertas })),
    "Pronto",
  );
}

/** Fecha as inscrições e congela as 32 vagas, completando com bots. */
export async function prepararSorteio(): Promise<Estado> {
  if (!(await isAdmin())) return NAO;
  const erroFechar = ev.mudarEvento((e) => (e.sorteio ? { error: "O sorteio já está preparado" } : { inscricoesAbertas: false }));
  if (erroFechar) return resposta(erroFechar, "");
  const vagas = ev.montarVagas(ev.listarJogadores());
  return resposta(ev.mudarEvento((e) => (e.sorteio ? { error: "O sorteio já está preparado" } : { sorteio: { id: randomUUID(), vagas, h: [] } })), "Sorteio preparado");
}

const passo = z.object({ id: z.string(), n: z.coerce.number().int().min(0) });

export async function avancarSorteio(_: Estado, fd: FormData): Promise<Estado> {
  if (!(await isAdmin())) return NAO;
  const p = passo.safeParse({ id: fd.get("id"), n: fd.get("n") });
  if (!p.success) return { error: "Pedido inválido" };
  const erro = ev.avancar(p.data.id, p.data.n);
  atualizar();
  return erro ? { error: erro } : null;
}

export async function desfazerSorteio(_: Estado, fd: FormData): Promise<Estado> {
  if (!(await isAdmin())) return NAO;
  const p = passo.safeParse({ id: fd.get("id"), n: fd.get("n") });
  if (!p.success) return { error: "Pedido inválido" };
  return resposta(ev.desfazer(p.data.id, p.data.n), "Última bolinha desfeita");
}

/** Mesmas vagas, sorteio do zero. Serve para o ensaio. */
export async function recomecarSorteio(): Promise<Estado> {
  if (!(await isAdmin())) return NAO;
  return resposta(
    ev.mudarEvento((e) => (e.sorteio ? { sorteio: { ...e.sorteio, id: randomUUID(), h: [] } } : { error: "O sorteio ainda não foi preparado" })),
    "Sorteio recomeçado",
  );
}

export async function descartarSorteio(): Promise<Estado> {
  if (!(await isAdmin())) return NAO;
  return resposta(ev.mudarEvento(() => ({ sorteio: null })), "Sorteio descartado");
}
