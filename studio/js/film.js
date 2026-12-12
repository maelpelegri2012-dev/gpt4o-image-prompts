// Lecteur « court-métrage 2,5D » : images de personnages 3D semi-réalistes (générées en local), mises en relief par carte de
// profondeur (Depth-Anything), caméra de cinéma (travellings, orbites, secousses), respiration des personnages, poussières,
// lumière, fondus enchaînés, changement d'expression (fondu entre deux images cadrées pareil), carte 3D du trajet,
// sous-titres mot à mot avec mots-clés, horodatages, citation, pastille « Reconstitution ».
// Rendu pur en fonction du temps : frameAt(t), pngAt(t), coverAt(t), timeline() — compatible render.cjs / snap.cjs / sfx_story.py.
import { THREE, W, H, clamp, lerp, smooth, ease, pop, hash, DEG, loadFonts, FONT, rrect } from './core.js';

const q = new URLSearchParams(location.search); const VID = q.get('v') || 'h01'; const RS = +(q.get('rs') || 1); const FPS = 30;
await loadFonts();
for (const [n, u, d] of [['Instrument Serif', '/fonts/InstrumentSerif-Italic.woff2', { style: 'italic', weight: '400' }], ['InterV', '/fonts/Inter-var.woff2', { weight: '100 900' }]]) {
  try { const f = new FontFace(n, `url(${u})`, d); await f.load(); document.fonts.add(f); } catch (e) { console.warn('police', n, e); }
}
const SERIF = s => `italic 400 ${s}px "Instrument Serif",Georgia,serif`;
const FM = (await import(`/videos/${VID}/film.js`)).default; const TOTAL = FM.total;
const VOICE = FM.voice ? await (async () => { try { const r = await fetch(`/videos/${VID}/build/voice.json`); return r.ok ? await r.json() : null; } catch (e) { return null; } })() : null;
const ACC = FM.accent || '#ffc65c', HOT = FM.hot || '#ff5a4a';
const MAP = FM.mapData ? await (await fetch(`/videos/${VID}/${FM.mapData}`)).json() : null;

// ---------------- rendu 3D ----------------
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: false });
renderer.setPixelRatio(1); renderer.setSize(Math.round(W * RS), Math.round(H * RS)); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.setClearColor('#07080a');
const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(30, W / H, .05, 400);
const comp = document.createElement('canvas'); comp.width = W; comp.height = H; const cx = comp.getContext('2d'); document.body.appendChild(comp);
const tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H; const tx = tmp.getContext('2d');

const PH = 10;                                   // hauteur d'une image en unités monde
const loader = new THREE.TextureLoader();
const loadTex = url => new Promise((res, rej) => loader.load(url, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; res(t); }, undefined, () => rej(new Error('image introuvable ' + url))));
const loadImg = url => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('image introuvable ' + url)); im.src = url; });
const sstep = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const ASSETS = {};
async function buildAsset(name, a) {
  const base = `/videos/${VID}/img/${a.src || name}`;
  const [tex, dImg] = await Promise.all([loadTex(base + '.jpg'), loadImg(base + '_depth.png')]);
  const asp = tex.image.width / tex.image.height, w = PH * asp;
  const sx = a.seg || 240, sy = Math.max(2, Math.round(sx / asp)); const geo = new THREE.PlaneGeometry(w, PH, sx, sy);
  const cv = document.createElement('canvas'); cv.width = sx + 1; cv.height = sy + 1; const c = cv.getContext('2d'); c.drawImage(dImg, 0, 0, sx + 1, sy + 1); const dd = c.getImageData(0, 0, sx + 1, sy + 1).data;
  const pos = geo.attributes.position, D = new Float32Array(pos.count), Y0 = new Float32Array(pos.count), relief = (a.relief ?? .5) * 3.2;
  for (let i = 0; i < pos.count; i++) { const ix = i % (sx + 1), iy = Math.floor(i / (sx + 1)); const d = dd[(iy * (sx + 1) + ix) * 4] / 255; D[i] = d; Y0[i] = pos.getY(i); pos.setZ(i, d * relief); }
  pos.needsUpdate = true;
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); const g = new THREE.Group(); g.add(m); g.visible = false; scene.add(g);
  ASSETS[name] = { name, g, m, asp, w, D, Y0, breath: a.breath || 0, period: a.period || 3.8, thr: a.thr ?? .55, lastB: 1e9 };
}
await Promise.all(Object.entries(FM.assets || {}).map(([n, a]) => buildAsset(n, a)));
function breathe(A, t) {                         // les personnages (zone proche) respirent : légère montée des épaules / poitrine
  if (!A.breath) return; const b = A.breath * Math.sin(2 * Math.PI * t / A.period); if (Math.abs(b - A.lastB) < 2e-6) return; A.lastB = b;
  const pos = A.m.geometry.attributes.position, yb = -PH / 2;
  for (let i = 0; i < pos.count; i++) { const k = sstep(A.thr, A.thr + .2, A.D[i]); pos.setY(i, A.Y0[i] + b * k * (A.Y0[i] - yb)); }
  pos.needsUpdate = true;
}

// ---------------- carte 3D (plan texturé par un canvas redessiné à chaque image) ----------------
const [CW, CH] = (MAP && MAP.canvas) || [1800, 1400];   // texture de la carte (100 px = 1 unité 3D) ; verticale en 9:16 pour remplir l'écran
const mapCv = document.createElement('canvas'); mapCv.width = CW; mapCv.height = CH; const mx = mapCv.getContext('2d');
const mapTex = new THREE.CanvasTexture(mapCv); mapTex.colorSpace = THREE.SRGBColorSpace; mapTex.anisotropy = 8;
const mapScene = new THREE.Scene(); const MW = CW / 100, MH = CH / 100;
const mapMesh = new THREE.Mesh(new THREE.PlaneGeometry(MW, MH), new THREE.MeshBasicMaterial({ map: mapTex, toneMapped: false })); mapScene.add(mapMesh);
function proj(lon, lat) {                        // équirectangulaire corrigée (cos lat0), cadrée sur MAP.bounds
  const [l0, a0, l1, a1] = MAP.bounds, c = Math.cos((MAP.lat0 ?? (a0 + a1) / 2) * DEG); const sx = (l1 - l0) * c, sy = a1 - a0; const k = Math.min((CW - 200) / sx, (CH - 200) / sy);
  return [100 + (lon - l0) * c * k + (CW - 200 - sx * k) / 2, 100 + (a1 - lat) * k + (CH - 200 - sy * k) / 2];
}
function poly(pts, close) { pts.forEach(([lo, la], i) => { const [x, y] = proj(lo, la); i ? mx.lineTo(x, y) : mx.moveTo(x, y); }); if (close) mx.closePath(); }
const mapProg = (s, lt) => lerp(s.p0 ?? 0, s.p1 ?? 1, smooth(clamp(lt / (s.draw || (s.t1 - s.t0) * .7))));
function mapLtAt(s, target) {                    // instant (relatif au plan) où le trait atteint la fraction « target » du trajet
  let lo = 0, hi = s.draw || (s.t1 - s.t0) * .7; if (mapProg(s, 0) >= target) return 0;
  for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (mapProg(s, m) < target) lo = m; else hi = m; } return hi;
}
function drawMapCanvas(s, prog, lt) {
  mx.fillStyle = '#0b1016'; mx.fillRect(0, 0, CW, CH);
  mx.strokeStyle = 'rgba(140,170,200,.07)'; mx.lineWidth = 2; for (let i = 0; i <= CW / 100; i++) { mx.beginPath(); mx.moveTo(i * 100, 0); mx.lineTo(i * 100, CH); mx.stroke(); } for (let i = 0; i <= CH / 100; i++) { mx.beginPath(); mx.moveTo(0, i * 100); mx.lineTo(CW, i * 100); mx.stroke(); }
  for (const p of MAP.land || []) { mx.beginPath(); poly(p, true); mx.fillStyle = '#1a222c'; mx.fill(); }
  for (const p of MAP.lakes || []) { mx.beginPath(); poly(p, true); mx.fillStyle = '#0b1016'; mx.fill(); }
  mx.lineJoin = 'round'; for (const p of MAP.lines || []) { mx.beginPath(); poly(p, false); mx.strokeStyle = 'rgba(190,210,230,.28)'; mx.lineWidth = 2.5; mx.stroke(); }
  for (const L of MAP.names || []) { const [x, y] = proj(L[0], L[1]); mx.font = `700 ${s.nameSize || MAP.nameSize || 30}px "InterV",sans-serif`; mx.fillStyle = 'rgba(200,215,230,.30)'; mx.textAlign = 'center'; mx.letterSpacing = '6px'; mx.fillText(L[2], x, y); mx.letterSpacing = '0px'; }
  // trajet : longueur cumulée, dessin progressif
  const R = s.route.map(([lo, la]) => proj(lo, la)); const seg = []; let tot = 0; for (let i = 1; i < R.length; i++) { const d = Math.hypot(R[i][0] - R[i - 1][0], R[i][1] - R[i - 1][1]); seg.push(d); tot += d; }
  let rem = prog * tot; mx.beginPath(); mx.moveTo(...R[0]); let head = R[0], ang = 0;
  for (let i = 1; i < R.length && rem > 0; i++) { const k = Math.min(1, rem / seg[i - 1]); head = [lerp(R[i - 1][0], R[i][0], k), lerp(R[i - 1][1], R[i][1], k)]; ang = Math.atan2(R[i][1] - R[i - 1][1], R[i][0] - R[i - 1][0]); mx.lineTo(...head); rem -= seg[i - 1]; }
  mx.strokeStyle = HOT; mx.lineWidth = 9; mx.lineCap = 'round'; mx.shadowColor = HOT; mx.shadowBlur = 22; mx.stroke(); mx.shadowBlur = 0;
  // pointillés vers la cible (Washington)
  if (s.dash && prog >= 1) { const k = clamp((lt - (s.dashAt ?? 0)) / .8); const [a, b] = s.dash.map(([lo, la]) => proj(lo, la)); mx.setLineDash([18, 16]); mx.strokeStyle = 'rgba(255,255,255,.85)'; mx.lineWidth = 6; mx.beginPath(); mx.moveTo(...a); mx.lineTo(lerp(a[0], b[0], ease(k)), lerp(a[1], b[1], ease(k))); mx.stroke(); mx.setLineDash([]); }
  for (const L of s.labels || []) {
    if (L.at !== undefined && prog < L.at - 1e-4) continue; const [x, y] = proj(L.lon, L.lat);
    const age = clamp((lt - (L.after ?? mapLtAt(s, L.at ?? 0))) / .35) * (L.until !== undefined ? 1 - clamp((lt - L.until) / .35) : 1);   // apparition quand le trait arrive, disparition après « until »
    if (L.after !== undefined && lt < L.after) continue; if (age <= 0) continue;
    mx.save(); mx.globalAlpha = age; mx.fillStyle = L.hot ? HOT : '#fff'; mx.beginPath(); mx.arc(x, y, L.hot ? 16 : 12, 0, 7); mx.fill();
    if (L.hot) { mx.strokeStyle = HOT; mx.lineWidth = 4; mx.globalAlpha = age * (1 - ((lt * 1.2) % 1)); mx.beginPath(); mx.arc(x, y, 16 + ((lt * 1.2) % 1) * 46, 0, 7); mx.stroke(); mx.globalAlpha = age; }
    const ls = s.labelSize || 62; mx.font = `800 ${ls}px "InterV",sans-serif`; mx.textAlign = L.align || 'left'; mx.textBaseline = 'middle'; const ox = (L.align === 'right' ? -1 : 1) * 30;
    mx.lineWidth = 10; mx.strokeStyle = '#0b1016'; mx.strokeText(L.txt, x + ox, y + (L.dy || 0)); mx.fillStyle = '#fff'; mx.fillText(L.txt, x + ox, y + (L.dy || 0));
    if (L.sub) { mx.font = `800 ${Math.round(ls * .74)}px "InterV",sans-serif`; mx.fillStyle = L.hot ? HOT : ACC; mx.strokeText(L.sub, x + ox, y + (L.dy || 0) + ls); mx.fillText(L.sub, x + ox, y + (L.dy || 0) + ls); }
    mx.restore();
  }
  if (prog > 0 && prog < 1) { mx.save(); mx.translate(...head); mx.rotate(ang); mx.fillStyle = '#fff'; mx.beginPath(); mx.moveTo(26, 0); mx.lineTo(-14, -16); mx.lineTo(-6, 0); mx.lineTo(-14, 16); mx.closePath(); mx.fill(); mx.restore(); }
  mapTex.needsUpdate = true;
}
function renderMap(s, t) {
  const lt = t - s.t0, u = clamp(lt / (s.t1 - s.t0)); const prog = mapProg(s, lt);
  drawMapCanvas(s, prog, lt); const ll = o => o && o.lon !== undefined ? (([px, py]) => ({ ...o, x: px / CW, y: py / CH }))(proj(o.lon, o.lat)) : o;   // cadrage possible en lon/lat
  const f = mixF(ll(s.from) || { x: .5, y: .5, z: 1, rx: 40 }, ll(s.to || s.from) || { x: .5, y: .5, z: 1.15, rx: 40 }, (EASE[s.ease || 'smooth'] || smooth)(u));
  const tx_ = (f.x - .5) * MW, ty = (.5 - f.y) * MH, d = (s.dist || 34) / (f.z || 1), rx = (f.rx || 0) * DEG, ry = (f.ry || 0) * DEG;
  cam.fov = 34; cam.aspect = W / H; cam.position.set(tx_ + Math.sin(ry) * d * Math.cos(rx), ty - Math.sin(rx) * d, Math.cos(ry) * Math.cos(rx) * d); cam.up.set(0, 1, 0); cam.lookAt(tx_, ty, 0); if (f.roll) cam.rotateZ(f.roll * DEG); cam.updateProjectionMatrix();
  renderer.render(mapScene, cam);
}

// ---------------- plans ----------------
const SHOTS = (FM.shots || []).slice().sort((a, b) => a.t0 - b.t0);
SHOTS.forEach((s, i) => { s.t1 = s.t1 ?? (SHOTS[i + 1] ? SHOTS[i + 1].t0 : TOTAL); s.i = i; });
let OVR = null;
const shotAt = t => { if (OVR) return OVR; let s = SHOTS[0]; for (const x of SHOTS) { if (x.t0 <= t) s = x; else break; } return s; };
const EASE = { lin: u => u, smooth, out: ease, io: u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2, expo: u => u >= 1 ? 1 : 1 - Math.pow(2, -10 * u) };
function frameCam(A, f, fov) {                   // x,y = centre visé (fraction de l'image), z = zoom (1 = l'image couvre l'écran), rx/ry = orbite (degrés)
  const visH = A.asp >= W / H ? PH : (PH * A.asp) / (W / H); const d = (visH / 2) / Math.tan(fov * DEG / 2) / (f.z || 1);
  const tx_ = (f.x - .5) * A.w, ty = (.5 - f.y) * PH, ry = (f.ry || 0) * DEG, rx = (f.rx || 0) * DEG;
  return { p: [tx_ + Math.sin(ry) * d * Math.cos(rx), ty + Math.sin(rx) * d, Math.cos(ry) * Math.cos(rx) * d + (f.dz || 0)], l: [tx_, ty, 0], roll: (f.roll || 0) * DEG };
}
const mixF = (a, b, k) => { const o = {}; for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) o[key] = lerp(a[key] ?? (key === 'z' ? 1 : 0), b[key] ?? a[key] ?? 0, k); return o; };
function renderAsset(name, f, fov) {
  for (const A of Object.values(ASSETS)) A.g.visible = false; const A = ASSETS[name]; if (!A) throw new Error('image inconnue : ' + name); A.g.visible = true;
  const c = frameCam(A, f, fov); cam.fov = fov; cam.aspect = W / H; cam.position.set(...c.p); cam.up.set(0, 1, 0); cam.lookAt(...c.l); if (c.roll) cam.rotateZ(c.roll); cam.updateProjectionMatrix();
  renderer.render(scene, cam);
}
const gradeOf = s => { const g = { ...(FM.grade || {}), ...(s.grade || {}) }; return `saturate(${g.sat ?? 1}) contrast(${g.con ?? 1}) brightness(${g.bri ?? 1}) sepia(${g.warm ?? 0}) hue-rotate(${g.hue ?? 0}deg)`; };

// poussières dans la lumière (déterministes)
function dust(t, n, a = 1) {
  cx.save(); cx.globalCompositeOperation = 'screen';
  for (let i = 0; i < n; i++) {
    const sp = .006 + hash(i * 1.7) * .02, x = ((hash(i * 3.1) + t * sp * (hash(i * 9.2) - .3)) % 1 + 1) % 1 * W, y = ((hash(i * 5.3) - t * sp * .7 + Math.sin(t * .5 + i) * .01) % 1 + 1) % 1 * H;
    const r = 1.5 + hash(i * 7.7) * 4.5, al = (.25 + .5 * hash(i * 2.2)) * (.6 + .4 * Math.sin(t * (1 + hash(i)) * 2 + i)) * a;
    const g = cx.createRadialGradient(x, y, 0, x, y, r * 2.2); g.addColorStop(0, `rgba(255,236,200,${al})`); g.addColorStop(1, 'rgba(255,236,200,0)'); cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, r * 2.2, 0, 7); cx.fill();
  }
  cx.restore();
}
function light(L, t, a = 1) {                    // halo de lumière qui respire (soleil par le hublot, néon…)
  const fl = 1 + (L.flick || 0) * (Math.sin(t * 13.1) * .5 + Math.sin(t * 7.3) * .5); cx.save(); cx.globalCompositeOperation = 'screen';
  const g = cx.createRadialGradient(L.x * W, L.y * H, 0, L.x * W, L.y * H, (L.r || .6) * H); g.addColorStop(0, `rgba(${L.c || '255,205,150'},${(L.a ?? .3) * fl * a})`); g.addColorStop(1, `rgba(${L.c || '255,205,150'},0)`);
  cx.fillStyle = g; cx.fillRect(0, 0, W, H); cx.restore();
}
function drawShot(s, t, alpha) {
  const lt = t - s.t0, u = clamp(lt / Math.max(1e-6, s.t1 - s.t0));
  // secousses : bruit permanent + à-coups (jolts) avec roulis
  let sh = s.shake ?? .25, roll = 0, zoom = 1;
  for (const j of s.jolts || []) { const d = t - j.t; if (d >= 0 && d < (j.d || .9)) { const e = Math.pow(1 - d / (j.d || .9), 2); sh += (j.a ?? 6) * e; roll += (j.roll ?? 3) * e * Math.sin(d * 20); zoom *= 1 + (j.z ?? .06) * e; } }
  const sx = (Math.sin(t * 31.3) + Math.sin(t * 17.7) * .6) * sh * 2.2, sy = (Math.cos(t * 27.1) + Math.sin(t * 13.9) * .5) * sh * 2.2;
  if (s.kind === 'map') renderMap(s, t);
  else if (s.kind !== 'black') {
    const k = (EASE[s.ease || 'smooth'] || smooth)(u); const f = mixF(s.from || { x: .5, y: .5, z: 1.1 }, s.to || s.from || { x: .5, y: .5, z: 1.18 }, k); if (roll) f.roll = (f.roll || 0) + roll;
    breathe(ASSETS[s.a], t); renderAsset(s.a, f, s.fov || 30);
  }
  cx.save(); cx.globalAlpha = alpha;
  if (s.kind === 'black') { cx.fillStyle = '#000'; cx.fillRect(0, 0, W, H); cx.restore(); return; }
  cx.translate(W / 2 + sx, H / 2 + sy); cx.scale(zoom, zoom); cx.translate(-W / 2, -H / 2);
  cx.filter = gradeOf(s);
  const wi = t - s.t0; if (s.in === 'whip' && wi < .16 && alpha === 1) { const p = 1 - wi / .16, dx = (s.dir || 1) * p * p * W * .9; cx.globalAlpha = .28 * alpha; for (let j = 0; j < 6; j++) cx.drawImage(renderer.domElement, dx + j * 34 * (s.dir || 1) * p, 0, W, H); cx.globalAlpha = alpha; cx.drawImage(renderer.domElement, dx, 0, W, H); }
  else cx.drawImage(renderer.domElement, 0, 0, W, H);
  // changement d'expression : seconde image cadrée pareil, en fondu
  if (s.mix && s.kind !== 'map') {
    const m = s.mix, mk = smooth(clamp((lt - m.t) / (m.d || .5)));
    if (mk > 0) { const k = (EASE[s.ease || 'smooth'] || smooth)(u); const f = mixF(s.from || { x: .5, y: .5, z: 1.1 }, s.to || s.from || { x: .5, y: .5, z: 1.18 }, k); if (roll) f.roll = (f.roll || 0) + roll; breathe(ASSETS[m.a], t); renderAsset(m.a, f, s.fov || 30); cx.globalAlpha = alpha * mk; cx.drawImage(renderer.domElement, 0, 0, W, H); cx.globalAlpha = alpha; }
  }
  cx.filter = 'none';
  if (s.plane) planeSprite(s.plane, t, alpha);
  if (s.porthole) porthole(s.porthole, t, alpha);
  if (s.light) light(s.light, t, alpha);
  if (s.dust) dust(t, Math.round(s.dust * 70), alpha);
  if (s.tint) { cx.globalCompositeOperation = 'soft-light'; cx.fillStyle = s.tint; cx.fillRect(0, 0, W, H); cx.globalCompositeOperation = 'source-over'; }
  cx.restore();
}

// hublot vu de l'intérieur (plan subjectif) : paroi de cabine en plastique clair percée d'une ouverture ovale ; la vue (l'image du plan) bouge derrière, le hublot reste fixe
// options : x, y (centre, fraction écran), w, h (taille de l'ouverture, fraction de la largeur / hauteur), r (arrondi 0–.5), shade (store baissé, fraction de la hauteur), dim (assombrit la paroi), c (couleur de la paroi)
function porthole(p, t, alpha) {
  const cx0 = (p.x ?? .5) * W, cy0 = (p.y ?? .45) * H, pw = (p.w ?? .62) * W, ph = (p.h ?? .46) * H, rr = Math.min(pw, ph) * (p.r ?? .46);
  const rrect = (k, ox = 0, oy = 0) => { const w = pw * k, h = ph * k, r = rr * k, x = cx0 - w / 2 + ox, y = cy0 - h / 2 + oy; cx.moveTo(x + r, y); cx.arcTo(x + w, y, x + w, y + h, r); cx.arcTo(x + w, y + h, x, y + h, r); cx.arcTo(x, y + h, x, y, r); cx.arcTo(x, y, x + w, y, r); cx.closePath(); };
  cx.save(); cx.globalAlpha = alpha;
  // reflet sur la vitre
  cx.save(); cx.beginPath(); rrect(1); cx.clip();
  const gl = cx.createLinearGradient(cx0 - pw / 2, cy0 - ph / 2, cx0 + pw / 2, cy0 + ph / 2); gl.addColorStop(0, 'rgba(255,255,255,.10)'); gl.addColorStop(.45, 'rgba(255,255,255,0)'); gl.addColorStop(.62, 'rgba(255,255,255,.05)'); gl.addColorStop(1, 'rgba(255,255,255,0)'); cx.fillStyle = gl; cx.fillRect(0, 0, W, H);
  if (p.shade) { const sh = ph * p.shade; const gs = cx.createLinearGradient(0, cy0 - ph / 2, 0, cy0 - ph / 2 + sh); gs.addColorStop(0, '#cfccc4'); gs.addColorStop(1, '#e8e5de'); cx.fillStyle = gs; cx.fillRect(0, 0, W, cy0 - ph / 2 + sh); cx.fillStyle = 'rgba(0,0,0,.28)'; cx.fillRect(0, cy0 - ph / 2 + sh, W, 5); cx.fillStyle = '#9d9a93'; cx.fillRect(cx0 - 38, cy0 - ph / 2 + sh - 16, 76, 10); }
  // ombre intérieure au bord de l'ouverture
  cx.lineWidth = 46; cx.strokeStyle = 'rgba(0,0,0,.30)'; cx.filter = 'blur(14px)'; cx.beginPath(); rrect(1.02); cx.stroke(); cx.filter = 'none';
  cx.restore();
  // paroi (tout l'écran sauf l'ouverture), plus claire près du hublot
  const wall = cx.createRadialGradient(cx0, cy0, Math.min(pw, ph) * .4, cx0, cy0, Math.max(W, H) * .75); wall.addColorStop(0, p.c || '#ebe8e2'); wall.addColorStop(.55, '#cbc8c1'); wall.addColorStop(1, '#8e8c87');
  cx.beginPath(); cx.rect(0, 0, W, H); rrect(1.24); cx.fillStyle = wall; cx.fill('evenodd');
  // embrasure (creux entre la paroi et la vitre) : dégradé, plus sombre en bas
  cx.beginPath(); rrect(1.24); rrect(1); const em = cx.createLinearGradient(0, cy0 - ph * .62, 0, cy0 + ph * .62); em.addColorStop(0, '#f4f2ee'); em.addColorStop(.5, '#d8d5ce'); em.addColorStop(1, '#a9a69f'); cx.fillStyle = em; cx.fill('evenodd');
  cx.save(); cx.beginPath(); rrect(1.24); rrect(1); cx.clip('evenodd'); cx.lineWidth = 40; cx.strokeStyle = 'rgba(0,0,0,.22)'; cx.filter = 'blur(12px)'; cx.beginPath(); rrect(1.27, 0, 10); cx.stroke(); cx.filter = 'none'; cx.restore();   // ombre portée de la paroi dans l'embrasure
  cx.lineWidth = 2; cx.strokeStyle = 'rgba(255,255,255,.22)'; cx.beginPath(); rrect(.94); cx.stroke();   // bord de la vitre intérieure (double vitrage)
  cx.lineWidth = 3; cx.strokeStyle = 'rgba(60,58,54,.55)'; cx.beginPath(); rrect(1.24); cx.stroke();
  cx.lineWidth = 5; cx.strokeStyle = 'rgba(40,40,40,.75)'; cx.beginPath(); rrect(1.005); cx.stroke();
  cx.lineWidth = 2; cx.strokeStyle = 'rgba(255,255,255,.7)'; cx.beginPath(); rrect(1.26, 0, -2); cx.stroke();
  if (p.dim) { cx.beginPath(); cx.rect(0, 0, W, H); rrect(1); cx.fillStyle = `rgba(10,12,18,${p.dim})`; cx.fill('evenodd'); }
  cx.restore();
}

// petit avion de ligne vu de loin (silhouette sombre) qui traverse le plan de (x0,y0) à (x1,y1) entre t0 et t1 (temps absolus, pixels écran)
function planeSprite(p, t, alpha) {
  const k = (t - p.t0) / (p.t1 - p.t0); if (k < 0 || k > 1.03) return;
  const dx = p.x1 - p.x0, dy = p.y1 - p.y0, dir = dx < 0 ? -1 : 1, th = dir * Math.atan2(dy, Math.abs(dx)) + (p.tilt || 0), L = p.size || 90;
  const shape = () => {
    cx.beginPath(); cx.moveTo(50, 0); cx.quadraticCurveTo(48, -5, 38, -6); cx.lineTo(-40, -6); cx.lineTo(-50, -4); cx.lineTo(-50, 2); cx.lineTo(-40, 5); cx.lineTo(38, 5); cx.quadraticCurveTo(48, 4, 50, 0);   // fuselage
    cx.moveTo(-36, -6); cx.lineTo(-47, -25); cx.lineTo(-52, -25); cx.lineTo(-50, -4);       // dérive
    cx.moveTo(8, 2); cx.lineTo(-14, 27); cx.lineTo(-20, 27); cx.lineTo(-8, 2);              // aile proche
    cx.moveTo(10, -3); cx.lineTo(-6, -15); cx.lineTo(-10, -15); cx.lineTo(-4, -3);         // aile lointaine
    cx.moveTo(-40, -1); cx.lineTo(-50, 9); cx.lineTo(-53, 9); cx.lineTo(-47, -1);          // empennage
    cx.moveTo(9.5, 11); cx.ellipse(2, 11, 7.5, 3.4, 0, 0, 7);                                // réacteur
  };
  for (let g = 3; g >= 0; g--) {                // traînée de mouvement (3 fantômes) puis l'avion : silhouette claire cernée de sombre
    const e = Math.max(0, k - g * .014); cx.save(); cx.translate(p.x0 + dx * e, p.y0 + dy * e); cx.rotate(th); cx.scale(dir * L / 100, L / 100);
    cx.globalAlpha = alpha * (p.a ?? .95) * (g ? .16 : 1); cx.lineJoin = 'round';
    shape(); if (!g) { cx.strokeStyle = p.edge || 'rgba(15,17,20,.9)'; cx.lineWidth = 3.2; cx.stroke(); } cx.fillStyle = p.c || '#d3d8de'; cx.fill('nonzero');
    if (!g) { cx.save(); cx.clip(); cx.fillStyle = 'rgba(40,46,56,.45)'; cx.fillRect(-60, 1, 120, 40); cx.restore(); }   // dessous à l'ombre
    cx.restore();
  }
}

// ---------------- 2D : grain, sous-titres, textes ----------------
const grain = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const im = g.createImageData(256, 256); for (let i = 0; i < 256 * 256; i++) { const v = 128 + (hash(i * .7311) - .5) * 255; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; } g.putImageData(im, 0, 0); return c; })();
const norm = w => w.toLowerCase().replace(/[«»"“”.,:;!?…()\u00a0]/g, '').replace(/’/g, "'").trim();
const KEYS = new Set((FM.keys || []).map(norm)), HOTK = new Set((FM.hotKeys || []).map(norm));
const chunksOf = ws => { const out = []; let cur = []; ws.forEach((w, i) => { cur.push(w); const end = /[.:;!?»…]$/.test(w.w) || cur.length >= 3 || (cur.length >= 2 && cur.reduce((a, x) => a + x.w.length, 0) > 15); if (end || i === ws.length - 1) { out.push(cur); cur = []; } }); return out; };
const SUBS = VOICE ? VOICE.segs.map((s, i) => { const ws = (s.words || []).filter(w => norm(w.w)); return { i, ws, ch: chunksOf(ws), a: s.start, b: s.start + s.dur }; }) : [];
function drawSubs(t) {
  if (!SUBS.length) return; for (const [a, b] of FM.hideSubs || []) if (t >= a && t < b) return;
  const si = SUBS.findIndex((s, i) => t >= s.a - .05 && t < (SUBS[i + 1] ? SUBS[i + 1].a - .05 : TOTAL)); if (si < 0) return; const S = SUBS[si]; if (!S.ws.length || t > S.b + .45) return;
  let cur = S.ch[0]; for (const cc of S.ch) if (t >= cc[0].a - .02) cur = cc;
  const size = FM.subSize || 84; cx.font = FONT(900, size); const sp = size * .3; const lab = cur.map(w => FM.subUpper ? w.w.toUpperCase() : w.w); const ww = lab.map(s => cx.measureText(s).width); const tot = ww.reduce((a, b) => a + b, 0) + sp * (cur.length - 1); const scale = Math.min(1, 960 / tot);
  const age = clamp((t - cur[0].a) / .14), pops = .9 + .1 * pop(age);
  cx.save(); cx.translate(W / 2, FM.subY || 1390); cx.scale(scale * pops, scale * pops); let x = -tot / 2; cx.textBaseline = 'middle'; cx.lineJoin = 'round'; cx.textAlign = 'center';
  cur.forEach((w, i) => {
    const on = t >= w.a && t < w.b + .05; const nw = norm(w.w); const col = HOTK.has(nw) ? HOT : KEYS.has(nw) ? ACC : '#fff';
    // l'effet « pop » reste petit pour ne pas manger l'espace entre les mots
    const wp = on ? 1 + Math.min(.08, 24 / ww[i]) * Math.sin(clamp((t - w.a) / .18) * Math.PI) : 1;
    cx.save(); cx.translate(x + ww[i] / 2, 0); cx.scale(wp, wp);
    cx.shadowColor = 'rgba(0,0,0,.55)'; cx.shadowBlur = 18; cx.lineWidth = 15; cx.strokeStyle = '#000'; cx.strokeText(lab[i], 0, 0); cx.shadowBlur = 0;
    cx.fillStyle = col; cx.globalAlpha = on || t >= w.a ? 1 : .92; cx.fillText(lab[i], 0, 0); cx.restore(); x += ww[i] + sp;
  });
  cx.restore();
}
function richCentered(lines, size, y, k, stroke = .14, font = FONT) {
  cx.save(); cx.translate(W / 2, y); cx.scale(Math.max(.01, k), Math.max(.01, k)); cx.textBaseline = 'middle'; cx.lineJoin = 'round'; cx.textAlign = 'left';
  lines.forEach((ln, i) => { const parts = ln.split('*'); cx.font = font(900, size); let w = 0; parts.forEach(pp => { w += cx.measureText(pp).width; }); const sc = Math.min(1, 980 / w); cx.save(); cx.scale(sc, sc); let x = -w / 2; const yy = (i - (lines.length - 1) / 2) * size * 1.08 / sc; parts.forEach((pp, j) => { if (stroke) { cx.lineWidth = size * stroke; cx.strokeStyle = '#000'; cx.strokeText(pp, x, yy); } cx.fillStyle = j % 2 ? ACC : '#fff'; cx.fillText(pp, x, yy); x += cx.measureText(pp).width; }); cx.restore(); });
  cx.restore();
}
function drawText(e, t) {
  const lt = t - e.t0; if (lt < 0 || t > e.t1) return; const out = 1 - clamp((t - (e.t1 - .2)) / .2);
  if (e.style === 'type') {                      // horodatage façon machine à écrire, dans un bandeau sombre
    const n = Math.min(e.txt.length, Math.floor(lt * (e.cps || 30))); const s = e.txt.slice(0, n); cx.save(); cx.globalAlpha = out; cx.font = `800 ${e.size || 40}px "InterV",sans-serif`; cx.letterSpacing = '5px';
    const full = cx.measureText(e.txt).width; const y = e.y || 250, bw = full + 96; cx.fillStyle = 'rgba(6,8,12,.62)'; rrect(cx, W / 2 - bw / 2, y - 44, bw, 88, 14); cx.fill();
    cx.fillStyle = HOT; cx.beginPath(); cx.arc(W / 2 - full / 2 - 22, y, 9, 0, 7); cx.globalAlpha = out * (.55 + .45 * Math.sin(t * 6)); cx.fill(); cx.globalAlpha = out;
    cx.fillStyle = '#fff'; cx.textAlign = 'left'; cx.textBaseline = 'middle'; cx.fillText(s, W / 2 - full / 2 + 4, y + 2);
    if (n < e.txt.length || Math.floor(lt * 2.4) % 2 === 0) { const cw = cx.measureText(s).width; cx.fillStyle = ACC; cx.fillRect(W / 2 - full / 2 + 10 + cw, y - 20, 16, 42); }
    cx.letterSpacing = '0px'; cx.restore();
  } else if (e.style === 'clock') {             // grande heure (9 h 28) + lieu
    const k = lt < .18 ? lerp(1.25, 1, ease(lt / .18)) : 1; cx.save(); cx.globalAlpha = clamp(lt / .1) * out; cx.translate(W / 2, e.y || 420); cx.scale(k, k);
    const sz = e.size || 190;
    if (e.scrim !== 0) { cx.save(); cx.scale(1, .42); const cy = sz * .3 / .42, g = cx.createRadialGradient(0, cy, 0, 0, cy, 640); g.addColorStop(0, `rgba(0,0,0,${e.scrim ?? .42})`); g.addColorStop(1, 'rgba(0,0,0,0)'); cx.fillStyle = g; cx.fillRect(-720, cy - 700, 1440, 1400); cx.restore(); }   // voile sombre doux : lisible même sur un ciel clair
    cx.font = FONT(900, sz); cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.shadowColor = 'rgba(0,0,0,.6)'; cx.shadowBlur = 30; cx.fillStyle = e.hot ? HOT : '#fff'; cx.fillText(e.txt, 0, 0); cx.shadowBlur = 0;
    if (e.cap) { cx.font = `800 ${e.capSize || 40}px "InterV",sans-serif`; cx.letterSpacing = '7px'; cx.fillStyle = e.hot ? '#fff' : ACC; cx.globalAlpha *= clamp((lt - .15) / .25); cx.shadowColor = 'rgba(0,0,0,.8)'; cx.shadowBlur = 16; cx.fillText(e.cap, 0, sz * .62); cx.shadowBlur = 0; cx.letterSpacing = '0px'; }
    cx.restore();
  } else if (e.style === 'quote') {             // citation qui s'écrit au rythme de la voix (mots de la ligne e.seg)
    const S = SUBS[e.seg]; if (!S) return; cx.save(); cx.globalAlpha = clamp(lt / .25) * out; const size = e.size || 92; cx.font = SERIF(size); cx.textAlign = 'center'; cx.textBaseline = 'middle';
    const words = S.ws.map(w => w.w.replace(/[«»]/g, '').trim()).filter(Boolean); const lines = []; let cur = '';
    words.forEach(w => { const tryL = cur ? cur + ' ' + w : w; if (cx.measureText(tryL).width > 900 && cur) { lines.push(cur); cur = w; } else cur = tryL; }); if (cur) lines.push(cur);
    let wi = 0; const y0 = (e.y || 820) - (lines.length - 1) * size * .58; cx.shadowColor = 'rgba(0,0,0,.75)'; cx.shadowBlur = 26;
    cx.fillStyle = ACC; cx.font = SERIF(size * 2.2); cx.fillText('«', W / 2 - 470, y0 - size * .9); cx.font = SERIF(size);
    lines.forEach((ln, li) => { const ws = ln.split(' '); let x = W / 2 - cx.measureText(ln).width / 2; ws.forEach(w => { const sw = S.ws.filter(z => z.w.replace(/[«»]/g, '').trim())[wi++]; const vis = sw ? clamp((t - sw.a + .05) / .18) : 1; const wd = cx.measureText(w + ' ').width; cx.globalAlpha = clamp(lt / .25) * out * (.18 + .82 * vis); cx.textAlign = 'left'; cx.fillStyle = '#fff'; cx.fillText(w, x, y0 + li * size * 1.16 + (1 - vis) * 10); x += wd; }); });
    cx.restore();
  } else if (e.style === 'label') {             // pastille discrète (ex. « RECONSTITUTION »)
    cx.save(); cx.globalAlpha = clamp(lt / .3) * out * (e.a ?? .9); cx.font = `800 ${e.size || 26}px "InterV",sans-serif`; cx.letterSpacing = '4px'; const w = cx.measureText(e.txt).width + 52;
    const x = e.x ?? 60, y = e.y ?? 120; cx.fillStyle = 'rgba(0,0,0,.45)'; rrect(cx, x, y - 26, w, 52, 26); cx.fill(); cx.strokeStyle = 'rgba(255,255,255,.35)'; cx.lineWidth = 2; rrect(cx, x, y - 26, w, 52, 26); cx.stroke();
    cx.fillStyle = 'rgba(255,255,255,.92)'; cx.textAlign = 'left'; cx.textBaseline = 'middle'; cx.fillText(e.txt, x + 26, y + 1); cx.letterSpacing = '0px'; cx.restore();
  } else if (e.style === 'small') {             // petites lignes (sources)
    cx.save(); cx.globalAlpha = clamp(lt / .3) * out; cx.font = `600 ${e.size || 28}px "InterV",sans-serif`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillStyle = 'rgba(255,255,255,.8)'; cx.shadowColor = '#000'; cx.shadowBlur = 8;
    e.txt.split('\n').forEach((l, i) => { const k = Math.min(1, 980 / cx.measureText(l).width); cx.save(); cx.translate(W / 2, (e.y || 1700) + i * (e.size || 28) * 1.4); cx.scale(k, 1); cx.fillText(l, 0, 0); cx.restore(); }); cx.restore();
  } else if (e.style === 'title') {             // gros titre centré (*mot* = couleur d'accent), sans contour (fond sombre)
    const k = lt < .3 ? lerp(1.08, 1, ease(lt / .3)) : 1; cx.save(); cx.globalAlpha = clamp(lt / .25) * out; cx.shadowColor = 'rgba(0,0,0,.7)'; cx.shadowBlur = 30; richCentered(e.txt.split('\n'), e.size || 110, e.y || 800, k, e.stroke ?? 0); cx.restore();
  } else if (e.style === 'kicker') {
    const k = pop(clamp(lt / .3)); cx.save(); cx.globalAlpha = out; cx.translate(W / 2, e.y || 300); cx.scale(k, k); cx.font = FONT(900, e.size || 44); const w = cx.measureText(e.txt).width + 70; cx.fillStyle = e.hot ? HOT : ACC; rrect(cx, -w / 2, -38, w, 76, 38); cx.fill(); cx.fillStyle = '#000'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(e.txt, 0, 3); cx.restore();
  }
}

// ---------------- image ----------------
function frame(t) {
  t = clamp(t, 0, TOTAL - .001); const s = shotAt(t); const prev = OVR ? null : SHOTS[s.i - 1];
  cx.save(); cx.clearRect(0, 0, W, H); cx.fillStyle = '#07080a'; cx.fillRect(0, 0, W, H); cx.restore();
  const fd = s.fd || .6; if (s.in === 'fade' && prev && t - s.t0 < fd) { drawShot(prev, t, 1); drawShot(s, t, smooth((t - s.t0) / fd)); } else drawShot(s, t, 1);
  // vignette + grain
  const vg = cx.createRadialGradient(W / 2, H * .46, H * .24, W / 2, H * .5, H * .78); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(0,0,0,${s.vign ?? FM.vign ?? .6})`); cx.fillStyle = vg; cx.fillRect(0, 0, W, H);
  cx.save(); cx.globalAlpha = FM.grain ?? .07; cx.globalCompositeOperation = 'overlay'; const ox = Math.floor(hash(Math.floor(t * 30) * 1.3) * 256), oy = Math.floor(hash(Math.floor(t * 30) * 2.9) * 256); cx.fillStyle = cx.createPattern(grain, 'repeat'); cx.translate(-ox, -oy); cx.fillRect(0, 0, W + 256, H + 256); cx.restore();
  for (const e of FM.texts || []) drawText(e, t);
  drawSubs(t);
  for (const f of FM.flashes || []) { const d = t - f.t; if (d >= 0 && d < (f.d || .18)) { cx.fillStyle = `rgba(${f.c || '255,255,255'},${(f.a ?? .85) * Math.pow(1 - d / (f.d || .18), 2)})`; cx.fillRect(0, 0, W, H); } }
  for (const f of FM.fades || []) if (t >= f.t0 && t <= f.t1) { cx.fillStyle = `rgba(0,0,0,${clamp(lerp(f.a0, f.a1, (t - f.t0) / Math.max(1e-6, f.t1 - f.t0)))})`; cx.fillRect(0, 0, W, H); }
}
window.frameAt = t => { frame(t); return comp.toDataURL('image/jpeg', .95).slice(23); };
window.pngAt = t => { frame(t); return comp.toDataURL('image/png').slice(22); };
function drawCover(C) {
  const g = cx.createLinearGradient(0, 0, 0, H * .6); g.addColorStop(0, 'rgba(0,0,0,.86)'); g.addColorStop(.7, 'rgba(0,0,0,.4)'); g.addColorStop(1, 'rgba(0,0,0,0)'); cx.fillStyle = g; cx.fillRect(0, 0, W, H * .6);
  let y = C.y || 300; if (C.top) { cx.save(); cx.font = `800 ${C.topSize || 46}px "InterV",sans-serif`; cx.letterSpacing = '8px'; cx.fillStyle = ACC; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(C.top, W / 2, y); cx.restore(); y += (C.topSize || 46) * .7 + (C.size || 150) * .62; }
  const tl = (C.title || '').split('\n'); richCentered(tl, C.size || 150, y + (tl.length - 1) * (C.size || 150) * .54, 1, .1); y += tl.length * (C.size || 150) * 1.08 + 16;
  if (C.sub) { cx.save(); cx.font = `italic 400 ${C.subSize || 70}px "Instrument Serif",serif`; cx.fillStyle = '#fff'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.shadowColor = '#000'; cx.shadowBlur = 16; cx.fillText(C.sub, W / 2, y); cx.restore(); }
}
window.coverAt = t => {
  const s = SUBS.splice(0); const tt = FM.texts; const C = FM.cover || {};   // une seule pastille sur la couverture (cover.label, sinon la première ; label: false = aucune)
  const lab = C.label === false ? null : C.label || ((tt || []).find(e => e.style === 'label') || {}).txt; FM.texts = lab ? [{ style: 'label', txt: lab, t0: -1, t1: 1e9 }] : [];
  if (C.a) OVR = { t0: -1e3, t1: 1e3, i: 0, a: C.a, from: C.f, to: C.f, in: 'cut', shake: 0, grade: C.grade, light: C.light, porthole: C.porthole }; frame(C.t ?? t); OVR = null; FM.texts = tt; SUBS.push(...s); if (FM.cover) drawCover(FM.cover);
  return comp.toDataURL('image/png').slice(22);
};
window.timeline = () => {
  const sfx = (FM.sfx || []).map(e => ({ t: e.t, k: e.k, v: e.v ?? 1, pan: e.pan || 0, r: e.r ?? 0 }));
  SHOTS.forEach((s, i) => { if (i && s.in === 'whip') sfx.push({ t: s.t0 - .06, k: 'whoosh', v: .5, pan: (s.dir || 1) * .3, r: 0 }); });
  sfx.sort((a, b) => a.t - b.t); return { total: TOTAL, fps: FPS, shots: SHOTS.map((s, i) => ({ id: s.id || 's' + i, t0: s.t0, t1: s.t1 })), sfx, beds: FM.beds || [], voicefx: FM.voicefx || [], mutes: FM.mutes || [] };
};
window.ready = true;
