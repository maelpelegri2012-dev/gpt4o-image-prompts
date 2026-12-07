// Accessoires 3D de la série : produits (Lego, AirPods, cagoule…), objets de schéma (carte, barres, bouclier…), texte extrudé
import { THREE, PAL, G, toon, mesh, outline, newCanvas, canvasTex, FONT, rrect, clamp, lerp, ease, pop, smooth, V3, hash } from './core.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { makeLabel } from './cards.js';

export const RBox = (w, h, d, r = .02, s = 5) => new RoundedBoxGeometry(w, h, d, s, r);
// cylindre arrondi (révolution) : studs, pièces, boutons
export function RCyl(r, h, rr = .01, seg = 40) {
  rr = Math.min(rr, r * .9, h * .45); const pts = [new THREE.Vector2(0, -h / 2)];
  const arc = (cx, cy, a0, a1) => { for (let i = 0; i <= 6; i++) { const a = a0 + (a1 - a0) * i / 6; pts.push(new THREE.Vector2(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr)); } };
  arc(r - rr, -h / 2 + rr, -Math.PI / 2, 0); arc(r - rr, h / 2 - rr, 0, Math.PI / 2); pts.push(new THREE.Vector2(0, h / 2));
  return new THREE.LatheGeometry(pts, seg);
}
const T = (c, o) => toon(c, o);

// ---------- texte extrudé (couches empilées) ----------
export function word3d(text, o = {}) {
  const size = o.size || 220, depth = o.depth || .09, layers = o.layers || 12; const m = newCanvas(8, 8).getContext('2d'); m.font = FONT(900, size);
  const tw = Math.ceil(m.measureText(text).width) + 40, th = Math.ceil(size * 1.3); const cv = newCanvas(tw, th), c = cv.getContext('2d'); c.font = FONT(900, size); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, tw / 2, th / 2 + size * .04);
  const tex = canvasTex(cv, 8); const u = (o.unit || .0021); const g = new THREE.Group();
  for (let i = layers; i >= 0; i--) {
    const front = i === 0; const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: .35, color: front ? (o.color || '#ffffff') : (o.side || '#7a3510'), toneMapped: false });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(tw * u, th * u), mat); p.position.z = -i * depth / layers; if (front) p.position.z = .0005; p.renderOrder = 5 - (front ? 0 : 1); g.add(p);
  }
  g.userData.w = tw * u; return g;
}

// ---------- briques Lego ----------
export function lego(o = {}) {
  const g = new THREE.Group(); const cols = o.colors || ['#FF6A13', '#F4F1EA', '#3a3a44'];
  function brick(nx, nz, color, p) {
    const u = .30, bw = nx * u, bd = nz * u, bh = .2; const b = new THREE.Group(); b.position.set(...p);
    mesh(b, RBox(bw, bh, bd, .02, 4), T(color), { ol: 1.4 });
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) mesh(b, RCyl(.085, .055, .02), T(color), { p: [(i - (nx - 1) / 2) * u, bh / 2 + .02, (j - (nz - 1) / 2) * u], ol: 1 });
    g.add(b); return b;
  }
  const b1 = brick(4, 2, cols[0], [0, .1, 0]); const b2 = brick(2, 2, cols[1], [-.3, .3, .1]); b2.rotation.y = .12; const b3 = brick(2, 1, cols[2], [.35, .3, -.05]); b3.rotation.y = -.1;
  g.userData.parts = [b1, b2, b3]; return g;
}

// ---------- AirPods : étui fermé + deux écouteurs en suspension ----------
export function airpods(o = {}) {
  const g = new THREE.Group(); const white = T('#f7f5f0', { steps: [.80, .92, 1] }), grey = T('#d4d1ca');
  const base = mesh(g, RBox(.36, .27, .17, .075, 6), white, { p: [0, .135, 0], ol: 1.4 });
  mesh(g, RBox(.362, .008, .172, .004, 2), T('#bfbcb5'), { p: [0, .205, 0], cast: false });                       // joint du couvercle
  mesh(g, RCyl(.014, .006, .003, 20), T(PAL.orange), { p: [0, .155, .0865], r: [Math.PI / 2, 0, 0], cast: false });  // voyant
  const buds = []; for (const s of [-1, 1]) {
    const b = new THREE.Group(); b.position.set(s * .17, .62, .06); b.rotation.set(.15, s * .6, s * .35);
    mesh(b, G.sph(.056, 28, 20), white, { s: [1, 1.05, .92], ol: 1.2 }); mesh(b, G.cap(.019, .15, 6, 16), white, { p: [0, -.13, .02], r: [.22, 0, 0], ol: 1.2 }); mesh(b, G.sph(.034, 20, 14), grey, { p: [-s * .05, .0, .01], s: [.7, 1, 1], ol: 1 });
    g.add(b); buds.push(b);
  }
  g.userData.buds = buds; g.userData.update = t => buds.forEach((b, i) => { b.position.y = .62 + Math.sin(t * 2 + i * 2) * .018; b.rotation.y = (i ? 1 : -1) * (.6 + Math.sin(t * 1.3 + i) * .08); }); return g;
}

// ---------- cagoule (tricot) sur buste ----------
function knitTex() {
  const cv = newCanvas(256, 256), c = cv.getContext('2d'); c.fillStyle = '#35353d'; c.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) for (let x = 0; x < 256; x += 16) { c.strokeStyle = (x / 16 + y / 16) % 2 ? '#2a2a31' : '#43434c'; c.lineWidth = 5; c.beginPath(); c.moveTo(x + 2, y + 2); c.lineTo(x + 8, y + 13); c.lineTo(x + 14, y + 2); c.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(7, 4); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export function balaclava() {
  const g = new THREE.Group(); const knit = new THREE.MeshToonMaterial({ map: knitTex(), gradientMap: toon('#fff').gradientMap });
  const prof = [[.0, -.30], [.20, -.30], [.17, -.20], [.17, -.10], [.215, -.02], [.255, .10], [.255, .22], [.2, .34], [.1, .405], [0, .42]];
  const curve = new THREE.CatmullRomCurve3(prof.map(([r, y]) => new THREE.Vector3(r, y, 0))); const pts = curve.getPoints(80).map(p => new THREE.Vector2(Math.max(0, p.x), p.y));
  const hood = mesh(g, new THREE.LatheGeometry(pts, 96), knit, { ol: 1.4, recv: false });
  const rAt = y => { for (let i = 1; i < pts.length; i++) if (pts[i].y >= y) { const a = pts[i - 1], b = pts[i], t = (y - a.y) / (b.y - a.y || 1); return lerp(a.x, b.x, t); } return pts[pts.length - 1].x; };
  const A = .165, B = .092, Y0 = .125, NR = 7, NA = 72; const ring = [];
  const surf = (x, y) => Math.sqrt(Math.max(.0004, rAt(y) ** 2 - x * x));
  for (let i = 0; i <= NA; i++) { const a = i / NA * Math.PI * 2; const x = A * Math.cos(a), y = Y0 + B * Math.sin(a); ring.push(new THREE.Vector3(x, y, surf(x, y) + .003)); }
  const pos = [], idx = [];  // ouverture : grille polaire collée à la surface (clair) + liseré orange
  for (let k = 0; k <= NR; k++) for (let i = 0; i <= NA; i++) { const a = i / NA * Math.PI * 2, sc = k / NR; const x = A * sc * Math.cos(a), y = Y0 + B * sc * Math.sin(a); pos.push(x, y, surf(x, y) + .0025); }
  for (let k = 0; k < NR; k++) for (let i = 0; i < NA; i++) { const a0 = k * (NA + 1) + i, a1 = a0 + 1, b0 = a0 + NA + 1, b1 = b0 + 1; idx.push(a0, b0, a1, a1, b0, b1); }
  const og = new THREE.BufferGeometry(); og.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); og.setIndex(idx); og.computeVertexNormals();
  g.add(new THREE.Mesh(og, new THREE.MeshBasicMaterial({ color: '#d8d3c9', side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })));
  mesh(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ring, true), 140, .0115, 10, true), T(PAL.orange), { cast: false, ol: .8 });
  return g;
}

// ---------- colis / carton ----------
export function parcel(o = {}) {
  const g = new THREE.Group(); const w = o.w || .5, h = o.h || .34, d = o.d || .36; const kraft = T('#d8cdb8', { steps: [.7, .88, 1] });
  mesh(g, RBox(w, h, d, .02, 4), kraft, { p: [0, h / 2, 0], ol: 1.4 }); mesh(g, RBox(.07, h + .004, d + .004, .004, 2), T('#bdb199'), { p: [0, h / 2, 0], cast: false });
  const lb = mesh(g, RBox(.2, .13, .004, .01, 2), T('#fff'), { p: [.1, h / 2 + .02, d / 2 + .003], cast: false });
  return g;
}

// ---------- pièces ----------
export function coins(n = 5) {
  const g = new THREE.Group(); for (let i = 0; i < n; i++) { const c = mesh(g, RCyl(.16, .045, .018), T(i % 2 ? '#ff8a3d' : PAL.orange), { p: [(i % 2) * .012, .0225 + i * .047, (i % 2) * -.01], ol: 1.1 }); mesh(c, G.tor(.085, .008, 8, 30), T('#ffb27a'), { p: [0, .0235, 0], r: [Math.PI / 2, 0, 0], cast: false }); }
  return g;
}

// ---------- bouclier + coche ----------
export function shield() {
  const g = new THREE.Group(); const sh = new THREE.Shape(); sh.moveTo(0, .34); sh.bezierCurveTo(.12, .3, .26, .3, .3, .28); sh.bezierCurveTo(.3, -.08, .2, -.26, 0, -.38); sh.bezierCurveTo(-.2, -.26, -.3, -.08, -.3, .28); sh.bezierCurveTo(-.26, .3, -.12, .3, 0, .34);
  const eg = new THREE.ExtrudeGeometry(sh, { depth: .07, bevelEnabled: true, bevelThickness: .02, bevelSize: .02, bevelSegments: 4, curveSegments: 24 }); eg.translate(0, 0, -.035);
  mesh(g, eg, T('#f4f1ea'), { ol: 1.6 });
  const ck = new THREE.Shape(); ck.moveTo(-.15, 0); ck.lineTo(-.05, -.1); ck.lineTo(.16, .12); ck.lineTo(.12, .16); ck.lineTo(-.05, -.02); ck.lineTo(-.11, .04); ck.closePath();
  const cg = new THREE.ExtrudeGeometry(ck, { depth: .03, bevelEnabled: true, bevelThickness: .008, bevelSize: .008, bevelSegments: 2 }); mesh(g, cg, T(PAL.orange), { p: [0, .02, .075], ol: 1 });
  return g;
}

// ---------- loupe ----------
export function magnifier() {
  const g = new THREE.Group(); mesh(g, G.tor(.2, .035, 16, 48), T(PAL.orange), { ol: 1.2 }); mesh(g, G.cap(.035, .28, 6, 16), T('#1b1b21'), { p: [.19, -.19, 0], r: [0, 0, Math.PI / 4], ol: 1.2 });
  const lens = new THREE.Mesh(G.cyl(.2, .2, .01, 40), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .12, depthWrite: false })); lens.rotation.x = Math.PI / 2; g.add(lens); return g;
}

// ---------- étiquette de prix 3D ----------
export function priceTag(text, o = {}) {
  const g = new THREE.Group(); const w = o.w || .62, h = o.h || .3; const sh = new THREE.Shape(); const r = .06; sh.moveTo(-w / 2 + r, -h / 2); sh.lineTo(w / 2 - h / 2, -h / 2); sh.lineTo(w / 2, 0); sh.lineTo(w / 2 - h / 2, h / 2); sh.lineTo(-w / 2 + r, h / 2); sh.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); sh.lineTo(-w / 2, -h / 2 + r); sh.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  mesh(g, new THREE.ExtrudeGeometry(sh, { depth: .035, bevelEnabled: true, bevelThickness: .01, bevelSize: .01, bevelSegments: 3 }), T(o.color || '#f4f1ea'), { ol: 1.3 });
  mesh(g, G.cyl(.03, .03, .05, 20), T('#1b1b21'), { p: [-w / 2 + .1, 0, .02], r: [Math.PI / 2, 0, 0], cast: false });
  const sp = makeLabel(text, { size: 100, color: o.fg || '#0b0b0e', unit: 1 / 620 }); const lb = new THREE.Mesh(new THREE.PlaneGeometry(sp.scale.x, sp.scale.y), new THREE.MeshBasicMaterial({ map: sp.material.map, transparent: true, toneMapped: false, depthWrite: false })); lb.position.set(-.01, 0, .05); lb.renderOrder = 5; g.add(lb); return g;
}

// ---------- barres 3D (cascade de marge) ----------
export function bars3d(spec) {
  const g = new THREE.Group(); const items = spec.items, max = spec.max || Math.max(...items.map(i => i.v + (i.base || 0))); const bw = spec.bw || .26, gap = spec.gap || .12, H = spec.h || 1.2;
  const total = items.length * bw + (items.length - 1) * gap; const bars = [];
  const base = mesh(g, RBox(total + .3, .05, .5, .02, 3), T('#24242b'), { p: [0, -.03, 0], ol: 1 });
  items.forEach((it, i) => {
    const hgt = it.v / max * H, y0 = (it.base || 0) / max * H; const x = -total / 2 + bw / 2 + i * (bw + gap);
    const b = mesh(g, RBox(bw, 1, bw * 1.2, .02, 3), T(it.color || PAL.orange), { ol: 1.3 }); b.position.set(x, y0, 0); b.userData = { x, y0, hgt, it };
    const val = makeLabel(it.val || String(it.v), { size: 54, color: '#fff', bg: it.vbg || 'rgba(20,20,26,.92)', unit: 1 / 640 }); val.userData.i = i; g.add(val);
    const lab = makeLabel(it.label, { size: 40, color: '#cfcfd6', unit: 1 / 620, weight: 800 }); lab.position.set(x, -.22, .1); g.add(lab);
    bars.push({ b, val, lab, it, x, y0, hgt });
  });
  g.userData.bars = bars; g.userData.update = (lt) => bars.forEach((o, i) => { const k = ease((lt - (o.it.t ?? i * .5)) / .6); const hh = Math.max(.001, o.hgt * k); o.b.scale.y = hh; o.b.position.y = o.y0 + hh / 2; o.val.position.set(o.x, o.y0 + hh + .15, .12); o.val.visible = k > .6; o.lab.visible = k > .05; });
  return g;
}

// ---------- plateau « carte » avec punaises (où trouver) ----------
export function pinMap(spec) {
  const g = new THREE.Group(); const R = spec.r || .95; mesh(g, RCyl(R, .06, .02, 64), T('#24242b'), { p: [0, .03, 0], ol: 1.2 });
  const gc = newCanvas(512, 512), c = gc.getContext('2d'); c.fillStyle = '#1d1d23'; c.fillRect(0, 0, 512, 512); c.strokeStyle = '#34343d'; c.lineWidth = 2; for (let i = 0; i <= 512; i += 32) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 512); c.moveTo(0, i); c.lineTo(512, i); c.stroke(); }
  c.strokeStyle = PAL.orange; c.globalAlpha = .55; c.lineWidth = 6; c.setLineDash([16, 14]); c.beginPath(); c.moveTo(70, 400); c.bezierCurveTo(160, 260, 300, 420, 440, 120); c.stroke(); c.globalAlpha = 1;
  const top = new THREE.Mesh(new THREE.CircleGeometry(R * .97, 64), new THREE.MeshBasicMaterial({ map: canvasTex(gc) })); top.rotation.x = -Math.PI / 2; top.position.y = .062; g.add(top);
  const pins = (spec.items || []).map((it, i) => {
    const p = new THREE.Group(); p.position.set(it.x, .06, it.z); const head = mesh(p, G.sph(.085, 24, 18), T(PAL.orange), { p: [0, .33, 0], ol: 1.2 }); mesh(p, G.cyl(.012, .012, .27, 12), T('#cfcfd6'), { p: [0, .16, 0], ol: .8 });
    mesh(p, G.tor(.1, .012, 8, 40), T(PAL.orange), { p: [0, .004, 0], r: [Math.PI / 2, 0, 0], cast: false }); const lab = makeLabel(it.label, { size: 46, color: '#0b0b0e', bg: '#f4f1ea', unit: 1 / (spec.lu || 900) }); lab.position.set(0, .62, 0); p.add(lab); g.add(p); return { p, head, lab, it };
  });
  g.userData.update = lt => pins.forEach((o, i) => { const k = (lt - (o.it.t ?? .3 + i * .7)); const a = clamp(k / .5); o.p.visible = k > 0; const y = k > 0 ? Math.abs(Math.cos(Math.min(k, 1.2) * 5)) * Math.exp(-Math.max(0, k) * 3.2) * .35 : 0; o.p.position.y = .06 + y; o.p.scale.setScalar(.2 + .8 * pop(a)); });
  return g;
}

// ---------- plateforme / socle ----------
export function pedestal(o = {}) {
  const g = new THREE.Group(); const r = o.r || .7; mesh(g, RCyl(r, .14, .03, 64), T(o.color || '#2a2a31'), { p: [0, .07, 0], ol: 1.3 }); mesh(g, G.tor(r * .94, .012, 8, 80), new THREE.MeshBasicMaterial({ color: PAL.orange }), { p: [0, .142, 0], r: [Math.PI / 2, 0, 0], cast: false }); return g;
}
// poussière lumineuse (points) pour la profondeur
export function dust(n = 60, spread = [5, 3, 4], seed = 3) {
  const pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = (hash(i + seed) - .5) * spread[0]; pos[i * 3 + 1] = hash(i * 3 + seed) * spread[1]; pos[i * 3 + 2] = -hash(i * 7 + seed) * spread[2]; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const cv = newCanvas(32, 32), c = cv.getContext('2d'); const gr = c.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 32, 32);
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: canvasTex(cv), size: .05, transparent: true, depthWrite: false, opacity: .5, blending: THREE.AdditiveBlending, sizeAttenuation: true })); pts.userData.base = pos.slice(); return pts;
}

// ---------- schéma de flux : nœuds (pictogrammes) reliés par des flèches animées ----------
function pictogram(kind, size = 256) {
  const cv = newCanvas(size, size), c = cv.getContext('2d'); c.translate(size / 2, size / 2); c.strokeStyle = '#F4F1EA'; c.fillStyle = '#F4F1EA'; c.lineWidth = size * .055; c.lineCap = c.lineJoin = 'round'; const u = size / 256;
  const P = {
    user: () => { c.beginPath(); c.arc(0, -34 * u, 30 * u, 0, 7); c.stroke(); c.beginPath(); c.arc(0, 78 * u, 62 * u, Math.PI * 1.12, Math.PI * 1.88); c.stroke(); },
    shop: () => { c.beginPath(); c.moveTo(-70 * u, -10 * u); c.lineTo(-58 * u, -62 * u); c.lineTo(58 * u, -62 * u); c.lineTo(70 * u, -10 * u); c.stroke(); c.beginPath(); c.arc(-35 * u, -10 * u, 35 * u, 0, Math.PI); c.arc(35 * u, -10 * u, 35 * u, 0, Math.PI); c.stroke(); c.strokeRect(-56 * u, 25 * u, 112 * u, 55 * u); },
    box: () => { c.beginPath(); c.moveTo(0, -68 * u); c.lineTo(66 * u, -34 * u); c.lineTo(66 * u, 40 * u); c.lineTo(0, 74 * u); c.lineTo(-66 * u, 40 * u); c.lineTo(-66 * u, -34 * u); c.closePath(); c.stroke(); c.beginPath(); c.moveTo(-66 * u, -34 * u); c.lineTo(0, 0); c.lineTo(66 * u, -34 * u); c.moveTo(0, 0); c.lineTo(0, 74 * u); c.stroke(); },
    euro: () => { c.font = `900 ${150 * u}px "Inter Display",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('€', 0, 8 * u); },
    truck: () => { c.strokeRect(-78 * u, -40 * u, 96 * u, 70 * u); c.beginPath(); c.moveTo(18 * u, -22 * u); c.lineTo(58 * u, -22 * u); c.lineTo(78 * u, 8 * u); c.lineTo(78 * u, 30 * u); c.lineTo(18 * u, 30 * u); c.stroke(); for (const x of [-42, 48]) { c.beginPath(); c.arc(x * u, 40 * u, 14 * u, 0, 7); c.fillStyle = '#16161c'; c.fill(); c.stroke(); } },
    phone: () => { rrect(c, -40 * u, -72 * u, 80 * u, 144 * u, 14 * u); c.stroke(); c.beginPath(); c.moveTo(-12 * u, 54 * u); c.lineTo(12 * u, 54 * u); c.stroke(); },
    laptop: () => { rrect(c, -62 * u, -52 * u, 124 * u, 82 * u, 8 * u); c.stroke(); c.beginPath(); c.moveTo(-82 * u, 52 * u); c.lineTo(82 * u, 52 * u); c.stroke(); },
    chart: () => { c.beginPath(); c.moveTo(-70 * u, 60 * u); c.lineTo(-70 * u, -60 * u); c.moveTo(-70 * u, 60 * u); c.lineTo(72 * u, 60 * u); c.stroke(); c.beginPath(); c.moveTo(-48 * u, 30 * u); c.lineTo(-10 * u, -8 * u); c.lineTo(18 * u, 12 * u); c.lineTo(62 * u, -42 * u); c.stroke(); },
    lock: () => { c.strokeRect(-48 * u, -6 * u, 96 * u, 72 * u); c.beginPath(); c.arc(0, -10 * u, 30 * u, Math.PI, 0); c.stroke(); },
    tag: () => { c.beginPath(); c.moveTo(-70 * u, -10 * u); c.lineTo(-10 * u, -70 * u); c.lineTo(66 * u, -66 * u); c.lineTo(70 * u, 10 * u); c.lineTo(10 * u, 70 * u); c.closePath(); c.stroke(); c.beginPath(); c.arc(34 * u, -34 * u, 9 * u, 0, 7); c.fill(); },
  };
  (P[kind] || P.box)(); return canvasTex(cv, 8);
}
export function flow3d(spec) {
  const g = new THREE.Group(); const NN = spec.nodes || []; const cen = new THREE.Vector3(NN.reduce((a, n, i) => a + (n.x ?? (i - (NN.length - 1) / 2) * .6), 0) / Math.max(1, NN.length), NN.reduce((a, n) => a + (n.y ?? 0), 0) / Math.max(1, NN.length), 0);
  const nodes = NN.map((n, i) => {
    const p = new THREE.Group(); p.position.set(n.x ?? (i - (spec.nodes.length - 1) / 2) * .6, n.y ?? 0, 0);
    const d = mesh(p, RCyl(.19, .05, .016, 48), T(n.color || '#1d1d24'), { r: [Math.PI / 2, 0, 0], ol: 1.4 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.19, .012, 10, 64), new THREE.MeshBasicMaterial({ color: PAL.orange, toneMapped: false })); ring.position.z = .028; p.add(ring);
    const ic = new THREE.Mesh(new THREE.PlaneGeometry(.26, .26), new THREE.MeshBasicMaterial({ map: pictogram(n.icon), transparent: true, toneMapped: false })); ic.position.z = .036; p.add(ic);
    const lab = makeLabel(n.label, { size: 50, color: '#F4F1EA', bg: 'rgba(22,22,28,.92)', unit: 1 / (spec.lu || 900) }); const lp = n.lab || ((n.y ?? 0) > cen.y + .05 ? 'up' : 'down'); lab.position.set(lp === 'right' ? .33 + lab.scale.x / 2 : lp === 'left' ? -.33 - lab.scale.x / 2 : 0, lp === 'up' ? .33 : lp === 'down' ? -.33 : 0, .05); p.add(lab); g.add(p); return { p, n, pos: p.position.clone() };
  });
  const links = (spec.links || []).map(l => {
    const A = nodes[l.a].pos, B = nodes[l.b].pos; const dir = B.clone().sub(A); const L = dir.length(); dir.normalize(); const perp = new THREE.Vector3(-dir.y, dir.x, 0);
    const s = A.clone().addScaledVector(dir, .23), e = B.clone().addScaledVector(dir, -.27); const mid = s.clone().lerp(e, .5).addScaledVector(perp, l.bend ?? .1);
    const curve = new THREE.QuadraticBezierCurve3(s, mid, e); const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, .011, 8, false), new THREE.MeshBasicMaterial({ color: l.color || '#F4F1EA', toneMapped: false })); g.add(tube);
    const tg = curve.getTangent(1); const head = new THREE.Mesh(new THREE.ConeGeometry(.04, .09, 16), new THREE.MeshBasicMaterial({ color: l.color || '#F4F1EA', toneMapped: false })); head.position.copy(e); head.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tg); g.add(head);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(.03, 16, 12), new THREE.MeshBasicMaterial({ color: PAL.orange, toneMapped: false })); g.add(dot);
    let lab = null; if (l.label) { lab = makeLabel(l.label, { size: 44, color: '#0b0b0e', bg: PAL.orange, unit: 1 / (spec.lu || 900) }); const pm = curve.getPoint(.5); const out = pm.clone().sub(cen); out.z = 0; if (out.lengthSq() < 1e-4) out.copy(perp); out.normalize(); lab.position.copy(pm.addScaledVector(out, l.inside ? -.13 : .13)); lab.position.z = .06; g.add(lab); }
    return { l, curve, tube, head, dot, lab, total: tube.geometry.index.count };
  });
  g.userData.update = lt => {
    nodes.forEach((o, i) => { const k = lt - (o.n.t ?? i * .5); o.p.visible = k > 0; o.p.scale.setScalar(Math.max(.001, pop(clamp(k / .45)))); });
    links.forEach((o, i) => { const k = lt - (o.l.t ?? (i + .5) * .6); const p = clamp(k / .7); o.tube.visible = p > 0; o.tube.geometry.setDrawRange(0, Math.floor(o.total * p / 6) * 6); o.head.visible = p > .97; o.dot.visible = p > .98; if (o.lab) o.lab.visible = p > .1;
      if (p > .98) o.dot.position.copy(o.curve.getPoint(((k - .7) * .55) % 1)); });
  };
  return g;
}

// ---------- v02 : jean (pantalon suspendu), boîte de jeu, doudoune matelassée ----------
function denimTex(base = '#2c3448', hi = '#3b4560') {
  const cv = newCanvas(256, 256), c = cv.getContext('2d'); c.fillStyle = base; c.fillRect(0, 0, 256, 256); c.strokeStyle = hi; c.lineWidth = 3;
  for (let i = -256; i < 512; i += 9) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + 256, 256); c.stroke(); }
  c.globalAlpha = .18; for (let i = 0; i < 400; i++) { c.fillStyle = hash(i) > .5 ? '#5a6688' : '#1c2231'; c.fillRect(hash(i * 3) * 256, hash(i * 7) * 256, 2, 2); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const stitch = (parent, pts, r = .0045, color = PAL.orange) => mesh(parent, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V3(...p))), 40, r, 6, false), new THREE.MeshBasicMaterial({ color, toneMapped: false }), { cast: false });
export function jeans() {
  const g = new THREE.Group(); const den = new THREE.MeshToonMaterial({ map: denimTex(), gradientMap: toon('#fff').gradientMap }); const copper = T('#c98a4a');
  mesh(g, RBox(.46, .24, .17, .05, 5), den, { p: [0, .0, 0], ol: 1.4 });
  mesh(g, RBox(.47, .055, .175, .02, 3), den, { p: [0, .135, 0], ol: 1.2 });
  for (const s of [-1, 1]) {
    const leg = mesh(g, G.cyl(.108, .092, .78, 40), den, { p: [s * .118, -.47, 0], r: [0, 0, s * .035], s: [1, 1, .78], ol: 1.4 });
    mesh(g, G.cyl(.097, .097, .05, 40), T('#3b4560'), { p: [s * .132, -.86, 0], s: [1, 1, .8], ol: 1 });
    stitch(g, [[s * .06, .1, .088], [s * .13, .07, .086], [s * .2, .0, .074]]);            // poches avant
    stitch(g, [[s * .028, -.13, .074], [s * .03, -.6, .072], [s * .04, -.84, .07]], .0035, '#d4b48a'); // coutures intérieures
    mesh(g, G.sph(.012, 12, 10), copper, { p: [s * .2, .06, .072], cast: false });          // rivets
    for (const x of [.08, .2]) mesh(g, RBox(.022, .07, .012, .005, 2), den, { p: [s * x, .14, .09], cast: false, ol: .8 }); // passants
  }
  stitch(g, [[0, .1, .089], [.035, .02, .088], [.03, -.1, .082], [0, -.13, .08]]);              // braguette
  mesh(g, RCyl(.022, .014, .004, 24), copper, { p: [0, .135, .092], r: [Math.PI / 2, 0, 0], ol: .8 });
  mesh(g, RBox(.05, .025, .006, .004, 2), T(PAL.orange), { p: [-.17, .02, .088], cast: false });   // petit onglet (générique, sans marque)
  return g;
}
export function gamebox() {
  const g = new THREE.Group(); const cv = newCanvas(512, 768), c = cv.getContext('2d');
  c.fillStyle = '#15151a'; c.fillRect(0, 0, 512, 768); c.fillStyle = PAL.orange; c.fillRect(0, 0, 512, 92);
  c.font = FONT(900, 58); c.fillStyle = '#0b0b0e'; c.textAlign = 'center'; c.fillText('JEU VIDÉO', 256, 66);
  const gr = c.createLinearGradient(0, 120, 0, 700); gr.addColorStop(0, '#2b2b33'); gr.addColorStop(1, '#0f0f13'); c.fillStyle = gr; c.fillRect(24, 116, 464, 560);
  c.strokeStyle = '#3a3a44'; c.lineWidth = 6; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(256, 300); c.lineTo(24 + i * 93, 676); c.stroke(); } // piste en perspective
  c.fillStyle = PAL.orange; rrect(c, 150, 420, 212, 90, 30); c.fill(); c.fillStyle = '#F4F1EA'; rrect(c, 200, 380, 112, 60, 22); c.fill();      // petit kart générique
  c.fillStyle = '#0b0b0e'; for (const x of [178, 334]) { c.beginPath(); c.arc(x, 515, 34, 0, 7); c.fill(); }
  c.font = FONT(900, 74); c.fillStyle = '#F4F1EA'; c.fillText('COURSE', 256, 220);
  c.fillStyle = '#F4F1EA'; c.font = FONT(700, 30); c.fillText('OCCASION · TRÈS BON ÉTAT', 256, 730);
  const tex = canvasTex(cv); const shell = T('#24242b');
  mesh(g, RBox(.42, .6, .045, .02, 4), shell, { ol: 1.4 });
  const front = new THREE.Mesh(G.pl(.39, .57), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); front.position.z = .0235; g.add(front);
  const cart = new THREE.Group(); cart.position.set(.3, -.12, .08); cart.rotation.set(.1, -.4, .25); g.add(cart);
  mesh(cart, RBox(.12, .16, .022, .012, 3), T('#2f2f37'), { ol: 1.2 }); mesh(cart, RBox(.1, .09, .004, .004, 2), T(PAL.orange), { p: [0, .02, .012], cast: false });
  g.userData.cart = cart; g.userData.update = t => { cart.position.y = -.12 + Math.sin(t * 1.8) * .015; cart.rotation.y = -.4 + Math.sin(t * 1.1) * .15; }; return g;
}
export function puffer() {
  const g = new THREE.Group(); const fab = T('#34343d', { steps: [.38, .62, .85, 1] }); const fab2 = T('#3f3f49', { steps: [.38, .62, .85, 1] });
  const rows = [[.46, .30], [.47, .19], [.47, .08], [.46, -.03], [.45, -.14], [.44, -.25]];
  rows.forEach(([w, y], i) => mesh(g, G.cap(.062, w - .124, 8, 28), i % 2 ? fab2 : fab, { p: [0, y, 0], r: [0, 0, Math.PI / 2], s: [1, 1, 1.55], ol: 1.3 }));
  for (const s of [-1, 1]) {           // manches : boudins le long d'un axe incliné
    for (let k = 0; k < 5; k++) { const t = k / 4; const x = s * (.27 + t * .13), y = .27 - t * .52; mesh(g, G.sph(.085 - t * .01, 26, 18), k % 2 ? fab2 : fab, { p: [x, y, 0], s: [1.05, .72, 1.05], ol: 1.2 }); }
    mesh(g, G.cyl(.06, .06, .05, 24), T('#0f0f13'), { p: [s * .41, -.29, 0], r: [0, 0, s * .25], ol: 1 });  // poignets
  }
  mesh(g, G.cyl(.13, .15, .11, 36), fab, { p: [0, .41, -.01], s: [1, 1, .8], ol: 1.3 });                // col montant
  mesh(g, RBox(.018, .72, .01, .004, 2), new THREE.MeshBasicMaterial({ color: PAL.orange, toneMapped: false }), { p: [0, .08, .1], cast: false }); // zip
  mesh(g, RBox(.03, .05, .012, .006, 2), T('#cfcfd6'), { p: [0, .38, .108], ol: .8 });
  return g;
}

// ---------- ordinateur portable avec une boutique générique à l'écran (args : [{title:'MA BOUTIQUE', price:'24 €'}]) ----------
function shopScreenTex(o = {}) {
  const W = 640, H = 400, cv = newCanvas(W, H), c = cv.getContext('2d');
  c.fillStyle = '#F4F1EA'; c.fillRect(0, 0, W, H); c.fillStyle = '#0B0B0E'; c.fillRect(0, 0, W, 64);
  c.font = FONT(900, 30); c.fillStyle = '#F4F1EA'; c.textBaseline = 'middle'; c.fillText(o.title || 'MA BOUTIQUE', 26, 33);
  c.fillStyle = PAL.orange; c.beginPath(); c.arc(W - 40, 32, 13, 0, 7); c.fill();
  for (let i = 0; i < 3; i++) { const x = 26 + i * 200, y = 88; c.fillStyle = '#ffffff'; rrect(c, x, y, 180, 230, 14); c.fill(); c.strokeStyle = '#d9d4c8'; c.lineWidth = 3; c.stroke();
    c.fillStyle = ['#2a2a31', '#FF6A13', '#8E8E98'][i]; rrect(c, x + 22, y + 20, 136, 120, 12); c.fill();
    c.fillStyle = '#2a2a31'; c.fillRect(x + 22, y + 156, 110, 14); c.font = FONT(800, 24); c.fillStyle = '#0B0B0E'; c.fillText(o.price || '24 €', x + 22, y + 200); }
  c.fillStyle = PAL.orange; rrect(c, W / 2 - 110, 336, 220, 48, 24); c.fill(); c.font = FONT(900, 24); c.fillStyle = '#0B0B0E'; c.textAlign = 'center'; c.fillText('AJOUTER AU PANIER', W / 2, 361);
  return canvasTex(cv, 8);
}
// écran « compte démo » (ajouté le 30/11) : graphique générique + solde virtuel ; laptop({screen:'trade', title, balance})
function tradeScreenTex(o = {}) {
  const W = 640, H = 400, cv = newCanvas(W, H), c = cv.getContext('2d');
  c.fillStyle = '#121217'; c.fillRect(0, 0, W, H); c.fillStyle = '#0B0B0E'; c.fillRect(0, 0, W, 60);
  c.font = FONT(900, 26); c.fillStyle = '#F4F1EA'; c.textBaseline = 'middle'; c.fillText(o.title || 'COMPTE DÉMO', 24, 31);
  c.fillStyle = PAL.orange; rrect(c, W - 210, 14, 186, 34, 17); c.fill(); c.font = FONT(900, 19); c.fillStyle = '#0B0B0E'; c.textAlign = 'center'; c.fillText(o.tag || 'ARGENT VIRTUEL', W - 117, 32); c.textAlign = 'left';
  c.strokeStyle = '#2a2a31'; c.lineWidth = 2; for (let k = 1; k < 4; k++) { c.beginPath(); c.moveTo(24, 70 + k * 56); c.lineTo(W - 24, 70 + k * 56); c.stroke(); }
  let p = 200; for (let i = 0; i < 22; i++) { const o2 = p; p = Math.max(100, Math.min(290, p + (hash(i * 3.7 + 1) - .52) * 60)); const x = 34 + i * 26, up = p < o2; c.fillStyle = up ? '#F4F1EA' : PAL.orange; c.fillRect(x + 8, Math.min(o2, p) - 12, 3, Math.abs(p - o2) + 24); c.fillRect(x, Math.min(o2, p), 18, Math.max(4, Math.abs(p - o2))); }
  c.font = FONT(800, 22); c.fillStyle = '#8E8E98'; c.fillText('Solde', 24, 334); c.font = FONT(900, 32); c.fillStyle = '#F4F1EA'; c.fillText(o.balance || '10 000 € (virtuel)', 24, 368);
  [['ACHAT', '#F4F1EA'], ['VENTE', PAL.orange]].forEach(([t, col], i) => { c.fillStyle = col; rrect(c, W - 300 + i * 144, 330, 130, 50, 25); c.fill(); c.font = FONT(900, 22); c.fillStyle = '#0B0B0E'; c.textAlign = 'center'; c.fillText(t, W - 235 + i * 144, 356); c.textAlign = 'left'; });
  return canvasTex(cv, 8);
}
export function laptop(o = {}) {
  const g = new THREE.Group(); const body = T('#2b2b33', { steps: [.6, .85, 1] }), dark = T('#16161b');
  mesh(g, RBox(1.0, .045, .66, .02, 4), body, { p: [0, .0225, 0], ol: 1.3 });
  mesh(g, RBox(.86, .006, .3, .004, 2), dark, { p: [0, .048, -.06], cast: false });
  mesh(g, RBox(.3, .004, .16, .01, 2), T('#3a3a44'), { p: [0, .047, .21], cast: false });
  const lid = new THREE.Group(); lid.position.set(0, .045, -.33); lid.rotation.x = -.28; g.add(lid);
  mesh(lid, RBox(1.0, .64, .03, .02, 4), body, { p: [0, .32, 0], ol: 1.3 });
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(.92, .575), new THREE.MeshBasicMaterial({ map: o.screen === 'trade' ? tradeScreenTex(o) : o.screen === 'registry' ? registryTex(o) : shopScreenTex(o), toneMapped: false })); scr.position.set(0, .325, .0165); lid.add(scr);
  return g;
}

// ---------- graphique en chandeliers 3D (ajouté le 30/11, vidéo trading) : {n, seed, trend:'up'|'down'|'mix', w, h, t} ----------
// bougies montantes = blanc cassé, descendantes = orange ; apparaissent une à une (update(lt)) ; aucune donnée réelle (illustration)
export function candles(spec = {}) {
  const g = new THREE.Group(); const n = spec.n || 12, W = spec.w || 1.3, H = spec.h || .8, seed = spec.seed || 7;
  const drift = spec.trend === 'down' ? -.35 : spec.trend === 'up' ? .35 : 0; let p = .5; const vals = [];
  for (let i = 0; i < n; i++) { const o = p; const ch = (hash(seed + i * 3.1) - .5) * .9 + drift * .5; const c = o + ch * .22; const hi = Math.max(o, c) + hash(seed + i * 5.7) * .08, lo = Math.min(o, c) - hash(seed + i * 9.3) * .08; vals.push({ o, c, hi, lo }); p = c; }
  { const mn = Math.min(...vals.map(v => v.lo)), mx = Math.max(...vals.map(v => v.hi)), k = .84 / Math.max(.05, mx - mn); vals.forEach(v => { for (const q of ['o', 'c', 'hi', 'lo']) v[q] = .08 + (v[q] - mn) * k; }); }
  mesh(g, RBox(W + .18, .035, .34, .015, 3), T('#24242b'), { p: [0, -.02, 0], ol: 1 });
  for (let k = 1; k <= 3; k++) mesh(g, RBox(W + .1, .004, .004, .001, 1), new THREE.MeshBasicMaterial({ color: '#3a3a44' }), { p: [0, H * k / 4, -.12], cast: false });
  const step = W / n, bw = step * .58; const items = [];
  vals.forEach((v, i) => {
    const up = v.c >= v.o, x = -W / 2 + step / 2 + i * step; const col = up ? '#F4F1EA' : PAL.orange; const grp = new THREE.Group(); grp.position.x = x; g.add(grp);
    const bh = Math.max(.012, Math.abs(v.c - v.o) * H); const body = mesh(grp, RBox(bw, bh, bw, .008, 2), T(col), { p: [0, Math.min(v.o, v.c) * H + bh / 2, 0], ol: 1.1 });
    const wick = mesh(grp, G.cyl(.006, .006, (v.hi - v.lo) * H, 8), T(col), { p: [0, (v.hi + v.lo) / 2 * H, 0], cast: false });
    grp.visible = false; items.push(grp);
  });
  const dt = spec.dt || .12; g.userData.update = (lt) => items.forEach((it, i) => { const k = ease((lt - i * dt) / .25); it.visible = k > .01; it.scale.set(1, Math.max(.01, k), 1); });
  return g;
}

// ---------- balance « effet de levier » (ajouté le 30/11) : petite mise à gauche, grosse position à droite ; {left:'100 €', right:'2 000 €', at2 (s, bascule)} ----------
export function lever(spec = {}) {
  const g = new THREE.Group(); const L = spec.len || 1.5;
  const tri = new THREE.Shape(); tri.moveTo(-.16, 0); tri.lineTo(.16, 0); tri.lineTo(0, .24); tri.closePath();
  mesh(g, new THREE.ExtrudeGeometry(tri, { depth: .22, bevelEnabled: true, bevelThickness: .015, bevelSize: .015, bevelSegments: 2 }), T(PAL.orange), { p: [0, 0, -.11], ol: 1.3 });
  mesh(g, RBox(L + .3, .03, .4, .01, 2), T('#24242b'), { p: [0, -.015, 0], ol: 1 });
  const arm = new THREE.Group(); arm.position.y = .26; g.add(arm);
  mesh(arm, RBox(L, .045, .2, .015, 3), T('#F4F1EA', { steps: [.6, .85, 1] }), { p: [0, 0, 0], ol: 1.3 });
  const small = new THREE.Group(); small.position.set(-L / 2 + .14, .025, 0); arm.add(small);
  for (let i = 0; i < 2; i++) { const c = mesh(small, RCyl(.09, .03, .01), T(PAL.orange), { p: [0, .015 + i * .032, 0], ol: 1 }); }
  const big = new THREE.Group(); big.position.set(L / 2 - .24, .025, 0); arm.add(big);
  mesh(big, RBox(.42, .34, .3, .03, 3), T('#3a3a44'), { p: [0, .17, 0], ol: 1.4 });
  const mk = (txt, bg) => { const sp = makeLabel(txt, { size: 56, color: bg ? '#0B0B0E' : '#fff', bg: bg || 'rgba(20,20,26,.92)', unit: 1 / 560 }); return sp; };
  const lL = mk(spec.left || '100 €', '#FF6A13'); lL.position.set(0, .3, .05); small.add(lL);
  const lR = mk(spec.right || '2 000 €'); lR.position.set(0, .52, .1); big.add(lR);
  const at2 = spec.at2 ?? 1.2; const tilt = spec.tilt ?? .16;
  g.userData.update = (lt) => { const k = ease((lt - at2) / .7); const wob = Math.sin(Math.max(0, lt - at2 - .7) * 5) * Math.exp(-Math.max(0, lt - at2 - .7) * 2.5) * .03; arm.rotation.z = -tilt * k + wob * k; small.rotation.z = -arm.rotation.z; big.rotation.z = -arm.rotation.z; big.scale.setScalar(.35 + .65 * ease(lt / .5)); };
  return g;
}

// ---------- entonnoir « filtres » (ajouté le 02/12, vidéo « trouver un produit ») : {items:[{label, at}], h, r, rb, lu, tEnd, endLabel} ----------
// anneaux empilés (du large au étroit) avec étiquette numérotée ; petits cubes « produits » qui tombent en boucle ; chaque filtre actif éjecte une partie des cubes ;
// le cube qui passe tout est orange. Fonction sans état (rendu image par image dans le désordre possible).
export function funnel3d(spec = {}) {
  const g = new THREE.Group(); const items = spec.items || []; const n = items.length || 4, H = spec.h || 1.3, R0 = spec.r || .5, R1 = spec.rb || .17, lu = spec.lu || 760;
  const layerY = i => H - i * H / n, layerR = i => lerp(R0, R1, n > 1 ? i / (n - 1) : 0);
  const layers = items.map((it, i) => {
    const p = new THREE.Group(); p.position.y = layerY(i); g.add(p);
    const r = layerR(i); mesh(p, new THREE.TorusGeometry(r, .028, 12, 72), T(i === n - 1 ? PAL.orange : '#F4F1EA'), { r: [Math.PI / 2, 0, 0], ol: 1.2 });
    const disc = new THREE.Mesh(new THREE.CircleGeometry(r, 64), new THREE.MeshBasicMaterial({ color: '#2a2a33', transparent: true, opacity: .55, toneMapped: false, side: THREE.DoubleSide, depthWrite: false })); disc.rotation.x = -Math.PI / 2; p.add(disc);
    const lab = makeLabel(`${i + 1} · ${it.label}`, { size: 50, color: '#0b0b0e', bg: i === n - 1 ? PAL.orange : '#F4F1EA', unit: 1 / lu, weight: 900 }); lab.position.set(r + .08 + lab.scale.x / 2, .02, 0); p.add(lab);
    return { p, it, i };
  });
  const endG = new THREE.Group(); endG.position.y = layerY(n) - .05; g.add(endG);
  mesh(endG, RCyl(.2, .05, .015, 48), T('#1d1d24'), { ol: 1.3 });
  const endLab = makeLabel(spec.endLabel || 'LE BON PRODUIT', { size: 50, color: '#0b0b0e', bg: PAL.orange, unit: 1 / lu, weight: 900 }); endLab.position.set(.3 + endLab.scale.x / 2, .02, 0); endG.add(endLab);
  const M = spec.cubes || 9, P = spec.period || 3.2; const cubes = [];
  for (let j = 0; j < M; j++) { const pass = j === M - 1; const c = mesh(g, RBox(.09, .09, .09, .015, 2), T(pass ? PAL.orange : '#cfcfd6'), { ol: 1 }); cubes.push({ c, j, pass, kill: pass ? n : j % n, sx: (hash(j * 4.1 + 2) - .5) * .5, side: hash(j * 7.7) > .5 ? 1 : -1 }); }
  const tOf = it => it.t ?? 0;
  g.userData.update = lt => {
    layers.forEach(o => { const k = lt - tOf(o.it); o.p.visible = k > 0; o.p.scale.setScalar(Math.max(.001, pop(clamp(k / .45)))); });
    const ke = lt - (spec.tEnd ?? 1e9); endG.visible = ke > 0; endG.scale.setScalar(Math.max(.001, pop(clamp(ke / .45))));
    const yTop = H + .45, yBot = layerY(n) - .1;
    cubes.forEach(o => {
      const ph = lt - o.j * P / M; if (ph < 0) { o.c.visible = false; return; }
      const cyc = Math.floor(ph / P), u = (ph % P) / P; const y = lerp(yTop, yBot, u); let x = o.sx * lerp(1, .15, u), sc = 1; let vis = true;
      // filtre actif le plus haut qui éjecte ce cube : son propre filtre « kill » s'il est déjà apparu au moment où le cube l'atteint
      if (o.kill < n) { const yk = layerY(o.kill), uk = (yTop - yk) / (yTop - yBot); const tk = (cyc * P) + o.j * P / M + uk * P; if (u > uk && tk > tOf(layers[o.kill].it) + .3) { const d = (u - uk) * P; x = o.sx * lerp(1, .15, uk) + o.side * d * 1.6; sc = Math.max(0, 1 - d * 1.2); o.c.position.y = yk + .06 + d * .25 - d * d * 1.5; vis = sc > .02; o.c.position.x = x; o.c.scale.setScalar(Math.max(.001, sc)); o.c.visible = vis && lt > 0; o.c.rotation.set(d * 4, d * 3, 0); return; } }
      if (o.pass && u > .97) sc = Math.max(.001, (1 - u) / .03);
      o.c.position.set(x, y, 0); o.c.scale.setScalar(sc); o.c.rotation.set(lt * 1.3 + o.j, lt * .9, 0); o.c.visible = vis;
    });
  };
  return g;
}

// ---------- v08 (03/12) : pull en maille + smartphone avec une annonce générique ----------
function knitTex2(base = '#2b3046', a = '#232838', b = '#363c56') {
  const cv = newCanvas(256, 256), c = cv.getContext('2d'); c.fillStyle = base; c.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) for (let x = 0; x < 256; x += 16) { c.strokeStyle = (x / 16) % 2 ? a : b; c.lineWidth = 5; c.beginPath(); c.moveTo(x + 2, y + 2); c.lineTo(x + 8, y + 13); c.lineTo(x + 14, y + 2); c.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 6); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export function sweater(o = {}) {
  const g = new THREE.Group(); const knit = new THREE.MeshToonMaterial({ map: knitTex2(o.color), gradientMap: toon('#fff').gradientMap });
  const rib = T(o.rib || '#232838');
  mesh(g, RBox(.5, .56, .13, .06, 5), knit, { p: [0, 0, 0], ol: 1.4 });
  mesh(g, RBox(.5, .07, .135, .03, 3), rib, { p: [0, -.29, 0], ol: 1.1 });                       // bord-côte bas
  mesh(g, G.tor(.085, .025, 12, 36), rib, { p: [0, .275, .0], r: [Math.PI / 2, 0, 0], s: [1, .75, 1], ol: 1 }); // col rond
  for (const s of [-1, 1]) {
    const sl = new THREE.Group(); sl.position.set(s * .24, .22, 0); sl.rotation.z = s * .38; g.add(sl);
    mesh(sl, G.cap(.075, .42, 8, 24), knit, { p: [0, -.25, 0], s: [1, 1, .8], ol: 1.3 });
    mesh(sl, G.cyl(.07, .07, .07, 24), rib, { p: [0, -.5, 0], s: [1, 1, .8], ol: 1 });             // poignet
  }
  mesh(g, RBox(.05, .03, .006, .004, 2), T(PAL.orange), { p: [.16, -.22, .068], cast: false });   // petite étiquette générique
  return g;
}
function listingTex(o = {}) {
  const W = 540, H = 1100, cv = newCanvas(W, H), c = cv.getContext('2d');
  c.fillStyle = '#F4F1EA'; c.fillRect(0, 0, W, H);
  c.fillStyle = '#0B0B0E'; c.font = FONT(800, 22); c.textBaseline = 'middle'; c.fillText('9:41', 34, 34); c.textAlign = 'right'; c.fillText('●●● ▮', W - 34, 34); c.textAlign = 'left';
  // zone photo
  c.fillStyle = '#e4dfd4'; c.fillRect(0, 64, W, 470);
  c.fillStyle = '#2b3046'; rrect(c, 170, 170, 200, 250, 30); c.fill();                        // pull stylisé
  c.save(); c.translate(178, 190); c.rotate(.38); rrect(c, -40, 0, 64, 200, 30); c.fill(); c.restore();
  c.save(); c.translate(362, 190); c.rotate(-.38); rrect(c, -24, 0, 64, 200, 30); c.fill(); c.restore();
  c.fillStyle = '#e4dfd4'; c.beginPath(); c.ellipse(270, 172, 42, 22, 0, 0, 7); c.fill();
  c.fillStyle = '#232838'; c.fillRect(170, 400, 200, 22);
  for (let i = 0; i < 8; i++) { c.fillStyle = i === 0 ? '#0B0B0E' : '#b9b3a6'; c.beginPath(); c.arc(W / 2 - 70 + i * 20, 510, 6, 0, 7); c.fill(); }
  c.fillStyle = 'rgba(11,11,14,.75)'; rrect(c, W - 104, 84, 80, 40, 20); c.fill(); c.fillStyle = '#F4F1EA'; c.font = FONT(800, 22); c.textAlign = 'center'; c.fillText(o.photos || '1/8', W - 64, 105); c.textAlign = 'left';
  // titre
  c.fillStyle = '#0B0B0E'; c.font = FONT(900, 34); c.fillText(o.t1 || 'Pull Ralph Lauren', 34, 590); c.fillText(o.t2 || 'bleu marine col rond', 34, 634);
  c.fillStyle = '#66625a'; c.font = FONT(700, 26); c.fillText(o.meta || 'M · Très bon état', 34, 682);
  // description
  c.fillStyle = '#d9d4c8'; c.fillRect(34, 716, W - 68, 3);
  c.fillStyle = '#0B0B0E'; c.font = FONT(800, 24); c.fillText('Description', 34, 752);
  c.fillStyle = '#4a4740'; c.font = FONT(600, 22);
  (o.desc || ['Aisselle à aisselle : 52 cm · Longueur : 66 cm', '100 % coton · porté 5 fois', 'Petite bouloche sous le bras (photo 6)']).forEach((s, i) => c.fillText(s, 34, 790 + i * 34));
  // prix + bouton
  c.fillStyle = '#d9d4c8'; c.fillRect(34, 900, W - 68, 3);
  c.fillStyle = '#0B0B0E'; c.font = FONT(900, 52); c.fillText(o.price || '26,00 €', 34, 960);
  c.fillStyle = '#66625a'; c.font = FONT(700, 20); c.fillText('+ frais payés par l\'acheteur', 34, 1004);
  c.fillStyle = PAL.orange; rrect(c, W - 214, 928, 180, 64, 32); c.fill(); c.fillStyle = '#0B0B0E'; c.font = FONT(900, 26); c.textAlign = 'center'; c.fillText('ACHETER', W - 124, 961); c.textAlign = 'left';
  return canvasTex(cv, 8);
}
// smartphone : {items:[{k:'photo'|'title'|'desc'|'price', at}]} → cadre orange qui surligne la zone au mot ; o.* = textes de l'annonce
export function phone(o = {}) {
  const g = new THREE.Group(); const SW = .36, SH = SW * 1100 / 540;
  mesh(g, RBox(SW + .04, SH + .07, .035, .05, 5), T('#1b1b21', { steps: [.6, .85, 1] }), { ol: 1.4 });
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), new THREE.MeshBasicMaterial({ map: o.screen === 'scam' ? scamPostTex(o) : listingTex(o), toneMapped: false })); scr.position.z = .0182; g.add(scr);
  const zones = { photo: [64, 534], title: [556, 700], desc: [722, 890], price: [912, 1020] };
  const hl = new THREE.Group(); hl.position.z = .02; g.add(hl); const mat = new THREE.MeshBasicMaterial({ color: PAL.orange, toneMapped: false, transparent: true, opacity: 0, depthWrite: false });
  const bars = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat); m.renderOrder = 6; hl.add(m); return m; });
  const toY = py => SH / 2 - py / 1100 * SH; const th = .007;
  const setZone = (y0, y1) => { const yt = toY(y0) , yb = toY(y1), w = SW - .012, h = yt - yb, cy = (yt + yb) / 2;
    bars[0].scale.set(w, th, 1); bars[0].position.set(0, yt - th / 2, 0); bars[1].scale.set(w, th, 1); bars[1].position.set(0, yb + th / 2, 0);
    bars[2].scale.set(th, h, 1); bars[2].position.set(-w / 2 + th / 2, cy, 0); bars[3].scale.set(th, h, 1); bars[3].position.set(w / 2 - th / 2, cy, 0); };
  const items = (o.items || []).map(it => ({ k: it.k, t: it.t ?? 0 })).sort((a, b) => a.t - b.t);
  g.userData.update = lt => {
    let i = -1; items.forEach((it, j) => { if (lt >= it.t) i = j; }); if (i < 0) { mat.opacity = 0; return; }
    const z = zones[items[i].k] || zones.photo, f = i > 0 ? (zones[items[i - 1].k] || z) : z; const e = ease(clamp((lt - items[i].t) / .3));
    setZone(lerp(f[0], z[0], e), lerp(f[1], z[1], e)); mat.opacity = Math.min(1, (lt - items[0].t) / .2);
  };
  return g;
}

// ---------- v09 (04/12) : faux post « trading miracle » (exemple fictif, pour apprendre à repérer les signaux d'alerte) + écran « registre » ----------
// phone({screen:'scam', items:[{k:'photo'|'title'|'desc'|'price', at}]}) : mêmes zones surlignables que l'annonce
function scamPostTex(o = {}) {
  const W = 540, H = 1100, cv = newCanvas(W, H), c = cv.getContext('2d');
  c.fillStyle = '#121217'; c.fillRect(0, 0, W, H);
  c.fillStyle = '#F4F1EA'; c.font = FONT(800, 22); c.textBaseline = 'middle'; c.fillText('9:41', 34, 34); c.textAlign = 'right'; c.fillText('●●● ▮', W - 34, 34); c.textAlign = 'left';
  // média : faux graphique qui monte + gros gain
  c.fillStyle = '#1d1d24'; c.fillRect(0, 64, W, 470);
  c.fillStyle = '#8E8E98'; c.beginPath(); c.arc(56, 108, 24, 0, 7); c.fill(); c.fillStyle = '#F4F1EA'; c.font = FONT(800, 22); c.fillText(o.user || '@trader.vip (exemple)', 92, 108);
  c.strokeStyle = '#2a2a31'; c.lineWidth = 2; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(30, 200 + k * 80); c.lineTo(W - 30, 200 + k * 80); c.stroke(); }
  c.strokeStyle = PAL.orange; c.lineWidth = 8; c.lineJoin = 'round'; c.beginPath(); const pts = [[40, 470], [110, 440], [160, 455], [230, 380], [290, 400], [350, 300], [410, 320], [500, 170]]; pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke();
  c.fillStyle = '#F4F1EA'; c.font = FONT(900, 64); c.fillText(o.gain || '+2 400 €', 40, 230);
  c.fillStyle = '#8E8E98'; c.font = FONT(700, 22); c.fillText(o.gainCap || 'en 7 jours (capture invérifiable)', 42, 280);
  // titre
  c.fillStyle = '#F4F1EA'; c.font = FONT(900, 40); c.fillText(o.t1 || 'GAGNE 500 € / JOUR', 34, 594); c.fillStyle = PAL.orange; c.fillText(o.t2 || 'SANS RISQUE', 34, 644);
  c.fillStyle = '#8E8E98'; c.font = FONT(700, 22); c.fillText(o.meta || 'Publication sponsorisée', 34, 688);
  // description
  c.fillStyle = '#2a2a31'; c.fillRect(34, 716, W - 68, 3);
  c.fillStyle = '#F4F1EA'; c.font = FONT(700, 25);
  (o.desc || ['Mes signaux VIP : 99 € / mois', 'Formation : copier, coller, encaisser', 'Plus que 3 places ! Décide vite']).forEach((s, i) => c.fillText(s, 34, 762 + i * 40));
  c.fillStyle = '#2a2a31'; c.fillRect(34, 900, W - 68, 3);
  c.fillStyle = PAL.orange; rrect(c, 34, 928, W - 68, 70, 35); c.fill(); c.fillStyle = '#0B0B0E'; c.font = FONT(900, 28); c.textAlign = 'center'; c.fillText(o.cta || 'REJOINDRE MAINTENANT', W / 2, 964); c.textAlign = 'left';
  c.fillStyle = '#66625a'; c.font = FONT(700, 18); c.fillText('Exemple fictif · ne pas reproduire', 34, 1050);
  return canvasTex(cv, 8);
}
// laptop({screen:'registry', title, query, result, status, ok}) : recherche générique dans un registre officiel
function registryTex(o = {}) {
  const W = 640, H = 400, cv = newCanvas(W, H), c = cv.getContext('2d');
  c.fillStyle = '#F4F1EA'; c.fillRect(0, 0, W, H); c.fillStyle = '#0B0B0E'; c.fillRect(0, 0, W, 60);
  c.font = FONT(900, 26); c.fillStyle = '#F4F1EA'; c.textBaseline = 'middle'; c.fillText(o.title || 'REGISTRE OFFICIEL', 24, 31);
  c.fillStyle = '#ffffff'; rrect(c, 24, 84, W - 48, 62, 31); c.fill(); c.strokeStyle = '#0B0B0E'; c.lineWidth = 3; c.stroke();
  c.strokeStyle = PAL.orange; c.lineWidth = 5; c.beginPath(); c.arc(62, 113, 13, 0, 7); c.stroke(); c.beginPath(); c.moveTo(72, 123); c.lineTo(84, 135); c.stroke();
  c.fillStyle = '#0B0B0E'; c.font = FONT(800, 26); c.fillText(o.query || 'Raison sociale du site', 100, 115);
  c.fillStyle = '#66625a'; c.font = FONT(700, 20); c.fillText('Résultat', 26, 182);
  c.fillStyle = '#ffffff'; rrect(c, 24, 200, W - 48, 92, 14); c.fill(); c.strokeStyle = '#d9d4c8'; c.lineWidth = 3; c.stroke();
  c.fillStyle = '#0B0B0E'; c.font = FONT(900, 26); c.fillText(o.result || 'SOCIÉTÉ EXEMPLE SA', 44, 232); c.fillStyle = '#66625a'; c.font = FONT(700, 19); c.fillText(o.sub || 'Prestataire de services d\'investissement', 44, 266);
  const ok = o.ok !== false; c.fillStyle = ok ? '#0B0B0E' : PAL.orange; rrect(c, W - 214, 222, 166, 48, 24); c.fill(); c.fillStyle = ok ? '#F4F1EA' : '#0B0B0E'; c.font = FONT(900, 21); c.textAlign = 'center'; c.fillText(o.status || (ok ? '✓ AUTORISÉ' : 'INTROUVABLE'), W - 131, 247); c.textAlign = 'left';
  c.fillStyle = '#66625a'; c.font = FONT(700, 18); c.fillText(o.foot || 'Illustration · nom fictif', 26, 340);
  return canvasTex(cv, 8);
}

// ---------- v10 (05/12) : impression à la demande : t-shirt imprimé + mug imprimé (designs génériques, sans marque) ----------
function podPrintTex(o = {}) {
  const S = 512, cv = newCanvas(S, S), c = cv.getContext('2d'); c.clearRect(0, 0, S, S);
  c.fillStyle = o.ink || PAL.orange; c.beginPath(); c.arc(S / 2, S * .42, S * .27, 0, 7); c.fill();            // soleil
  c.fillStyle = o.bg2 || '#0B0B0E'; for (let i = 0; i < 5; i++) c.fillRect(S * .2, S * .44 + i * S * .05, S * .6, S * .022); // rayures
  c.fillStyle = o.fg || '#0B0B0E'; c.font = FONT(900, 74); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(o.text || 'MON DESIGN', S / 2, S * .84);
  return canvasTex(cv);
}
export function tshirt(o = {}) {
  const g = new THREE.Group(); const sh = new THREE.Shape();
  sh.moveTo(-.12, .3); sh.quadraticCurveTo(0, .24, .12, .3); sh.lineTo(.3, .22); sh.lineTo(.4, .02); sh.lineTo(.29, -.04); sh.lineTo(.24, .06);
  sh.lineTo(.24, -.38); sh.quadraticCurveTo(0, -.41, -.24, -.38); sh.lineTo(-.24, .06); sh.lineTo(-.29, -.04); sh.lineTo(-.4, .02); sh.lineTo(-.3, .22); sh.closePath();
  const eg = new THREE.ExtrudeGeometry(sh, { depth: .05, bevelEnabled: true, bevelThickness: .02, bevelSize: .015, bevelSegments: 4, curveSegments: 20 }); eg.translate(0, 0, -.025);
  mesh(g, eg, T(o.color || '#F4F1EA', { steps: [.5, .75, .92, 1] }), { ol: 1.4 });
  mesh(g, G.tor(.115, .014, 8, 30, Math.PI), T(o.rib || '#d9d4c7'), { p: [0, .3, .05], r: [0, 0, Math.PI], s: [1, .5, 1], cast: false });   // col
  const pr = new THREE.Mesh(G.pl(.3, .3), new THREE.MeshBasicMaterial({ map: podPrintTex(o), transparent: true, toneMapped: false })); pr.position.set(0, -.04, .052); g.add(pr);
  return g;
}
export function mug(o = {}) {
  const g = new THREE.Group(); const r = o.r || .11, h = o.h || .24; const white = T(o.color || '#F4F1EA', { steps: [.5, .75, .92, 1] });
  mesh(g, G.cyl(r, r * .96, h, 48), white, { p: [0, h / 2, 0], ol: 1.4 });
  mesh(g, G.cyl(r * .88, r * .88, .01, 40), T('#2a2a31'), { p: [0, h - .004, 0], cast: false });              // intérieur
  mesh(g, G.tor(.06, .016, 12, 32), white, { p: [r + .035, h * .52, 0], s: [1, 1.15, 1], ol: 1.2 });          // anse
  const cv = newCanvas(1024, 256), c = cv.getContext('2d'); c.fillStyle = PAL.orange; c.fillRect(0, 40, 1024, 176);
  c.fillStyle = '#0B0B0E'; c.font = FONT(900, 96); c.textAlign = 'center'; c.textBaseline = 'middle'; for (let i = 0; i < 8; i++) { const x = 64 + i * 128; c.beginPath(); c.arc(x, 128, 38, 0, 7); c.fill(); c.fillStyle = '#F4F1EA'; c.beginPath(); c.arc(x, 128, 16, 0, 7); c.fill(); c.fillStyle = '#0B0B0E'; }
  const band = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.004, r * .978, h * .5, 48, 1, true), new THREE.MeshBasicMaterial({ map: canvasTex(cv), transparent: true, toneMapped: false, side: THREE.FrontSide }));
  band.position.y = h * .5; band.rotation.y = -Math.PI / 2; g.add(band); return g;
}

// ---------- v11 (06/12) : document papier générique (formulaire, registre, justificatif) avec tampon orange ----------
// doc({title, lines:[...], stamp, n}) : feuille A4 (pile de n feuilles), en-tête noir, lignes de texte, tampon orange incliné ; textes fictifs/génériques
function docTex(o = {}) {
  const W = 620, H = 860, cv = newCanvas(W, H), c = cv.getContext('2d');
  c.fillStyle = '#FBF9F4'; c.fillRect(0, 0, W, H); c.fillStyle = '#0B0B0E'; c.fillRect(0, 0, W, 104);
  c.textBaseline = 'middle'; c.fillStyle = '#F4F1EA'; c.font = FONT(900, o.titleSize || 38); c.fillText(o.title || 'FORMULAIRE', 36, 54);
  const L = o.lines || ['Nom, prénom', 'Adresse', 'Activité', 'Date']; let y = 170;
  L.forEach((s, i) => {
    c.fillStyle = '#66625a'; c.font = FONT(700, 24); c.fillText(s, 36, y);
    c.strokeStyle = '#d6d0c2'; c.lineWidth = 3; c.beginPath(); c.moveTo(36, y + 44); c.lineTo(W - 36, y + 44); c.stroke();
    c.fillStyle = '#2a2a31'; for (let k = 0; k < 3 + (i * 7) % 5; k++) c.fillRect(40 + k * 70, y + 26, 54 - (k * 13) % 20, 8); y += 104;
  });
  if (o.stamp) { c.save(); c.translate(W - 190, H - 150); c.rotate(-.18); c.strokeStyle = PAL.orange; c.lineWidth = 8; rrect(c, -150, -52, 300, 104, 18); c.stroke();
    c.fillStyle = PAL.orange; c.font = FONT(900, o.stampSize || 46); c.textAlign = 'center'; c.fillText(o.stamp, 0, 4); c.restore(); }
  c.fillStyle = '#9b97a0'; c.font = FONT(700, 18); c.textAlign = 'left'; c.fillText(o.foot || 'Illustration · document générique', 36, H - 34);
  return canvasTex(cv, 8);
}
export function doc(o = {}) {
  const g = new THREE.Group(); const w = .42, h = .58, n = o.n || 3; const paper = T('#f4f1ea', { steps: [.55, .8, .95, 1] });
  for (let i = n - 1; i >= 0; i--) mesh(g, RBox(w, h, .006, .004, 2), paper, { p: [i * .014, -i * .012, -i * .012], r: [0, 0, i * .035], ol: i === 0 ? 1.2 : 1 });
  const f = new THREE.Mesh(new THREE.PlaneGeometry(w * .97, h * .97), new THREE.MeshBasicMaterial({ map: docTex(o), toneMapped: false })); f.position.z = .0045; g.add(f);
  return g;
}

// ---------- v12 (07/12) : étiquettes de vêtement génériques (marque tissée + étiquette taille/entretien) et petit onglet rouge « ® » ----------
// clothlabel({brand:'MARQUE', size:'M', fake:false}) : étiquette de marque tissée noire (texte blanc) cousue au-dessus d'une étiquette blanche (taille, matière, symboles d'entretien).
// fake:true → texte flou/de travers, coutures irrégulières (pour comparer). redtab({text:'®'}) : onglet rouge plié (style poche arrière de jean), texte générique.
function wovenTex(o = {}) {
  const W = 520, H = 200, cv = newCanvas(W, H), c = cv.getContext('2d'); c.fillStyle = '#121216'; c.fillRect(0, 0, W, H);
  c.globalAlpha = .18; c.fillStyle = '#ffffff'; for (let y = 0; y < H; y += 4) c.fillRect(0, y, W, 1); c.globalAlpha = 1;
  c.save(); c.translate(W / 2, H / 2 + 4); if (o.fake) { c.rotate(-.06); c.filter = 'blur(2.2px)'; }
  c.fillStyle = '#F4F1EA'; c.font = FONT(900, o.fake ? 84 : 78); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(o.brand || 'MARQUE', 0, 0); c.restore();
  c.strokeStyle = o.fake ? '#8a8a92' : '#d9d4c8'; c.lineWidth = 4; c.setLineDash(o.fake ? [9, 4, 17, 6] : [10, 7]); c.strokeRect(12, 12, W - 24, H - 24);
  return canvasTex(cv, 8);
}
function careTex(o = {}) {
  const W = 440, H = 560, cv = newCanvas(W, H), c = cv.getContext('2d'); c.fillStyle = '#F7F4EC'; c.fillRect(0, 0, W, H);
  c.save(); if (o.fake) { c.translate(10, 0); c.rotate(.035); c.filter = 'blur(1.6px)'; }
  c.fillStyle = '#0B0B0E'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = FONT(900, 120); c.fillText(o.size || 'M', W / 2, 120);
  c.font = FONT(800, 30); c.fillStyle = '#2a2a31'; (o.lines || ['100 % COTON', 'RÉF. 000-000', 'FABRIQUÉ EN ···']).forEach((s, i) => c.fillText(s, W / 2, 238 + i * 48));
  // symboles d'entretien (génériques) : cuve, triangle barré, fer, cercle, carré
  const y = 440, xs = [70, 145, 220, 295, 370]; c.strokeStyle = '#0B0B0E'; c.lineWidth = 5;
  c.beginPath(); c.moveTo(xs[0] - 28, y - 18); c.lineTo(xs[0] - 22, y + 20); c.lineTo(xs[0] + 22, y + 20); c.lineTo(xs[0] + 28, y - 18); c.stroke(); c.font = FONT(800, 22); c.fillStyle = '#0B0B0E'; c.fillText('30', xs[0], y + 4);
  c.beginPath(); c.moveTo(xs[1], y - 22); c.lineTo(xs[1] + 26, y + 20); c.lineTo(xs[1] - 26, y + 20); c.closePath(); c.stroke(); c.beginPath(); c.moveTo(xs[1] - 26, y - 22); c.lineTo(xs[1] + 26, y + 22); c.moveTo(xs[1] + 26, y - 22); c.lineTo(xs[1] - 26, y + 22); c.stroke();
  c.beginPath(); c.moveTo(xs[2] - 26, y + 16); c.lineTo(xs[2] + 26, y + 16); c.lineTo(xs[2] + 18, y - 12); c.lineTo(xs[2] - 14, y - 12); c.quadraticCurveTo(xs[2] - 26, y - 4, xs[2] - 26, y + 16); c.stroke(); c.beginPath(); c.arc(xs[2], y + 4, 4, 0, 7); c.fill();
  c.beginPath(); c.arc(xs[3], y, 22, 0, 7); c.stroke(); c.fillText('P', xs[3], y + 2);
  c.strokeRect(xs[4] - 22, y - 22, 44, 44); c.beginPath(); c.arc(xs[4], y, 15, 0, 7); c.stroke();
  c.restore(); return canvasTex(cv, 8);
}
export function clothlabel(o = {}) {
  const g = new THREE.Group(); const fab = T('#2a2a30', { steps: [.5, .8, .95, 1] });
  // fond tissu (col / doublure) sur lequel les étiquettes sont cousues
  mesh(g, RBox(.62, .56, .02, .03, 3), fab, { p: [0, -.04, -.03], ol: 1.1 });
  const lab = (w, h, tex, y, z, rz = 0) => { const s = new THREE.Group(); mesh(s, RBox(w, h, .008, .006, 2), T('#efe9dc', { steps: [.55, .8, .95, 1] }), { ol: 1.2 });
    const f = new THREE.Mesh(new THREE.PlaneGeometry(w * .98, h * .98), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); f.position.z = .0055; s.add(f); s.position.set(0, y, z); s.rotation.z = rz; g.add(s); return s; };
  lab(.3, .38, careTex(o), -.12, 0, o.fake ? .05 : 0); lab(.44, .17, wovenTex(o), .17, .012, o.fake ? -.04 : 0);
  return g;
}
export function redtab(o = {}) {
  const g = new THREE.Group(); mesh(g, RBox(.7, .5, .03, .03, 3), T('#2c3448'), { p: [0, 0, -.03], ol: 1.1 }); // denim
  for (let i = 0; i < 2; i++) mesh(g, RBox(.66, .008, .006, .002, 1), T(PAL.orange), { p: [0, .2 - i * .03, .0], cast: false }); // surpiqûres
  const cv = newCanvas(300, 140), c = cv.getContext('2d'); c.fillStyle = '#C8102E'; c.fillRect(0, 0, 300, 140); c.fillStyle = '#ffffff'; c.font = FONT(900, 86); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(o.text || '®', 150, 74);
  const tb = new THREE.Group(); mesh(tb, RBox(.2, .1, .03, .012, 2), T('#C8102E'), { ol: 1.3 }); const f = new THREE.Mesh(new THREE.PlaneGeometry(.19, .09), new THREE.MeshBasicMaterial({ map: canvasTex(cv, 8), toneMapped: false })); f.position.z = .0165; tb.add(f);
  tb.position.set(-.25, -.02, .02); g.add(tb); return g;
}
