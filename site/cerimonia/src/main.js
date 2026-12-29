/* Cerimônia do sorteio em 3D. Cada avanço grava o resultado antes de animar, então recarregar não muda nada. */
import * as T3 from 'three';
import { TIMES, N, LETRAS, ler, proximo } from './logica.js';
import { boneco, moca, rosto, mat, tela, FONTE, TAU } from './boneco.js';
import * as telao from './telao.js';
import { som } from './som.js';
import { montar, pulpito, TL, COR } from './cenario.js';
const $ = id => document.getElementById(id), V = (x, y, z) => new T3.Vector3(x, y, z), S = telao.T;
const DEMO = ['Gabriel', 'Craque10', 'Pipoca', 'Muralha', 'Zé Canela', 'Fominha', 'Bagre', 'Pantera', 'Capitão', 'Foguete', 'Trivela', 'Caneta', 'Goleirão', 'Perna Torta', 'Matador', 'Maestro', 'Cometa', 'Tubarão', 'Ligeirinho', 'Volante', 'Bicicleta', 'Paredão', 'Artilheiro', 'Dibrador', 'Reserva', 'Camisa 9', 'Xerife', 'Chaleira', 'Gandula', 'Prancheta', 'Raposa', 'Gol de Placa'];
// camisa de cada seleção: [cor principal, detalhe]
const CAMISA = { Brasil: ['#ffd800', '#0b7a3b'], Argentina: ['#7cc4ee', '#ffffff'], Alemanha: ['#ffffff', '#1a1a1a'], França: ['#1f3f95', '#e2342b'], Espanha: ['#c8102e', '#ffc72c'], Inglaterra: ['#ffffff', '#1d2f6f'], Portugal: ['#b3121d', '#0b6b3a'], 'Países Baixos': ['#ff7a1a', '#ffffff'], Bélgica: ['#d3132b', '#1a1a1a'], Itália: ['#1d5fbf', '#ffffff'], Croácia: ['#e2342b', '#ffffff'], Uruguai: ['#63b3e8', '#1a1a1a'], Colômbia: ['#ffdf2b', '#1f3f95'], Chile: ['#d3132b', '#1f3f95'], Marrocos: ['#b3121d', '#0b7a3b'], Suíça: ['#e2231a', '#ffffff'], México: ['#0b7a4b', '#ffffff'], 'Estados Unidos': ['#ffffff', '#1f3f95'], Japão: ['#1b3fa0', '#ffffff'], Dinamarca: ['#c8102e', '#ffffff'], Senegal: ['#ffffff', '#0b8a43'], Polônia: ['#ffffff', '#dc143c'], Turquia: ['#e30a17', '#ffffff'], Suécia: ['#ffd800', '#1d5fbf'], 'Costa do Marfim': ['#ff8a1f', '#0b8a43'], Equador: ['#ffdd00', '#1f3f95'], Nigéria: ['#0b8a43', '#ffffff'], 'Coreia do Sul': ['#e2342b', '#1f3f95'], Egito: ['#c8102e', '#1a1a1a'], Austrália: ['#ffcd00', '#0b6b3a'], 'Costa Rica': ['#d3132b', '#1f3f95'], Paraguai: ['#d3132b', '#1f4fa3'] };

// Com data-api no <body>, quem manda é o site: a página só mostra. Sem data-api, é o modo de teste, salvo no navegador.
const API = document.body.dataset.api; let admin = !API;
let E = { nomes: DEMO, h: [] };
if (!API) try { const v = JSON.parse(localStorage.sorteioFifa); if (v.nomes.length === N && Array.isArray(v.h)) E = v; } catch {}
const salvar = () => API || (localStorage.sorteioFifa = JSON.stringify(E));

/* ---------- cena ---------- */
const R = new T3.WebGLRenderer({ canvas: $('c3'), antialias: true, powerPreference: 'high-performance' }); R.setPixelRatio(Math.min(devicePixelRatio, 1.5));
R.toneMapping = T3.ACESFilmicToneMapping; R.toneMappingExposure = 1.12;
const sc = new T3.Scene(), cam = new T3.PerspectiveCamera(36, 16 / 9, .5, 200), ESTUDIO = montar(sc), por = ESTUDIO.por;
por(ESTUDIO.tl, new T3.MeshBasicMaterial({ map: telao.textura, toneMapped: false }), 0, TL.y, TL.z);

/* ---------- arquibancada: cada fileira de 4 lugares vira um grupo no segundo ato ---------- */
const placas = [], BASE = 1.3, preto = mat('#0b0d22', { roughness: .35, metalness: .3 }), fio = new T3.MeshBasicMaterial({ color: COR.ceu, toneMapped: false });
const lugar = q => { const s = q < 16 ? -1 : 1, r = (q % 16) >> 2, c = q % 4; return V(s * (9.6 + c * 1.62), BASE + r * 1.5 + .8, -4.6 - r * 1.35); };
for (const s of [-1, 1]) for (let r = 0; r < 4; r++) {
  const y = BASE + r * 1.5; por(new T3.BoxGeometry(6.9, y, 1.35), preto, s * 12.05, y / 2, -4.6 - r * 1.35);
  por(new T3.BoxGeometry(6.9, .045, .05), fio, s * 12.05, y - .03, -3.91 - r * 1.35);
  const g = (s < 0 ? 0 : 4) + 3 - r, t = tela(128, 128, q => { q.fillStyle = '#05060f'; q.beginPath(); q.roundRect(8, 8, 112, 112, 18); q.fill(); q.fillStyle = COR.lima; q.fillRect(26, 104, 76, 7); q.fillStyle = '#fff'; q.font = '800 78px ' + FONTE; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(LETRAS[g], 64, 60); });
  const p = new T3.Sprite(new T3.SpriteMaterial({ map: t, transparent: true, toneMapped: false })); p.position.set(s * 8.45, y + .8, -3.9 - r * 1.35); p.scale.setScalar(.95); sc.add(p); placas.push(p);
}
const vagaGrupo = (g, j) => { const esq = g < 4, r = 3 - g % 4; return (esq ? 0 : 16) + r * 4 + (esq ? 3 - j : j); };
// quem senta onde: ao entrar no grupo, a pessoa troca de lugar com quem estava na vaga
function assentos(h) { const q = [...Array(N).keys()], cont = Array(8).fill(0), s = ler(h); for (const e of h) if (e.t === 'grupo') { const p = s.donoDe[e.k], a = vagaGrupo(e.g, cont[e.g]++), o = q.indexOf(a), v = q[p]; q[p] = a; if (o !== p) q[o] = v; } return q; }
let gente = [];
function criarGente() {
  for (const b of gente) { sc.remove(b.g); b.g.traverse(m => { m.material?.map?.dispose(); m.material?.dispose(); }); }
  gente = E.nomes.map((nome, n) => {
    const bot = !!E.bots?.[n], foto = document.createElement('canvas'); foto.width = foto.height = 256; const q = foto.getContext('2d'); rosto(q, n, bot);
    const b = boneco({ nome, num: String(n + 1), desenho: g => g.drawImage(foto, 0, 0) }); Object.assign(b, { foto, n }); b.g.scale.setScalar(.68); sc.add(b.g);
    if (E.avatares?.[n]) { const im = new Image(); im.onload = () => { for (const g of [q, b.face.g]) g.drawImage(im, 0, 0, 256, 256); b.face.needsUpdate = true; }; im.src = E.avatares[n]; }
    return b;
  });
}
const viraPalco = b => Math.atan2(-b.g.position.x, 7 - b.g.position.z) * .75;
function sentar() { const q = assentos(E.h); gente.forEach((b, p) => { b.g.position.copy(lugar(q[p])); b.g.scale.setScalar(.68); b.g.rotation.y = viraPalco(b); b.anda = 0; b.festa = 0; }); }
function vestir() { const s = ler(E.h); gente.forEach((b, p) => { const k = s.timeDe[p], c = k === undefined ? ['#262d5c', '#8fd8ff'] : CAMISA[TIMES[k].nome]; if (b.c !== c[0] + c[1]) { b.c = c[0] + c[1]; b.camisa(...c); } }); }

/* ---------- apresentadoras, potes e bolinhas com física ---------- */
const ME = .94, PALCO = V(0, 1.2, 1.6), RB = 1.12, rb = .235, CORES = [COR.roxo, '#12a9d8'];
const vidro = new T3.MeshStandardMaterial({ color: '#dff2ff', transparent: true, opacity: .17, roughness: .05, metalness: .3, side: T3.DoubleSide, depthWrite: false });
const meiaG = new T3.SphereGeometry(rb, 20, 12, 0, TAU, 0, Math.PI / 2), papelG = new T3.PlaneGeometry(1, .62);
const ap = [0, 1].map(i => {
  const s = i ? 1 : -1, b = moca(i), base = V(s * 6.5, 1.36, 2.6), pote = V(s * 3.95, 2.2, 3); b.g.position.copy(base); b.g.scale.setScalar(ME * 1.12); sc.add(b.g);
  const rotulo = pulpito(por, pote.x, pote.z);
  const vg = por(new T3.SphereGeometry(RB, 40, 28, 0, TAU, Math.PI * .27, Math.PI * .73), vidro, pote.x, pote.y, pote.z); vg.renderOrder = 3;
  const aro = por(new T3.TorusGeometry(RB * Math.sin(Math.PI * .27), .035, 8, 48), mat('#ffffff', { roughness: .15 }), pote.x, pote.y + RB * Math.cos(Math.PI * .27), pote.z); aro.rotation.x = Math.PI / 2;
  // cada bolinha são duas metades instanciadas
  const cima = new T3.InstancedMesh(meiaG, mat('#fff', { roughness: .3 }), N), baixo = new T3.InstancedMesh(meiaG, mat(CORES[i], { roughness: .3 }), N); cima.frustumCulled = baixo.frustumCulled = false; sc.add(cima, baixo);
  const seg = new T3.Group(), ma = new T3.Mesh(meiaG, mat('#fff', { roughness: .3 })), mb = new T3.Mesh(meiaG, mat(CORES[i], { roughness: .3 })), pt = tela(640, 150), pp = new T3.Mesh(papelG, new T3.MeshBasicMaterial({ map: pt, side: T3.DoubleSide, toneMapped: false })); ma.rotation.z = Math.PI / 2; mb.rotation.z = -Math.PI / 2; seg.add(ma, mb, pp); seg.visible = false; sc.add(seg);
  return { i, s, b, base, pote, rotulo, cima, baixo, seg, ma, mb, pp, pt, abre: 0, gira: 0, bolas: [], mao: [V(0, 0, 0), V(0, 0, 0)], solta: 1 };
});
const descanso = (a, m) => V(a.base.x + (m ? 1 : -1) * 1.27, 1.12, a.base.z + .3);
ap.forEach(a => a.mao.forEach((m, k) => m.copy(descanso(a, k))));
function encher(i, n) { const b = ap[i].bolas; while (b.length > n) b.pop(); while (b.length < n) { const a = Math.random() * TAU, r = Math.random() * .55, p = V(Math.cos(a) * r, -.6 + b.length * .035, Math.sin(a) * r); b.push({ p, o: p.clone(), q: new T3.Quaternion().setFromEuler(new T3.Euler(Math.random() * 6, Math.random() * 6, 0)) }); } }
const D = V(), MX = new T3.Matrix4(), UM = V(1, 1, 1), VIRA = new T3.Quaternion().setFromEuler(new T3.Euler(Math.PI, 0, 0)), QT = new T3.Quaternion(), EIXO = V();
function fisica(a) {
  const B = a.bolas, mao = a.mao[a.i ? 0 : 1], dentro = D.copy(mao).sub(a.pote).length() < RB + .1, mx = mao.x - a.pote.x, my = mao.y - a.pote.y, mz = mao.z - a.pote.z;
  for (const b of B) { const vx = (b.p.x - b.o.x) * .965, vy = (b.p.y - b.o.y) * .965, vz = (b.p.z - b.o.z) * .965, v = Math.hypot(vx, vz); if (v > .002) { EIXO.set(vz / v, 0, -vx / v); b.q.premultiply(QT.setFromAxisAngle(EIXO, v / rb)); } b.o.copy(b.p); b.p.x += vx; b.p.y += vy - .0032; b.p.z += vz; }
  for (let it = 0; it < 6; it++) for (let j = 0; j < B.length; j++) { const p = B[j].p;
    for (let k = j + 1; k < B.length; k++) { const q = B[k].p, dx = q.x - p.x, dy = q.y - p.y, dz = q.z - p.z, d2 = dx * dx + dy * dy + dz * dz; if (d2 < 4 * rb * rb && d2 > 1e-8) { const d = Math.sqrt(d2), e = (2 * rb - d) / d / 2; p.x -= dx * e; p.y -= dy * e; p.z -= dz * e; q.x += dx * e; q.y += dy * e; q.z += dz * e; } }
    if (dentro) { const dx = p.x - mx, dy = p.y - my, dz = p.z - mz, d = Math.hypot(dx, dy, dz) || 1, m = rb + .24; if (d < m) { p.x += dx / d * (m - d) * .5; p.y += dy / d * (m - d) * .5; p.z += dz / d * (m - d) * .5; } }
    const l = p.length(), m = RB - rb - .03; if (l > m) p.multiplyScalar(m / l); }
}
function desenhaBolas(a) { a.bolas.forEach((b, j) => { D.copy(b.p).add(a.pote); a.cima.setMatrixAt(j, MX.compose(D, b.q, UM)); a.baixo.setMatrixAt(j, MX.compose(D, QT.copy(b.q).multiply(VIRA), UM)); }); a.cima.count = a.baixo.count = a.bolas.length; a.cima.instanceMatrix.needsUpdate = a.baixo.instanceMatrix.needsUpdate = true; }
function papel(a, s) { const g = a.pt.g; g.fillStyle = '#05060f'; g.fillRect(0, 0, 640, 150); g.fillStyle = COR.lima; g.fillRect(0, 138, 640, 12); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; let f = 92; do g.font = `900 ${f}px ${FONTE}`; while (g.measureText(s).width > 500 && f-- > 20); g.fillText(s, 320, 74); a.pt.needsUpdate = true; }

/* ---------- câmera ---------- */
const CAM = { geral: [V(0, 5.4, 20.8), V(0, 4.7, -2), 38.5], tela: [V(0, 6.6, 11), V(0, 6.6, -7.6), 32], palco: [V(0, 3.7, 15.5), V(0, 4.5, 0), 38], pote0: [V(-3.3, 3.8, 11.4), V(-5.2, 1.95, 2.6), 32], pote1: [V(3.3, 3.8, 11.4), V(5.2, 1.95, 2.6), 32], papel0: [V(-5.2, 2.4, 9.8), V(-6.2, 1.45, 2.6), 30], papel1: [V(5.2, 2.4, 9.8), V(6.2, 1.45, 2.6), 30] };
let plano = CAM.geral, olho = V(-9, 11, 27), mira = plano[1].clone(), fov = 36;
const corta = (n, seco) => { plano = CAM[n]; if (seco) { olho.copy(plano[0]); mira.copy(plano[1]); fov = plano[2]; } };

/* ---------- confete ---------- */
const NC = 420, cf = new T3.InstancedMesh(new T3.PlaneGeometry(.16, .25), new T3.MeshBasicMaterial({ side: T3.DoubleSide }), NC), CF = [...Array(NC)].map((_, i) => { cf.setColorAt(i, new T3.Color([COR.lima, COR.roxo, '#ffffff', COR.ceu, '#e8b33a'][i % 5])); return { x: 0, y: -9, z: 0, v: 1, r: 0 }; }), CD = new T3.Object3D(); cf.frustumCulled = false; sc.add(cf); let prox = 0;
function solta(n) { while (n--) Object.assign(CF[prox++ % NC], { x: (Math.random() - .5) * 26, y: 10 + Math.random() * 5, z: -5 + Math.random() * 15, v: 2 + Math.random() * 2, r: Math.random() * 6 }); }

/* ---------- laço e animações ---------- */
let te = 0, ant = 0, resto = 0, ocupado = false, pressa = 1, quadroOn = false; const tw = new Set();
const anima = (d, f = () => {}) => new Promise(ok => tw.add({ d, f, ok, t: 0 })), suave = k => k * k * (3 - 2 * k), L = (a, b, k) => a + (b - a) * k;
function laco(ms) {
  requestAnimationFrame(laco); const dt = Math.min(.05, (ms - ant) / 1000); ant = ms; te += dt;
  for (const w of [...tw]) { w.t += dt * pressa / w.d; const k = Math.min(1, w.t); w.f(suave(k), k); if (k >= 1) { tw.delete(w); w.ok(); } }
  resto += dt; for (let n = 0; resto > 1 / 60 && n < 3; n++) { resto -= 1 / 60; ap.forEach(fisica); } if (resto > .1) resto = 0;
  for (const b of gente) b.vive(dt * pressa, te);
  for (const a of ap) { desenhaBolas(a); a.b.vive(dt, te, false); a.b.g.rotation.y = L(a.b.g.rotation.y, a.gira, 1 - Math.exp(-dt * 8)); a.b.g.updateMatrixWorld();
    a.b.H.forEach((h, k) => { D.copy(a.mao[k]); if (a.solta) D.y += Math.sin(te * 2 + k) * .04; h.position.copy(a.b.g.worldToLocal(D)); });
    if (a.seg.visible) { const l = a.abre * 1.28; a.ma.position.x = -l; a.mb.position.x = l; a.pp.scale.x = Math.max(.001, l * 2); a.pp.visible = a.abre > .02; } }
  CF.forEach((c, i) => { if (c.y > -1) { c.y -= c.v * dt; c.r += dt * 4; } CD.position.set(c.x + Math.sin(c.r) * .3, c.y, c.z); CD.rotation.set(c.r, c.r * .7, c.r * .4); CD.updateMatrix(); cf.setMatrixAt(i, CD.matrix); }); cf.instanceMatrix.needsUpdate = true;
  ESTUDIO.anima(te); telao.passo(dt * pressa, te);
  const k = 1 - Math.exp(-dt * 3.2 * pressa); olho.lerp(plano[0], k); mira.lerp(plano[1], k); fov = L(fov, plano[2], k); cam.position.set(olho.x + Math.sin(te * .3) * .18, olho.y + Math.sin(te * .23) * .08, olho.z); cam.lookAt(mira); cam.fov = fov; cam.updateProjectionMatrix(); R.render(sc, cam);
}
const moveMao = (a, k, para, d, f) => { const de = a.mao[k].clone(); return anima(d, q => { a.mao[k].lerpVectors(de, para, q); f?.(q); }); };
async function tirar(i, nome, resta) {
  const a = ap[i], m = i ? 0 : 1, P = a.pote, em = (x, y, z = 0) => V(P.x + x, P.y + y, P.z + z);
  a.solta = 0; a.seg.visible = false; papel(a, nome); corta('pote' + i); a.gira = -a.s * .75;
  await moveMao(a, m, em(0, 1.35), .5); await moveMao(a, m, em(0, .1), .35);
  for (const [x, y, z] of [[.4, -.35, .2], [-.4, -.2, .3], [.1, -.45, -.4], [-.1, -.3, .3]]) await moveMao(a, m, em(x, y, z), .22);
  // sai do pote a bolinha mais perto da mão
  if (a.bolas.length > resta) { let mi = 0, md = 9; a.bolas.forEach((b, j) => { const d = D.copy(b.p).add(P).distanceTo(a.mao[m]); if (d < md) { md = d; mi = j; } }); a.bolas.splice(mi, 1); } encher(i, resta);
  a.abre = 0; a.seg.visible = true; const cola = () => a.seg.position.copy(a.mao[m]).add(D.set(0, -.2, .3)); cola();
  await moveMao(a, m, em(0, 1.45), .4, cola);
  corta('papel' + i); a.gira = -a.s * .1; const C = V(a.base.x, .62, a.base.z + 1.62), de = a.seg.position.clone();
  await Promise.all([moveMao(a, m, V(C.x + (m ? .34 : -.34), C.y, C.z), .5), moveMao(a, 1 - m, V(C.x + (m ? -.34 : .34), C.y, C.z), .5), anima(.5, k => a.seg.position.lerpVectors(de, C, k))]);
  som.rufo(.8 / pressa); await anima(.8, (_, k) => { a.seg.position.x = C.x + Math.sin(k * 45) * .035; }); a.seg.position.x = C.x;
  await anima(.4, k => { a.abre = k; a.mao[0].x = C.x - .34 - k * 1.2; a.mao[1].x = C.x + .34 + k * 1.2; }); await anima(.75);
}
async function guardar(i) { const a = ap[i]; if (a.solta) return; a.seg.visible = false; a.gira = 0; await Promise.all([0, 1].map(k => moveMao(a, k, descanso(a, k), .35))); a.solta = 1; }
async function pula(b, para, alt, d, esc) { const de = b.g.position.clone(), e0 = b.g.scale.x; await anima(d, (_, k) => { b.g.position.lerpVectors(de, para, k); b.g.position.y += Math.sin(k * Math.PI) * alt; b.g.scale.setScalar(L(e0, esc, k)); }); }
async function corre(b, para, d) { const de = b.g.position.clone(); b.anda = 1; b.g.rotation.y = Math.atan2(para.x - de.x, para.z - de.z); await anima(d, (_, k) => b.g.position.lerpVectors(de, para, k)); b.anda = 0; const r = b.g.rotation.y; await anima(.2, k => b.g.rotation.y = r * (1 - k)); }
async function entra(b) { const s = Math.sign(b.g.position.x) || 1; await pula(b, V(s * 7.6, 1.2, -1.8), 2, .55, 1); await corre(b, PALCO, .9); }
async function volta(b, dest) { const s = Math.sign(dest.x) || 1; await corre(b, V(s * 7.6, 1.2, -1.8), .8); await pula(b, dest, 2.2, .55, .68); b.g.rotation.y = viraPalco(b); }
const noPalco = () => gente.find(b => b.g.position.distanceTo(PALCO) < .1);
function festa(b, seg = 2) { solta(b ? 130 : NC); som.torcida(); const q = b ? [b] : gente; q.forEach(x => x.festa = 1); gente.forEach(x => { if (x !== b && Math.random() < .55) x.festa = .6; }); setTimeout(() => gente.forEach(x => x.festa = 0), seg * 1000); }

/* ---------- roteiro ---------- */
function placar() { const s = ler(E.h); $('pl1').textContent = s.fim ? 'Grupos definidos!' : s.ato === 1 ? 'Quem pega quem?' : `Sorteio dos grupos · pote ${s.pote + 1}`; $('pl2').textContent = s.fim ? 'Boa sorte a todos' : s.ato === 1 ? `${s.nPares} de ${N}` : `${s.nGrupos} de ${N}`; placas.forEach(p => p.visible = s.ato === 2); ap[0].rotulo(s.ato === 1 ? 'JOGADOR' : `POTE ${s.pote + 1}`); ap[1].rotulo(s.ato === 1 ? 'SELEÇÃO' : 'GRUPO'); }
function potes() { const s = ler(E.h); encher(0, s.fim ? 0 : s.ato === 1 ? s.restPessoas.length : s.restPote.length); encher(1, s.fim ? 0 : s.ato === 1 ? s.restTimes.length : s.restGrupos.length); }
const abertura = () => S.titulo('SORTEIO', 'Copa do Mundo');
function parado() {   // mostra o estado salvo, sem animação
  const s = ler(E.h), u = E.h.at(-1); quadroOn = false; ap.forEach(a => { a.seg.visible = false; a.solta = 1; a.gira = 0; a.mao.forEach((m, k) => m.copy(descanso(a, k))); }); potes(); vestir(); sentar(); placar(); corta('geral');
  const pal = u?.t === 'pessoa' || u?.t === 'time' ? gente[u.p] : null; if (pal) { pal.g.position.copy(PALCO); pal.g.scale.setScalar(1); pal.g.rotation.y = 0; }
  telao.mostra(!u ? abertura() : u.t === 'pessoa' ? S.espera(pal.foto, E.nomes[u.p]) : u.t === 'time' ? S.par(pal.foto, E.nomes[u.p], u.k) : S.grupos(s, E.nomes, u.t === 'grupo' ? u : null));
}
async function avancar() {
  if (!admin) return; som.ligar(); if (ocupado) { pressa = 5; return; }
  if (API) return ler(E.h).fim ? festa(null, 5) : manda('avancar');
  const e = proximo(E.h); if (!e) { parado(); return festa(null, 5); } return toca(e);
}
async function toca(e) {
  som.ligar();
  const antes = ler(E.h), lug = assentos(E.h); ocupado = true; E.h.push(e); salvar(); const s = ler(E.h);
  if (quadroOn) quadroOn = false;
  try {
    const sai = noPalco(), limpa = () => Promise.all([guardar(0), guardar(1), sai && volta(sai, lugar(lug[sai.n]))]);
    if (e.t === 'pessoa') {
      const b = gente[e.p]; telao.mostra(abertura()); await Promise.all([limpa(), tirar(0, E.nomes[e.p], s.restPessoas.length)]);
      som.batida(); telao.mostra(S.pessoa(b.foto, E.nomes[e.p])); corta('geral'); await entra(b); corta('palco'); b.festa = 1; await anima(.9); b.festa = 0; telao.mostra(S.espera(b.foto, E.nomes[e.p])); corta('geral');
    } else if (e.t === 'time') {
      const b = gente[e.p]; await tirar(1, TIMES[e.k].nome, s.restTimes.length); telao.mostra(S.par(b.foto, E.nomes[e.p], e.k)); corta('palco', true); som.batida();
      let trocou = 0; await anima(.7, (_, k) => { b.g.rotation.y = k * TAU; b.g.position.y = 1.2 + Math.sin(k * Math.PI) * .8; if (k > .45 && !trocou) { trocou = 1; vestir(); } }); b.g.rotation.y = 0;
      festa(b, 2.4); await anima(1.7); corta('geral');
    } else if (e.t === 'ato2') { corta('geral'); potes(); await limpa(); som.batida(); telao.mostra(S.titulo('GRUPOS', 'Hora de saber o caminho')); placar(); festa(null, 2); }
    else {
      const b = gente[s.donoDe[e.k]], para = lugar(assentos(E.h)[b.n]), troca = gente[lug.indexOf(assentos(E.h)[b.n])]; await Promise.all([guardar(0), guardar(1)]); telao.mostra(S.grupos(antes, E.nomes));
      await tirar(0, TIMES[e.k].nome, antes.restPote.length - 1); som.batida(); telao.mostra(S.time(e.k, E.nomes[b.n])); corta('geral'); await entra(b);
      await tirar(1, 'Grupo ' + LETRAS[e.g], antes.restGrupos.length - 1); som.batida(); telao.mostra(S.grupo(e.k, e.g)); corta('palco', true); festa(b, 1.6); await anima(1.5);
      corta('geral'); telao.mostra(S.grupos(s, E.nomes, e)); const vaga = lugar(lug[b.n]);
      await Promise.all([volta(b, para), troca !== b && pula(troca, vaga, 2.6, 1, .68).then(() => troca.g.rotation.y = viraPalco(troca))]); potes(); if (s.fim) { await guardar(0); await guardar(1); festa(null, 6); }
    }
  } finally { placar(); ocupado = false; pressa = 1; }
}
function desfazer() { if (!admin || ocupado || !E.h.length) return; if (API) return void manda('desfazer'); E.h.pop(); salvar(); parado(); }
function quadro() { if (ocupado) return; if (quadroOn) return parado(); const s = ler(E.h); telao.mostra(s.ato === 1 ? S.pares(s, E.nomes) : S.grupos(s, E.nomes)); corta('tela'); quadroOn = true; }

/* ---------- ligação com o site ---------- */
let pedindo = false, fila = Promise.resolve();
const recebe = d => fila = fila.then(() => aplica(d)).catch(e => console.warn('sorteio', e));
async function manda(acao) {
  if (pedindo) return; pedindo = true;
  try { const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ acao, id: E.id, n: E.h.length }) }); if (r.ok) recebe(await r.json()); else if (r.status === 401) admin = false; } catch (e) { console.warn('sorteio', e); } finally { pedindo = false; }
}
async function aplica(d) {
  admin = d.admin; barra.hidden = !admin;
  if (d.id !== E.id) { E = d; criarGente(); return parado(); }
  if (d.v < E.v) return; E.v = d.v;   // resposta atrasada
  const igual = E.h.every((e, i) => JSON.stringify(e) === JSON.stringify(d.h[i]));
  if (!igual) { E.h = d.h; return parado(); }
  // quem abriu a página atrasado vê só a última bolinha
  if (d.h.length - E.h.length > 2) { E.h = d.h.slice(0, -1); parado(); }
  while (E.h.length < d.h.length) await toca(d.h[E.h.length]);
}
const busca = async () => { const r = await fetch(API, { cache: 'no-store' }); if (!r.ok) throw new Error(r.status); return r.json(); };
async function vigia() { try { recebe(await busca()); await fila; } catch (e) { console.warn('sorteio', e); } setTimeout(vigia, 1000); }

/* ---------- controles ---------- */
let some; const barra = $('barra'); addEventListener('mousemove', () => { barra.classList.add('on'); clearTimeout(some); some = setTimeout(() => barra.classList.remove('on'), 2200); });
const mudo = () => { som.on = !som.on; $('bSom').classList.toggle('off', !som.on); }, abrir = () => { if (API || ocupado) return; $('nomes').value = E.nomes.join('\n'); $('erro').textContent = ''; $('conf').showModal(); };
$('c3').onclick = avancar; $('bProx').onclick = avancar; $('bDesf').onclick = desfazer; $('bQuad').onclick = quadro; $('bSom').onclick = mudo; $('bConf').onclick = abrir; barra.addEventListener('click', e => e.target.closest('button')?.blur());
addEventListener('keydown', e => { if ($('conf').open || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; const f = { ' ': avancar, enter: avancar, arrowright: avancar, pagedown: avancar, z: desfazer, g: quadro, m: mudo, c: abrir }[e.key.toLowerCase()]; if (f && !(e.target.closest('button') && (e.key === ' ' || e.key === 'Enter'))) { e.preventDefault(); f(); } });
function confirma(b, f) { const t = b.textContent; b.onclick = () => { if (b.dataset.ok) { delete b.dataset.ok; b.textContent = t; return f(); } b.dataset.ok = 1; b.textContent = 'Apaga o sorteio atual. Confirmar?'; setTimeout(() => { delete b.dataset.ok; b.textContent = t; }, 4000); }; }
confirma($('cSalvar'), () => { const l = $('nomes').value.split('\n').map(x => x.trim()).filter(Boolean), longo = l.find(x => x.length > 13), msg = l.length !== N ? `São ${l.length} nomes; precisa de ${N}.` : longo ? `“${longo}” passa de 13 letras.` : new Set(l.map(x => x.toLowerCase())).size < N ? 'Tem apelido repetido.' : ''; if (msg) return void ($('erro').textContent = msg); E = { nomes: l, h: [] }; salvar(); criarGente(); parado(); $('conf').close(); });
confirma($('cZerar'), () => { E.h = []; salvar(); parado(); $('conf').close(); }); $('cFechar').onclick = () => $('conf').close();
$('cCopiar').onclick = async () => { const s = ler(E.h), par = k => `${TIMES[k].nome} - ${E.nomes[s.donoDe[k]]}`; try { await navigator.clipboard.writeText(s.nGrupos ? s.grupos.map((g, i) => `Grupo ${LETRAS[i]}\n${g.map(par).join('\n')}`).join('\n\n') : Object.keys(s.donoDe).map(par).join('\n')); $('erro').textContent = 'Resultado copiado.'; } catch { $('erro').textContent = 'O navegador não deixou copiar.'; } };
function ajustar() { const k = Math.min(innerWidth / 16, innerHeight / 9), w = Math.round(k * 16), h = Math.round(k * 9); R.setSize(w, h); $('palco').style.cssText = `width:${w}px;height:${h}px;--u:${h / 1080}px`; }
addEventListener('resize', ajustar); ajustar();
await0();
async function await0() { await Promise.all([telao.carregar(), Promise.race([Promise.all(['900 90px Anybody', '800 50px Anybody', '600 30px Anybody'].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 3000))]).catch(() => {})]); if (API) { barra.hidden = true; $('bConf').hidden = true; try { E = await busca(); admin = E.admin; barra.hidden = !admin; } catch (e) { console.warn('sorteio', e); } } criarGente(); parado(); if (API) setTimeout(vigia, 1000); requestAnimationFrame(t => { ant = t; laco(t); }); document.body.classList.add('ok'); window.__sorteio = { get E() { return E; }, get ocupado() { return ocupado; }, ler, proximo, parado, info: R.info }; }
