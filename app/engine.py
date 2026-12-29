import random
from itertools import groupby
from typing import Optional
from app.models import (
    Torneio, Grupo, Time, Jogo, Classificacao,
    Formato, StatusJogo
)

LETRAS = "ABCDEFGHIJKLMNOP"

# Tabela da Copa para grupos de 4: (rodada, mandante, visitante), pela posição no grupo.
# Cada time joga uma vez por rodada: 1x2 e 3x4, 1x3 e 4x2, 4x1 e 2x3.
TABELA_GRUPO = [(1, 0, 1), (1, 2, 3), (2, 0, 2), (2, 3, 1), (3, 3, 0), (3, 1, 2)]

FASES_MATAMATA = ["oitavas", "quartas", "semi", "final"]

# Os jogos são guardados na ordem da chave (vizinhos se cruzam na fase seguinte).
# Nas oitavas a Copa alterna os lados: 1Ax2B, 1Cx2D, 1Bx2A, 1Dx2C, 1Ex2F...
ORDEM_OITAVAS = [0, 1, 4, 5, 2, 3, 6, 7]


# ------------------------------------------------------------------ Grupos
def sortear_grupos(torneio: Torneio, times: list[Time]) -> list[Grupo]:
    shuffled = times[:]
    random.shuffle(shuffled)

    fmt = torneio.formato.value
    if fmt == 32:
        n_grupos, por_grupo = 8, 4
    else:
        return []

    grupos = []
    for i in range(n_grupos):
        g = Grupo(id=None, id_torneio=torneio.id or 0, nome=LETRAS[i])
        g.times = shuffled[i * por_grupo: (i + 1) * por_grupo]
        grupos.append(g)
    return grupos


def gerar_jogos_grupo(grupo: Grupo, id_torneio: int) -> list[Jogo]:
    return [
        Jogo(
            id=None,
            id_torneio=id_torneio,
            fase="grupos",
            id_grupo=grupo.id,
            rodada=rodada,
            time1=grupo.times[a],
            time2=grupo.times[b],
        )
        for rodada, a, b in TABELA_GRUPO
    ]


def corrigir_rodadas(grupo: Grupo):
    """
    Torneios criados por versões antigas têm time jogando duas vezes na mesma
    rodada. Redistribui as rodadas, sem mexer em placar nem em mandante.
    """
    em_campo = [(j.rodada, t.id_time) for j in grupo.jogos for t in (j.time1, j.time2)]
    if len(grupo.times) != 4 or len(set(em_campo)) == len(em_campo):
        return
    rodada_de = {
        frozenset((grupo.times[a].id_time, grupo.times[b].id_time)): rodada
        for rodada, a, b in TABELA_GRUPO
    }
    for j in grupo.jogos:
        j.rodada = rodada_de.get(frozenset((j.time1.id_time, j.time2.id_time)), j.rodada)
    grupo.jogos.sort(key=lambda j: (j.rodada, j.id or 0))


def jogos_em_ordem(torneio: Torneio) -> list[Jogo]:
    """Ordem em que os jogos acontecem: rodada 1 do grupo A ao H, rodada 2, rodada 3, mata-mata."""
    jogos = [
        j for _, _, _, j in sorted(
            (j.rodada, pos, i, j)
            for pos, g in enumerate(torneio.grupos)
            for i, j in enumerate(g.jogos)
        )
    ]
    for fase in FASES_MATAMATA:
        js = [j for j in torneio.jogos_matamata if j.fase == fase]
        if fase == "oitavas" and torneio.formato == Formato.F32 and len(js) == 8:
            js = [js[i] for i in ORDEM_OITAVAS]
        jogos.extend(js)
    return jogos


def _aplicar_resultado(cls: dict, j: Jogo, gols1: int, gols2: int):
    c1 = cls[j.time1.id_time]
    c2 = cls[j.time2.id_time]
    c1.gols_pro += gols1
    c1.gols_contra += gols2
    c2.gols_pro += gols2
    c2.gols_contra += gols1
    if gols1 > gols2:
        c1.vitorias += 1
        c1.pontos += 3
        c2.derrotas += 1
    elif gols2 > gols1:
        c2.vitorias += 1
        c2.pontos += 3
        c1.derrotas += 1
    else:
        c1.empates += 1
        c2.empates += 1
        c1.pontos += 1
        c2.pontos += 1


def recalcular_classificacao(
    grupo: Grupo,
    jogo_parcial: Optional[Jogo] = None,
) -> list[Classificacao]:
    """
    Recalcula a classificação do grupo.
    jogo_parcial: se passado, inclui o placar atual desse jogo
    mesmo sem estar encerrado (exibição em tempo real).
    """
    cls: dict[int, Classificacao] = {}
    for t in grupo.times:
        cls[t.id_time] = Classificacao(time=t)

    for j in grupo.jogos:
        if j.status == StatusJogo.ENCERRADO and j.gols1 is not None:
            _aplicar_resultado(cls, j, j.gols1, j.gols2)
        elif (
            jogo_parcial is not None
            and j.id == jogo_parcial.id
            and jogo_parcial.gols1 is not None
        ):
            _aplicar_resultado(cls, j, jogo_parcial.gols1, jogo_parcial.gols2)

    # 1. Pontos  2. Saldo de gols  3. Gols pró  4. Confronto direto entre os empatados
    # Se nada resolver, vale a ordem do sorteio do grupo.
    ordenado = sorted(cls.values(), key=_criterio, reverse=True)
    resultado = []
    for _, empatados in groupby(ordenado, key=_criterio):
        resultado.extend(_confronto_direto(list(empatados), grupo, jogo_parcial))
    grupo.classificacao = resultado
    return resultado


def _criterio(c: Classificacao) -> tuple[int, int, int]:
    return c.pontos, c.saldo, c.gols_pro


def _confronto_direto(
    empatados: list[Classificacao], grupo: Grupo, jogo_parcial: Optional[Jogo]
) -> list[Classificacao]:
    if len(empatados) < 2:
        return empatados
    mini = {c.time.id_time: Classificacao(time=c.time) for c in empatados}
    for j in grupo.jogos:
        if j.time1.id_time not in mini or j.time2.id_time not in mini or j.gols1 is None:
            continue
        ao_vivo = jogo_parcial is not None and j.id == jogo_parcial.id
        if j.status == StatusJogo.ENCERRADO or ao_vivo:
            _aplicar_resultado(mini, j, j.gols1, j.gols2)
    return sorted(empatados, key=lambda c: _criterio(mini[c.time.id_time]), reverse=True)


# ------------------------------------------------------------------ Chaveamento
def sortear_chaveamento_16(times: list[Time], id_torneio: int) -> list[Jogo]:
    shuffled = times[:]
    random.shuffle(shuffled)
    jogos = []
    for i in range(0, 16, 2):
        j = Jogo(
            id=None,
            id_torneio=id_torneio,
            fase="oitavas",
            id_grupo=None,
            rodada=1,
            time1=shuffled[i],
            time2=shuffled[i + 1],
        )
        jogos.append(j)
    return jogos


def gerar_chaveamento_pos_grupos(torneio: Torneio) -> list[Jogo]:
    """
    Gera os jogos da primeira fase do mata-mata após os grupos.
    F32: 8 grupos → 16 classificados (1º e 2º de cada) → oitavas
         cruzamento da Copa: 1ºA×2ºB, 1ºC×2ºD, 1ºE×2ºF, 1ºG×2ºH de um lado e
         1ºB×2ºA, 1ºD×2ºC, 1ºF×2ºE, 1ºH×2ºG do outro, para que times do mesmo
         grupo só possam se reencontrar na final.
    F16: fase de grupos não existe (mata-mata direto), não chama esta função.
    """
    fmt = torneio.formato
    grupos = torneio.grupos

    if fmt == Formato.F32:
        lado_esq, lado_dir = [], []  # pares (time1, time2)
        for i in range(0, len(grupos), 2):
            g1 = grupos[i]
            g2 = grupos[i + 1] if i + 1 < len(grupos) else grupos[i]
            if len(g1.classificacao) >= 2 and len(g2.classificacao) >= 2:
                # 1º do grupo A enfrenta 2º do grupo B e vice-versa
                lado_esq.append((g1.classificacao[0].time, g2.classificacao[1].time))
                lado_dir.append((g2.classificacao[0].time, g1.classificacao[1].time))
        classificados = lado_esq + lado_dir
    else:
        return []

    # F32 tem 8 grupos → 8 pares → oitavas (16 times)
    fase = "oitavas" if len(classificados) >= 8 else "quartas"
    jogos = []
    for t1, t2 in classificados:
        j = Jogo(
            id=None,
            id_torneio=torneio.id or 0,
            fase=fase,
            id_grupo=None,
            rodada=1,
            time1=t1,
            time2=t2,
        )
        jogos.append(j)
    return jogos


def avancar_mata_mata(torneio: Torneio) -> list[Jogo]:
    """
    Verifica se a fase de mata-mata mais recente foi concluída e, se sim,
    gera os jogos da próxima fase.

    Lógica corrigida: encontra a fase mais avançada que já está encerrada
    E ainda não tem a próxima fase gerada — evita duplicar jogos.
    """
    fases = FASES_MATAMATA

    # Descobre quais fases já existem no torneio (encerradas ou não)
    fases_existentes = {j.fase for j in torneio.jogos_matamata}

    for fase in fases:
        js = [j for j in torneio.jogos_matamata if j.fase == fase]
        if not js:
            continue  # esta fase ainda não começou — nada a avançar aqui

        todos_encerrados = all(j.status == StatusJogo.ENCERRADO for j in js)
        if not todos_encerrados:
            return []  # fase em andamento, aguarda terminar

        # Fase encerrada — verifica se a próxima já foi gerada
        idx = fases.index(fase)
        if idx + 1 >= len(fases):
            return []  # era a final, torneio encerrado

        proxima = fases[idx + 1]
        if proxima in fases_existentes:
            # próxima fase já existe, continua o loop para verificar ela
            continue

        # Próxima fase ainda não existe → gera agora
        vencedores = []
        for j in js:
            if j.vencedor_id == j.time1.id_time:
                vencedores.append(j.time1)
            elif j.vencedor_id == j.time2.id_time:
                vencedores.append(j.time2)
            else:
                # empate sem vencedor definido: espera alguém dizer quem passou
                return []

        novos = []
        for i in range(0, len(vencedores), 2):
            if i + 1 < len(vencedores):
                novo = Jogo(
                    id=None,
                    id_torneio=torneio.id or 0,
                    fase=proxima,
                    id_grupo=None,
                    rodada=1,
                    time1=vencedores[i],
                    time2=vencedores[i + 1],
                )
                novos.append(novo)
        return novos

    return []


def definir_vencedor(jogo: Jogo) -> Optional[int]:
    """Vencedor pelo placar. No empate do mata-mata vale quem passou nos pênaltis (vencedor_id)."""
    if jogo.gols1 is None or jogo.gols2 is None:
        return None
    if jogo.gols1 > jogo.gols2:
        return jogo.time1.id_time
    if jogo.gols2 > jogo.gols1:
        return jogo.time2.id_time
    if jogo.fase != "grupos" and jogo.vencedor_id in (jogo.time1.id_time, jogo.time2.id_time):
        return jogo.vencedor_id
    return None


def gerar_proximos_jogos(torneio: Torneio) -> list[Jogo]:
    """Jogos que já podem ser criados: oitavas ao fim dos grupos, ou a próxima fase do mata-mata."""
    if torneio.jogos_matamata:
        return avancar_mata_mata(torneio)
    jogos = [j for g in torneio.grupos for j in g.jogos]
    if jogos and all(j.status == StatusJogo.ENCERRADO for j in jogos):
        return gerar_chaveamento_pos_grupos(torneio)
    return []


def torneio_encerrado(torneio: Torneio) -> bool:
    return any(
        j.fase == "final" and j.status == StatusJogo.ENCERRADO and j.vencedor_id is not None
        for j in torneio.jogos_matamata
    )


def editar_resultado(
    torneio: Torneio, jogo: Jogo, gols1: int, gols2: int, vencedor_penaltis: Optional[int] = None
) -> list[Jogo]:
    """
    Corrige um jogo encerrado e leva a mudança para a fase seguinte.
    Retorna os jogos seguintes que trocaram de time. Se algum deles já começou,
    desfaz tudo e lança ValueError.
    """
    antes = jogo.gols1, jogo.gols2, jogo.vencedor_id
    grupo = next((g for g in torneio.grupos if jogo.fase == "grupos" and g.id == jogo.id_grupo), None)

    def quem_passa() -> list[Time]:
        if grupo:
            return [c.time for c in recalcular_classificacao(grupo)[:2]]
        return [t for t in (jogo.time1, jogo.time2) if t.id_time == jogo.vencedor_id]

    passavam = quem_passa()
    jogo.gols1, jogo.gols2, jogo.vencedor_id = gols1, gols2, vencedor_penaltis
    jogo.vencedor_id = definir_vencedor(jogo)
    passam = quem_passa()

    trocas = {a.id_time: d for a, d in zip(passavam, passam) if a.id_time != d.id_time}
    idx = 0 if grupo else FASES_MATAMATA.index(jogo.fase) + 1
    seguinte = FASES_MATAMATA[idx] if idx < len(FASES_MATAMATA) else None
    afetados = [
        j for j in torneio.jogos_matamata
        if j.fase == seguinte and (j.time1.id_time in trocas or j.time2.id_time in trocas)
    ]
    comecou = next((j for j in afetados if j.status != StatusJogo.PENDENTE), None)
    if comecou:
        jogo.gols1, jogo.gols2, jogo.vencedor_id = antes
        if grupo:
            recalcular_classificacao(grupo)
        raise ValueError(
            "Esse placar muda quem se classificou, mas "
            f"{comecou.time1.nome_time} × {comecou.time2.nome_time}, da fase seguinte, já começou."
        )
    for j in afetados:
        j.time1 = trocas.get(j.time1.id_time, j.time1)
        j.time2 = trocas.get(j.time2.id_time, j.time2)
    return afetados
