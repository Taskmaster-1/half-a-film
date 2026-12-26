// Turns a drawing (strokes in a 1000x1000 square) into a puppet.
// Silhouette -> skeleton -> limbs. Anything without limbs still gets a bendable spine.
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const sm = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export function cleanStrokes(raw) {
  const out = [];
  for (const s of raw || []) {
    const p = s.filter(q => Number.isFinite(q[0]) && Number.isFinite(q[1]));
    if (!p.length) continue;
    const r = [p[0].slice()];
    for (let i = 1; i < p.length; i++) {
      let a = r[r.length - 1]; const b = p[i]; let d = dist(a, b);
      while (d > 9) { a = [a[0] + (b[0] - a[0]) * 9 / d, a[1] + (b[1] - a[1]) * 9 / d]; r.push(a); d = dist(a, b); }
      if (d > 4 || (i === p.length - 1 && d > .5)) r.push(b.slice());
    }
    // one light smoothing pass, ends kept
    out.push(r.map((q, i) => i && i < r.length - 1 ? [(r[i - 1][0] + 2 * q[0] + r[i + 1][0]) / 4, (r[i - 1][1] + 2 * q[1] + r[i + 1][1]) / 4] : q));
  }
  let n = out.reduce((a, s) => a + s.length, 0);
  if (n > 4000) { const k = Math.ceil(n / 4000); return out.map(s => s.filter((_, i) => i % k === 0 || i === s.length - 1)); }
  return out;
}
export const isEmpty = raw => !(raw || []).some(s => s.length);

const box = pts => { let a = [1e9, 1e9, -1e9, -1e9]; for (const [x, y] of pts) { a[0] = Math.min(a[0], x); a[1] = Math.min(a[1], y); a[2] = Math.max(a[2], x); a[3] = Math.max(a[3], y); } return a; };
const N8 = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];

export function buildRig(raw) {
  const strokes = cleanStrokes(raw), all = strokes.flat();
  let [x0, y0, x1, y1] = box(all); const raw0 = Math.max(x1 - x0, y1 - y0);
  const pen = raw0 < 14 ? 12 : Math.min(12, Math.max(2.5, raw0 * .04)); x0 -= pen / 2; y0 -= pen / 2; x1 += pen / 2; y1 += pen / 2;
  const w = x1 - x0, h = y1 - y0, big = Math.max(w, h), cell = Math.max(big / 104, .5), pad = 9;
  const GW = Math.ceil(w / cell) + pad * 2, GH = Math.ceil(h / cell) + pad * 2, G = GW * GH;
  const gx = x => (x - x0) / cell + pad, gy = y => (y - y0) / cell + pad, id = (x, y) => y * GW + x;
  // --- silhouette
  const ink = new Uint8Array(G), rad = Math.max(1, pen / 2 / cell);
  for (const s of strokes) for (let i = 0; i < s.length; i++) {
    const a = s[i], b = s[Math.min(i + 1, s.length - 1)], n = Math.ceil(dist(a, b) / cell / .7) + 1;
    for (let k = 0; k < n; k++) {
      const cx = gx(a[0] + (b[0] - a[0]) * k / n), cy = gy(a[1] + (b[1] - a[1]) * k / n);
      for (let y = Math.floor(cy - rad); y <= cy + rad; y++) for (let x = Math.floor(cx - rad); x <= cx + rad; x++)
        if (x >= 0 && y >= 0 && x < GW && y < GH && (x - cx) ** 2 + (y - cy) ** 2 <= rad * rad + .3) ink[id(x, y)] = 1;
    }
  }
  const dilate = (m, r) => { const o = m.slice(); for (let k = 0; k < r; k++) { const c = o.slice(); for (let y = 1; y < GH - 1; y++) for (let x = 1; x < GW - 1; x++) { const i = id(x, y); if (!c[i] && (c[i - 1] || c[i + 1] || c[i - GW] || c[i + GW] || (k % 2 && (c[i - GW - 1] || c[i - GW + 1] || c[i + GW - 1] || c[i + GW + 1])))) o[i] = 1; } } return o; };
  const flood = (blocked) => { const o = new Uint8Array(G), q = [0]; o[0] = 1; while (q.length) { const i = q.pop(), x = i % GW, y = i / GW | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = x + dx, b = y + dy; if (a < 0 || b < 0 || a >= GW || b >= GH) continue; const j = id(a, b); if (!o[j] && !blocked[j]) { o[j] = 1; q.push(j); } } } return o; };
  const closeR = 3, fat = dilate(ink, closeR), out = flood(fat);
  const outFat = dilate(out, closeR), mask = new Uint8Array(G);
  for (let i = 0; i < G; i++) mask[i] = ink[i] || !outFat[i] ? 1 : 0;
  // --- distance to edge
  const dt = new Float32Array(G);
  for (let i = 0; i < G; i++) dt[i] = mask[i] ? 1e4 : 0;
  for (let y = 1; y < GH - 1; y++) for (let x = 1; x < GW - 1; x++) { const i = id(x, y); dt[i] = Math.min(dt[i], dt[i - 1] + 1, dt[i - GW] + 1, dt[i - GW - 1] + 1.41, dt[i - GW + 1] + 1.41); }
  for (let y = GH - 2; y > 0; y--) for (let x = GW - 2; x > 0; x--) { const i = id(x, y); dt[i] = Math.min(dt[i], dt[i + 1] + 1, dt[i + GW] + 1, dt[i + GW + 1] + 1.41, dt[i + GW - 1] + 1.41); }
  // --- components, outlines
  const comp = new Int32Array(G), comps = [];
  for (let i = 0; i < G; i++) if (mask[i] && !comp[i]) { const c = comps.length + 1, q = [i], cells = []; comp[i] = c; while (q.length) { const j = q.pop(); cells.push(j); const x = j % GW, y = j / GW | 0; for (const [dx, dy] of N8) { const k = id(x + dx, y + dy); if (mask[k] && !comp[k]) { comp[k] = c; q.push(k); } } } comps.push(cells); }
  const main = comps.reduce((a, c, i) => c.length > comps[a].length ? i : a, 0) + 1;
  const outlines = comps.map((cells, ci) => {
    const c = ci + 1, start = Math.min(...cells), at = (x, y) => comp[id(x, y)] === c; let x = start % GW, y = start / GW | 0, d = 2, pts = [], n = 0, d0 = -1;
    for (;;) { pts.push([x, y]); let k = 0; for (; k < 8; k++) { const e = (d + 5 + k) % 8, [dx, dy] = N8[e]; if (at(x + dx, y + dy)) { if (id(x, y) === start) { if (d0 < 0) d0 = e; else if (d0 === e) k = 9; } if (k < 9) { x += dx; y += dy; d = e; } break; } } if (k >= 8 || ++n > 9000) break; }
    let r = pts.map(p => [(p[0] - pad) * cell + x0, (p[1] - pad) * cell + y0]);
    for (let k = 0; k < 2 && r.length > 6; k++) r = r.map((p, i) => { const a = r[(i + r.length - 1) % r.length], b = r[(i + 1) % r.length]; return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4]; });
    return r.length > 24 ? r.filter((_, i) => i % 2 === 0) : r;
  });
  // --- skeleton (Zhang-Suen)
  const sk = new Uint8Array(G); for (let i = 0; i < G; i++) sk[i] = comp[i] === main ? 1 : 0;
  const thin = () => { for (let ch = true; ch;) { ch = false; for (const st of [0, 1]) { const del = []; for (let y = 1; y < GH - 1; y++) for (let x = 1; x < GW - 1; x++) { const i = id(x, y); if (!sk[i]) continue; const p = N8.map(([a, b]) => sk[id(x + a, y + b)]), n = p.reduce((a, b) => a + b); if (n < 2 || n > 6) continue; let t = 0; for (let k = 0; k < 8; k++) if (!p[k] && p[(k + 1) % 8]) t++; if (t !== 1) continue; if (st ? (p[0] && p[2] && p[6]) || (p[0] && p[4] && p[6]) : (p[0] && p[2] && p[4]) || (p[2] && p[4] && p[6])) continue; del.push(i); } if (del.length) ch = true; for (const i of del) sk[i] = 0; } } };
  thin();
  const nb = i => { const r = []; for (const [dx, dy] of N8) if (sk[i + dx + dy * GW]) r.push(i + dx + dy * GW); return r; };
  const arms = i => { let t = 0; const x = i % GW, y = i / GW | 0, p = N8.map(([a, b]) => sk[id(x + a, y + b)]); for (let k = 0; k < 8; k++) if (!p[k] && p[(k + 1) % 8]) t++; return t; };
  const trace = e => { const path = [e], seen = new Set(path); let i = e; for (;;) { const n = nb(i).filter(j => !seen.has(j)); if (!n.length) return { path, end: true }; n.sort((a, b) => arms(b) - arms(a)); const j = n.find(k => arms(k) >= 3) ?? n[0]; path.push(j); seen.add(j); if (arms(j) >= 3) return { path, end: false }; i = j; } };
  const ends = () => { const r = []; for (let i = 0; i < G; i++) if (sk[i] && nb(i).length === 1) r.push(i); return r; };
  const minLen = Math.max(6, .1 * big / cell);
  for (let pass = 0; pass < 40; pass++) {
    const c = ends().map(trace).filter(t => !t.end).map(t => { const j = t.path[t.path.length - 1]; return { ...t, score: t.path.length - dt[j] * 1.25 }; }).filter(t => t.score < minLen).sort((a, b) => a.score - b.score)[0];
    if (!c) break; for (const i of c.path.slice(0, -1)) sk[i] = 0; thin();
  }
  // --- limbs
  const U = i => [(i % GW - pad) * cell + x0, ((i / GW | 0) - pad) * cell + y0];
  let limbs = [];
  const es = ends();
  for (const e of es) {
    const t = trace(e); let path = t.path.slice().reverse();
    if (t.end) { // one long line: if both feet are down it is a pair of legs
      const top = path.reduce((a, i, k) => (i / GW | 0) < (path[a] / GW | 0) ? k : a, 0), ya = U(path[0])[1], yb = U(path.at(-1))[1];
      if (ya < y0 + h * .75 || yb < y0 + h * .75 || top < 6 || top > path.length - 6) continue;
      path = path.slice(top);
    } else { // the limb starts where the shape stops being body-thick
      const o = path.slice(path.length >> 1).map(i => dt[i]).sort((a, b) => a - b), m = o[o.length >> 1], lim = Math.max(m * 1.8, m + 2.5); let k = 0; path.forEach((i, n) => { if (n < path.length * .7 && dt[i] > lim) k = n; }); path = path.slice(k); }
    if (path.length < 6) continue;
    const R = U(path[0]), T = U(path.at(-1)), M = U(path[path.length >> 1]);
    limbs.push({ path, R, T, M, len: path.length * cell, tipR: Math.max(...path.slice(-Math.max(4, path.length * .5 | 0)).map(i => dt[i])) * cell });
  }
  const wide = w > h * 1.25;
  const med = limbs.map(l => l.tipR).sort((a, b) => a - b)[limbs.length >> 1] || 0;
  let head = limbs.filter(l => l.tipR > med * 1.5 && l.tipR > .045 * big && l.T[1] < y0 + h * .6).sort((a, b) => b.tipR - a.tipR)[0];
  for (const l of limbs) {
    const dx = l.T[0] - l.R[0], dy = l.T[1] - l.R[1], ty = (l.T[1] - y0) / h;
    l.kind = l === head ? 'head' : ty > .74 && dy > .45 * Math.hypot(dx, dy) ? 'leg' : ty < .3 && Math.abs(dx) < Math.abs(dy) * .55 ? 'top' : 'side';
    l.ang = Math.atan2(dy, dx); l.sgn = Math.sign(dx) || 1;
  }
  // a stick figure whose head is an outline with a topmost thin stroke still counts
  if (!head) { const t = limbs.filter(l => l.kind === 'top'); if (t.length === 1 && t[0].len < h * .5) { head = t[0]; head.kind = 'head'; } }
  let legs = limbs.filter(l => l.kind === 'leg').sort((a, b) => a.T[0] - b.T[0]);
  if (legs.length === 1) { legs[0].kind = 'body'; limbs = limbs.filter(l => l.kind !== 'body'); legs = []; }
  legs.forEach((l, i) => { l.phase = legs.length === 4 ? [0, Math.PI, Math.PI * .9, .1][i] : i % 2 * Math.PI; });
  const four = legs.length >= 3 || (legs.length === 2 && wide);
  limbs.forEach(l => { if (l.kind === 'side') l.kind = four || (wide && !legs.length) ? 'tail' : 'arm'; });
  // --- bind every cell to its nearest bone, along the inside of the shape
  const lab = new Int16Array(G).fill(-1), uu = new Float32Array(G); let q = [];
  for (let i = 0; i < G; i++) if (sk[i]) { lab[i] = 0; q.push(i); }
  limbs.forEach((l, k) => l.path.forEach((i, n) => { lab[i] = k + 1; uu[i] = n / (l.path.length - 1); if (!sk[i]) q.push(i); }));
  limbs.forEach((l, k) => l.path.forEach((i, n) => { if (n > 1) for (const j of nb(i)) if (lab[j] === 0) { lab[j] = k + 1; uu[j] = uu[i]; } }));
  const spread = ok => { while (q.length) { const nq = []; for (const i of q) { const x = i % GW, y = i / GW | 0; for (const [dx, dy] of N8) { const a = x + dx, b = y + dy; if (a < 0 || b < 0 || a >= GW || b >= GH) continue; const j = id(a, b); if (lab[j] < 0 && ok(j)) { lab[j] = lab[i]; uu[j] = uu[i]; nq.push(j); } } } q = nq; } };
  spread(j => mask[j]); for (let i = 0; i < G; i++) if (lab[i] >= 0) q.push(i); spread(() => true);
  const bind = p => { const i = id(clamp(Math.round(gx(p[0])), 0, GW - 1), clamp(Math.round(gy(p[1])), 0, GH - 1)); return [lab[i], uu[i]]; };
  // --- eyes: small closed marks inside the upper part
  const cand = strokes.map((s, i) => { const b = box(s), z = Math.max(b[2] - b[0], b[3] - b[1]), c = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; return { i, z, c, dep: dt[id(clamp(Math.round(gx(c[0])), 0, GW - 1), clamp(Math.round(gy(c[1])), 0, GH - 1))] * cell, w: b[2] - b[0], h: b[3] - b[1] }; })
    .filter(s => strokes.length > 1 && s.z < Math.max(Math.min(26, big * .2), big * .13) && s.z < big * .3 && s.w < Math.max(20, s.h * 2.4) && s.c[1] < y0 + h * .62 && s.dep > s.z * .5 + 3);
  const groups = []; for (const c of cand.sort((a, b) => b.z - a.z)) { const g = groups.find(g => dist(g.c, c.c) < g.z * .6 + 2); g ? g.m.push(c.i) : groups.push({ c: c.c, z: c.z, m: [c.i] }); }
  let eyes = [], best = 1e9;
  for (let a = 0; a < groups.length; a++) for (let b = a + 1; b < groups.length; b++) { const p = groups[a], r = groups[b], dx = Math.abs(p.c[0] - r.c[0]), dy = Math.abs(p.c[1] - r.c[1]); if (dx < 6 || dy > dx * .5) continue; const sc = dy / dx + Math.abs(p.z - r.z) / (p.z + r.z + 8) * 1.5 + (p.c[1] + r.c[1] - 2 * y0) / h * .7; if (sc < best && sc < 1.6) { best = sc; eyes = [p, r]; } }
  if (!eyes.length && groups.length && groups.length <= 2) eyes = [groups.sort((a, b) => a.c[1] - b.c[1])[0]];
  let made = false, ex, ey, er;
  if (!eyes.length) {
    made = true; let bi = -1, bs = -1;
    for (let i = 0; i < G; i++) if (comp[i] === main) { const v = ((i / GW | 0) - pad) * cell / h; const s = Math.min(dt[i] * cell, big * .27) - v * big * .3 + (head && lab[i] === limbs.indexOf(head) + 1 ? big * .3 : 0); if (v < .7 && s > bs) { bs = s; bi = i; } }
    [ex, ey] = U(bi); er = Math.max(dt[bi] * cell, big * .055); er = Math.min(er, big * .22);
    let hit = 0, n = 0; const R = Math.max(2, er * .6 / cell); for (let y = -R | 0; y <= R; y++) for (let x = -R | 0; x <= R; x++) { const j = bi + x + y * GW; if (j >= 0 && j < G) { n++; hit += ink[j]; } }
    eyes = [-1, 1].map(s => ({ c: [ex + s * er * .36, ey - er * .08], z: er * .26, m: [] })); eyes.dark = hit / n > .34; if (eyes.dark) { const g = Math.max(er * .34, big * .115); eyes.forEach((e, i) => { e.c[0] = ex + (i ? 1 : -1) * g * 1.15; e.z = g; }); }
  }
  const eyeOf = new Map(); eyes.forEach((e, k) => e.m.forEach(i => eyeOf.set(i, k)));
  const headY = eyes.length ? eyes.reduce((a, e) => a + e.c[1], 0) / eyes.length : y0 + h * .2;
  const cx = (x0 + x1) / 2;
  const loc = p => [p[0] - cx, p[1] - y1];
  const pack = p => { const [l, u] = bind(p); return { p: loc(p), l, u }; };
  const L = limbs.map(l => ({ kind: l.kind, R: loc(l.R), M: loc(l.M), T: loc(l.T), ang: l.ang, sgn: l.sgn, len: l.len, phase: l.phase || 0 }));
  // which way was it drawn facing? eyes or a head sitting off centre tell us; 0 = cannot tell
  const mid = (x0 + x1) / 2, fx = !made ? eyes.reduce((a, e) => a + e.c[0], 0) / eyes.length : head ? head.T[0] : mid, off = (fx - mid) / w;
  const facing = Math.abs(off) > .11 && w > h * .7 ? Math.sign(off) : 0;
  return {
    facing, w, h, big, cx, pen, frac: big / 1000, wide, four, limbs: L, legs: legs.length, arms: L.filter(l => l.kind === 'arm').length, hasHead: !!head,
    hip: legs.length ? clamp((y1 - Math.min(...legs.map(l => l.R[1]))) / h, .05, .7) : .08,
    strokes: strokes.map((s, i) => ({ eye: eyeOf.has(i) ? eyeOf.get(i) : -1, pts: s.map(pack) })),
    outlines: outlines.map(o => o.map(pack)),
    eyes: eyes.map(e => ({ ...pack(e.c), z: e.z })), madeEyes: made, darkEyes: !!eyes.dark,
    eyeH: clamp((y1 - headY) / h, .1, 1), kind: legs.length ? (four ? 'four legs' : 'two legs') : L.length ? 'limbs, no legs' : 'one piece'
  };
}
