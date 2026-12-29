import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { Avatar } from "@/components/avatar";
import { Bandeira } from "@/components/bandeira";
import { ConfirmButton } from "@/components/confirm-button";
import { btnCls, cardCls, h1Cls, inputCls } from "@/components/ui";
import { LETRAS, TIMES, VAGAS, ler, lerEvento, listarJogadores, montarVagas } from "@/lib/evento";
import { getAuthUser } from "@/lib/player";
import { desistir, inscrever, sair } from "./actions";

export const dynamic = "force-dynamic";

function CampoApelido({ valor }: { valor?: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor="nick" className="text-sm font-medium">
        Apelido
      </label>
      <input id="nick" name="nick" className={inputCls} defaultValue={valor} required minLength={2} maxLength={13} autoComplete="off" spellCheck={false} />
      <p className="text-xs text-muted">Até 13 caracteres. É o nome que aparece no sorteio e no placar da live.</p>
    </div>
  );
}

export default async function Home() {
  const user = await getAuthUser();
  const evento = lerEvento();
  const jogadores = listarJogadores();
  const pos = user ? jogadores.findIndex((p) => p.discordId === user.discordId) : -1;
  const eu = pos >= 0 ? jogadores[pos] : null;
  const s = evento.sorteio;
  const r = ler(s?.h ?? []);
  const vagas = s?.vagas ?? montarVagas(jogadores);
  const minhaVaga = eu ? vagas.findIndex((v) => v.playerId === eu.id) : -1;
  const meuTime = minhaVaga >= 0 ? r.timeDe[minhaVaga] : undefined;
  const meuGrupo = meuTime === undefined ? -1 : r.grupos.findIndex((g) => g.includes(meuTime));
  const gente = vagas.filter((v) => v.playerId).length;

  return (
    <>
      <header className="topo">
        <div className="mx-auto max-w-5xl px-5 pb-12 pt-5 sm:pb-16">
          <div className="flex min-h-6 justify-end text-sm">
            {user && (
              <form action={sair} className="flex items-center gap-3 rounded-md bg-bg/70 px-3 py-1.5">
                <span className="max-w-40 truncate">{user.discordName}</span>
                <button className="underline underline-offset-2">Sair</button>
              </form>
            )}
          </div>
          <h1 className="mt-8 font-title text-5xl font-black leading-none tracking-tight sm:text-7xl">Copa do Mundo</h1>
          <p className="mt-3 inline-block bg-bg px-2 py-1 text-lg">32 jogadores, 32 seleções, no FIFA 16.</p>
        </div>
      </header>

      <main className="mx-auto grid max-w-5xl gap-10 px-5 py-10 lg:grid-cols-[320px_1fr]">
        <section className="self-start">
          {eu ? (
            <div className={cardCls}>
              <div className="flex items-center gap-3">
                <Avatar playerId={eu.id} className="h-12 w-12" />
                <h2 className={`${h1Cls} min-w-0 truncate`}>{eu.nick}</h2>
              </div>
              {meuTime !== undefined ? (
                <p className="mt-4 flex items-center gap-3 text-lg font-semibold">
                  <Bandeira arq={TIMES[meuTime].arq} className="h-8 w-12" />
                  {TIMES[meuTime].nome}
                  {meuGrupo >= 0 && <span className="font-normal text-muted">Grupo {LETRAS[meuGrupo]}</span>}
                </p>
              ) : minhaVaga >= 0 ? (
                <p className="mt-4 text-muted">Sua vaga está garantida. Agora é esperar o sorteio.</p>
              ) : (
                <p className="mt-4 text-muted">
                  {s ? "Você ficou na lista de espera." : `Você é o ${pos + 1 - VAGAS}º da lista de espera. Se alguém sair, você entra.`}
                </p>
              )}
              {evento.inscricoesAbertas && (
                <details className="mt-5 border-t border-line pt-4 text-sm">
                  <summary className="cursor-pointer text-muted hover:text-fg">Trocar apelido ou sair</summary>
                  <div className="mt-4 flex flex-col gap-5">
                    <ActionForm action={inscrever}>
                      <CampoApelido valor={eu.nick} />
                      <button className={btnCls}>Salvar</button>
                    </ActionForm>
                    <ActionForm action={desistir}>
                      <ConfirmButton confirmText="Perder a vaga?">Cancelar inscrição</ConfirmButton>
                    </ActionForm>
                  </div>
                </details>
              )}
            </div>
          ) : !evento.inscricoesAbertas ? (
            <p className={cardCls}>As inscrições estão fechadas.</p>
          ) : user ? (
            <div className={cardCls}>
              <h2 className={`${h1Cls} mb-4`}>Faça sua inscrição</h2>
              <ActionForm action={inscrever}>
                <CampoApelido />
                <button className={btnCls}>{jogadores.length >= VAGAS ? "Entrar na lista de espera" : "Garantir minha vaga"}</button>
              </ActionForm>
            </div>
          ) : (
            <div className={cardCls}>
              <h2 className={h1Cls}>Quer jogar?</h2>
              <p className="mb-5 mt-2 text-muted">Entre com o Discord e escolha um apelido. As vagas que sobrarem ficam com os bots.</p>
              <Link href="/login" className={`${btnCls} w-full`}>
                Participar
              </Link>
            </div>
          )}
        </section>

        {r.nGrupos > 0 ? (
          <section>
            <h2 className={`${h1Cls} mb-4`}>Grupos</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {r.grupos.map((g, i) => (
                <div key={i} className="overflow-hidden rounded-lg border border-line bg-surface">
                  <h3 className="bg-[#5326c9] px-4 py-2 font-title font-extrabold">Grupo {LETRAS[i]}</h3>
                  <ul className="divide-y divide-line">
                    {[0, 1, 2, 3].map((j) => {
                      const k = g[j];
                      if (k === undefined) return <li key={j} className="h-13" />;
                      const v = vagas[r.donoDe[k]];
                      return (
                        <li key={j} className={`flex h-13 items-center gap-3 px-4 ${eu && v.playerId === eu.id ? "bg-ink text-ink-fg" : ""}`}>
                          <Bandeira arq={TIMES[k].arq} />
                          <span className="min-w-0 flex-1 truncate font-semibold">{TIMES[k].nome}</span>
                          <span className="truncate text-sm">{v.nick}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        ) : (
          <section>
            <div className="mb-4 flex items-baseline justify-between gap-3">
              <h2 className={h1Cls}>Participantes</h2>
              <span className="text-muted">
                {gente} de {VAGAS}
              </span>
            </div>
            <ul className="grid gap-2 min-[380px]:grid-cols-2 sm:grid-cols-3">
              {vagas.map((v, i) => {
                const k = r.timeDe[i];
                return (
                  <li key={i} className={`flex min-w-0 items-center gap-2.5 rounded-md border border-line px-2.5 py-2 ${v.playerId ? "bg-surface" : "text-muted"}`}>
                    <Avatar playerId={v.playerId} />
                    <span className="min-w-0 flex-1 truncate">{v.nick}</span>
                    {k !== undefined && <Bandeira arq={TIMES[k].arq} className="h-5 w-7" />}
                  </li>
                );
              })}
            </ul>
            {!s && jogadores.length > VAGAS && (
              <p className="mt-4 text-sm text-muted">
                Lista de espera: {jogadores.slice(VAGAS).map((p) => p.nick).join(", ")}
              </p>
            )}
          </section>
        )}
      </main>
    </>
  );
}
