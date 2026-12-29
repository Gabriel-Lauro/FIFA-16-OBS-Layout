export type Evento =
  | { t: "pessoa"; p: number }
  | { t: "time"; p: number; k: number }
  | { t: "ato2" }
  | { t: "grupo"; k: number; g: number };

/** Uma das 32 vagas. Sem playerId, é um bot. */
export type Vaga = { nick: string; playerId: string | null };
export type Sorteio = { id: string; vagas: Vaga[]; h: Evento[] };

export type Leitura = {
  timeDe: Record<number, number>;
  donoDe: Record<number, number>;
  grupos: number[][];
  ato: number;
  pote: number;
  nPares: number;
  nGrupos: number;
  fim: boolean;
};
export type Estado = { error?: string; ok?: string } | null;
