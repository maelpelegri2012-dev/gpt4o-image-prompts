// Lecteur d'histoire : rend une vidéo décrite par videos/<v>/story.js (acteurs, objets, caméras, ambiance), pur en fonction du temps
import { THREE, W, H, clamp, lerp, smooth, ease, pop, hash, DEG, loadFonts, FONT, rrect } from './core.js';
import { makePerson, makeMouse, makeCat, POSES, evalTrack, stepAt, GAITS } from './blocky.js';
import { buildStage, buildCity, PRESETS, mixEnv, applyEnv } from './stage.js';
import { buildSets } from './sets.js';
import { makeWarp } from './warp.js';

const q = new URLSearchParams(location.search); const VID = q.get('v') || 's01'; const RS = +(q.get('rs') || 1); const FPS = 30;
await loadFonts();
const ST = (await import(`/videos/${VID}/story.js`)).default; const TOTAL = ST.total;
// Recalage du temps (S.warp) : l'histoire est écrite en « temps d'écriture » u ; la vidéo est lue en temps réel t (sous-titres = temps réel).
const WARP = ST.warp ? makeWarp(ST.warp.pts) : null; const UTOTAL = ST.warp ? ST.warp.utotal : TOTAL;
const toU = t => (WARP ? WARP.toStory(t) : t), toT = u => (WARP ? WARP.toReal(u) : u);

// ---------------- rendu ----------------
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: false });
renderer.setPixelRatio(1); renderer.setSize(Math.round(W * RS), Math.round(H * RS)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(40, W / H, .05, 400);
const stage = ST.stage === 'city' ? buildCity(scene) : ST.stage === 'sets' ? buildSets(scene) : buildStage(scene);
const ACC = ST.accent || '#ff6a13', ACC2 = ST.accent2 || '#ffb02a', MONO = !!ST.mono;   // accent des sous-titres / textes ; MONO = image 3D en noir et blanc
const comp = document.createElement('canvas'); comp.width = W; comp.height = H; const cx = comp.getContext('2d'); document.body.appendChild(comp);

// ---------------- acteurs et objets ----------------
const GAIT = { ...GAITS, mouse: { stride: .15, amp: .95, v: 1.0 }, cat: { stride: .22, amp: .9, v: .9 } };
const MPOSES = { idle: () => ({}), up: () => ({ up: 1 }), cheer: t => ({ up: .85, y: Math.abs(Math.sin(t * 9)) * .03 }), look: t => ({ hy: Math.sin(t * 2.4) * .7 }), shiver: t => ({ y: Math.sin(t * 40) * .003, tail: Math.sin(t * 20) * .3 }), crouch: () => ({ y: -.015 }) };
const CPOSES = { idle: t => ({ tt: t * 3 }), sit: t => ({ sit: 1, tt: t * 2 }), look: t => ({ sit: 1, hy: Math.sin(t * 1.6) * .8, tt: t * 2 }), stalk: t => ({ tt: t * 5, hx: .1 }), alert: t => ({ tailUp: 1, tt: t * 6 }) };
for (const a of Object.values(ST.actors)) ['move', 'pose', 'face', 'vis', 'hold', 'hat'].forEach(k => a[k].sort((x, y) => x.t - y.t));
for (const th of Object.values(ST.things)) { th.keys.sort((x, y) => x.t - y.t); th.vis.sort((x, y) => x.t - y.t); }
const ACTORS = Object.values(ST.actors).map(a => { const o = a.kind === 'person' ? makePerson({ ...a.opts, seed: hash(a.name.length * 7.3) * 4 }) : a.kind === 'mouse' ? makeMouse(a.opts) : makeCat(a.opts); scene.add(o.root); return { ...a, o, seed: hash([...a.name].reduce((s, ch) => s + ch.charCodeAt(0), 0)) * 5 }; });
const BY = Object.fromEntries(ACTORS.map(a => [a.name, a]));
const THINGS = Object.values(ST.things).map(th => { let obj; if (th.kind === 'brick') { obj = stage.makeBrick(th.v); obj.rotation.order = 'YXZ'; } else if (th.kind === 'cap') obj = stage.makeCap(); else if (th.kind === 'leaf') obj = stage.makeLeaf(); else obj = stage.makeThing(th.kind, th.v); scene.add(obj); return { ...th, obj }; });
const TBY = Object.fromEntries(THINGS.map(t => [t.name, t]));

function blendAny(a, b, k) { const o = {}; for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) { const x = a[key], y = b[key]; if (x === undefined) { o[key] = y; continue; } if (y === undefined) { o[key] = x; continue; } o[key] = Array.isArray(x) ? x.map((v, i) => lerp(v, y[i] ?? v, k)) : lerp(x, y, k); } return o; }
function poseAt(a, t) {
  const lib = a.kind === 'person' ? POSES : a.kind === 'mouse' ? MPOSES : CPOSES; const ks = a.pose; let i = 0; while (i + 1 < ks.length && ks[i + 1].t <= t) i++;
  const f = n => { const p = lib[n]; if (!p) throw new Error(`pose inconnue « ${n} » (${a.name})`); return p(t); }; const cur = f(ks[i].n);
  if (i > 0 && ks[i].bl > 0 && t - ks[i].t < ks[i].bl) return blendAny(f(ks[i - 1].n), cur, smooth((t - ks[i].t) / ks[i].bl)); return cur;
}
function evalThing(keys, t) {
  let i = 0; while (i + 1 < keys.length && keys[i + 1].t <= t) i++; const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)]; const u = a === b ? 0 : clamp((t - a.t) / Math.max(1e-6, b.t - a.t));
  const e = b.ease; const k = e === 'lin' ? u : e === 'out' ? 1 - (1 - u) * (1 - u) : e === 'in' ? u * u : e === 'bounce' ? (u < 1 ? 1 - Math.pow(1 - u, 3) * Math.cos(u * 9) : 1) : smooth(u);
  return { p: a.p.map((v, j) => lerp(v, b.p[j], k)), r: a.r.map((v, j) => lerp(v, b.r[j], k)), s: lerp(a.s, b.s, k) };
}
function actorState(a, t) {
  const ev = evalTrack(a.move, t); const g = GAIT[ev.a.gait || (a.kind === 'mouse' ? 'mouse' : a.kind === 'cat' ? 'cat' : 'walk')];
  const moving = ev.speed > .02; const amp = moving ? clamp(ev.speed / g.v, .35, 1.2) * g.amp : 0; const ph = ev.dist / g.stride * Math.PI;
  return { ev, amp: Math.min(amp, 1), ph };
}

// ---------------- caméra ----------------
const EASES = { lin: u => u, smooth, out: ease, in: u => u * u };
const SHOTS = ST.shots; const shotAt = t => { let s = SHOTS[0]; for (const x of SHOTS) { if (x.t0 <= t) s = x; else break; } return s; };
const val = (x, u, t) => (typeof x === 'function' ? x(u, t) : x);
function camAt(sh, t, noShake) {
  const u = clamp((t - sh.t0) / Math.max(1e-6, sh.t1 - sh.t0)), k = (EASES[sh.e || 'smooth'] || smooth)(u); const A = sh.a, B = sh.b || sh.a;
  const pa = val(A.p, u, t), la = val(A.l, u, t); const pb = sh.b ? val(B.p, u, t) : pa, lb = sh.b ? val(B.l, u, t) : la; const fa = A.f ?? 40, fb = sh.b ? (B.f ?? fa) : fa;
  const p = [0, 1, 2].map(i => lerp(pa[i], pb[i], k)), l = [0, 1, 2].map(i => lerp(la[i], lb[i], k)), f = lerp(fa, fb, k); const sk = noShake ? 0 : (sh.shake ?? .003);
  p[0] += (Math.sin(t * 7.3) + Math.sin(t * 13.1) * .5) * sk; p[1] += Math.cos(t * 6.1) * sk; l[0] += Math.sin(t * 5.1) * sk * .6;
  return { p, l, f, roll: (sh.roll || 0) };
}
// ---------------- ambiance ----------------
const envKeys = ST.env; function envAt(t) {
  let i = 0; while (i + 1 < envKeys.length && envKeys[i + 1].t <= t) i++; const k = envKeys[i], pk = envKeys[Math.max(0, i - 1)]; const p = k === pk ? 1 : clamp((t - k.t) / Math.max(k.bl, 1e-3));
  return mixEnv(PRESETS[pk.e], PRESETS[k.e], smooth(p));
}
const signAt = t => { let s = ST.signs[0]; for (const x of ST.signs) { if (x.t <= t) s = x; else break; } return s ? s.txt : 'JOUR 1'; };
const tmpV = new THREE.Vector3();

// ---------------- image ----------------
let ENV_NOW = null;
function frame(tr) {
  tr = clamp(tr, 0, TOTAL - .001); const t = clamp(toU(tr), 0, UTOTAL - .001); const sh = shotAt(t), cm = camAt(sh, t);
  const env = envAt(t); ENV_NOW = env; applyEnv(stage, env, sh.focus || [0, 0, 15]); renderer.toneMappingExposure = env.expo; if (stage.setSign) stage.setSign(signAt(t));
  if (stage.houseWins) stage.houseWins.forEach(h => { const v = litAt(h.id, t); h.mats.forEach(m => { m.emissiveIntensity = env.win * v; }); });
  if (stage.setDoor) stage.setDoor(keyVal(ST.door, t, 0));
  stage.clouds.forEach(c => { c.position.x = c.userData.x0 + t * c.userData.sp; });
  // acteurs
  let lanternHolder = null;
  for (const a of ACTORS) {
    const vis = stepAt(a.vis, t).v; a.o.root.visible = vis; if (!vis) continue;
    const { ev, amp, ph } = actorState(a, t); a.o.root.position.set(...ev.p); a.o.root.rotation.y = ev.ry;
    a.o.apply(poseAt(a, t), ph, amp);
    let f = stepAt(a.face, t).f; if ((f === 'neutral') && ((t + a.seed) % 3.7) < .13) f = 'blink'; a.o.setFace(f); a.o.setHold(stepAt(a.hold, t).h); a.o.setHat(stepAt(a.hat, t).on);
    if (a.o.held && a.o.held.card) { const bz = (ST.buzz || []).some(b => t >= b.t0 && t <= b.t1), cd = a.o.held.card; cd.position.set(bz ? Math.sin(t * 110) * .012 : 0, -.04 + (bz ? Math.sin(t * 137) * .01 : 0), .05); cd.rotation.z = bz ? Math.sin(t * 95) * .08 : 0; }
    if (a.o.held && a.o.held.lantern.visible) lanternHolder = a;
  }
  for (const th of THINGS) { const vis = stepAt(th.vis, t).v; th.obj.visible = vis; if (!vis) continue; const e = evalThing(th.keys, t); if (th.obj.userData.apply) th.obj.userData.apply(e); else { th.obj.position.set(...e.p); th.obj.rotation.set(...e.r); th.obj.scale.setScalar(e.s); } }
  scene.updateMatrixWorld(true);
  // lanterne tenue : lumière ponctuelle
  if (lanternHolder) { const lw = lanternHolder.o.held.lantern; lw.updateWorldMatrix(true, false); tmpV.set(0, -.16, 0).applyMatrix4(lw.matrixWorld); stage.heldLight.position.copy(tmpV); stage.heldLight.intensity = 7 * Math.max(.25, env.lamp); } else stage.heldLight.intensity = 0;
  { const bl = !lanternHolder && ST.bankLight && ST.bankLight.find(b => t >= b.t0 && t <= b.t1); if (bl) { stage.heldLight.position.set(...(bl.pos || [0, 2.1, stage.bankInfo.z + 1.0])); stage.heldLight.intensity = bl.i ?? 9; } }
  // maisons de souris, boutique
  if (stage.brickHouses) stage.brickHouses.forEach((g, i) => { if (ST.noRoof && ST.noRoof.includes(i)) g.userData.det.userData.roof.visible = false; const base = g.userData.base; const T = ST.houseT[i]; const on = base || (T !== undefined && t >= T); g.visible = on; if (!base && on) g.userData.det.scale.setScalar(.001 + pop(clamp((t - T) / .5)) * .999); });
  if (stage.shop) { stage.shop.visible = t >= ST.shopT; if (stage.shop.visible) { stage.shop.scale.setScalar(.001 + pop(clamp((t - ST.shopT) / .5)) * .999); stage.shopMouse.apply({ up: .95 + Math.sin(t * 3) * .06, y: Math.abs(Math.sin(t * 5)) * .008, tail: Math.sin(t * 4) * .4 }, 0, 0); } }
  // caméra
  cam.fov = cm.f; cam.aspect = W / H; cam.position.set(...cm.p); cam.lookAt(...cm.l); if (cm.roll) cam.rotateZ(cm.roll); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  stage.sky.mesh.position.copy(cam.position); stage.stars.position.copy(cam.position);
  renderer.render(scene, cam);
  compose(t, sh, env, tr);
}

// ---------------- 2D : pluie, éclairs, bulles, textes, fondus ----------------
function drawRain(t, amt) {
  const n = Math.round(300 * amt); cx.save(); cx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const layer = hash(i * 1.9) < .3 ? 1 : 0, sp = layer ? 2400 : 1600 + hash(i * 2.3) * 700, len = layer ? 110 + hash(i * 3.1) * 70 : 45 + hash(i * 3.7) * 40; const yy = ((hash(i * 5.3) * (H + 400) + t * sp) % (H + 400)) - 200, xx = hash(i * 1.7) * (W + 500) - 250 + (yy) * .16;
    cx.strokeStyle = layer ? 'rgba(215,230,255,.42)' : 'rgba(200,218,250,.28)'; cx.lineWidth = layer ? 3.2 : 1.8; cx.beginPath(); cx.moveTo(xx, yy); cx.lineTo(xx - len * .16, yy - len); cx.stroke();
  }
  cx.restore();
}
const project = (v, cmv) => { const p = v.clone().project(cam); return [(p.x * .5 + .5) * W, (-p.y * .5 + .5) * H, p.z]; };
function worldPosOf(name, t) {
  const a = BY[name]; if (a) { if (!a.o.root.visible) return null; const v = new THREE.Vector3(); a.o.headWorld(v); return v; } const th = TBY[name]; if (th) return th.obj.getWorldPosition(new THREE.Vector3()); return null;
}
function drawBubble(sx, sy, r, kind, k) {
  cx.save(); cx.translate(sx, sy); cx.scale(k, k); cx.lineJoin = 'round'; cx.lineCap = 'round';
  cx.shadowColor = 'rgba(0,0,0,.35)'; cx.shadowBlur = 14; cx.shadowOffsetY = 6; cx.fillStyle = '#fff'; cx.strokeStyle = '#15151a'; cx.lineWidth = Math.max(4, r * .09);
  cx.beginPath(); cx.arc(0, 0, r, 0, 7); cx.fill(); cx.beginPath(); cx.moveTo(-r * .28, r * .86); cx.lineTo(0, r * 1.45); cx.lineTo(r * .3, r * .78); cx.closePath(); cx.fill(); cx.shadowColor = 'transparent';
  cx.beginPath(); cx.arc(0, 0, r, 0, 7); cx.stroke();
  cx.fillStyle = '#15151a'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
  if (kind === '!' || kind === '?') { cx.fillStyle = kind === '!' ? '#e8412c' : '#15151a'; cx.font = FONT(900, r * 1.5); cx.fillText(kind, 0, r * .06); }
  else if (kind === '...') { for (const dx of [-.42, 0, .42]) { cx.beginPath(); cx.arc(dx * r, r * .1, r * .12, 0, 7); cx.fill(); } }
  else if (kind === 'idea') { cx.fillStyle = '#ffc928'; cx.beginPath(); cx.arc(0, -r * .12, r * .42, 0, 7); cx.fill(); cx.fillStyle = '#15151a'; cx.fillRect(-r * .18, r * .24, r * .36, r * .22); cx.strokeStyle = '#ff8a00'; cx.lineWidth = r * .07; for (let i = -2; i <= 2; i++) { const a = -Math.PI / 2 + i * .55; cx.beginPath(); cx.moveTo(Math.cos(a) * r * .58, -r * .12 + Math.sin(a) * r * .58); cx.lineTo(Math.cos(a) * r * .78, -r * .12 + Math.sin(a) * r * .78); cx.stroke(); } }
  else if (kind === 'heart') { cx.fillStyle = '#e8412c'; cx.beginPath(); cx.moveTo(0, r * .5); cx.bezierCurveTo(-r * .85, -r * .05, -r * .4, -r * .7, 0, -r * .22); cx.bezierCurveTo(r * .4, -r * .7, r * .85, -r * .05, 0, r * .5); cx.fill(); }
  else if (kind === 'angry') { cx.strokeStyle = '#e8412c'; cx.lineWidth = r * .13; for (const [a, b] of [[-.3, -.3], [.3, -.3], [-.3, .3], [.3, .3]]) { cx.beginPath(); cx.arc(a * r * 1.2, b * r * 1.2, r * .26, a < 0 ? (b < 0 ? 0 : -Math.PI / 2) : (b < 0 ? Math.PI / 2 : Math.PI), (a < 0 ? (b < 0 ? 0 : -Math.PI / 2) : (b < 0 ? Math.PI / 2 : Math.PI)) + Math.PI / 2); cx.stroke(); } }
  else if (kind === 'coin') { const g = cx.createRadialGradient(-r * .15, -r * .15, 2, 0, 0, r * .62); g.addColorStop(0, '#fff0a0'); g.addColorStop(1, '#dc9a26'); cx.fillStyle = g; cx.beginPath(); cx.arc(0, 0, r * .6, 0, 7); cx.fill(); cx.fillStyle = '#b57a1c'; cx.beginPath(); cx.arc(-r * .04, 0, r * .3, 0, 7); cx.fill(); cx.fillStyle = '#f2c14a'; cx.beginPath(); cx.arc(r * .08, -r * .06, r * .27, 0, 7); cx.fill(); }
  else if (kind === 'note') { cx.fillStyle = '#15151a'; cx.beginPath(); cx.ellipse(-r * .2, r * .3, r * .26, r * .19, -.4, 0, 7); cx.fill(); cx.fillRect(-r * .02, -r * .5, r * .09, r * .8); cx.beginPath(); cx.moveTo(r * .07, -r * .5); cx.quadraticCurveTo(r * .55, -r * .3, r * .4, r * .05); cx.quadraticCurveTo(r * .42, -r * .25, r * .07, -r * .28); cx.fill(); }
  else if (kind === 'zzz') { cx.font = FONT(900, r * .95); cx.fillText('Zz', 0, r * .05); }
  else if (kind === 'sweat') { cx.fillStyle = '#6fc3ff'; cx.beginPath(); cx.moveTo(0, -r * .55); cx.quadraticCurveTo(r * .5, r * .1, 0, r * .55); cx.quadraticCurveTo(-r * .5, r * .1, 0, -r * .55); cx.fill(); }
  cx.restore();
}
function drawTag(sx, sy, txt, k, sz = 1) {
  const [a, b] = txt.split('|'); cx.save(); cx.font = FONT(900, 54 * sz); const w1 = cx.measureText(a).width; cx.font = FONT(700, 32 * sz); const w2 = b ? cx.measureText(b).width : 0; const bw = Math.max(w1, w2) + 56 * sz, bh = (b ? 112 : 80) * sz;
  const x = clamp(sx, bw / 2 + 24, W - bw / 2 - 24), y = clamp(sy - 70, bh + 220, H - 520), off = clamp((sx - x) * .5, -bw / 2 + 30, bw / 2 - 30); cx.translate(x, y); cx.scale(Math.max(.01, k), Math.max(.01, k));
  cx.shadowColor = 'rgba(0,0,0,.4)'; cx.shadowBlur = 16; cx.shadowOffsetY = 6; cx.fillStyle = '#fff'; rrect(cx, -bw / 2, -bh, bw, bh, 22 * sz); cx.fill(); cx.beginPath(); cx.moveTo(-18 * sz + off, -2); cx.lineTo(off, 30 * sz); cx.lineTo(18 * sz + off, -2); cx.closePath(); cx.fill(); cx.shadowColor = 'transparent';
  cx.textAlign = 'center'; cx.textBaseline = 'alphabetic'; cx.fillStyle = '#111'; cx.font = FONT(900, 54 * sz); cx.fillText(a, 0, -(b ? 56 : 24) * sz); if (b) { cx.fillStyle = '#5a5b62'; cx.font = FONT(700, 32 * sz); cx.fillText(b, 0, -20 * sz); }
  cx.restore();
}
function drawText(e, t) {
  const lt = t - e.t0, dur = e.t1 - e.t0, fin = clamp(lt / .45), fout = clamp((e.t1 - t) / .45); const a = Math.min(fin, fout); if (a <= 0) return;
  cx.save(); cx.textAlign = 'center'; cx.textBaseline = 'middle';
  if (e.style === 'intro') {
    const chars = Math.floor(lt * (e.cps || 13)); const s = e.txt.slice(0, Math.max(0, chars)); cx.globalAlpha = a; cx.font = FONT(900, e.size || 92); cx.shadowColor = 'rgba(0,0,0,.65)'; cx.shadowBlur = 28; cx.shadowOffsetY = 6; cx.fillStyle = '#fff';
    cx.fillText(s, W / 2, e.y || 620); if (chars < e.txt.length && Math.floor(t * 3) % 2 === 0) { const w = cx.measureText(s).width; cx.fillStyle = ACC; cx.fillRect(W / 2 + w / 2 + 10, (e.y || 620) - 44, 8, 88); }
  } else if (e.style === 'day') {
    const k = pop(clamp(lt / .5)) * (1 - clamp((t - (e.t1 - .3)) / .3)); const y = e.y || 330; cx.translate(W / 2, y); cx.scale(k, k); cx.font = FONT(900, 104); const w = cx.measureText(e.txt).width + 110;
    cx.shadowColor = 'rgba(0,0,0,.4)'; cx.shadowBlur = 24; cx.shadowOffsetY = 8; cx.fillStyle = '#fffaf0'; rrect(cx, -w / 2, -80, w, 160, 44); cx.fill(); cx.shadowColor = 'transparent'; cx.fillStyle = '#15151a'; cx.fillText(e.txt, 0, 6);
    cx.fillStyle = ACC; rrect(cx, -w / 2 + 28, 52, w - 56, 8, 4); cx.fill();
  } else if (e.style === 'card') {
    const lines = e.txt.split('\n'), size = e.size || 108, k = pop(clamp(lt / .5)) * (1 - clamp((t - (e.t1 - .35)) / .35)); cx.translate(W / 2, e.y || 640); cx.scale(Math.max(.01, k), Math.max(.01, k)); cx.textBaseline = 'middle'; cx.lineJoin = 'round'; cx.textAlign = 'left';
    lines.forEach((ln, i) => { const parts = ln.split('*'); cx.font = FONT(900, size); let w = 0; parts.forEach(pp => { w += cx.measureText(pp).width; }); let x = -w / 2; const y = (i - (lines.length - 1) / 2) * size * 1.1; parts.forEach((pp, j) => { cx.lineWidth = size * .17; cx.strokeStyle = '#0b0b0e'; cx.strokeText(pp, x, y); cx.fillStyle = j % 2 ? ACC2 : '#fff'; cx.fillText(pp, x, y); x += cx.measureText(pp).width; }); });
  } else if (e.style === 'end') { cx.globalAlpha = a; cx.font = FONT(900, e.size || 80); cx.shadowColor = 'rgba(0,0,0,.6)'; cx.shadowBlur = 24; cx.fillStyle = '#fff'; cx.fillText(e.txt, W / 2, e.y || 640); }
  else if (e.style === 'paper') {   // une de journal : e.txt = « TITRE|sous-titre », e.rot = inclinaison
    const [head, sub] = e.txt.split('|'); const k = pop(clamp(lt / .5)) * (1 - clamp((t - (e.t1 - .3)) / .3)); cx.translate(W / 2, e.y || 760); cx.rotate((e.rot ?? -.06) * (1 - .5 * clamp(lt / .5))); cx.scale(Math.max(.01, k), Math.max(.01, k));
    const pw = 780, ph = 940; cx.shadowColor = 'rgba(0,0,0,.55)'; cx.shadowBlur = 40; cx.shadowOffsetY = 18; cx.fillStyle = '#efeee9'; cx.fillRect(-pw / 2, -ph / 2, pw, ph); cx.shadowColor = 'transparent';
    cx.fillStyle = '#16161a'; cx.textAlign = 'center'; cx.textBaseline = 'alphabetic'; cx.font = FONT(900, 62); cx.fillText(e.mast || 'THE DAILY NEWS', 0, -ph / 2 + 88); cx.fillRect(-pw / 2 + 40, -ph / 2 + 108, pw - 80, 7); cx.fillRect(-pw / 2 + 40, -ph / 2 + 124, pw - 80, 2);
    cx.font = FONT(900, 84); const ws = head.split(' '); const lines = []; let cur = ''; ws.forEach(w => { const t2 = cur ? cur + ' ' + w : w; if (cx.measureText(t2).width > pw - 110 && cur) { lines.push(cur); cur = w; } else cur = t2; }); lines.push(cur);
    lines.forEach((ln, i) => cx.fillText(ln, 0, -ph / 2 + 232 + i * 92)); let yy = -ph / 2 + 232 + lines.length * 92 - 20;
    if (sub) { cx.fillStyle = '#4a4b52'; cx.font = FONT(700, 36); cx.fillText(sub, 0, yy + 30); yy += 62; }
    const gh = 250; cx.fillStyle = '#b9bac0'; cx.fillRect(-pw / 2 + 48, yy, pw - 96, gh); cx.fillStyle = '#6e6f76'; for (let i = 0; i < 18; i++) for (let j = 0; j < 7; j++) { cx.beginPath(); cx.arc(-pw / 2 + 70 + i * 40, yy + 28 + j * 34, 7 + 5 * Math.sin(i * .6 + j), 0, 7); cx.fill(); }
    cx.fillStyle = '#7c7d84'; yy += gh + 34; for (let r = 0; r < 6; r++) for (let c2 = 0; c2 < 2; c2++) cx.fillRect(-pw / 2 + 48 + c2 * (pw / 2 - 30), yy + r * 30, pw / 2 - 78 - (r % 3) * 24, 12);
  } else if (e.style === 'screen') {   // fenêtre de navigateur : e.txt = « TITRE|ligne;ligne;ligne » (la dernière ligne en doré)
    const [title, rows] = e.txt.split('|'); const rs = rows.split(';'); const k = pop(clamp(lt / .45)) * (1 - clamp((t - (e.t1 - .3)) / .3)); cx.translate(W / 2, e.y || 640); cx.scale(Math.max(.01, k), Math.max(.01, k));
    const pw = 800, ph = 150 + rs.length * 104; cx.shadowColor = 'rgba(0,0,0,.55)'; cx.shadowBlur = 36; cx.shadowOffsetY = 14; cx.fillStyle = '#f1f2f5'; rrect(cx, -pw / 2, -ph / 2, pw, ph, 26); cx.fill(); cx.shadowColor = 'transparent';
    cx.fillStyle = '#1b1c21'; cx.beginPath(); cx.roundRect(-pw / 2, -ph / 2, pw, 84, [26, 26, 0, 0]); cx.fill(); for (let i = 0; i < 3; i++) { cx.fillStyle = ['#8a8c94', '#8a8c94', '#8a8c94'][i]; cx.beginPath(); cx.arc(-pw / 2 + 44 + i * 36, -ph / 2 + 42, 11, 0, 7); cx.fill(); }
    cx.fillStyle = '#fff'; cx.font = FONT(900, 40); cx.textAlign = 'left'; cx.textBaseline = 'middle'; cx.fillText(title, -pw / 2 + 170, -ph / 2 + 44);
    rs.forEach((r, i) => { const y = -ph / 2 + 98 + i * 104, last = i === rs.length - 1; cx.fillStyle = last ? ACC2 : (i % 2 ? '#dcdee3' : '#e9ebef'); rrect(cx, -pw / 2 + 24, y, pw - 48, 90, 16); cx.fill(); cx.fillStyle = '#14151a'; cx.font = FONT(900, 44); cx.textAlign = 'left'; cx.fillText(r, -pw / 2 + 56, y + 46); cx.font = FONT(800, 34); cx.textAlign = 'right'; cx.fillText(last ? 'BID ▶' : 'OPEN', pw / 2 - 56, y + 46); });
  } else if (e.style === 'stamp') {   // tampon qui claque : e.txt, e.rot, e.size
    const k = clamp(lt / .22), sc = k < 1 ? lerp(2.6, 1, k * k) : 1 + .06 * Math.sin((lt - .22) * 18) * Math.exp(-(lt - .22) * 6), fade = 1 - clamp((t - (e.t1 - .3)) / .3);
    cx.translate(W / 2, e.y || 700); cx.rotate(e.rot ?? -.12); cx.scale(sc, sc); cx.globalAlpha = clamp(lt / .08) * fade; const fs = e.size || 120; cx.font = FONT(900, fs); const tw = cx.measureText(e.txt).width + 100, th = fs + 70;
    cx.fillStyle = 'rgba(255,255,255,.94)'; rrect(cx, -tw / 2, -th / 2, tw, th, 18); cx.fill(); cx.lineWidth = 12; cx.strokeStyle = '#0b0b0e'; cx.stroke(); cx.lineWidth = 3; rrect(cx, -tw / 2 + 16, -th / 2 + 16, tw - 32, th - 32, 10); cx.stroke();
    cx.fillStyle = e.color || '#0b0b0e'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(e.txt, 0, 6);
  } else if (e.style === 'lower') {   // bandeau de nom : e.txt = « NOM|rôle »
    const [nm, role] = e.txt.split('|'); const k = ease(clamp(lt / .35)), x0 = 64, y0 = e.y || 1120; cx.globalAlpha = a; cx.translate((1 - k) * -300, 0); cx.font = FONT(900, 58); const w1 = cx.measureText(nm).width; let w2 = 0; if (role) { cx.font = FONT(700, 34); w2 = cx.measureText(role).width; }
    const bw = Math.max(w1, w2) + 76, bh = role ? 132 : 92; cx.fillStyle = 'rgba(12,12,16,.84)'; rrect(cx, x0, y0, bw, bh, 22); cx.fill(); cx.fillStyle = ACC2; cx.fillRect(x0, y0 + 14, 9, bh - 28); cx.textAlign = 'left'; cx.textBaseline = 'alphabetic'; cx.fillStyle = '#fff'; cx.font = FONT(900, 58); cx.fillText(nm, x0 + 36, y0 + 66); if (role) { cx.fillStyle = '#b9bac2'; cx.font = FONT(700, 34); cx.fillText(role, x0 + 36, y0 + 112); }
  }
  cx.restore();
}

// ---------------- voix, sous-titres dynamiques, compteur « doro », pluie de pièces ----------------
const VOICE = ST.voice ? await (async () => { try { const r = await fetch(`/videos/${VID}/build/voice.json`); return r.ok ? await r.json() : null; } catch (e) { return null; } })() : null;
const chunksOf = ws => { const out = []; let cur = []; ws.forEach((w, i) => { cur.push(w); const end = /[.:;!?»]$/.test(w.w) || cur.length >= 4 || (cur.length >= 3 && cur.reduce((a, x) => a + x.w.length, 0) > 17); if (end || i === ws.length - 1) { out.push(cur); cur = []; } }); return out; };
const SUBS = VOICE ? VOICE.segs.map(s => ({ ws: s.words || [], ch: chunksOf(s.words || []), a: s.start, b: s.start + s.dur })) : [];
function drawSubs(c, t) {
  if (!SUBS.length) return; const si = SUBS.findIndex((s, i) => t >= s.a - .05 && t < (SUBS[i + 1] ? SUBS[i + 1].a - .05 : TOTAL)); if (si < 0) return; const S = SUBS[si]; if (!S.ws.length || t > S.b + .7) return;
  let cur = S.ch[0]; for (const cc of S.ch) if (t >= cc[0].a - .02) cur = cc;   // dernier groupe de mots commencé (parole continue : pas de recouvrement)
  if (!cur) return;
  const size = 78; c.font = FONT(900, size); const sp = size * .30; const ww = cur.map(w => c.measureText(w.w).width); const tot = ww.reduce((a, b) => a + b, 0) + sp * (cur.length - 1); const scale = Math.min(1, 860 / tot);
  const age = clamp((t - cur[0].a) / .14), pops = .92 + .08 * pop(age);
  c.save(); c.translate(W / 2 - 24, 1385); c.scale(scale * pops, scale * pops); let x = -tot / 2; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.textAlign = 'center';
  cur.forEach((w, i) => { const on = t >= w.a && t < w.b; const wp = on ? 1 + .08 * Math.sin(clamp((t - w.a) / .18) * Math.PI) : 1; c.save(); c.translate(x + ww[i] / 2, 0); c.scale(wp, wp); c.lineWidth = 15; c.strokeStyle = '#0b0b0e'; c.strokeText(w.w, 0, 0); c.fillStyle = on ? ACC : '#ffffff'; c.fillText(w.w, 0, 0); c.restore(); x += ww[i] + sp; });
  c.restore();
}
const keyVal = (ks, t, def) => { if (!ks || !ks.length) return def; let i = -1; ks.forEach((k, j) => { if (k.t <= t) i = j; }); if (i < 0) return def; const a = ks[i], b = ks[i + 1]; if (!b) return a.v; return lerp(a.v, b.v, smooth(clamp((t - a.t) / Math.max(1e-6, b.t - a.t)))); };
function litAt(id, t) { const def = (ST.litDefault || {})[id] ?? 1, ks = (ST.lit || {})[id]; if (!ks) return def; let i = -1; ks.forEach((k, j) => { if (k.t <= t) i = j; }); if (i < 0) return def; const prev = i > 0 ? ks[i - 1].v : def, k = ks[i]; return t - k.t < .4 ? lerp(prev, k.v, smooth((t - k.t) / .4)) : k.v; }
function drawHud(c, t) {
  for (const slot of [0, 1]) drawHudSlot(c, t, slot);
}
function drawHudSlot(c, t, slot) {
  let cur = null; for (const e of ST.hud || []) { if ((e.slot || 0) === slot && e.t <= t) cur = e; } if (!cur || cur.hide) return;
  const age = t - cur.t, k = clamp(age / (cur.dur ?? .8)), v = Math.round(cur.from + (cur.to - cur.from) * (1 - Math.pow(1 - k, 3))), x = 64, y = 262 + slot * 136, w = cur.w || 470, h = 118;
  c.save(); c.globalAlpha = clamp(age / .3); const pulse = cur.flash && age < .7 ? 1 + .12 * Math.sin(clamp(age / .7) * Math.PI) : 1; c.translate(x + w / 2, y + h / 2); c.scale(pulse, pulse); c.translate(-(x + w / 2), -(y + h / 2));
  c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 20; c.shadowOffsetY = 6; c.fillStyle = 'rgba(14,14,20,.84)'; rrect(c, x, y, w, h, 36); c.fill(); c.shadowColor = 'transparent';
  if (cur.flash && age < .9) { c.strokeStyle = `rgba(255,200,60,${1 - age / .9})`; c.lineWidth = 8; rrect(c, x, y, w, h, 36); c.stroke(); }
  const cx0 = x + 62, cy0 = y + h / 2; c.fillStyle = '#e0a52f'; c.beginPath(); c.arc(cx0, cy0, 40, 0, 7); c.fill(); c.fillStyle = '#f7d46a'; c.beginPath(); c.arc(cx0 - 2, cy0 - 2, 33, 0, 7); c.fill(); c.fillStyle = '#b87f1c'; c.beginPath(); c.arc(cx0 - 3, cy0, 20, 0, 7); c.fill(); c.fillStyle = '#f7d46a'; c.beginPath(); c.arc(cx0 + 5, cy0 - 5, 18, 0, 7); c.fill();
  c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = '#a9a5b0'; c.font = FONT(800, 28); c.fillText(cur.label, x + 128, y + 44);
  c.fillStyle = v > 0 ? '#ffd24a' : '#f4f1ea'; c.font = FONT(900, 58); const vs = (cur.prefix || '') + (cur.sep ? v.toLocaleString('en-US') : String(v)); c.fillText(vs, x + 128, y + 98); const vw = c.measureText(vs).width; c.fillStyle = '#a9a5b0'; c.font = FONT(800, 30); c.fillText(cur.unit ?? 'DORO', x + 128 + vw + 14, y + 98);
  c.restore();
  if (cur.gain && age < 1.5) { const q = age / 1.5; c.save(); c.globalAlpha = 1 - q * q; c.font = FONT(900, 72); c.fillStyle = '#ffd24a'; c.strokeStyle = '#0b0b0e'; c.lineWidth = 12; c.lineJoin = 'round'; c.textAlign = 'left'; const gx = x + w + 22, gy = y + 84 - 70 * q; c.strokeText(cur.gain, gx, gy); c.fillText(cur.gain, gx, gy); c.restore(); }
}
function drawCoinRain(c, t, e) {
  const lt = t - e.t0, a = Math.min(clamp(lt / .5), clamp((e.t1 - t) / .6)), n = e.n || 36;
  for (let i = 0; i < n; i++) {
    const sp = 380 + hash(i * 3.3) * 520, x = hash(i * 1.7) * W, ph = hash(i * 9.1) * (H + 300), y = ((ph + lt * sp) % (H + 300)) - 150, r = 24 + hash(i * 5.3) * 30, ang = lt * (3 + hash(i) * 5) + i, sx = Math.abs(Math.cos(ang));
    c.save(); c.globalAlpha = a * .95; c.translate(x, y); c.rotate(Math.sin(lt + i) * .4); c.scale(Math.max(.12, sx), 1);
    const g = c.createRadialGradient(-r * .3, -r * .3, 2, 0, 0, r); g.addColorStop(0, '#fff0a0'); g.addColorStop(1, '#dc9a26'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.strokeStyle = '#a8701a'; c.lineWidth = r * .12; c.beginPath(); c.arc(0, 0, r * .78, 0, 7); c.stroke();
    c.fillStyle = '#b57a1c'; c.beginPath(); c.arc(-r * .06, 0, r * .42, 0, 7); c.fill(); c.fillStyle = '#f2c14a'; c.beginPath(); c.arc(r * .12, -r * .08, r * .38, 0, 7); c.fill(); c.restore();
  }
}
function compose(t, sh, env, tr = t) {
  cx.clearRect(0, 0, W, H); cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high'; cx.filter = MONO ? 'grayscale(1) contrast(1.12) brightness(1.03)' : 'none'; cx.drawImage(renderer.domElement, 0, 0, W, H); cx.filter = 'none';
  if (env.rain > .02) drawRain(t, env.rain);
  if (env.vign > 0) { const vg = cx.createRadialGradient(W / 2, H * .46, H * .28, W / 2, H * .5, H * .74); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(0,0,0,${env.vign})`); cx.fillStyle = vg; cx.fillRect(0, 0, W, H); }
  for (const e of ST.fx || []) if (t >= e.t0 && t <= e.t1 && e.k === 'coinrain') drawCoinRain(cx, t, e);
  // bulles
  for (const b of ST.bubbles) { if (t < b.t || t > b.t + b.dur) continue; const p = worldPosOf(b.who, t); if (!p) continue; const sp = project(p); if (sp[2] > 1) continue; const d = cam.position.distanceTo(p); const pxm = H / (2 * Math.tan(cam.fov * DEG / 2) * d); const r = clamp(.2 * pxm * (b.size || 1), 38, 150); const k = pop(clamp((t - b.t) / .22)) * (1 - clamp((t - (b.t + b.dur - .15)) / .15)); if (b.k.startsWith('tag:')) drawTag(sp[0], sp[1], b.k.slice(4), k, b.size || 1); else drawBubble(clamp(sp[0], 140, W - 200), clamp(sp[1] - r * 1.1, 200, H - 500), r, b.k, k); }
  drawHud(cx, t);
  for (const e of ST.texts) if (t >= e.t0 && t <= e.t1) drawText(e, t);
  drawSubs(cx, tr);   // sous-titres : temps réel (calés sur la voix finale)
  for (const f of ST.flashes) { const d = t - f.t; if (d >= 0 && d < .6) { const a = f.a * (Math.pow(1 - d / .6, 2.2) * (1 + .5 * Math.sin(d * 55))); cx.fillStyle = `rgba(235,240,255,${clamp(a)})`; cx.fillRect(0, 0, W, H); } }
  for (const f of ST.fades) if (t >= f.t0 && t <= f.t1) { const a = lerp(f.a0, f.a1, (t - f.t0) / Math.max(1e-6, f.t1 - f.t0)); cx.fillStyle = f.color.startsWith('#') ? hexA(f.color, a) : f.color; cx.fillRect(0, 0, W, H); }
}
const hexA = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${clamp(a)})`; };

window.frameAt = t => { frame(t); return comp.toDataURL('image/jpeg', .95).slice(23); };
window.pngAt = t => { frame(t); return comp.toDataURL('image/png').slice(22); };
window.coverAt = window.pngAt;

// ---------------- chronologie sonore ----------------
function spatial(pos, t) { const sh = shotAt(t), cm = camAt(sh, t, true); const cp = new THREE.Vector3(...cm.p), fw = new THREE.Vector3(...cm.l).sub(cp).normalize(); const right = new THREE.Vector3().crossVectors(fw, new THREE.Vector3(0, 1, 0)).normalize(); const d = pos.clone().sub(cp); const dist = d.length(); return { g: 1 / (1 + .22 * Math.max(0, dist - 1.4)), pan: clamp(right.dot(d.clone().normalize()) * 1.3, -1, 1), dist }; }
window.timeline = () => {
  const sfx = []; const posOf = (at, t) => { if (Array.isArray(at)) return new THREE.Vector3(...at); const a = ST.actors[at]; if (a) { const ev = evalTrack(a.move, t); return new THREE.Vector3(ev.p[0], ev.p[1] + .4, ev.p[2]); } const th = ST.things[at]; if (th) { const e = evalThing(th.keys, t); return new THREE.Vector3(...e.p); } return new THREE.Vector3(0, 0, 0); };
  // tout est calculé en temps d'écriture (u) puis converti en temps réel (toT) pour la bande-son
  for (const e of ST.sfx) { let g = 1, pan = 0; if (e.at) { const s = spatial(posOf(e.at, e.t), e.t); g = s.g; pan = s.pan; } sfx.push({ t: toT(e.t), k: e.k, v: (e.v ?? 1) * g, pan, r: e.r ?? 0 }); }
  // bulles : « pop »
  for (const b of ST.bubbles) sfx.push({ t: toT(b.t), k: b.k === '!' ? 'pop_hi' : b.k === 'idea' ? 'ding' : b.k === 'heart' ? 'heart' : 'pop', v: .8, pan: 0, r: 0 });
  // pas des personnages et du chat
  for (const a of ACTORS) {
    if (a.kind === 'mouse') continue; let lastStep = -1, lastV = false;
    for (let t = 0; t < UTOTAL; t += 1 / 60) {
      const { ev, amp, ph } = actorState(a, t); const on = amp > .05; const n = Math.floor(ph / Math.PI); if (on && lastV && n !== lastStep && lastStep >= 0) {
        const pos = new THREE.Vector3(ev.p[0], 0, ev.p[2]); const s = spatial(pos, t); const inPlaza = Math.abs(ev.p[0]) < 12.5 && ev.p[2] > -3.6 && ev.p[2] < 8.5; const gaitName = ev.a.gait || 'walk';
        sfx.push({ t: toT(t), k: a.kind === 'cat' ? 'pad' : (inPlaza ? 'step' : 'stepg'), v: (a.kind === 'cat' ? .35 : gaitName === 'tiptoe' ? .35 : gaitName === 'run' ? 1.1 : (a.opts.s && a.opts.s < .8 ? .6 : .85)) * s.g * (a.kind === 'person' ? 1 : 1), pan: s.pan, r: hash(t * 91) });
      }
      lastStep = n; lastV = on;
    }
  }
  sfx.sort((a, b) => a.t - b.t); return { total: TOTAL, fps: FPS, shots: SHOTS.map((s, i) => ({ id: s.id || 's' + i, t0: toT(s.t0), t1: toT(s.t1) })), sfx, beds: ST.beds.map(b => ({ ...b, t0: toT(b.t0), t1: toT(b.t1) })), warp: WARP ? { pts: ST.warp.pts, err: ST.warp.err } : null };
};
window.ready = true;
