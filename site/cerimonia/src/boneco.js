/* Bonequinhos no estilo do modo carreira do CuBallers (carreira/boneco.js): bolinha com o rosto na frente,
   camisa com nome e número atrás, luvas e chuteiras soltas. Aqui a camisa pode ser trocada na hora. */
import * as T from 'three';
export const TAU = Math.PI * 2, FONTE = 'Anybody,"Arial Black",sans-serif';
export const mat = (c, o) => new T.MeshStandardMaterial({ color: c, roughness: .55, ...o });
export const lum = c => { const n = parseInt(c.slice(1), 16); return ((n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11) / 255; };
export function tela(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); f?.(g, w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.g = g; return t; }
const plano = (g, d) => { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, .5 + p.getX(i) * .5 * d, .5 + p.getY(i) * .5); return g; };
const G = {
  frente: plano(new T.SphereGeometry(1, 28, 28, 0, Math.PI), 1), costas: plano(new T.SphereGeometry(1, 28, 28, Math.PI, Math.PI), -1),
  peito: new T.SphereGeometry(1.025, 28, 10, 0, Math.PI, Math.PI * .66, Math.PI * .34), gola: new T.TorusGeometry(.9, .06, 8, 40), bola: new T.SphereGeometry(1, 18, 14), chao: new T.PlaneGeometry(3, 3),
};
let sombra;
const PELE = ['#f8dcc2', '#f1c6a4', '#e2b08a', '#d39a6f', '#a36a43', '#86512f', '#6a3d22'], CAB = ['#16100a', '#2e1d10', '#4a2f18', '#9a6a35', '#e8c879', '#b9471f', '#d9d9d9'];

/* rosto provisório, sempre o mesmo para a mesma vaga; no site entra a foto do Discord */
export function rosto(q, n, bot) {
  if (bot) return robo(q, n);
  const pele = PELE[n * 5 % 7], cab = CAB[(n * 3 + (n >> 3)) % 7], tipo = n % 6;
  q.fillStyle = pele; q.fillRect(0, 0, 256, 256); q.fillStyle = cab; q.strokeStyle = cab; q.lineCap = 'round';
  if (tipo) q.fillRect(0, 0, 256, 34);
  if (tipo === 1) { q.beginPath(); q.moveTo(0, 0); q.lineTo(0, 120); q.quadraticCurveTo(40, 60, 90, 74); q.lineTo(150, 40); q.quadraticCurveTo(220, 60, 256, 120); q.lineTo(256, 0); q.fill(); }
  if (tipo === 2) for (let i = 0; i < 9; i++) { q.beginPath(); q.arc(i * 32, 38 + (i % 2) * 10, 26, 0, TAU); q.fill(); }
  if (tipo === 3) { q.beginPath(); q.moveTo(20, 0); for (let i = 0; i < 6; i++) { q.lineTo(38 + i * 36, 82); q.lineTo(56 + i * 36, 44); } q.lineTo(236, 0); q.fill(); }
  if (tipo === 4) { q.beginPath(); q.ellipse(128, 18, 120, 50, 0, 0, TAU); q.fill(); }
  if (tipo === 5) { q.fillRect(0, 0, 256, 40); q.fillStyle = ['#e0283f', '#2456c4', '#ffd21f'][n % 3]; q.fillRect(0, 48, 256, 18); }
  olhos(q, 88, 168, 112, '#1c1009'); q.lineWidth = 9; q.strokeStyle = tipo ? cab : '#2e1d10'; const s = n % 4 * 3;
  for (const d of [-1, 1]) { q.beginPath(); q.moveTo(128 + d * 58, 86 - s / 2); q.lineTo(128 + d * 24, 84 + s); q.stroke(); }
  if (n % 5 === 2) { q.fillStyle = cab; q.beginPath(); q.ellipse(128, 168, 52, 34, 0, 0, TAU); q.fill(); }
  q.fillStyle = '#5b1016'; q.beginPath(); q.moveTo(100, 150); q.quadraticCurveTo(128, 160, 156, 150); q.quadraticCurveTo(150, 178, 128, 178); q.quadraticCurveTo(106, 178, 100, 150); q.fill(); q.fillStyle = '#fff'; q.fillRect(108, 154, 40, 7);
}
function robo(q, n) {
  const luz = ['#c6ff3d', '#8fd8ff', '#ff8ad4', '#ffd21f'][n % 4]; q.fillStyle = n % 2 ? '#aab3cf' : '#c9d0e4'; q.fillRect(0, 0, 256, 256); q.fillStyle = '#7f89ab'; q.fillRect(0, 44, 256, 7); for (const x of [58, 198]) { q.beginPath(); q.arc(x, 62, 6, 0, TAU); q.fill(); }
  q.fillStyle = '#0a0d24'; q.beginPath(); q.roundRect(46, 76, 164, 104, 30); q.fill(); q.fillStyle = luz;
  for (const x of [92, 164]) { q.beginPath(); if (n % 3 === 0) q.arc(x, 114, 15, 0, TAU); else if (n % 3 === 1) q.roundRect(x - 17, 104, 34, 18, 5); else { q.arc(x, 122, 17, Math.PI, 0); } q.fill(); }
  for (let i = 0; i < 5; i++) q.fillRect(98 + i * 13, 150, 8, n % 2 ? 9 : 5 + (i % 2) * 7);
}
function olhos(q, a, b, y, cor) { for (const x of [a, b]) { q.fillStyle = '#fff'; q.beginPath(); q.ellipse(x, y, 17, 20, 0, 0, TAU); q.fill(); q.fillStyle = cor; q.beginPath(); q.arc(x, y + 2, 11, 0, TAU); q.fill(); q.fillStyle = '#fff'; q.beginPath(); q.arc(x + 4, y - 3, 4, 0, TAU); q.fill(); } }

export function boneco({ nome = '', num = '', desenho, pele = null }) {
  const g = new T.Group(), face = tela(256, 256, desenho), nb = tela(256, 256);
  sombra ??= new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: tela(64, 64, q => { const h = q.createRadialGradient(32, 32, 2, 32, 32, 31); h.addColorStop(0, '#000000b0'); h.addColorStop(1, '#0000'); q.fillStyle = h; q.fillRect(0, 0, 64, 64); }) });
  const c1 = mat('#fff'), c2 = mat('#fff'), corpo = new T.Group();
  const peito = new T.Mesh(G.peito, c1), gola = new T.Mesh(G.gola, c2); gola.rotation.x = Math.PI / 2; gola.position.y = -.48;
  corpo.add(new T.Mesh(G.frente, new T.MeshStandardMaterial({ map: face, roughness: .5 })), new T.Mesh(G.costas, new T.MeshStandardMaterial({ map: nb, roughness: .6 })), peito, gola);
  const luva = mat(pele || '#fff'), H = [-1, 1].map(s => { const h = new T.Mesh(G.bola, luva); h.scale.setScalar(.25); h.position.set(1.18 * s, -.1, .25); return h; });
  const F = [-1, 1].map(s => { const f = new T.Mesh(G.bola, c2); f.scale.set(.28, .2, .42); f.position.set(.42 * s, -1.02, .14); return f; });
  const sh = new T.Mesh(G.chao, sombra); sh.rotation.x = -Math.PI / 2; sh.position.y = -1.17;
  g.add(corpo, ...H, ...F, sh); g.rotation.order = 'YXZ';
  const o = { g, corpo, face, H, F, sh, peito, gola, an: 0, fase: Math.random() * TAU, anda: 0, festa: 0,
    camisa(a, b) { c1.color.set(a); c2.color.set(b); const q = nb.g; q.fillStyle = a; q.fillRect(0, 0, 256, 256); q.fillStyle = b; q.fillRect(0, 0, 256, 34); q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = lum(a) > .62 ? '#0a1a11' : '#f7f9f0'; q.font = '800 27px ' + FONTE; q.fillText(nome.toUpperCase(), 128, 66, 170); q.font = '900 118px ' + FONTE; q.fillText(num, 128, 146); nb.needsUpdate = true; },
    // corrida, comemoração ou parado; as mãos ficam livres quando "maos" é falso
    vive(dt, t, maos = true) {
      if (this.anda) { this.an += dt * 13; F.forEach((f, i) => { const s = this.an + (i ? Math.PI : 0); f.position.set(i ? .42 : -.42, -1.02 + Math.max(0, Math.sin(s)) * .35, .14 + Math.cos(s) * .5); }); }
      else F.forEach((f, i) => f.position.set(i ? .42 : -.42, -1.02, .14));
      const p = Math.abs(Math.sin(t * 7 + this.fase)) * this.festa; corpo.position.y = Math.sin(t * 2 + this.fase) * .03 + (this.anda ? Math.abs(Math.sin(this.an)) * .12 : p * .55); if (this.festa) F.forEach(f => f.position.y += p * .5);
      corpo.rotation.z = Math.sin(t * 1.1 + this.fase) * .035;
      if (maos) H.forEach((h, i) => { const s = i ? 1 : -1; h.position.set((1.18 - .2 * this.festa) * s, -.1 + this.festa * (1.15 + p * .4), .25 + (this.anda ? Math.cos(this.an + (i ? 0 : Math.PI)) * .4 : 0)); });
    } };
  o.camisa('#e9ece2', '#39423d'); return o;
}

/* ---- as apresentadoras: mesma bolinha, com cabelo 3D, vestido de gala e salto dourado ---- */
export function moca(k) {
  const A = k === 0, pele = A ? '#9a6240' : '#f3c8a5', cor = A ? '#d9b26a' : '#4a2bb8', esc = A ? '#fff0cc' : '#8fd8ff', cab = mat(A ? '#2b1610' : '#8a4a20', { roughness: .75 }), ouro = mat('#ffd21f', { metalness: .4, roughness: .3 });
  const o = boneco({ pele, desenho: q => {
    q.fillStyle = pele; q.fillRect(0, 0, 256, 256); q.fillStyle = '#e8455a55'; for (const x of [66, 190]) { q.beginPath(); q.ellipse(x, 142, 18, 11, 0, 0, TAU); q.fill(); }
    olhos(q, 90, 166, 114, A ? '#3a1d10' : '#2f6b34'); q.lineCap = 'round'; q.strokeStyle = '#1b0b08';
    for (const d of [-1, 1]) { const x = 128 + d * 38; q.lineWidth = 8; q.beginPath(); q.moveTo(x - 20, 108); q.quadraticCurveTo(x, 82, x + 20, 108); q.stroke(); q.lineWidth = 6; for (const j of [0, 1]) { q.beginPath(); q.moveTo(x + d * (18 - j * 7), 104 - j * 8); q.lineTo(x + d * (30 - j * 8), 94 - j * 9); q.stroke(); } q.beginPath(); q.moveTo(x - 18, 74); q.quadraticCurveTo(x, 64, x + 18, 73); q.stroke(); }
    q.strokeStyle = '#0003'; q.lineWidth = 5; q.beginPath(); q.moveTo(122, 136); q.quadraticCurveTo(128, 141, 134, 136); q.stroke();
    q.fillStyle = A ? '#b5122d' : '#d62f4a'; q.beginPath(); q.moveTo(98, 151); q.quadraticCurveTo(128, 160, 158, 151); q.quadraticCurveTo(150, 181, 128, 181); q.quadraticCurveTo(106, 181, 98, 151); q.fill(); q.fillStyle = '#fff'; q.beginPath(); q.moveTo(106, 156); q.quadraticCurveTo(128, 162, 150, 156); q.quadraticCurveTo(144, 170, 128, 170); q.quadraticCurveTo(112, 170, 106, 156); q.fill();
  } });
  o.camisa(cor, A ? '#fff0cc' : '#e8c060'); const C = o.corpo, add = (g, m, x, y, z, s = 1) => { const e = new T.Mesh(g, m); e.position.set(x, y, z); e.scale.setScalar(s); C.add(e); return e; };
  // vestido: saia rodada e cinto
  const saia = new T.Mesh(new T.LatheGeometry([[.86, -.5], [1, -.6], [1.15, -.73], [1.3, -.88], [1.25, -.89]].map(p => new T.Vector2(...p)), 40), mat(cor, { side: T.DoubleSide, roughness: .4 })); C.add(saia);
  const barra = new T.Mesh(new T.TorusGeometry(1.28, .045, 8, 48), mat(esc)); barra.rotation.x = Math.PI / 2; barra.position.y = -.87; C.add(barra);
  o.gola.position.y = -.53; o.gola.scale.setScalar(1.02);
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 1.05 + (i % 4) * .075; add(G.bola, ouro, Math.cos(a) * r, -.63 - (i % 4) * .075, Math.sin(a) * r, .028); }
  // cabelo
  const casco = (r, th) => { const e = new T.Mesh(new T.SphereGeometry(r, 32, 18, 0, TAU, 0, Math.PI * th), cab); C.add(e); return e; };
  if (A) {
    casco(1.05, .36).rotation.x = -.5;
    for (let i = 0; i < 46; i++) { const u = (i + .5) / 46, y = 1 - u * 1.5, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996, x = Math.cos(a) * r, z = Math.sin(a) * r; if (z > .35 && y < .8) continue; add(G.bola, cab, x * 1.14, y * 1.1 + .06, z * 1.1 - .1, .34 + (i % 3) * .04); }
    const f = new T.Mesh(new T.TorusGeometry(1.03, .055, 8, 48, Math.PI), ouro); f.position.set(0, .12, .22); f.rotation.x = -.12; C.add(f);
  } else {
    casco(1.06, .44).rotation.x = -.62;
    for (const s of [-1, 1]) { const m = new T.Mesh(new T.CapsuleGeometry(.24, 1.15, 6, 14), cab); m.position.set(.98 * s, -.08, -.02); m.rotation.z = .1 * s; C.add(m); add(G.bola, cab, 1.08 * s, -.78, .06, .27); const fr = add(G.bola, cab, .46 * s, .78, .5, .42); fr.scale.set(.5, .22, .3); fr.rotation.z = -.55 * s; }
    const at = new T.Mesh(new T.CapsuleGeometry(.62, .9, 6, 18), cab); at.position.set(0, -.12, -.62); at.scale.set(1.25, 1, .75); C.add(at);
    for (let j = 0; j < 4; j++) add(G.bola, ouro, .5 + j * .13, 1.0 - j * .1, .3, .06);
  }
  for (const s of [-1, 1]) add(G.bola, ouro, .97 * s, -.26, .3, .09);
  return o;
}
