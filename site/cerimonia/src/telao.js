/* O telão: um canvas 2D usado como textura, com uma faixa que varre a imagem a cada troca. */
import { tela, FONTE } from './boneco.js';
import { TIMES, LETRAS } from './logica.js';
import BAND from './bandeiras.js';
const W = 1600, H = 900, AM = '#c6ff3d', CR = '#f5f6ff', im = {};
export const carregar = () => Promise.all(TIMES.map(t => { const i = im[t.arq] = new Image(); i.src = BAND[t.arq]; return i.decode(); }));
export const textura = tela(W, H); const g = textura.g;
let atual = null, novo = null, k = 1;
export const mostra = (f, seco) => { if (seco || !atual) { atual = f; novo = null; k = 1; pinta(f, 0); textura.needsUpdate = true; } else { if (novo) atual = novo; novo = f; k = 0; } };
export function passo(dt, t) {
  if (novo) { k = Math.min(1, k + dt / .55); const x = -400 + k * (W + 800); pinta(atual, t); g.save(); g.beginPath(); g.moveTo(0, 0); g.lineTo(x + 130, 0); g.lineTo(x - 130, H); g.lineTo(0, H); g.clip(); pinta(novo, t); g.restore(); for (const [d, c, w] of [[0, AM, 90], [100, '#5326c9', 50]]) { g.fillStyle = c; g.beginPath(); g.moveTo(x + 130 + d, 0); g.lineTo(x + 130 + d + w, 0); g.lineTo(x - 130 + d + w, H); g.lineTo(x - 130 + d, H); g.fill(); } if (k >= 1) { atual = novo; novo = null; pinta(atual, t); } textura.needsUpdate = true; }
  else if (atual?.vivo) { pinta(atual, t); textura.needsUpdate = true; }
}
const fundo = document.createElement('canvas'); fundo.width = W; fundo.height = H;
{ const q = fundo.getContext('2d'), h = q.createLinearGradient(0, 0, W, H); h.addColorStop(0, '#0b0f3a'); h.addColorStop(1, '#070920'); q.fillStyle = h; q.fillRect(0, 0, W, H);
  for (const [x, y, r, c] of [[1500, 1180, 620, '#2a1a86'], [1640, 1240, 500, '#1a2be0'], [60, -330, 560, '#2a1a86'], [-60, -330, 470, '#152099']]) { q.fillStyle = c; q.beginPath(); q.arc(x, y, r, 0, 7); q.fill(); } }
function pinta(f, t) { g.drawImage(fundo, 0, 0); f(t); }
function txt(s, x, y, tam, cor = CR, max = 1480, al = 'center', peso = 900) { g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = cor; g.font = `${peso} ${tam}px ${FONTE}`; const w = g.measureText(s).width; if (w > max) g.font = `${peso} ${Math.floor(tam * max / w)}px ${FONTE}`; g.fillText(s, x, y); }
function band(i, x, y, w) { const h = w * .67; g.fillStyle = CR; g.fillRect(x - 6, y - 6, w + 12, h + 12); g.drawImage(im[TIMES[i].arq], x, y, w, h); }
function foto(c, x, y, r) { g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); g.drawImage(c, x - r, y - r, r * 2, r * 2); g.restore(); g.strokeStyle = CR; g.lineWidth = 14; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); }
function faixa(s, y) { g.font = `800 58px ${FONTE}`; const w = Math.min(1300, g.measureText(s).width + 110); g.fillStyle = AM; g.beginPath(); g.moveTo(W / 2 - w / 2 + 22, y - 48); g.lineTo(W / 2 + w / 2 + 22, y - 48); g.lineTo(W / 2 + w / 2 - 22, y + 48); g.lineTo(W / 2 - w / 2 - 22, y + 48); g.fill(); txt(s, W / 2, y + 3, 58, '#070920', w - 80, 'center', 800); }
export const T = {
  titulo: (a, b) => () => { txt(a, W / 2, 390, 270); faixa(b, 610); },
  pessoa: (c, n) => () => { foto(c, W / 2, 290, 210); txt(n.toUpperCase(), W / 2, 610, 150); faixa('vai jogar com…', 765); },
  espera: (c, n) => { const f = t => { foto(c, 440, 380, 210); txt('×', 800, 390, 160, AM); g.save(); g.translate(1160, 390); g.rotate(Math.sin(t * 5) * .1); g.scale(1 + Math.sin(t * 9) * .06, 1 + Math.sin(t * 9) * .06); txt('?', 0, 0, 430, AM); g.restore(); txt(n.toUpperCase(), W / 2, 720, 120); }; f.vivo = 1; return f; },
  par: (c, n, i) => () => { foto(c, 440, 300, 195); txt('×', 745, 310, 130, AM); band(i, 880, 125, 520); txt(TIMES[i].nome.toUpperCase(), W / 2, 620, 160); faixa(n, 780); },
  time: (i, n) => () => { band(i, W / 2 - 290, 80, 580); txt(TIMES[i].nome.toUpperCase(), W / 2, 610, 160); faixa(n, 775); },
  grupo: (i, gr) => () => { band(i, 130, 150, 620); txt('GRUPO', 1140, 170, 110, AM); txt(LETRAS[gr], 1140, 430, 460); txt(TIMES[i].nome.toUpperCase(), W / 2, 770, 140); },
  grupos: (s, nomes, nv) => () => s.grupos.forEach((a, i) => { const x = 22 + i % 4 * 392, y = 20 + (i >> 2) * 434, on = nv?.g === i; g.fillStyle = '#05071cd9'; g.fillRect(x, y, 380, 424); g.fillStyle = on ? AM : '#5326c9'; g.fillRect(x, y, 380, 62); txt('GRUPO ' + LETRAS[i], x + 20, y + 34, 42, on ? '#070920' : CR, 340, 'left');
    for (let j = 0; j < 4; j++) { const q = a[j], z = y + 66 + j * 90; g.fillStyle = '#ffffff22'; g.fillRect(x, z, 380, 2); if (q === undefined) continue; const n = nv?.k === q; if (n) { g.fillStyle = AM; g.fillRect(x, z, 380, 90); } g.drawImage(im[TIMES[q].arq], x + 14, z + 20, 78, 52); txt(TIMES[q].nome, x + 106, z + 32, 34, n ? '#070920' : CR, 262, 'left', 800); txt(nomes[s.donoDe[q]], x + 106, z + 66, 26, n ? '#070920' : '#b4bcf0', 262, 'left', 600); } }),
  pares: (s, nomes) => () => nomes.forEach((n, p) => { const x = 22 + (p >> 3) * 392, y = 18 + p % 8 * 109, q = s.timeDe[p]; g.fillStyle = '#05071cd9'; g.fillRect(x, y, 380, 100); if (q === undefined) return txt(n, x + 18, y + 52, 36, '#b4bcf0', 340, 'left', 700); g.drawImage(im[TIMES[q].arq], x + 14, y + 22, 84, 56); txt(n, x + 112, y + 36, 34, CR, 256, 'left', 800); txt(TIMES[q].nome, x + 112, y + 72, 27, AM, 256, 'left', 600); }),
};
