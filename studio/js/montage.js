// Lecteur « montage en relief » : photos détourées en 2,5D (sujet en relief devant son fond, parallaxe de caméra),
// montage très dynamique (zooms coups de poing, transitions éclair, flashs, tremblements, glitch, grain), textes et sous-titres.
// Rendu pur en fonction du temps : frameAt(t), pngAt(t), timeline() — compatible render.cjs / snap.cjs / sfx_story.py / assemble.sh.
import { THREE, W, H, clamp, lerp, smooth, ease, pop, hash, DEG, loadFonts, FONT, rrect } from './core.js';

const q = new URLSearchParams(location.search); const VID = q.get('v') || 'r01'; const RS = +(q.get('rs') || 1); const FPS = 30;
await loadFonts();
const MT = (await import(`/videos/${VID}/montage.js`)).default; const TOTAL = MT.total;
const VOICE = MT.voice ? await (async () => { try { const r = await fetch(`/videos/${VID}/build/voice.json`); return r.ok ? await r.json() : null; } catch (e) { return null; } })() : null;
const ACC = MT.accent || '#f2c14e', MONO = MT.mono !== false;

// ---------------- rendu 3D ----------------
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: false });
renderer.setPixelRatio(1); renderer.setSize(Math.round(W * RS), Math.round(H * RS)); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.setClearColor('#0a0a0c');
const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(32, W / H, .05, 300);
const comp = document.createElement('canvas'); comp.width = W; comp.height = H; const cx = comp.getContext('2d'); document.body.appendChild(comp);
const tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H; const tx = tmp.getContext('2d');

const PH = 10, BGZ = 5.5;                       // hauteur d'une photo en unités monde ; recul du fond derrière le sujet
const loader = new THREE.TextureLoader();
const loadTex = url => new Promise((res, rej) => loader.load(url, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; res(t); }, undefined, () => rej(new Error('image introuvable ' + url))));
const loadImg = url => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('image introuvable ' + url)); im.src = url; });
const ASSETS = {};
async function buildAsset(name, a) {
  const base = `/videos/${VID}/img/${name}`; const g = new THREE.Group(); g.visible = false; scene.add(g);
  const bgT = await loadTex(base + '_bg.jpg'); const asp = bgT.image.width / bgT.image.height; const w = PH * asp;
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(w, PH), new THREE.MeshBasicMaterial({ map: bgT, toneMapped: false })); bg.position.z = -BGZ; g.add(bg);
  const A = { name, g, asp, w, bg, fg: null, relief: a.relief ?? .5 };
  if (a.subject !== false) {
    const [fgT, dImg, shT] = await Promise.all([loadTex(base + '_fg.png'), loadImg(base + '_depth.png'), loadTex(base + '_shadow.png')]);
    const sx = 220, sy = Math.max(2, Math.round(sx / asp)); const geo = new THREE.PlaneGeometry(w, PH, sx, sy);
    const cv = document.createElement('canvas'); cv.width = sx + 1; cv.height = sy + 1; const c = cv.getContext('2d'); c.drawImage(dImg, 0, 0, sx + 1, sy + 1); const dd = c.getImageData(0, 0, sx + 1, sy + 1).data;
    const pos = geo.attributes.position; for (let i = 0; i < pos.count; i++) { const ix = i % (sx + 1), iy = Math.floor(i / (sx + 1)); pos.setZ(i, dd[(iy * (sx + 1) + ix) * 4] / 255 * A.relief * 2.2); } pos.needsUpdate = true;
    const fg = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: fgT, transparent: true, alphaTest: .04, toneMapped: false, depthWrite: true })); g.add(fg); A.fg = fg;
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(w, PH), new THREE.MeshBasicMaterial({ map: shT, transparent: true, depthWrite: false, toneMapped: false, opacity: a.shadow ?? .75 })); sh.position.set(.18, -.12, -.6); g.add(sh); A.sh = sh;
  }
  ASSETS[name] = A; return A;
}
await Promise.all(Object.entries(MT.assets || {}).map(([n, a]) => buildAsset(n, a)));

// ---------------- plans ----------------
const SHOTS = (MT.shots || []).slice().sort((a, b) => a.t0 - b.t0);
SHOTS.forEach((s, i) => { s.t1 = s.t1 ?? (SHOTS[i + 1] ? SHOTS[i + 1].t0 : TOTAL); s.i = i; });
let OVR = null;   // plan imposé (couverture)
const shotAt = t => { if (OVR) return OVR; let s = SHOTS[0]; for (const x of SHOTS) { if (x.t0 <= t) s = x; else break; } return s; };
const EASE = { lin: u => u, smooth, out: ease, expo: u => u >= 1 ? 1 : 1 - Math.pow(2, -10 * u), io: u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2, punch: u => 1 - Math.pow(1 - u, 4) };
// cadre : x,y = centre visé (fraction de la photo), z = zoom (1 = la photo couvre l'écran), rx/ry = orbite (degrés), roll
function frameCam(A, f, fov) {
  const visH = A.asp >= W / H ? PH : (PH * A.asp) / (W / H); const d = (visH / 2) / Math.tan(fov * DEG / 2) / (f.z || 1);
  const tx_ = (f.x - .5) * A.w, ty = (.5 - f.y) * PH; const ry = (f.ry || 0) * DEG, rx = (f.rx || 0) * DEG;
  return { p: [tx_ + Math.sin(ry) * d * Math.cos(rx), ty + Math.sin(rx) * d, Math.cos(ry) * Math.cos(rx) * d], l: [tx_, ty, 0], roll: (f.roll || 0) * DEG };
}
const mixF = (a, b, k) => { const o = {}; for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) o[key] = lerp(a[key] ?? (key === 'z' ? 1 : 0), b[key] ?? a[key] ?? 0, k); return o; };

// ---------------- 2D : grain, sous-titres, textes ----------------
const grain = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const im = g.createImageData(256, 256); for (let i = 0; i < 256 * 256; i++) { const v = 128 + (hash(i * .7311) - .5) * 255; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; } g.putImageData(im, 0, 0); return c; })();
const chunksOf = ws => { const out = []; let cur = []; ws.forEach((w, i) => { cur.push(w); const end = /[.:;!?»]$/.test(w.w) || cur.length >= 3 || (cur.length >= 2 && cur.reduce((a, x) => a + x.w.length, 0) > 14); if (end || i === ws.length - 1) { out.push(cur); cur = []; } }); return out; };
const SUBS = VOICE ? VOICE.segs.map(s => ({ ws: s.words || [], ch: chunksOf(s.words || []), a: s.start, b: s.start + s.dur })) : [];
function drawSubs(t) {
  if (!SUBS.length) return; const si = SUBS.findIndex((s, i) => t >= s.a - .05 && t < (SUBS[i + 1] ? SUBS[i + 1].a - .05 : TOTAL)); if (si < 0) return; const S = SUBS[si]; if (!S.ws.length || t > S.b + .5) return;
  let cur = S.ch[0]; for (const cc of S.ch) if (t >= cc[0].a - .02) cur = cc;
  const size = 92; cx.font = FONT(900, size); const sp = size * .28; const lab = cur.map(w => w.w.toUpperCase()); const ww = lab.map(s => cx.measureText(s).width); const tot = ww.reduce((a, b) => a + b, 0) + sp * (cur.length - 1); const scale = Math.min(1, 900 / tot);
  const age = clamp((t - cur[0].a) / .12), pops = .85 + .15 * pop(age);
  cx.save(); cx.translate(W / 2, MT.subY || 1330); cx.scale(scale * pops, scale * pops); let x = -tot / 2; cx.textBaseline = 'middle'; cx.lineJoin = 'round'; cx.textAlign = 'center';
  cur.forEach((w, i) => { const on = t >= w.a && t < w.b; const wp = on ? 1 + .1 * Math.sin(clamp((t - w.a) / .16) * Math.PI) : 1; cx.save(); cx.translate(x + ww[i] / 2, 0); cx.scale(wp, wp); cx.lineWidth = 18; cx.strokeStyle = '#000'; cx.strokeText(lab[i], 0, 0); cx.fillStyle = on ? ACC : '#ffffff'; cx.fillText(lab[i], 0, 0); cx.restore(); x += ww[i] + sp; });
  cx.restore();
}
function richCentered(lines, size, y, k, stroke = .16) {
  cx.save(); cx.translate(W / 2, y); cx.scale(Math.max(.01, k), Math.max(.01, k)); cx.textBaseline = 'middle'; cx.lineJoin = 'round'; cx.textAlign = 'left';
  lines.forEach((ln, i) => { const parts = ln.split('*'); cx.font = FONT(900, size); let w = 0; parts.forEach(pp => { w += cx.measureText(pp).width; }); const sc = Math.min(1, 980 / w); cx.save(); cx.scale(sc, sc); let x = -w / 2; const yy = (i - (lines.length - 1) / 2) * size * 1.06 / sc; parts.forEach((pp, j) => { cx.lineWidth = size * stroke; cx.strokeStyle = '#000'; cx.strokeText(pp, x, yy); cx.fillStyle = j % 2 ? ACC : '#fff'; cx.fillText(pp, x, yy); x += cx.measureText(pp).width; }); cx.restore(); });
  cx.restore();
}
function drawText(e, t) {
  const lt = t - e.t0; if (lt < 0 || t > e.t1) return; const out = 1 - clamp((t - (e.t1 - .12)) / .12);
  if (e.style === 'slam') {                      // gros mot qui claque (échelle 1,6 → 1)
    const k = lt < .14 ? lerp(1.7, 1, ease(lt / .14)) : 1 + .03 * Math.sin((lt - .14) * 20) * Math.exp(-(lt - .14) * 8); cx.save(); cx.globalAlpha = clamp(lt / .05) * out; richCentered(e.txt.split('\n'), e.size || 150, e.y || 760, k); cx.restore();
  } else if (e.style === 'count') {             // compteur qui défile : e.from, e.to, e.pre, e.suf, e.dur
    const k = clamp(lt / (e.dur || .9)), v = Math.round(lerp(e.from || 0, e.to, 1 - Math.pow(1 - k, 3))); const s = (e.pre || '') + v.toLocaleString('en-US') + (e.suf || '');
    cx.save(); cx.globalAlpha = out; richCentered([s], e.size || 170, e.y || 760, lt < .12 ? lerp(1.4, 1, lt / .12) : 1); if (e.cap) { cx.globalAlpha = out * clamp((lt - .1) / .2); richCentered([e.cap], 64, (e.y || 760) + (e.size || 170) * .82, 1, .2); } cx.restore();
  } else if (e.style === 'name') {              // bandeau de nom
    const [nm, role] = e.txt.split('|'); const k = ease(clamp(lt / .25)); cx.save(); cx.globalAlpha = out; cx.translate((1 - k) * -420, 0); const y0 = e.y || 1080; cx.font = FONT(900, 68); const w1 = cx.measureText(nm).width; cx.font = FONT(700, 38); const w2 = role ? cx.measureText(role).width : 0; const bw = Math.max(w1, w2) + 90;
    cx.fillStyle = 'rgba(0,0,0,.86)'; cx.fillRect(0, y0, bw + 40, role ? 150 : 104); cx.fillStyle = ACC; cx.fillRect(0, y0, 14, role ? 150 : 104); cx.textAlign = 'left'; cx.textBaseline = 'alphabetic'; cx.fillStyle = '#fff'; cx.font = FONT(900, 68); cx.fillText(nm, 60, y0 + 76); if (role) { cx.fillStyle = '#c9c9cf'; cx.font = FONT(700, 38); cx.fillText(role, 60, y0 + 128); } cx.restore();
  } else if (e.style === 'stamp') {
    const k = clamp(lt / .16), sc = k < 1 ? lerp(2.4, 1, k * k) : 1; cx.save(); cx.globalAlpha = clamp(lt / .05) * out; cx.translate(W / 2, e.y || 760); cx.rotate(e.rot ?? -.1); cx.scale(sc, sc); const fs = e.size || 130; cx.font = FONT(900, fs); const tw = cx.measureText(e.txt).width + 100, th = fs + 70;
    cx.fillStyle = 'rgba(255,255,255,.95)'; cx.fillRect(-tw / 2, -th / 2, tw, th); cx.lineWidth = 12; cx.strokeStyle = '#000'; cx.strokeRect(-tw / 2, -th / 2, tw, th); cx.fillStyle = '#000'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(e.txt, 0, 6); cx.restore();
  } else if (e.style === 'small') {             // petites lignes (crédits photo)
    cx.save(); cx.globalAlpha = clamp(lt / .2) * out; cx.font = FONT(700, e.size || 26); cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillStyle = 'rgba(255,255,255,.78)'; cx.shadowColor = '#000'; cx.shadowBlur = 6;
    e.txt.split('\n').forEach((l, i) => { const k = Math.min(1, 1000 / cx.measureText(l).width); cx.save(); cx.translate(W / 2, (e.y || 1800) + i * (e.size || 26) * 1.35); cx.scale(k, 1); cx.fillText(l, 0, 0); cx.restore(); }); cx.restore();
  } else if (e.style === 'kicker') {            // petite pastille dorée
    const k = pop(clamp(lt / .3)); cx.save(); cx.globalAlpha = out; cx.translate(W / 2, e.y || 300); cx.scale(k, k); cx.font = FONT(900, e.size || 46); const w = cx.measureText(e.txt).width + 70; cx.fillStyle = ACC; rrect(cx, -w / 2, -40, w, 80, 40); cx.fill(); cx.fillStyle = '#000'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(e.txt, 0, 3); cx.restore();
  }
}
// graphique « pump and dump » (plan sans photo)
function drawChart(t, s) {
  const lt = t - s.t0, d = s.t1 - s.t0; cx.fillStyle = '#060607'; cx.fillRect(0, 0, W, H);
  cx.strokeStyle = 'rgba(255,255,255,.08)'; cx.lineWidth = 2; for (let i = 0; i <= 10; i++) { cx.beginPath(); cx.moveTo(80, 420 + i * 100); cx.lineTo(W - 80, 420 + i * 100); cx.stroke(); }
  const pts = []; const N = 60; const pumpEnd = s.peak ?? .62; for (let i = 0; i <= N; i++) { const u = i / N; let v = u < pumpEnd ? Math.pow(u / pumpEnd, 1.6) : 1 - Math.pow((u - pumpEnd) / (1 - pumpEnd), .55) * 1.02; v += (hash(i * 3.7) - .5) * .05; pts.push([100 + u * (W - 200), 1380 - clamp(v, -.02, 1.05) * 900]); }
  const prog = lerp(s.p0 ?? 0, s.p1 ?? 1, clamp(lt / (d * .92))); const nShow = Math.max(2, Math.floor(prog * N) + 1);
  cx.lineWidth = 12; cx.lineJoin = 'round'; cx.strokeStyle = ACC; cx.shadowColor = ACC; cx.shadowBlur = 24; cx.beginPath(); pts.slice(0, nShow).forEach(([x, y], i) => i ? cx.lineTo(x, y) : cx.moveTo(x, y)); cx.stroke(); cx.shadowBlur = 0;
  const [hx, hy] = pts[nShow - 1]; cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(hx, hy, 16, 0, 7); cx.fill();
  if (prog > .25) { cx.save(); cx.globalAlpha = clamp((prog - .25) / .1); richCentered(['PUMP'], 120, 470, 1); cx.restore(); }
  if (prog > pumpEnd + .05) { cx.save(); cx.globalAlpha = clamp((prog - pumpEnd - .05) / .08); richCentered(['*DUMP*'], 150, 1080, 1); cx.restore(); }
}

// ---------------- image ----------------
function frame(t) {
  t = clamp(t, 0, TOTAL - .001); const s = shotAt(t); const u = clamp((t - s.t0) / Math.max(1e-6, s.t1 - s.t0));
  for (const A of Object.values(ASSETS)) A.g.visible = false;
  cx.save(); cx.clearRect(0, 0, W, H); cx.fillStyle = '#0a0a0c'; cx.fillRect(0, 0, W, H);
  // effets de caméra 2D : coup de zoom, tremblement, roulis
  let zoom = 1, sx = 0, sy = 0, rot = 0;
  for (const p of MT.punch || []) { const d = t - p.t; if (d >= 0 && d < .35) zoom *= 1 + (p.a ?? .12) * Math.pow(1 - d / .35, 3); }
  if (t - s.t0 < .22 && s.in !== 'cut') zoom *= 1 + .18 * Math.pow(1 - (t - s.t0) / .22, 2);           // chaque plan entre en « poussant »
  const sh = (s.shake ?? .5) + (MT.punch || []).reduce((a, p) => { const d = t - p.t; return a + (d >= 0 && d < .3 ? (p.s ?? 6) * (1 - d / .3) : 0); }, 0);
  sx = (Math.sin(t * 31.3) + Math.sin(t * 17.7) * .6) * sh * 3; sy = (Math.cos(t * 27.1) + Math.sin(t * 13.9) * .5) * sh * 3; rot = Math.sin(t * 9.1) * sh * .0012 + (s.roll || 0) * DEG;
  if (s.kind === 'chart') { drawChart(t, s); }
  else {
    const A = ASSETS[s.a]; if (!A) throw new Error('photo inconnue : ' + s.a); A.g.visible = true;
    const k = (EASE[s.ease || 'expo'] || EASE.expo)(u); const f = mixF(s.from || { x: .5, y: .5, z: 1 }, s.to || s.from || { x: .5, y: .5, z: 1.08 }, k); const fov = s.fov || 32;
    const c = frameCam(A, f, fov); cam.fov = fov; cam.aspect = W / H; cam.position.set(...c.p); cam.up.set(0, 1, 0); cam.lookAt(...c.l); if (c.roll) cam.rotateZ(c.roll); cam.updateProjectionMatrix();
    // le fond recule : on l'agrandit pour qu'il couvre toujours l'image
    const dist = Math.hypot(...c.p.map((v, i) => v - c.l[i])); A.bg.scale.setScalar((dist + BGZ) / dist * 1.22);
    renderer.render(scene, cam);
    cx.translate(W / 2 + sx, H / 2 + sy); cx.rotate(rot); cx.scale(zoom, zoom); cx.translate(-W / 2, -H / 2);
    cx.filter = MONO ? `grayscale(1) contrast(${s.contrast || 1.22}) brightness(${s.bright || 1.04})` : 'none';
    // transition éclair : le plan arrive en glissant avec un flou de mouvement
    const wi = t - s.t0; if (s.in === 'whip' && wi < .16) { const p = 1 - wi / .16, dx = (s.dir || 1) * p * p * W * .9; cx.globalAlpha = .28; for (let j = 0; j < 6; j++) cx.drawImage(renderer.domElement, dx + j * 34 * (s.dir || 1) * p, 0, W, H); cx.globalAlpha = 1; cx.drawImage(renderer.domElement, dx, 0, W, H); }
    else cx.drawImage(renderer.domElement, 0, 0, W, H);
    cx.filter = 'none';
  }
  cx.restore();
  // glitch (tranches décalées)
  for (const gl of MT.glitch || []) { const d = t - gl.t; if (d < 0 || d > (gl.d || .2)) continue; tx.clearRect(0, 0, W, H); tx.drawImage(comp, 0, 0); for (let i = 0; i < 9; i++) { const y = hash(i * 7.1 + Math.floor(t * 30)) * H, h = 30 + hash(i * 3.3 + Math.floor(t * 30)) * 140, dx = (hash(i * 5.7 + Math.floor(t * 30)) - .5) * 160; cx.drawImage(tmp, 0, y, W, h, dx, y, W, h); } }
  // vignette + grain
  const vg = cx.createRadialGradient(W / 2, H * .45, H * .26, W / 2, H * .5, H * .75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(0,0,0,${MT.vign ?? .55})`); cx.fillStyle = vg; cx.fillRect(0, 0, W, H);
  cx.save(); cx.globalAlpha = MT.grain ?? .07; cx.globalCompositeOperation = 'overlay'; const ox = Math.floor(hash(Math.floor(t * 30) * 1.3) * 256), oy = Math.floor(hash(Math.floor(t * 30) * 2.9) * 256); cx.fillStyle = cx.createPattern(grain, 'repeat'); cx.translate(-ox, -oy); cx.fillRect(0, 0, W + 256, H + 256); cx.restore();
  // textes, sous-titres, flashs, fondus
  for (const e of MT.texts || []) drawText(e, t);
  drawSubs(t);
  for (const f of MT.flashes || []) { const d = t - f.t; if (d >= 0 && d < (f.d || .18)) { cx.fillStyle = `rgba(255,255,255,${(f.a ?? .85) * Math.pow(1 - d / (f.d || .18), 2)})`; cx.fillRect(0, 0, W, H); } }
  for (const f of MT.fades || []) if (t >= f.t0 && t <= f.t1) { cx.fillStyle = `rgba(0,0,0,${clamp(lerp(f.a0, f.a1, (t - f.t0) / Math.max(1e-6, f.t1 - f.t0)))})`; cx.fillRect(0, 0, W, H); }
}
window.frameAt = t => { frame(t); return comp.toDataURL('image/jpeg', .95).slice(23); };
window.pngAt = t => { frame(t); return comp.toDataURL('image/png').slice(22); };
// couverture : image sans sous-titres ni textes + titre (MT.cover = {t, top, title, sub})
function drawCover(C) {
  const g = cx.createLinearGradient(0, 0, 0, H * .62); g.addColorStop(0, 'rgba(0,0,0,.88)'); g.addColorStop(.7, 'rgba(0,0,0,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)'); cx.fillStyle = g; cx.fillRect(0, 0, W, H * .62);
  let y = C.y || 300; if (C.top) { richCentered([C.top], C.topSize || 110, y, 1, .12); y += (C.topSize || 110) * .55 + (C.size || 175) * .62; }
  const tl = (C.title || '').split('\n'); richCentered(tl.map(l => '*' + l + '*'), C.size || 175, y + (tl.length - 1) * (C.size || 175) * .53, 1, .1); y += tl.length * (C.size || 175) * 1.06 + 10;
  if (C.sub) richCentered([C.sub], C.subSize || 56, y, 1, .22);
}
window.coverAt = t => { const s = SUBS.splice(0); const tt = MT.texts; MT.texts = []; const C = MT.cover || {}; if (C.a) OVR = { t0: -1e3, t1: 1e3, a: C.a, from: C.f, to: C.f, in: 'cut', shake: 0 }; frame(C.t ?? t); OVR = null; MT.texts = tt; SUBS.push(...s); if (MT.cover) drawCover(MT.cover); return comp.toDataURL('image/png').slice(22); };
window.timeline = () => {
  const sfx = (MT.sfx || []).map(e => ({ t: e.t, k: e.k, v: e.v ?? 1, pan: e.pan || 0, r: e.r ?? 0 }));
  SHOTS.forEach((s, i) => { if (i && s.in === 'whip') sfx.push({ t: s.t0 - .06, k: 'whoosh', v: .55, pan: (s.dir || 1) * .3, r: 0 }); });
  sfx.sort((a, b) => a.t - b.t); return { total: TOTAL, fps: FPS, shots: SHOTS.map((s, i) => ({ id: s.id || 's' + i, t0: s.t0, t1: s.t1 })), sfx, beds: MT.beds || [] };
};
window.ready = true;
