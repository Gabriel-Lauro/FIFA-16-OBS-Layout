import "server-only";
import { createHash } from "node:crypto";
import { db, transacao } from "./db";
import * as logica from "./logica.js";
import type { Evento, Leitura, Sorteio, Vaga } from "./tipos";

export const VAGAS = logica.N;
export const LETRAS = logica.LETRAS;
export const TIMES = logica.TIMES as { nome: string; arq: string; id: number; pote: number }[];
export const ler = logica.ler as unknown as (h: Evento[]) => Leitura;
export const proximo = logica.proximo as unknown as (h: Evento[]) => Evento | null;

const BOTS = "Canela,Pipoca,Fominha,Muralha,Trivela,Bagre,Foguete,Caneta,Maestro,Volante,Paredão,Xerife,Gandula,Raposa,Cometa,Tubarão,Matador,Pantera,Craque,Goleiro,Zagueiro,Bicicleta,Chaleira,Prancheta,Reserva,Veterano,Turbina,Parafuso,Bateria,Chuteira,Apito,Escanteio"
  .split(",")
  .map((n) => `Bot ${n}`);

export type Jogador = { id: string; discordId: string; discordName: string; nick: string };
type DadosEvento = { inscricoesAbertas: boolean; sorteio: Sorteio | null; versao: number };

/** Os 32 primeiros inscritos entram; o que faltar vira bot. */
export function montarVagas(jogadores: Jogador[]): Vaga[] {
  const v: Vaga[] = jogadores.slice(0, VAGAS).map((p) => ({ nick: p.nick, playerId: p.id }));
  for (let i = 0; v.length < VAGAS; i++) v.push({ nick: BOTS[i], playerId: null });
  return v;
}
export const botLivre = (vagas: Vaga[]) => BOTS.find((b) => !vagas.some((v) => v.nick === b)) ?? "Bot";

export const listarJogadores = () =>
  db().prepare("SELECT id, discord_id AS discordId, discord_nome AS discordName, nick FROM jogadores ORDER BY ordem").all() as unknown as Jogador[];

export function lerEvento(): DadosEvento {
  const e = db().prepare("SELECT inscricoes_abertas, sorteio, versao FROM evento WHERE id = 1").get() as { inscricoes_abertas: number; sorteio: string | null; versao: number };
  return { inscricoesAbertas: !!e.inscricoes_abertas, sorteio: e.sorteio ? JSON.parse(e.sorteio) : null, versao: e.versao };
}

/** Lê e grava de uma vez só, para dois cliques juntos não tirarem duas bolinhas. Devolve erro ou null. */
export const mudarEvento = (f: (e: DadosEvento) => { error: string } | Partial<Omit<DadosEvento, "versao">>): string | null =>
  transacao(() => {
    const e = lerEvento();
    const r = f(e);
    if ("error" in r) return r.error;
    const n = { ...e, ...r };
    db()
      .prepare("UPDATE evento SET inscricoes_abertas = ?, sorteio = ?, versao = versao + 1 WHERE id = 1")
      .run(n.inscricoesAbertas ? 1 : 0, n.sorteio && JSON.stringify(n.sorteio));
    return null;
  });

/** Tira a próxima bolinha. `n` é quantas já saíram na tela de quem clicou. */
export const avancar = (id: string, n: number) =>
  mudarEvento((e) => {
    if (!e.sorteio || e.sorteio.id !== id) return { error: "O sorteio ainda não foi preparado" };
    if (e.sorteio.h.length !== n) return { error: "A tela estava desatualizada. Tente de novo" };
    const novo = proximo(e.sorteio.h);
    if (!novo) return { error: "O sorteio já terminou" };
    return { sorteio: { ...e.sorteio, h: [...e.sorteio.h, novo] } };
  });
export const desfazer = (id: string, n: number) =>
  mudarEvento((e) => {
    if (!e.sorteio || e.sorteio.id !== id) return { error: "O sorteio ainda não foi preparado" };
    if (e.sorteio.h.length !== n || !n) return { error: "Não há bolinha para desfazer" };
    return { sorteio: { ...e.sorteio, h: e.sorteio.h.slice(0, -1) } };
  });

/** O que a tela da cerimônia recebe. Antes de preparar, mostra uma prévia com quem já se inscreveu. */
export function estadoCerimonia(admin: boolean) {
  const e = lerEvento();
  const vagas = e.sorteio?.vagas ?? montarVagas(listarJogadores());
  const id = e.sorteio?.id ?? "previa-" + createHash("sha1").update(JSON.stringify(vagas)).digest("hex").slice(0, 12);
  return {
    id,
    v: e.versao,
    admin: admin && !!e.sorteio,
    nomes: vagas.map((v) => v.nick),
    bots: vagas.map((v) => !v.playerId),
    avatares: vagas.map((v) => (v.playerId ? `/fifa/api/avatar/${v.playerId}` : null)),
    h: e.sorteio?.h ?? [],
  };
}
