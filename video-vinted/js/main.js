import { THREE, M, add, G, V3, clamp, lerp, ease, easeIO, smooth, pop, rng } from './lib.js';
import { buildChar, resetPose, face, idle, walkPose, ikArm, handWorld, setHand, swingArm, HIP } from './chars.js';
import { makeJacket, makePhone, makeCoin, makeParcel, textPlane, makeFolded } from './props.js';
import { buildStreet, buildThrift, buildHome, buildStage } from './sets.js';
import { setGlowScale } from './fx.js';

const W = 1080, H = 1920;
const q = new URLSearchParams(location.search);
const RS = +(q.get('rs') || 1.5); // échelle de rendu 3D (sur-échantillonnage)
await document.fonts.load('900 40px "Inter Display"'); await document.fonts.load('700 40px "Inter Display"');
const VOICE = await (await fetch('/build/voice.json')).json();
let BEATJ = null; try { BEATJ = await (await fetch('/build/beat.json')).json(); } catch (e) { BEATJ = null; }

// ---------------- rendu ----------------
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: false });
renderer.setPixelRatio(1); renderer.setSize(Math.round(W * RS), Math.round(H * RS)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(40, W / H, .05, 120);
const comp = document.createElement('canvas'); comp.width = W; comp.height = H; const cx = comp.getContext('2d');
document.body.style.margin = 0; document.body.appendChild(comp); comp.style.width = '540px';

// ---------------- monde ----------------
const OFF = { street: 0, thrift: 100, home: 200, stage: 300 };
const Z = { street: buildStreet(), thrift: buildThrift(), home: buildHome(), stage: buildStage() };
for (const k in Z) { Z[k].group.position.x = OFF[k]; scene.add(Z[k].group); }
Z.home.ring.position.set(-1.0, 0, 1.9);
const LEO = buildChar({ skin: 0xf0c4a0, hair: 0x3a2a20, jacket: 0x1f2c4a, jacket2: 0x2a3a60, pants: 0x3f5f8f, boots: 0x6b4a30, scarf: 0xf1ead8, hat: 'beanie', hatColor: 0xff8a3d, hatColor2: 0xffa060, pom: 0xfff3e6, beard: true, seed: 3, eye: 0x5a3a22 });
const INES = buildChar({ skin: 0xb77c58, hair: 0x201510, jacket: 0xd9a441, jacket2: 0xe6b655, pants: 0x2b2f3a, boots: 0xece6dc, scarf: 0x2f7d6d, hat: 'curls', hatColor: 0xe8503a, seed: 11, eye: 0x3a2418, lip: 0xa84a45, cheek: 0xd9705f, lashes: true, earrings: true });
scene.add(LEO.root, INES.root);
const JACKET = makeJacket({ price: '8 €' }); scene.add(JACKET);
const PHONE = makePhone({ scale: 1 }); scene.add(PHONE);
const COINS = []; for (let i = 0; i < 46; i++) { const c = makeCoin(.11); c.visible = false; scene.add(c); COINS.push(c); }
const TAGS = [];
['7 €', '21 €', '35 €', '79 €', '35 €', '21 €'].forEach((s, i) => {
  const m = textPlane(.7, .42, (c) => { c.fillStyle = ['#ffc734', '#14b3a8', '#e8387c', '#1d2b5e', '#e8387c', '#14b3a8'][i]; c.beginPath(); c.roundRect(4, 4, 504, 292, 40); c.fill(); c.fillStyle = i === 3 ? '#fff' : '#1a1a1f'; c.font = '900 150px "Inter Display"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, 256, 160); }, 512);
  m.material.side = THREE.DoubleSide; m.castShadow = true; m.visible = false; scene.add(m); TAGS.push(m);
});
const BIGTAG = (txt, color, fg) => { const m = textPlane(1.5, .9, (c) => { c.fillStyle = color; c.beginPath(); c.roundRect(6, 6, 500, 300, 50); c.fill(); c.fillStyle = fg; c.font = '800 54px "Inter Display"'; c.textAlign = 'center'; c.fillText(txt[0], 256, 90); c.font = '900 170px "Inter Display"'; c.textBaseline = 'middle'; c.fillText(txt[1], 256, 215); }, 512); m.material.side = THREE.DoubleSide; m.castShadow = true; m.visible = false; scene.add(m); return m; };
const TAG_BUY = BIGTAG(['ACHAT', '8 €'], '#f4f1ea', '#1a1a1f'), TAG_SELL = BIGTAG(['VENTE', '35 €'], '#09b1ba', '#ffffff');
const FOLD = makeFolded(); FOLD.visible = false; scene.add(FOLD);
const LID = new THREE.Group(); scene.add(LID); add(LID, G.box(.5, .02, .38), M(0xc89a62, .9), { p: [0, 0, .19] });

// ---------------- utilitaires de scène ----------------
const DEG = Math.PI / 180;
const v3 = (a, o = 0) => new THREE.Vector3(a[0] + o, a[1], a[2]);
const lerpA = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
function orbit(c, r, h, a0, a1, u) { const a = lerp(a0, a1, u) * DEG; return [c[0] + Math.sin(a) * r, h, c[2] + Math.cos(a) * r]; }
function setChar(C, o, pos, ry, lean = 0) { resetPose(C); C.root.visible = true; C.root.position.set(pos[0] + o, pos[1], pos[2]); C.root.rotation.set(0, ry, 0); C.spine.rotation.x = lean; }
function hideAll() { LEO.root.visible = false; INES.root.visible = false; JACKET.visible = false; PHONE.visible = false; COINS.forEach(c => c.visible = false); TAGS.forEach(t => t.visible = false); TAG_BUY.visible = false; TAG_SELL.visible = false; LID.visible = false; FOLD.visible = false; }
function hand(C, k, target, pole) { ikArm(C, k, target, pole || V3(0, -1, -.2)); }
function holdJacket(C, k, extra = [0, -.1, 0], ry = null) { C.root.updateMatrixWorld(true); const h = handWorld(C, k); JACKET.visible = true; JACKET.position.set(h.x + extra[0], h.y + extra[1], h.z + extra[2]); JACKET.rotation.set(0, ry === null ? C.root.rotation.y : ry, Math.sin(_t * 2.3) * .035); }
function face2(C, t, e) { face(C, t, e); }
function headLook(C, tx, ty, tz) { C.root.updateMatrixWorld(true); const hp = C.head.getWorldPosition(V3()); const d = V3(tx, ty, tz).sub(hp); const ry = Math.atan2(d.x, d.z) - C.root.rotation.y; C.head.rotation.y = clamp(Math.atan2(Math.sin(ry), Math.cos(ry)), -.9, .9); C.head.rotation.x = clamp(-Math.atan2(d.y, Math.hypot(d.x, d.z)), -.5, .5); }

const JPL = (zone) => [JACKET.position.x - OFF[zone], JACKET.position.y, JACKET.position.z];
const TPL = (zone) => { JACKET.updateMatrixWorld(true); const v = JACKET.userData.tag.getWorldPosition(V3()); return [v.x - OFF[zone], v.y, v.z]; };
const addA = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
// pièces qui tombent (pile sur le podium)
function coinsFall(t0, t, n, o = 300, spread = .8, h0 = 6) {
  const r = rng(77);
  for (let i = 0; i < COINS.length; i++) {
    const c = COINS[i]; if (i >= n) { c.visible = false; continue; }
    const ts = t0 + i * .11, a = clamp((t - ts) / .75); const ang = r() * 6.28, rad = Math.sqrt(r()) * spread;
    const layer = Math.floor(i / 9); const lx = Math.cos(ang) * rad, lz = Math.sin(ang) * rad;
    c.visible = t >= ts; if (!c.visible) continue;
    c.position.set(o + lx, lerp(h0, .3 + layer * .035, a * a), lz); c.rotation.set((1 - a) * 9 + r() * .2, (1 - a) * 5, (1 - a) * 3 + (r() - .5) * .3);
  }
}

// ---------------- plans ----------------
// z: zone ; seg: index de ligne de voix ; w: poids de durée ; cam/act ; txt: évènements de texte
const S = [];
const shot = (o) => S.push(o);

// ===== LIGNE 0 : accroche =====
shot({ z: 'street', seg: 0, w: 2.4,
  cam: (u) => { const x = lerp(-12.6, -7.6, u); return { p: lerpA([x + 3.6, .7, 5.2], [x + 2.4, 1.0, 3.4], easeIO(u)), l: [x + .4, 1.1, .4], f: lerp(46, 40, u) }; },
  act: (u, t, o) => { const x = lerp(-12.6, -7.6, u); setChar(LEO, o, [x, 0, .4], Math.PI / 2); walkPose(LEO, x * 5.2); face2(LEO, t, { smile: .6 }); },
  txt: [{ t: .15, k: 'title', s: 'ACHAT-REVENTE\n*HIVER* ❄️', y: 360 }] });
shot({ z: 'stage', seg: 0, w: 1.9,
  cam: (u) => ({ p: lerpA([.35, 1.3, 1.0], [0, 1.55, 3.8], easeIO(u)), l: [0, 1.28, 0], f: lerp(26, 40, u) }),
  act: (u, t, o) => { JACKET.visible = true; JACKET.position.set(o, 1.75 + Math.sin(t * 2) * .02, 0); JACKET.rotation.set(0, u * Math.PI * 1.3 - .3, 0); JACKET.userData.tag.visible = false; },
  txt: [{ t: .1, k: 'title', s: 'VESTE DE SKI\n*VINTAGE* 90s', y: 340 }] });
shot({ z: 'stage', seg: 0, w: 2.2,
  cam: (u) => ({ p: orbit([0, 0, 0], 3.4, lerp(1.2, 1.6, u), lerp(-42, 38, easeIO(u)), 0, 0), l: [-.05, 1.2, 0], f: 44 }),
  act: (u, t, o) => { setChar(LEO, o, [0, .22, 0], 0); hand(LEO, 'A', V3(o - .4, 1.45 + Math.sin(t * 3) * .02, .3), V3(-.4, -1, 0)); setHand(LEO, 'A', .8, .3); hand(LEO, 'B', V3(o + .42, 1.35, .3), V3(.6, -1, .2)); setHand(LEO, 'B', .8, 1); holdJacket(LEO, 'A', [0, -.07, .02], .15 * Math.sin(t * 2)); face2(LEO, t, { smile: 1, brow: .5 }); idle(LEO, t); headLook(LEO, o + .4, 1.4, 3); JACKET.userData.tag.visible = true; },
  txt: [{ t: .5, k: 'chip', s: '🔥 PRODUIT NICHE', x: 540, y: 1180, bg: '#ffc734', fg: '#1a1a1f' }] });

// ===== LIGNE 1 : où la trouver =====
shot({ z: 'street', seg: 1, w: 1.7,
  cam: (u) => ({ p: lerpA([-12.5, 1.5, .9], [-4.5, 1.7, .8], easeIO(u)), l: lerpA([-10, 2.0, -6], [-7, 2.2, -6], u), f: 50 }),
  act: (u, t, o) => { setChar(LEO, o, [lerp(-8.5, -6.2, u), 0, -1.7], Math.PI / 2 - .3); walkPose(LEO, u * 12); face2(LEO, t, { smile: .7 }); },
  txt: [{ t: .15, k: 'title', s: 'OÙ LA *TROUVER* ?', y: 1020, size: 88 }, { t: .55, k: 'chip', s: 'RESSOURCERIE · VIDE-GRENIER · EMMAÜS', x: 540, y: 1175, bg: '#ffffff', fg: '#1a1a1f', size: 36 }] });
shot({ z: 'thrift', seg: 1, w: 1.9,
  cam: (u) => { const x = lerp(2.5, -1.8, u); return { p: [x + 1.6, 1.35, lerp(7.5, 5.8, u)], l: [x - 1.4, 1.2, 2.2], f: 44 }; },
  act: (u, t, o) => { const x = lerp(2.5, -1.8, u); setChar(LEO, o, [x, 0, 4.4], -Math.PI / 2 + .35); walkPose(LEO, u * 14); face2(LEO, t, { smile: .6, lookX: -.5 }); JACKET.visible = true; JACKET.position.set(o - 3.9, 1.52, 2.6); JACKET.rotation.set(0, 0, 0); },
  txt: [] });
shot({ z: 'thrift', seg: 1, w: 1.5,
  cam: (u) => ({ p: orbit([-3.9, 0, 2.6], lerp(1.5, .95, easeIO(u)), 1.15, lerp(-30, 25, u), 0, 0), l: [-3.9, 1.0, 2.6], f: 36 }),
  act: (u, t, o) => { JACKET.visible = true; JACKET.position.set(o - 3.9, 1.52, 2.6); JACKET.rotation.set(0, 0, 0); JACKET.userData.tag.rotation.z = Math.sin(t * 3) * .25; JACKET.userData.tag.visible = true; },
  txt: [{ t: .3, k: 'num', s: 'QUELQUES €', y: 1150, color: '#ffc734', size: 150 }] });

// ===== LIGNE 2 : les marques =====
shot({ z: 'thrift', seg: 2, w: 2.2,
  cam: (u) => ({ p: lerpA([-1.2, 1.5, 4.2], [-6.2, 1.5, 4.6], easeIO(u)), l: [-3.9, 1.25, 2.9], f: 40 }),
  act: (u, t, o) => { setChar(LEO, o, [-3.9, 0, 3.7], Math.PI, .08); const x = lerp(-3.3, -4.1, u); hand(LEO, 'A', V3(o + x, 1.3 + Math.sin(t * 9) * .03, 3.0), V3(0, -1, .3)); setHand(LEO, 'A', .3, 0); swingArm(LEO, 'B', .2, .1, .4); face2(LEO, t, { smile: .5, lookX: Math.sin(t * 3) * .6 }); LEO.head.rotation.y = Math.sin(t * 4) * .3; JACKET.visible = true; JACKET.position.set(o - 3.9, 1.52, 2.6); JACKET.rotation.set(0, 0, 0); },
  txt: [{ t: .2, k: 'chip', s: '🔎 CHERCHE LES MARQUES', x: 540, y: 380, bg: '#ffffff', fg: '#1a1a1f' }] });
shot({ z: 'thrift', seg: 2, w: 1.7,
  cam: (u) => ({ p: lerpA([-4.0, 1.65, 5.6], [-4.0, 1.62, 4.55], easeIO(u)), l: [-4.05, 1.5, 3.7], f: lerp(40, 28, u) }),
  act: (u, t, o) => { setChar(LEO, o, [-3.9, 0, 3.7], 0); hand(LEO, 'A', V3(o - 4.3, 1.3, 3.95), V3(-.3, -1, 0)); setHand(LEO, 'A', .8, .4); swingArm(LEO, 'B', 0, .1, .3); holdJacket(LEO, 'A', [0, -.07, .02], 0); face2(LEO, t, { smile: .7, open: .9 * smooth(u * 3), brow: 1 }); LEO.head.rotation.x = -.1; },
  txt: [{ t: .25, k: 'big', s: 'OH ! 😍', y: 520, size: 190 }] });
shot({ z: 'thrift', seg: 2, w: 3.0,
  cam: (u) => { const j = JPL('thrift'); return { p: orbit([j[0], 0, j[2]], lerp(1.75, 1.15, easeIO(u)), lerp(1.25, 1.0, u), lerp(-38, 30, easeIO(u)), 0, 0), l: [j[0], j[1] - .28, j[2]], f: 34 }; },
  act: (u, t, o) => { setChar(LEO, o, [-3.9, 0, 3.7], 0); hand(LEO, 'A', V3(o - 4.3, 1.3, 3.95), V3(-.3, -1, 0)); setHand(LEO, 'A', .8, .4); swingArm(LEO, 'B', .1, .1, .3); holdJacket(LEO, 'A', [0, -.07, .02], .35 * Math.sin(t * 1.5)); face2(LEO, t, { smile: 1 }); JACKET.userData.tag.visible = true; },
  txt: [{ t: .2, k: 'chip', s: 'KILLY', x: 250, y: 560, bg: '#e8387c', fg: '#fff', rot: -6 }, { t: .75, k: 'chip', s: 'FILA', x: 800, y: 700, bg: '#14b3a8', fg: '#fff', rot: 5 },
    { t: 1.3, k: 'chip', s: 'RODEO', x: 280, y: 880, bg: '#ffc734', fg: '#1a1a1f', rot: 4 }, { t: 1.85, k: 'chip', s: 'COLUMBIA', x: 780, y: 1010, bg: '#1d2b5e', fg: '#fff', rot: -4 }] });

// ===== LIGNE 3 : vérifier l'état =====
shot({ z: 'thrift', seg: 3, w: 2.6,
  cam: (u) => { const j = JPL('thrift'); return { p: addA(j, [lerp(.7, .4, u), lerp(.45, .3, u), lerp(1.5, 1.15, u)]), l: addA(j, [0, -.3, 0]), f: 38 }; },
  act: (u, t, o) => { setChar(LEO, o, [-3.9, 0, 3.7], .35); hand(LEO, 'A', V3(o - 4.21, 1.28, 4.08), V3(-.3, -1, 0)); setHand(LEO, 'A', .8, .4); holdJacket(LEO, 'A', [0, -.07, .02], .35);
    JACKET.userData.zip.position.y = -.1 - .42 * (.5 + .5 * Math.sin(t * 5)); JACKET.updateMatrixWorld(true); const zp = JACKET.userData.zip.getWorldPosition(V3()); hand(LEO, 'B', zp.add(V3(.02, 0, .05)), V3(.3, -1, .3)); setHand(LEO, 'B', .9, .5, true); face2(LEO, t, { smile: .3, brow: -.3, lookX: .4 }); },
  txt: [{ t: .2, k: 'check', s: 'Fermeture éclair', i: 0 }, { t: .8, k: 'check', s: 'Coutures', i: 1 }, { t: 1.4, k: 'check', s: 'Taches', i: 2 }] });
shot({ z: 'thrift', seg: 3, w: 2.2,
  cam: (u) => { const tp = TPL('thrift'); return { p: addA(tp, [lerp(.55, .25, easeIO(u)), lerp(.3, .14, easeIO(u)), lerp(.95, .7, easeIO(u))]), l: addA(tp, [0, .16, 0]), f: lerp(34, 28, u) }; },
  act: (u, t, o) => { setChar(LEO, o, [-3.9, 0, 3.7], .35); hand(LEO, 'A', V3(o - 4.21, 1.28, 4.08), V3(-.3, -1, 0)); setHand(LEO, 'A', .8, .4); holdJacket(LEO, 'A', [0, -.07, .02], .35); JACKET.userData.zip.position.y = -.1; JACKET.updateMatrixWorld(true); const tp = JACKET.userData.tag.getWorldPosition(V3()); hand(LEO, 'B', tp.add(V3(.07, .03, .05)), V3(.3, -1, .3)); setHand(LEO, 'B', .5, .8, true); face2(LEO, t, { smile: .5, lookX: .4 }); },
  txt: [{ t: .2, k: 'check', s: 'Étiquette de taille', i: 3 }, { t: .8, k: 'chip', s: '✅ TOUT EST OK', x: 540, y: 1180, bg: '#2fb36a', fg: '#fff' }] });

// ===== LIGNE 4 : photos =====
shot({ z: 'home', seg: 4, w: 2.0,
  cam: (u) => ({ p: lerpA([2.5, 4.2, 7.8], [-.7, 1.9, 5.6], easeIO(u)), l: lerpA([-1.0, 1.0, -1], [-.9, 1.3, -1.4], u), f: 46 }),
  act: (u, t, o) => { setChar(INES, o, [-1.45, 0, 1.9], Math.PI / 2 - .2); hand(INES, 'A', V3(o - 1.0, 1.38, 1.9), V3(0, -1, .2)); setHand(INES, 'A', .6, .3); face2(INES, t, { smile: .9 }); idle(INES, t);
    const x = lerp(3.2, -.2, u); setChar(LEO, o, [x, 0, lerp(2.2, -1.8, u)], lerp(Math.PI * -.7, Math.PI, u * .9)); walkPose(LEO, u * 16); holdJacket(LEO, 'A', [0, -.1, .1]); LEO.updateMatrixWorld?.(true); face2(LEO, t, { smile: .7 }); },
  txt: [{ t: .15, k: 'title', s: 'À LA MAISON 🏠\n*LUMIÈRE* NATURELLE', y: 340, size: 74 }] });
shot({ z: 'home', seg: 4, w: 1.9,
  cam: (u) => ({ p: lerpA([-2.7, 1.6, 1.6], [-2.2, 1.5, .6], u), l: [-1.0, 1.4, -2.6], f: 38 }),
  act: (u, t, o) => { setChar(LEO, o, [-.7, 0, -2.5], Math.PI, .05); const k = ease(u * 2.2); hand(LEO, 'B', V3(lerp(o - .85, o - 1.0, k), lerp(1.3, 2.03, k), lerp(-2.3, -3.2, k)), V3(-.5, -.5, .2)); setHand(LEO, 'B', .5, .3); swingArm(LEO, 'A', .1, .1, .3);
    JACKET.visible = true; JACKET.position.set(lerp(o - .55, o - 1.0, k), lerp(1.2, 2.0, k), lerp(-2.3, -3.3, k)); JACKET.rotation.set(0, 0, 0); JACKET.userData.tag.visible = true;
    setChar(INES, o, [-1.2, 0, .7], Math.PI + .1); hand(INES, 'A', V3(o - 1.0, 1.42, -.3), V3(.4, -1, 0)); hand(INES, 'B', V3(o - 1.3, 1.5, -.3), V3(-.4, -1, 0)); setHand(INES, 'A', .8, .5); setHand(INES, 'B', .8, .5); face2(INES, t, { smile: .8 }); face2(LEO, t, { smile: .9 }); },
  txt: [{ t: .3, k: 'chip', s: '🧥 SUR CINTRE', x: 540, y: 400, bg: '#ffffff', fg: '#1a1a1f' }] });
shot({ z: 'home', seg: 4, w: 1.7,
  cam: (u) => ({ p: lerpA([-.9, 1.5, .5], [-.95, 1.5, 1.2], u), l: [-1.0, 1.45, -.7], f: lerp(26, 34, u) }),
  act: (u, t, o) => { PHONE.visible = true; PHONE.scale.setScalar(4.2); PHONE.position.set(o - 1.0, 1.45, -.7); PHONE.rotation.set(0, 0, 0); PHONE.userData.show({ screen: 'camera', flash: u > .8 ? (1 - (u - .8) / .2) * .9 : 0 });
    JACKET.visible = true; JACKET.position.set(o - 1.0, 2.0, -3.3); JACKET.rotation.set(0, 0, 0); JACKET.userData.tag.visible = true; },
  txt: [{ t: 1.1, k: 'flash' }, { t: .2, k: 'chip', s: '📸 MONTRE LES DÉFAUTS', x: 540, y: 400, bg: '#ffc734', fg: '#1a1a1f' }] });

// ===== LIGNE 5 : titre précis =====
shot({ z: 'stage', seg: 5, w: 2.4,
  cam: (u) => ({ p: lerpA([.2, 1.5, 3.0], [-.15, 1.4, 2.2], easeIO(u)), l: [0, 1.4, 0], f: 36 }),
  act: (u, t, o) => { PHONE.visible = true; PHONE.scale.setScalar(5.2); PHONE.position.set(o, 1.4, 0); PHONE.rotation.set(0, Math.sin(t * .8) * .12, 0); PHONE.userData.show({ screen: 'listing', p: clamp(u * 1.25), blink: Math.floor(t * 3) % 2, press: 0 }); },
  txt: [{ t: .2, k: 'title', s: 'UN TITRE\n*PRÉCIS*', y: 330 }] });
shot({ z: 'stage', seg: 5, w: 2.3,
  cam: (u) => ({ p: orbit([0, 0, 0], 2.4, 1.5, lerp(28, -28, easeIO(u)), 0, 0), l: [0, 1.4, 0], f: 36 }),
  act: (u, t, o) => { PHONE.visible = true; PHONE.scale.setScalar(5.2); PHONE.position.set(o, 1.4, 0); PHONE.rotation.set(0, 0, 0); PHONE.userData.show({ screen: 'listing', p: .86, blink: 0, press: 0 }); },
  txt: [{ t: .1, k: 'chip', s: 'MARQUE', x: 220, y: 560, bg: '#e8387c', fg: '#fff', rot: -5 }, { t: .55, k: 'chip', s: 'TAILLE', x: 830, y: 700, bg: '#14b3a8', fg: '#fff', rot: 5 }, { t: 1.0, k: 'chip', s: 'VINTAGE 90s', x: 300, y: 1130, bg: '#ffc734', fg: '#1a1a1f', rot: 4 }, { t: 1.45, k: 'chip', s: 'SKI', x: 820, y: 1250, bg: '#1d2b5e', fg: '#fff', rot: -4 }] });
shot({ z: 'home', seg: 5, w: 2.4,
  cam: (u) => ({ p: lerpA([.4, 1.55, 5.0], [.8, 1.45, 4.2], easeIO(u)), l: lerpA([.65, 1.4, 0], [.7, 1.4, 0], u), f: 38 }),
  act: (u, t, o) => { setChar(LEO, o, [.2, 0, .1], .3); setChar(INES, o, [1.2, 0, .1], -.3);
    hand(INES, 'A', V3(o + .72, 1.38, .5), V3(-.3, -1, .2)); setHand(INES, 'A', .7, .4); swingArm(INES, 'B', 0, .1, .3);
    hand(LEO, 'B', V3(o + .5, 1.56 + Math.sin(t * 5) * .03, .62), V3(.5, -1, .1)); setHand(LEO, 'B', .95, .2, true); swingArm(LEO, 'A', 0, .1, .3);
    PHONE.visible = true; PHONE.scale.setScalar(2.6); PHONE.position.set(o + .7, 1.5, .5); PHONE.rotation.set(0, 0, 0); PHONE.userData.show({ screen: 'listing', p: clamp(.55 + u * .5), blink: 0, press: 0 });
    face2(LEO, t, { smile: .8, lookX: .6, brow: .5 }); face2(INES, t, { smile: .9, lookX: -.5 }); LEO.head.rotation.y = .3 + Math.sin(t * 3) * .1; INES.head.rotation.y = -.3; idle(LEO, t); idle(INES, t); },
  txt: [{ t: .3, k: 'chip', s: '⌨️ LES MOTS QUE LES GENS TAPENT', x: 540, y: 380, bg: '#ffffff', fg: '#1a1a1f', size: 40 }] });

// ===== LIGNE 6 : le prix =====
shot({ z: 'stage', seg: 6, w: 2.7,
  cam: (u) => ({ p: lerpA([.5, 1.35, 2.7], [-.5, 1.5, 2.3], u), l: [0, 1.4, 0], f: 36 }),
  act: (u, t, o) => { PHONE.visible = true; PHONE.scale.setScalar(5.4); PHONE.position.set(o, 1.4, 0); PHONE.rotation.set(0, 0, 0); PHONE.userData.show({ screen: 'results', p: clamp(u * 1.5) }); },
  txt: [{ t: .15, k: 'title', s: 'ANNONCES\n*SIMILAIRES*', y: 330 }, { t: .9, k: 'chip', s: '7 €', x: 230, y: 1300, bg: '#ffc734', fg: '#1a1a1f', rot: -5 }, { t: 1.4, k: 'chip', s: '21 €', x: 420, y: 1370, bg: '#14b3a8', fg: '#fff', rot: 3 }, { t: 1.9, k: 'chip', s: '35 €', x: 620, y: 1300, bg: '#e8387c', fg: '#fff', rot: -3 }, { t: 2.35, k: 'chip', s: '79 €', x: 820, y: 1370, bg: '#1d2b5e', fg: '#fff', rot: 5 }] });
shot({ z: 'stage', seg: 6, w: 2.1,
  cam: (u) => ({ p: orbit([0, 0, 0], 3.7, lerp(1.2, 2.0, u), lerp(-50, 40, easeIO(u)), 0, 0), l: [0, 1.4, 0], f: 40 }),
  act: (u, t, o) => { JACKET.visible = true; JACKET.position.set(o, 1.75, 0); JACKET.rotation.set(0, t * .9, 0); JACKET.userData.tag.visible = false;
    TAGS.forEach((m, i) => { const a = t * 1.1 + i * Math.PI * 2 / 6; m.visible = true; m.scale.setScalar(.62); m.position.set(o + Math.cos(a) * 1.45, 1.45 + Math.sin(t * 2 + i) * .18, Math.sin(a) * 1.45); m.lookAt(cam.position); }); },
  txt: [{ t: .25, k: 'num', s: '7 € → 79 €', y: 1250, color: '#ffc734', size: 150 }, { t: .7, k: 'chip', s: 'selon la marque et l\'état', x: 540, y: 1400, bg: '#ffffff', fg: '#1a1a1f', size: 38 }] });
shot({ z: 'stage', seg: 6, w: 1.9,
  cam: (u) => ({ p: lerpA([0, 1.4, 3.2], [.35, 1.55, 2.5], easeIO(u)), l: [0, 1.4, 0], f: 36 }),
  act: (u, t, o) => { PHONE.visible = true; PHONE.scale.setScalar(5.2); PHONE.position.set(o, 1.4, 0); PHONE.rotation.set(0, 0, 0); PHONE.userData.show({ screen: 'listing', p: 1, blink: 0, press: u > .55 && u < .75 ? 1 : 0 }); coinsFall(S_t0() + .6 * S_dur(), S_t(), u > .6 ? 22 : 0, o, 1.1, 5); },
  txt: [{ t: .15, k: 'big', s: '35 €', y: 540, size: 260, color: '#ffc734' }, { t: 1.15, k: 'chip', s: '✅ ANNONCE PUBLIÉE', x: 540, y: 1300, bg: '#2fb36a', fg: '#fff' }] });

// ===== LIGNE 7 : l'envoi =====
shot({ z: 'home', seg: 7, w: 1.6,
  cam: (u) => ({ p: [lerp(1.6, .8, u) + Math.sin(u * 6) * .04, 1.5, 5.6], l: [1.2, 1.4, 0.3], f: 46 }),
  act: (u, t, o) => { setChar(LEO, o, [.5, 0, .2], .35); setChar(INES, o, [1.9, 0, .2], -.35);
    hand(INES, 'B', V3(o + 2.2, 1.6, .55), V3(0, -.6, .6)); setHand(INES, 'B', .6, .2);
    const jump = u > .55 ? Math.abs(Math.sin((u - .55) * 9)) * .12 : 0; LEO.hips.position.y += jump; INES.hips.position.y += jump;
    if (u > .55) { hand(LEO, 'B', V3(o + 1.2, 1.95, .35), V3(0, -1, .5)); hand(INES, 'A', V3(o + 1.2, 1.95, .35), V3(0, -1, .5)); setHand(LEO, 'B', 0, 0); setHand(INES, 'A', 0, 0); swingArm(LEO, 'A', .1, .1, .3); } else { swingArm(LEO, 'A', .1, .1, .3); swingArm(LEO, 'B', .15, .1, .3); swingArm(INES, 'A', .1, .1, .3); }
    PHONE.visible = true; PHONE.scale.setScalar(2.2); INES.root.updateMatrixWorld(true); const hw = handWorld(INES, 'B'); PHONE.position.set(hw.x + .02, hw.y + .12, hw.z + .08); PHONE.rotation.set(-.2, -.5, .1); PHONE.userData.show({ screen: 'sold', p: clamp(u * 1.6) });
    face2(LEO, t, { smile: 1, open: u > .5 ? .8 : 0, brow: 1 }); face2(INES, t, { smile: 1, open: u > .5 ? .8 : 0, brow: 1 }); },
  txt: [{ t: .45, k: 'big', s: 'VENDU ! 🎉', y: 520, size: 165, color: '#ffc734' }] });
shot({ z: 'home', seg: 7, w: 1.5,
  cam: (u) => ({ p: lerpA([1.3, 1.9, 4.1], [2.0, 1.6, 3.6], easeIO(u)), l: [2.0, .95, 1.9], f: 36 }),
  act: (u, t, o) => { setChar(LEO, o, [2.1, 0, 1.0], 0, .3); const down = easeIO(clamp((u - .32) / .28)), cl = smooth((u - .64) / .3);
    if (u < .32) { hand(LEO, 'B', V3(o + 2.25, 1.42, 1.75), V3(0, -1, .3)); setHand(LEO, 'B', .7, .3); holdJacket(LEO, 'B', [0, -.07, .02], 0); hand(LEO, 'A', V3(o + 1.8, 1.1, 1.8), V3(0, -1, .3)); setHand(LEO, 'A', .4, .2); }
    else { const y = lerp(1.32, 1.04, down); FOLD.visible = true; FOLD.position.set(o + 2.0, y, 1.9); FOLD.rotation.y = .1; hand(LEO, 'B', V3(o + 2.24, y + .08, 1.88), V3(0, -1, .3)); hand(LEO, 'A', V3(o + 1.76, y + .08, 1.88), V3(0, -1, .3)); setHand(LEO, 'A', .5, .3); setHand(LEO, 'B', .5, .3); }
    LID.visible = true; LID.position.set(o + 2.0, .99, 1.71); LID.rotation.set(lerp(-1.75, 0, cl), 0, 0); face2(LEO, t, { smile: .7, lookY: -.5 }); },
  txt: [{ t: .2, k: 'chip', s: '📦 EMBALLE BIEN', x: 540, y: 380, bg: '#ffffff', fg: '#1a1a1f' }, { t: 1.2, k: 'chip', s: '🏷️ ÉTIQUETTE', x: 540, y: 520, bg: '#ffc734', fg: '#1a1a1f' }] });
shot({ z: 'street', seg: 7, w: 1.4,
  cam: (u) => { const z = lerp(2.0, 10.5, u); return { p: [lerp(-.2, -.4, u), 1.45, z + .6], l: [3.2, 1.15, z], f: 40 }; },
  act: (u, t, o) => { JACKET.scale.setScalar(1); const z = lerp(2.0, 10.5, u); setChar(LEO, o, [3.2, 0, z], 0); walkPose(LEO, u * 22); hand(LEO, 'A', V3(o + 2.95, 1.0, z + .38), V3(0, -1, 0)); hand(LEO, 'B', V3(o + 3.45, 1.0, z + .38), V3(0, -1, 0)); setHand(LEO, 'A', .6, .2); setHand(LEO, 'B', .6, .2); LEO.root.updateMatrixWorld(true);
    const pc = Z_parcel(); pc.visible = true; pc.position.set(o + 3.2, 1.0, z + .42); pc.rotation.set(0, 0, 0); face2(LEO, t, { smile: .7 }); },
  txt: [{ t: .2, k: 'chip', s: '📍 POINT RELAIS', x: 540, y: 380, bg: '#ffc734', fg: '#1a1a1f' }] });

// ===== LIGNE 8 : exemple =====
shot({ z: 'stage', seg: 8, w: 1.0,
  cam: (u) => ({ p: lerpA([0, 1.5, 6.2], [0, 1.7, 5.0], easeIO(u)), l: [0, 1.75, 0], f: 40 }),
  act: (u, t, o) => { TAG_BUY.visible = true; TAG_SELL.visible = true; const a = pop(clamp(u * 3)), b = pop(clamp((u - .35) * 3)); TAG_BUY.scale.setScalar(Math.max(.01, a * .55)); TAG_SELL.scale.setScalar(Math.max(.01, b * .55)); TAG_BUY.position.set(o - .5, 1.85 + Math.sin(t * 2) * .03, 0); TAG_SELL.position.set(o + .5, 1.85 + Math.cos(t * 2) * .03, 0); TAG_BUY.rotation.set(0, .25, -.05); TAG_SELL.rotation.set(0, -.25, .05);
    JACKET.visible = true; JACKET.position.set(o, 2.75, -.2); JACKET.rotation.set(0, t, 0); JACKET.userData.tag.visible = false; JACKET.scale.setScalar(.5); },
  txt: [{ t: .15, k: 'num', s: '8 € ➜ 35 €', y: 1230, color: '#ffffff', size: 190 }] });

// ===== LIGNE 9 : commission =====
shot({ z: 'stage', seg: 9, w: 1.0,
  cam: (u) => ({ p: lerpA([-.2, 1.5, 3.9], [.2, 1.45, 3.3], u), l: [0, 1.4, 0], f: 40 }),
  act: (u, t, o) => { JACKET.scale.setScalar(.75); JACKET.visible = true; JACKET.position.set(o + .34, 1.7, 0); JACKET.rotation.set(0, t * .8, 0); JACKET.userData.tag.visible = false;
    PHONE.visible = true; PHONE.scale.setScalar(3.8); PHONE.position.set(o - .3, 1.45 + Math.sin(t * 2) * .03, .2); PHONE.rotation.set(0, .25, .03); PHONE.userData.show({ screen: 'sold', p: 1 }); },
  txt: [{ t: .2, k: 'title', s: '*0 €* DE COMMISSION\nVENDEUR', y: 330, size: 76 }, { t: 1.4, k: 'chip', s: '✅ particulier', x: 540, y: 1270, bg: '#2fb36a', fg: '#fff' }, { t: 2.4, k: 'chip', s: 'frais payés par l\'acheteur', x: 540, y: 1390, bg: '#ffffff', fg: '#1a1a1f', size: 38 }] });

// ===== LIGNE 10 : marge =====
shot({ z: 'stage', seg: 10, w: 1.0,
  cam: (u) => ({ p: orbit([0, 0, 0], lerp(4.2, 3.2, u), lerp(1.6, 1.9, u), lerp(-30, 40, easeIO(u)), 0, 0), l: [0, lerp(.9, 1.0, u), 0], f: 40 }),
  act: (u, t, o) => { JACKET.scale.setScalar(.7); JACKET.visible = true; JACKET.position.set(o, 2.1, 0); JACKET.rotation.set(0, t * .7, 0); JACKET.userData.tag.visible = false; coinsFall(S_t0(), S_t(), 25, o, .85, 6); },
  txt: [{ t: .2, k: 'num', s: '≈ 25 €', y: 520, color: '#ffc734', size: 280 }, { t: .5, k: 'chip', s: 'DE MARGE', x: 540, y: 740, bg: '#2fb36a', fg: '#fff' }, { t: 2.2, k: 'chip', s: 'exemple, pas une promesse', x: 540, y: 1330, bg: '#ffffff', fg: '#1a1a1f', size: 38 }] });

// ===== LIGNE 11 : dès l'automne =====
shot({ z: 'home', seg: 11, w: 1.0,
  cam: (u) => ({ p: lerpA([1.5, 1.6, 3.6], [.3, 1.5, 3.2], easeIO(u)), l: [.6, 1.2, 0], f: 40 }),
  act: (u, t, o) => { setChar(LEO, o, [.2, 0, .5], .3); hand(LEO, 'B', V3(o + .55, 1.35, .95), V3(.3, -1, .4)); setHand(LEO, 'B', .6, .2); swingArm(LEO, 'A', .1, .1, .3); face2(LEO, t, { smile: .9, brow: .5, lookY: .2 });
    PHONE.visible = true; PHONE.scale.setScalar(2.4); LEO.root.updateMatrixWorld(true); const hw = handWorld(LEO, 'B'); PHONE.position.set(hw.x, hw.y + .12, hw.z + .08); PHONE.rotation.set(-.15, -.35, .05); PHONE.userData.show({ screen: 'sold', p: clamp(u * 1.5 + .3) });
    setChar(INES, o, [1.6, 0, .6], -.4); swingArm(INES, 'A', 0, .1, .3); swingArm(INES, 'B', 0, .1, .3); face2(INES, t, { smile: .8, lookX: -.4 }); idle(INES, t); },
  txt: [{ t: .15, k: 'title', s: 'METS EN VENTE\n*DÈS L\'AUTOMNE* 🍂', y: 330, size: 72 }, { t: 1.4, k: 'chip', s: '⚡ RÉPONDS VITE', x: 540, y: 1250, bg: '#ffc734', fg: '#1a1a1f' }] });

// ===== LIGNE 12 : attention =====
shot({ z: 'stage', seg: 12, w: 1.0,
  cam: (u) => ({ p: lerpA([0, 1.3, 4.6], [0, 1.45, 3.6], easeIO(u)), l: [0, 1.4, 0], f: 40 }),
  act: (u, t, o) => { PHONE.visible = true; PHONE.scale.setScalar(3.2); PHONE.position.set(o - .3, 1.0, 0); PHONE.rotation.set(0, .3, 0); PHONE.userData.show({ screen: 'sold', p: 1 }); JACKET.scale.setScalar(.7); JACKET.visible = true; JACKET.position.set(o + .34, 1.35, -.2); JACKET.rotation.set(0, t, 0); JACKET.userData.tag.visible = false; },
  txt: [{ t: .15, k: 'big', s: '⚠️', y: 560, size: 300 }, { t: .45, k: 'title', s: 'RIEN N\'EST\n*GARANTI*', y: 800, size: 100 }, { t: 2.9, k: 'chip', s: 'RÈGLES FISCALES : RENSEIGNE-TOI', x: 540, y: 1390, bg: '#ffc734', fg: '#1a1a1f', size: 42 }] });

// ===== LIGNE 13 : conclusion =====
shot({ z: 'street', seg: 13, w: 1.0,
  cam: (u) => ({ p: lerpA([-1.6, 1.15, 1.4], [-3.4, 1.4, 3.7], easeIO(u)), l: [-3.2, 1.25, -1.4], f: lerp(34, 42, u) }),
  act: (u, t, o) => { const k = ease(u * 2.1); const x = lerp(-5.9, -3.2, k); setChar(LEO, o, [x - .55, 0, -1.4], -Math.PI * .05 + .0); setChar(INES, o, [x + .55, 0, -1.4], .0);
    if (k < .98) { walkPose(LEO, x * 5.2); walkPose(INES, x * 5.2 + 1); LEO.root.rotation.y = Math.PI / 2 - k * 1.3; INES.root.rotation.y = Math.PI / 2 - k * 1.3; }
    else { const w1 = Math.sin(t * 3.2) * .05, w2 = Math.sin(t * 3.2 + 1.3) * .05; hand(LEO, 'A', V3(o + x - .55 - .35, 1.4 + w1, -1.0), V3(-.2, -.4, .6)); setHand(LEO, 'A', .85, 1); hand(INES, 'B', V3(o + x + .55 + .35, 1.4 + w2, -1.0), V3(.2, -.4, .6)); setHand(INES, 'B', .85, 1); LEO.root.rotation.y = .05 + Math.sin(t * 1.3) * .06; INES.root.rotation.y = -.05 - Math.sin(t * 1.3 + 1) * .06; LEO.head.rotation.z = Math.sin(t * 1.7) * .05; INES.head.rotation.z = -Math.sin(t * 1.7 + 1) * .05; idle(LEO, t, 1.5); idle(INES, t, 1.5); }
    face2(LEO, t, { smile: 1, open: .3, brow: .6 }); face2(INES, t, { smile: 1, open: .3, brow: .6 }); },
  txt: [{ t: .3, k: 'title', s: 'CHOISIS UNE *NICHE*', y: 330, size: 82 }, { t: 1.6, k: 'chip', s: '1 SEUL ARTICLE POUR COMMENCER', x: 540, y: 1110, bg: '#ffc734', fg: '#1a1a1f', size: 42 }, { t: 3.4, k: 'chip', s: '🔔 ABONNE-TOI', x: 540, y: 1250, bg: '#e8387c', fg: '#fff', size: 56 },
    { t: 4.4, k: 'small', s: 'Prix observés sur des annonces, pas des ventes garanties', y: 1735 }, { t: 4.4, k: 'small', s: 'Contenu indépendant de Vinted', y: 1775 }] });

// parcel dynamique : un seul colis réutilisé
let _parcel = null; function Z_parcel() { if (!_parcel) { _parcel = makeParcel(.46, .14, .34); _parcel.visible = false; scene.add(_parcel); } return _parcel; }
Z_parcel();

// ---------------- chronologie ----------------
const segInfo = VOICE.segs; const GAPEND = 0;
const bySeg = {}; S.forEach((s, i) => { (bySeg[s.seg] = bySeg[s.seg] || []).push(s); });
const T = [];
for (const k in bySeg) {
  const list = bySeg[k]; const sg = segInfo[+k]; const nxt = segInfo[+k + 1]; const end = nxt ? nxt.start - .15 : VOICE.total;
  const tot = list.reduce((a, s) => a + s.w, 0); let t0 = (+k === 0 ? 0 : sg.start - .15); const span = end - t0 - (nxt ? .0 : 0);
  list.forEach(s => { s.t0 = t0; s.dur = span * s.w / tot; t0 += s.dur; });
  if (BEATJ) { // coupes calées sur le temps musical (±0,24 s), la première coupe de chaque phrase reste sur la voix
    const bt = 60 / BEATJ.bpm, snap = t => BEATJ.off + Math.round((t - BEATJ.off) / bt) * bt;
    for (let i = 1; i < list.length; i++) { const b = list[i].t0, endi = list[i].t0 + list[i].dur, nb = snap(b);
      if (Math.abs(nb - b) < .24 && nb - list[i - 1].t0 > 1.05 && endi - nb > 1.05) { list[i - 1].dur = nb - list[i - 1].t0; list[i].t0 = nb; list[i].dur = endi - nb; } }
  }
}
S.forEach(s => { s.t1 = s.t0 + s.dur; });
const TOTAL = VOICE.total;
S[S.length - 1].t1 = TOTAL; S[S.length - 1].dur = TOTAL - S[S.length - 1].t0;
let _cover = false; let _t0 = 0, _t = 0, _dur = 1; function S_t0() { return _t0; } function S_t() { return _t; } function S_dur() { return _dur; }

// ---------------- bruitages (lus par audio.py) ----------------
const R_ = (n, f) => [...Array(n)].map((_, i) => f(i));
const EXTRA = {
  0: s => ({ walk: u => lerp(-12.6, -7.6, u) * 5.2, surf: 'snow' }),
  1: s => ({ sfx: [[.05, 'riser', 1.3], [1.35, 'sparkle']] }),
  2: s => ({ sfx: [[.15, 'sparkle']] }),
  3: s => ({ walk: u => u * 12, surf: 'snow', sfx: [[.9, 'doorbell']] }),
  4: s => ({ walk: u => u * 14, surf: 'wood' }),
  5: s => ({ sfx: [[.25, 'paper']] }),
  6: s => ({ sfx: R_(9, k => [.15 + k * .21, 'clink']) }),
  7: s => ({ sfx: [[.2, 'sparkle']] }),
  9: s => ({ sfx: R_(Math.floor(s.dur / .628), k => [k * .628 + .05, 'zip']) }),
  10: s => ({ sfx: [[.35, 'paper'], [1.0, 'tick']] }),
  11: s => ({ walk: u => u * 16, surf: 'wood', sfx: [[.1, 'sparkle']] }),
  12: s => ({ sfx: [[.9, 'clink'], [1.0, 'thud_soft']] }),
  13: s => { const f = s.txt.find(e => e.k === 'flash'); if (f) f.t = .8 * s.dur; return { sfx: [[.8 * s.dur, 'shutter']] }; },
  14: s => ({ sfx: R_(32, i => [.08 + i * (.8 * s.dur / 32), 'key']) }),
  17: s => ({ sfx: R_(4, i => [(i * .12 / 1.5) * s.dur + .05, 'pop']) }),
  19: s => ({ sfx: [[.55 * s.dur, 'click'], [.62 * s.dur, 'chaching'], ...R_(22, i => [.6 * s.dur + i * .11 + .75, 'coin']).filter(e => e[0] < s.dur - .05)] }),
  20: s => ({ sfx: [[.05, 'notif'], [.42, 'chaching'], [.55 * s.dur, 'clap'], ...R_(8, k => [(.55 + k * Math.PI / 9) * s.dur, 'thud_soft']).filter(e => e[0] < s.dur - .05)] }),
  21: s => ({ sfx: [[.1, 'paper'], [.5 * s.dur, 'tape'], [.92 * s.dur, 'thud']] }),
  22: s => ({ walk: u => u * 22, surf: 'snow', sfx: [[.4, 'carpass']] }),
  23: s => ({ sfx: [[.45, 'sparkle'], [.85, 'sparkle']] }),
  24: s => ({ sfx: [[.1, 'sparkle']] }),
  25: s => ({ sfx: [[.1, 'chaching'], ...R_(25, i => [i * .11 + .75, 'coin']).filter(e => e[0] < s.dur - .05)] }),
  26: s => ({ sfx: [[.3, 'notif'], [.9, 'pop'], [1.4, 'pop'], [1.9, 'pop']] }),
  27: s => ({ sfx: [[.1, 'alert']] }),
  28: s => ({ walk: u => lerp(-5.9, -3.2, ease(u * 2.1)) * 5.2, walkEnd: .35, surf: 'snow', sfx: [[s.dur - 1.3, 'tada']] }),
};
S.forEach((s, i) => { if (EXTRA[i]) Object.assign(s, EXTRA[i](s)); });

// ---------------- sous-titres mot à mot ----------------
const WORDS = segInfo.map(sg => {
  if (sg.words) return sg.words.map(w => ({ w: w.w, a: w.a, b: w.b }));
  const ws = sg.text.split(/\s+/).reduce((a, w) => { if (/^[:;!?]$/.test(w) && a.length) a[a.length - 1] += '\u00a0' + w; else a.push(w); return a; }, []); const lens = ws.map(w => w.length + 2); const tl = lens.reduce((a, b) => a + b, 0); let acc = 0;
  return ws.map((w, i) => { const a = sg.start + sg.dur * acc / tl; acc += lens[i]; return { w, a, b: sg.start + sg.dur * acc / tl }; });
});
function chunks(ws) { const out = []; let cur = []; ws.forEach((w, i) => { cur.push(w); const endp = /[.:;!?]$/.test(w.w) || cur.length >= 4; if (endp || i === ws.length - 1) { out.push(cur); cur = []; } }); return out; }
const CHUNKS = WORDS.map(chunks);

// ---------------- calques de texte ----------------
const FONT = (w, s) => `${w} ${s}px "Inter Display","Inter",sans-serif`;
function sticker(c, text, x, y, size, fill = '#fff', stroke = '#16161c', sw = null, w = 900) {
  c.font = FONT(w, size); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = sw || size * .2; c.strokeStyle = stroke; c.strokeText(text, x, y); c.fillStyle = fill; c.fillText(text, x, y);
}
function drawSubs(c, t) {
  const si = segInfo.findIndex((s, i) => t >= s.start - .05 && t < (segInfo[i + 1] ? segInfo[i + 1].start - .05 : VOICE.total));
  if (si < 0) return; const ch = CHUNKS[si]; const ws = WORDS[si];
  if (t > ws[ws.length - 1].b + .6) return;
  const cur = ch.find(cc => t >= cc[0].a - .02 && t <= cc[cc.length - 1].b + .15) || (t > ws[ws.length - 1].b ? ch[ch.length - 1] : ch[0]); if (!cur) return;
  const size = 84; c.font = FONT(900, size); const sp = size * .42;
  const ww = cur.map(w => c.measureText(w.w).width); const tot = ww.reduce((a, b) => a + b, 0) + sp * (cur.length - 1); const scale = Math.min(1, (W - 200) / tot);
  const age = clamp((t - cur[0].a) / .14); const pops = .92 + .08 * pop(age);
  c.save(); c.translate(W / 2, 1495); c.scale(scale * pops, scale * pops); let x = -tot / 2; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.textAlign = 'center';
  cur.forEach((w, i) => { const on = t >= w.a && t <= w.b + .02; const wp = on ? 1 + .1 * Math.sin(clamp((t - w.a) / .18) * Math.PI) : 1;
    c.save(); c.translate(x + ww[i] / 2, 0); c.scale(wp, wp); c.lineWidth = 15; c.strokeStyle = '#14141a'; c.strokeText(w.w, 0, 0); c.fillStyle = on ? '#ffc734' : '#ffffff'; c.fillText(w.w, 0, 0); c.restore(); x += ww[i] + sp; });
  c.restore();
}
function drawEvent(c, e, lt, shotT, t) {
  const a = lt - e.t; if (a < 0) return; const p = pop(a / .35); const sc = Math.max(.01, p);
  if (e.k === 'title') {
    const lines = e.s.split('\n'); const size = e.size || 92; c.save(); c.translate(W / 2, e.y || 340); c.scale(sc, sc); c.rotate(Math.sin(a * 2) * .008);
    lines.forEach((ln, i) => { const parts = ln.split('*'); let w = 0; c.font = FONT(900, size); parts.forEach(pp => w += c.measureText(pp).width); let x = -w / 2; const y = (i - (lines.length - 1) / 2) * size * 1.12;
      parts.forEach((pp, j) => { c.textAlign = 'left'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = size * .2; c.strokeStyle = '#14141a'; c.strokeText(pp, x, y); c.fillStyle = j % 2 ? '#ffc734' : '#ffffff'; c.fillText(pp, x, y); x += c.measureText(pp).width; }); });
    c.restore();
  } else if (e.k === 'big' || e.k === 'num') {
    c.save(); c.translate(W / 2, e.y); c.scale(sc, sc); c.rotate(e.k === 'big' ? -.04 : 0); sticker(c, e.s, 0, 0, e.size || 200, e.color || '#fff'); c.restore();
  } else if (e.k === 'chip') {
    const size = e.size || 54; c.font = FONT(900, size); const w = c.measureText(e.s).width + size * 1.1, h = size * 1.7;
    c.save(); c.translate(e.x, e.y); c.rotate((e.rot || 0) * DEG); c.scale(sc, sc); c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 24; c.shadowOffsetY = 10;
    c.fillStyle = e.bg; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, h / 2); c.fill(); c.shadowColor = 'transparent'; c.fillStyle = e.fg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(e.s, 0, size * .04); c.restore();
  } else if (e.k === 'check') {
    const y = 760 + e.i * 118; c.save(); c.translate(60 + (1 - ease(a / .3)) * -400, y); c.font = FONT(900, 56); const s = '✅ ' + e.s; const w = c.measureText(s).width + 60;
    c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 20; c.fillStyle = 'rgba(255,255,255,.96)'; c.beginPath(); c.roundRect(0, -50, w, 100, 50); c.fill(); c.shadowColor = 'transparent'; c.fillStyle = '#16161c'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(s, 30, 4); c.restore();
  } else if (e.k === 'small') {
    c.save(); c.globalAlpha = clamp(a / .3); c.font = FONT(700, 28); c.textAlign = 'center'; c.fillStyle = 'rgba(255,255,255,.9)'; c.shadowColor = 'rgba(0,0,0,.8)'; c.shadowBlur = 8; c.fillText(e.s, W / 2, e.y); c.restore();
  } else if (e.k === 'flash') {
    const f = clamp(1 - a / .25); c.fillStyle = `rgba(255,255,255,${f})`; c.fillRect(0, 0, W, H);
  }
}

// ---------------- image ----------------
const shake = (t, a) => [Math.sin(t * 7.3) * a + Math.sin(t * 13.1) * a * .5, Math.cos(t * 6.1) * a + Math.sin(t * 11.7) * a * .5];
function currentShot(t) { for (let i = 0; i < S.length; i++) if (t < S[i].t1) return i; return S.length - 1; }
function frame(t) {
  const si = currentShot(t); const s = S[si]; const lt = t - s.t0; const u = clamp(lt / s.dur);
  _t0 = s.t0; _t = t; _dur = s.dur;
  hideAll(); for (const k in Z) Z[k].group.visible = k === s.z; JACKET.scale.setScalar(1); _parcel.visible = false; JACKET.userData.tag.visible = true; JACKET.userData.tag.rotation.z = 0; JACKET.userData.zip.position.y = -.1;
  const zone = Z[s.z]; const o = OFF[s.z];
  scene.background = new THREE.Color(zone.bg); scene.fog = new THREE.Fog(zone.fog[0], zone.fog[1], zone.fog[2]); renderer.toneMappingExposure = zone.exposure;
  s.act(u, t, o);
  const c = s.cam(u); const sh = shake(t, .006); cam.fov = c.f; cam.updateProjectionMatrix();
  const punch = clamp(1 - lt / .22); cam.position.set(c.p[0] + o + sh[0], c.p[1] + sh[1], c.p[2]); cam.lookAt(c.l[0] + o, c.l[1], c.l[2]);
  cam.fov = c.f - punch * 4; cam.updateProjectionMatrix();
  for (const k in Z) if (Z[k].group.visible) Z[k].update(t, cam);
  JACKET.updateMatrixWorld(true);
  setGlowScale(renderer.domElement.height / (2 * Math.tan(cam.fov * Math.PI / 360)));
  renderer.render(scene, cam);
  cx.clearRect(0, 0, W, H); cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high';
  cx.filter = 'contrast(1.07) saturate(1.1)';
  const wb = (si > 0 && lt < .15) ? 1 - lt / .15 : 0; const wdir = si % 2 ? 1 : -1;
  if (wb > 0) { const n = 8; for (let i = 0; i < n; i++) { cx.globalAlpha = 1 / (i + 1); const off = (i / (n - 1) - .5) * wb * 130 * wdir; cx.drawImage(renderer.domElement, -W * .05 + off, -H * .05, W * 1.1, H * 1.1); } cx.globalAlpha = 1; }
  else cx.drawImage(renderer.domElement, 0, 0, W, H);
  cx.filter = 'none';
  const vg = cx.createRadialGradient(W / 2, H * .46, H * .28, W / 2, H * .5, H * .72); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.34)'); cx.fillStyle = vg; cx.fillRect(0, 0, W, H);
  // flash de coupe + dégradé bas pour lisibilité
  const g = cx.createLinearGradient(0, H * .62, 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.35)'); cx.fillStyle = g; cx.fillRect(0, H * .62, W, H * .38);
  if (!_cover) { s.txt.forEach(e => drawEvent(cx, e, lt, s.t0, t)); drawSubs(cx, t); }
  const fl = clamp(1 - lt / .12) * .5; if (fl > 0 && si > 0 && !_cover) { cx.fillStyle = `rgba(255,255,255,${fl})`; cx.fillRect(0, 0, W, H); }
  if (!_cover) { cx.fillStyle = '#ffc734'; cx.fillRect(0, 0, W * t / TOTAL, 10); }
  else { const g2 = cx.createLinearGradient(0, H * .3, 0, H * .75); g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(.5, 'rgba(0,0,0,.28)'); g2.addColorStop(1, 'rgba(0,0,0,0)'); cx.fillStyle = g2; cx.fillRect(0, H * .3, W, H * .45);
    cx.save(); cx.translate(W / 2, 800); cx.rotate(-.025); const lines = ['LE PRODUIT NICHE', 'DE *L\'HIVER*']; lines.forEach((ln, i) => { const parts = ln.split('*'); let w = 0; cx.font = FONT(900, 100); parts.forEach(p => w += cx.measureText(p).width); let x = -w / 2; const y = (i - .5) * 120; parts.forEach((p, j) => { cx.textAlign = 'left'; cx.textBaseline = 'middle'; cx.lineJoin = 'round'; cx.lineWidth = 26; cx.strokeStyle = '#14141a'; cx.strokeText(p, x, y); cx.fillStyle = j % 2 ? '#ffc734' : '#ffffff'; cx.fillText(p, x, y); x += cx.measureText(p).width; }); });
    cx.restore(); drawEvent(cx, { k: 'chip', s: '🎿 ACHAT-REVENTE VINTED', x: 540, y: 1075, bg: '#09b1ba', fg: '#ffffff', size: 60, rot: 2, t: 0 }, 9, 0, 0); drawEvent(cx, { k: 'chip', s: 'La veste de ski vintage des années 90', x: 540, y: 1215, bg: '#ffffff', fg: '#1a1a1f', size: 40, rot: -1.5, t: 0 }, 9, 0, 0); }
}
window.portrait = (cfg) => {
  hideAll(); for (const k in Z) Z[k].group.visible = k === 'stage';
  const zone = Z.stage, o = OFF.stage, t = cfg.t || 3.0; _t = t; _t0 = t; _dur = 1;
  scene.background = new THREE.Color(zone.bg); scene.fog = new THREE.Fog(zone.fog[0], zone.fog[1], zone.fog[2]); renderer.toneMappingExposure = zone.exposure;
  JACKET.scale.setScalar(1); JACKET.userData.tag.visible = true; JACKET.userData.zip.position.y = -.1;
  const ch = cfg.who === 'ines' ? INES : LEO; const cc = cfg.char;
  if (cc) {
    setChar(ch, o, [cc.x || 0, .22, 0], cc.ry ?? .2);
    if (cc.jacket) { hand(ch, 'A', V3(o - .42, 1.5, .3), V3(-.4, -1, 0)); setHand(ch, 'A', .8, .3); hand(ch, 'B', V3(o + .45, 1.4, .3), V3(.6, -1, .2)); setHand(ch, 'B', .85, 1); holdJacket(ch, 'A', [0, -.07, .02], .25); }
    else { swingArm(ch, 'A', 0, .1, .3); swingArm(ch, 'B', 0, .1, .3); if (cc.wave) { hand(ch, 'B', V3(o + .48, 1.55, .25), V3(.6, -1, .2)); setHand(ch, 'B', .85, 1); } }
    face(ch, t, { smile: 1, open: cc.open ?? .25, brow: .5, lookX: 0 }); ch.head.rotation.y = cc.hy ?? .15; ch.head.rotation.x = cc.hx ?? -.03; ch.head.rotation.z = cc.hz ?? .04;
  }
  if (cfg.jacket) { JACKET.visible = true; JACKET.position.set(o + cfg.jacket.x, cfg.jacket.y, 0); JACKET.rotation.set(0, cfg.jacket.ry || 0, 0); JACKET.scale.setScalar(cfg.jacket.s || 1); }
  const c = cfg.cam; cam.fov = c.f; cam.updateProjectionMatrix(); cam.position.set(c.p[0] + o, c.p[1], c.p[2]); cam.lookAt(c.l[0] + o, c.l[1], c.l[2]);
  Z.stage.update(t, cam); JACKET.updateMatrixWorld(true);
  setGlowScale(renderer.domElement.height / (2 * Math.tan(cam.fov * Math.PI / 360)));
  renderer.render(scene, cam);
  cx.clearRect(0, 0, W, H); cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high'; cx.filter = 'contrast(1.07) saturate(1.12)'; cx.drawImage(renderer.domElement, 0, 0, W, H); cx.filter = 'none';
  return comp.toDataURL('image/png').slice(22);
};
window.coverAt = (t) => { _cover = true; frame(t); _cover = false; return comp.toDataURL('image/png').slice(22); };
window.frameAt = (t) => { frame(t); return comp.toDataURL('image/jpeg', .95).slice(23); };
function stepTimes(s) {
  if (!s.walk) return [];
  const out = []; const n = Math.round(s.dur * 200); let prev = Math.floor((s.walk(0) - Math.PI / 2) / Math.PI);
  for (let i = 1; i <= n; i++) { const u = i / n; if (s.walkEnd && u > s.walkEnd) break; const k = Math.floor((s.walk(u) - Math.PI / 2) / Math.PI); if (k !== prev) { out.push([u * s.dur, s.surf]); prev = k; } }
  return out;
}
window.timeline = () => ({ total: TOTAL, shots: S.map(s => ({ z: s.z, t0: s.t0, t1: s.t1, seg: s.seg, txt: s.txt.map(e => ({ t: e.t, k: e.k })), sfx: s.sfx || [], steps: stepTimes(s) })) });
window.preview = (t) => { frame(t); const gl = renderer.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); };
window.ready = true;
