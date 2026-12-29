import "server-only";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

// Banco em um arquivo só: dados/copa.db (ou a pasta de DADOS_DIR). As tabelas são criadas sozinhas.
// nick_chave é o apelido em minúsculas: o lower() do SQLite não entende acentos.
const TABELAS = `
  CREATE TABLE IF NOT EXISTS jogadores (
    ordem INTEGER PRIMARY KEY AUTOINCREMENT,
    id TEXT NOT NULL UNIQUE,
    discord_id TEXT NOT NULL UNIQUE,
    discord_nome TEXT NOT NULL,
    avatar_url TEXT,
    nick TEXT NOT NULL,
    nick_chave TEXT NOT NULL UNIQUE,
    criado_em TEXT NOT NULL DEFAULT (datetime('now'))
  ) STRICT;
  CREATE TABLE IF NOT EXISTS evento (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    inscricoes_abertas INTEGER NOT NULL DEFAULT 1,
    sorteio TEXT,
    versao INTEGER NOT NULL DEFAULT 0
  ) STRICT;
  INSERT OR IGNORE INTO evento (id) VALUES (1);
  CREATE TABLE IF NOT EXISTS tentativas_admin (ip TEXT NOT NULL, em INTEGER NOT NULL) STRICT;
  CREATE INDEX IF NOT EXISTS tentativas_admin_ip ON tentativas_admin (ip, em);`;

const g = globalThis as unknown as { copaDb?: DatabaseSync };

export function db(): DatabaseSync {
  if (!g.copaDb) {
    const pasta = process.env.DADOS_DIR || join(/* turbopackIgnore: true */ process.cwd(), "dados");
    mkdirSync(pasta, { recursive: true });
    const novo = new DatabaseSync(join(pasta, "copa.db"));
    novo.exec("PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;");
    novo.exec(TABELAS);
    g.copaDb = novo;
  }
  return g.copaDb;
}

/** Tudo ou nada. `f` precisa ser síncrona. */
export function transacao<T>(f: () => T): T {
  db().exec("BEGIN IMMEDIATE");
  try {
    const r = f();
    db().exec("COMMIT");
    return r;
  } catch (e) {
    db().exec("ROLLBACK");
    throw e;
  }
}

export const chave = (nick: string) => nick.toLocaleLowerCase("pt-BR");
export const nickRepetido = (e: unknown) => e instanceof Error && e.message.includes("jogadores.nick_chave");
