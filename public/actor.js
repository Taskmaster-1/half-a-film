// Poses a rig and draws it as an ink-and-paper puppet. World: x right, y down, ground at 0.
import { clamp, sm } from './rig.js';
export const INK = '#26211d', PAPER = '#f1e9da';
export const freshPose = x => ({ x, y: 0, rot: 0, sx: 1, sy: 1, lean: 0, bend: 0, face: 1, walk: 0, stride: 0, kick: 0, arm: 0, flap: 0, reach: null, tilt: 0, look: [0, 0], lid: 0, wide: 0, clip: false, show: true, sway: 0, wet: 0 });

export function size(rig) { // keeps small drawings small and big ones big, inside what a frame can hold
  const s = clamp(rig.frac, 0, 1), H = 110 + 350 * Math.pow(s, .62);
  let k = H / Math.max(rig.h, rig.w * .9); if (rig.w * k > 400) k = 400 / rig.w;
  return { k, W: rig.w * k, H: rig.h * k, pen: clamp(rig.pen * k, rig.big < 20 ? 60 : 3.4, rig.big < 20 ? 200 : Math.max(3.6, Math.min(9, Math.max(rig.h, rig.w) * k * .031))) };
}
const rotP = (p, c, a, w = 1) => { const s = Math.sin(a * w), k = Math.cos(a * w), x = p[0] - c[0], y = p[1] - c[1]; return [c[0] + x * k - y * s, c[1] + x * s + y * k]; };

// native: +1 if drawn to face right (left-hand player), -1 otherwise
export function solve(act, p, t, vx = 0) {
  const { rig, sz, native } = act, { k, H, W } = sz, f = Math.abs(p.face) < .1 ? .1 * (Math.sign(p.face) || 1) : p.face, fs = Math.sign(f) * native, fa = Math.abs(f);
  const flip = fs * fa; // multiplies native x into world x
  const legless = !rig.legs;
  let sy = p.sy, y = p.y, rot = p.rot, lean = p.lean, bend = p.bend;
  if (legless && p.stride) { const h = Math.abs(Math.sin(p.walk)); y += h * Math.min(H * .16, 46) * p.stride; sy *= 1 + (h - .45) * .22 * p.stride; rot += Math.sin(p.walk) * .09 * p.stride; }
  let reachA = null;
  if (p.reach) { const [rx, ry, rk] = p.reach; if (rig.arms) reachA = [(rx - p.x) / flip / k, (ry + y) / sy / k, rk]; else { sy *= 1 + .22 * rk; lean += clamp((rx - p.x) / 400, -1, 1) * .22 * rk; } }
  const sx = p.sx / Math.pow(sy, .75);
  // limb angles
  const A = rig.limbs.map((l, i) => {
    let a = 0, b = 0, z = 1; const L = l.sgn;
    if (l.kind === 'leg') { const s = Math.sin(p.walk + l.phase), c = Math.cos(p.walk + l.phase); a = -s * .62 * p.stride + p.kick * Math.sin(t * 26 + i * 2) || -s * .62 * p.stride; b = Math.max(0, c) * .85 * p.stride; if (p.kick) { a = Math.sin(t * 24 + i * 2.4) * .7 * p.kick; b = .4 * p.kick; } }
    else if (l.kind === 'arm') {
      a = Math.sin(p.walk + (L > 0 ? 0 : Math.PI)) * .5 * p.stride + Math.sin(t * 2 + i) * .04;
      const up = Math.atan2(-1, L * .75); let d = up - l.ang; d = Math.atan2(Math.sin(d), Math.cos(d)); a += d * p.arm + -L * Math.sin(p.flap) * .8 * (p.flap ? 1 : 0); b = -L * Math.sin(p.flap - 1) * .4 * (p.flap ? 1 : 0) - L * .25 * p.arm;
      if (reachA) { const dx = reachA[0] + L * .3 * rig.h - l.R[0], dy = reachA[1] - l.R[1]; let e = Math.atan2(dy, dx) - l.ang; e = Math.atan2(Math.sin(e), Math.cos(e)); a += (e - a) * reachA[2]; z = 1 + (clamp(Math.hypot(dx, dy) / l.len, .85, 1.45) - 1) * reachA[2]; b *= 1 - reachA[2]; }
    } else if (l.kind === 'tail') { a = Math.sin(t * 5 + i) * .16 + (p.flap ? Math.sin(p.flap) * .6 : 0) - clamp(vx / 1800, -.4, .4) * native; b = Math.sin(t * 5 - 1 + i) * .3; }
    else if (l.kind === 'top') { a = Math.sin(t * 3 + i * 2) * .05 - clamp(vx / 2200, -.35, .35) * fs; }
    else a = p.tilt * fs;
    return { a, b, z };
  });
  // spine: an arc, so bending keeps its length
  const B = bend * Math.min(1, 1.25 * rig.h / rig.w) * (rig.wide ? .6 : 1), hip = rig.hip, N = 24, C = [[0, 0]], TH = [lean];
  if (rig.wide) rot += (bend - B) * .45 + (rig.legs ? 0 : lean * .3);
  for (let i = 1; i <= N; i++) { const th = lean + B * sm(hip * .8, Math.min(1, hip + .55), i / N); TH.push(th); const m = (th + TH[i - 1]) / 2; C.push([C[i - 1][0] + Math.sin(m) / N, C[i - 1][1] - Math.cos(m) / N]); }
  const h = rig.h, hh = h * k;
  const headL = rig.limbs.findIndex(l => l.kind === 'head');
  const deform = (q, eye) => {
    let P = q.p;
    if (q.l > 0) { const l = rig.limbs[q.l - 1], a = A[q.l - 1]; if (a.b) P = rotP(P, l.M, a.b, sm(.36, .64, q.u)); if (a.a) P = rotP(P, l.R, a.a, sm(0, l.kind === 'head' ? .3 : .16, q.u)); if (a.z !== 1) { const w = 1 + (a.z - 1) * sm(0, .3, q.u); P = [l.R[0] + (P[0] - l.R[0]) * w, l.R[1] + (P[1] - l.R[1]) * w]; } }
    else if (headL < 0 && p.tilt && !rig.wide) P = rotP(P, [0, -h * .45], p.tilt * fs * .7, sm(.4, .7, -P[1] / h));
    let X = P[0] * flip * k; const v = -P[1] / h;
    const i = clamp(v, 0, 1) * N, j = Math.min(N - 1, i | 0), g = i - j, th = TH[j] + (TH[j + 1] - TH[j]) * g;
    let cx = C[j][0] + (C[j + 1][0] - C[j][0]) * g, cy = C[j][1] + (C[j + 1][1] - C[j][1]) * g; const ex = v - clamp(v, 0, 1); cx += Math.sin(th) * ex; cy -= Math.cos(th) * ex;
    let Y = cy * hh + X * Math.sin(th); X = cx * hh + X * Math.cos(th);
    X *= sx; Y *= sy;
    if (rot) { const q2 = rotP([X, Y], [0, -hh * sy * .5], rot); X = q2[0]; Y = q2[1]; }
    return [X, Y];
  };
  const st = rig.strokes.map(s => s.pts.map(deform)), ou = rig.outlines.map(o => o.map(deform)), ey = rig.eyes.map(e => deform(e));
  let low = -1e9, top = 1e9, l = 1e9, r = -1e9; for (const s of st) for (const q of s) { if (q[1] > low) low = q[1]; if (q[1] < top) top = q[1]; if (q[0] < l) l = q[0]; if (q[0] > r) r = q[0]; }
  low += sz.pen / 2; const dy = -low - y, dx = p.x, mv = q => { q[0] += dx; q[1] += dy; };
  st.forEach(s => s.forEach(mv)); ou.forEach(s => s.forEach(mv)); ey.forEach(mv);
  return { st, ou, ey, p, top: top + dy - sz.pen / 2, low: -y, l: l + dx, r: r + dx, cx: (l + r) / 2 + dx, eye: ey.reduce((a, e) => [a[0] + e[0] / ey.length, a[1] + e[1] / ey.length], [0, 0]), rot: rot + lean };
}

const noise = (i, s) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };
export function drawActor(c, act, S, boil, night) {
  const p = S.p; if (!p.show) return; const { rig, sz, tint } = act;
  const j = sz.pen > 20 ? .6 : 1.15, amp = (n, i) => noise(i * .37 | 0, boil + n * 3) * j;
  c.save(); c.lineJoin = c.lineCap = 'round';
  if (p.clip) { c.beginPath(); c.rect(-3000, -3000, 6000, 3000); c.clip(); }
  const line = (s, n) => { c.beginPath(); if (s.length === 1) { c.moveTo(s[0][0], s[0][1]); c.lineTo(s[0][0] + .01, s[0][1]); return; } c.moveTo(s[0][0] + amp(n, 0), s[0][1] + amp(n, 50)); for (let i = 1; i < s.length - 1; i++) c.quadraticCurveTo(s[i][0] + amp(n, i), s[i][1] + amp(n, i + 50), (s[i][0] + s[i + 1][0]) / 2, (s[i][1] + s[i + 1][1]) / 2); c.lineTo(s.at(-1)[0], s.at(-1)[1]); };
  const shape = o => { c.beginPath(); o.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); };
  // cut-paper body with a soft shadow, then a slightly misprinted wash
  const halo = sz.pen > 20 ? 14 : sz.pen + 13;
  c.save(); c.shadowColor = 'rgba(30,20,10,.28)'; c.shadowBlur = 7; c.shadowOffsetY = 5; c.shadowOffsetX = 3; c.strokeStyle = c.fillStyle = PAPER; c.lineWidth = halo;
  c.beginPath(); for (const o of S.ou) { o.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); } c.stroke(); c.shadowColor = 'transparent'; c.fill(); c.restore();
  c.save(); c.translate(5, 5); c.fillStyle = tint; c.globalAlpha = .9; for (const o of S.ou) { shape(o); c.fill(); } c.restore();
  const eyeT = (e, q) => { // blink + gaze
    const g = [p.look[0] * sz.H * .018, p.look[1] * sz.H * .014], close = 1 - .92 * p.lid, z = 1 + p.wide * .35; return [e[0] + (q[0] - e[0]) * z + g[0], e[1] + (q[1] - e[1]) * z * close + g[1]]; };
  c.strokeStyle = INK;
  S.st.forEach((s, n) => { const e = rig.strokes[n].eye; c.lineWidth = sz.pen * (1 + .12 * noise(n, 1)); line(e >= 0 ? s.map(q => eyeT(S.ey[e], q)) : s, n); c.stroke(); });
  if (rig.madeEyes) S.ey.forEach((e, i) => {
    const R = clamp(rig.eyes[i].z * sz.k * .5, 4.2, rig.darkEyes ? 19 : 15), open = 1 - .9 * p.lid, w = 1 + p.wide * .4;
    c.save(); c.translate(e[0], e[1]); c.rotate(p.rot);
    if (rig.darkEyes) { c.fillStyle = PAPER; c.beginPath(); c.ellipse(0, 0, R * 1.5 * w, Math.max(1.6, R * 1.6 * w * open), 0, 0, 7); c.fill(); c.fillStyle = INK; if (p.lid < .6) { c.beginPath(); c.arc(p.look[0] * R * .7, p.look[1] * R * .7, R * .72, 0, 7); c.fill(); } }
    else { c.fillStyle = INK; c.beginPath(); c.ellipse(p.look[0] * R * .8, p.look[1] * R * .6, R * w * (1 + p.lid * .5), Math.max(1.8, R * 1.15 * w * open), 0, 0, 7); c.fill(); }
    c.restore();
  });
  if (p.wide > .4) { c.lineWidth = 5; c.strokeStyle = night ? PAPER : INK; for (const a of [-.45, 0, .45]) { const r0 = 26, r1 = 26 + 26 * p.wide, y = Math.max(S.top - 4, -1100); c.beginPath(); c.moveTo(S.eye[0] + Math.sin(a) * r0 * 2, y + 10 - Math.cos(a) * r0); c.lineTo(S.eye[0] + Math.sin(a) * r1 * 2, y + 10 - Math.cos(a) * r1 * 1.25); c.stroke(); } }
  c.restore();
}
