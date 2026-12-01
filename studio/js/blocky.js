// Personnages « blocs » (têtes cubiques arrondies, visages dessinés, membres à 2 segments) + souris + chat
import { THREE, newCanvas, canvasTex, clamp, lerp, smooth, hash } from './core.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const FACES = {};
// visage 256×256 posé sur la face avant de la tête
export function faceTex(skin, kind = 'neutral') {
  const key = skin + '|' + kind; if (FACES[key]) return FACES[key];
  const cv = newCanvas(512, 512), c = cv.getContext('2d'); c.scale(2, 2); c.fillStyle = skin; c.fillRect(0, 0, 256, 256);
  const eye = (x, y, w = 17, h = 30, look = 0) => { c.fillStyle = '#16100d'; c.beginPath(); c.ellipse(x, y, w, h, 0, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x + look * 3 + 5, y - h * .38, w * .3, 0, 7); c.fill(); };
  const brow = (x1, y1, x2, y2, w = 9) => { c.strokeStyle = '#2a1a12'; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
  c.lineCap = 'round'; c.lineJoin = 'round';
  const cheeks = () => { c.fillStyle = 'rgba(235,110,90,.28)'; c.beginPath(); c.ellipse(58, 168, 22, 14, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(198, 168, 22, 14, 0, 0, 7); c.fill(); };
  const stroke = (w, col = '#2a1710') => { c.strokeStyle = col; c.lineWidth = w; };
  const closedEyes = (y = 114) => { stroke(10); c.beginPath(); c.moveTo(64, y); c.quadraticCurveTo(88, y + 16, 112, y); c.moveTo(144, y); c.quadraticCurveTo(168, y + 16, 192, y); c.stroke(); };
  if (kind === 'neutral') { eye(88, 112); eye(168, 112); brow(66, 76, 108, 72); brow(148, 72, 190, 76); stroke(9); c.beginPath(); c.moveTo(104, 178); c.lineTo(152, 178); c.stroke(); cheeks(); }
  else if (kind === 'blink') { closedEyes(116); brow(66, 78, 108, 74); brow(148, 74, 190, 78); stroke(9); c.beginPath(); c.moveTo(104, 178); c.lineTo(152, 178); c.stroke(); cheeks(); }
  else if (kind === 'happy') { eye(88, 110); eye(168, 110); brow(66, 72, 108, 66); brow(148, 66, 190, 72); stroke(9); c.beginPath(); c.arc(128, 156, 42, .15 * Math.PI, .85 * Math.PI); c.stroke(); cheeks(); }
  else if (kind === 'laugh') { closedEyes(108); c.fillStyle = '#4a1a14'; c.beginPath(); c.moveTo(82, 150); c.quadraticCurveTo(128, 150, 174, 150); c.quadraticCurveTo(168, 214, 128, 214); c.quadraticCurveTo(88, 214, 82, 150); c.fill(); c.fillStyle = '#e8605a'; c.beginPath(); c.ellipse(128, 202, 26, 11, 0, 0, 7); c.fill(); cheeks(); }
  else if (kind === 'shock') { eye(88, 110, 20, 38); eye(168, 110, 20, 38); brow(62, 58, 108, 50); brow(148, 50, 194, 58); c.fillStyle = '#4a1a14'; c.beginPath(); c.ellipse(128, 184, 22, 30, 0, 0, 7); c.fill(); }
  else if (kind === 'angry') { eye(88, 118, 15, 24); eye(168, 118, 15, 24); brow(58, 62, 112, 92, 12); brow(198, 62, 144, 92, 12); stroke(10); c.beginPath(); c.moveTo(98, 190); c.quadraticCurveTo(128, 166, 158, 190); c.stroke(); }
  else if (kind === 'sad') { eye(88, 120, 16, 26); eye(168, 120, 16, 26); brow(62, 92, 108, 70); brow(194, 92, 148, 70); stroke(9); c.beginPath(); c.moveTo(100, 190); c.quadraticCurveTo(128, 170, 156, 190); c.stroke(); c.fillStyle = '#8fd0ff'; c.beginPath(); c.moveTo(182, 140); c.quadraticCurveTo(196, 168, 182, 180); c.quadraticCurveTo(168, 168, 182, 140); c.fill(); }
  else if (kind === 'think') { eye(88, 114, 15, 26, -1); eye(168, 114, 15, 26, -1); brow(66, 80, 108, 66); brow(148, 78, 190, 84); stroke(9); c.beginPath(); c.moveTo(108, 182); c.lineTo(150, 176); c.stroke(); }
  else if (kind === 'scared') { eye(88, 110, 19, 36); eye(168, 110, 19, 36); brow(62, 62, 108, 52); brow(148, 52, 194, 62); stroke(9); c.beginPath(); c.moveTo(92, 186); for (let i = 0; i <= 6; i++) c.lineTo(92 + i * 12, 186 + (i % 2 ? -8 : 6)); c.stroke(); }
  else if (kind === 'smirk') { eye(88, 114, 15, 26); eye(168, 114, 15, 26); brow(66, 78, 108, 72); brow(148, 66, 190, 78); stroke(9); c.beginPath(); c.moveTo(104, 182); c.quadraticCurveTo(140, 192, 166, 166); c.stroke(); }
  else if (kind === 'sleepy') { closedEyes(118); stroke(9); c.beginPath(); c.moveTo(108, 184); c.lineTo(148, 184); c.stroke(); }
  else if (kind === 'wow') { eye(88, 108, 21, 36); eye(168, 108, 21, 36); c.fillStyle = '#fff'; c.beginPath(); c.arc(97, 96, 8, 0, 7); c.arc(177, 96, 8, 0, 7); c.fill(); brow(62, 64, 108, 54); brow(148, 54, 194, 64); c.fillStyle = '#4a1a14'; c.beginPath(); c.ellipse(128, 182, 16, 22, 0, 0, 7); c.fill(); cheeks(); }
  else if (kind === 'tender') { eye(88, 114, 18, 30); eye(168, 114, 18, 30); c.fillStyle = '#fff'; c.beginPath(); c.arc(98, 102, 7, 0, 7); c.arc(178, 102, 7, 0, 7); c.fill(); brow(66, 82, 108, 70); brow(148, 70, 190, 82); stroke(9); c.beginPath(); c.arc(128, 162, 30, .2 * Math.PI, .8 * Math.PI); c.stroke(); cheeks(); }
  else if (kind === 'shy') { const blush = () => { c.fillStyle = 'rgba(235,90,90,.42)'; c.beginPath(); c.ellipse(56, 166, 26, 17, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(200, 166, 26, 17, 0, 0, 7); c.fill(); }; eye(88, 124, 15, 24, -2); eye(168, 124, 15, 24, -2); brow(64, 92, 108, 80); brow(148, 80, 192, 92); stroke(9); c.beginPath(); c.moveTo(104, 190); c.quadraticCurveTo(116, 184, 128, 190); c.quadraticCurveTo(140, 196, 152, 188); c.stroke(); blush(); c.fillStyle = '#8fd0ff'; c.beginPath(); c.moveTo(210, 62); c.quadraticCurveTo(222, 86, 210, 96); c.quadraticCurveTo(198, 86, 210, 62); c.fill(); }
  else if (kind === 'love') { const heart = (x, y, r) => { c.fillStyle = '#e8412c'; c.beginPath(); c.moveTo(x, y + r * .9); c.bezierCurveTo(x - r * 1.5, y - r * .1, x - r * .7, y - r * 1.2, x, y - r * .35); c.bezierCurveTo(x + r * .7, y - r * 1.2, x + r * 1.5, y - r * .1, x, y + r * .9); c.fill(); }; heart(88, 110, 26); heart(168, 110, 26); brow(66, 70, 108, 66); brow(148, 66, 190, 70); stroke(9); c.beginPath(); c.arc(128, 156, 42, .15 * Math.PI, .85 * Math.PI); c.stroke(); cheeks(); }
  else if (kind === 'wink') { eye(88, 112); stroke(10); c.beginPath(); c.moveTo(146, 116); c.quadraticCurveTo(168, 100, 190, 116); c.stroke(); brow(66, 72, 108, 66); brow(148, 62, 190, 74); stroke(9); c.beginPath(); c.moveTo(100, 176); c.quadraticCurveTo(140, 196, 168, 164); c.stroke(); cheeks(); }
  const t = canvasTex(cv, 8); return (FACES[key] = t);
}

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: o.r ?? .62, metalness: o.m ?? 0, ...(o.extra || {}) });
const rbox = (w, h, d, r = .014) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2));
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const add = (par, geo, mat, p = [0, 0, 0], shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(...p); m.castShadow = shadow; m.receiveShadow = true; par.add(m); return m; };
const TH = .19, SH = .17, HIP = .38;   // cuisse, tibia, hauteur des hanches

// ---------- poses : bras [tangage, écart, coude], jambes (hanche, genou), buste, tête ----------
const P0 = { la: [0, .1, .12], ra: [0, .1, .12], ll: 0, rl: 0, lk: 0, rk: 0, tx: 0, hx: 0, hy: 0, hz: 0, y: 0, toe: 0, sw: 1 };
const mk = o => ({ ...P0, ...o });
export const POSES = {
  idle: t => mk({ la: [Math.sin(t * 1.7) * .04, .1, .12], ra: [-Math.sin(t * 1.7) * .04, .1, .12], hx: Math.sin(t * 1.1) * .03 }),
  look: t => mk({ hy: Math.sin(t * 1.3) * .6, hx: .04 }),
  shock: t => mk({ la: [-2.5, .35, .3], ra: [-2.5, .35, .3], tx: -.12, hx: -.2, y: Math.sin(t * 45) * .004, sw: 0 }),
  scared: t => mk({ la: [-.9, .2, 1.6], ra: [-.9, .2, 1.6], tx: .1, hx: .1, ll: -.28, rl: -.28, lk: .55, rk: .55, y: Math.sin(t * 38) * .004, sw: 0 }),
  point: () => mk({ ra: [-1.5, .12, .04], la: [0, .1, .15], hy: .2, sw: 0 }),
  pointL: () => mk({ la: [-1.5, .12, .04], ra: [0, .1, .15], hy: -.2, sw: 0 }),
  pointUp: t => mk({ ra: [-2.95, .12, .05], hx: -.12, tx: -.05, y: Math.abs(Math.sin(t * 9)) * .02, sw: 0 }),
  think: () => mk({ ra: [-1.0, .15, 2.15], la: [-.55, -.3, 1.8], hx: .1, hz: .12, tx: .03, sw: 0 }),
  hammer: t => mk({ ra: [-1.0, .1, .55 + (Math.sin(t * 10) + 1) * .6], la: [-.4, .2, .9], tx: .08, sw: 0 }),
  scrape: t => mk({ ra: [-.9, .1, 1.2 + Math.sin(t * 7) * .38], la: [-.35, .2, .9], tx: .1, hx: .12, sw: 0 }),
  wave: t => mk({ ra: [-2.7, .5 + Math.sin(t * 9) * .3, .4], sw: 0 }),
  cheer: t => mk({ la: [-2.9, .3, .1], ra: [-2.9, .3, .1], y: Math.abs(Math.sin(t * 8)) * .07, sw: 0 }),
  angry: t => mk({ la: [-.35, .5, 1.25], ra: [-.35, .5, 1.25], tx: .08, hx: .06, hy: Math.sin(t * 14) * .06, y: Math.sin(t * 22) * .004, sw: 0 }),
  fist: t => mk({ ra: [-2.2 + Math.sin(t * 14) * .25, .2, .8], la: [-.2, .3, .6], tx: .06, sw: 0 }),
  hips: () => mk({ la: [-.1, .55, 1.3], ra: [-.1, .55, 1.3], sw: 0 }),
  crossed: () => mk({ la: [-.9, -.45, 2.1], ra: [-.9, -.45, 2.1], sw: 0 }),
  shrug: () => mk({ la: [-.2, .7, 1.1], ra: [-.2, .7, 1.1], hz: .1, sw: 0 }),
  laugh: t => mk({ la: [-.5, .2, 1.4], ra: [-.5, .2, 1.4], tx: -.1, y: Math.abs(Math.sin(t * 12)) * .02, sw: 0 }),
  carry: () => mk({ la: [-.55, -.02, 1.3], ra: [-.55, -.02, 1.3], tx: -.03, sw: 0 }),
  lantern: () => mk({ ra: [-1.1, .12, .75], la: [0, .12, .12], sw: 0 }),
  offer: () => mk({ la: [-1.0, .05, .6], ra: [-1.0, .05, .6], tx: .06, sw: 0 }),
  hide: t => mk({ ll: -1.35, rl: -1.35, lk: 1.9, rk: 1.9, tx: .28, la: [-.7, .15, 1.5], ra: [-.7, .15, 1.5], y: Math.sin(t * 1.4) * .003, sw: 0 }),
  sleepy: t => mk({ ll: -1.35, rl: -1.35, lk: 1.9, rk: 1.9, tx: .18, hx: .45 + Math.sin(t * 1.2) * .18, la: [-.5, .15, 1.6], ra: [-.5, .15, 1.6], sw: 0 }),
  kneel: () => mk({ ll: -1.4, lk: 1.55, rl: 0, rk: 1.5, tx: .12, la: [-.5, .1, 1.0], ra: [-1.0, .1, .7], sw: 0 }),
  kneelPlace: () => mk({ ll: -1.4, lk: 1.55, rl: 0, rk: 1.5, tx: .32, la: [-.6, .1, .8], ra: [-1.5, .05, .25], hx: .15, sw: 0 }),
  tiptoe: t => mk({ toe: 1, ll: -.12, rl: -.12, lk: .26, rk: .26, tx: .12, la: [-.15, .75, .5], ra: [-.15, .75, .5], hx: .06, sw: 0 }),
  peek: () => mk({ ll: -1.35, rl: -1.35, lk: 1.9, rk: 1.9, tx: .5, hx: -.35, la: [-.9, .15, 1.2], ra: [-.9, .15, 1.2], sw: 0 }),
  lean: t => mk({ tx: .3, la: [-.9, .1, 1.0], ra: [-.9, .1, 1.0], hx: -.15 + Math.sin(t * 2) * .03, sw: 0 }),
  shh: () => mk({ ra: [-1.25, -.12, 2.35], la: [-.3, .1, .5], hx: .05, sw: 0 }),
  sit: () => mk({ ll: -1.5, rl: -1.5, lk: 1.5, rk: 1.5, la: [-.3, .1, .9], ra: [-.3, .1, .9], sw: 0 }),
  sitType: t => mk({ ll: -1.5, rl: -1.5, lk: 1.5, rk: 1.5, la: [-1.0 + Math.sin(t * 13) * .05, .1, .8], ra: [-1.0 + Math.sin(t * 13 + 2) * .05, .1, .8], tx: .1, hx: .14, sw: 0 }),
  salute: () => mk({ ra: [-2.0, .5, 2.5], la: [0, .1, .12], hx: -.05, sw: 0 }),
  strum: t => mk({ la: [-.85, .15, .9 + Math.sin(t * 10) * .32], ra: [-1.3, .35, .45], tx: .04, hx: .1, hy: .12, sw: 0 }),
  bars: () => mk({ la: [-1.35, .22, .35], ra: [-1.35, .22, .35], tx: .06, hx: .06, sw: 0 }),
  handsUp: t => mk({ la: [-2.6, .55, .25], ra: [-2.6, .55, .25], y: Math.sin(t * 3) * .004, sw: 0 }),
};
export function blendPose(a, b, k) {
  const o = {}; for (const key in a) { const x = a[key], y = b[key] ?? x; o[key] = Array.isArray(x) ? x.map((v, i) => lerp(v, y[i] ?? v, k)) : lerp(x, y, k); } return o;
}
export const GAITS = { walk: { stride: .44, amp: .62, v: 1.2 }, slow: { stride: .36, amp: .5, v: .8 }, run: { stride: .62, amp: 1.0, v: 2.6 }, tiptoe: { stride: .3, amp: .42, v: .6 }, kid: { stride: .34, amp: .7, v: 1.3 } };

// ---------- objets tenus en main ----------
function cyl(rt, rbm, h, s = 16) { return new THREE.CylinderGeometry(rt, rbm, h, s); }
function makeHeld(kind) {
  const g = new THREE.Group(); g.visible = false;
  if (kind === 'trowel') { add(g, box(.025, .09, .025), std('#6b4a2a'), [0, -.05, 0]); const b = add(g, box(.07, .01, .13), std('#c9ced6', { r: .35, m: .6 }), [0, -.1, .075]); b.rotation.x = .1; }
  else if (kind === 'brick') { add(g, box(.24, .12, .2), std('#b4513a', { r: .8 }), [0, 0, 0]); }
  else if (kind === 'lantern') {
    const metal = std('#2b2b2b', { r: .5, m: .5 }); add(g, new THREE.TorusGeometry(.04, .006, 6, 14, Math.PI), metal, [0, -.03, 0]);
    add(g, box(.115, .014, .115), metal, [0, -.115, 0]); add(g, box(.115, .014, .115), metal, [0, -.235, 0]);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(g, box(.012, .12, .012), metal, [sx * .052, -.175, sz * .052]);
    g.userData.core = add(g, box(.075, .1, .075), std('#fff3c2', { extra: { emissive: new THREE.Color('#ffb347'), emissiveIntensity: 2.6 } }), [0, -.175, 0], false);
  }
  else if (kind === 'card') { const m = std('#162044', { r: .4, extra: { emissive: new THREE.Color('#1d2b52'), emissiveIntensity: .5 } }); add(g, rbox(.26, .165, .01, .006), m, [0, -.02, 0]); add(g, box(.05, .04, .012), std('#e8b53a', { r: .4, extra: { emissive: new THREE.Color('#8a6416'), emissiveIntensity: .6 } }), [-.07, -.0, .006]); g.rotation.x = -.5; }
  else if (kind === 'box') { add(g, rbox(.36, .27, .27, .01), std('#c8a06a', { r: .9 }), [0, 0, 0]); add(g, box(.07, .275, .272), std('#e2cfa0', { r: .6 }), [0, 0, 0]); }
  else if (kind === 'gavel') { add(g, box(.025, .17, .025), std('#5a5a60'), [0, -.07, 0]); add(g, rbox(.1, .06, .06, .01), std('#2c2c30', { r: .5 }), [0, -.16, 0]); g.rotation.x = -.2; }
  else if (kind === 'paper') { add(g, box(.21, .012, .29), std('#f4f4f6', { r: .6 }), [0, -.02, .06]); for (let i = 0; i < 4; i++) add(g, box(.15, .003, .012), std('#8a8c92'), [0, -.012, -.02 + i * .05], false); g.rotation.x = -.35; }
  else if (kind === 'guitar') { const wd = std('#c9cbd1', { r: .55 }), dk = std('#26272b', { r: .5 }); add(g, rbox(.3, .26, .07, .03), wd, [0, 0, 0]); add(g, rbox(.22, .2, .07, .03), wd, [0, .2, 0]); add(g, cyl(.05, .05, .075, 18), dk, [0, .02, .0], false).rotation.x = Math.PI / 2; add(g, rbox(.06, .62, .035, .008), dk, [.25, .22, .01]).rotation.z = -1.25; add(g, rbox(.07, .1, .04, .01), dk, [.55, .31, .01]).rotation.z = -1.25; g.position.set(0, .12, .13); g.rotation.z = .35; }
  else if (kind === 'loaf') { add(g, new RoundedBoxGeometry(.22, .09, .1, 2, .04), std('#d79a4a', { r: .8 }), [0, -.02, 0]); }
  return g;
}

// ---------- humain ----------
export function makePerson(o = {}) {
  const skin = o.skin || '#f2c9a0', shirt = o.shirt || '#3f86d6', pants = o.pants || '#4a4f66', hat = o.hat || 'none', hair = o.hair || '#5a3a22', apron = o.apron, shoes = o.shoes || '#3a2a20';
  const root = new THREE.Group(); const body = new THREE.Group(); root.add(body); const P = { root, body, kind: 'person', faceKind: 'neutral', scale: o.s || 1, blinkSeed: o.seed || 1 };
  const mShirt = std(shirt), mSkin = std(skin, { r: .7 }), mPants = std(pants), mShoe = std(shoes);
  const makeLeg = s => {
    const g = new THREE.Group(); g.position.set(s * .088, HIP, 0); body.add(g); add(g, rbox(.15, TH, .16), mPants, [0, -TH / 2, 0]);
    const kn = new THREE.Group(); kn.position.set(0, -TH, 0); g.add(kn); add(kn, rbox(.14, SH, .15), mPants, [0, -SH / 2, 0]);
    const ft = new THREE.Group(); ft.position.set(0, -SH, 0); kn.add(ft); add(ft, rbox(.16, .05, .21, .02), mShoe, [0, -.012, .03]); return { g, kn, ft };
  };
  P.legs = [makeLeg(-1), makeLeg(1)];
  P.hips = new THREE.Group(); P.hips.position.set(0, HIP, 0); body.add(P.hips);
  P.torso = add(P.hips, rbox(.35, .38, .2, .02), mShirt, [0, .19, 0]);
  add(P.hips, rbox(.36, .05, .21, .015), std('#3a2c22'), [0, .02, 0]);       // ceinture
  if (apron) { add(P.hips, rbox(.28, .3, .02, .008), std(apron), [0, .15, .11]); add(P.hips, rbox(.1, .08, .02, .008), std(apron), [0, .33, .11]); }
  if (o.collar) add(P.hips, rbox(.2, .04, .21, .01), std(o.collar), [0, .375, 0]);
  const makeArm = s => {
    const g = new THREE.Group(); g.position.set(s * .225, .34, 0); P.hips.add(g); add(g, rbox(.115, .14, .125, .02), mShirt, [0, -.07, 0]);
    const el = new THREE.Group(); el.position.set(0, -.14, 0); g.add(el); add(el, rbox(.1, .12, .11, .02), mShirt, [0, -.06, 0]);
    const hand = new THREE.Group(); hand.position.set(0, -.12, 0); el.add(hand); add(hand, rbox(.09, .08, .09, .025), mSkin, [0, -.035, 0]); return { g, el, hand };
  };
  P.arms = [makeArm(-1), makeArm(1)];
  P.headG = new THREE.Group(); P.headG.position.set(0, .395, 0); P.hips.add(P.headG);
  const hm = [0, 1, 2, 3, 4, 5].map(i => i === 4 ? new THREE.MeshStandardMaterial({ map: faceTex(skin, 'neutral'), roughness: .7 }) : mSkin);
  P.head = new THREE.Mesh(new RoundedBoxGeometry(.3, .3, .3, 3, .04), hm); P.head.position.y = .15; P.head.castShadow = true; P.headG.add(P.head); P.faceMat = hm[4];
  // cheveux (toujours là, sous le chapeau)
  const mHair = std(hair, { r: .85 });
  add(P.headG, rbox(.31, .09, .31, .03), mHair, [0, .275, 0]); add(P.headG, rbox(.31, .2, .07, .03), mHair, [0, .2, -.125]); add(P.headG, rbox(.07, .15, .22, .02), mHair, [-.145, .22, -.01]); add(P.headG, rbox(.07, .15, .22, .02), mHair, [.145, .22, -.01]);
  if (o.fringe !== false && hat === 'none') add(P.headG, rbox(.31, .06, .08, .02), mHair, [0, .285, .135]);
  // chapeau (retirable)
  P.hatG = new THREE.Group(); P.headG.add(P.hatG); const hc = o.hatColor || '#2f5fae';
  if (hat === 'cap') { add(P.hatG, rbox(.33, .1, .33, .035), std(hc), [0, .33, 0]); add(P.hatG, rbox(.3, .025, .16, .01), std(hc), [0, .295, .2]); add(P.hatG, box(.04, .03, .04), std('#fff'), [0, .39, 0]); }
  else if (hat === 'hat') { add(P.hatG, rbox(.46, .03, .46, .012), std(hc), [0, .305, 0]); add(P.hatG, rbox(.27, .15, .27, .03), std(hc), [0, .38, 0]); add(P.hatG, box(.275, .035, .275), std('#2a1a10'), [0, .335, 0]); }
  else if (hat === 'bonnet') { add(P.hatG, rbox(.34, .13, .34, .05), std(hc), [0, .35, 0]); add(P.hatG, new THREE.SphereGeometry(.045, 10, 8), std('#fff'), [0, .445, 0]); }
  else if (hat === 'helmet') { add(P.hatG, rbox(.35, .17, .35, .075), std(hc, { r: .7 }), [0, .35, 0]); add(P.hatG, rbox(.39, .03, .39, .015), std(hc, { r: .7 }), [0, .29, 0]); add(P.hatG, box(.2, .035, .03), std('#24262a'), [0, .33, .175]); }
  else if (hat === 'chef') { add(P.hatG, rbox(.31, .06, .31, .02), std('#f6f3ee'), [0, .32, 0]); add(P.hatG, rbox(.34, .2, .34, .06), std('#fbf9f5'), [0, .45, 0]); }
  if (o.longHair) { add(P.headG, rbox(.33, .52, .07, .03), mHair, [0, .04, -.16]); for (const sx of [-1, 1]) add(P.headG, rbox(.06, .36, .14, .02), mHair, [sx * .17, .06, -.07]); if (o.bun) add(P.headG, new THREE.SphereGeometry(.07, 10, 8), mHair, [0, .36, -.13]); }
  if (o.glasses) { const gm = std('#15151a', { r: .4 }); for (const sx of [-1, 1]) { add(P.headG, rbox(.085, .06, .012, .004), gm, [sx * .047, .167, .156]); } add(P.headG, rbox(.03, .01, .012, .002), gm, [0, .175, .156]); }
  if (o.tie) add(P.hips, rbox(.05, .22, .02, .008), std(o.tie), [0, .26, .105]);
  if (o.beard) { add(P.headG, rbox(.27, .1, .1, .03), std(o.beard), [0, .06, .14]); add(P.headG, rbox(.2, .06, .08, .02), std(o.beard), [0, .12, .15]); }
  if (o.mustache) add(P.headG, rbox(.17, .026, .045, .01), std(o.mustache), [0, .132, .153]);
  // objets
  P.held = { trowel: makeHeld('trowel'), brick: makeHeld('brick'), lantern: makeHeld('lantern'), loaf: makeHeld('loaf'), card: makeHeld('card'), box: makeHeld('box'), gavel: makeHeld('gavel'), paper: makeHeld('paper'), guitar: makeHeld('guitar') };
  const hd = P.arms[1].hand; hd.add(P.held.trowel); hd.add(P.held.lantern); hd.add(P.held.loaf); hd.add(P.held.card); hd.add(P.held.gavel); hd.add(P.held.paper); P.held.gavel.position.set(0, -.04, .03); P.held.paper.position.set(0, -.03, .05); P.hips.add(P.held.guitar); P.held.card.position.set(0, -.04, .05); P.held.trowel.position.set(0, -.05, 0); P.held.lantern.position.set(0, -.07, 0); P.held.loaf.position.set(0, -.07, .04);
  P.chest = new THREE.Group(); P.chest.position.set(0, .2, .3); P.hips.add(P.chest); P.chest.add(P.held.brick); P.chest.add(P.held.box); P.held.box.position.set(0, .05, -.02);
  root.scale.setScalar(P.scale);
  P.setHold = k => { for (const n in P.held) P.held[n].visible = n === k; P.holding = k; };
  P.setHat = on => { P.hatG.visible = on; };
  P.setFace = k => { if (P.faceKind !== k) { P.faceKind = k; P.faceMat.map = faceTex(skin, k); P.faceMat.needsUpdate = true; } };
  // ph = phase de marche (π par pas), amp ∈ [0,1]
  P.apply = (pose, ph = 0, amp = 0) => {
    const sw = (pose.sw ?? 1) * amp, A = .55 * amp, KA = .8 * amp;
    const sR = Math.sin(ph), sL = Math.sin(ph + Math.PI);
    const hR = (pose.rl || 0) + sR * A, hL = (pose.ll || 0) + sL * A;
    const kR = (pose.rk || 0) + Math.max(0, -Math.cos(ph)) * KA, kL = (pose.lk || 0) + Math.max(0, -Math.cos(ph + Math.PI)) * KA;
    const toe = pose.toe || 0;
    [[P.legs[0], hL, kL], [P.legs[1], hR, kR]].forEach(([L, h, k]) => { L.g.rotation.x = h; L.kn.rotation.x = k; L.ft.rotation.x = -(h + k) + toe * .9; });
    const fy = (h, k) => TH * Math.cos(h) + SH * Math.cos(h + k);
    body.position.y = Math.max(fy(hL, kL), fy(hR, kR)) + .02 + toe * .045 - HIP + (pose.y || 0);
    const armL = pose.la, armR = pose.ra;
    P.arms[0].g.rotation.set(armL[0] + sL * .45 * sw, 0, -armL[1]); P.arms[0].el.rotation.x = -armL[2] - Math.max(0, sL) * .3 * sw;
    P.arms[1].g.rotation.set(armR[0] + sR * .45 * sw, 0, armR[1]); P.arms[1].el.rotation.x = -armR[2] - Math.max(0, sR) * .3 * sw;
    P.hips.rotation.x = pose.tx; P.headG.rotation.set(pose.hx, pose.hy, pose.hz);
  };
  P.headWorld = v => { P.headG.updateWorldMatrix(true, false); return v.set(0, .5, 0).applyMatrix4(P.headG.matrixWorld); };
  return P;
}

// ---------- souris ----------
export function makeMouse(o = {}) {
  const fur = o.fur || '#b9a58f'; const root = new THREE.Group(); const body = new THREE.Group(); root.add(body); const M = { root, body, kind: 'mouse', scale: o.s || 1 };
  const mf = std(fur, { r: .8 }), pink = std('#f0b8b8', { r: .8 }), dark = std('#14100e', { r: .4 });
  add(body, rbox(.085, .075, .15, .03), mf, [0, .06, 0]);
  M.head = new THREE.Group(); M.head.position.set(0, .068, .095); body.add(M.head);
  add(M.head, rbox(.07, .066, .085, .028), mf, [0, 0, .025]); add(M.head, rbox(.034, .03, .04, .014), pink, [0, -.01, .074]);
  for (const s of [-1, 1]) { const e = add(M.head, new THREE.CylinderGeometry(.03, .03, .008, 14), pink, [s * .04, .05, -.005]); e.rotation.z = s * .45; e.rotation.x = Math.PI / 2 - .35; add(M.head, new THREE.SphereGeometry(.0105, 8, 8), dark, [s * .027, .012, .06]); add(M.head, box(.05, .002, .002), std('#ddd'), [s * .045, -.008, .066]); }
  M.tail = new THREE.Group(); M.tail.position.set(0, .05, -.075); body.add(M.tail); add(M.tail, box(.01, .01, .12), std('#e8b8b0'), [0, 0, -.06]);
  M.legs = [[-.032, .06], [.032, .06], [-.032, -.045], [.032, -.045]].map(([x, z]) => { const g = new THREE.Group(); g.position.set(x, .03, z); body.add(g); add(g, box(.02, .034, .028), mf, [0, -.012, .004]); return g; });
  M.setFace = () => {}; M.setHold = () => {}; M.setHat = () => {};
  M.apply = (pose, ph = 0, amp = 0) => {
    const w = Math.sin(ph) * amp * .9; M.legs[0].rotation.x = w; M.legs[3].rotation.x = w; M.legs[1].rotation.x = -w; M.legs[2].rotation.x = -w;
    const up = pose.up || 0; M.legs[0].rotation.x -= up * 1.4; M.legs[1].rotation.x -= up * 1.4;
    body.position.y = Math.abs(Math.cos(ph)) * amp * .01 + (pose.y || 0); M.tail.rotation.y = Math.sin(ph * .8) * .35 * amp + (pose.tail || 0); body.rotation.x = -up; body.position.z = -up * .02; M.head.rotation.x = up * .9;
    body.rotation.y = pose.hy || 0;
  };
  M.headWorld = v => { body.updateWorldMatrix(true, false); return v.set(0, .17, .05).applyMatrix4(body.matrixWorld); };
  root.scale.setScalar(M.scale);
  return M;
}

// ---------- chat ----------
export function makeCat(o = {}) {
  const fur = o.fur || '#e8923a'; const root = new THREE.Group(); const body = new THREE.Group(); root.add(body); const C = { root, body, kind: 'cat', scale: o.s || 1, faceKind: 'neutral' };
  const mf = std(fur, { r: .75 }), stripe = std('#b9651f', { r: .8 });
  add(body, rbox(.19, .17, .4, .05), mf, [0, .18, 0]); for (const z of [-.08, .02, .12]) add(body, box(.195, .03, .045), stripe, [0, .245, z]);
  C.headG = new THREE.Group(); C.headG.position.set(0, .27, .25); body.add(C.headG);
  const hm = [0, 1, 2, 3, 4, 5].map(i => i === 4 ? new THREE.MeshStandardMaterial({ map: faceTex(fur, 'neutral'), roughness: .8 }) : mf);
  C.head = add(C.headG, new RoundedBoxGeometry(.19, .17, .16, 3, .035), hm, [0, 0, 0]); C.faceMat = hm[4];
  for (const s of [-1, 1]) { const e = add(C.headG, new THREE.ConeGeometry(.045, .08, 4), mf, [s * .062, .12, -.01]); e.rotation.y = Math.PI / 4; add(C.headG, box(.012, .002, .08), std('#f2f2f2'), [s * .08, -.03, .07]); }
  C.tail = new THREE.Group(); C.tail.position.set(0, .22, -.2); body.add(C.tail); const tl = add(C.tail, rbox(.045, .045, .32, .02), mf, [0, .1, -.11]); tl.rotation.x = -.55;
  C.legs = [[-.065, .14], [.065, .14], [-.065, -.14], [.065, -.14]].map(([x, z]) => { const g = new THREE.Group(); g.position.set(x, .1, z); body.add(g); add(g, rbox(.055, .11, .055, .02), mf, [0, -.055, 0]); return g; });
  C.setFace = k => { if (C.faceKind !== k) { C.faceKind = k; C.faceMat.map = faceTex(fur, k); C.faceMat.needsUpdate = true; } };
  C.setHold = () => {}; C.setHat = () => {};
  C.apply = (pose, ph = 0, amp = 0) => {
    const w = Math.sin(ph) * amp * .8; C.legs[0].rotation.x = w; C.legs[3].rotation.x = w; C.legs[1].rotation.x = -w; C.legs[2].rotation.x = -w;
    const sit = pose.sit || 0; C.tail.rotation.y = Math.sin(ph * .7 + 1) * .3 * amp + Math.sin(pose.tt || 0) * .35 * (1 - amp); C.tail.rotation.x = pose.tailUp ? -.7 : 0;
    body.rotation.x = -sit * .55; body.position.y = Math.abs(Math.cos(ph)) * amp * .02 - sit * .06; C.headG.rotation.set(sit * .5 + (pose.hx || 0), pose.hy || 0, 0);
    C.legs[2].rotation.x += sit * 1.2; C.legs[3].rotation.x += sit * 1.2;
  };
  C.headWorld = v => { C.headG.updateWorldMatrix(true, false); return v.set(0, .22, 0).applyMatrix4(C.headG.matrixWorld); };
  root.scale.setScalar(C.scale);
  return C;
}

// ---------- évaluation d'une piste de déplacement (clés en temps global) ----------
const wrapAngle = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const EASES = { lin: u => u, smooth: u => u * u * (3 - 2 * u), in: u => u * u, out: u => 1 - (1 - u) * (1 - u) };
export function evalTrack(keys, t) {
  let i = 0; while (i + 1 < keys.length && keys[i + 1].t <= t) i++;
  const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)]; const span = Math.max(1e-6, b.t - a.t), u = a === b ? 0 : clamp((t - a.t) / span);
  const k = (EASES[a.ease] || EASES.smooth)(u);
  const p = [0, 1, 2].map(j => lerp(a.p[j], b.p[j], k)); const ry = a.ry + wrapAngle(b.ry - a.ry) * k;
  const walks = a.walk !== false && a !== b; let dist = 0; for (let j = 0; j < i; j++) { const A = keys[j], B = keys[j + 1]; if (A.walk !== false) dist += Math.hypot(B.p[0] - A.p[0], B.p[2] - A.p[2]); }
  const seg = Math.hypot(b.p[0] - a.p[0], b.p[2] - a.p[2]); const speed = walks ? seg / span : 0; if (walks) dist += seg * k;
  return { p, ry, a, b, u, speed, dist, i };
}
export function stepAt(keys, t) { let r = keys[0]; for (const k of keys) { if (k.t <= t) r = k; else break; } return r; }   // valeur « en escalier »
