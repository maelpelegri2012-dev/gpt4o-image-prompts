// Personnages 3D détaillés : visage (yeux, paupières, sourcils, nez, oreilles, bouche), mains à doigts,
// doudoune matelassée, écharpe, bonnet, jean, bottes. Squelette hiérarchique + IK des bras.
import { THREE, M, add, G, V3, clamp, lerp, rng } from './lib.js';
import { fabricMat, knitBump, denimMap, fuzzPom, blobShadow } from './fx.js';
const { Group, Vector3, Quaternion, Mesh } = THREE;
const DOWN = new Vector3(0, -1, 0);
const L1 = 0.29, L2 = 0.27, LT = 0.385, LS = 0.385; export const HIP = 0.905;

function hand(side, skin) {
  const h = new Group();
  add(h, G.sph(.04, 20, 14), skin, { p: [0, -.045, 0], s: [1, 1.15, .55] });
  add(h, G.cap(.012, .03, 3, 8), skin, { p: [0, -.012, 0], r: [0, 0, 0], s: [1.3, 1, 1.1] }); // poignet
  const fingers = [];
  const xs = [-.027, -.009, .009, .027], ls = [.034, .04, .038, .031];
  xs.forEach((x, i) => {
    const f = new Group(); f.position.set(x * side, -.085, 0); h.add(f);
    add(f, G.cap(.0088, ls[i], 3, 8), skin, { p: [0, -ls[i] / 2 - .004, 0] });
    const f2 = new Group(); f2.position.set(0, -ls[i] - .012, 0); f.add(f2);
    add(f2, G.cap(.0082, ls[i] * .8, 3, 8), skin, { p: [0, -ls[i] * .4, 0] });
    fingers.push([f, f2]);
  });
  const th = new Group(); th.position.set(.034 * side * -1, -.052, .006); th.rotation.z = .5 * side; h.add(th);
  add(th, G.cap(.011, .04, 3, 8), skin, { p: [0, -.025, 0] });
  const th2 = new Group(); th2.position.set(0, -.052, 0); th.add(th2);
  add(th2, G.cap(.0100, .03, 3, 8), skin, { p: [0, -.016, 0] });
  const socket = new Group(); socket.position.set(0, -.07, .02); h.add(socket);
  return { g: h, fingers, thumb: [th, th2], socket };
}

export function buildChar(o) {
  const skin = M(o.skin, .48, 0, { emissive: new THREE.Color(o.skin).multiplyScalar(.07) }), hairM = M(o.hair, .8), jM = fabricMat(o.jacket, { rough: .8, bumpScale: 1.8 }), j2M = fabricMat(o.jacket2 || o.jacket, { rough: .8, bumpScale: 1.8 });
  const pantM = fabricMat(o.pants, { rough: .9, map: denimMap(), bumpScale: 1.1 }), bootM = M(o.boots, .5, .05), solM = M(0x1a1a1c, .95), scM = fabricMat(o.scarf, { rough: .95, bumpMap: knitBump([9, 3]), bumpScale: 3 });
  const darkM = M(0x232326, .8), cuffM = M(o.cuff || 0x2a2a30, .9);
  const root = new Group(); const hips = new Group(); hips.position.y = HIP; root.add(hips);
  const C = { root, hips, opts: o, expr: { smile: .6, open: 0, brow: 0, lookX: 0, lookY: 0 } };
  root.add(blobShadow(.52, .4, .6));
  // bassin
  add(hips, G.sph(.15, 28, 18), pantM, { p: [0, -.03, 0], s: [1.08, .72, .82] });
  // torse = doudoune matelassée
  const spine = new Group(); spine.position.y = .035; hips.add(spine); C.spine = spine;
  const rows = [[.055, .195, .135], [.17, .198, .14], [.285, .2, .142], [.395, .192, .135]];
  rows.forEach(([y, w, d], i) => add(spine, G.sph(1, 32, 18), i % 2 ? jM : jM, { p: [0, y, 0], s: [w, .074, d] }));
  add(spine, G.cyl(.15, .17, .4, 28), jM, { p: [0, .22, 0], s: [1.22, 1, .82] }); // noyau
  add(spine, G.box(.012, .43, .006), darkM, { p: [0, .22, .112] }); // zip
  add(spine, G.box(.09, .05, .02), j2M, { p: [-.09, .19, .115], r: [0, 0, .1] }); // poche
  const chest = new Group(); chest.position.y = .39; spine.add(chest); C.chest = chest;
  add(chest, G.tor(.082, .036, 14, 32), jM, { p: [0, .065, 0], r: [Math.PI / 2, 0, 0], s: [1, 1, 1] }); // col
  [-1, 1].forEach(s => add(chest, G.sph(.07, 20, 14), jM, { p: [s * .205, -.005, 0], s: [1.0, .9, 1] }));
  // écharpe
  [0, 1, 2].forEach(i => add(chest, G.tor(.083 - i * .004, .029, 12, 32), scM, { p: [0, .085 + i * .012, .005 + i * .003], r: [Math.PI / 2 + .12 * (i - 1), 0, .2 * (i - 1)] }));
  // cou + tête
  const neck = new Group(); neck.position.y = .1; chest.add(neck); C.neck = neck;
  add(neck, G.cyl(.045, .05, .1, 16), skin, { p: [0, .02, 0] });
  const head = new Group(); head.position.set(0, .165, .008); head.scale.setScalar(1.3); neck.add(head); C.head = head;
  add(head, G.sph(.114, 36, 26), skin, { s: [.96, 1.07, 1.02] });
  add(head, G.sph(.1, 30, 20), skin, { p: [0, -.052, .014], s: [.94, .8, .95] }); // mâchoire
  add(head, G.sph(.026, 14, 10), skin, { p: [-.108, -.005, -.004], s: [.4, 1.05, .72] });
  add(head, G.sph(.026, 14, 10), skin, { p: [.108, -.005, -.004], s: [.4, 1.05, .72] });
  add(head, G.sph(.0145, 16, 12), skin, { p: [0, -.018, .118], s: [.95, 1.2, 1.1] }); // nez
  add(head, G.sph(.009, 10, 8), skin, { p: [-.012, -.03, .115], s: [1, .7, 1] }); add(head, G.sph(.009, 10, 8), skin, { p: [.012, -.03, .115], s: [1, .7, 1] });
  // joues
  const cheekM = M(o.cheek || 0xe58d7e, .7, 0, { transparent: true, opacity: .4 });
  [-1, 1].forEach(s => add(head, G.sph(.026, 12, 10), cheekM, { p: [s * .062, -.035, .092], s: [1, .65, .35], cast: false }));
  // yeux
  C.eyes = [];
  [-1, 1].forEach(s => {
    const e = new Group(); e.position.set(s * .042, .016, .094); head.add(e);
    add(e, G.sph(.0172, 20, 16), M(0xffffff, .25), { s: [1, 1, .8], cast: false });
    const ir = new Group(); e.add(ir);
    add(ir, G.sph(.0108, 18, 14), M(o.eye || 0x5a3a22, .3), { p: [0, 0, .0118], s: [1, 1, .55], cast: false });
    add(ir, G.sph(.0055, 12, 10), M(0x050505, .2), { p: [0, 0, .0166], s: [1, 1, .4], cast: false });
    add(ir, G.sph(.0026, 8, 6), M(0xffffff, .1, 0, { emissive: 0xffffff, emissiveIntensity: .6 }), { p: [.004, .005, .0192], cast: false });
    const lid = add(e, G.sph(.0182, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), skin, { s: [1.02, 1, .86], cast: false });
    lid.geometry = new THREE.SphereGeometry(.0182, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2);
    const lidG = new Group(); lidG.position.y = .002; e.add(lidG); lidG.add(lid); lid.position.y = 0;
    C.eyes.push({ g: e, ir, lid: lidG, s });
  });
  C.brows = [-1, 1].map(s => {
    const b = add(head, G.cap(.0042, .03, 3, 8), hairM, { p: [s * .042, .052, .103], r: [0, 0, Math.PI / 2 + s * .12], cast: false });
    b.userData.base = b.position.y; b.userData.s = s; return b;
  });
  // bouche
  const mouth = new Group(); mouth.position.set(0, -.056, .1); head.add(mouth); C.mouth = mouth;
  C.mIn = add(mouth, G.sph(.02, 16, 12), M(0x4a1313, .6), { p: [0, -.004, -.004], s: [1, .1, .35], cast: false });
  C.mTeeth = add(mouth, G.sph(.019, 14, 10), M(0xf6f6f0, .4), { p: [0, .004, 0], s: [1, .07, .3], cast: false });
  C.mLip = add(mouth, G.tor(.022, .0048, 8, 24, Math.PI), M(o.lip || 0xc2706a, .5), { r: [0, 0, Math.PI], cast: false });
  // coiffure / chapeau
  const hairBase = (y, z, s) => add(head, G.sph(.118, 26, 18), hairM, { p: [0, y, z], s });
  if (o.hat === 'beanie') {
    const hm = fabricMat(o.hatColor, { rough: .96, bumpMap: knitBump([16, 5]), bumpScale: 3.2 });
    add(head, G.sph(.124, 30, 20, 0, Math.PI * 2, 0, Math.PI * .5), hm, { p: [0, .052, -.004], s: [1.02, 1.12, 1.07] });
    add(head, G.tor(.119, .022, 12, 36), fabricMat(o.hatColor2 || o.hatColor, { rough: .96, bumpMap: knitBump([40, 2]), bumpScale: 3 }), { p: [0, .074, .0], r: [Math.PI / 2 - .1, 0, 0], s: [1, 1.04, 1] });
    const pom = fuzzPom(o.pom || 0xffffff, .05, o.seed || 2); pom.position.set(0, .192, -.03); head.add(pom); C.pom = pom; C.pomBase = pom.position.y;
    hairBase(-.012, -.04, [.98, .62, .86]);
    [-1, 1].forEach(s => add(head, G.sph(.018, 10, 8), hairM, { p: [s * .1, .02, .035], s: [.6, 1.3, .8] }));
  } else if (o.hat === 'curls') {
    const r = rng(o.seed || 7); const cm = hairM;
    for (let i = 0; i < 78; i++) {
      const a = r() * Math.PI * 2, b = Math.acos(1 - r() * 1.15), R = .13 + r() * .03;
      const x = Math.sin(b) * Math.cos(a), y = Math.cos(b), z = Math.sin(b) * Math.sin(a);
      if (z > .55 && y < .55) continue;
      add(head, G.sph(.036 + r() * .016, 10, 8), cm, { p: [x * R, y * R * 1.02 - .004, z * R - .02], cast: true });
    }
    hairBase(.008, -.03, [1.02, .9, .98]);
    [-1, 1].forEach(s => { for (let k = 0; k < 4; k++) add(head, G.sph(.026, 8, 6), cm, { p: [s * (.07 - k * .03), .088 - k * .004, .104 - k * .005] }); });
    add(head, G.tor(.128, .014, 10, 36), M(o.hatColor || 0xe8503a, .9), { p: [0, .075, -.005], r: [Math.PI / 2 - .35, 0, 0] }); // bandeau
  } else {
    hairBase(.01, -.016, [1.03, .95, 1.0]);
    add(head, G.sph(.06, 12, 10), hairM, { p: [0, .075, .08], s: [1.4, .55, .6] });
  }
  if (o.beard) {
    const bm = M(new THREE.Color(o.skin).multiplyScalar(.78), .9);
    add(head, G.sph(.1, 24, 16), bm, { p: [0, -.058, .006], s: [.95, .66, .93], cast: false });
  }
  if (o.lashes) [-1, 1].forEach(s => { for (let k = 0; k < 3; k++) add(head, G.cap(.0024, .014, 2, 5), M(0x120a08, .6), { p: [s * (.042 + (k - 1) * .011), .036 - Math.abs(k - 1) * .0035, .1], r: [.3, 0, s * (-.5 + k * .5)], cast: false }); });
  if (o.earrings) [-1, 1].forEach(s => add(head, G.tor(.014, .0022, 8, 18), M(0xe9c25a, .25, .9), { p: [s * .117, -.034, -.004], r: [0, Math.PI / 2, 0] }));
  // bras
  C.arm = {};
  [[-1, 'A'], [1, 'B']].forEach(([s, k]) => {
    const sh = new Group(); sh.position.set(s * .215, -.005, 0); chest.add(sh);
    add(sh, G.cyl(.064, .058, .29, 20), jM, { p: [0, -.145, 0] });
    add(sh, G.sph(.076, 20, 14), jM, { p: [0, -.075, 0], s: [1, .62, 1] }); add(sh, G.sph(.072, 20, 14), j2M, { p: [0, -.19, 0], s: [1, .6, 1] });
    const el = new Group(); el.position.y = -L1; sh.add(el);
    add(el, G.sph(.06, 16, 12), jM, { s: [1, .9, 1] });
    add(el, G.cyl(.056, .05, .27, 20), jM, { p: [0, -.135, 0] });
    add(el, G.sph(.064, 18, 12), j2M, { p: [0, -.1, 0], s: [1, .55, 1] });
    add(el, G.tor(.05, .016, 10, 24), cuffM, { p: [0, -.255, 0], r: [Math.PI / 2, 0, 0] });
    const h = hand(s, skin); h.g.position.y = -L2; el.add(h.g);
    C.arm[k] = { sh, el, hand: h, side: s };
    sh.rotation.z = s * -.12;
  });
  // jambes
  C.leg = {};
  [[-1, 'A'], [1, 'B']].forEach(([s, k]) => {
    const hp = new Group(); hp.position.set(s * .095, -.03, 0); hips.add(hp);
    add(hp, G.cyl(.1, .078, LT, 22), pantM, { p: [0, -LT / 2, 0] });
    add(hp, G.sph(.1, 18, 14), pantM, { s: [1, .9, 1] });
    const kn = new Group(); kn.position.y = -LT; hp.add(kn);
    add(kn, G.sph(.078, 16, 12), pantM);
    add(kn, G.cyl(.078, .068, LS, 22), pantM, { p: [0, -LS / 2, 0] });
    const an = new Group(); an.position.y = -LS; kn.add(an);
    add(an, G.tor(.062, .012, 8, 22), M(new THREE.Color(o.pants).multiplyScalar(1.25), .9), { p: [0, .02, 0], r: [Math.PI / 2, 0, 0] });
    add(an, G.cyl(.066, .07, .15, 22), bootM, { p: [0, -.01, 0] });
    add(an, G.tor(.068, .016, 8, 22), M(o.bootTrim || 0xeee6d6, .95), { p: [0, .07, 0], r: [Math.PI / 2, 0, 0] });
    add(an, G.sph(.065, 20, 14), bootM, { p: [0, -.06, .06], s: [1, .75, 2.0] });
    add(an, G.box(.115, .026, .25), M(0x3a332d, .95), { p: [0, -.099, .045] });
    [0, 1, 2].forEach(i => add(an, G.box(.07, .008, .014), M(0xf2f2f2, .9), { p: [0, .005 - i * .02, .066 + i * .012], r: [-.5, 0, 0] }));
    C.leg[k] = { hp, kn, an, side: s };
  });
  return C;
}

// ---- IK 2 os pour les bras (cible monde) ----
const tmpA = new Vector3(), tmpB = new Vector3(), tmpC = new Vector3(), qA = new Quaternion();
export function ikArm(C, k, target, pole) {
  const a = C.arm[k]; const sh = a.sh, el = a.el;
  C.root.updateMatrixWorld(true);
  const S = sh.getWorldPosition(tmpA.clone());
  const d = target.clone().sub(S); const sc = C.root.scale.x || 1; const l1 = L1 * sc, l2 = L2 * sc;
  const dist = clamp(d.length(), .06, l1 + l2 - .002); d.normalize();
  const aa = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist); const h = Math.sqrt(Math.max(0, l1 * l1 - aa * aa));
  const p = pole.clone().sub(d.clone().multiplyScalar(pole.dot(d))); if (p.lengthSq() < 1e-6) p.set(0, -1, 0); p.normalize();
  const E = S.clone().add(d.clone().multiplyScalar(aa)).add(p.multiplyScalar(h));
  const dir1 = E.clone().sub(S).normalize();
  sh.parent.getWorldQuaternion(qA); qA.invert(); sh.quaternion.setFromUnitVectors(DOWN, dir1.applyQuaternion(qA));
  sh.updateMatrixWorld(true);
  const Tc = S.clone().add(d.clone().multiplyScalar(dist)); const dir2 = Tc.sub(E).normalize();
  sh.getWorldQuaternion(qA); qA.invert(); el.quaternion.setFromUnitVectors(DOWN, dir2.applyQuaternion(qA));
  el.updateMatrixWorld(true);
}
export function handWorld(C, k) { return C.arm[k].hand.socket.getWorldPosition(new Vector3()); }

export function setHand(C, k, curl = 0, thumb = 0, point = false) {
  const h = C.arm[k].hand;
  h.fingers.forEach(([f, f2], i) => { const cv = (point && i === 0) ? .04 : curl; f.rotation.x = -cv * 1.25 - i * .03 * cv; f2.rotation.x = -cv * 1.4; });
  h.thumb[0].rotation.x = -thumb * .7; h.thumb[1].rotation.x = -thumb * .5;
}
export function swingArm(C, k, fwd, side = 0, elbow = .3) {
  const a = C.arm[k]; a.sh.quaternion.identity(); a.sh.rotation.set(-fwd, 0, a.side * (-.12 + side)); a.el.quaternion.identity(); a.el.rotation.x = -elbow;
}
export function setLeg(C, k, hipAng, kneeAng, footAng = 0) {
  const l = C.leg[k]; l.hp.rotation.x = -hipAng; l.kn.rotation.x = kneeAng; l.an.rotation.x = footAng;
}
export function idleLegs(C) { ['A', 'B'].forEach(k => { setLeg(C, k, 0, 0, 0); C.leg[k].hp.rotation.z = C.leg[k].side * -.03; }); }

// marche : phase en radians
export function walkPose(C, ph, amp = 1) {
  const a = Math.sin(ph) * .62 * amp, b = Math.sin(ph + Math.PI) * .62 * amp;
  setLeg(C, 'A', a, Math.max(0, -Math.cos(ph)) * .9 * amp + .05, -a * .3);
  setLeg(C, 'B', b, Math.max(0, -Math.cos(ph + Math.PI)) * .9 * amp + .05, -b * .3);
  C.hips.position.y = HIP - Math.abs(Math.sin(ph)) * .028 * amp + .006;
  C.hips.rotation.y = Math.sin(ph) * .1 * amp; C.spine.rotation.y = -Math.sin(ph) * .12 * amp; C.spine.rotation.x = .05 * amp;
  swingArm(C, 'A', -b * .7 * .9, 0, .35 + Math.max(0, Math.sin(ph)) * .25);
  swingArm(C, 'B', -a * .7 * .9, 0, .35 + Math.max(0, Math.sin(ph + Math.PI)) * .25);
  C.head.rotation.y = -Math.sin(ph) * .04;
}
export function resetPose(C) {
  C.hips.position.set(0, HIP, 0); C.hips.rotation.set(0, 0, 0); C.spine.rotation.set(0, 0, 0); C.chest.rotation.set(0, 0, 0);
  C.neck.rotation.set(0, 0, 0); C.head.rotation.set(0, 0, 0); idleLegs(C);
  swingArm(C, 'A', 0, 0, .15); swingArm(C, 'B', 0, 0, .15); setHand(C, 'A', .25, .2); setHand(C, 'B', .25, .2);
}
export function idle(C, t, amt = 1) {
  C.chest.scale.set(1 + Math.sin(t * 1.9) * .006 * amt, 1 + Math.sin(t * 1.9) * .01 * amt, 1);
  C.hips.position.y = HIP + Math.sin(t * 1.9) * .004 * amt; C.spine.rotation.x = Math.sin(t * 1.9) * .012 * amt;
  C.head.rotation.y += Math.sin(t * .7) * .04 * amt; C.head.rotation.x += Math.sin(t * .9 + 1) * .02 * amt;
}
// expression : appelée chaque image
export function face(C, t, e = {}) {
  if (C.pom) { C.pom.rotation.z = Math.sin(t * 3.1 + C.opts.seed) * .1 + C.hips.rotation.y * .6; C.pom.rotation.x = Math.sin(t * 2.3) * .06; C.pom.position.y = C.pomBase + Math.abs(Math.sin(t * 6)) * .002 * (Math.abs(C.hips.position.y - HIP) > .004 ? 3 : 0); }
  const x = Object.assign({ smile: .5, open: 0, brow: 0, lookX: 0, lookY: 0, blinkOff: 0 }, e);
  const bt = (t + C.opts.seed * .37) % 3.7; const blink = bt < .13 ? Math.sin(bt / .13 * Math.PI) : 0;
  C.eyes.forEach(ey => {
    ey.ir.position.set(x.lookX * .006, x.lookY * .005, 0); ey.ir.rotation.set(-x.lookY * .3, x.lookX * .3, 0);
    const close = clamp(blink + (x.smile > .85 ? .25 * (x.smile - .85) / .15 : 0), 0, 1);
    ey.lid.scale.y = lerp(.001, 1.0, 1) * 1; ey.lid.rotation.x = lerp(-1.45, 0.1, close);
  });
  C.brows.forEach(b => { b.position.y = b.userData.base + x.brow * .012; b.rotation.z = Math.PI / 2 + b.userData.s * (.12 + x.brow * .18); });
  const sm = clamp(x.smile, -.5, 1);
  C.mLip.scale.set(1 + sm * .12, sm * .85 + .12, 1); C.mLip.position.y = -sm * .004 + x.open * .0;
  C.mLip.visible = x.open < .35;
  C.mIn.scale.set(1 + x.open * .5, .1 + x.open * 1.3, .5); C.mIn.position.y = -.004 - x.open * .007;
  C.mTeeth.visible = sm > .5 || x.open > .3; C.mTeeth.scale.set(1, .07 + Math.max(0, sm - .5) * .3, .3);
}
