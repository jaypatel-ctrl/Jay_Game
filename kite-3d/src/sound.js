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
    this.air = strip('bandpass', 420, .7); this.whirr = strip('bandpass', 1500, 2.5); const lfo = c.createOscillator(), dep = c.createGain(); lfo.type = 'square'; lfo.frequency.value = 20; dep.gain.value = 0; lfo.connect(dep); dep.connect(this.whirr.g.gain); lfo.start(); this.lfo = lfo; this.dep = dep; this.next_ = c.currentTime + .1;
  }
  tone(f, t, len, type, v, f2) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + len); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(g); g.connect(this.music); o.start(t); o.stop(t + len + .02); }
  hit(t, len, f, v, to = this.music) { const c = this.ctx, s = c.createBufferSource(), k = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; k.type = 'bandpass'; k.frequency.value = f; k.Q.value = 1.2; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); s.connect(k); k.connect(g); g.connect(to); s.start(t, Math.random()); s.stop(t + len); }
  play(k, dt) { // called every frame: wind, firki, and the next notes
    const c = this.ctx; if (!c) return; const t = c.currentTime, turn = Math.min(1, Math.abs(k.rate) / 70);
    this.air.g.gain.setTargetAtTime(.05 + k.wind * .10 + k.ten * .04, t, .3); this.air.k.frequency.setTargetAtTime(280 + k.wind * 480 + k.ten * 220, t, .3);
    this.whirr.g.gain.setTargetAtTime(turn * .16, t, .05); this.dep.gain.setTargetAtTime(turn * .15, t, .05); this.lfo.frequency.setTargetAtTime(14 + turn * 46, t, .06); this.whirr.k.frequency.setTargetAtTime(1100 + turn * 1500, t, .06);
    const s = TUNES[this.song], q = 30 / s.bpm / 1; if (this.next_ < t) this.next_ = t + .03;
    while (this.next_ < t + .16) {
      const i = this.beat++, at = this.next_, n = s.m[i % 32], h = s.d[i % 16]; this.next_ += q; const soft = s.w === 'triangle' ? .2 : .07;
      if (n !== null) { const f = s.root * 2 ** (n / 12); this.tone(f, at, q * 1.7, s.w, soft); this.tone(f * 2.003, at, q * 1.2, 'sine', .05); }
      if (i % 16 === 0) { this.tone(s.root / 2, at, q * 15, 'sine', .07); this.tone(s.root * .75, at, q * 15, 'sine', .05); }
      if (h === 'D') { this.tone(150, at, .22, 'sine', .55, 52); this.hit(at, .03, 900, .12); } if (h === 't') this.hit(at, .07, 2400, .22); if (h === 'k') { this.tone(340, at, .06, 'triangle', .16, 210); this.hit(at, .04, 3600, .12); }
    }
  }
  flap() { if (this.ctx) for (let i = 0; i < 4; i++) this.hit(this.ctx.currentTime + i * .045, .05, 1300 - i * 160, .5, this.out); }
  next() { this.song = (this.song + 1) % TUNES.length; this.beat = 0; return this.name; }
  mute() { this.off = !this.off; if (this.ctx) this.out.gain.setTargetAtTime(this.off ? 0 : 1, this.ctx.currentTime, .03); return this.off; }
  sleep(h) { if (this.ctx) h ? this.ctx.suspend() : this.ctx.resume(); }
}
