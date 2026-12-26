// What each action looks like. u runs 0..1 over the beat; e.d is the direction of travel.
import { clamp, sm } from './rig.js';
export const ACTIONS = ['runs in', 'trips', 'bows', 'steals', 'flies', 'dances', 'hides', 'sneezes'];
export const HIT = { 'runs in': .66, trips: .6, bows: .62, steals: .68, flies: .78, dances: .55, hides: .62, sneezes: .72 };
const lerp = (a, b, t) => a + (b - a) * t, out3 = t => 1 - (1 - clamp(t)) ** 3, in2 = t => clamp(t) ** 2;
export const bump = (a, b, c, d, v) => sm(a, b, v) * (1 - sm(c, d, v));
export const spring = s => s <= 0 ? 0 : Math.exp(-s * 6) * Math.sin(s * 22);
export const hop = (a, b, v) => { const t = (v - a) / (b - a); return t > 0 && t < 1 ? 4 * t * (1 - t) : 0; };
const smooth = t => sm(0, 1, t);

export function perform(name, p, u, e) {
  const { d, mark, off, H, W } = e, D = e.dur, from = e.enter ? off : mark, travel = Math.abs(mark - from);
  const steps = Math.max(1, Math.round(travel / Math.max(70, Math.min(W, H) * .75)));
  const walkIn = (a, b, amp = .8) => { const t = clamp((u - a) / (b - a)); p.x = lerp(from, mark, 1 - (1 - t) ** 1.35); p.stride = e.enter ? amp * (1 - sm(.88, 1, t)) : 0; p.walk = t * steps * Math.PI; p.lean += .07 * d * p.stride; };
  p.look = [d * .9, 0];
  if (name === 'runs in') {
    const h = .66; if (e.enter) { const t = clamp(u / h); p.x = lerp(from, mark + d * 26 * Math.sin(clamp((u - .5) / .3) * Math.PI), t ** .92); } else p.x = mark - d * 60 * Math.sin(clamp(u / h) * Math.PI);
    const run = 1 - sm(h - .06, h, u); p.walk = u * D * 15; p.stride = 1.15 * run; p.lean = .3 * d * run - (u > h ? .5 * d * Math.exp(-(u - h) * 9) * Math.cos((u - h) * 24) : 0); p.sy = 1 - .14 * bump(h - .04, h + .02, h + .06, h + .16, u); p.arm = .25 * run;
  } else if (name === 'trips') {
    const a = .4, b = .6; const t = clamp(u / a); const trip = lerp(from, mark, .55); p.x = u < a ? lerp(from, trip, t) : lerp(trip, mark, out3((u - a) / (b - a)));
    p.walk = t * steps * 3; p.stride = u < a ? (e.enter ? .85 : .3) : 0; p.arm = u < a ? 0 : bump(a, a + .05, .8, .9, u); p.kick = u > a && u < b ? 1 : 0;
    const up = sm(.84, .95, u); p.rot = d * (1.5 * in2((u - a) / (b - a)) * (1 - up) - .16 * spring((u - .95) * 3)); p.y = H * .22 * hop(a, b, u) + H * .16 * hop(.84, .96, u) + H * .05 * hop(b, .67, u);
    p.sy = 1 - .12 * bump(b, b + .02, b + .03, b + .1, u); p.lid = bump(b, b + .02, .76, .8, u); p.wide = bump(a, a + .03, b - .04, b, u); if (u > .95) p.look = [0, 0];
  } else if (name === 'bows') {
    walkIn(0, .42); const k = bump(.46, .62, .74, .92, u); p.bend = d * e.reachB * k - d * .2 * bump(.38, .44, .46, .52, u); p.lid = k * .8; p.arm = -.25 * k; p.sy = 1 + .05 * bump(.38, .44, .46, .52, u);
  } else if (name === 'steals') {
    const t = clamp(u / .56); if (e.enter) { const q = t * 5, st = (Math.floor(q) + smooth((q % 1) * 1.6)) / 5; p.x = lerp(from, mark, Math.min(1, st)); p.walk = Math.min(1, st) * 5 * Math.PI; p.stride = .75 * (1 - sm(.9, 1, t)); }
    p.sy = 1 - .16 * (1 - sm(.56, .66, u)); p.lean = d * (.12 * (1 - sm(.5, .6, u)) + .3 * bump(.6, .68, .7, .78, u) - .14 * sm(.74, .82, u)); p.look = u > .3 && u < .44 ? [-d, 0] : u > .74 ? [Math.sin(u * 9) * .5, -1] : [d, 0]; if (e.loot) p.reach = [e.loot[0], e.loot[1], bump(.58, .67, .9, 1, u)]; p.tilt = -d * .16 * sm(.76, .84, u);
  } else if (name === 'flies') {
    const h = .78, t = clamp(u / h); const T = out3(t * .85) / out3(.85);
    if (e.enter) { p.x = lerp(from, mark, T); p.y = (1 - sm(.55, 1, t)) * 300 + Math.sin(t * 7) * 70 * (1 - t) + (1 - t) * 160; } else { p.x = mark + Math.sin(t * 6.28) * 34; p.y = 230 * Math.sin(t * Math.PI) ** .8; }
    const air = 1 - sm(h - .02, h + .02, u); p.flap = u * D * 21 * air; p.arm = .32 * air; p.kick = .35 * air; p.lean = d * .28 * (1 - t) * air; p.rot = d * .3 * Math.cos(t * 7) * (1 - t) * air; p.sy = 1 + (e.arms ? .03 : .13) * Math.sin(p.flap) * air - .2 * bump(h, h + .03, h + .04, h + .14, u); p.look = [d * .6, .5];
  } else if (name === 'dances') {
    const b = u * D / .48 * Math.PI, on = 1; const t = clamp(u / .5); p.x = lerp(from, mark, 1 - (1 - t) ** 1.4) + Math.sin(b * .5) * 16; p.walk = b; p.stride = .5; p.y = Math.abs(Math.sin(b)) * Math.min(38, H * .13) * on; p.sy = 1 - .1 * Math.cos(b * 2); p.lean = Math.sin(b * .5) * .24; p.tilt = -Math.sin(b * .5) * .3; p.arm = .55 + .4 * Math.sin(b * .5); if (u > .55 && u < .78) p.face = Math.cos((u - .55) / .23 * Math.PI * 2) * p.face; p.lid = .75;
  } else if (name === 'hides') {
    p.x = mark; const eyeUp = H * (1 - e.eyeH) - Math.min(28, H * .1); let y = -H - 60; // how far it is sunk below the ground line
    const peek = -(H - Math.min(H * .95, H - eyeUp + H * .02)); const pk = -H * e.eyeH + Math.min(26, H * .14);
    y = lerp(-H - 60, pk, bump(.1, .2, .42, .47, u)); p.look = u < .28 ? [-1, 0] : [1, 0]; if (u > .47) p.look = [0, 0];
    if (u > .55) { y = u < .8 ? lerp(-H - 60, 0, out3((u - .55) / .1)) + H * .5 * hop(.58, .8, u) : 0; p.sy = 1 + .22 * bump(.55, .6, .66, .74, u) - .2 * bump(.79, .82, .83, .92, u); p.arm = bump(.56, .62, .8, .95, u); p.wide = bump(.6, .64, .7, .76, u) * .3; p.look = [d, 0]; }
    if (!e.enter && u < .1) y = lerp(0, -H - 60, in2(u / .1)); p.y = y; p.clip = y < 0; void peek;
  } else if (name === 'sneezes') {
    walkIn(0, .34); const h = .72, b = sm(.38, .5, u) * .5 + sm(.55, .68, u) * .5, before = 1 - sm(h - .02, h + .01, u), snap = u > h - .02 ? Math.exp(-Math.max(0, u - h) * 9) : 0;
    p.lean = -d * .3 * b * before - d * .05 * snap; p.sy = 1 + .15 * b * before - .22 * snap; p.bend = d * 1.15 * snap * Math.min(1, e.reachB / 1.1) - d * .15 * b * before; p.lid = Math.max(b > .3 ? before * .95 : 0, snap > .4 ? 1 : 0); p.x = mark - d * (e.enter || 1 ? 55 : 0) * snap * sm(h, h + .04, u); p.arm = .5 * b * before; p.tilt = -d * .3 * b * before; if (u > .9) p.look = [0, 0];
  }
}

// How the other one takes it. s = seconds since the moment of contact, w = direction away from the source.
export function react(name, p, s, w, H, sx) {
  if (s < 0) { return; } p.look = [-w, 0];
  const damp = Math.exp(-s * 4.2);
  if (name === 'runs in') { p.lean += w * .55 * damp * Math.cos(s * 9); if (s < .55) p.face *= Math.cos(s / .55 * Math.PI * 2); p.x += w * 34 * damp * sm(0, .08, s); p.wide = 1 - sm(.3, .7, s); p.arm = .7 * damp; }
  else if (name === 'trips') { p.y += H * .16 * hop(0, .3, s); p.wide = 1 - sm(.35, .6, s); p.look = [-w, 1]; p.bend += -w * .55 * bump(.35, .6, 9, 10, s); p.tilt = w * .3 * sm(.4, .6, s) * (1 - sm(.9, 1.1, s)); }
  else if (name === 'bows') { p.lean += w * .42 * damp * Math.cos(s * 8); p.x += w * 24 * damp * sm(0, .06, s); p.lid = s < .22 ? 1 : 0; p.bend += -w * .8 * bump(.42, .6, .75, .95, s); }
  else if (name === 'steals') { p.look = s < .3 ? [sx, -.2] : [-w, 0]; p.wide = bump(.28, .33, .6, .8, s); p.y += H * .14 * hop(.3, .52, s) + H * .08 * hop(.54, .7, s); p.lean += -w * .25 * sm(.55, .75, s); p.arm = .8 * bump(.28, .35, .7, .9, s); }
  else if (name === 'flies') { p.sy *= 1 - .28 * bump(-.01, .05, .16, .36, s); p.wide = bump(0, .06, .3, .5, s); p.lean += w * .28 * damp; p.y += H * .07 * hop(.34, .5, s); }
  else if (name === 'dances') { const g = sm(0, .7, s), b = s / .48 * Math.PI; p.lean += Math.sin(b * .5) * .2 * g; p.y += Math.abs(Math.sin(b)) * Math.min(30, H * .1) * g; p.stride = .35 * g; p.walk = b; p.arm = .4 * g; p.look = [-w, .3 * (1 - g)]; }
  else if (name === 'hides') { p.y += H * .5 * hop(0, .42, s); p.kick = s < .42 ? 1 : 0; p.arm = 1 - sm(.3, .6, s); p.wide = 1 - sm(.45, .7, s); p.sy *= 1 - .24 * bump(.4, .45, .47, .62, s); p.x += w * 26 * sm(0, .3, s) * (1 - sm(.7, 1, s)); }
  else if (name === 'sneezes') { const f = sm(0, .34, s), back = sm(.62, .98, s); p.x += w * 165 * out3(s / .36) * (1 - back); p.rot += w * Math.PI * 2 * f; p.y += H * .3 * hop(0, .36, s); p.kick = s < .36 ? 1 : 0; p.stride = .8 * bump(.62, .66, .9, .98, s); p.walk = s * 20; p.wide = 1 - sm(.4, .6, s); p.sy *= 1 - .2 * bump(.33, .38, .4, .5, s); p.arm = f * (1 - back); }
}
