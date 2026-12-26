// Every sound is made here: a small waltz for two motifs, and the noises the puppets make.
import { rng } from './art.js';
let noiseB, irB;
const noise = c => { if (noiseB?.sampleRate === c.sampleRate) return noiseB; const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0), r = rng(3); for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1; return noiseB = b; };
const room = c => { if (irB?.sampleRate === c.sampleRate) return irB; const n = c.sampleRate * 1.5 | 0, b = c.createBuffer(2, n, c.sampleRate), r = rng(8); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let lp = 0; for (let i = 0; i < n; i++) { lp += ((r() * 2 - 1) - lp) * .35; d[i] = lp * Math.exp(-i / n * 6.5); } } return irB = b; };
export function score(ctx, t0, q, from = 0) {
  const out = ctx.createDynamicsCompressor(); out.threshold.value = -16; out.ratio.value = 4; const master = ctx.createGain(); master.gain.value = 2.6; const wet = ctx.createConvolver(), wg = ctx.createGain(); wet.buffer = room(ctx); wg.gain.value = .55; wet.connect(wg).connect(master); const lim = ctx.createWaveShaper(), cu = new Float32Array(4097); for (let i = 0; i < 4097; i++) { const x = (i / 2048 - 1) * 2, a = Math.abs(x); cu[i] = Math.sign(x) * (a < .6 ? a : .6 + .26 * Math.tanh((a - .6) / .26)); } lim.curve = cu; const half = ctx.createGain(); half.gain.value = .5; master.connect(out).connect(half).connect(lim).connect(ctx.destination); // soft ceiling, never clips
  const at = t => t0 + t - from, ok = t => t >= from - .001, bus = (pan = 0, send = .3) => { const p = ctx.createStereoPanner(), s = ctx.createGain(); p.pan.value = pan; s.gain.value = send; p.connect(master); p.connect(s).connect(wet); return p; };
  const F = n => 440 * 2 ** ((n - 69) / 12);
  const note = (t, n, v = .2, len = 1.1, pan = 0) => { if (!ok(t)) return; const T = at(t), b = bus(pan, .4), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(2600, T); f.frequency.exponentialRampToValueAtTime(500, T + len * .7); f.connect(b); for (const [m, g, ty] of [[1, 1, 'triangle'], [2, .28, 'sine'], [3.01, .1, 'sine']]) { const o = ctx.createOscillator(), a = ctx.createGain(); o.type = ty; o.frequency.value = F(n) * m; a.gain.setValueAtTime(0, T); a.gain.linearRampToValueAtTime(v * g, T + .007); a.gain.exponentialRampToValueAtTime(.0006, T + len / Math.sqrt(m)); o.connect(a).connect(f); o.start(T); o.stop(T + len + .05); } };
  const hiss = (t, len, f0, f1, v, { type = 'bandpass', Q = 1, pan = 0, attack = .01, send = .25 } = {}) => { if (!ok(t)) return; const T = at(t), s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise(ctx); s.loop = true; f.type = type; f.Q.value = Q; f.frequency.setValueAtTime(f0, T); f.frequency.exponentialRampToValueAtTime(f1, T + len); g.gain.setValueAtTime(.0001, T); g.gain.linearRampToValueAtTime(v, T + attack); g.gain.exponentialRampToValueAtTime(.0004, T + len); s.connect(f).connect(g).connect(bus(pan, send)); s.start(T, (t * 7.3) % 1.5); s.stop(T + len + .02); };
  const tone = (t, len, f0, f1, v, { type = 'sine', pan = 0, send = .2 } = {}) => { if (!ok(t)) return; const T = at(t), o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f0, T); o.frequency.exponentialRampToValueAtTime(f1, T + len); g.gain.setValueAtTime(.0001, T); g.gain.linearRampToValueAtTime(v, T + Math.min(.012, len / 4)); g.gain.exponentialRampToValueAtTime(.0005, T + len); o.connect(g).connect(bus(pan, send)); o.start(T); o.stop(T + len + .02); };
  const thump = (t, v = .5, pan = 0) => { tone(t, .24, 120, 42, v, { pan }); hiss(t, .1, 700, 200, v * .5, { type: 'lowpass', pan }); };
  const step = (t, v = .09, pan = 0) => { hiss(t, .06, 900, 300, v, { pan, Q: .8 }); tone(t, .05, 170, 90, v * .7, { pan }); };
  const boing = (t, v = .14, pan = 0, f = 220) => tone(t, .28, f, f * 2.3, v, { type: 'triangle', pan });

  // --- music. A's tune climbs, B's falls; at the end they are played together and fit.
  const key = { pear: 65, bench: 63, umbrella: 62, moon: 61, train: 60, hole: 67 }[q.scene], minor = ['umbrella', 'moon', 'train'].includes(q.scene), sc = minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11], d = i => key + 12 * Math.floor(i / 7) + sc[((i % 7) + 7) % 7];
  const r = rng(q.seed), v = r() * 3 | 0, up = [[0, 2, 4, 7, 4], [0, 4, 2, 5, 7], [2, 4, 7, 6, 4]][v], dn = [[7, 5, 4, 2, 4], [9, 7, 4, 5, 2], [7, 6, 4, 2, 0]][r() * 3 | 0], B = .37;
  note(.12, d(0) - 12, .16, 1.6); note(.5, d(4), .14, 1.4, -.2); note(.87, d(7), .12, 1.3, .2);
  up.forEach((n, i) => note(q.T1 + .06 + i * B, d(n), .17, 1, -.28)); [0, 3].forEach(i => note(q.T1 + .06 + i * B, d(0) - 24, .17, 1.2)); [1, 2, 4].forEach(i => note(q.T1 + .06 + i * B, d(2) - 12, .06, .5));
  dn.forEach((n, i) => note(q.T2 + .06 + i * B, d(n) + 0, .16, 1, .28)); [0, 3].forEach(i => note(q.T2 + .06 + i * B, d(i ? 4 : 5) - 24, .17, 1.2)); [1, 2, 4].forEach(i => note(q.T2 + .06 + i * B, d(i === 4 ? 1 : 0) - 12, .06, .5));
  note(q.T3 + .08, d(1) - 12, .11, 1.8); note(q.T3 + .08, d(5) - 12, .08, 1.8); note(q.T3 + 1.62, d(6) - 12, .09, .9);
  up.forEach((n, i) => { note(q.T4 + .08 + i * B, d(n), .15, 1.2, -.3); note(q.T4 + .08 + i * B + B / 2, d(dn[i]) + 12, .075, 1, .3); }); [0, 3].forEach(i => note(q.T4 + .08 + i * B, d(i ? 4 : 3) - 24, .17, 1.3));
  [[0, -24, .2], [4, -12, .11], [2, 0, .11], [7, 0, .11], [9, 0, .06]].forEach(([n, o, a], i) => note(9.38 + i * .05, d(n) + o, a, .62 + i * .02, (i - 2) * .15));

  // --- noises
  const act = (n, t, D, hit, pan, legs, quick) => { const H = hit;
    if (n === 'runs in') { for (let x = quick ? .1 : 0; x < H - t; x += .105) step(t + x, .05 + .07 * x / (H - t), pan * (1 - x)); hiss(H - .06, .34, 2600, 700, .16, { pan, Q: 2 }); }
    if (n === 'trips') { if (!quick) for (let x = .05; x < D * .38; x += .17) step(t + x, .07, pan); boing(t + D * .4, .1, pan, 330); tone(t + D * .43, D * .16, 900, 260, .07, { pan }); thump(H, .62, pan); boing(t + D * .85, .1, pan, 180); }
    if (n === 'bows') { if (!quick) for (let x = 0; x < D * .4; x += .2) step(t + x, .06, pan); tone(H - .28, .4, 260, 130, .05, { type: 'triangle', pan }); if (pan > 0 || quick) { tone(H, .16, 720, 560, .16, { type: 'triangle' }); thump(H, .16); } }
    if (n === 'steals') { if (!quick) for (let i = 0; i < 5; i++) note(t + i * D * .112, d(i % 2 ? 1 : 0) - 12, .07, .14, pan); hiss(H - .05, .16, 900, 4200, .16, { pan }); [0, .13, .3].forEach((x, i) => tone(t + D * .8 + x, .12, [1180, 1320, 1050][i], [1200, 1300, 1040][i], .03, { pan })); }
    if (n === 'flies') { for (let x = 0; x < H - t; x += .15) hiss(t + x, .13, 420, 900, .12, { pan: pan * (1 - x), Q: 1.4, attack: .05 }); thump(H, .2, pan); }
    if (n === 'dances') { for (let x = 0; x < D * .95; x += .24) (x / .24 | 0) % 2 ? hiss(t + x, .05, 5200, 4200, .05, { pan }) : step(t + x, .1, pan); }
    if (n === 'hides') { tone(t + D * .1, .2, 300, 420, .05, { pan }); tone(t + D * .43, .12, 420, 240, .05, { pan }); tone(H - .07, .13, 180, 760, .22, { pan }); hiss(H - .06, .08, 1500, 3000, .12, { pan }); thump(t + D * .8, .28, pan); }
    if (n === 'sneezes') { hiss(H - D * .32, D * .13, 700, 1500, .06, { pan, attack: .15, Q: 3 }); hiss(H - D * .16, D * .13, 900, 2100, .09, { pan, attack: .14, Q: 3 }); hiss(H - .01, .36, 5200, 900, .5, { pan, Q: .6 }); tone(H, .2, 420, 150, .16, { type: 'sawtooth', pan }); }
  };
  act(q.a, q.T1, q.T2 - q.T1, q.hitA, -.35); act(q.b, q.T2, q.T3 - q.T2, q.hitB, .35);
  const re = { 'runs in': () => hiss(q.hitB, .4, 500, 1400, .1, { pan: -.4 }), hides: () => boing(q.hitB + .02, .13, -.4, 260), sneezes: () => { tone(q.hitB, .34, 300, 900, .07, { pan: -.5 }); thump(q.hitB + .36, .34, -.5); }, steals: () => boing(q.hitB + .3, .1, -.4, 300), trips: () => boing(q.hitB + .02, .07, -.4, 240), flies: () => boing(q.hitB + .32, .06, -.4, 200) }[q.b]; re?.();
  const MIN = { 'runs in': 0, trips: .3, bows: .32, steals: .5, flies: 0, dances: .1, hides: 0, sneezes: .34 }, HU = { 'runs in': .66, trips: .6, bows: .62, steals: .68, flies: .78, dances: .55, hides: .62, sneezes: .72 }, late = q.scene === 'train' ? .48 : 0;
  const mini = (n, s0, pan) => { const L = 1.45 - late, D = L / (1 - MIN[n]), st = q.T4 + s0 - MIN[n] * D; act(n, st, D, st + HU[n] * D, pan, 0, true); }; const vol = master; void vol; mini(q.b, late, -.3); mini(q.a, late + q.off, .3);
  const T = q.T3; ({
    pear: () => { tone(T + .84, .4, 1300, 420, .05); thump(T + 1.26, .3); hiss(q.T4 + .02, .09, 2600, 1200, .2, { Q: 2 }); boing(T + .35, .05, -.3, 260); boing(T + .55, .05, .3, 300); },
    bench: () => { thump(T + .42, .26, -.2); thump(T + .49, .26, .2); tone(T + .58, .4, 190, 330, .06, { type: 'sawtooth' }); hiss(T + .85, .34, 700, 1500, .08, { Q: 2 }); thump(T + 1.58, .24); },
    umbrella: () => { hiss(T + .1, .22, 500, 2600, .26, { Q: .8 }); tone(T + .3, .06, 900, 700, .08); },
    moon: () => { tone(T + .28, .1, 1500, 1200, .1); tone(T + .3, .44, 900, 180, .12); thump(T + .72, .5); tone(T + 1.3, .5, 220, 760, .09); [0, .07, .15].forEach((x, i) => note(T + 1.74 + x, d(7 + i * 2) + 12, .05, .8)); },
    train: () => { hiss(T, 1.5, 260, 420, .6, { type: 'lowpass', attack: .35 }); for (let i = 0; i < 9; i++) { thump(T + .15 + i * .125, .22, .6 - i * .13); } tone(T - .02, .6, 392, 380, .07, { type: 'triangle', pan: .5 }); tone(T - .02, .6, 494, 478, .06, { type: 'triangle', pan: .5 }); },
    hole: () => { tone(T + .62, .5, 700, 130, .1, { pan: -.2 }); tone(T + .75, .5, 800, 140, .09, { pan: .2 }); tone(T + 1.3, .2, 160, 700, .16); tone(T + 1.43, .2, 180, 760, .14); thump(T + 1.72, .3, .2); thump(T + 1.86, .3, -.2); }
  })[q.scene]();
  if (q.scene === 'umbrella' && ok(0)) for (let i = 0; i < 5; i++) hiss(q.T1 + i * 1.35, 2, 2400, 2300, .05, { attack: .7, Q: .3 }); // rain
  return { out, stop(t = ctx.currentTime) { master.gain.setTargetAtTime(0, t, .04); setTimeout(() => out.disconnect(), 300); } };
}
