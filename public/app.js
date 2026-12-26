import { buildRig, isEmpty } from './rig.js'; import { makeFilm, SCENES, W, H, DUR, FPS } from './film.js'; import { ACTIONS, perform, HIT } from './acts.js';
import { solve, size, freshPose, drawActor, PAPER } from './actor.js'; import { score } from './sound.js'; import { paper } from './art.js'; import { SAMPLE } from './sample.js';
const app = document.querySelector('#app'), noteEl = document.querySelector('#note'), LIMIT = 30, calm = matchMedia('(prefers-reduced-motion: reduce)');
let cleanup = [], AC, S = {}; // S: the film being made
const el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
const note = (m, ms = 0) => { noteEl.textContent = m || ''; clearTimeout(note.t); if (ms) note.t = setTimeout(() => noteEl.textContent = '', ms); };
const screen = (name, html) => { cleanup.forEach(f => f()); cleanup = []; S.screen = name; app.replaceChildren(el(html)); app.querySelector('h1,h2')?.setAttribute('tabindex', '-1'); if (name !== 'home') app.querySelector('h1,h2')?.focus({ preventScroll: true }); scrollTo(0, 0); return s => app.querySelector(s); };
const on = (n, e, f) => n.addEventListener(e, f), key = f => { document.addEventListener('keydown', f); cleanup.push(() => document.removeEventListener('keydown', f)); };
const audio = () => { AC ||= new AudioContext({ latencyHint: 'interactive' }); AC.resume?.(); return AC; };
const loop = f => { let live = true, last = -1; const go = n => { if (!live) return; const k = Math.floor(n / 1000 * FPS); if (k !== last) { last = k; f(n / 1000); } requestAnimationFrame(go); }; requestAnimationFrame(go); cleanup.push(() => live = false); };
const fonts = Promise.all([document.fonts.load('40px Fell'), document.fonts.load('italic 40px Fell')]).catch(() => {});

function home() {
  net.stop(); S = {}; history.replaceState(null, '', '/');
  const $ = screen('home', `<section class="home"><div class="words"><h1>Half a Film</h1><p class="lead">You draw one character. A friend draws the other. Then they meet, for ten seconds.</p><div class="row"><button class="go" id="friend">Make one with a friend</button><button class="line" id="here">Both on this device</button></div><p class="soft">Thirty seconds of drawing each. No peeking.</p></div><figure><canvas class="film" width="540" height="675" role="img" aria-label="A sample film playing without sound"></canvas><figcaption>A sample. We drew both halves of this one.</figcaption></figure></section>`);
  on($('#friend'), 'click', () => { S = { mode: 'net', i: 0 }; net.start(); draw(); }); on($('#here'), 'click', () => { S = { mode: 'here', i: 0, halves: [] }; draw(); });
  const c = $('canvas').getContext('2d'), big = document.createElement('canvas'); big.width = W; big.height = H; const bc = big.getContext('2d');
  fonts.then(() => { let n = 0, f = makeFilm(SAMPLE[0]), t0 = performance.now() / 1000; const put = t => { f.frame(bc, t); c.drawImage(big, 0, 0, 540, 675); }; if (calm.matches) return put(9.6); loop(now => { let t = now - t0; if (t > DUR + .8) { n = (n + 1) % SAMPLE.length; f = makeFilm(SAMPLE[n]); t0 = now; t = 0; } put(Math.min(t, DUR - .01)); }); });
}

function draw() {
  const second = S.i === 1;
  const $ = screen('draw', `<section class="draw"><div class="top"><h2>Draw somebody.</h2><span class="secs" id="secs">${LIMIT} seconds</span></div><div class="fuse" aria-hidden="true"><b id="fuse"></b></div><div class="sheet"><p class="hint" id="hint">A person, a fish, a kettle.<br>Anything at all.<br><br><i>The clock starts when you do.</i></p><span class="edge" style="${second ? 'left:12px' : 'right:12px'}">${second ? '&#8592; the other one is over here' : 'the other one is over here &#8594;'}</span><canvas width="1000" height="1000" tabindex="0" role="img" aria-label="Drawing paper. Use a finger, a pen or a mouse. With a keyboard, arrow keys move the nib and Space puts it down or lifts it."></canvas></div><div class="row" style="justify-content:space-between"><button class="quiet" id="undo">Undo</button><button class="go" id="done" disabled>That\u2019s it</button></div></section>`);
  const cv = $('canvas'), c = cv.getContext('2d'), st = []; let cur = null, pid = null, t0 = 0, over = false, nib = [500, 500], down = false, used = false;
  const paint = () => { c.clearRect(0, 0, 1000, 1000); c.strokeStyle = c.fillStyle = '#26211d'; c.lineWidth = 12; c.lineCap = c.lineJoin = 'round'; for (const s of st) { c.beginPath(); c.moveTo(...s[0]); if (s.length < 2) c.lineTo(s[0][0] + .01, s[0][1]); for (let i = 1; i < s.length; i++) { const a = s[i - 1], b = s[i]; c.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } if (s.length > 1) c.lineTo(...s.at(-1)); c.stroke(); } if (used) { c.strokeStyle = '#a2432c'; c.lineWidth = 4; c.beginPath(); c.arc(nib[0], nib[1], down ? 9 : 18, 0, 7); c.stroke(); } $('#done').disabled = !st.length; };
  const begin = () => { if (!t0) { t0 = performance.now(); $('#hint').remove(); } };
  const pos = e => { const r = cv.getBoundingClientRect(), f = v => Math.max(0, Math.min(1000, Math.round(v * 10) / 10)); return [f((e.clientX - r.left) / r.width * 1000), f((e.clientY - r.top) / r.height * 1000)]; };
  on(cv, 'pointerdown', e => { if (over || pid !== null || e.button) return; e.preventDefault(); begin(); pid = e.pointerId; try { cv.setPointerCapture(pid); } catch {} cur = [pos(e)]; st.push(cur); paint(); });
  on(cv, 'pointermove', e => { if (e.pointerId !== pid || !cur || over) return; for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const p = pos(q), l = cur.at(-1); if (Math.hypot(p[0] - l[0], p[1] - l[1]) > 3) cur.push(p); } paint(); });
  for (const n of ['pointerup', 'pointercancel']) on(cv, n, e => { if (e.pointerId === pid) { pid = null; cur = null; } }); on(cv, 'contextmenu', e => e.preventDefault());
  const undo = () => { if (!over) { st.pop(); cur = null; down = false; paint(); } }; on($('#undo'), 'click', undo);
  on(cv, 'keydown', e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (over) return; if (d) { e.preventDefault(); used = true; const k = e.shiftKey ? 45 : 16; nib = nib.map((v, i) => Math.max(0, Math.min(1000, v + d[i] * k))); if (down) cur.push(nib.slice()); paint(); } else if (e.key === ' ') { e.preventDefault(); used = true; begin(); down = !down; if (down) { cur = [nib.slice()]; st.push(cur); } else cur = null; paint(); } });
  key(e => { if ((e.metaKey || e.ctrlKey) && e.key === 'z') { e.preventDefault(); undo(); } });
  const finish = () => { if (over) return; if (isEmpty(st)) { t0 = 0; down = false; const h = el('<p class="hint" id="hint">There is nothing on the paper yet.<br>Have another thirty seconds.<br><br><i>Even a dot will do.</i></p>'); $('.sheet').prepend(h); $('#secs').textContent = LIMIT + ' seconds'; $('#fuse').style.transform = ''; return; } over = true; S.strokes = st; choose(); };
  on($('#done'), 'click', finish);
  const iv = setInterval(() => { if (!t0 || over) return; const l = LIMIT - (performance.now() - t0) / 1000; $('#secs').textContent = `${Math.max(0, Math.ceil(l))} second${Math.ceil(l) === 1 ? '' : 's'}`; $('#fuse').style.transform = `scaleX(${Math.max(0, l / LIMIT)})`; if (l <= 0) finish(); }, 100); cleanup.push(() => clearInterval(iv));
  net.state('drawing');
}

function choose() {
  net.state('choosing'); let pick = 0, t0 = performance.now() / 1000; const rig = buildRig(S.strokes), sz = size(rig), d = S.i ? -1 : 1, act = { rig, sz, native: d * (rig.facing || d), tint: S.i ? '#5f8190' : '#c9694a' };
  const $ = screen('choose', `<section class="pick"><canvas class="stage" width="720" height="720" role="img" aria-label="Your drawing, trying it out"></canvas><div><h2>And what does it do?</h2><div class="acts" role="radiogroup" aria-label="What it does">${ACTIONS.map((a, i) => `<button role="radio" aria-checked="${!i}" tabindex="${i ? -1 : 0}">${a}</button>`).join('')}</div><label>Its name, if it has one<input id="name" maxlength="16" autocomplete="off" placeholder="${S.i ? 'Somebody Else' : 'Somebody'}"></label><button class="go" id="ok">${S.mode === 'here' && !S.i ? 'Hand it over' : 'That\u2019s the one'}</button></div></section>`);
  const bs = [...app.querySelectorAll('.acts button')], set = (i, f) => { pick = (i + 8) % 8; bs.forEach((b, k) => { b.setAttribute('aria-checked', k === pick); b.tabIndex = k === pick ? 0 : -1; }); if (f) bs[pick].focus(); t0 = performance.now() / 1000; if (calm.matches) still(); };
  bs.forEach((b, i) => { on(b, 'click', () => set(i)); on(b, 'keydown', e => { const k = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 2, ArrowUp: -2 }[e.key]; if (k) { e.preventDefault(); set(pick + k, true); } }); });
  const c = $('canvas').getContext('2d'), pap = paper();
  const put = (t, now) => { const u = Math.min(1, t / 1.9), p = freshPose(0); p.Hh = sz.H; p.look = [d, 0]; perform(ACTIONS[pick], p, u, { d, mark: 0, off: -d * (430 + sz.W / 2), H: sz.H, W: sz.W, dur: 1.9, enter: true, eyeH: rig.eyeH, arms: rig.arms, reachB: 1.4, loot: [d * sz.W * .5, -sz.H * .7] });
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = PAPER; c.fillRect(0, 0, 720, 720); c.setTransform(1, 0, 0, 1, 360, 610); c.strokeStyle = '#8a7c68'; c.lineWidth = 3; c.beginPath(); c.moveTo(-290, 3); c.lineTo(290, 3); c.stroke(); drawActor(c, act, solve(act, p, now), Math.floor(now * 8) % 5); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'multiply'; c.drawImage(pap, 0, 0); c.drawImage(pap, 540, 0); c.drawImage(pap, 0, 540); c.drawImage(pap, 540, 540); c.globalCompositeOperation = 'source-over'; };
  const still = () => put(1.9 * HIT[ACTIONS[pick]], 1); if (calm.matches) still(); else loop(n => put(Math.floor(((n - t0) % 2.7) * 12) / 12, Math.floor(n * 12) / 12));
  const ok = () => { audio(); const h = { strokes: S.strokes, action: ACTIONS[pick], name: $('#name').value.trim() }; if (S.mode === 'net') { S.half = h; net.send(); waiting(); } else { S.halves.push(h); if (!S.i) { S.i = 1; pass(); } else premiere(S.halves[0], S.halves[1], Math.random() * 6 | 0, 1 + Math.random() * 999 | 0); } };
  on($('#ok'), 'click', ok); on($('#name'), 'keydown', e => e.key === 'Enter' && ok());
}
function pass() { const $ = screen('pass', `<section class="mid"><h2>Now pass it to the other one.</h2><p>Your half is put away. Tell them nothing.</p><button class="go">I\u2019m the other one</button></section>`); on($('button'), 'click', draw); }

function waiting() {
  const url = `${location.origin}/with/${S.room || ''}`;
  const $ = screen('wait', `<section class="mid"><h2 id="h"></h2><p id="p"></p><div class="url" id="u" hidden></div><div class="row" style="justify-content:center"><button class="go" id="copy" hidden>Copy the link</button><button class="line" id="self" hidden>Draw the other half myself</button><button class="quiet" id="quit">Give up on this one</button></div></section>`); void url;
  const show = () => { if (S.screen !== 'wait') return; const f = S.friend || 'none', sent = S.sent, link = `${location.origin}/with/${S.room}`; let h, p;
    if (!sent) { h = 'Sending your half.'; p = net.open ? 'A slow connection only makes it later.' : 'The connection dropped. Your drawing is safe here, and we keep trying.'; }
    else if (f === 'none') { h = 'Your half is done.'; p = 'Send this link to one friend. The film plays when they finish theirs.'; }
    else if (f === 'drawing') { h = 'They\u2019re drawing.'; p = 'It takes them half a minute, plus nerves.'; } else if (f === 'choosing') { h = 'They\u2019ve drawn somebody.'; p = 'Now they\u2019re deciding what it does.'; }
    else if (f === 'dropped') { h = 'They\u2019ve gone quiet.'; p = 'Perhaps it\u2019s the connection. We\u2019ll hold their place.'; } else if (f === 'left') { h = 'They left.'; p = 'Your half is safe. Send the link to someone else, or draw the other half yourself.'; } else { h = 'Here it comes.'; p = ''; }
    if ($('#h').textContent !== h) $('#h').textContent = h; $('#p').textContent = p; const l = sent && S.room && (f === 'none' || f === 'left'); $('#u').hidden = $('#copy').hidden = !l; $('#u').textContent = link; $('#self').hidden = !(f === 'left' || (!sent && !net.open)); $('#copy').onclick = () => navigator.clipboard?.writeText(link).then(() => note('Copied.', 1600), () => note('Select the link above and copy it.', 2600)); };
  S.show = show; show(); on($('#quit'), 'click', home); on($('#self'), 'click', () => { const h = S.half; net.stop(); S = { mode: 'here', i: 1, halves: [h] }; draw(); });
}

async function premiere(a, b, scene, seed) {
  await fonts; S.film = { a, b, scene, seed }; const fa = makeFilm({ a, b, scene, seed });
  const $ = screen('film', `<section class="show"><canvas class="film" width="${W}" height="${H}" tabindex="0" role="button" aria-label="${fa.title}. Press to play or pause."></canvas><div class="row" style="justify-content:center"><button class="go" id="save">Save the video</button><button class="line" id="again">Play again</button><button class="quiet" id="new">Make another</button></div><div class="scenes" role="group" aria-label="Same two, different film">${SCENES.map((s, i) => `<button aria-pressed="${i === scene}">${s.title}</button>`).join('')}</div></section>`);
  const cv = $('canvas'), c = cv.getContext('2d', { alpha: false }); let t = 0, playing = false, snd = null, base = 0, busy = null;
  const clock = () => AC && AC.state === 'running' ? AC.currentTime : performance.now() / 1000; let src = clock;
  const stop = () => { playing = false; snd?.stop(); snd = null; }; cleanup.push(stop, () => busy?.abort());
  const play = (from = 0) => { stop(); const ac = AC; if (ac?.state === 'running') { snd = score(ac, ac.currentTime + .06, fa.cues, from); src = () => ac.currentTime - .06; } else src = () => performance.now() / 1000; base = src() - from; t = from; playing = true; };
  fa.frame(c, 0); S.poster = t; if (calm.matches) { fa.frame(c, 9.6); t = DUR; } else play();
  loop(() => { if (!playing) return; t = src() - base; if (t >= DUR) { t = DUR; stop(); } fa.frame(c, Math.max(0, t)); S.t = t; });
  const toggle = () => { audio(); if (playing) stop(); else play(t >= DUR ? 0 : t); }; on(cv, 'click', toggle); on(cv, 'keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); toggle(); } });
  on($('#again'), 'click', async () => { audio(); try { await AC.resume(); } catch {} play(); }); on($('#new'), 'click', home);
  app.querySelectorAll('.scenes button').forEach((x, i) => on(x, 'click', () => { audio(); if (S.mode === 'net' && net.open && S.friend !== 'left') net.msg({ t: 'scene', scene: i }); else premiere(a, b, i, seed); }));
  on($('#save'), 'click', async () => { const b = $('#save'); if (busy) return busy.abort(); busy = new AbortController(); stop(); try { const { exportFilm } = await import('./export.js'); const f = await exportFilm(fa, p => b.textContent = `Printing ${Math.round(p * 100)}%`, busy.signal); S.file = f; if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch (e) { if (e.name !== 'AbortError') down(f); } } else down(f); note('Saved. It\u2019s ready to post.', 2600); } catch (e) { if (e.name !== 'AbortError') { console.error(e); note(e.message, 5000); } } busy = null; if (b.isConnected) b.textContent = 'Save the video'; });
  const down = f => { const a = document.createElement('a'), u = URL.createObjectURL(f); a.href = u; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 60e3); };
}

const net = { ws: null, open: false, tries: 0, on: false,
  start(room) { this.on = true; if (room) S.room = room; this.connect(); },
  stop() { this.on = false; clearTimeout(this.timer); clearInterval(this.beat); if (this.ws) { this.ws.onclose = null; this.ws.close(); this.ws = null; } this.open = false; note(''); },
  msg(m) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m)); }, state(s) { S.stage = s; if (S.mode === 'net') this.msg({ t: 'state', state: s }); },
  send() { if (S.half && !S.sent) this.msg({ t: 'half', half: S.half }); },
  connect() { const ws = this.ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`); let heard = Date.now(); clearInterval(this.beat);
    ws.onopen = () => { this.open = true; this.tries = 0; note(''); this.msg(S.room ? { t: 'join', room: S.room, key: S.key } : { t: 'make' }); this.beat = setInterval(() => { if (Date.now() - heard > 25000) return ws.close(); this.msg({ t: 'ping' }); }, 8000); };
    ws.onclose = () => { if (this.ws !== ws || !this.on) return; this.open = false; clearInterval(this.beat); if (S.screen !== 'film') note('Connection lost. Trying again.'); S.show?.(); this.timer = setTimeout(() => this.connect(), Math.min(8000, 600 * 2 ** this.tries++)); };
    ws.onmessage = e => { heard = Date.now(); const m = JSON.parse(e.data);
      if (m.t === 'seat') { S.room = m.room; S.key = m.key; const was = S.i; S.i = m.i; sessionStorage.setItem('half', JSON.stringify({ room: m.room, key: m.key })); history.replaceState(null, '', '/with/' + m.room); if (m.have) { S.sent = true; if (S.screen !== 'film') waiting(); } else { if (S.stage) this.msg({ t: 'state', state: S.stage }); this.send(); if (S.joining) { S.joining = false; invited(); } else if (was !== m.i && S.screen === 'draw') draw(); } S.show?.(); }
      else if (m.t === 'friend') { S.friend = m.state; if (S.screen === 'film' && (m.state === 'left' || m.state === 'dropped')) note('Your friend has gone. The film is still yours.', 3500); S.show?.(); }
      else if (m.t === 'got') { S.sent = true; S.show?.(); }
      else if (m.t === 'film') { S.sent = true; const f = S.film; if (S.screen === 'film' && f && f.scene === m.scene && f.seed === m.seed) return; premiere(m.a, m.b, m.scene, m.seed); }
      else if (m.t === 'no') { if (m.why === 'empty') { S.half = null; draw(); return note('That sheet arrived blank. Have another go.', 3500); } this.stop(); lost(m.why); } }; }
};
function lost(why) { const $ = screen('lost', `<section class="mid"><h2>${why === 'full' ? 'Somebody got here first.' : 'This one is over.'}</h2><p>${why === 'full' ? 'A film has only two halves, and both are taken.' : 'The link has expired, or was never a link.'}</p><button class="go">Start a new one</button></section>`); on($('button'), 'click', home); }
function invited() { const $ = screen('invited', `<section class="mid"><h1>Half a Film</h1><p>A friend is drawing one character for a ten-second film. You draw the other. You won\u2019t see theirs until it plays.</p><button class="go">Draw my half</button></section>`); on($('button'), 'click', draw); }
const m = location.pathname.match(/^\/with\/([a-z0-9]{4,12})$/);
if (m) { let k; try { k = JSON.parse(sessionStorage.getItem('half')); } catch {} S = { mode: 'net', i: 1, joining: true, key: k?.room === m[1] ? k.key : undefined }; screen('join', '<section class="mid"><h2>Finding your half.</h2></section>'); net.start(m[1]); } else home();
window.__half = { get S() { return S; } }; // read by the tests
