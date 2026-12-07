// Studio v2 — lecteur de storyboard : une vidéo = storyboard.json + voix (voice.json) + synchro labiale (lipsync.json)
import { THREE, W, H, PAL, FONT, OL_PX, clamp, lerp, smooth, ease, easeIO, pop, hash, V3, DEG, loadFonts, rrect } from './core.js';
import { buildWorld, THEME_DEF } from './world.js';
import { buildClaudia, POSES, blendPose } from './presenter.js';
import { makeCard } from './cards.js';
import * as PR from './props.js';

const q = new URLSearchParams(location.search); const VID = q.get('v') || 'v01'; const RS = +(q.get('rs') || 1.5); const FPS = 30;
await loadFonts();
const J = async (u, opt) => { try { const r = await fetch(u); if (!r.ok) return null; return await r.json(); } catch (e) { return null; } };
const [SB, VOICE, LIPS] = await Promise.all([J(`/videos/${VID}/storyboard.json`), J(`/videos/${VID}/build/voice.json`), J(`/videos/${VID}/build/lipsync.json`)]);
if (!SB || !VOICE) throw new Error('storyboard.json ou voice.json introuvable pour ' + VID);

// ---------------- rendu ----------------
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: false });
renderer.setPixelRatio(1); renderer.setSize(Math.round(W * RS), Math.round(H * RS)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(32, W / H, .1, 120);
const world = buildWorld(scene); const C = buildClaudia(); scene.add(C.root);
const comp = document.createElement('canvas'); comp.width = W; comp.height = H; const cx = comp.getContext('2d'); document.body.appendChild(comp);

// ---------------- mots, repères temporels ----------------
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
const SEG = VOICE.segs;
const SHOTS = SB.shots.map(s => Object.assign({}, s));
SHOTS.forEach((s, i) => {
  const L = s.lines || []; s.words = []; L.forEach(li => { if (!SEG[li]) throw new Error(`plan ${s.id} : la ligne ${li} n'existe pas dans script.json (${SEG.length} lignes)`); }); L.forEach(li => (SEG[li].words || []).forEach(w => s.words.push({ w: w.w, n: norm(w.w), a: w.a, b: w.b, line: li })));
  const first = L.length ? SEG[L[0]].start : null; s.t0 = i === 0 ? 0 : Math.max(0, first !== null ? first - (s.lead ?? .22) : 0);
});
SHOTS.forEach((s, i) => { s.t1 = i + 1 < SHOTS.length ? SHOTS[i + 1].t0 : VOICE.total; s.dur = s.t1 - s.t0; s.i = i; });
const TOTAL = VOICE.total;
function at(sh, a, def = 0) {                       // résout un repère : nombre | {say,n,off,edge} | {line,off} | {frac} | {end}
  if (a === undefined || a === null) return sh.t0 + def;
  if (typeof a === 'number') return sh.t0 + a;
  if (a.say !== undefined) { const key = norm(a.say); let n = a.n || 0; for (const w of sh.words) if (w.n === key || (key.length > 3 && w.n.startsWith(key))) { if (n-- === 0) return (a.edge === 'b' ? w.b : w.a) + (a.off || 0); } console.warn('mot introuvable', a.say, 'dans', sh.id); return sh.t0 + (a.fallback || 0); }
  if (a.line !== undefined) return SEG[a.line].start + (a.off || 0);
  if (a.frac !== undefined) return sh.t0 + sh.dur * a.frac;
  if (a.end !== undefined) return sh.t1 - a.end;
  return sh.t0 + def;
}

// ---------------- construction des blocs 3D ----------------
function buildBlock(sh, spec) {
  const t0 = at(sh, spec.at, 0), t1 = spec.out !== undefined ? at(sh, spec.out) : null; let obj, card = null, upd = null; const ty = spec.type;
  if (ty === 'card') {
    const sp = JSON.parse(JSON.stringify(spec)); (sp.rows || []).forEach(r => { if (r.at !== undefined && typeof r.at !== 'number') r.at = Math.max(0, at(sh, r.at) - t0); }); card = makeCard(sp); obj = card.group;
  } else if (ty === 'bars') { sh_resolveItems(sh, spec, t0); obj = PR.bars3d(spec); upd = lt => obj.userData.update(lt); }
  else if (ty === 'pins') { sh_resolveItems(sh, spec, t0); obj = PR.pinMap(spec); upd = lt => obj.userData.update(lt); }
  else if (ty === 'flow') { sh_resolveItems(sh, spec, t0); obj = PR.flow3d(spec); upd = lt => obj.userData.update(lt); }
  else if (ty === 'funnel') { sh_resolveItems(sh, spec, t0); if (spec.tEnd !== undefined && typeof spec.tEnd !== 'number') spec.tEnd = Math.max(0, at(sh, spec.tEnd) - t0); obj = PR.funnel3d(spec); upd = lt => obj.userData.update(lt); }
  else if (ty === 'phone') { sh_resolveItems(sh, spec, t0); obj = PR.phone(spec); upd = lt => obj.userData.update(lt); }
  else if (ty === 'candles' || ty === 'lever') { obj = PR[ty](spec); upd = lt => obj.userData.update(lt); }
  else if (ty === 'word3d') obj = PR.word3d(spec.text, spec);
  else if (ty === 'tag') obj = PR.priceTag(spec.text, spec);
  else if (ty === 'pedestal') obj = PR.pedestal(spec);
  else { if (typeof PR[ty] !== 'function') throw new Error(`type de bloc inconnu : « ${ty} » (plan ${sh.id}) ; types : card bars pins flow word3d tag pedestal ${Object.keys(PR).join(' ')}`); obj = PR[ty](...(spec.args || [])); }
  if (obj.userData.update && !upd && ty !== 'bars' && ty !== 'pins' && ty !== 'funnel' && ty !== 'phone') upd = (lt, t) => obj.userData.update(t);
  const b = { spec, obj, card, upd, t0, t1, id: spec.id, pos: spec.pos || [0, 0, 0], rot: spec.rot || [0, 0, 0], s: spec.s || 1, anim: spec.anim || 'pop', spin: spec.spin || 0, float: spec.float ?? .0, billboard: !!spec.billboard, ph: hash(sh.i * 17 + (spec.pos ? spec.pos[0] : 0) * 3) * 6 };
  obj.visible = false; scene.add(obj); return b;
}
function sh_resolveItems(sh, spec, t0) { for (const k of ['items', 'nodes', 'links']) (spec[k] || []).forEach(it => { if (it.at !== undefined) it.t = Math.max(0, at(sh, it.at) - t0); }); }

SHOTS.forEach(sh => {
  sh.blocks = (sh.blocks || []).map(b => buildBlock(sh, b));
  const byId = {}; sh.blocks.forEach(b => { if (b.id) byId[b.id] = b; }); sh.byId = byId;
  sh.text = (sh.text || []).map(e => Object.assign({}, e, { t0: at(sh, e.at, 0), t1: e.out !== undefined ? at(sh, e.out) : sh.t1 - .05 }));
  sh.sfx = (sh.sfx || []).map(e => Object.assign({}, e, { t: at(sh, e.at, 0) }));
  const pr = sh.pres || { show: false }; sh.pres = pr; pr.arms = (pr.arms || []).map(a => Object.assign({}, a, { t: at(sh, a.at, 0) })).sort((a, b) => a.t - b.t);
  pr.look = (pr.look || []).map(a => Object.assign({}, a, { t: at(sh, a.at, 0) })).sort((a, b) => a.t - b.t);
  pr.expr = (pr.expr || []).map(a => Object.assign({}, a, { t: at(sh, a.at, 0) })).sort((a, b) => a.t - b.t);
});

// ---------------- présentatrice ----------------
const BLINKS = []; { let t = 1.3; while (t < TOTAL + 4) { BLINKS.push(t); t += 2.1 + hash(t * 7.3) * 2.6; } }
const blinkAt = t => { for (const b of BLINKS) { const d = t - b; if (d > -.01 && d < .17) return 1 - Math.abs(d - .075) / .095; if (b > t + 1) break; } return 0; };
function mouthAt(t) {
  if (LIPS) { const f = t * LIPS.fps, i = Math.floor(f), u = f - i, g = a => a[Math.min(a.length - 1, Math.max(0, i))] * (1 - u) + a[Math.min(a.length - 1, Math.max(0, i + 1))] * u; return { open: g(LIPS.open), wide: g(LIPS.wide), round: g(LIPS.round), teeth: g(LIPS.teeth) }; }
  let o = 0; for (const s of SEG) for (const w of (s.words || [])) if (t >= w.a && t <= w.b) o = .25 + .5 * Math.abs(Math.sin((t - w.a) * 22)); return { open: o, wide: .3, round: 0, teeth: .3 };
}
function poseOf(spec, sh, side) {
  if (!spec) return POSES.rest; if (typeof spec === 'string') return POSES[spec] || POSES.rest;
  if (spec.point) { const b = sh.byId[spec.point]; if (!b) return POSES.point_fwd; const w = new THREE.Vector3(...b.pos); const L = C.root.worldToLocal(w.clone()); const sg = (spec.side || side) === 'R' ? -1 : 1; const S = V3(sg * .185, 1.285, 0); const d = L.clone().sub(S); if (spec.off) d.add(V3(...spec.off)); d.y += (spec.up || 0); const len = Math.min(.5, d.length() * .9); d.normalize(); const T = S.clone().addScaledVector(d, len); return { t: [T.x, T.y, T.z], palm: [sg * -1, 0, .3], curl: 1, point: 1, abs: true }; }
  const base = spec.base ? POSES[spec.base] : POSES.rest; return Object.assign({}, base, spec);
}
function armAt(sh, side, t) {
  const A = sh.pres.arms; if (!A.length) return POSES.rest; let i = -1; for (let k = 0; k < A.length; k++) if (A[k].t <= t + 1e-6) i = k;
  const cur = poseOf(i < 0 ? 'rest' : (A[i][side] ?? 'rest'), sh, side), prev = i <= 0 ? poseOf('rest', sh, side) : poseOf(A[i - 1][side] ?? 'rest', sh, side);
  const b = A[Math.max(0, i)]; if (i < 0) return poseOf('rest', sh, side); const u = clamp((t - b.t) / (b.dur || .55)); const bl = blendPose(prev, cur, u);
  // légers mouvements vivants
  const k = side === 'R' ? 0 : 1.7; bl.t = [bl.t[0], bl.t[1] + Math.sin(t * 1.9 + k) * .006, bl.t[2] + Math.sin(t * 1.3 + k) * .006]; return bl;
}
function lookAt(sh, t) {
  const Ls = sh.pres.look; let tgt = 'cam'; for (const l of Ls) if (l.t <= t) tgt = l.to; let p;
  if (tgt === 'cam') p = cam.position.clone(); else if (tgt === 'left') p = V3(-1.5, 1.6, 3); else if (tgt === 'right') p = V3(1.5, 1.6, 3); else if (tgt === 'up') p = V3(0, 3, 3); else if (tgt === 'down') p = V3(0, .8, 3); else if (Array.isArray(tgt)) p = V3(...tgt); else if (sh.byId[tgt]) p = V3(...sh.byId[tgt].pos); else p = cam.position.clone();
  const loc = C.root.worldToLocal(p); loc.y -= 1.58; const yaw = Math.atan2(loc.x, loc.z), pit = -Math.atan2(loc.y, Math.hypot(loc.x, loc.z)); return { yaw: clamp(yaw, -.7, .7), pit: clamp(pit, -.3, .3) };
}
function exprAt(sh, t) { let e = { brow: 0, smile: .6, tilt: 0 }; for (const x of sh.pres.expr) if (x.t <= t) e = Object.assign({}, e, x); return e; }
const lookSmooth = {};

// ---------------- sous-titres, textes ----------------
const chunksOf = ws => { const out = []; let cur = []; ws.forEach((w, i) => { cur.push(w); const end = /[.:;!?]$/.test(w.w) || cur.length >= 4 || (cur.length >= 3 && cur.reduce((a, x) => a + x.w.length, 0) > 17); if (end || i === ws.length - 1) { out.push(cur); cur = []; } }); return out; };
const SUBS = SEG.map(s => ({ ws: s.words || [], ch: chunksOf(s.words || []), a: s.start, b: s.start + s.dur }));
function drawSubs(c, t) {
  const si = SUBS.findIndex((s, i) => t >= s.a - .05 && t < (SUBS[i + 1] ? SUBS[i + 1].a - .05 : TOTAL)); if (si < 0) return; const S = SUBS[si]; if (!S.ws.length || t > S.b + .7) return;
  const cur = S.ch.find(cc => t >= cc[0].a - .02 && t <= cc[cc.length - 1].b + .12) || (t > S.ws[S.ws.length - 1].b ? S.ch[S.ch.length - 1] : S.ch[0]); if (!cur) return;
  const size = 78; c.font = FONT(900, size); const sp = size * .30; const ww = cur.map(w => c.measureText(w.w).width); const tot = ww.reduce((a, b) => a + b, 0) + sp * (cur.length - 1); const scale = Math.min(1, 860 / tot);
  const age = clamp((t - cur[0].a) / .14), pops = .92 + .08 * pop(age);
  c.save(); c.translate(W / 2 - 24, 1385); c.scale(scale * pops, scale * pops); let x = -tot / 2; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.textAlign = 'center';
  cur.forEach((w, i) => { const on = t >= w.a && t <= w.b + .02; const wp = on ? 1 + .08 * Math.sin(clamp((t - w.a) / .18) * Math.PI) : 1; c.save(); c.translate(x + ww[i] / 2, 0); c.scale(wp, wp); c.lineWidth = 15; c.strokeStyle = '#0b0b0e'; c.strokeText(w.w, 0, 0); c.fillStyle = on ? PAL.orange : '#ffffff'; c.fillText(w.w, 0, 0); c.restore(); x += ww[i] + sp; });
  c.restore();
}
function drawText(c, e, t, sh) {
  const a = t - e.t0; if (a < 0 || t > e.t1 + .3) return; const out = t > e.t1 ? 1 - ease((t - e.t1) / .25) : 1; const p = pop(a / .4); c.save(); c.globalAlpha = clamp(out);
  if (e.k === 'kicker') {
    const size = e.size || 38; c.font = FONT(900, size); const w = c.measureText(e.s).width + size * 1.5, h = size * 1.9; c.translate(W / 2, e.y || 250); c.scale(Math.max(.01, p), Math.max(.01, p));
    c.fillStyle = e.bg || PAL.orange; rrect(c, -w / 2, -h / 2, w, h, h / 2); c.fill(); c.fillStyle = e.fg || '#0b0b0e'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(e.s, 0, 2);
  } else if (e.k === 'title') {
    const lines = e.s.split('\n'), size = e.size || 112; c.translate(W / 2, e.y || 400); c.scale(Math.max(.01, p), Math.max(.01, p)); c.textBaseline = 'middle'; c.lineJoin = 'round';
    lines.forEach((ln, i) => { const parts = ln.split('*'); c.font = FONT(900, size); let w = 0; parts.forEach(pp => w += c.measureText(pp).width); let x = -w / 2; const y = (i - (lines.length - 1) / 2) * size * 1.08; c.textAlign = 'left';
      parts.forEach((pp, j) => { if (e.stroke !== false) { c.lineWidth = size * .16; c.strokeStyle = e.theme === 'light' ? '#f4f1ea' : '#0b0b0e'; c.strokeText(pp, x, y); } c.fillStyle = j % 2 ? PAL.orange : (e.theme === 'light' ? '#0b0b0e' : '#ffffff'); c.fillText(pp, x, y); x += c.measureText(pp).width; }); });
  } else if (e.k === 'note') {
    c.globalAlpha *= clamp(a / .3); const sz = e.size || 30, ls = String(e.s).split('\n'); c.font = FONT(700, sz); const bw = Math.max(...ls.map(l => c.measureText(l).width)) + sz * 1.6, bh = ls.length * sz * 1.35 + sz * .9; c.fillStyle = 'rgba(11,11,14,.78)'; rrect(c, W / 2 - bw / 2, (e.y || 1250) - sz * .85, bw, bh, sz * .7); c.fill(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = e.color || 'rgba(255,255,255,.92)'; ls.forEach((l, i) => c.fillText(l, W / 2, (e.y || 1250) + i * sz * 1.35));
  } else if (e.k === 'flash') { c.fillStyle = `rgba(255,255,255,${clamp(1 - a / .25) * .85})`; c.fillRect(0, 0, W, H); }
  c.restore();
}
function drawWipe(c, t) {
  for (let i = 1; i < SHOTS.length; i++) {
    const s = SHOTS[i]; const cut = s.cut || 'wipe'; if (cut === 'hard') continue; const T = s.t0; const p = (t - (T - .14)) / .30; if (p < 0 || p > 1) continue;
    if (cut === 'flash') { c.fillStyle = `rgba(255,255,255,${(1 - Math.abs(p - .5) * 2) * .9})`; c.fillRect(0, 0, W, H); continue; }
    const xc = lerp(-1.9 * W, 1.9 * W, ease(p) * .5 + p * .5), wdt = 2.3 * W, sk = H * .21;
    const poly = (x0, x1, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(x0 + sk, 0); c.lineTo(x1 + sk, 0); c.lineTo(x1 - sk, H); c.lineTo(x0 - sk, H); c.closePath(); c.fill(); };
    poly(xc - wdt / 2 - 90, xc + wdt / 2 + 90, '#0b0b0e'); poly(xc - wdt / 2, xc + wdt / 2, PAL.orange);
  }
}

// ---------------- caméra ----------------
function camAt(sh, t) {
  const u = clamp((t - sh.t0) / Math.max(.01, sh.dur)); const c = sh.cam || { p: [0, 1.5, 5], l: [0, 1.4, 0], f: 32 }; const a = c.a || c, b = c.b || a; const k = c.ease === 'lin' ? u : c.ease === 'out' ? ease(u) : easeIO(u);
  const p = [0, 1, 2].map(i => lerp(a.p[i], b.p[i], k)), l = [0, 1, 2].map(i => lerp(a.l[i], b.l[i], k)), f = lerp(a.f, b.f, k);
  const sk = c.shake ?? .004; p[0] += Math.sin(t * 7.3) * sk + Math.sin(t * 13.1) * sk * .5; p[1] += Math.cos(t * 6.1) * sk; return { p, l, f };
}

// ---------------- image ----------------
let _cover = false;
function frame(t) {
  t = clamp(t, 0, TOTAL - .001); const sh = SHOTS.find(s => t < s.t1) || SHOTS[SHOTS.length - 1]; const th = world.setTheme(sh.theme || 'dark', t);
  const cm = camAt(sh, t); cam.fov = cm.f; cam.aspect = W / H; cam.position.set(...cm.p); cam.lookAt(...cm.l); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); OL_PX.value = 2 * Math.tan(cam.fov * DEG / 2) / H;
  // présentatrice
  const pr = sh.pres; C.root.visible = !!pr.show; world.ring.visible = !!pr.show && (pr.ring !== false); world.ringBack.visible = pr.back !== false;
  if (pr.show) {
    C.root.position.set(pr.x || 0, 0, pr.z || 0); C.root.rotation.y = pr.ry || 0; C.root.scale.setScalar(pr.s || 1); C.root.updateMatrixWorld(true); world.ring.position.set(pr.x || 0, .004, pr.z || 0);
    const m = mouthAt(t), lk = lookAt(sh, t), ex = exprAt(sh, t), bl = blinkAt(t); const sp = m.open;
    C.set({ armR: armAt(sh, 'R', t), armL: armAt(sh, 'L', t), blink: bl, smile: clamp(ex.smile - sp * .15), brow: ex.brow + Math.sin(t * .9) * .05 + sp * .08, browTilt: ex.tilt || 0, browAsym: ex.asym || 0,
      mouth: { open: m.open, wide: m.wide, round: m.round, teeth: m.teeth }, gaze: [clamp(lk.yaw * 1.2, -1, 1) * .6, clamp(lk.pit * 2, -1, 1) * .6],
      hy: lk.yaw * .55 + Math.sin(t * .8) * .03, hp: lk.pit * .5 + sp * .03 + Math.sin(t * 1.3) * .012, hr: Math.sin(t * .6) * .02 + (ex.roll || 0), breathe: t * 1.9, yaw: Math.sin(t * .4) * .03, sway: Math.sin(t * .5) * .008 });
  }
  // blocs
  for (const s of SHOTS) for (const b of s.blocks) {
    const vis = s === sh && t >= b.t0 && (b.t1 === null || t < b.t1 + .35); b.obj.visible = vis; if (!vis) continue;
    const lt = t - b.t0; let sc = b.s; const ent = clamp(lt / .5); let k = b.anim === 'none' ? 1 : pop(ent);
    if (b.t1 !== null && t > b.t1) k *= 1 - ease((t - b.t1) / .3);
    const slide = b.anim === 'rise' ? (1 - ease(lt / .6)) * -.6 : 0; const fy = Math.sin(t * 1.2 + b.ph) * b.float;
    b.obj.position.set(b.pos[0], b.pos[1] + fy + slide, b.pos[2]); b.obj.scale.setScalar(Math.max(.001, sc * k));
    b.obj.rotation.set(b.rot[0], b.rot[1] + b.spin * lt + (b.billboard ? 0 : Math.sin(t * .7 + b.ph) * (b.sway || 0)), b.rot[2]);
    if (b.billboard) b.obj.lookAt(cam.position.x, b.obj.position.y, cam.position.z);
    if (b.card) b.card.draw(lt); if (b.upd) b.upd(lt, t);
  }
  renderer.render(scene, cam);
  cx.clearRect(0, 0, W, H); cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high'; cx.drawImage(renderer.domElement, 0, 0, W, H);
  if (th.vign > 0) { const vg = cx.createRadialGradient(W / 2, H * .46, H * .30, W / 2, H * .5, H * .74); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(0,0,0,${th.vign})`); cx.fillStyle = vg; cx.fillRect(0, 0, W, H); }
  sh.text.forEach(e => drawText(cx, e, t, sh)); if (!_cover) { drawSubs(cx, t); drawWipe(cx, t); }
  const fl = Math.max(SB.fadeIn ? clamp(1 - t / SB.fadeIn) : 0, SB.fadeOut ? clamp((t - (TOTAL - SB.fadeOut)) / SB.fadeOut) : 0); if (fl > 0) { cx.fillStyle = `rgba(11,11,14,${fl})`; cx.fillRect(0, 0, W, H); }
}
window.frameAt = t => { frame(t); return comp.toDataURL('image/jpeg', .95).slice(23); };
window.pngAt = t => { frame(t); return comp.toDataURL('image/png').slice(22); };
window.coverAt = t => { _cover = true; frame(t); _cover = false; return comp.toDataURL('image/png').slice(22); };
window.timeline = () => {
  const sfx = []; SHOTS.forEach((s, i) => { if (i > 0 && (s.cut || 'wipe') !== 'hard') sfx.push({ t: Math.max(0, s.t0 - .12), k: (s.cut === 'flash') ? 'flash' : 'whoosh' }); s.sfx.forEach(e => sfx.push({ t: e.t, k: e.k, v: e.v })); s.blocks.forEach(b => { if (!b.spec.mute) sfx.push({ t: b.t0, k: b.spec.sfx || 'pop' }); }); s.text.forEach(e => { if (e.k !== 'note' && !e.mute) sfx.push({ t: e.t0, k: 'tick' }); }); });
  sfx.sort((a, b) => a.t - b.t); return { total: TOTAL, fps: FPS, shots: SHOTS.map(s => ({ id: s.id, t0: s.t0, t1: s.t1, theme: s.theme || 'dark', cut: s.cut || 'wipe', mus: s.mus || null })), sfx };
};
window.ready = true;
