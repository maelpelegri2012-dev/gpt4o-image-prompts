// Claudia — présentatrice 3D stylisée (ombrage toon + contours), visage dessiné sur canvas (clin d'œil, sourcils, bouche synchronisée)
import { THREE, PAL, G, toon, mesh, outline, outlineMat, newCanvas, canvasTex, clamp, lerp, smooth, V3, DEG } from './core.js';

const HX = .150, HY = .168, HZ = .152;                 // demi-dimensions de la tête
const SH = { R: [-.185, 1.285, 0], L: [.185, 1.285, 0] };  // épaules (R = côté droit du personnage = −x)
const L1 = .285, L2 = .265;                            // bras / avant-bras
const CW = 768, K = CW / 512;                           // texture du visage
const PHI0 = -62, PHI1 = 62, TH0 = 34, TH1 = 140;
const PA = { a: CW / (PHI1 - PHI0), b: CW / (TH1 - TH0) };   // px par degré (φ, θ)

// forme de tête : sphère dont le bas est resserré (menton)
function headGeo(phiS, phiL, thS, thL, k = 1) {
  const g = new THREE.SphereGeometry(k, 64, 48, phiS, phiL, thS, thL); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const yy = y / k;
    if (yy < .1) { const t = clamp((.1 - yy) / 1.1); x *= 1 - .24 * Math.pow(t, 1.5); z *= 1 - .16 * Math.pow(t, 1.3); }
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals(); return g;
}
const onHead = (phi, th, k = 1.0) => [Math.sin(phi * DEG) * Math.sin(th * DEG) * HX * k, Math.cos(th * DEG) * HY * k, Math.cos(phi * DEG) * Math.sin(th * DEG) * HZ * k];

export const POSES = {
  rest:      { t: [.25, .93, .04], palm: [1, 0, .1], curl: .35, point: 0 },
  low:       { t: [.10, 1.02, .27], palm: [.5, 1, 0], curl: .25, point: 0 },
  explain:   { t: [.24, 1.24, .34], palm: [-1, .2, .2], curl: .1, point: 0 },
  open:      { t: [.40, 1.15, .36], palm: [0, 1, .5], curl: 0, point: 0 },
  wide:      { t: [.50, 1.22, .22], palm: [0, 1, .6], curl: 0, point: 0 },
  point_fwd: { t: [.22, 1.34, .50], palm: [-1, 0, 0], curl: 1, point: 1 },
  point_up:  { t: [.30, 1.62, .22], palm: [-1, 0, .3], curl: 1, point: 1 },
  chin:      { t: [.06, 1.44, .17], palm: [-1, .3, 1], curl: .6, point: 0 },
  heart:     { t: [.07, 1.17, .22], palm: [-.2, .2, 1], curl: .2, point: 0 },
  wave:      { t: [.30, 1.56, .20], palm: [-.2, 0, 1], curl: 0, point: 0 },
  count1:    { t: [.20, 1.30, .40], palm: [-1, 0, .2], curl: 1, point: 1 },
};

export function buildClaudia() {
  const root = new THREE.Group(); const body = new THREE.Group(); root.add(body);
  const skin = toon(PAL.skin, { steps: [.90, .96, 1] }), skinD = toon(PAL.skinD, { steps: [.8, .9, 1] });
  const cream = toon(PAL.cream, { steps: [.62, .80, .94, 1] }), creamD = toon(PAL.creamD, { steps: [.7, .9, 1] });
  const black = toon('#15151a', { steps: [.5, .75, 1] }), hairM = toon(PAL.hair, { steps: [.55, .8, 1] });
  const white = toon('#f7f5f0', { steps: [.7, .88, 1] }), orange = toon(PAL.orange, { steps: [.75, .9, 1] });
  const P = {};

  // ----- jambes + chaussures -----
  const legs = new THREE.Group(); body.add(legs);
  for (const s of [-1, 1]) {
    mesh(legs, G.cyl(.078, .052, .80, 32), black, { p: [s * .076, .50, 0], ol: 1.2 });
    mesh(legs, G.sph(1, 28, 20), white, { p: [s * .082, .038, .045], s: [.060, .040, .125], ol: 1.2 });
    mesh(legs, G.box(.115, .010, .25), orange, { p: [s * .082, .006, .045], cast: false, ol: 0 });
  }
  mesh(body, G.cyl(.138, .146, .16, 40), black, { p: [0, .84, 0], s: [1, 1, .80], ol: 1.2, recv: false });

  // ----- buste (veste crème) : surface de révolution aplatie -----
  const prof = [[.148, .86], [.152, .93], [.141, 1.03], [.158, 1.11], [.172, 1.19], [.182, 1.25], [.168, 1.30], [.100, 1.335], [.050, 1.352]];
  const curve = new THREE.CatmullRomCurve3(prof.map(([r, y]) => new THREE.Vector3(r, y, 0)));
  const pts = curve.getPoints(40).map(p => new THREE.Vector2(p.x, p.y));
  const torso = mesh(body, new THREE.LatheGeometry(pts, 56), cream, { s: [1, 1, .66], ol: 1.4, recv: false });
  mesh(body, G.cyl(.060, .066, .034, 32), black, { p: [0, 1.345, .004], ol: 1, recv: false });
  const prfR = y => { for (let i = 1; i < pts.length; i++) if (y <= pts[i].y) { const a = pts[i - 1], b = pts[i], t = (y - a.y) / Math.max(1e-6, b.y - a.y); return lerp(a.x, b.x, t); } return pts[pts.length - 1].x; };
  const strip = (y0, y1, xo, xi, mat, dz, n = 72) => {                         // bande collée à la surface (col, V du haut…)
    const pos = [], idx = []; const half = (y, k) => (y - y0) / (y1 - y0) * k;
    for (let i = 0; i <= n; i++) { const y = lerp(y0, y1, i / n); const r = prfR(y); for (const x of [xo(y), xi(y)]) { const xx = clamp(x, -r * .98, r * .98); pos.push(xx, y, .66 * Math.sqrt(Math.max(1e-4, r * r - xx * xx)) + dz); } }
    for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat.clone()); m.material.side = THREE.DoubleSide; body.add(m); return m;
  };
  const vw = y => clamp((y - 1.06) / .292, 0, 1) * .060 + .004;
  strip(1.06, 1.352, y => -vw(y), y => vw(y), black, .011);                    // haut noir en V
  strip(1.06, 1.352, y => -vw(y) - .036, y => -vw(y), creamD, .015);           // revers gauche
  strip(1.06, 1.352, y => vw(y), y => vw(y) + .036, creamD, .015);             // revers droit
  mesh(body, G.sph(1, 14, 10), black, { p: [0, 1.0, .108], s: [.011, .011, .006], cast: false });
  mesh(body, G.sph(1, 14, 10), black, { p: [0, .93, .102], s: [.011, .011, .006], cast: false });
  mesh(body, G.sph(1, 20, 14), orange, { p: [-.092, 1.215, .102], s: [.018, .018, .008], cast: false });   // petite broche orange

  // ----- cou + tête -----
  mesh(body, G.cyl(.042, .050, .13, 28), skin, { p: [0, 1.385, 0], ol: 1.1, recv: false });
  const head = new THREE.Group(); head.position.set(0, 1.585, .004); body.add(head); P.head = head;
  const headM = new THREE.Mesh(headGeo(0, Math.PI * 2, 0, Math.PI), new THREE.MeshBasicMaterial({ color: PAL.skin })); headM.scale.set(HX, HY, HZ); headM.castShadow = true; headM.receiveShadow = false; head.add(headM); outline(headM, 1.3);
  for (const s of [-1, 1]) {
    mesh(head, G.sph(1, 20, 14), new THREE.MeshBasicMaterial({ color: PAL.skin }), { p: [s * (HX - .002), -.014, -.004], s: [.017, .033, .027], ol: 1 });
    const er = mesh(head, G.tor(.020, .0052, 12, 28), orange, { p: [s * (HX + .008), -.074, -.004], r: [0, Math.PI / 2, 0], ol: 0 }); er.castShadow = false;
  }
  // visage : portion de sphère portant la texture (yeux, sourcils, nez, bouche, joues)
  const fc = newCanvas(CW, CW), fctx = fc.getContext('2d'); const ft = canvasTex(fc, 8); P.faceCanvas = fc; P.faceTex = ft; P.faceCtx = fctx;
  const fm = new THREE.Mesh(headGeo(Math.PI / 2 + PHI0 * DEG, (PHI1 - PHI0) * DEG, TH0 * DEG, (TH1 - TH0) * DEG, 1.006), new THREE.MeshBasicMaterial({ map: ft, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false }));
  fm.scale.set(HX, HY, HZ); fm.renderOrder = 2; head.add(fm);

  // ----- cheveux -----
  const hairG = new THREE.Group(); head.add(hairG);
  mesh(hairG, headGeo(0, Math.PI * 2, 0, .335 * Math.PI, 1), hairM, { s: [HX * 1.085, HY * 1.07, HZ * 1.095], p: [0, .006, -.004], ol: 1.3 });
  mesh(hairG, headGeo(Math.PI / 2 + 62 * DEG, 236 * DEG, .30 * Math.PI, .25 * Math.PI, 1), hairM, { s: [HX * 1.10, HY * 1.07, HZ * 1.11], p: [0, .004, -.006], ol: 1.3 });
  mesh(hairG, headGeo(Math.PI / 2 + 100 * DEG, 160 * DEG, .52 * Math.PI, .30 * Math.PI, 1), hairM, { s: [HX * 1.08, HY * 1.07, HZ * 1.09], p: [0, .004, -.012], ol: 1.3 });
  mesh(hairG, G.sph(1, 40, 30), hairM, { p: [0, -.130, -.082], s: [.168, .235, .105], ol: 1.3 });                  // masse arrière, jusqu'aux épaules
  // ----- bras (IK 2 os) -----
  const arms = {};
  for (const side of ['R', 'L']) {
    const a = { up: mesh(body, G.cap(.043, L1 - .086, 8, 18), cream, { ol: 1.2, recv: false }), lo: mesh(body, G.cap(.037, L2 - .074, 8, 18), cream, { ol: 1.2, recv: false }),
      sh: mesh(body, G.sph(1, 24, 18), cream, { s: [.052, .052, .052], ol: 1.2, recv: false }), el: mesh(body, G.sph(1, 20, 14), cream, { s: [.040, .040, .040], ol: 0, recv: false }), hand: new THREE.Group() };
    a.cuff = mesh(body, G.cyl(.040, .040, .028, 24), creamD, { ol: 0 });
    // main : paume + 4 doigts + pouce
    mesh(a.hand, G.sph(1, 20, 14), skin, { s: [.036, .042, .020], p: [0, .042, 0], ol: 1 });
    a.fingers = [];
    for (let i = 0; i < 4; i++) { const pv = new THREE.Group(); pv.position.set((i - 1.5) * .0165, .082, 0); const len = [.040, .046, .044, .034][i]; mesh(pv, G.cap(.0086, len - .017, 4, 10), skin, { p: [0, len / 2, 0], ol: .8 }); a.hand.add(pv); a.fingers.push(pv); }
    a.thumb = new THREE.Group(); a.thumb.position.set((side === 'R' ? 1 : -1) * .030, .050, .006); mesh(a.thumb, G.cap(.0095, .030, 4, 10), skin, { p: [0, .02, 0], ol: .8 }); a.hand.add(a.thumb);
    body.add(a.hand); arms[side] = a;
  }
  P.arms = arms;
  // ombre de contact
  const bc = newCanvas(128, 128), bx = bc.getContext('2d'); const gr = bx.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); bx.fillStyle = gr; bx.fillRect(0, 0, 128, 128);
  const sh = new THREE.Mesh(G.pl(1, 1), new THREE.MeshBasicMaterial({ map: canvasTex(bc), transparent: true, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = .004; sh.scale.set(.85, .6, 1); root.add(sh); P.shadow = sh;
  P.root = root; P.body = body; P.state = {}; P.torso = torso;

  // ====== dessin du visage ======
  const ax = phi => (phi - PHI0) * PA.a, ay = th => (th - TH0) * PA.b;
  const dp = (c, pts, close) => { c.moveTo(ax(pts[0][0]), ay(pts[0][1])); for (let i = 1; i < pts.length; i++) c.lineTo(ax(pts[i][0]), ay(pts[i][1])); if (close) c.closePath(); };
  function smoothPath(c, pts) { // courbe lisse passant par les points (angles) — Catmull-Rom -> Bézier
    const P_ = pts.map(([f, t]) => [ax(f), ay(t)]); c.moveTo(P_[0][0], P_[0][1]);
    for (let i = 0; i < P_.length - 1; i++) { const p0 = P_[Math.max(0, i - 1)], p1 = P_[i], p2 = P_[i + 1], p3 = P_[Math.min(P_.length - 1, i + 2)];
      c.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]); }
  }
  const FR_L = [[-62, 118], [-58, 104], [-52, 90], [-44, 76], [-32, 68.5], [-18, 65], [-4, 63.2], [14, 62]];       // bord de la frange, côté gauche (écran)
  const FR_R = [[14, 62], [26, 63.5], [38, 68.5], [48, 78], [56, 94], [62, 118]];
  const FR = FR_L.concat(FR_R.slice(1));
  function fringe(c, st) {
    const sw = (st.hy || 0) * 18;
    // ombre portée de la frange sur le front
    c.save(); c.filter = `blur(${7 * K}px)`; c.fillStyle = 'rgba(120,62,38,.34)'; c.beginPath(); smoothPath(c, FR.map(([f, t]) => [f, t + 5.5])); c.lineTo(ax(62), ay(34)); c.lineTo(ax(-62), ay(34)); c.closePath(); c.fill(); c.restore();
    c.fillStyle = '#1a1311'; c.strokeStyle = '#0d0a09'; c.lineWidth = 6 * K; c.lineJoin = 'round'; c.lineCap = 'round';
    c.beginPath(); smoothPath(c, FR); c.lineTo(ax(62), ay(34)); c.lineTo(ax(-62), ay(34)); c.closePath(); c.fill();
    c.beginPath(); smoothPath(c, FR); c.stroke();
    c.strokeStyle = 'rgba(112,96,108,.75)'; c.lineWidth = 5 * K;                                                       // reflets brillants
    for (const [a1, t1, a2, t2, a3, t3] of [[-30, 67, -18, 62, -6, 59.5], [-50, 84, -46, 74, -34, 66], [30, 65, 40, 70, 49, 80]]) { c.beginPath(); c.moveTo(ax(a1), ay(t1)); c.quadraticCurveTo(ax(a2), ay(t2 - 3), ax(a3), ay(t3)); c.stroke(); }
    c.strokeStyle = 'rgba(150,134,146,.55)'; c.lineWidth = 7 * K; c.beginPath(); smoothPath(c, [[-40, 46], [-22, 41], [0, 39], [22, 41], [40, 46]]); c.stroke(); // reflet du sommet
  }
  function eye(c, s, st) {
    const cx = ax(s * 24), cy = ay(90.5), bl = st.blink, gz = st.gaze || [0, 0];
    const rx = 10.4 * PA.a, ry = 8.2 * PA.b * (1 - .93 * bl);
    c.save(); c.translate(cx, cy);
    if (bl > .6) {                                                      // yeux fermés : arc
      c.strokeStyle = '#1b100c'; c.lineWidth = 9 * K; c.lineCap = 'round'; c.beginPath(); c.moveTo(-rx, 0); c.quadraticCurveTo(0, 2.3 * PA.b + 8 * K, rx, 0); c.stroke();
    } else {
      c.save(); c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); c.clip();
      c.fillStyle = '#fffdf8'; c.fillRect(-rx, -ry, rx * 2, ry * 2);
      const ix = gz[0] * 3.2 * PA.a, iy = gz[1] * 2.2 * PA.b, ir = 6.0 * PA.b * .95;
      c.fillStyle = '#4a2a1c'; c.beginPath(); c.ellipse(ix, iy, ir * .86, ir, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#1a0f0a'; c.beginPath(); c.ellipse(ix, iy, ir * .5, ir * .58, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(ix + ir * .34, iy - ir * .34, ir * .22, 0, Math.PI * 2); c.fill(); c.beginPath(); c.arc(ix - ir * .30, iy + ir * .34, ir * .10, 0, Math.PI * 2); c.fill();
      c.restore();
      c.strokeStyle = '#1b100c'; c.lineCap = 'round'; c.lineWidth = (10 + 3 * (1 - bl)) * K;                          // paupière supérieure épaisse + cils
      c.beginPath(); c.moveTo(-rx - 4 * K, 2 * K); c.bezierCurveTo(-rx * .55, -ry * 1.28, rx * .55, -ry * 1.28, rx + 4 * K, 2 * K); c.stroke();
      c.lineWidth = 6 * K; c.beginPath(); c.moveTo(s * rx * .95, 0); c.lineTo(s * (rx + 15 * K), -9 * K); c.moveTo(s * rx * .80, -ry * .75); c.lineTo(s * (rx + 6 * K), -ry * .75 - 14 * K); c.stroke();
      c.strokeStyle = 'rgba(150,90,60,.55)'; c.lineWidth = 4 * K; c.beginPath(); c.moveTo(-rx * .8, ry * 1.05); c.quadraticCurveTo(0, ry * 1.5, rx * .8, ry * 1.05); c.stroke();
    }
    c.restore();
  }
  function brow(c, s, st) {
    const lift = (st.brow || 0) * 3.4 * PA.b, tilt = (st.browTilt || 0);
    const cx = ax(s * 24.5), cy = ay(77) - lift + (s > 0 ? (st.browAsym || 0) * 8 * K : 0), w = 11.5 * PA.a;
    c.save(); c.translate(cx, cy); c.rotate(s * tilt * .22); c.strokeStyle = '#241510'; c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = 13 * K;
    c.beginPath(); c.moveTo(-s * w * .95, 6 * K); c.quadraticCurveTo(-s * w * .1, (-13 - 8 * (st.brow || 0)) * K, s * w * .95, 2 * K); c.stroke(); c.restore();
  }
  function mouth(c, st) {
    const m = st.mouth || { open: 0, wide: 0, teeth: 0 }, sm = st.smile ?? .55; const cx = ax(0), cy = ay(119.5);
    const hw = (10.0 + 3.6 * m.wide + 2.2 * sm - (m.round || 0) * 3.4) * PA.a, op = clamp(m.open) * 12.5 * PA.b, lift = sm * 1.8 * PA.b;
    const upY = cy - op * .35, loY = cy + op * .65, cornY = cy - lift;
    c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
    const upper = () => { c.moveTo(cx - hw, cornY); c.bezierCurveTo(cx - hw * .45, upY - 6 * K, cx - hw * .12, upY - 9 * K, cx, upY - 5 * K); c.bezierCurveTo(cx + hw * .12, upY - 9 * K, cx + hw * .45, upY - 6 * K, cx + hw, cornY); };
    const lower = () => { c.bezierCurveTo(cx + hw * .6, loY + (10 + sm * 8) * K, cx - hw * .6, loY + (10 + sm * 8) * K, cx - hw, cornY); };
    if (op > 3 * K) {
      c.beginPath(); upper(); lower(); c.closePath(); c.fillStyle = '#3d1210'; c.fill();
      c.save(); c.clip();
      if (m.teeth > .05) { c.fillStyle = '#fffdf8'; c.fillRect(cx - hw, upY - 12 * K, hw * 2, (loY - upY) * .42 + 6 * K * m.teeth); }
      c.fillStyle = '#c9524a'; c.beginPath(); c.ellipse(cx, loY + 4 * K, hw * .55, (loY - upY) * .42, 0, 0, Math.PI * 2); c.fill();
      c.restore();
    }
    c.strokeStyle = PAL.lip; c.lineWidth = 11 * K; c.beginPath(); upper(); c.stroke();                       // lèvre supérieure
    c.lineWidth = 13 * K; c.beginPath(); c.moveTo(cx + hw * .96, cornY + K); c.bezierCurveTo(cx + hw * .6, loY + (10 + sm * 8) * K, cx - hw * .6, loY + (10 + sm * 8) * K, cx - hw * .96, cornY + K); c.stroke(); // lèvre inférieure
    if (op <= 3 * K) { c.fillStyle = PAL.lip; c.beginPath(); c.moveTo(cx - hw * .9, cornY); c.quadraticCurveTo(cx, cy + (16 + sm * 7) * K, cx + hw * .9, cornY); c.quadraticCurveTo(cx, upY - 4 * K, cx - hw * .9, cornY); c.fill(); }
    c.restore();
  }
  P.drawFace = st => {
    const c = fctx; c.clearRect(0, 0, CW, CW);
    // modelé : léger ombrage sur les côtés et sous le menton
    for (const s of [-1, 1]) { const g = c.createRadialGradient(ax(s * 36), ay(107), 4 * K, ax(s * 36), ay(107), 62 * K); g.addColorStop(0, 'rgba(255,110,80,.34)'); g.addColorStop(1, 'rgba(255,110,80,0)'); c.fillStyle = g; c.fillRect(0, 0, CW, CW); }
    c.strokeStyle = 'rgba(160,98,62,.75)'; c.lineWidth = 7 * K; c.lineCap = 'round'; c.lineJoin = 'round';          // nez
    c.beginPath(); c.moveTo(ax(1.5), ay(94)); c.quadraticCurveTo(ax(4.8), ay(104), ax(.3), ay(106.4)); c.quadraticCurveTo(ax(-2), ay(107.4), ax(-3.6), ay(106)); c.stroke();
    fringe(c, st); brow(c, -1, st); brow(c, 1, st); eye(c, -1, st); eye(c, 1, st); mouth(c, st); ft.needsUpdate = true;
  };

  // ====== squelette : poses ======
  const Y = V3(0, 1, 0), tmp = new THREE.Matrix4();
  function place(m, a, b) { const d = b.clone().sub(a), l = d.length(); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(Y, d.normalize()); return l; }
  function solveArm(side, pose) {
    const A = arms[side], sgn = side === 'R' ? -1 : 1; const S = V3(...SH[side]);
    const tg = pose.t; let T = V3(sgn * tg[0], tg[1], tg[2]); if (pose.abs) T = V3(...tg);
    const dir = T.clone().sub(S); let d = dir.length(); const dmax = L1 + L2 - .004; if (d > dmax) { T = S.clone().addScaledVector(dir.normalize(), dmax); d = dmax; } dir.normalize();
    const pole = V3(sgn * .35, -1, -.55).normalize(); const pp = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize();
    const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
    const E = S.clone().addScaledVector(dir, a).addScaledVector(pp, h);
    place(A.up, S, E); place(A.lo, E, T); A.sh.position.copy(S); A.el.position.copy(E);
    const fd = T.clone().sub(E).normalize();
    A.cuff.position.copy(T).addScaledVector(fd, -.012); A.cuff.quaternion.setFromUnitVectors(Y, fd);
    // orientation de la main : Y = direction de l'avant-bras, Z = normale de la paume (indication « palm »)
    const pn = V3(sgn * pose.palm[0], pose.palm[1], pose.palm[2]); if (pose.abs) pn.set(...pose.palm); pn.addScaledVector(fd, -pn.dot(fd)); if (pn.lengthSq() < 1e-4) pn.set(0, 0, 1); pn.normalize();
    const X = new THREE.Vector3().crossVectors(fd, pn).normalize(); tmp.makeBasis(X, fd, pn); A.hand.quaternion.setFromRotationMatrix(tmp); A.hand.position.copy(T).addScaledVector(fd, .004);
    const cu = pose.curl ?? .2, pt = pose.point || 0;
    A.fingers.forEach((f, i) => { const c = (i === 0 && pt) ? 0 : cu; f.rotation.x = c * 1.5; }); A.thumb.rotation.z = -sgn * (.5 - .6 * cu) * -1; A.thumb.rotation.x = cu * .5;
  }
  P.set = st => {
    P.state = st; const b = st.breathe || 0;
    body.position.y = Math.sin(b) * .0035; body.rotation.y = (st.yaw || 0); body.position.x = st.sway || 0;
    head.rotation.set(st.hp || 0, st.hy || 0, st.hr || 0);
    for (const s of ['R', 'L']) solveArm(s, st['arm' + s]);
    P.drawFace(st);
    sh.position.x = body.position.x;
  };
  return P;
}

// interpolation de poses (objets POSES) avec facilité
export function blendPose(a, b, u) {
  const k = smooth(u), l3 = (x, y) => [lerp(x[0], y[0], k), lerp(x[1], y[1], k), lerp(x[2], y[2], k)];
  return { t: l3(a.t, b.t), palm: l3(a.palm, b.palm), curl: lerp(a.curl ?? 0, b.curl ?? 0, k), point: lerp(a.point || 0, b.point || 0, k), abs: a.abs || b.abs };
}
