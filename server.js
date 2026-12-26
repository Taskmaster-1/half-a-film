// Local pairing server. Holds each half privately and only sends them out once both are in.
import { join, normalize, sep } from 'path';
const PORT = +(process.env.PORT || 5304), ROOT = join(import.meta.dir, 'public'), GRACE = +(process.env.GRACE || 20000), IDLE = 2 * 3600e3;
const ACTIONS = new Set(['runs in', 'trips', 'bows', 'steals', 'flies', 'dances', 'hides', 'sneezes']), rooms = new Map();
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', woff2: 'font/woff2', txt: 'text/plain' };
const code = () => { const a = 'abcdefghjkmnpqrstuvwxyz23456789'; return [...crypto.getRandomValues(new Uint8Array(8))].map(v => a[v % a.length]).join(''); };
const send = (s, m) => { try { s.ws?.send(JSON.stringify(m)); } catch {} };
export function checkHalf(h) { // never trust a drawing
  if (!h || !ACTIONS.has(h.action) || !Array.isArray(h.strokes) || h.strokes.length > 400) return null; let n = 0; const strokes = [];
  for (const s of h.strokes) { if (!Array.isArray(s)) return null; const o = []; for (const p of s) { if (!Array.isArray(p) || !Number.isFinite(p[0]) || !Number.isFinite(p[1])) return null; if (++n > 12000) return null; o.push([Math.max(0, Math.min(1000, p[0])), Math.max(0, Math.min(1000, p[1]))]); } if (o.length) strokes.push(o); }
  return strokes.length ? { action: h.action, strokes, name: String(h.name || '').replace(/[\u0000-\u001f]/g, '').slice(0, 16) } : null;
}
const tell = r => r.seats.forEach((s, i) => { const o = r.seats[1 - i]; send(s, { t: 'friend', state: !o ? 'none' : !o.ws ? (o.half ? 'done' : o.gone ? 'left' : 'dropped') : o.half ? 'done' : o.state }); });
const roll = r => { if (r.seats[0]?.half && r.seats[1]?.half) r.seats.forEach(s => send(s, { t: 'film', a: r.seats[0].half, b: r.seats[1].half, scene: r.scene, seed: r.seed })); };
const server = Bun.serve({
  port: PORT, hostname: process.env.HOST || '127.0.0.1',
  async fetch(q, sv) {
    const u = new URL(q.url);
    if (u.pathname === '/ws') return sv.upgrade(q, { data: {} }) ? undefined : new Response('no', { status: 400 });
    let p; try { p = normalize(decodeURIComponent(u.pathname)); } catch { return new Response('no', { status: 400 }); }
    if (p === sep || p.startsWith('/with/')) p = '/index.html'; const full = join(ROOT, p); if (!full.startsWith(ROOT + sep)) return new Response('no', { status: 403 });
    const f = Bun.file(full); return await f.exists() ? new Response(f, { headers: { 'content-type': TYPES[full.split('.').pop()] || 'application/octet-stream', 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' } }) : new Response('Nothing here.', { status: 404 });
  },
  websocket: {
    maxPayloadLength: 600000, idleTimeout: 60,
    message(ws, raw) {
      let m; try { m = JSON.parse(raw); } catch { return; } if (!m) return; const d = ws.data;
      if (m.t === 'make' && !d.room) { if (rooms.size > 5000) return; const id = code(), key = code() + code(), r = { id, seats: [{ key, ws, state: 'drawing' }], scene: Math.random() * 6 | 0, seed: 1 + Math.random() * 999 | 0, at: Date.now() }; rooms.set(id, r); d.room = r; d.i = 0; ws.send(JSON.stringify({ t: 'seat', room: id, key, i: 0 })); return tell(r); }
      if (m.t === 'join' && !d.room) {
        const r = rooms.get(String(m.room)); if (!r) return ws.send(JSON.stringify({ t: 'no', why: 'gone' }));
        let i = r.seats.findIndex(s => s && m.key && s.key === m.key); if (i < 0) { i = !r.seats[0] || r.seats[0].free ? 0 : !r.seats[1] || r.seats[1].free ? 1 : -1; if (i < 0) return ws.send(JSON.stringify({ t: 'no', why: 'full' })); r.seats[i] = { key: code() + code(), ws, state: 'drawing' }; } else { const S = r.seats[i], old = S.ws; S.ws = ws; if (old && old !== ws) { old.data = {}; old.close(); } clearTimeout(S.timer); S.gone = S.free = false; }
        d.room = r; d.i = i; r.at = Date.now(); ws.send(JSON.stringify({ t: 'seat', room: r.id, key: r.seats[i].key, i, have: !!r.seats[i].half })); tell(r); return roll(r);
      }
      const r = d.room; if (!r) return; const s = r.seats[d.i]; r.at = Date.now();
      if (m.t === 'state' && ['drawing', 'choosing'].includes(m.state)) { s.state = m.state; tell(r); }
      else if (m.t === 'half') { if (s.half) return send(s, { t: 'got' }); const h = checkHalf(m.half); if (!h) return send(s, { t: 'no', why: 'empty' }); s.half = h; send(s, { t: 'got' }); tell(r); roll(r); }
      else if (m.t === 'scene' && Number.isInteger(m.scene) && r.seats[0]?.half && r.seats[1]?.half) { r.scene = ((m.scene % 6) + 6) % 6; roll(r); }
      else if (m.t === 'ping') send(s, { t: 'pong' });
    },
    close(ws) { const { room: r, i } = ws.data || {}; if (!r) return; const s = r.seats[i]; if (!s || s.ws !== ws) return; s.ws = null; tell(r); if (!s.half) s.timer = setTimeout(() => { s.gone = s.free = true; tell(r); }, GRACE); }
  }
});
setInterval(() => { for (const [k, r] of rooms) if (Date.now() - r.at > IDLE) rooms.delete(k); }, 60e3).unref?.();
console.log(`Half a Film: http://localhost:${server.port}`);
