// Ten seconds, one pure function of time. frame(ctx, t) draws any moment; nothing is recorded live.
import { buildRig, clamp, sm } from './rig.js';
import { INK, PAPER, freshPose, size, solve, drawActor } from './actor.js';
import { perform, react, HIT, bump, spring, hop } from './acts.js';
import { rng, mk, paper, BG, PROP, inkLine, trainPass } from './art.js';
export const W = 1080, H = 1350, DUR = 10, FPS = 24;
const T1 = 1.7, T2 = 3.6, T3 = 5.55, T4 = 7.55, T5 = 9.05, PX = 48, PY = 48, PW = 984, PH = 1112;
const near0 = a => Math.atan2(Math.sin(a), Math.cos(a));
const lerp = (a, b, t) => a + (b - a) * t;
export const LINES = {
  'runs in': [n => `${n} was always in a hurry.`, n => `So was ${n}.`], trips: [n => `${n} was not good at arriving.`, n => `Neither was ${n}.`],
  bows: [n => `${n} had very good manners.`, n => `So did ${n}.`], steals: [n => `${n} took things.`, n => `So did ${n}.`],
  flies: [n => `${n} never used the stairs.`, n => `Neither did ${n}.`], dances: [n => `${n} could hear music.`, n => `So could ${n}.`],
  hides: [n => `${n} preferred not to be seen.`, n => `So did ${n}.`], sneezes: [n => `${n} had a cold.`, n => `So did ${n}.`] };

// Each place owns one object, one event, and one reason the two of them end up alike.
export const SCENES = [
  { id: 'pear', title: 'The Last Pear', line: () => 'There was one pear.', end: () => 'They went halves.', home: [0, -590], tints: ['#c9694a', '#5f8190'],
    turn(s, a, b, F, st) { for (const p of [a, b]) { p.look = s < 1.05 ? [0, -1] : [p === a ? .7 : -.7, 1]; const k = bump(.2, .4, .95, 1.1, s); p.reach = [p.x * 1.25, -640, k]; p.arm = k * .5; p.sy *= 1 + .07 * k; } a.y += a.Hh * .22 * hop(.35, .62, s); b.y += b.Hh * .22 * hop(.55, .82, s); a.wide = b.wide = bump(1.2, 1.25, 1.45, 1.6, s);
      const f = clamp((s - .86) / .4); st.y = lerp(-590, -40, f * f) - 80 * hop(1.26, 1.5, s) - 22 * hop(1.5, 1.64, s); st.rot = spring(s - .6) * .3 + (s > 1.26 ? .5 * sm(1.26, 1.6, s) : 0); if (s > 1.62) { a.look = [1, 0]; b.look = [-1, 0]; } },
    after(s, a, b, F, st) { st.halves = s > .02; } },
  { id: 'bench', title: 'Room for Two', line: () => 'There was room for two, nearly.', end: () => 'They picked up each other\u2019s habits.', home: [0, 0], held: .5, ph: 110, tints: ['#a9493a', '#4c6a72'], seat: 108,
    turn(s, a, b, F, st) { const d = clamp((F.b.mass - F.a.mass) / (F.a.mass + F.b.mass) * 1.4, -1, 1), dd = Math.abs(d) < .08 ? .3 : d, tl = dd * .2 * bump(.55, .85, 1.35, 1.6, s), sit = sm(.05, .42, s), xa = lerp(F.mA, -F.gap / 2 - 26, sit), xb = lerp(F.mB, F.gap / 2 + 26, sit), sl = sm(.85, 1.2, s);
      st.rot = tl; const slide = 60 * sl * (1 - sm(1.45, 1.8, s)); a.x = xa + (dd > 0 ? slide : 0); b.x = xb - (dd < 0 ? slide : 0); a.rot += tl; b.rot += tl; a.y += 108 * sit + 90 * hop(.05, .42, s) - Math.sin(tl) * a.x; b.y += 108 * sit + 90 * hop(.12, .49, s) - Math.sin(tl) * b.x; const up = dd > 0 ? a : b, dn = dd > 0 ? b : a; up.wide = bump(.6, .7, 1.1, 1.25, s); up.kick = bump(.6, .7, 1.1, 1.2, s) * .7; up.arm = up.wide; dn.look = [0, -.4]; dn.lid = bump(.8, .84, .9, .96, s); up.look = [up === a ? 1 : -1, .6]; },
    after(s, a, b) { a.y += 108; b.y += 108; } },
  { id: 'umbrella', title: 'One Umbrella', line: () => 'There was one umbrella.', end: () => 'The rain stopped. Neither mentioned it.', home: [0, -190], held: 1, ph: 60, tints: ['#c4603f', '#3f5f78'],
    turn(s, a, b, F, st) { const top = Math.max(F.a.sz.H, F.b.sz.H) + 74, sh = sm(1.0, 1.35, s); st.open = sm(.1, .32, s); st.x = lerp(lerp(0, F.mA, sm(0, .25, s)), 0, sh); st.y = -lerp(lerp(190, F.a.sz.H + 60, sm(0, .25, s)), top, sh); st.rot = -.1 * (1 - sh) * st.open + .04 * spring(s - 1.35); st.own = 1;
      a.reach = [st.x, st.y + 60, sm(.05, .25, s) * (1 - .4 * sh)]; const wet = bump(.4, .6, 1.1, 1.4, s); b.sy *= 1 - .13 * wet; b.bend -= .4 * wet; b.look = s < 1.05 ? [0, 1] : [-1, -.5]; b.lid = Math.max(bump(.72, .76, .82, .88, s), .3 * wet); a.look = s < .7 ? [0, -.8] : [1, .1]; a.tilt = .16 * bump(.7, .8, 1.1, 1.3, s); const c = sm(1.05, 1.5, s) * 16; a.x += c; b.x -= c; },
    after(s, a, b, F, st) { st.open = 1; st.own = 2; st.x = 0; st.y = -(Math.max(F.a.sz.H, F.b.sz.H) + 74); a.x += 16; b.x -= 16; } },
  { id: 'moon', title: 'The Loose Moon', line: () => 'Then the moon came loose.', end: () => 'They put it back. Nearly.', home: [0, -770], held: .8, ph: 90, night: true, tints: ['#d08a5a', '#8fa9b5'],
    turn(s, a, b, F, st) { const hold = -(Math.max(F.a.sz.H, F.b.sz.H) * 1.02 + 92), f = clamp((s - .3) / .42), c = s - .72, thr = sm(1.3, 1.62, s); st.x = 10 * Math.sin(s * 40) * bump(0, .08, .25, .32, s); st.y = s < .72 ? lerp(-770, hold, f * f) : lerp(hold + 34 * Math.exp(-c * 5) * Math.cos(c * 14), -735, thr) - 60 * hop(1.3, 1.9, s); st.rot = -.35 * thr + .1 * Math.sin(s * 9) * bump(.72, .8, 1.2, 1.3, s); st.x += 26 * Math.sin(c * 7) * bump(.72, .85, 1.2, 1.3, s) + 26 * thr;
      for (const p of [a, b]) { p.look = [p === a ? .4 : -.4, -1]; const k = bump(.4, .65, 1.4, 1.6, s); p.reach = [p.x * .8 + st.x, st.y + 60, k]; p.arm = k; p.wide = bump(.3, .36, .6, .72, s); p.sy *= 1 - .15 * bump(.7, .76, .8, 1, s) - .1 * bump(1.1, 1.24, 1.26, 1.32, s) + .12 * bump(1.28, 1.36, 1.44, 1.6, s); p.x += (p === a ? 1 : -1) * 14 * k + 8 * Math.sin(c * 7) * bump(.72, .85, 1.2, 1.3, s); } },
    after(s, a, b, F, st) { st.y = -735; st.x = 26; st.rot = -.35; } },
  { id: 'train', title: 'The 6:15', line: () => 'The 6:15 was on time.', end: F => `${F.nA} missed it. On purpose.`, home: [0, 0], ph: 84, tints: ['#bf5b41', '#47707c'],
    turn(s, a, b, F, st) { st.train = lerp(760, -3500, clamp((s - .12) / 1.05)); a.look = b.look = s < .3 ? [1, 0] : [0, 0]; if (s > .55) a.show = false; const w = clamp((s - 1.12) / .5), k = sm(1.5, 1.8, s); b.x = lerp(F.mB, F.mA, sm(0, 1, w)); b.stride = w > 0 && w < 1 ? .75 : 0; b.walk = w * Math.max(2, Math.round(F.gap / 110)) * Math.PI; b.lean -= .06 * b.stride; b.look = s > .9 ? [-1, .1 + k * .8] : b.look; b.bend -= .42 * k; b.sy *= 1 - .07 * k; b.lid = .45 * k; b.tilt = -.2 * k; b.lean += .12 * bump(.2, .4, .9, 1.05, s); },
    // the one left behind has gone to stand where the other was; the other arrives behind it
    after(s, a, b, F, st) { a.x += F.mB - F.mA; b.x += F.mA - F.mB; a.face *= -1; if (s < .5) { const t = clamp(s / .5); a.x = lerp(F.off + 20, F.mB, 1 - (1 - t) ** 1.5); a.stride = .9 * (1 - sm(.85, 1, t)); a.walk = t * 14; a.look = [-1, 0]; a.lean -= .1 * a.stride; } const n = sm(.4, .52, s); if (s < .48) { b.look = [-1, .8]; b.bend -= .42 * (1 - n); b.lid = .45 * (1 - n); b.tilt = -.2 * (1 - n); } b.face *= Math.cos(n * Math.PI); b.wide = Math.max(b.wide, bump(.44, .5, .7, .85, s)); b.y += b.Hh * .16 * hop(.46, .68, s); F.swapped = 1; } },
  { id: 'hole', title: 'A Hole', line: () => 'There was also a hole.', end: () => 'They came out slightly different.', home: [0, 34], held: .8, ph: 30, tints: ['#c25b3f', '#4f7480'], minGap: 330,
    turn(s, a, b, F, st) { for (const p of [a, b]) { const d = p === a ? 1 : -1, m = p === a ? F.mA : F.mB, o = p === a ? 0 : .13, Q = s - o; p.look = [d * .8, 1]; p.lean += d * .3 * sm(.15, .45, Q) * (Q < .95 ? 1 : 0); const f = clamp((Q - .62) / .32); if (Q > .62 && Q < 1.3) { p.x = lerp(m, d * -22, sm(0, .6, f)); p.rot = d * 1.5 * sm(0, .55, f); p.y = 46 * hop(0, .5, f) - (p.Hh + 160) * f ** 2.4; p.clip = f > .45; p.kick = 1; p.lean = 0; p.sx = lerp(1, Math.min(1, 190 / (p === a ? F.a : F.b).sz.W), sm(.1, .5, f)); if (f >= 1) p.show = false; } if (Q >= 1.3) { const g = clamp((Q - 1.3) / .42); p.x = lerp(d * -10, -m, g); p.y = lerp(-p.Hh - 40, 0, sm(0, .45, g)) + 260 * hop(.12, 1, g); p.sx = lerp(Math.min(1, 190 / (p === a ? F.a : F.b).sz.W), 1, sm(.2, .8, g)); p.clip = g < .3; p.rot = d * -6.283 * (1 - sm(.1, 1, g)); p.kick = 1 - sm(.9, 1, g); p.arm = 1 - g; p.face = -1; p.look = [d, 0]; p.lean = 0; p.sy *= 1 - .2 * spring((g - 1) * 2); p.wide = g < 1 ? .5 : 0; } } },
    after(s, a, b, F) { a.x += F.mB - F.mA; b.x += F.mA - F.mB; a.face *= -1; b.face *= -1; F.swapped = 1; } }
];

export function makeFilm({ a, b, scene, seed = 1 }) {
  const sc = SCENES[scene % SCENES.length], F = { sc, nA: a.name?.trim() || 'Somebody', nB: b.name?.trim() || 'Somebody Else' };
  const mkA = (d, i) => { const rig = d.rig || buildRig(d.strokes), sz = size(rig); return { rig, sz, native: (i ? -1 : 1) * (rig.facing || (i ? -1 : 1)), tint: sc.tints[i], action: d.action, mass: sz.W * sz.H * (rig.legs ? .55 : 1) }; };
  const A = F.a = mkA(a, 0), B = F.b = mkA(b, 1);
  const contact = (A.sz.W + B.sz.W) / 2 * .92 + 26; F.gap = Math.max(contact, sc.minGap ? Math.max(sc.minGap, contact + 90) : 190); F.mA = -F.gap / 2; F.mB = F.gap / 2;
  F.off = PW / 2 + Math.max(A.sz.W, B.sz.W) / 2 + 60;
  const hitA = T1 + HIT[a.action] * (T2 - T1), hitB = T2 + HIT[b.action] * (T3 - T2);
  const thief = a.action === 'steals' ? [0, hitA] : b.action === 'steals' ? [1, hitB] : null;
  const same = a.action === b.action;
  const env = (i, enter, dur) => { const X = i ? B : A; return { d: i ? -1 : 1, mark: i ? F.mB : F.mA, off: i ? F.off : -F.off, H: X.sz.H, W: X.sz.W, dur, enter, eyeH: X.rig.eyeH, arms: X.rig.arms, reachB: 1.55 * Math.min(1, F.gap * .95 / X.sz.H), loot: [sc.home[0], sc.home[1] - 40] }; };
  const idle = (i, t) => { const p = freshPose(i ? F.mB : F.mA); p.Hh = (i ? B : A).sz.H; p.sy = 1 + Math.sin(t * 3 + i * 2) * .012; p.look = [i ? -.8 : .8, 0]; const k = (t * .43 + i * .37) % 1; p.lid = k > .955 ? 1 : 0; return p; };
  const MINI = { 'runs in': 0, trips: .3, bows: .32, steals: .5, flies: 0, dances: .1, hides: 0, sneezes: .34 };
  const phase = t => t < T2 ? 1 : t < T3 ? 2 : t < T4 ? 3 : 4;
  function poses(t, ph) {
    const a0 = idle(0, t), b0 = idle(1, t), st = { x: sc.home[0], y: sc.home[1], rot: 0, open: sc.id === 'umbrella' ? .0 : 1, stick: 150, train: null };
    if (ph === 1) { b0.show = false; perform(a.action, a0, clamp((t - T1) / (T2 - T1)), env(0, true, T2 - T1)); }
    else if (ph === 2) { if (t < hitB) { const w = (t - T2); a0.look = [1, b.action === 'flies' ? -.7 : 0]; a0.tilt = .1 * sm(.1, .4, w); } else react(b.action, a0, t - hitB, -1, A.sz.H, 0); perform(b.action, b0, clamp((t - T2) / (T3 - T2)), env(1, true, T3 - T2)); }
    else if (ph === 3) { const s = t - hitB; if (b.action === 'sneezes' && s < 1.1) react(b.action, a0, s, -1, A.sz.H, 0); sc.turn(t - T3, a0, b0, F, st); }
    else { const s = t - T4, off = same ? .06 : .22, late = sc.id === 'train' ? .48 : 0, D = 1.45;
      const run = (n, p, i, s0) => { const u = (s - s0) / (D - late); if (u > 0 && u < 1) { const q = p.lid; perform(n, p, MINI[n] + u * (1 - MINI[n]), { ...env(i, false, D), loot: null }); void q; } };
      const sw = sc.id === 'hole' || sc.id === 'train'; if (sw) { a0.look = [-.8, 0]; b0.look = [.8, 0]; }
      run(b.action, a0, 0, late); run(a.action, b0, 1, late + off); if (sw) { a0.lean *= -1; a0.bend *= -1; a0.rot *= -1; b0.lean *= -1; b0.bend *= -1; b0.rot *= -1; a0.x = 2 * F.mA - a0.x; b0.x = 2 * F.mB - b0.x; }
      sc.after(s, a0, b0, F, st);
      // settle: close the distance and lean in
      const k = sm(1.55, 2.0, s), aL = a0.x < b0.x ? 1 : -1, close = Math.max(0, Math.abs(a0.x - b0.x) - (A.sz.W + B.sz.W) / 2 * (A.rig.big < 20 || B.rig.big < 20 ? .84 : 1.02) - 2) / 2 * k; a0.x += aL * close; b0.x -= aL * close; a0.lean += aL * .11 * k; b0.lean -= aL * .11 * k; a0.tilt += aL * .16 * k; b0.tilt -= aL * .16 * k; if (k > .1) { a0.look = [aL, 0]; b0.look = [-aL, 0]; a0.lid = Math.max(a0.lid, sm(1.95, 2.1, s) * .55); b0.lid = Math.max(b0.lid, sm(2.05, 2.2, s) * .55); }
    }
    return [a0, b0, st];
  }
  const NUM = ['x', 'y', 'rot', 'sy', 'lean', 'bend', 'stride', 'arm', 'tilt', 'lid', 'wide'];
  const sw4 = sc.id === 'train' || sc.id === 'hole';
  function state(t) {
    const ph = phase(t), cur = poses(t, ph), T0 = [0, T1, T2, T3, T4][ph], m = (t - T0) / .2;
    if (ph > 1 && m < 1 && !(ph === 4 && sw4)) { const pr = poses(T0 - .001, ph - 1), k = sm(0, 1, m); for (const i of [0, 1]) if (pr[i].show && cur[i].show && !cur[i].clip && !pr[i].clip) for (const n of NUM) cur[i][n] = n === 'rot' ? lerp(near0(pr[i][n]), near0(cur[i][n]), k) : lerp(pr[i][n], cur[i][n], k); }
    return cur;
  }
  // --- pictures that never change
  const bg = mk(1440, 1540), bc = bg.getContext('2d'); bc.translate(720, 1200); BG[sc.id](bc, rng(seed * 77 + scene));
  let trainC; if (sc.id === 'train') { trainC = mk(2700, 1080); const q = trainC.getContext('2d'); q.translate(0, 870); trainPass(q, 0, rng(4)); }
  const plate = mk(PW, PH), pc = plate.getContext('2d'), pap = paper();
  const vig = pc.createRadialGradient(PW / 2, PH * .55, 380, PW / 2, PH * .5, 860); vig.addColorStop(0, 'rgba(40,25,15,0)'); vig.addColorStop(1, 'rgba(40,25,15,.34)');
  const edge = new Path2D(); { const r = rng(seed + 5); let first = true; const go = (x, y) => { first ? edge.moveTo(x, y) : edge.lineTo(x, y); first = false; }; for (let x = 0; x < PW; x += 9) go(x, r() * 4); for (let y = 0; y < PH; y += 9) go(PW - r() * 4, y); for (let x = PW; x > 0; x -= 9) go(x, PH - r() * 4); for (let y = PH; y > 0; y -= 9) go(r() * 4, y); edge.closePath(); }

  function world(t) {
    const tp = Math.floor(t * 12 + 1e-6) / 12, boil = Math.floor(t * 8 + 1e-6) % 5, r = rng(boil + 40); // puppets move on twos, camera on ones
    const [pa, pb, st] = state(tp), prev = state(Math.max(T1, tp - .09));
    const SA = solve(A, pa, tp, (pa.x - prev[0].x) / .09), SB = solve(B, pb, tp, (pb.x - prev[1].x) / .09);
    // who has the object
    let held = null; if (thief && t < T3 + .22) { const k = sm(0, .16, tp - thief[1]) * (1 - sm(0, .2, tp - T3)); if (k > 0) { const S = thief[0] ? SB : SA; const s = lerp(1, sc.held || 1, k); st.x = lerp(st.x, S.eye[0], k); st.y = lerp(st.y, S.top - 16 - (sc.id === 'pear' ? 40 : sc.id === 'moon' ? 80 : sc.id === 'umbrella' ? 30 : 6), k); st.s = s; st.rot = Math.sin(tp * 5) * .06 * k; held = k; } }
    const hits = [[hitA, a.action], [hitB, b.action]]; for (const [h, n] of hits) if (t > h && t < h + 1.4 && !held) st.rot += spring(tp - h) * (n === 'sneezes' ? .5 : n === 'steals' ? 0 : .22) * (sc.id === 'bench' ? .12 : sc.id === 'hole' ? 0 : 1);
    // camera
    let zx = 0, zy = -330, z = 1; const fit = Math.min(1.22, 820 / (F.gap + (A.sz.W + B.sz.W) / 2), 830 / (Math.max(A.sz.H, B.sz.H) + 130)); const g1 = sm(T1, T1 + 1.2, t) * (1 - sm(T2 - .2, T2 + .5, t)), g2 = sm(T2 + .5, T3 - .3, t) * (1 - sm(T3 - .1, T3 + .3, t)), g3 = sm(T4 + .8, DUR, t);
    const small = clamp(1 - Math.max(A.sz.H, B.sz.H) / 330) * .35;
    z += g1 * .07 + g2 * Math.max(0, fit - 1) * .7 + g3 * Math.max(.04, fit - 1) + small * (g2 + g3) * .8; z = Math.max(1, Math.min(z, sc.id === 'moon' ? 1.05 : 1.5)); zx = F.mA * .3 * g1; zy = -330 + (z - 1) * 260;
    zx += Math.sin(t * 1.1) * 4; zy += Math.sin(t * .83 + 1) * 3; let sh = 0; for (const [h, n] of hits) sh += t > h ? Math.exp(-(t - h) * 9) * ({ trips: 9, sneezes: 14, flies: 6, hides: 7, bows: 5, 'runs in': 5 }[n] || 0) : 0; if (sc.id === 'moon' && t > T3 + .72) sh += 12 * Math.exp(-(t - T3 - .72) * 8); if (st.train !== null) sh += 5 * bump(T3 + .1, T3 + .3, T3 + 1, T3 + 1.2, t); zx += Math.sin(t * 91) * sh; zy += Math.cos(t * 77) * sh;
    const c = pc; c.setTransform(1, 0, 0, 1, 0, 0); c.setTransform(z, 0, 0, z, PW / 2 - zx * z, 560 - zy * z);
    c.drawImage(bg, -720, -1200);
    if (sc.id === 'bench') { c.fillStyle = '#cf6a4b'; c.globalAlpha = .9; c.save(); c.beginPath(); c.rect(-720, -1200, 1440, 968); c.clip(); c.beginPath(); c.arc(170, lerp(-560, -205, clamp((t - T1) / 8)), 88, 0, 7); c.fill(); c.restore(); c.globalAlpha = 1; }
    if (sc.id === 'moon') { const px = st.x, py = st.y; if (!held) { c.globalAlpha = .5; inkLine(c, [[sc.home[0] + (st.y > -700 ? 0 : st.x), -1190], [st.y > -700 ? 6 * Math.sin(t * 5) : px, st.y > -700 ? -905 : py - 96]], 3, r, '#ede0bd'); c.globalAlpha = 1; } }
    const prop = (x, y, rot, s, o) => { c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); PROP[sc.id](c, r, o); c.restore(); };
    const main = () => { if (st.halves) { for (const [S, h] of [[SA, 1], [SB, -1]]) prop(S.eye[0] + h * 26, S.eye[1] + Math.max(52, S.p.Hh * .24), h * .2, .8, { half: h }); } else prop(st.x, st.y, st.rot, st.s || 1, st); };
    if (sc.id === 'umbrella' && !st.own && !held) { st.open = 0; st.rot += .12; st.y = -170; }
    const front = held || sc.id === 'pear' || (sc.id === 'umbrella' && st.own);
    // ground shadows
    c.fillStyle = 'rgba(30,20,15,.2)'; for (const S of [SA, SB]) if (S.p.show && !S.p.clip) { const e = clamp(1 - S.p.y / 500, .2, 1); const seat = sc.seat && t > T3 + .3; if (!seat) { c.beginPath(); c.ellipse(S.cx + 5, 7, (S.r - S.l) * .42 * e, 9 * e, 0, 0, 7); c.fill(); } }
    if (!front) main(); drawActor(c, A, SA, boil, sc.night); drawActor(c, B, SB, boil + 7, sc.night); if (front) main();
    if (sc.id === 'hole' && (SA.p.clip || SB.p.clip) && !held) { c.fillStyle = '#cfae84'; c.beginPath(); c.ellipse(0, 60, 124, 14, 0, 0, 7); c.globalAlpha = 0; c.fill(); c.globalAlpha = 1; }
    // small ink effects at each contact
    const fx = (h, n, S, d) => { const s = tp - h; if (s < 0 || s > .5) return; const q = s / .5, col = sc.night ? PAPER : INK; c.globalAlpha = 1 - q * .7;
      if (['runs in', 'trips', 'flies', 'hides'].includes(n)) for (const e of [-1, 1]) for (let i = 0; i < 3; i++) { const x = S.cx + e * ((S.r - S.l) * .4 + 20 + q * (40 + i * 26)), y = -8 - i * 13 * (1 + q), R = 9 + 11 * q; c.strokeStyle = col; c.lineWidth = 3.5; c.beginPath(); c.arc(x, y, R, e > 0 ? -2.4 : -.2 - 1.8, e > 0 ? .6 : .9 - 1.4); c.stroke(); }
      if (n === 'sneezes') for (let i = 0; i < 9; i++) { const a = (i - 4) * .13, r0 = 40 + q * 170, r1 = r0 + 60 * (1 - q); inkLine(c, [[S.eye[0] + d * Math.cos(a) * r0, S.eye[1] + 30 + Math.sin(a) * r0], [S.eye[0] + d * Math.cos(a) * r1, S.eye[1] + 30 + Math.sin(a) * r1]], 4, r, col); }
      if (n === 'bows' && h === hitB) for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + .3, x = (SA.eye[0] + SB.eye[0]) / 2, y = (SA.top + SB.top) / 2 + 30, r0 = 16 + q * 26; inkLine(c, [[x + Math.cos(a) * r0, y + Math.sin(a) * r0], [x + Math.cos(a) * (r0 + 20), y + Math.sin(a) * (r0 + 20)]], 4, r, col); } c.globalAlpha = 1; };
    fx(hitA, a.action, SA, 1); fx(hitB, b.action, SB, -1);
    if (sc.id === 'umbrella') { const wet = 1 - sm(T4 + .5, T4 + 1.1, t), R = rng((t * 24 | 0) + 3); const uw = 250 * st.open; c.strokeStyle = 'rgba(236,242,240,.75)'; c.lineWidth = 3; for (let i = 0; i < 120 * wet; i++) { const x = -560 + R() * 1120, y = -920 + R() * 1100; if ((st.own || held) && Math.abs(x - st.x) < uw * (st.s || 1) && y > st.y - 60) continue; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 7, y + 44); c.stroke(); } const sun = sm(T4 + .8, T4 + 2, t); if (sun) { c.globalCompositeOperation = 'soft-light'; c.fillStyle = `rgba(255,214,130,${.6 * sun})`; c.fillRect(-720, -1200, 1440, 1540); c.globalCompositeOperation = 'source-over'; } }
    if (st.train !== null && st.train < 720 && st.train > -3300) c.drawImage(trainC, st.train, -870);
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = vig; c.fillRect(0, 0, PW, PH);
    return { SA, SB, st, held, view: [zx - PW / 2 / z, zx + PW / 2 / z, zy - 560 / z, zy + 552 / z] };
  }
  const text = (c, s, x, y, px, it, a = 1, max = 960) => { c.font = `${it ? 'italic ' : ''}${px}px Fell`; const w = c.measureText(s).width; if (w > max) c.font = `${it ? 'italic ' : ''}${px * max / w}px Fell`; c.globalAlpha = a; c.fillStyle = INK; c.textAlign = 'center'; c.fillText(s, x, y); c.globalAlpha = 1; };
  const caps = [[T1 + .05, T2 - .06, LINES[a.action][0](F.nA)], [T2 + .05, T3 - .06, LINES[b.action][same ? 1 : 0](F.nB)], [T3 + .04, T4 - .06, sc.line(F)], [T4 + .1, DUR + 1, sc.end(F)]];
  function frame(c, t) {
    t = clamp(t, 0, DUR - .001); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.fillStyle = PAPER; c.fillRect(0, 0, W, H); let info = null;
    if (t < T1) { const wob = Math.floor(t * 8) % 3; const k = sm(.02, .2, t); text(c, sc.title, W / 2, 600 + wob * .8, 132, false, k); const r = rng(wob); c.globalAlpha = k; inkLine(c, [[W / 2 - 74, 668], [W / 2 + 74, 668]], 4, r); c.globalAlpha = 1; text(c, `with ${F.nA} and ${F.nB}`, W / 2, 748, 48, true, sm(.15, .35, t)); text(c, 'Two people drew one half each. Neither saw the other\u2019s.', W / 2, 1255, 37, true, sm(.3, .5, t)); }
    else { info = world(t); c.save(); c.translate(PX, PY); c.save(); const wipe = sm(T1, T1 + .22, t); c.beginPath(); c.rect(0, 0, PW * wipe + 1, PH); c.clip(); c.clip(edge); c.drawImage(plate, 0, 0); c.restore(); c.restore(); for (const [x, y, s] of caps) if (t >= x && t < y) text(c, s, W / 2, 1258, 58, false, sm(x, x + .1, t)); if (t > 9.1) text(c, 'half a film', W / 2, 1312, 30, true, sm(9.1, 9.4, t) * .7); }
    c.globalCompositeOperation = 'multiply'; for (let y = 0; y < H; y += 540) for (let x = 0; x < W; x += 540) c.drawImage(pap, x, y); c.globalCompositeOperation = 'source-over'; return info;
  }
  const same2 = same ? .06 : .22;
  const cues = { T1, T2, T3, T4, T5, hitA, hitB, a: a.action, b: b.action, scene: sc.id, off: same2, legsA: A.rig.legs, legsB: B.rig.legs, massA: A.mass, massB: B.mass, seed };
  return { frame, cues, title: sc.title, F, sc };
}
