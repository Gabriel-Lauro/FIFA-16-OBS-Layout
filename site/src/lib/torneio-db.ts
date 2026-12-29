import "server-only";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { LETRAS, TIMES, ler } from "./evento";
import type { Sorteio } from "./tipos";

// Mandante, visitante e rodada: a mesma tabela de app/engine.py (TABELA_GRUPO).
const RODADAS = [[0, 1, 1], [2, 3, 1], [0, 2, 2], [3, 1, 2], [3, 0, 3], [1, 2, 3]];

/** Gera o arquivo que se importa no FIFA-16-OBS-Layout com os grupos já sorteados. Mesmas tabelas de app/database.py. */
export function gerarTorneio(s: Sorteio): Buffer {
  const pasta = mkdtempSync(join(tmpdir(), "copa-"));
  try {
    const arquivo = join(pasta, "torneio.db");
    const db = new DatabaseSync(arquivo);
    preencher(db, s);
    db.close();
    return readFileSync(arquivo);
  } finally {
    rmSync(pasta, { recursive: true, force: true });
  }
}

function preencher(db: DatabaseSync, s: Sorteio) {
  const r = ler(s.h);
  const inserir = (sql: string, v: (string | number)[]) => db.prepare(sql).run(...v);
  db.exec(`BEGIN;
    CREATE TABLE torneios (id INTEGER PRIMARY KEY AUTOINCREMENT, nome TEXT NOT NULL, formato INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'em_andamento');
    CREATE TABLE times (id INTEGER PRIMARY KEY AUTOINCREMENT, id_torneio INTEGER NOT NULL, id_time INTEGER NOT NULL, nome_time TEXT NOT NULL, nome_jogador TEXT NOT NULL DEFAULT '', FOREIGN KEY (id_torneio) REFERENCES torneios(id));
    CREATE TABLE grupos (id INTEGER PRIMARY KEY AUTOINCREMENT, id_torneio INTEGER NOT NULL, nome TEXT NOT NULL, FOREIGN KEY (id_torneio) REFERENCES torneios(id));
    CREATE TABLE grupo_times (id_grupo INTEGER NOT NULL, id_time_registro INTEGER NOT NULL, PRIMARY KEY (id_grupo, id_time_registro), FOREIGN KEY (id_grupo) REFERENCES grupos(id), FOREIGN KEY (id_time_registro) REFERENCES times(id));
    CREATE TABLE jogos (id INTEGER PRIMARY KEY AUTOINCREMENT, id_torneio INTEGER NOT NULL, fase TEXT NOT NULL, id_grupo INTEGER, rodada INTEGER NOT NULL DEFAULT 0, id_time1 INTEGER NOT NULL, id_time2 INTEGER NOT NULL, gols1 INTEGER, gols2 INTEGER, status TEXT NOT NULL DEFAULT 'pendente', vencedor_id INTEGER, FOREIGN KEY (id_torneio) REFERENCES torneios(id), FOREIGN KEY (id_time1) REFERENCES times(id), FOREIGN KEY (id_time2) REFERENCES times(id));
    CREATE TABLE classificacao (id_torneio INTEGER NOT NULL, id_grupo INTEGER NOT NULL, id_time_registro INTEGER NOT NULL, pontos INTEGER NOT NULL DEFAULT 0, vitorias INTEGER NOT NULL DEFAULT 0, empates INTEGER NOT NULL DEFAULT 0, derrotas INTEGER NOT NULL DEFAULT 0, gols_pro INTEGER NOT NULL DEFAULT 0, gols_contra INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (id_torneio, id_grupo, id_time_registro), FOREIGN KEY (id_torneio) REFERENCES torneios(id), FOREIGN KEY (id_grupo) REFERENCES grupos(id), FOREIGN KEY (id_time_registro) REFERENCES times(id));
    INSERT INTO torneios VALUES (1, 'Copa do Mundo', 32, 'em_andamento');`);
  r.grupos.forEach((ks, g) => {
    const reg = ks.map((_, j) => g * 4 + j + 1);
    inserir("INSERT INTO grupos VALUES (?, 1, ?)", [g + 1, LETRAS[g]]);
    ks.forEach((k, j) => {
      const t = TIMES[k];
      inserir("INSERT INTO times VALUES (?, 1, ?, ?, ?)", [reg[j], t.id, t.nome, s.vagas[r.donoDe[k]].nick]);
      inserir("INSERT INTO grupo_times VALUES (?, ?)", [g + 1, reg[j]]);
      inserir("INSERT INTO classificacao (id_torneio, id_grupo, id_time_registro) VALUES (1, ?, ?)", [g + 1, reg[j]]);
    });
    for (const [a, b, rodada] of RODADAS)
      inserir("INSERT INTO jogos (id_torneio, fase, id_grupo, rodada, id_time1, id_time2) VALUES (1, 'grupos', ?, ?, ?, ?)", [g + 1, rodada, reg[a], reg[b]]);
  });
  db.exec("COMMIT");
}
