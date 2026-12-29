// All sound is made here from oscillators and noise. The tunes are written for this game.
const TUNES = [
  { n: 'ગરબો', bpm: 126, root: 262, w: 'triangle', m: [7, null, 7, 9, 7, 5, 4, null, 5, null, 5, 7, 5, 4, 2, null, 4, null, 4, 5, 4, 2, 0, null, 2, 4, 5, 4, 2, null, 0, null], d: 'D.tkD.t.D.tkD.kk' },
  { n: 'ઢોલ', bpm: 142, root: 233, w: 'square', m: [0, null, 3, 5, null, 5, 7, null, 7, null, 10, 7, 5, null, 3, null, 0, null, 3, 5, null, 5, 3, null, 0, null, -2, 0, null, null, null, null], d: 'DkDtDkDtDDktDktt' },
  { n: 'શરણાઈ', bpm: 98, root: 294, w: 'sawtooth', m: [0, null, 4, null, 7, null, 6, 7, 9, null, 7, 6, 4, null, null, null, 7, null, 9, 11, 12, null, 11, 9, 7, 6, 4, 2, 0, null, null, null], d: 'D..t..k.D.t.kkt.' },
  { n: 'ધમાલ', bpm: 132, root: 247, w: 'triangle', m: [12, 7, 9, 7, 5, 7, 9, null, 10, 5, 7, 5, 3, 5, 7, null, 12, 7, 9, 7, 14, 12, 10, 9, 7, null, 5, null, 7, null, null, null], d: 'D.ttD.k.D.ttDkDk' },
];
export class Sound {
  song = 0; off = false; beat = 0; next_ = 0; ctx = null; get name() { return TUNES[this.song].n; }
  start() {
    if (this.ctx) { this.ctx.resume(); return; } try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; } const c = this.ctx; c.resume();
    this.out = c.createGain(); this.out.gain.value = this.off ? 0 : 1; const lim = c.createDynamicsCompressor(); this.out.connect(lim); lim.connect(c.destination); this.music = c.createGain(); this.music.gain.value = .5; this.music.connect(this.out);
    const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.noise = b;
    const strip = (type, f, q) => { const s = c.createBufferSource(); s.buffer = b; s.loop = true; const k = c.createBiquadFilter(); k.type = type; k.frequency.value = f; k.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(k); k.connect(g); g.connect(this.out); s.start(0, Math.random()); return { k, g }; };
    this.air = strip('bandpass', 420, .7); this.whirr = strip('bandpass', 1500, 2.5); this.paper = strip('bandpass', 2300, .9); const lfo = c.createOscillator(), dep = c.createGain(); lfo.type = 'square'; lfo.frequency.value = 20; dep.gain.value = 0; lfo.connect(dep); dep.connect(this.whirr.g.gain); lfo.start(); this.lfo = lfo; this.dep = dep; this.next_ = c.currentTime + .1;
  }
  tone(f, t, len, type, v, f2) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + len); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(g); g.connect(this.music); o.start(t); o.stop(t + len + .02); }
  hit(t, len, f, v, to = this.music) { const c = this.ctx, s = c.createBufferSource(), k = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; k.type = 'bandpass'; k.frequency.value = f; k.Q.value = 1.2; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); s.connect(k); k.connect(g); g.connect(to); s.start(t, Math.random()); s.stop(t + len); }
  cheer(v) { // a crowd: many voices sliding up, over a roar
    const c = this.ctx; if (!c) return; const t = c.currentTime; for (const [f, g, d] of [[900, .5, 0], [1700, .35, .05], [600, .4, .12]]) { const s = c.createBufferSource(), k = c.createBiquadFilter(), a = c.createGain(); s.buffer = this.noise; s.loop = true; k.type = 'bandpass'; k.frequency.value = f; k.Q.value = 1.1; a.gain.setValueAtTime(.0001, t + d); a.gain.linearRampToValueAtTime(g * v * .5, t + d + .18); a.gain.exponentialRampToValueAtTime(.0008, t + d + 2.3); s.connect(k); k.connect(a); a.connect(this.out); s.start(t + d, Math.random()); s.stop(t + d + 2.4); }
    for (let i = 0; i < 12; i++) { const o = c.createOscillator(), k = c.createBiquadFilter(), a = c.createGain(), at = t + Math.random() * .5, f = 210 + Math.random() * 330; o.type = 'sawtooth'; o.frequency.setValueAtTime(f, at); o.frequency.linearRampToValueAtTime(f * 1.45, at + .3); o.frequency.linearRampToValueAtTime(f * 1.1, at + 1.1); k.type = 'bandpass'; k.frequency.value = 850 + Math.random() * 900; k.Q.value = 3; a.gain.setValueAtTime(.0001, at); a.gain.linearRampToValueAtTime(.1 * v, at + .1); a.gain.exponentialRampToValueAtTime(.0008, at + 1.2); o.connect(k); k.connect(a); a.connect(this.out); o.start(at); o.stop(at + 1.25); }
    for (let i = 0; i < 9; i++) this.tone(i % 3 ? 190 : 125, t + i * .11, .14, 'sine', .5 * v, 55); for (let i = 0; i < 3; i++) this.tone(540, t + .1 + i * .24, .2, 'sawtooth', .09 * v, 640);
  }
  chime() { if (this.ctx) [660, 880, 1320].forEach((f, i) => this.tone(f, this.ctx.currentTime + i * .09, .3, 'triangle', .3)); }
  zing() { if (this.ctx) { this.tone(1900, this.ctx.currentTime, .3, 'triangle', .16, 2700); this.hit(this.ctx.currentTime, .25, 3800, .25, this.out); } }
  tick() { if (this.ctx) this.tone(980, this.ctx.currentTime, .09, 'square', .1); }
  boom() { if (this.ctx) { this.tone(110, this.ctx.currentTime, .5, 'sine', .2, 38); this.hit(this.ctx.currentTime + .05, .5, 1500, .06, this.out); } }
  quiet() { if (this.ctx) for (const g of [this.paper.g.gain, this.air.g.gain, this.whirr.g.gain, this.dep.gain]) g.setTargetAtTime(0, this.ctx.currentTime, .2); }
  play(k, dt, fight) { // called every frame: wind, firki, and the next notes
    const c = this.ctx; if (!c) return; const t = c.currentTime, turn = Math.min(1, Math.abs(k.rate) / 70);
    this.air.g.gain.setTargetAtTime(.05 + k.wind * .10 + k.ten * .04, t, .3); this.air.k.frequency.setTargetAtTime(280 + k.wind * 480 + k.ten * 220, t, .3);
    this.whirr.g.gain.setTargetAtTime(turn * .16, t, .05); this.dep.gain.setTargetAtTime(turn * .15, t, .05); this.lfo.frequency.setTargetAtTime(14 + turn * 46, t, .06); this.whirr.k.frequency.setTargetAtTime(1100 + turn * 1500, t, .06);
    const speed = Math.min(1, Math.hypot(k.va || 0, k.ve || 0) / 32); this.paper.g.gain.setTargetAtTime((speed * .13 + (k.puff || 0) * .05) * (.35 + .65 * Math.abs(Math.sin(t * (16 + speed * 22)))) * Math.min(1, 160 / (k.L || 100) + .25), t, .012); // the paper of the kite rattles as it darts
    if ((this.life = (this.life ?? 2) - dt) < 0) { this.life = 1.6 + Math.random() * 3.6; this.terrace(t + .02); } // the other terraces
    if (fight && Math.random() < dt * 14) this.hit(t, .05, 3000 + Math.random() * 2600, .1 + k.q * .12, this.out); // dor rubbing on dor
    const s = TUNES[this.song], q = 30 / s.bpm / 1; if (this.next_ < t) this.next_ = t + .03;
    while (this.next_ < t + .16) {
      const i = this.beat++, at = this.next_, n = s.m[i % 32], h = s.d[i % 16]; this.next_ += q; const soft = s.w === 'triangle' ? .2 : .07;
      if (n !== null) { const f = s.root * 2 ** (n / 12); this.tone(f, at, q * 1.7, s.w, soft); this.tone(f * 2.003, at, q * 1.2, 'sine', .05); }
      if (i % 16 === 0) { this.tone(s.root / 2, at, q * 15, 'sine', .07); this.tone(s.root * .75, at, q * 15, 'sine', .05); }
      if (h === 'D') { this.tone(150, at, .22, 'sine', .55, 52); this.hit(at, .03, 900, .12); } if (h === 't') this.hit(at, .07, 2400, .22); if (h === 'k') { this.tone(340, at, .06, 'triangle', .16, 210); this.hit(at, .04, 3600, .12); }
    }
  }
  terrace(t) { // far away: a paper horn, a whistle, a drum on a roof, or people shouting
    const c = this.ctx, g = c.createGain(), k = c.createBiquadFilter(), pan = c.createStereoPanner ? c.createStereoPanner() : c.createGain(), keep = this.music; k.type = 'lowpass'; k.frequency.value = 1700; g.gain.value = .22 + Math.random() * .3; if (pan.pan) pan.pan.value = Math.random() * 1.8 - .9; g.connect(k); k.connect(pan); pan.connect(this.out); this.music = g; const x = Math.random();
    if (x < .4) { const f = 330 + Math.random() * 190, n = 1 + (Math.random() * 3 | 0); for (let i = 0; i < n; i++) { this.tone(f, t + i * .27, i === n - 1 ? .6 : .2, 'sawtooth', .2, f * 1.07); this.tone(f * 1.51, t + i * .27, .2, 'square', .05, f * 1.6); } }
    else if (x < .58) { this.tone(1500, t, .16, 'sine', .3, 2300); this.tone(1700, t + .22, .4, 'sine', .3, 1250); }
    else if (x < .8) { for (let i = 0; i < 8; i++) { this.tone(i % 3 ? 210 : 130, t + i * .15, .16, 'sine', .55, 60); this.hit(t + i * .15, .05, 1900, i % 2 ? .22 : .1, g); } }
    this.music = keep; if (x >= .8) this.cheer(.13);
  }
  draw(ten) { if (this.ctx) { const t = this.ctx.currentTime; this.hit(t, .13, 1500 + ten * 900, .3, this.out); this.tone(150 + ten * 60, t, .1, 'sine', .07, 90); } } // one stroke of the string through the fingers
  twang() { if (this.ctx) { const t = this.ctx.currentTime; this.tone(210, t, .35, 'triangle', .16, 150); this.tone(633, t, .16, 'sine', .07, 560); } } // the dor snaps tight
  flap() { if (this.ctx) for (let i = 0; i < 4; i++) this.hit(this.ctx.currentTime + i * .045, .05, 1300 - i * 160, .5, this.out); }
  next() { this.song = (this.song + 1) % TUNES.length; this.beat = 0; return this.name; }
  mute() { this.off = !this.off; if (this.ctx) this.out.gain.setTargetAtTime(this.off ? 0 : 1, this.ctx.currentTime, .03); return this.off; }
  sleep(h) { if (this.ctx) h ? this.ctx.suspend() : this.ctx.resume(); }
}
