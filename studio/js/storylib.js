// Aide d'écriture d'une histoire : acteurs (pistes de déplacement / pose / visage), objets, caméras, ambiance, bruitages
import { relax } from './warp.js';
export const PI = Math.PI;
const wrap = a => { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; };
export const heading = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]);   // cap (rotation y) pour aller de [x,z] vers [x,z] ; le personnage regarde +z à ry = 0
export const dist2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export function createStory() {
  const ST = { total: 60, actors: {}, things: {}, shots: [], env: [], bubbles: [], texts: [], sfx: [], beds: [], signs: [], flashes: [], fades: [], houseT: {}, shopT: 1e9, hud: [], buzz: [], lit: {}, litDefault: {}, door: [], fx: [], bankLight: [], voice: false, stage: 'village' };
  const S = { ST };
  // ---------- acteurs ----------
  const mkActor = (name, kind, opts, x, z, ry) => { const a = { name, kind, opts, move: [{ t: 0, p: [x, opts.y || 0, z], ry, walk: false }], pose: [{ t: 0, n: 'idle', bl: 0 }], face: [{ t: 0, f: 'neutral' }], vis: [{ t: 0, v: true }], hold: [{ t: 0, h: null }], hat: [{ t: 0, on: true }] }; ST.actors[name] = a; return a; };
  S.person = (name, opts, x = 0, z = 0, ry = 0) => mkActor(name, 'person', opts, x, z, ry);
  S.mouse = (name, opts, x = 0, z = 0, ry = 0) => mkActor(name, 'mouse', opts || {}, x, z, ry);
  S.cat = (name, opts, x = 0, z = 0, ry = 0) => mkActor(name, 'cat', opts || {}, x, z, ry);
  const last = a => a.move[a.move.length - 1];
  S.pos = name => { const k = last(ST.actors[name]); return [k.p[0], k.p[2]]; };
  const push = (a, k) => { a.move.push(k); };
  // se place instantanément (téléportation) à l'instant t
  S.at = (name, t, x, z, ry, y) => { const a = ST.actors[name], c = last(a); if (c.t < t - .002) push(a, { t: t - .001, p: c.p, ry: c.ry, walk: false }); push(a, { t, p: [x, y ?? c.p[1], z], ry: ry ?? c.ry, walk: false }); return t; };
  // tourne sur place vers un cap (radians) ou vers un point [x,z]
  S.turn = (name, t, to, dur = .3, ease = 'smooth') => { const a = ST.actors[name], c = last(a); const ry = Array.isArray(to) ? heading([c.p[0], c.p[2]], to) : to; const t0 = Math.max(t, c.t); push(a, { t: t0, p: c.p, ry: c.ry, walk: false, ease }); push(a, { t: t0 + dur, p: c.p, ry: c.ry + wrap(ry - c.ry), walk: false }); return t0 + dur; };
  // marche en suivant des points [x,z] ; renvoie l'instant d'arrivée. o: gait, v (vitesse m/s), turn (durée du demi-tour), y
  S.go = (name, t, pts, o = {}) => {
    const a = ST.actors[name]; const gaitName = o.gait || (a.kind === 'mouse' ? 'mouse' : a.kind === 'cat' ? 'cat' : 'walk'); const V = o.v || ({ walk: 1.2, slow: .8, run: 2.6, tiptoe: .6, kid: 1.3, mouse: .55, cat: .9 }[gaitName] || 1.2);
    let c = last(a); let tt = Math.max(t, c.t); if (c.t < tt - .002) push(a, { t: tt, p: c.p, ry: c.ry, walk: false }); let cp = [c.p[0], c.p[2]], cry = c.ry, cy = c.p[1];
    for (const pt of pts) {
      const d = dist2(cp, pt); if (d < 1e-4) continue; const h = cry + wrap(heading(cp, pt) - cry);
      if (Math.abs(h - cry) > .06) { const td = o.turn ?? (a.kind === 'person' ? .22 : .12); push(a, { t: tt, p: [cp[0], cy, cp[1]], ry: cry, walk: false, ease: 'smooth' }); tt += td; cry = h; }
      const dur = d / V; push(a, { t: tt, p: [cp[0], cy, cp[1]], ry: cry, walk: true, ease: o.ease || 'lin', gait: gaitName }); tt += dur; cp = pt; if (pt[2] !== undefined) cy = pt[2];
    }
    push(a, { t: tt, p: [cp[0], cy, cp[1]], ry: cry, walk: false, ease: 'smooth' }); if (o.ry !== undefined) { const h = cry + wrap(o.ry - cry); push(a, { t: tt + (o.turnEnd ?? .25), p: [cp[0], cy, cp[1]], ry: h, walk: false }); tt += o.turnEnd ?? .25; }
    return tt;
  };
  S.pose = (name, t, n, bl = .2) => { ST.actors[name].pose.push({ t, n, bl }); return t; };
  S.face = (name, t, f) => { ST.actors[name].face.push({ t, f }); return t; };
  S.show = (name, t) => { ST.actors[name].vis.push({ t, v: true }); }; S.hide = (name, t) => { ST.actors[name].vis.push({ t, v: false }); };
  S.hold = (name, t, h) => { ST.actors[name].hold.push({ t, h }); }; S.hat = (name, t, on) => { ST.actors[name].hat.push({ t, on }); };
  // ---------- objets (briques, casquette, feuille) : pistes libres p=[x,y,z], r=[rx,ry,rz], s ----------
  S.thing = (name, kind, v = 0) => { ST.things[name] = { name, kind, v, keys: [{ t: 0, p: [0, -50, 0], r: [0, 0, 0], s: 1, ease: 'smooth' }], vis: [{ t: 0, v: false }] }; return ST.things[name]; };
  S.tk = (name, t, p, r = [0, 0, 0], s = 1, ease = 'smooth') => { const th = ST.things[name]; const l = th.keys[th.keys.length - 1]; if (t > l.t + .002 && ease === 'hold') th.keys.push({ t: t - .001, p: l.p, r: l.r, s: l.s, ease: 'smooth' }); th.keys.push({ t, p, r, s, ease: ease === 'hold' ? 'smooth' : ease }); return t; };
  S.tshow = (name, t) => ST.things[name].vis.push({ t, v: true }); S.thide = (name, t) => ST.things[name].vis.push({ t, v: false });
  // ---------- caméra ----------
  S.shot = (t0, t1, o) => { ST.shots.push({ t0, t1, ...o }); ST.shots.sort((a, b) => a.t0 - b.t0); };
  // ---------- ambiance ----------
  S.env = (t, e, bl = 1.2) => { ST.env.push({ t, e, bl }); ST.env.sort((a, b) => a.t - b.t); };
  S.sign = (t, txt) => { ST.signs.push({ t, txt }); ST.signs.sort((a, b) => a.t - b.t); };
  S.bubble = (t, dur, who, k) => { ST.bubbles.push({ t, dur, who, k }); };
  S.text = (t0, t1, txt, style = 'intro', o = {}) => { ST.texts.push({ t0, t1, txt, style, ...o }); };
  S.flash = (t, a = .8) => { ST.flashes.push({ t, a }); };
  S.fade = (t0, t1, a0, a1, color = '#000') => { ST.fades.push({ t0, t1, a0, a1, color }); };
  S.sfx = (t, k, o = {}) => { ST.sfx.push({ t, k, ...o }); };
  S.bed = (t0, t1, k, v = 1, o = {}) => { ST.beds.push({ t0, t1, k, v, ...o }); };
  S.houseAppear = (i, t) => { ST.houseT[i] = t; };
  S.shopAt = t => { ST.shopT = t; };
  S.total = t => { ST.total = t; };
  // Recale l'histoire (écrite sur une voix de référence : temps u) sur une autre voix (temps réel t de la vidéo finale).
  // pairs = [[t réel, u d'écriture, poids], …] (dernier repère = fin) ; S.total() doit recevoir la durée RÉELLE.
  S.warp = (pairs, o = {}) => { const R = relax(pairs, o); ST.warp = { pts: R.pts, utotal: R.anchors[R.anchors.length - 1].u, err: R.err, anchors: R.anchors.map(a => [a.t, a.u, a.w]) }; return R; };
  S.useCity = () => { ST.stage = 'city'; }; S.useSets = () => { ST.stage = 'sets'; }; S.useVoice = () => { ST.voice = true; };
  S.look = o => Object.assign(ST, o);   // { mono: true (image 3D en noir et blanc), accent: '#f2c14e' (sous-titres), accent2: … (mots en valeur des cartes) }
  S.tag = (t, dur, who, txt, size = 1) => { ST.bubbles.push({ t, dur, who, k: 'tag:' + txt, size }); };   // pastille de texte au-dessus d'un personnage « NOM|rôle »
  S.hud = (t, label, from, to, o = {}) => { ST.hud.push({ t, label, from, to, ...o }); ST.hud.sort((a, b) => a.t - b.t); }; S.hudHide = t => { ST.hud.push({ t, hide: true }); ST.hud.sort((a, b) => a.t - b.t); };
  S.lit = (id, t, v) => { (ST.lit[id] = ST.lit[id] || []).push({ t, v }); ST.lit[id].sort((a, b) => a.t - b.t); }; S.litDefault = (id, v) => { ST.litDefault[id] = v; };
  S.doorAngle = (t, v) => { ST.door.push({ t, v }); ST.door.sort((a, b) => a.t - b.t); };
  S.buzz = (t0, t1) => { ST.buzz.push({ t0, t1 }); };
  S.fx = (t0, t1, k, o = {}) => { ST.fx.push({ t0, t1, k, ...o }); }; S.bankLight = (t0, t1, pos, i) => { ST.bankLight.push({ t0, t1, pos, i }); };
  return S;
}
