/* Sons feitos na hora, sem arquivos. */
export const som = {
  on: true, c: null,
  ligar() { this.c ??= new AudioContext(); if (this.c.state === 'suspended') this.c.resume(); },
  ruido(t, d, freq, vol, ataque = .005) { if (!this.on || !this.c) return; const c = this.c, n = c.sampleRate * d | 0, b = c.createBuffer(1, n, c.sampleRate), v = b.getChannelData(0); for (let i = 0; i < n; i++) v[i] = Math.random() * 2 - 1; const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), q = c.currentTime + t; s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = .6; g.gain.setValueAtTime(.0001, q); g.gain.exponentialRampToValueAtTime(vol, q + ataque); g.gain.exponentialRampToValueAtTime(.0001, q + d); s.connect(f).connect(g).connect(c.destination); s.start(q); },
  rufo(d) { for (let t = 0; t < d; t += .045) this.ruido(t, .06, 260, .1 + .25 * t / d); },
  batida() { this.ruido(0, .9, 4500, .35); if (!this.on || !this.c) return; const c = this.c; for (const f of [262, 330, 392, 523]) { const o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.value = f; g.gain.setValueAtTime(.06, c.currentTime); g.gain.exponentialRampToValueAtTime(.0001, c.currentTime + .9); o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + .9); } },
  torcida() { this.ruido(.05, 2.4, 900, .3, .4); this.ruido(.05, 2.4, 1700, .16, .5); },
};
