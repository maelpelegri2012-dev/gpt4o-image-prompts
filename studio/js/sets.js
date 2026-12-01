// Décors-maquettes de l'histoire « War Dogs » (s03) : entrepôt, chambre, Pentagone, tribunal, cellule, salon, studio de musique.
// Chaque décor est ouvert côté caméra, posé à une abscisse différente (SETS) ; le rendu final est en noir et blanc (filtre dans story.js).
import { THREE, clamp, lerp, hash, newCanvas, canvasTex, rrect, FONT } from './core.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PRESETS, atmosphere } from './stage.js';

const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: o.r ?? .85, metalness: o.m ?? 0, ...(o.x || {}) });
const bx = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const rb = (w, h, d, r = .02) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2));
const cyl = (rt, rbm, h, s = 16) => new THREE.CylinderGeometry(rt, rbm, h, s);
const add = (par, geo, mat, p = [0, 0, 0], o = {}) => { const m = new THREE.Mesh(geo, mat); m.position.set(...p); if (o.r) m.rotation.set(...o.r); if (o.s) m.scale.set(...o.s); m.castShadow = o.cast !== false; m.receiveShadow = o.recv !== false; par.add(m); return m; };
const rep = (t, x, y) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); return t; };

// ---------- ambiances (noir et blanc, fort contraste) ----------
Object.assign(PRESETS, {
  noir:     { top: '#15161a', mid: '#23252b', bot: '#33353c', fog: '#1b1c21', fogN: 16, fogF: 70, sun: '#ffffff', si: 3.4, sd: [-.55, .5, .5], hs: '#8e909a', hg: '#23242a', hi: .5, expo: 1.15, win: 0, lamp: 1, stars: 0, cloud: '#1c1d22', moon: 0, sunGlow: 0, vign: .5, rain: 0 },
  noirday:  { top: '#8f949c', mid: '#c4c7cd', bot: '#e4e5e8', fog: '#bfc2c8', fogN: 24, fogF: 120, sun: '#ffffff', si: 3.6, sd: [-.4, .8, .42], hs: '#cfd3da', hg: '#6a6c72', hi: .85, expo: 1.0, win: 0, lamp: 0, stars: 0, cloud: '#e8e9ec', moon: 0, sunGlow: .2, vign: .32, rain: 0 },
  noirhard: { top: '#101114', mid: '#1b1c20', bot: '#2a2b30', fog: '#141519', fogN: 10, fogF: 56, sun: '#ffffff', si: 4.2, sd: [-.85, .38, .35], hs: '#7d808a', hg: '#16171b', hi: .32, expo: 1.2, win: 0, lamp: 1, stars: 0, cloud: '#16171a', moon: 0, sunGlow: 0, vign: .58, rain: 0 },
  noirtop:  { top: '#1a1b20', mid: '#2c2e35', bot: '#3d3f47', fog: '#202127', fogN: 16, fogF: 74, sun: '#ffffff', si: 3.0, sd: [.1, .88, .46], hs: '#9a9ca6', hg: '#2c2d33', hi: .8, expo: 1.1, win: 0, lamp: 1, stars: 0, cloud: '#1c1d22', moon: 0, sunGlow: 0, vign: .45, rain: 0 },
  noirsoft: { top: '#585b62', mid: '#8b8e95', bot: '#b4b6bb', fog: '#85888e', fogN: 18, fogF: 90, sun: '#ffffff', si: 2.6, sd: [-.3, .7, .6], hs: '#b0b3ba', hg: '#4a4c52', hi: .9, expo: 1.05, win: 0, lamp: .5, stars: 0, cloud: '#9a9ca2', moon: 0, sunGlow: 0, vign: .4, rain: 0 },
});

// ---------- textures ----------
function concreteTex(base = '#6c6d72') {
  const cv = newCanvas(512, 512), c = cv.getContext('2d'); c.fillStyle = base; c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) { const x = hash(i * 1.7) * 512, y = hash(i * 3.3) * 512, r = 6 + hash(i * 5.1) * 30; const g = c.createRadialGradient(x, y, 0, x, y, r); const l = hash(i * 7.7) > .5; g.addColorStop(0, l ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.10)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
  c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = 3; for (let i = 0; i <= 2; i++) { c.beginPath(); c.moveTo(i * 256, 0); c.lineTo(i * 256, 512); c.moveTo(0, i * 256); c.lineTo(512, i * 256); c.stroke(); }
  return canvasTex(cv, 8);
}
function woodTex(a = '#8a8d94', b = '#6c6f76', plank = 8) {
  const cv = newCanvas(256, 256), c = cv.getContext('2d'); const h = 256 / plank;
  for (let i = 0; i < plank; i++) { c.fillStyle = i % 2 ? a : b; c.fillRect(0, i * h, 256, h); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(0, i * h, 256, 2); for (let k = 0; k < 14; k++) { c.fillStyle = 'rgba(0,0,0,.10)'; c.fillRect(hash(i * 13 + k) * 256, i * h + hash(i * 7 + k * 3) * h, 24 + hash(k + i) * 70, 1.5); } }
  return canvasTex(cv, 8);
}
function crateTex(light = '#9a9ca2', dark = '#5d5f66') {
  const cv = newCanvas(256, 256), c = cv.getContext('2d'); c.fillStyle = light; c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? 'rgba(0,0,0,.10)' : 'rgba(255,255,255,.06)'; c.fillRect(0, i * 51, 256, 51); c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(0, i * 51, 256, 3); }
  c.fillStyle = dark; c.fillRect(0, 0, 256, 22); c.fillRect(0, 234, 256, 22); c.fillRect(0, 0, 22, 256); c.fillRect(234, 0, 22, 256); c.fillRect(0, 0, 256, 256 * 0);
  c.strokeStyle = dark; c.lineWidth = 16; c.beginPath(); c.moveTo(14, 14); c.lineTo(242, 242); c.stroke();
  for (let k = 0; k < 90; k++) { c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(hash(k * 2.3) * 256, hash(k * 4.1) * 256, 10 + hash(k) * 30, 1.5); }
  return canvasTex(cv, 8);
}
function signTex(lines, w = 1024, h = 256, o = {}) {
  const cv = newCanvas(w, h), c = cv.getContext('2d'); c.fillStyle = o.bg || '#101114'; c.fillRect(0, 0, w, h); c.strokeStyle = o.border || '#d7d8dc'; c.lineWidth = 10; c.strokeRect(14, 14, w - 28, h - 28);
  c.fillStyle = o.fg || '#f1f2f4'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = FONT(900, o.size || 120); lines.forEach((l, i) => c.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * (o.lh || 130)));
  return canvasTex(cv, 8);
}
function screenTex(title, rows) {
  const cv = newCanvas(512, 340), c = cv.getContext('2d'); c.fillStyle = '#e9ebef'; c.fillRect(0, 0, 512, 340); c.fillStyle = '#1b1c21'; c.fillRect(0, 0, 512, 56); c.fillStyle = '#fff'; c.font = FONT(900, 30); c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(title, 20, 29);
  rows.forEach((r, i) => { const y = 78 + i * 46; c.fillStyle = i % 2 ? '#d7dae0' : '#f6f7f9'; c.fillRect(10, y, 492, 40); c.fillStyle = '#1b1c21'; c.font = FONT(800, 22); c.fillText(r[0], 22, y + 21); c.textAlign = 'right'; c.fillText(r[1], 492, y + 21); c.textAlign = 'left'; });
  return canvasTex(cv, 8);
}
function calendarTex() {
  const cv = newCanvas(256, 300), c = cv.getContext('2d'); c.fillStyle = '#f2f3f5'; c.fillRect(0, 0, 256, 300); c.fillStyle = '#1b1c21'; c.fillRect(0, 0, 256, 56); c.fillStyle = '#fff'; c.font = FONT(900, 34); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('CALENDAR', 128, 30);
  c.strokeStyle = '#9a9ca2'; c.lineWidth = 2; for (let r = 0; r < 5; r++) for (let q = 0; q < 7; q++) { c.strokeRect(10 + q * 34, 70 + r * 44, 34, 44); } c.strokeStyle = '#1b1c21'; c.lineWidth = 5; for (const [r, q] of [[0, 1], [0, 2], [0, 3], [1, 0], [1, 1], [1, 2]]) { c.beginPath(); c.moveTo(14 + q * 34, 76 + r * 44); c.lineTo(40 + q * 34, 106 + r * 44); c.moveTo(40 + q * 34, 76 + r * 44); c.lineTo(14 + q * 34, 106 + r * 44); c.stroke(); }
  return canvasTex(cv, 8);
}
function labelTex(txt, o = {}) {
  const cv = newCanvas(512, 280), c = cv.getContext('2d'); c.fillStyle = o.bg || '#e6e7ea'; c.fillRect(0, 0, 512, 280); c.strokeStyle = '#1b1c21'; c.lineWidth = 14; c.strokeRect(10, 10, 492, 260);
  c.fillStyle = '#1b1c21'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = FONT(900, o.size || 86); const ls = txt.split('\n'); ls.forEach((l, i) => c.fillText(l, 256, 140 + (i - (ls.length - 1) / 2) * (o.lh || 96)));
  return canvasTex(cv, 8);
}

// ---------- accessoires ----------
const MAT = { conc: null, wood: null, crate: null };
const mats = () => { if (!MAT.conc) { MAT.conc = M('#ffffff', { r: .95, x: { map: concreteTex() } }); MAT.wood = M('#ffffff', { r: .8, x: { map: woodTex() } }); MAT.crate = M('#ffffff', { r: .85, x: { map: crateTex() } }); } return MAT; };
const gray = (v, o) => M('#' + [v, v, v].map(n => Math.round(n).toString(16).padStart(2, '0')).join(''), o);

function makeCrate(s = .6, label = null) {
  const g = new THREE.Group(); add(g, bx(s, s, s), mats().crate, [0, s / 2, 0]);
  if (label !== null) { const lt = labelTex(label); const p = add(g, new THREE.PlaneGeometry(s * .72, s * .4), M('#ffffff', { r: .7, x: { map: lt } }), [0, s * .5, s / 2 + .004], { cast: false }); }
  return g;
}
function makeChair(w = .4) { const g = new THREE.Group(); const m = gray(70); add(g, rb(w, .05, w, .01), m, [0, .2, 0]); add(g, rb(w, .4, .045, .01), m, [0, .4, -w / 2 + .022]); for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(g, bx(.04, .2, .04), gray(45), [sx * (w / 2 - .03), .1, sz * (w / 2 - .03)]); return g; }
function makeDesk(w = 1.5, d = .7, h = .48, c = 110) { const g = new THREE.Group(); const top = gray(c, { r: .6 }); add(g, rb(w, .06, d, .01), top, [0, h, 0]); for (const sx of [-1, 1]) add(g, bx(.06, h, d * .92), gray(c * .6), [sx * (w / 2 - .06), h / 2, 0]); add(g, bx(w - .1, .3, .04), gray(c * .65), [0, h - .18, -d / 2 + .04]); return g; }
function makeLaptop(tex) { const g = new THREE.Group(); add(g, rb(.5, .03, .36, .01), gray(60, { m: .4, r: .4 }), [0, .015, 0]); const scr = new THREE.Group(); scr.position.set(0, .03, -.18); scr.rotation.x = -.5; g.add(scr); add(scr, rb(.5, .34, .025, .008), gray(40, { m: .4 }), [0, .17, 0]); add(scr, new THREE.PlaneGeometry(.45, .3), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), [0, .17, .0135], { cast: false }); const lg = add(scr, new THREE.CircleGeometry(.04, 20), new THREE.MeshBasicMaterial({ color: '#d9dbe0', fog: false }), [0, .17, -.0135], { cast: false }); lg.rotation.y = Math.PI; return g; }
function makeLamp(h = 4) { const g = new THREE.Group(); add(g, cyl(.02, .02, h * .35, 6), gray(30), [0, h * .825, 0]); add(g, new THREE.ConeGeometry(.55, .38, 20, 1, true), gray(40, { m: .5, x: { side: THREE.DoubleSide } }), [0, h * .64, 0]); const b = add(g, new THREE.SphereGeometry(.13, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false }), [0, h * .62, 0], { cast: false }); return g; }
function makeFloorGlow(r = 2.4, op = .5) { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 28), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.rotation.x = -Math.PI / 2; return m; }

// ---------- les décors ----------
export const SETS = { WH: [0, 0], ROOM: [40, 0], PENT: [80, 0], COURT: [120, 0], CELL: [160, 0], HOME: [200, 0], STUDIO: [240, 0] };

function warehouse(scene, S) {
  const [ox, oz] = SETS.WH; const g = new THREE.Group(); g.position.set(ox, 0, oz); scene.add(g);
  const floor = add(g, new THREE.PlaneGeometry(20, 34), M('#ffffff', { r: .95, x: { map: rep(concreteTex('#707178'), 3, 5) } }), [0, 0, -4], { cast: false }); floor.rotation.x = -Math.PI / 2;
  const wm = M('#5d5e65', { r: .95 });
  add(g, bx(20, 7, .4), wm, [0, 3.5, -13]); add(g, bx(.4, 7, 34), wm, [-10, 3.5, -4]); add(g, bx(.4, 7, 34), wm, [10, 3.5, -4]);
  for (const x of [-9.7, 9.7]) for (let z = 10; z > -13; z -= 4.6) add(g, bx(.5, 7, .5), gray(46), [x, 3.5, z]);
  for (let z = 12; z > -13; z -= 3) add(g, bx(20, .22, .22), gray(34), [0, 6.2, z]);                                   // poutres : ombres rayées au sol
  for (const z of [7, 1, -5]) { const l = makeLamp(6.2); l.position.set(0, 0, z); g.add(l); const gl = makeFloorGlow(2.8, .22); gl.position.set(0, .02, z); g.add(gl); S.lampPools.push(gl); }
  // murs de caisses (instances)
  const cm = mats().crate, N = 520, inst = new THREE.InstancedMesh(bx(.68, .68, .68), cm, N); inst.castShadow = inst.receiveShadow = true; let n = 0; const dm = new THREE.Object3D();
  for (const side of [-1, 1]) for (let col = 0; col < 4; col++) for (let z = 8; z > -12.4; z -= .72) {
    const hgt = 1 + Math.floor(hash(side * 17 + col * 7.3 + z * 3.1) * (col < 2 ? 4.2 : 5.5)); const x = side * (3.5 + col * .72);
    for (let k = 0; k < hgt && n < N; k++) { dm.position.set(x + (hash(n * 1.3) - .5) * .05, .34 + k * .69, z + (hash(n * 2.9) - .5) * .05); dm.rotation.set(0, (hash(n * 5.1) - .5) * .06, 0); dm.updateMatrix(); inst.setMatrixAt(n++, dm.matrix); }
  }
  inst.count = n; g.add(inst);
  // panneau mural (texte changeable)
  S.whSign = add(g, new THREE.PlaneGeometry(6.2, 1.55), new THREE.MeshBasicMaterial({ map: signTex(['EASTERN EUROPE']), toneMapped: false }), [0, 4.4, -12.75], { cast: false });
  S.signCache = {}; S.setSign = txt => { S.whSign.visible = !!txt; if (S._sg === txt || !txt) { S._sg = txt; return; } S._sg = txt; S.whSign.material.map = S.signCache[txt] || (S.signCache[txt] = signTex(txt.split('|'), 1024, 256, { size: txt.includes('|') ? 96 : 120, lh: 100 })); S.whSign.material.needsUpdate = true; };
  // marquage au sol
  for (const x of [-2.7, 2.7]) add(g, new THREE.PlaneGeometry(.12, 30), new THREE.MeshBasicMaterial({ color: '#d9dadf', fog: true }), [x, .012, -3], { cast: false, r: [-Math.PI / 2, 0, 0] });
  const pal = add(g, bx(1.1, .14, 1.1), mats().wood, [-1.2, .07, -2.6]); void pal;
}

function room(scene, S) {
  const [ox, oz] = SETS.ROOM; const g = new THREE.Group(); g.position.set(ox, 0, oz); scene.add(g);
  add(g, new THREE.PlaneGeometry(9, 8), M('#ffffff', { r: .85, x: { map: rep(woodTex('#7e8187', '#62656c', 9), 2, 2) } }), [0, 0, 0], { cast: false, r: [-Math.PI / 2, 0, 0] });
  const wm = M('#9a9ca3', { r: .95 }), wd = M('#7d7f86', { r: .95 });
  add(g, bx(9, 3, .25), wm, [0, 1.5, -3.2]); add(g, bx(.25, 3, 8), wd, [-4.4, 1.5, 0]);
  // fenêtre + store
  add(g, bx(1.3, 1.0, .08), gray(30), [1.9, 1.5, -3.05]); add(g, new THREE.PlaneGeometry(1.15, .85), new THREE.MeshBasicMaterial({ color: '#8f929b', fog: false }), [1.9, 1.5, -3.0], { cast: false });
  for (let i = 0; i < 6; i++) add(g, bx(1.15, .06, .05), gray(40), [1.9, 1.84 - i * .13, -2.97]);
  // bureau + chaise + portable
  const desk = makeDesk(1.6, .7, .48, 120); desk.position.set(-.3, 0, -1.35); desk.rotation.y = Math.PI; g.add(desk);                 // bureau devant le fauteuil : l'utilisateur fait face à la caméra
  S.screens = { bids: screenTex('PUBLIC BIDS', [['HELMETS', 'OPEN'], ['BOOTS', 'OPEN'], ['AMMUNITION', 'OPEN'], ['VEHICLE PARTS', 'OPEN']]) };
  const lap = makeLaptop(S.screens.bids); lap.position.set(-.3, .51, -1.4); lap.rotation.y = Math.PI; g.add(lap);
  const ch = makeChair(.42); ch.position.set(-.3, 0, -2.1); g.add(ch);
  // lit, étagère, affiche
  add(g, rb(1.3, .22, .85, .03), gray(150), [-3.4, .16, -1.9]); add(g, rb(.45, .1, .6, .04), gray(215), [-3.85, .3, -1.9]); add(g, bx(1.4, .04, .3), gray(60), [-3.5, 1.5, -3.0]);
  for (let i = 0; i < 6; i++) add(g, bx(.1 + hash(i) * .06, .28, .2), gray(70 + hash(i * 3) * 110), [-3.9 + i * .22, 1.66, -3.0]);
  S.roomPoster = add(g, new THREE.PlaneGeometry(.9, 1.2), new THREE.MeshBasicMaterial({ map: signTex(['MIAMI', 'BEACH'], 256, 340, { size: 66, lh: 76 }), toneMapped: false }), [-2.0, 1.55, -3.05], { cast: false });
  // petit lampadaire de bureau
  add(g, cyl(.05, .07, .05, 12), gray(30), [.35, .55, -2.65]); add(g, bx(.03, .3, .03), gray(30), [.35, .7, -2.65]); add(g, new THREE.ConeGeometry(.12, .12, 14, 1, true), gray(220, { x: { side: THREE.DoubleSide } }), [.35, .88, -2.6]);
}

function pentagon(scene, S) {
  const [ox, oz] = SETS.PENT; const g = new THREE.Group(); g.position.set(ox, 0, oz); scene.add(g);
  add(g, new THREE.PlaneGeometry(90, 90), M('#7c7f85', { r: .95 }), [0, -.01, 0], { cast: false, r: [-Math.PI / 2, 0, 0] });
  const pent = (R, a0 = Math.PI / 2) => { const s = new THREE.Shape(); for (let i = 0; i < 5; i++) { const a = a0 + i * Math.PI * 2 / 5; const x = Math.cos(a) * R, y = Math.sin(a) * R; i ? s.lineTo(x, y) : s.moveTo(x, y); } s.closePath(); return s; };
  const ring = (R0, R1, h, c) => { const s = pent(R0); s.holes.push(new THREE.Path(pent(R1).getPoints().reverse())); const geo = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }); const m = add(g, geo, gray(c, { r: .8 }), [0, 0, 0]); m.rotation.x = -Math.PI / 2; return m; };
  ring(9.0, 8.1, 1.5, 214); ring(7.5, 6.7, 1.5, 200); ring(6.1, 5.4, 1.5, 188); ring(4.7, 4.1, 1.5, 176); ring(3.4, 2.9, 1.5, 164);
  const plaza = new THREE.Mesh(new THREE.ShapeGeometry(pent(2.6)), gray(228)); plaza.rotation.x = -Math.PI / 2; plaza.position.y = .06; plaza.receiveShadow = true; g.add(plaza);
  // routes, parkings, arbres
  for (const [x, z, w, d] of [[0, 15, 36, 3], [0, -15, 36, 3], [15, 0, 3, 36], [-15, 0, 3, 36]]) add(g, bx(w, .04, d), gray(46), [x, .02, z], { cast: false });
  for (let i = 0; i < 80; i++) { const a = hash(i * 3.3) * Math.PI * 2, r = 11 + hash(i * 7.1) * 28; const x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.abs(x) < 3 || Math.abs(z) < 3) continue; const t = new THREE.Group(); t.position.set(x, 0, z); g.add(t); add(t, bx(.2, .8, .2), gray(60), [0, .4, 0]); add(t, rb(1.2, 1.1, 1.2, .3), gray(90 + hash(i) * 50), [0, 1.3, 0]); }
  for (let i = 0; i < 46; i++) { const x = -12 + (i % 23) * 1.05, z = i < 23 ? 11.5 : 13.0; add(g, bx(.7, .22, .35), gray(130 + hash(i * 5) * 100), [x, .12, z]); }
}

function court(scene, S) {
  const [ox, oz] = SETS.COURT; const g = new THREE.Group(); g.position.set(ox, 0, oz); scene.add(g);
  add(g, new THREE.PlaneGeometry(10, 9), M('#ffffff', { r: .6, x: { map: rep(woodTex('#6f7178', '#54565d', 6), 3, 3) } }), [0, 0, 0], { cast: false, r: [-Math.PI / 2, 0, 0] });
  const wp = M('#85878e', { r: .85 }); add(g, bx(10, 3.4, .25), wp, [0, 1.7, -4.2]); add(g, bx(.25, 3.4, 8.4), wp, [-5, 1.7, 0]); add(g, bx(.25, 3.4, 8.4), wp, [5, 1.7, 0]);
  for (let i = -4; i <= 4; i++) add(g, bx(.28, 3.2, .06), gray(60), [i * 1.1, 1.6, -4.05]);
  add(g, cyl(.7, .7, .06, 32), gray(215), [0, 2.55, -4.05], { r: [Math.PI / 2, 0, 0], cast: false }); add(g, cyl(.5, .5, .08, 32), gray(40), [0, 2.55, -4.03], { r: [Math.PI / 2, 0, 0], cast: false });
  add(g, rb(4.6, .55, 1.7, .03), gray(70), [0, .275, -3.2]);                                           // estrade du juge
  add(g, rb(3.4, .62, .5, .03), gray(105), [0, .86, -2.55]);                                            // pupitre
  add(g, rb(.5, .03, .22, .01), gray(30), [0, 1.18, -2.55]);
  for (const sx of [-1, 1]) { add(g, rb(1.3, .36, .62, .03), gray(95), [sx * 1.45, .18, -.2]); add(g, rb(.55, .05, .4), gray(55), [sx * 1.45, .38, -.2]); }
  for (let r = 0; r < 3; r++) add(g, rb(8.4, .3, .3, .03), gray(70 - r * 8), [0, .15 + r * .02, 2.2 + r * .75]);
}

function cell(scene, S) {
  const [ox, oz] = SETS.CELL; const g = new THREE.Group(); g.position.set(ox, 0, oz); scene.add(g);
  add(g, new THREE.PlaneGeometry(6, 6), M('#ffffff', { r: .95, x: { map: rep(concreteTex('#5b5c62'), 1.5, 1.5) } }), [0, 0, 0], { cast: false, r: [-Math.PI / 2, 0, 0] });
  const wm = M('#8d8e95', { r: .95 }); add(g, bx(6, 3, .3), wm, [0, 1.5, -2.5]); add(g, bx(.3, 3, 5), wm, [-3, 1.5, 0]); add(g, bx(.3, 3, 5), wm, [3, 1.5, 0]);
  // lit superposé, lavabo, fenêtre à barreaux
  for (const y of [.28, 1.0]) add(g, rb(1.9, .1, .85, .02), gray(120), [-1.9, y, -1.9]); for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(g, bx(.06, 1.3, .06), gray(55), [-1.9 + sx * .92, .65, -1.9 + sz * .4]);
  add(g, rb(.6, .5, .45, .05), gray(200), [1.9, .35, -2.2]); add(g, cyl(.16, .12, .08, 16), gray(230), [1.9, .65, -2.15]);
  add(g, bx(1.0, .7, .08), gray(25), [1.2, 2.0, -2.32]); add(g, new THREE.PlaneGeometry(.9, .6), new THREE.MeshBasicMaterial({ color: '#f1f2f5', fog: false }), [1.2, 2.0, -2.27], { cast: false });
  for (let i = -2; i <= 2; i++) add(g, cyl(.018, .018, .64, 6), gray(35), [1.2 + i * .17, 2.0, -2.26]);
  // barreaux devant (côté caméra)
  const bm = gray(38, { m: .6, r: .45 }); for (let x = -2.9; x <= 2.91; x += .2) add(g, cyl(.024, .024, 3, 6), bm, [x, 1.5, 2.3]); for (const y of [.1, 1.5, 2.95]) add(g, bx(6, .08, .08), bm, [0, y, 2.3]);
  const l = makeLamp(3.0); l.position.set(0, 0, -.6); g.add(l);
}

function home(scene, S) {
  const [ox, oz] = SETS.HOME; const g = new THREE.Group(); g.position.set(ox, 0, oz); scene.add(g);
  add(g, new THREE.PlaneGeometry(9, 8), M('#ffffff', { r: .85, x: { map: rep(woodTex('#808389', '#666970', 9), 2, 2) } }), [0, 0, 0], { cast: false, r: [-Math.PI / 2, 0, 0] });
  const wm = M('#a2a4aa', { r: .95 }); add(g, bx(9, 3, .25), wm, [0, 1.5, -3.2]); add(g, bx(.25, 3, 8), M('#8b8d93', { r: .95 }), [-4.4, 1.5, 0]);
  add(g, bx(2.6, 1.5, .08), gray(30), [1.4, 1.6, -3.05]); add(g, new THREE.PlaneGeometry(2.4, 1.3), new THREE.MeshBasicMaterial({ color: '#b4b7be', fog: false }), [1.4, 1.6, -3.0], { cast: false }); add(g, bx(.06, 1.3, .04), gray(30), [1.4, 1.6, -2.97]);
  // canapé, table basse, lampe, calendrier
  const sofa = new THREE.Group(); sofa.position.set(-.8, 0, -2.2); g.add(sofa); add(sofa, rb(2.0, .26, .8, .06), gray(70), [0, .2, 0]); add(sofa, rb(2.0, .46, .22, .06), gray(62), [0, .45, -.32]); for (const sx of [-1, 1]) add(sofa, rb(.2, .38, .8, .05), gray(58), [sx * 1.0, .3, 0]);
  add(g, rb(.9, .05, .5, .02), gray(150), [-.8, .26, -1.0]); for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(g, bx(.05, .24, .05), gray(60), [-.8 + sx * .38, .12, -1.0 + sz * .2]);
  S.calendar = add(g, new THREE.PlaneGeometry(.75, .88), new THREE.MeshBasicMaterial({ map: calendarTex(), toneMapped: false }), [-3.1, 1.5, -3.05], { cast: false });
  add(g, cyl(.04, .05, .5, 10), gray(40), [2.9, .25, -2.5]); add(g, new THREE.ConeGeometry(.2, .25, 16, 1, true), gray(235, { x: { side: THREE.DoubleSide } }), [2.9, .64, -2.5]);
  add(g, rb(1.3, .02, .9, .01), gray(40), [-.8, .011, -1.0], { cast: false });
}

function studio(scene, S) {
  const [ox, oz] = SETS.STUDIO; const g = new THREE.Group(); g.position.set(ox, 0, oz); scene.add(g);
  add(g, new THREE.PlaneGeometry(9, 8), M('#ffffff', { r: .8, x: { map: rep(woodTex('#74767d', '#5a5c63', 8), 2, 2) } }), [0, 0, 0], { cast: false, r: [-Math.PI / 2, 0, 0] });
  add(g, bx(9, 3, .25), gray(52), [0, 1.5, -3.2]); add(g, bx(.25, 3, 8), gray(58), [-4.4, 1.5, 0]);
  for (let i = -4; i < 4; i++) for (let j = 0; j < 4; j++) add(g, bx(.95, .62, .08 + ((i + j) % 2) * .06), gray(34 + ((i + j) % 3) * 12), [i * 1.0 + .5, .4 + j * .66, -3.0]);          // panneaux acoustiques
  const amp = new THREE.Group(); amp.position.set(2.1, 0, -2.55); g.add(amp); add(amp, rb(.9, .75, .45, .03), gray(34), [0, .375, 0]); add(amp, cyl(.24, .24, .03, 24), gray(120, { r: .5 }), [0, .34, .235], { r: [Math.PI / 2, 0, 0] }); add(amp, bx(.9, .1, .46), gray(210), [0, .72, 0]);
  S.pedal = new THREE.Group(); S.pedal.position.set(-.2, .02, -.4); g.add(S.pedal); add(S.pedal, rb(.34, .1, .3, .02), gray(28, { m: .4, r: .4 }), [0, .05, 0]);
  for (const sx of [-1, 1]) add(S.pedal, cyl(.028, .028, .035, 12), gray(220), [sx * .09, .115, -.07]); add(S.pedal, new THREE.SphereGeometry(.018, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false }), [0, .105, .1], { cast: false }); add(S.pedal, rb(.2, .018, .12, .006), gray(235), [0, .109, .0], { cast: false });
  const mic = new THREE.Group(); mic.position.set(-1.6, 0, -1.3); g.add(mic); add(mic, cyl(.012, .012, 1.15, 8), gray(25), [0, .58, 0]); add(mic, cyl(.14, .14, .03, 16), gray(25), [0, .015, 0]); add(mic, new THREE.SphereGeometry(.055, 12, 10), gray(45), [0, 1.2, .05]);
  add(g, rb(1.4, .02, 1.0, .01), gray(30), [0, .011, -.4], { cast: false });
  for (const x of [-3.2, 3.2]) { const l = makeLamp(3.0); l.position.set(x, 0, -2.0); g.add(l); }
}

// ---------- objets animables ----------
function thingCrate(v = 0) {
  const lab = ['MADE IN\nCHINA', 'ALBANIA', 'AMMO', ''][Math.min(3, v | 0)];
  return makeCrate(.6, lab || null);
}
function thingCash() { const g = new THREE.Group(); add(g, rb(.34, .1, .2, .01), gray(215), [0, .05, 0]); add(g, bx(.07, .102, .202), gray(40), [0, .05, 0]); return g; }
function thingDoc(txt = 'CONTRACT') { const g = new THREE.Group(); add(g, bx(.3, .01, .4), M('#ffffff', { r: .6, x: { map: labelTex(txt, { size: 60 }) } }), [0, 0, 0]); return g; }

export function buildSets(scene) {
  const S = {}; atmosphere(scene, S); S.lampPools = []; S.isSets = true;
  add(scene, new THREE.PlaneGeometry(900, 900), gray(26), [0, -.03, 0], { cast: false, r: [-Math.PI / 2, 0, 0] });
  warehouse(scene, S); room(scene, S); pentagon(scene, S); court(scene, S); cell(scene, S); home(scene, S); studio(scene, S);
  S.makeThing = (kind, v = 0) => { if (kind === 'crate') return thingCrate(v); if (kind === 'cash') return thingCash(); if (kind === 'doc') return thingDoc(); throw new Error('objet inconnu ' + kind); };
  return S;
}
