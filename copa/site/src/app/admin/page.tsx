import { redirect } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { Avatar } from "@/components/avatar";
import { Bandeira } from "@/components/bandeira";
import { CopiarLink } from "@/components/copiar-link";
import { ConfirmButton } from "@/components/confirm-button";
import { btnCls, btnGhostCls, btnSmCls, cardCls, h1Cls, inputCls } from "@/components/ui";
import { assinar, isAdmin } from "@/lib/sessao";
import { BASE } from "@/lib/caminho";
import { LETRAS, TIMES, VAGAS, ler, lerEvento, listarJogadores } from "@/lib/evento";
import type { Sorteio } from "@/lib/tipos";
import * as acoes from "./actions";

export const dynamic = "force-dynamic";

function ultimaBolinha(s: Sorteio): string {
  const u = s.h.at(-1);
  if (!u) return "Nenhuma bolinha saiu ainda.";
  const dono = ler(s.h).donoDe;
  if (u.t === "pessoa") return `Saiu ${s.vagas[u.p].nick}. Falta a seleção.`;
  if (u.t === "time") return `${s.vagas[u.p].nick} vai jogar com ${TIMES[u.k].nome}.`;
  if (u.t === "ato2") return "Todos têm seleção. Agora vêm os grupos.";
  return `${TIMES[u.k].nome} (${s.vagas[dono[u.k]].nick}) caiu no Grupo ${LETRAS[u.g]}.`;
}

export default async function AdminPage() {
  if (!(await isAdmin())) redirect("/admin/login");
  const evento = lerEvento();
  const jogadores = listarJogadores();
  const linkObs = `${BASE}/cerimonia?chave=${await assinar("tela")}`;
  const s = evento.sorteio;
  const r = ler(s?.h ?? []);
  const bots = Math.max(0, VAGAS - jogadores.length);
  const passo = s && (
    <>
      <input type="hidden" name="id" value={s.id} />
      <input type="hidden" name="n" value={s.h.length} />
    </>
  );

  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-8 sm:py-12">
      <header className="mb-8 flex items-center justify-between gap-4">
        <h1 className={h1Cls}>Admin da Copa</h1>
        <form action={acoes.adminSair}>
          <button className="text-sm text-muted underline underline-offset-2 hover:text-fg">Sair</button>
        </form>
      </header>

      <section className={cardCls}>
        <h2 className="font-title text-xl font-extrabold">Sorteio</h2>
        {!s ? (
          <>
            <p className="mb-5 mt-1 text-muted">
              {Math.min(jogadores.length, VAGAS)} pessoas e {bots} bots. Preparar o sorteio fecha as inscrições e trava essa lista.
            </p>
            <div className="flex flex-wrap items-start gap-3">
              <ActionForm action={acoes.prepararSorteio}>
                <button className={btnCls}>Preparar sorteio</button>
              </ActionForm>
              <ActionForm action={acoes.alternarInscricoes}>
                <button className={btnGhostCls}>{evento.inscricoesAbertas ? "Fechar inscrições" : "Reabrir inscrições"}</button>
              </ActionForm>
            </div>
          </>
        ) : (
          <>
            <p className="mt-1 text-lg" aria-live="polite">
              {ultimaBolinha(s)}
            </p>
            <p className="mb-5 text-sm text-muted">
              {r.fim ? "Sorteio completo." : r.ato === 1 ? `Seleções entregues: ${r.nPares} de ${VAGAS}` : `Pote ${r.pote + 1}. Nos grupos: ${r.nGrupos} de ${VAGAS}`}
            </p>
            <div className="flex flex-wrap items-start gap-3">
              {!r.fim && (
                <ActionForm action={acoes.avancarSorteio}>
                  {passo}
                  <button className={btnCls}>Tirar próxima bolinha</button>
                </ActionForm>
              )}
              {s.h.length > 0 && (
                <ActionForm action={acoes.desfazerSorteio}>
                  {passo}
                  <button className={btnGhostCls}>Desfazer última</button>
                </ActionForm>
              )}
            </div>
            <details className="mt-6 border-t border-line pt-4 text-sm">
              <summary className="cursor-pointer text-muted hover:text-fg">Recomeçar ou descartar</summary>
              <div className="mt-4 flex flex-col gap-4">
                <ActionForm action={acoes.recomecarSorteio}>
                  <p>Recomeçar apaga as bolinhas e mantém as mesmas 32 vagas. Use depois do ensaio.</p>
                  <div>
                    <ConfirmButton confirmText="Apagar o resultado?">Recomeçar sorteio</ConfirmButton>
                  </div>
                </ActionForm>
                <ActionForm action={acoes.descartarSorteio}>
                  <p>Descartar destrava a lista, para incluir mais gente.</p>
                  <div>
                    <ConfirmButton confirmText="Descartar tudo?">Descartar sorteio</ConfirmButton>
                  </div>
                </ActionForm>
              </div>
            </details>
          </>
        )}
        <div className="mt-6 flex flex-col gap-3 border-t border-line pt-4 text-sm text-muted">
          <p>
            <a href={`${BASE}/cerimonia`} target="_blank" className="text-fg underline underline-offset-2">
              Abrir a cerimônia
            </a>{" "}
            neste navegador, onde ela também avança com a barra de espaço.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <CopiarLink caminho={linkObs}>Copiar link para o OBS</CopiarLink>
            <span>1920 × 1080. Só mostra a cerimônia, dispensa a senha e vale 30 dias. Não compartilhe.</span>
          </div>
        </div>
      </section>

      <section className={`${cardCls} mt-6`}>
        <h2 className="font-title text-xl font-extrabold">Arquivo para o programa do FIFA</h2>
        {r.fim ? (
          <>
            <p className="mb-5 mt-1 text-muted">
              Os 8 grupos sorteados, com os jogadores e os 48 jogos prontos. No programa, clique em “Importar torneio do site…” e escolha este arquivo.
            </p>
            <a href={`${BASE}/admin/torneio`} className={btnCls}>
              Baixar grupos para o programa
            </a>
          </>
        ) : (
          <>
            <p className="mb-5 mt-1 text-muted">
              Fica pronto quando a última bolinha sair{s ? `. Faltam ${2 * VAGAS - r.nPares - r.nGrupos}.` : "."}
            </p>
            <button disabled className={btnCls}>
              Baixar grupos para o programa
            </button>
          </>
        )}
      </section>

      <section className="mt-10">
        <h2 className="font-title text-xl font-extrabold">Inscritos ({jogadores.length})</h2>
        {s && <p className="mt-1 text-sm text-muted">Se você apagar alguém agora, um bot assume a vaga com a mesma seleção.</p>}
        {jogadores.length === 0 && <p className="mt-3 text-muted">Ninguém se inscreveu ainda.</p>}
        <ul className="mt-3 divide-y divide-line">
          {jogadores.map((p, i) => {
            const vaga = s ? s.vagas.findIndex((v) => v.playerId === p.id) : i < VAGAS ? i : -1;
            const k = r.timeDe[vaga];
            return (
              <li key={p.id} className="py-3">
                <div className="flex items-center gap-3">
                  <Avatar playerId={p.id} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{p.nick}</span>
                    <span className="block truncate text-sm text-muted">
                      {p.discordName}
                      {vaga < 0 && " · lista de espera"}
                    </span>
                  </span>
                  {k !== undefined && <Bandeira arq={TIMES[k].arq} />}
                </div>
                <details className="mt-2 text-sm sm:pl-12">
                  <summary className="cursor-pointer text-muted hover:text-fg">Editar ou apagar</summary>
                  <div className="mt-3 flex flex-wrap items-start gap-3">
                    <ActionForm action={acoes.editarJogador}>
                      <input type="hidden" name="id" value={p.id} />
                      <div className="flex gap-2">
                        <input name="nick" defaultValue={p.nick} maxLength={13} required aria-label={`Apelido de ${p.nick}`} className={`${inputCls} py-1.5`} />
                        <button className={btnSmCls}>Salvar</button>
                      </div>
                    </ActionForm>
                    <ActionForm action={acoes.apagarJogador}>
                      <input type="hidden" name="id" value={p.id} />
                      <ConfirmButton confirmText="Apagar mesmo?">Apagar</ConfirmButton>
                    </ActionForm>
                  </div>
                </details>
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}
