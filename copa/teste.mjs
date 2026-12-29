import { existsSync } from 'node:fs';
import { TIMES, ler, proximo } from './src/logica.js';
for (let n = 0; n < 300; n++) {
  const h = []; let e; while (e = proximo(h)) h.push(e);
  const s = ler(h);
  if (h.length !== 97 || new Set(Object.values(s.timeDe)).size !== 32 || s.grupos.some(g => g.map(k => TIMES[k].pote).join() !== '0,1,2,3')) throw new Error('sorteio inválido');
}
for (const t of TIMES) if (!existsSync(`bandeiras/${t.arq}.png`)) throw new Error('sem bandeira: ' + t.arq);
console.log('300 sorteios ok');
