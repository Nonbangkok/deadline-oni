import { SET } from '../core/prefs.js';
import { BEAT } from '../weapons/common.js';

// ======================= sound (Web Audio, nothing to download) =======================
export const SFX = (() => {
  let ctx = null, master = null, out = null, mgain = null, noiseBuf = null, muted = false, eng = null, mus = null;
  try { muted = localStorage.getItem('deadline-oni-mute') === '1'; } catch {}
  const VOL = 0.55, MVOL = 0.42;
  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      try { ctx = new AC(); } catch { return null; }
      out = ctx.createGain(); out.gain.value = muted ? 0 : 1; out.connect(ctx.destination);
      master = ctx.createGain(); master.gain.value = VOL * +SET.sfx; master.connect(out);
      mgain = ctx.createGain(); mgain.gain.value = MVOL * +SET.music; mgain.connect(out);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }
  const env = (g, t, a, peak, dec) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); };
  function tone(type, f0, f1, dur, peak, delay = 0) {
    const c = ensure(); if (!c || muted) return;
    const t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    env(g, t, 0.004, peak, dur); o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(dur, peak, ftype, f0, f1, q = 1, delay = 0) {
    const c = ensure(); if (!c || muted) return;
    const t = c.currentTime + delay, src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    src.buffer = noiseBuf; f.type = ftype; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    env(g, t, 0.005, peak, dur); src.connect(f).connect(g).connect(master); src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.05);
  }
  const RUNE = [523, 659, 784, 1047];
  const hz = (semi) => 110 * Math.pow(2, semi / 12);
  const MINOR_PROG = [0, 8, 3, 10], MAJOR_PROG = [0, 7, 9, 5], PENTA = [0, 3, 5, 7, 10, 12, 15];
  const BASS = [0, -1, 12, 0, -1, 0, 12, -1, 0, -1, 12, 0, -1, 7, 12, -1];
  function seeded(n) { let x = (n * 7919) % 233280; return () => (x = (x * 9301 + 49297) % 233280) / 233280; }
  function mNote(type, f, t, dur, peak, f1) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(mgain); o.start(t); o.stop(t + dur + 0.03);
  }
  function mNoise(t, dur, peak, ftype, freq, q = 1) {
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = noiseBuf; f.type = ftype; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(mgain); src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.03);
  }
  function playStep(t, i) {
    const m = mus, st = i % 16, bar = Math.floor(i / 16) % 4;
    if (m.track === 'menu') {
      const ch = m.root + MAJOR_PROG[bar], arp = [0, 4, 7, 12, 16, 12, 7, 4];
      if (st % 2 === 0) mNote('triangle', hz(ch + 12 + arp[(st / 2) % 8]), t, 0.24, 0.07);
      if (st === 0 || st === 8) { mNote('sine', hz(ch - 12), t, 0.95, 0.2); mNote('triangle', hz(ch + 4), t, 0.9, 0.025); }
      if (st === 4 || st === 12) mNoise(t, 0.04, 0.03, 'highpass', 7000);
      return;
    }
    const lv = m.level + (m.ult ? 1 : 0), ch = m.root + MINOR_PROG[bar];
    if (st % 4 === 0) mNote('sine', 160, t, 0.22, 0.6, 38);
    if (lv >= 2 && (st === 10 || st === 14)) mNote('sine', 150, t, 0.15, 0.32, 40);
    if (st === 4 || st === 12) { mNoise(t, 0.16, 0.2, 'bandpass', 1900, 0.9); mNote('triangle', 220, t, 0.06, 0.06, 120); }
    if (lv >= 2 || st % 2 === 0) mNoise(t, 0.035, st % 4 === 2 ? 0.07 : 0.035, 'highpass', 8000);
    if (BASS[st] >= 0) { mNote('triangle', hz(ch - 12 + BASS[st]), t, 0.18, 0.2); mNote('square', hz(ch - 12 + BASS[st]), t, 0.1, 0.03); }
    if (lv >= 2 && m.mel[st] != null) mNote('square', hz(ch + 12 + m.mel[st]), t, 0.17, 0.04);
    if (st === 0 && bar % 2 === 0) mNote('sawtooth', hz(ch + 12), t, BEAT * 3.6, 0.018);
    if (m.ult && st % 2 === 1) mNote('sawtooth', hz(ch + 24 + [0, 7, 12, 15][(st >> 1) % 4]), t, 0.11, 0.03);
  }
  function musTick() {
    if (!mus || !ctx) return;
    // after the tab was hidden, skip ahead on the same grid instead of playing a pile of late notes
    if (mus.next < ctx.currentTime - 0.1) { const k = Math.ceil((ctx.currentTime - mus.next) / mus.step); mus.n += k; mus.next += k * mus.step; }
    while (mus.next < ctx.currentTime + 0.15) { if (!muted && +SET.music > 0) playStep(mus.next, mus.n); mus.n++; mus.next += mus.step; }
  }
  return {
    unlock: ensure,
    get muted() { return muted; },
    setMuted(m) { muted = m; if (out) out.gain.value = m ? 0 : 1; if (m) this.engineStop(); try { localStorage.setItem('deadline-oni-mute', m ? '1' : '0'); } catch {} },
    setVol() { if (master) master.gain.value = VOL * +SET.sfx; if (mgain) mgain.gain.value = MVOL * +SET.music; },
    // ---- music: a little step sequencer; in a fight the kick lands on the punch beat
    get musicOn() { return !!mus; },
    musicPlay(track, seed = 0, level = 1) {
      const c = ensure(); if (!c) return;
      if (mus && mus.track === track && mus.seed === seed) { mus.level = level; return; }
      this.musicStop();
      const r = seeded(seed + 1), step = track === 'menu' ? 0.25 : BEAT / 4;
      const mel = Array.from({ length: 16 }, (_, i) => (i === 0 || r() < 0.42) ? PENTA[Math.floor(r() * PENTA.length)] : null);
      const t0 = c.currentTime + 0.06;
      mus = { track, seed, level, ult: false, step, n: 0, next: t0, t0, root: [0, 3, -2, 5, 2, -4, 7][seed % 7], mel, timer: setInterval(musTick, 40) };
      musTick();
    },
    musicStop() { if (mus) { clearInterval(mus.timer); mus = null; } },
    musicLevel(l) { if (mus) mus.level = l; },
    musicUlt(on) { if (mus) mus.ult = on; },
    musicBeat() { return mus && mus.track === 'fight' && ctx ? ctx.currentTime - mus.t0 : null; },
    punch(crit) {
      tone('sine', 180, 42, 0.17, 0.9); noise(0.06, 0.45, 'lowpass', 2600, 500, 0.8);
      if (crit) { tone('square', 95, 38, 0.24, 0.22); noise(0.2, 0.5, 'bandpass', 2000, 260, 1.4, 0.01); tone('sine', 60, 30, 0.35, 0.6, 0.02); }
    },
    miss() { noise(0.18, 0.25, 'bandpass', 1800, 4000, 3); },
    slash(power) {
      noise(0.16 + 0.14 * power, 0.35 + 0.3 * power, 'bandpass', 6500, 600, 2.4);
      if (power > 0.55) { tone('triangle', 2700, 2450, 0.45, 0.12, 0.06); tone('sine', 4100, 3900, 0.38, 0.07, 0.06); noise(0.05, 0.35, 'highpass', 4000, 4000, 0.7, 0.06); }
    },
    charge() { noise(0.12, 0.12, 'bandpass', 900, 1800, 3); },
    // magic: each rune is a bell note rising up the chord; a right code arpeggiates and zaps, a wrong one buzzes
    rune(i) { const f = RUNE[Math.min(3, i)]; tone('sine', f, f, 0.32, 0.22); tone('triangle', f * 2, f * 2, 0.18, 0.06); },
    spell() {
      [1047, 1319, 1568, 2093].forEach((f, i) => tone('sine', f, f, 0.22, 0.16, i * 0.05));
      tone('sawtooth', 1800, 90, 0.32, 0.16, 0.2); noise(0.3, 0.4, 'highpass', 5000, 1200, 0.9, 0.2); tone('sine', 140, 50, 0.4, 0.6, 0.22);
    },
    fizzle() { tone('square', 160, 120, 0.28, 0.16); tone('square', 120, 90, 0.2, 0.12, 0.14); },
    // overdrive: an engine that climbs with the needle, then a backfire boom at the redline
    engineStart() {
      const c = ensure(); if (!c || muted || eng) return;
      const o1 = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
      o1.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.Q.value = 4;
      o1.frequency.value = 55; o2.frequency.value = 27.5; f.frequency.value = 300; g.gain.value = 0.0001;
      g.gain.exponentialRampToValueAtTime(0.16, c.currentTime + 0.08);
      o1.connect(f); o2.connect(f); f.connect(g).connect(master); o1.start(); o2.start();
      eng = { o1, o2, f, g };
    },
    engineSet(v) {
      if (!eng) return; const t = ctx.currentTime, hz = 55 + v * 95;
      eng.o1.frequency.setTargetAtTime(hz, t, 0.05); eng.o2.frequency.setTargetAtTime(hz / 2, t, 0.05);
      eng.f.frequency.setTargetAtTime(300 + v * 1400, t, 0.05);
    },
    engineStop() {
      if (!eng) return; const e = eng; eng = null; const t = ctx.currentTime;
      e.g.gain.cancelScheduledValues(t); e.g.gain.setValueAtTime(Math.max(0.0001, e.g.gain.value), t); e.g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
      e.o1.stop(t + 0.2); e.o2.stop(t + 0.2);
    },
    rev(v) { tone('sawtooth', 70 + v * 90, 90 + v * 110, 0.08, 0.12); },
    boom() {
      tone('sine', 120, 28, 0.7, 1); noise(0.6, 0.8, 'lowpass', 1800, 80, 0.7);
      [0.08, 0.17, 0.27].forEach((d) => noise(0.06, 0.4, 'bandpass', 2400, 900, 2, d));
    },
    alarm(high) { tone('square', high ? 990 : 780, high ? 990 : 780, 0.1, 0.13); tone('square', high ? 740 : 590, high ? 740 : 590, 0.1, 0.13, 0.13); },
    hurt() { tone('sine', 120, 34, 0.38, 0.95); noise(0.3, 0.55, 'lowpass', 1000, 120, 0.8); },
    block() { tone('triangle', 1500, 1250, 0.3, 0.22); tone('square', 520, 480, 0.08, 0.12); noise(0.06, 0.4, 'highpass', 3200, 3200, 0.7); },
    clank() { tone('square', 300, 260, 0.1, 0.12); noise(0.05, 0.3, 'highpass', 2500, 2500, 0.7); },
    coin() { tone('square', 988, 988, 0.07, 0.1); tone('square', 1319, 1319, 0.2, 0.1, 0.07); },
    nope() { tone('square', 220, 180, 0.16, 0.12); },
    ultCharge() { tone('sawtooth', 70, 520, 1.15, 0.14); noise(1.15, 0.3, 'bandpass', 300, 3200, 2); },
    gun() { noise(0.05, 0.32, 'bandpass', 2400, 900, 1.2); tone('square', 150, 70, 0.05, 0.07); },
    bow(t) { tone('triangle', 700 + t * 350, 260, 0.2, 0.18); noise(0.12, 0.2, 'highpass', 3000, 6000, 0.7); if (t === 2) tone('sine', 1760, 1760, 0.3, 0.1, 0.08); },
    freeze() { [1320, 1760, 2093, 2637].forEach((f, i) => tone('sine', f, f * 1.01, 0.5, 0.09, i * 0.06)); noise(0.4, 0.14, 'highpass', 5000, 8000, 0.5); },
    note(f) { tone('triangle', f, f, 0.3, 0.2); tone('sine', f * 2, f * 2, 0.2, 0.05); },
    tick(i) { const f = 330 + i * 30; tone('square', f, f, 0.05, 0.07); },
    unlock() { [784, 988, 1175, 1568].forEach((f, i) => tone('triangle', f, f, 0.18, 0.14, i * 0.06)); },
    thud() { tone('sine', 95, 30, 0.42, 0.85); noise(0.28, 0.4, 'lowpass', 700, 80, 0.8); },
    fanfare(big) {
      [523, 659, 784, 1047].forEach((f, i) => { tone('square', f, f, 0.13, 0.07, i * 0.08); tone('triangle', f, f, 0.16, 0.12, i * 0.08); });
      const end = big ? 0.75 : 0.45;
      tone('square', 1319, 1319, end, 0.07, 0.34); tone('triangle', 1568, 1568, end, 0.12, 0.34); tone('sine', 262, 262, end, 0.2, 0.34);
    },
  };
})();
addEventListener('pointerdown', () => SFX.unlock(), { capture: true });
addEventListener('keydown', () => SFX.unlock(), { capture: true });
