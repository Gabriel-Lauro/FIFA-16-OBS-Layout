/* O estúdio: painel de LED curvo, piso espelhado, púlpitos de lâminas, pedestais e refletores. */
import * as T from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { mat, tela, FONTE, TAU } from './boneco.js';
export const COR = { noite: '#070920', azul: '#1a2be0', roxo: '#5326c9', lima: '#c6ff3d', ceu: '#8fd8ff', branco: '#f5f6ff' };
export const TL = { w: 13, h: 7.3125, y: 6.75, z: -7.6 };
const leve = new URLSearchParams(location.search).has('leve');   // ?leve desliga o espelho do piso
const luzM = (c, k = 1) => new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), toneMapped: false });

export function montar(sc) {
  const por = (g, m, x = 0, y = 0, z = 0, pai = sc) => { const e = new T.Mesh(g, m); e.position.set(x, y, z); pai.add(e); return e; };
  sc.background = new T.Color('#03040d');
  sc.add(new T.HemisphereLight('#dfe6ff', '#1a1c4a', 1.25));
  for (const [c, i, x, y, z] of [['#fff1df', 2.3, -6, 13, 17], ['#7f8dff', 1.7, 12, 8, -9], ['#8fd8ff', 1.1, -13, 7, -8]]) { const l = new T.DirectionalLight(c, i); l.position.set(x, y, z); sc.add(l); }

  /* painel de LED: grandes curvas de cor, sem desenho miúdo */
  const led = tela(4096, 1024, (g, w, h) => {
    const f = g.createLinearGradient(0, 0, w, 0); f.addColorStop(0, '#2a1390'); f.addColorStop(.35, '#1726c4'); f.addColorStop(.65, '#1a2be0'); f.addColorStop(1, '#3d1cae'); g.fillStyle = f; g.fillRect(0, 0, w, h);
    const arco = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    arco(760, 1500, 1330, '#5326c9'); arco(420, 1420, 1080, '#8fd8ff'); arco(260, 1540, 940, '#1a2be0');
    arco(3300, -620, 1130, '#5326c9'); arco(3740, 1330, 1090, '#c6ff3d'); arco(3960, 1500, 960, '#12a874');
    g.lineWidth = 5; g.strokeStyle = '#ffffff40'; for (const r of [1390, 1430]) { g.beginPath(); g.arc(760, 1500, r, 0, 7); g.stroke(); } for (const r of [1190, 1230]) { g.beginPath(); g.arc(3300, -620, r, 0, 7); g.stroke(); }
    const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#03040da0'); s.addColorStop(.28, '#03040d00'); s.addColorStop(.8, '#03040d00'); s.addColorStop(1, '#03040d80'); g.fillStyle = s; g.fillRect(0, 0, w, h);
    g.fillStyle = '#00000024'; for (let y = 0; y < h; y += 6) g.fillRect(0, y, w, 2);   // linhas do LED
  });
  led.wrapS = T.RepeatWrapping; led.repeat.x = -1; led.offset.x = 1;
  const RA = 34, AB = 1.62, parede = por(new T.CylinderGeometry(RA, RA, 11.6, 96, 1, true, Math.PI - AB / 2, AB), new T.MeshBasicMaterial({ map: led, side: T.BackSide, toneMapped: false, color: '#ffffff' }), 0, 6.1, 19);
  por(new T.CylinderGeometry(RA - .05, RA - .05, .07, 96, 1, true, Math.PI - AB / 2, AB), new T.MeshBasicMaterial({ color: COR.ceu, side: T.BackSide, toneMapped: false }), 0, .32, 19);

  /* piso preto espelhado */
  if (leve) por(new T.PlaneGeometry(120, 90), mat('#080a1c', { roughness: .4 })).rotation.x = -Math.PI / 2;
  else {
    const p = new Reflector(new T.PlaneGeometry(120, 90), { textureWidth: 1024, textureHeight: 576, clipBias: .002, multisample: 2, shader: { name: 'Piso', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } },
      vertexShader: 'uniform mat4 textureMatrix; varying vec4 u; varying vec3 w; void main(){ u = textureMatrix * vec4(position,1.); vec4 q = modelMatrix * vec4(position,1.); w = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }',
      fragmentShader: `uniform sampler2D tDiffuse; varying vec4 u; varying vec3 w;
        void main(){ vec2 p = u.xy / u.w; vec3 c = vec3(0.); float s = 0.;
          for (int i = -3; i <= 3; i++) for (int j = -2; j <= 2; j++) { float k = 1. / (1. + float(i*i + j*j)); c += k * min(texture2D(tDiffuse, p + vec2(float(j) * .0011, float(i) * .0026)).rgb, vec3(1.4)); s += k; }
          vec3 v = normalize(cameraPosition - w); float f = .2 + .5 * pow(1. - max(v.y, 0.), 3.);
          gl_FragColor = vec4(vec3(.006,.007,.022) + c / s * f, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` } });
    p.rotation.x = -Math.PI / 2; sc.add(p);
  }
  for (const [r, e, c] of [[4.1, .05, COR.ceu], [9.2, .07, COR.branco], [9.5, .025, COR.ceu], [13.2, .04, '#5a6cff']]) { const a = por(new T.RingGeometry(r, r + e, 160), luzM(c), 0, .012, 1.6); a.rotation.x = -Math.PI / 2; }

  /* moldura fina do telão, com brilho por trás */
  const ret = (w, h, r) => { const s = new T.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2); s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5); return new T.ShapeGeometry(s, 12); };
  por(ret(TL.w + .5, TL.h + .5, .42), luzM('#05060f'), 0, TL.y, TL.z - .06); por(ret(TL.w + .6, TL.h + .6, .46), luzM(COR.branco), 0, TL.y, TL.z - .1);
  const tl = ret(TL.w, TL.h, .28), pa = tl.attributes.position, uv = tl.attributes.uv; for (let i = 0; i < pa.count; i++) uv.setXY(i, pa.getX(i) / TL.w + .5, pa.getY(i) / TL.h + .5);

  /* pedestais brancos com a bola e a taça */
  const branco = mat('#eef0fa', { roughness: .3 }), ouro = mat('#e8b33a', { metalness: .75, roughness: .24, emissive: '#6b4300', emissiveIntensity: .55 });
  const torno = (p, m, x, y, z, n = 48) => por(new T.LatheGeometry(p.map(q => new T.Vector2(...q)), n), m, x, y, z);
  for (const s of [-1, 1]) torno([[0, 0], [.62, 0], [.6, .08], [.26, .26], [.2, .8], [.24, 1.15], [.42, 1.6], [.44, 1.68], [0, 1.68]], branco, s * 3.05, 0, -3.2);
  const bola = new T.Group(); bola.position.set(-3.05, 2.06, -3.2); bola.scale.setScalar(.86); sc.add(bola); por(new T.SphereGeometry(.46, 36, 28), mat('#ffffff', { roughness: .3 }), 0, 0, 0, bola);
  { const v = new T.IcosahedronGeometry(1, 0).attributes.position, vis = new Set(), a = new T.Vector3(); for (let i = 0; i < v.count; i++) { a.fromBufferAttribute(v, i); const k = a.toArray().map(n => n.toFixed(2)).join(); if (vis.has(k)) continue; vis.add(k); const c = por(new T.SphereGeometry(.466, 5, 2, 0, TAU, 0, .36), mat(vis.size % 2 ? COR.roxo : '#12b5e0', { roughness: .3 }), 0, 0, 0, bola); c.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), a.normalize()); } }
  const taca = new T.Group(); taca.position.set(3.05, 1.68, -3.2); taca.scale.setScalar(.88); sc.add(taca);
  taca.add(new T.Mesh(new T.LatheGeometry([[0, 0], [.3, 0], [.3, .1], [.22, .16], [.08, .3], [.07, .46], [.16, .56], [.33, .78], [.4, 1.08], [.42, 1.2], [.38, 1.2], [.34, 1.02], [0, .72]].map(q => new T.Vector2(...q)), 48), ouro));
  for (const s of [-1, 1]) { const a = por(new T.TorusGeometry(.21, .035, 10, 28, Math.PI * 1.15), ouro, s * .37, .92, 0, taca); a.rotation.z = s > 0 ? -Math.PI * .6 : Math.PI * .45; }

  /* treliça com refletores; os feixes varrem devagar */
  const preto = mat('#11131f', { roughness: .6, metalness: .4 }), feixes = [];
  for (const [y, z] of [[13.1, -7], [13.7, -7], [13.1, -6.4]]) { const b = por(new T.CylinderGeometry(.06, .06, 44, 8), preto, 0, y, z); b.rotation.z = Math.PI / 2; }
  const cone = new T.CylinderGeometry(.13, 1.5, 15, 28, 1, true); cone.translate(0, -7.5, 0);
  const feixe = (x, y, z, c, f, base, forca) => { const g = new T.Group(); g.position.set(x, y, z); const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { c: { value: new T.Color(c) }, k: { value: forca } }, vertexShader: 'varying float a; varying float n; void main(){ a = -position.y / 15.; vec4 v = modelViewMatrix * vec4(position,1.); n = abs(dot(normalize(normalMatrix * normal), normalize(-v.xyz))); gl_Position = projectionMatrix * v; }', fragmentShader: 'uniform vec3 c; uniform float k; varying float a; varying float n; void main(){ gl_FragColor = vec4(c, pow(1. - a, 2.) * pow(n, 1.6) * k); }' }); g.add(new T.Mesh(cone, m)); por(new T.CylinderGeometry(.2, .26, .5, 16), preto, 0, .12, 0, g); por(new T.SphereGeometry(.17, 14, 10), luzM(c, 1.2), 0, -.12, 0, g); sc.add(g); feixes.push({ g, f, base }); };
  for (let i = 0; i < 10; i++) { const x = -15.75 + i * 3.5; feixe(x, 12.8, -6.7, i % 2 ? '#cfe4ff' : '#9aa6ff', i * .8, [.32, -x * .018], .26); }
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) feixe(s * (7.9 + i * 4.2), .25, -11, '#8fd8ff', i + s, [Math.PI - .1, s * .28], .3);

  return { tl, por, anima(t) { for (const q of feixes) q.g.rotation.set(q.base[0] + Math.sin(t * .35 + q.f) * .07, 0, q.base[1] + Math.sin(t * .28 + q.f * 1.7) * .13); bola.rotation.set(.3, t * .35, 0); taca.rotation.y = t * .3; } };
}

/* púlpito: lâminas claras abrindo para cima, com uma placa na frente */
export function pulpito(por, x, z) {
  // lâminas todas iguais, alternando luz e branco, inclinadas para fora
  const N = 32, o = new T.Object3D(), cima = new T.Vector3(0, 1, 0), d = new T.Vector3(), H = 1.16, r0 = .46, r1 = .98;
  const a = new T.InstancedMesh(new T.BoxGeometry(.075, 1, .1), luzM('#7fdcff'), N / 2), b = new T.InstancedMesh(new T.BoxGeometry(.1, 1, .2), mat('#f3f5ff', { roughness: .35 }), N / 2);
  for (let i = 0; i < N; i++) { const t = (i + .5) / N * TAU, m = i % 2 ? b : a, r = (r0 + r1) / 2; d.set(Math.cos(t) * (r1 - r0), H, Math.sin(t) * (r1 - r0)); const c = d.length(); d.normalize();
    o.position.set(x + Math.cos(t) * r, .22 + H / 2, z + Math.sin(t) * r); o.quaternion.setFromUnitVectors(cima, d).multiply(new T.Quaternion().setFromAxisAngle(cima, Math.PI / 2 - t)); o.scale.set(1, c, 1); o.updateMatrix(); m.setMatrixAt(i >> 1, o.matrix); }
  a.frustumCulled = b.frustumCulled = false; por(new T.CylinderGeometry(.44, .68, .24, 40), mat('#eef0fa', { roughness: .3 }), x, .12, z).parent.add(a, b); por(new T.CylinderGeometry(.86, .38, 1.1, 40), mat('#0c1238', { side: T.DoubleSide }), x, .77, z);
  const t = tela(512, 160), p = por(new T.PlaneGeometry(1.42, .44), new T.MeshBasicMaterial({ map: t, toneMapped: false }), x, .84, z + .93); p.rotation.x = .42;
  return s => { const q = t.g; q.fillStyle = '#05060f'; q.fillRect(0, 0, 512, 160); q.fillStyle = COR.lima; q.fillRect(0, 148, 512, 12); q.fillStyle = '#fff'; q.font = '800 84px ' + FONTE; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(s, 256, 80, 470); t.needsUpdate = true; };
}
