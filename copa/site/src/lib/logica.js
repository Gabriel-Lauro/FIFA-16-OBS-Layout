// Cópia gerada por ../build.mjs. Edite src/logica.js na pasta de cima.
/* Regras do sorteio, sem nada de tela. O estado é só a lista de nomes + o histórico de bolinhas tiradas:
 desfazer é remover o último item, e recarregar a página continua de onde parou. */
// [nome na tela, arquivo da bandeira, id do time no programa FIFA-16-OBS-Layout]
const POTES = [
  [['Brasil', 'Brasil', 1370], ['Argentina', 'Argentina', 1369], ['Alemanha', 'Alemanha', 1337], ['França', 'Franca', 1335], ['Espanha', 'Espanha', 1362], ['Inglaterra', 'Inglaterra', 1318], ['Portugal', 'Portugal', 1354], ['Países Baixos', 'Paises-Baixos', 105035]],
  [['Bélgica', 'Belgica', 1325], ['Itália', 'Italia', 1343], ['Croácia', 'Croacia', 1328], ['Uruguai', 'Uruguai', 1377], ['Colômbia', 'Colombia', 111109], ['Chile', 'Chile', 111459], ['Marrocos', 'Marrocos', 111111], ['Suíça', 'Suica', 1364]],
  [['México', 'Mexico', 1386], ['Estados Unidos', 'Estados-Unidos', 1387], ['Japão', 'Japao', 1411], ['Dinamarca', 'Dinamarca', 1331], ['Senegal', 'Senagal', 1667], ['Polônia', 'Polonia', 1353], ['Turquia', 'Turquia', 1365], ['Suécia', 'Suecia', 1363]],
  [['Costa do Marfim', 'Costa-do-Marfim', 111112], ['Equador', 'Equador', 111465], ['Nigéria', 'Nigeria', 1393], ['Coreia do Sul', 'Coreia-do-Sul', 974], ['Egito', 'Egito', 111130], ['Austrália', 'Australia', 1415], ['Costa Rica', 'Costa-Rica', 1383], ['Paraguai', 'Paraguai', 1375]],
];
const TIMES = POTES.flatMap((p, i) => p.map(([nome, arq, id]) => ({ nome, arq, id, pote: i })));
const N = TIMES.length, LETRAS = 'ABCDEFGH';

// sorteio sem viés, com o gerador seguro do navegador
function acaso(n) {
  const lim = Math.floor(2 ** 32 / n) * n, b = new Uint32Array(1);
  do crypto.getRandomValues(b); while (b[0] >= lim);
  return b[0] % n;
}

// histórico: {t:'pessoa',p} {t:'time',p,k} {t:'ato2'} {t:'grupo',k,g}
function ler(h) {
  const s = { timeDe: {}, donoDe: {}, pendente: null, ato: 1, grupos: Array.from({ length: 8 }, () => []), nPares: 0, nGrupos: 0 };
  for (const e of h) {
    if (e.t === 'pessoa') s.pendente = e.p;
    else if (e.t === 'time') { s.timeDe[e.p] = e.k; s.donoDe[e.k] = e.p; s.pendente = null; s.nPares++; }
    else if (e.t === 'ato2') s.ato = 2;
    else if (e.t === 'grupo') { s.grupos[e.g].push(e.k); s.nGrupos++; }
  }
  s.pote = Math.min(3, Math.floor(s.nGrupos / 8));
  s.fim = s.nGrupos === N;
  const seq = [...Array(N).keys()], usados = new Set(s.grupos.flat());
  s.restPessoas = seq.filter(i => !(i in s.timeDe) && i !== s.pendente);
  s.restTimes = seq.filter(i => !(i in s.donoDe));
  s.restPote = seq.filter(i => TIMES[i].pote === s.pote && !usados.has(i));
  s.restGrupos = [...Array(8).keys()].filter(g => s.grupos[g].length === s.pote);
  return s;
}
function proximo(h) {
  const s = ler(h), tira = a => a[acaso(a.length)];
  if (s.fim) return null;
  if (s.ato === 1) {
    if (s.pendente !== null) return { t: 'time', p: s.pendente, k: tira(s.restTimes) };
    return s.restPessoas.length ? { t: 'pessoa', p: tira(s.restPessoas) } : { t: 'ato2' };
  }
  return { t: 'grupo', k: tira(s.restPote), g: tira(s.restGrupos) };
}
export { TIMES, N, LETRAS, acaso, ler, proximo };
