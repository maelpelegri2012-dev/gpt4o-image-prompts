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
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(.92, .575), new THREE.MeshBasicMaterial({ map: o.screen === 'trade' ? tradeScreenTex(o) : shopScreenTex(o), toneMapped: false })); scr.position.set(0, .325, .0165); lid.add(scr);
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
