"""Regras do torneio, sem o jogo e sem interface. Rode: python -m unittest discover tests"""
import os
import random
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import app.database as db
from app import engine
from app.models import Formato, Grupo, Jogo, StatusJogo, Time, Torneio
from app.state import EstadoTorneio


def novo_torneio(formato=Formato.F32) -> Torneio:
    times = [Time(i + 1, f"T{i + 1}", "") for i in range(formato.value)]
    t = Torneio(1, "x", formato)
    if formato == Formato.F16:
        t.jogos_matamata = engine.sortear_chaveamento_16(times, 1)
    else:
        t.grupos = engine.sortear_grupos(t, times)
    n = 1
    for g in t.grupos:
        g.id = n
        g.jogos = engine.gerar_jogos_grupo(g, 1)
        for j in g.jogos:
            j.id, n = n * 100, n + 1
        engine.recalcular_classificacao(g)
    return t


def jogar(t: Torneio, j: Jogo, g1: int, g2: int, penaltis=None):
    j.gols1, j.gols2, j.status, j.vencedor_id = g1, g2, StatusJogo.ENCERRADO, penaltis
    j.vencedor_id = engine.definir_vencedor(j)
    for g in t.grupos:
        if j in g.jogos:
            engine.recalcular_classificacao(g)
    t.jogos_matamata.extend(engine.gerar_proximos_jogos(t))


def jogar_grupos(t: Torneio):
    for g in t.grupos:
        for j in list(g.jogos):
            # vence quem foi sorteado antes no grupo
            jogar(t, j, *((1, 0) if g.times.index(j.time1) < g.times.index(j.time2) else (0, 1)))


class Ordem(unittest.TestCase):
    def test_cada_time_joga_uma_vez_por_rodada(self):
        for g in novo_torneio().grupos:
            for r in (1, 2, 3):
                self.assertEqual(4, len({t.id_time for j in g.jogos if j.rodada == r for t in (j.time1, j.time2)}))
            self.assertEqual(6, len({frozenset((j.time1.id_time, j.time2.id_time)) for j in g.jogos}))

    def test_rodada_1_inteira_antes_da_2(self):
        t = novo_torneio()
        self.assertEqual([1] * 16 + [2] * 16 + [3] * 16, [j.rodada for j in engine.jogos_em_ordem(t)])

    def test_mesmo_grupo_so_se_reencontra_na_final(self):
        t = novo_torneio()
        jogar_grupos(t)
        lados = [{x.id_time for j in js for x in (j.time1, j.time2)}
                 for js in (t.jogos_matamata[:4], t.jogos_matamata[4:])]
        for g in t.grupos:
            a, b = (c.time.id_time for c in g.classificacao[:2])
            self.assertNotEqual(a in lados[0], b in lados[0])
        self.assertEqual(16, len(lados[0] | lados[1]))

    def test_conserta_rodadas_de_torneio_antigo(self):
        g = novo_torneio().grupos[0]
        antigas = {(0, 1): 1, (0, 2): 1, (0, 3): 2, (1, 2): 2, (1, 3): 3, (2, 3): 3}
        for j in g.jogos:
            j.rodada = antigas[tuple(sorted((g.times.index(j.time1), g.times.index(j.time2))))]
        engine.corrigir_rodadas(g)
        for r in (1, 2, 3):
            self.assertEqual(4, len({t.id_time for j in g.jogos if j.rodada == r for t in (j.time1, j.time2)}))


class MataMata(unittest.TestCase):
    def test_ate_a_final_nos_dois_formatos(self):
        for f in Formato:
            for semente in range(100):
                random.seed(semente)
                t = novo_torneio(f)
                while pend := [j for j in engine.jogos_em_ordem(t) if j.status == StatusJogo.PENDENTE]:
                    j = pend[0]
                    jogar(t, j, random.randint(0, 3), random.randint(0, 3), random.choice([j.time1, j.time2]).id_time)
                self.assertTrue(engine.torneio_encerrado(t))
                self.assertEqual(15, len(t.jogos_matamata))

    def test_editar_grupo_troca_o_classificado(self):
        t = novo_torneio()
        jogar_grupos(t)
        g = t.grupos[0]
        # o 3º vence o 2º: passa no lugar dele
        ids = {g.times[1].id_time, g.times[2].id_time}
        j = next(j for j in g.jogos if {j.time1.id_time, j.time2.id_time} == ids)
        placar = (0, 5) if j.time1 is g.times[1] else (5, 0)
        self.assertEqual(1, len(engine.editar_resultado(t, j, *placar)))
        em_campo = [x for m in t.jogos_matamata for x in (m.time1, m.time2)]
        self.assertIn(g.times[2], em_campo)
        self.assertNotIn(g.times[1], em_campo)

    def test_editar_e_recusado_se_a_fase_seguinte_comecou(self):
        t = novo_torneio()
        jogar_grupos(t)
        for j in t.jogos_matamata[:8]:
            jogar(t, j, 1, 0)
        oitava, quarta = t.jogos_matamata[0], t.jogos_matamata[8]
        quarta.status = StatusJogo.EM_ANDAMENTO
        with self.assertRaises(ValueError):
            engine.editar_resultado(t, oitava, 0, 1)
        self.assertEqual((1, 0, oitava.time1.id_time), (oitava.gols1, oitava.gols2, oitava.vencedor_id))
        engine.editar_resultado(t, oitava, 3, 0)  # o vencedor é o mesmo: pode
        self.assertIs(quarta.time1, oitava.time1)


class Classificacao(unittest.TestCase):
    def test_confronto_direto(self):
        ts = [Time(i, str(i), "") for i in range(4)]
        g = Grupo(1, 1, "A", ts)
        placares = {(0, 1): (0, 1), (2, 3): (0, 0), (0, 2): (1, 0), (3, 1): (1, 0), (3, 0): (0, 0), (1, 2): (0, 0)}
        for i, ((a, b), (x, y)) in enumerate(placares.items()):
            g.jogos.append(Jogo(i, 1, "grupos", 1, 1, ts[a], ts[b], x, y, StatusJogo.ENCERRADO))
        # 0 e 1 empatam em 4 pontos, saldo 0 e 1 gol; o 1 venceu o 0
        self.assertEqual([3, 1, 0, 2], [c.time.id_time for c in engine.recalcular_classificacao(g)])


class Placar(unittest.TestCase):
    def test_correcao_manual_vale_ate_sair_outro_gol(self):
        t = novo_torneio()
        j = t.grupos[0].jogos[0]
        e = EstadoTorneio()
        e.set_torneio(t)
        e.iniciar_jogo(j)
        ler = lambda a, b: e.atualizar_placar_por_id(j.time1.id_time, a, j.time2.id_time, b)
        ler(1, 1)
        e.atualizar_placar(2, 1)
        ler(1, 1)
        ler(0, 0)  # voltou ao menu
        self.assertEqual((2, 1), e.get_placar())
        ler(1, 2)
        self.assertEqual((1, 2), e.get_placar())


class Banco(unittest.TestCase):
    def setUp(self):
        self.pasta = tempfile.TemporaryDirectory()
        self.original = db.DB_PATH

    def tearDown(self):
        db.DB_PATH = self.original
        self.pasta.cleanup()

    def criar(self, nome):
        db.DB_PATH = os.path.join(self.pasta.name, nome)
        db.inicializar_banco()
        t = novo_torneio()
        tid = db.salvar_torneio(t)
        for g in t.grupos:
            regs = {x.id_time: db.salvar_time(tid, x) for x in g.times}
            gid = db.salvar_grupo(tid, g.nome, list(regs.values()))
            for j in g.jogos:
                db.salvar_jogo(tid, j, regs[j.time1.id_time], regs[j.time2.id_time], gid)
        return tid

    def resumo(self, tid):
        t = db.carregar_torneio_completo(tid)
        return [(j.rodada, j.time1.nome_time, j.time2.nome_time) for j in engine.jogos_em_ordem(t)]

    def test_importar_mantem_o_que_ja_existe(self):
        a = self.criar("site.db")
        esperado = self.resumo(a)
        b = self.criar("local.db")
        local = self.resumo(b)
        novo, = db.importar_torneios(os.path.join(self.pasta.name, "site.db"))
        self.assertEqual(esperado, self.resumo(novo))
        self.assertEqual(local, self.resumo(b))

    def test_importar_arquivo_invalido(self):
        self.criar("local.db")
        lixo = os.path.join(self.pasta.name, "lixo.db")
        with open(lixo, "w") as f:
            f.write("não é um banco")
        with self.assertRaises(ValueError):
            db.importar_torneios(lixo)
        self.assertEqual(1, len(db.listar_torneios()))


if __name__ == "__main__":
    unittest.main()
