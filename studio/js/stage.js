// Décor du film « Qui vole les briques du mur ? » : village, mur de briques, mini-village des souris, ciel, lumières
import { THREE, clamp, lerp, hash, newCanvas, canvasTex, rrect, FONT } from './core.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { makeMouse } from './blocky.js';

const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: o.r ?? .85, metalness: o.m ?? 0, ...(o.x || {}) });
const bx = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const rb = (w, h, d, r = .02) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2));
const add = (par, geo, mat, p = [0, 0, 0], o = {}) => { const m = new THREE.Mesh(geo, mat); m.position.set(...p); if (o.r) m.rotation.set(...o.r); if (o.s) m.scale.set(...o.s); m.castShadow = o.cast !== false; m.receiveShadow = o.recv !== false; par.add(m); return m; };
const rep = (t, x, y) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); return t; };

// ---------- textures ----------
const BRICK_TONES = [['#bc5a40', '#94402c'], ['#c76a45', '#9c4a2a'], ['#ae4e3a', '#843826'], ['#c4623f', '#97442b']];
function brickFace(i) {
  const cv = newCanvas(256, 128), c = cv.getContext('2d'); const [a, b] = BRICK_TONES[i];
  c.fillStyle = '#d6cdbb'; c.fillRect(0, 0, 256, 128);
  const g = c.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; rrect(c, 8, 8, 240, 112, 10); c.fill();
  for (let k = 0; k < 240; k++) { const x = 10 + hash(k * 3.17 + i) * 236, y = 10 + hash(k * 7.31 + i * 2) * 108; c.fillStyle = hash(k * 1.7 + i) > .5 ? 'rgba(60,20,10,.16)' : 'rgba(255,205,170,.14)'; c.fillRect(x, y, 2 + hash(k) * 5, 1 + hash(k * 2) * 2); }
  c.strokeStyle = 'rgba(255,225,200,.38)'; c.lineWidth = 3; c.beginPath(); c.moveTo(16, 13); c.lineTo(240, 13); c.stroke();
  return canvasTex(cv, 8);
}
function bondTex(a, b, mortar = '#d6cdbb', rows = 4, cols = 2) {   // appareil en panneresses (pour les petits objets)
  const cv = newCanvas(256, 256), c = cv.getContext('2d'); c.fillStyle = mortar; c.fillRect(0, 0, 256, 256); const bw = 256 / cols, bh = 256 / rows;
  for (let r = 0; r < rows; r++) for (let q = -1; q < cols + 1; q++) { const x = q * bw + (r % 2 ? bw / 2 : 0), g = c.createLinearGradient(0, r * bh, 0, (r + 1) * bh); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; rrect(c, x + 4, r * bh + 4, bw - 8, bh - 8, 6); c.fill(); }
  return rep(canvasTex(cv, 8), 1, 1);
}
function grassTex() {
  const cv = newCanvas(512, 512), c = cv.getContext('2d'); c.fillStyle = '#6fae52'; c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 70; i++) { const x = hash(i * 1.3) * 512, y = hash(i * 2.9) * 512, r = 30 + hash(i * 4.1) * 70; const g = c.createRadialGradient(x, y, 0, x, y, r); const lt = hash(i * 5.7) > .5; g.addColorStop(0, lt ? 'rgba(150,205,100,.35)' : 'rgba(40,110,50,.28)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
  for (let i = 0; i < 2600; i++) { const x = hash(i * .73) * 512, y = hash(i * 1.91) * 512; c.fillStyle = ['#5d9c45', '#7dbd5c', '#4f8a3c', '#88c866'][i % 4]; c.fillRect(x, y, 2, 4 + hash(i) * 5); }
  return rep(canvasTex(cv, 8), 40, 40);
}
function cobbleTex() {
  const cv = newCanvas(512, 512), c = cv.getContext('2d'); c.fillStyle = '#6b665c'; c.fillRect(0, 0, 512, 512); const n = 9, s = 512 / n;
  for (let r = 0; r < n; r++) for (let q = 0; q < n; q++) { const j = i => (hash(i) - .5) * 8, x = q * s + (r % 2 ? s / 2 : 0) + j(r * 31 + q), y = r * s + j(r * 17 + q * 3), w = s - 6 + j(r + q * 9), h = s - 6 + j(r * 5 + q); for (const dx of [0, -512]) { c.fillStyle = ['#aaa398', '#9c968a', '#b7b0a2', '#908b80', '#a39d90'][Math.floor(hash(r * 13 + q * 7) * 5)]; rrect(c, x + dx + 3, y + 3, w, h, 14); c.fill(); c.fillStyle = 'rgba(255,255,255,.14)'; rrect(c, x + dx + 8, y + 7, w * .6, h * .3, 8); c.fill(); } }
  return rep(canvasTex(cv, 8), 9, 4);
}
function dirtTex() {
  const cv = newCanvas(256, 256), c = cv.getContext('2d'); c.fillStyle = '#a58459'; c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) { c.fillStyle = hash(i) > .5 ? 'rgba(90,60,30,.25)' : 'rgba(220,190,140,.22)'; c.fillRect(hash(i * 2.1) * 256, hash(i * 3.3) * 256, 2 + hash(i * 5) * 5, 2 + hash(i * 7) * 3); }
  return rep(canvasTex(cv, 4), 2, 20);
}
function plankTex(base = '#8a5a34') {
  const cv = newCanvas(128, 128), c = cv.getContext('2d'); c.fillStyle = base; c.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? 'rgba(0,0,0,.10)' : 'rgba(255,255,255,.06)'; c.fillRect(0, i * 21.3, 128, 21.3); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(0, i * 21.3, 128, 1.5); }
  for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(40,20,10,.18)'; c.fillRect(hash(i) * 128, hash(i * 3) * 128, 12 + hash(i * 5) * 20, 1); }
  return rep(canvasTex(cv, 4), 1, 1);
}
function stripeTex() {
  const cv = newCanvas(256, 64), c = cv.getContext('2d'); for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#f6f1e6' : '#d6402c'; c.fillRect(i * 32, 0, 32, 64); }
  return canvasTex(cv, 4);
}
function textTex(lines, w, h, o = {}) {
  const cv = newCanvas(w, h), c = cv.getContext('2d'); c.fillStyle = o.bg || '#2a3a32'; c.fillRect(0, 0, w, h);
  if (o.border) { c.strokeStyle = o.border; c.lineWidth = 10; c.strokeRect(14, 14, w - 28, h - 28); }
  c.fillStyle = o.fg || '#f4f1ea'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = FONT(900, o.size || 90); lines.forEach((l, i) => c.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * (o.lh || 110)));
  return canvasTex(cv, 8);
}

// ---------- décors ----------
function makeHouse(o = {}) {
  const w = o.w || 3.4, d = o.d || 3, h = o.h || 2.5, rh = o.rh || 1.5, plaster = o.plaster || '#eadfc4', timber = o.timber || '#5b3d28', roofC = o.roof || '#a8432d';
  const g = new THREE.Group(); const mP = M(plaster, { r: .95 }), mT = M(timber, { r: .8 }), mR = M(roofC, { r: .8 });
  add(g, bx(w, h, d), mP, [0, h / 2, 0]);
  for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) add(g, bx(.14, h, .14), mT, [x, h / 2, z]);
  for (const y of [.06, h * .52, h - .06]) { add(g, bx(w + .05, .12, .12), mT, [0, y, d / 2 + .005]); add(g, bx(w + .05, .12, .12), mT, [0, y, -d / 2 - .005]); add(g, bx(.12, .12, d + .05), mT, [-w / 2 - .005, y, 0]); add(g, bx(.12, .12, d + .05), mT, [w / 2 + .005, y, 0]); }
  for (const s of [-1, 1]) { const b = add(g, bx(.1, h * .5, .1), mT, [s * w * .32, h * .27, d / 2 + .01]); b.rotation.z = s * .55; }
  const gab = new THREE.Shape(); gab.moveTo(-w / 2, 0); gab.lineTo(w / 2, 0); gab.lineTo(0, rh); gab.closePath();
  const gm = new THREE.Mesh(new THREE.ExtrudeGeometry(gab, { depth: d, bevelEnabled: false }), mP); gm.position.set(0, h, -d / 2); gm.castShadow = gm.receiveShadow = true; g.add(gm);
  add(g, bx(.1, rh * .95, .1), mT, [0, h + rh * .42, d / 2 + .01]);
  const sl = Math.hypot(w / 2 + .25, rh), ang = Math.atan2(rh, w / 2);
  for (const s of [-1, 1]) { const r = add(g, bx(sl, .12, d + .5), mR, [s * (w / 4 + .06), h + rh / 2 + .05, 0]); r.rotation.z = -s * ang; }
  add(g, bx(.3, 1.1, .3), M('#7b7468'), [-w * .28, h + rh * .8, -d * .2]);
  const door = add(g, bx(.7, 1.15, .08), M('#6a4326', { r: .7 }), [o.doorX ?? 0, .58, d / 2 + .03]); add(g, new THREE.SphereGeometry(.04, 8, 8), M('#d8b24a', { m: .6, r: .4 }), [(o.doorX ?? 0) + .22, .6, d / 2 + .09]);
  const winPos = o.wins || [[-w * .3, h * .62], [w * .3, h * .62]];
  winPos.forEach(([x, y]) => { add(g, bx(.62, .62, .06), M('#e9e0cc'), [x, y, d / 2 + .02]); add(g, bx(.5, .5, .06), HOUSE_WIN, [x, y, d / 2 + .05], { cast: false }); add(g, bx(.5, .04, .07), M('#e9e0cc'), [x, y, d / 2 + .06]); add(g, bx(.04, .5, .07), M('#e9e0cc'), [x, y, d / 2 + .06]); add(g, bx(.7, .08, .22), M('#7a5230'), [x, y - .36, d / 2 + .12]); });
  winPos.slice(0, 2).forEach(([x, y]) => { for (let i = 0; i < 4; i++) add(g, bx(.07, .07, .07), M(['#e24b5a', '#f5c542', '#ff8a3d', '#f4f1ea'][i]), [x - .21 + i * .14, y - .28, d / 2 + .13], { cast: false }); });
  return g;
}
let HOUSE_WIN = null;
function makeTree(h = 3, seed = 1, kind = 0) {
  const g = new THREE.Group(); const tw = .22 + h * .03;
  add(g, bx(tw, h * .5, tw), M('#6b4a2e'), [0, h * .25, 0]);
  const greens = [['#4f9a45', '#5eb050', '#6fc45c'], ['#3f8a52', '#4ea263', '#5fb874']][kind % 2]; const s = h * .42;
  [[0, h * .62, 0, s * 1.5, .9], [0, h * .62 + s * .62, 0, s * 1.15, .8], [0, h * .62 + s * 1.12, 0, s * .8, .75]].forEach(([x, y, z, w, hh], i) => { const m = add(g, rb(w, s * hh, w, .08), M(greens[i]), [x, y, z]); m.rotation.y = hash(seed + i) * 1.2; });
  add(g, rb(s * .9, s * .6, s * .9, .08), M(greens[0]), [s * .7, h * .5, s * .15]).rotation.y = hash(seed * 3) * 2;
  return g;
}
function makeBarrel() { const g = new THREE.Group(); add(g, new THREE.CylinderGeometry(.22, .22, .5, 18), M('#8a5a34', { r: .8 }), [0, .25, 0]); for (const y of [.1, .4]) add(g, new THREE.CylinderGeometry(.228, .228, .035, 18), M('#3d3a38', { m: .5, r: .5 }), [0, y, 0]); return g; }
function makeCrate(s = .42) { const g = new THREE.Group(); const m = M('#a97b4b', { r: .85 }), d = M('#7a5330'); add(g, bx(s, s, s), m, [0, s / 2, 0]); for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(g, bx(.045, s * 1.01, .045), d, [sx * (s / 2 - .02), s / 2, sz * (s / 2 - .02)]); for (const y of [.03, s - .03]) { add(g, bx(s * 1.02, .05, s * 1.02), d, [0, y, 0]); } return g; }
function makeLampPost() { const g = new THREE.Group(); add(g, bx(.1, 2.3, .1), M('#2c2c32', { m: .5, r: .5 }), [0, 1.15, 0]); add(g, bx(.34, .06, .34), M('#2c2c32', { m: .5 }), [0, 2.3, 0]); add(g, bx(.24, .3, .24), LAMP_GLASS, [0, 2.48, 0], { cast: false }); add(g, bx(.3, .06, .3), M('#2c2c32', { m: .5 }), [0, 2.66, 0]); return g; }
let LAMP_GLASS = null;
function makeWell() { const g = new THREE.Group(); add(g, new THREE.CylinderGeometry(.55, .6, .7, 20), M('#8f8a7e'), [0, .35, 0]); add(g, new THREE.CylinderGeometry(.44, .44, .05, 20), M('#2a4a6a', { r: .2 }), [0, .66, 0]); for (const s of [-1, 1]) add(g, bx(.08, 1.3, .08), M('#6b4a2e'), [s * .5, 1.2, 0]); add(g, bx(1.25, .08, .1), M('#6b4a2e'), [0, 1.82, 0]); const roof = add(g, bx(1.4, .06, .9), M('#a8432d'), [0, 2.0, 0]); return g; }
function makeCloud(seed) { const g = new THREE.Group(); const n = 4 + Math.floor(hash(seed) * 3); for (let i = 0; i < n; i++) add(g, rb(3.2 + hash(seed + i) * 2.6, 1.3 + hash(seed + i * 2) * .8, 2.4 + hash(seed + i * 3) * 1.4, .6), CLOUD_MAT, [(i - n / 2) * 2.4 + hash(seed + i * 4), hash(seed + i * 5) * .7, hash(seed + i * 6) * 1.2], { cast: false, recv: false }); return g; }
let CLOUD_MAT = null;

// ---------- ciel ----------
function makeSky() {
  const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uBot: { value: new THREE.Color() }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color() }, uSunAmt: { value: 1 }, uMoonAmt: { value: 0 } },
    vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 uTop,uMid,uBot,uSun,uSunCol; uniform float uSunAmt,uMoonAmt; varying vec3 vD;
      void main(){ vec3 d = normalize(vD); float h = d.y; vec3 c = h>0.0 ? mix(uMid,uTop,pow(clamp(h*1.25,0.,1.),0.6)) : mix(uMid,uBot,clamp(-h*5.0,0.,1.));
        float s = max(dot(d,normalize(uSun)),0.0); c += uSunCol*(pow(s,90.)*0.8*uSunAmt + pow(s,5.)*0.22*uSunAmt);
        float m = smoothstep(0.9985,0.9992,dot(d,normalize(uSun))); c = mix(c, vec3(1.0,0.97,0.88), m*uMoonAmt);
        c += vec3(0.45,0.55,0.95)*pow(s,28.)*0.22*uMoonAmt;
        gl_FragColor = vec4(c,1.0);
        #include <colorspace_fragment>
      }` });
  const m = new THREE.Mesh(new THREE.SphereGeometry(140, 32, 20), mat); m.frustumCulled = false; m.renderOrder = -10; return { mesh: m, mat };
}

// ---------- environnements (heure du jour, météo) ----------
export const PRESETS = {
  dawn:    { top: '#6f9fd6', mid: '#ffc38f', bot: '#ffe6c8', fog: '#ffd9b5', fogN: 16, fogF: 80, sun: '#ffb26a', si: 3.1, sd: [-.72, .34, .6], hs: '#ffd8b4', hg: '#8a7360', hi: .95, expo: 1.0, win: 0, lamp: 0, stars: 0, cloud: '#ffe3c9', moon: 0, sunGlow: 1, vign: .28, rain: 0 },
  morning: { top: '#5a9fe0', mid: '#cfe6f7', bot: '#f5ecd8', fog: '#e3eef5', fogN: 22, fogF: 95, sun: '#ffe2b8', si: 3.4, sd: [-.55, .62, .55], hs: '#cfe4ff', hg: '#8a8068', hi: 1.0, expo: 1.0, win: 0, lamp: 0, stars: 0, cloud: '#ffffff', moon: 0, sunGlow: .7, vign: .22, rain: 0 },
  day:     { top: '#3f93e6', mid: '#b9dcf7', bot: '#eaf3f8', fog: '#d7e9f5', fogN: 26, fogF: 110, sun: '#fff4e0', si: 3.8, sd: [-.4, .86, .38], hs: '#bfdcff', hg: '#8a8068', hi: 1.05, expo: 1.0, win: 0, lamp: 0, stars: 0, cloud: '#ffffff', moon: 0, sunGlow: .5, vign: .18, rain: 0 },
  dusk:    { top: '#35427d', mid: '#ff9a62', bot: '#ffcf9a', fog: '#e69a78', fogN: 14, fogF: 75, sun: '#ffa56e', si: 2.3, sd: [.78, .26, .52], hs: '#ffb9a0', hg: '#5a4a52', hi: .75, expo: 1.02, win: .55, lamp: .45, stars: .1, cloud: '#ffb08c', moon: 0, sunGlow: 1.2, vign: .34, rain: 0 },
  night:   { top: '#060c24', mid: '#1b2b5c', bot: '#2c3a6a', fog: '#16224a', fogN: 12, fogF: 64, sun: '#a9c2ff', si: 1.9, sd: [-.45, .66, .55], hs: '#6f8ad8', hg: '#27304f', hi: 1.35, expo: 1.2, win: 1.4, lamp: 1, stars: 1, cloud: '#232f55', moon: 1, sunGlow: 0, vign: .45, rain: 0 },
  rain:    { top: '#222c42', mid: '#46546c', bot: '#62708a', fog: '#36435a', fogN: 8, fogF: 46, sun: '#aec2e6', si: 1.7, sd: [-.4, .7, .55], hs: '#7088b4', hg: '#30384c', hi: 1.45, expo: 1.3, win: 1.5, lamp: 1, stars: 0, cloud: '#3c475c', moon: 0, sunGlow: 0, vign: .5, rain: 1 },
};
const COLS = ['top', 'mid', 'bot', 'fog', 'sun', 'hs', 'hg', 'cloud'];
export function mixEnv(a, b, k) {
  const o = {}; for (const key in a) { if (COLS.includes(key)) { o[key] = new THREE.Color(a[key]).lerp(new THREE.Color(b[key]), k); } else if (Array.isArray(a[key])) o[key] = a[key].map((v, i) => lerp(v, b[key][i], k)); else o[key] = lerp(a[key], b[key], k); } return o;
}
const asColor = c => (c instanceof THREE.Color ? c : new THREE.Color(c));

// ---------- construction ----------
// matériaux partagés, lumières, ciel, étoiles, nuages (communs au village et à la ville)
export function atmosphere(scene, S) {
  // matériaux partagés
  HOUSE_WIN = M('#2a3b52', { r: .3, x: { emissive: new THREE.Color('#ffb04a'), emissiveIntensity: 0 } }); LAMP_GLASS = M('#fff0c0', { r: .3, x: { emissive: new THREE.Color('#ffc766'), emissiveIntensity: 0 } });
  CLOUD_MAT = new THREE.MeshBasicMaterial({ color: '#fff', fog: false }); S.winMat = HOUSE_WIN; S.lampMat = LAMP_GLASS; S.cloudMat = CLOUD_MAT;
  // lumières
  const hemi = new THREE.HemisphereLight('#ffffff', '#887766', 1); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffffff', 3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .035; scene.add(sun, sun.target);
  const heldLight = new THREE.PointLight('#ffb766', 0, 9, 1.4); scene.add(heldLight); S.heldLight = heldLight; S.hemi = hemi; S.sun = sun;
  scene.fog = new THREE.Fog('#d7e9f5', 26, 110); S.fog = scene.fog;
  // ciel, étoiles, nuages
  const sky = makeSky(); scene.add(sky.mesh); S.sky = sky;
  const sp = []; for (let i = 0; i < 380; i++) { const u = hash(i * 1.7), v = hash(i * 3.1); const th = u * Math.PI * 2, ph = Math.acos(.15 + v * .85); sp.push(Math.sin(ph) * Math.cos(th) * 130, Math.cos(ph) * 130, Math.sin(ph) * Math.sin(th) * 130); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); S.stars = new THREE.Points(sg, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, color: '#fff', transparent: true, opacity: 0, fog: false, depthWrite: false })); scene.add(S.stars);
  S.clouds = []; for (let i = 0; i < 9; i++) { const c = makeCloud(i * 7 + 3); const a = hash(i * 9.1) * Math.PI * 2; c.position.set(Math.cos(a) * 70 + (hash(i) - .5) * 20, 20 + hash(i * 2) * 14, -30 - Math.abs(Math.sin(a)) * 70); c.userData.x0 = c.position.x; c.userData.sp = .15 + hash(i * 3) * .25; scene.add(c); S.clouds.push(c); }
}

export function buildStage(scene) {
  const S = {}; const ZW = -4;
  atmosphere(scene, S);
  // sol
  const gnd = add(scene, new THREE.PlaneGeometry(400, 400), M('#ffffff', { r: 1, x: { map: grassTex() } }), [0, 0, 0], { cast: false }); gnd.rotation.x = -Math.PI / 2;
  const plaza = add(scene, new THREE.PlaneGeometry(25, 12.5), M('#ffffff', { r: .95, x: { map: cobbleTex() } }), [0, .006, 2.3], { cast: false }); plaza.rotation.x = -Math.PI / 2;
  const road = add(scene, new THREE.PlaneGeometry(3.2, 80), M('#ffffff', { r: 1, x: { map: dirtTex() } }), [0, .004, 48], { cast: false }); road.rotation.x = -Math.PI / 2;
  const strip = add(scene, new THREE.PlaneGeometry(25, 2.4), M('#a58459', { r: 1 }), [0, .004, -5.2], { cast: false }); strip.rotation.x = -Math.PI / 2;
  const hills = [[-70, -90, 55, .32, '#78b068'], [10, -110, 70, .3, '#6aa65f'], [75, -85, 50, .36, '#84b86f']]; hills.forEach(([x, z, r, sy, c]) => { const h = add(scene, new THREE.SphereGeometry(r, 24, 14), M(c, { r: 1 }), [x, 0, z], { cast: false, recv: false }); h.scale.y = sy; });
  // ----- le mur -----
  const BW = .24, BH = .12, BD = .2, ROWS = 16, COLSN = 83; S.W = { BW, BH, BD, ROWS, COLS: COLSN, ZW };
  const mats = [0, 1, 2, 3].map(i => M('#ffffff', { r: .85, x: { map: brickFace(i) } })); S.brickMats = mats;
  const hero = [[41, 6], [42, 6], [41, 7], [42, 7]]; const isHero = (c, r) => hero.some(h => h[0] === c && h[1] === r);
  const cellPos = (c, r) => [(c - (COLSN - 1) / 2) * BW + (r % 2 ? BW / 2 : 0), r * BH + BH / 2, ZW]; S.cellPos = cellPos;
  const variant = (c, r) => Math.floor(hash(r * 131 + c * 7.7) * 4); const cnt = [0, 0, 0, 0]; const list = [[], [], [], []];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLSN; c++) { if (isHero(c, r)) continue; const v = variant(c, r); list[v].push([c, r]); }
  const dm = new THREE.Object3D(); S.wallInst = list.map((L, v) => { const im = new THREE.InstancedMesh(bx(BW, BH, BD), mats[v], L.length); L.forEach(([c, r], i) => { const p = cellPos(c, r); dm.position.set(...p); dm.updateMatrix(); im.setMatrixAt(i, dm.matrix); }); im.castShadow = im.receiveShadow = true; im.instanceMatrix.needsUpdate = true; scene.add(im); return im; });
  const capL = COLSN * BW + .08; add(scene, bx(capL, .07, .32), M('#b8b2a4', { r: .9 }), [0, ROWS * BH + .035, ZW]);
  for (const s of [-1, 1]) { add(scene, bx(.46, ROWS * BH + .34, .46), M('#a9a396', { r: .9 }), [s * (capL / 2 + .1), (ROWS * BH + .34) / 2, ZW]); add(scene, bx(.56, .08, .56), M('#c4beb0', { r: .9 }), [s * (capL / 2 + .1), ROWS * BH + .38, ZW]); }
  S.heroCells = hero.map(([c, r]) => ({ c, r, p: cellPos(c, r), v: variant(c, r) }));
  S.makeBrick = (v = 0) => { const m = new THREE.Mesh(bx(BW, BH, BD), mats[v % 4]); m.castShadow = m.receiveShadow = true; return m; };
  // ----- maisons, arbres, accessoires -----
  const hs = [[-6.8, -9.6, 0, { plaster: '#eadfc4', roof: '#a8432d' }], [0.4, -10.4, 0, { w: 4.2, h: 3, plaster: '#f1e6cf', roof: '#6d4a3a', rh: 1.8 }], [7.2, -9.6, 0, { plaster: '#e6d4b4', roof: '#4a6a8a' }],
    [-12.2, 0.8, Math.PI / 2, { plaster: '#efe0c0', roof: '#9a3f2d' }], [12.2, 3.2, -Math.PI / 2, { plaster: '#e7dcc6', roof: '#6d5a4a' }], [-15, -12, .2, { w: 3.8, plaster: '#e6d9bd', roof: '#a8432d' }], [14, -13, -.2, { plaster: '#eadfc4', roof: '#5a6a4a' }]];
  hs.forEach(([x, z, ry, o]) => { const hh = makeHouse(o); hh.position.set(x, 0, z); hh.rotation.y = ry; scene.add(hh); });
  const tw = new THREE.Group(); add(tw, bx(3.2, 9, 3.2), M('#9d978a'), [0, 4.5, 0]); for (let i = 0; i < 3; i++) add(tw, bx(.5, .9, .1), M('#2a3b52'), [0, 2.5 + i * 2.4, 1.63]); add(tw, new THREE.ConeGeometry(2.6, 3.2, 4), M('#a8432d'), [0, 10.6, 0]).rotation.y = Math.PI / 4; tw.position.set(-17, 0, -22); scene.add(tw);
  const trees = [[-12, -16, 4.2], [-3, -17, 3.6], [4, -18, 4.8], [11, -17, 3.9], [18, -19, 4.5], [-19, -8, 4], [19, -6, 4.4], [-16, 6, 4.8], [16, 9, 4.2], [-5, -20, 5], [-11.7, -1.8, 4.6], [9, 12, 3.8], [-14, 14, 4.4], [2.5, -15, 3.4], [-20, -18, 5.2], [22, -14, 5]];
  trees.forEach(([x, z, h], i) => { const t = makeTree(h, i * 3 + 1, i); t.position.set(x, 0, z); t.rotation.y = hash(i) * 6; scene.add(t); });
  const sign = new THREE.Group(); const board = add(sign, bx(1.25, .85, .07), M('#7a5230'), [0, 1.0, 0]); S.signMat = new THREE.MeshStandardMaterial({ map: textTex(['JOUR 1'], 512, 330, { border: '#c9a56a', size: 120 }), roughness: .9 }); add(sign, new THREE.PlaneGeometry(1.1, .7), S.signMat, [0, 1.0, .04], { cast: false });
  for (const s of [-1, 1]) { const l = add(sign, bx(.07, 1.1, .07), M('#7a5230'), [s * .5, .55, -.12]); l.rotation.x = .18; } sign.position.set(-1.7, 0, -3.0); sign.rotation.y = .22; scene.add(sign); S.sign = sign;
  S.signTexts = {}; S.setSign = txt => { if (S._sg === txt) return; S._sg = txt; S.signMat.map = S.signTexts[txt] || (S.signTexts[txt] = textTex(txt.split('|'), 512, 330, { border: '#c9a56a', size: txt.includes('|') ? 84 : 120, lh: 96 })); S.signMat.needsUpdate = true; };
  const barrel = makeBarrel(); barrel.position.set(-4.55, 0, -2.75); scene.add(barrel); S.barrel = barrel; const bar2 = makeBarrel(); bar2.position.set(3.1, 0, -2.25); bar2.scale.setScalar(.9); scene.add(bar2);
  const cr = makeCrate(.46); cr.position.set(1.7, 0, -2.5); cr.rotation.y = .3; scene.add(cr); const cr2 = makeCrate(.38); cr2.position.set(1.72, .46, -2.5); cr2.rotation.y = -.4; scene.add(cr2);
  S.pile = null;
  [[-7, 1.2], [7, 0.4], [-3.2, 6.2], [4.8, 6.6]].forEach(([x, z]) => { const l = makeLampPost(); l.position.set(x, 0, z); scene.add(l); });
  S.lampPools = []; [[-7, 1.2], [7, .4], [-3.2, 6.2], [4.8, 6.6]].forEach(([x, z]) => { const p = add(scene, new THREE.CircleGeometry(2.6, 28), new THREE.MeshBasicMaterial({ color: '#ffc46b', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), [x, .02, z], { cast: false, recv: false }); p.rotation.x = -Math.PI / 2; S.lampPools.push(p); });
  const well = makeWell(); well.position.set(6.8, 0, 3.0); well.scale.setScalar(.9); scene.add(well);
  // haie + cachette du mini-village
  const hedge = new THREE.Group(); const gm = ['#3f8f45', '#4a9d4f', '#378040'];
  for (let i = 0; i < 7; i++) add(hedge, rb(1.05, .55 + hash(i) * .08, .55, .12), M(gm[i % 3], { r: .95 }), [i * .95 - 2.8, .3, 0]);
  for (let i = 0; i < 3; i++) add(hedge, rb(.55, .55, 1.05, .12), M(gm[(i + 1) % 3], { r: .95 }), [3.5, .3, -.75 - i * .95]);
  for (let i = 0; i < 14; i++) add(hedge, bx(.07, .07, .07), M(['#f5c542', '#e24b5a', '#f4f1ea'][i % 3]), [hash(i * 3) * 6 - 2.8, .58, (hash(i * 5) - .5) * .3], { cast: false });
  hedge.position.set(-8.5, 0, .9); scene.add(hedge); S.hedge = hedge;
  // ----- mini-village des souris : briques volées devenues maisons -----
  const MV = new THREE.Vector3(-8.2, 0, -1.9); S.MV = MV; const mini = new THREE.Group(); mini.position.copy(MV); scene.add(mini); S.mini = mini;
  const patch = add(mini, new THREE.CylinderGeometry(1.5, 1.6, .03, 28), M('#a58459', { r: 1 }), [.1, .015, .1], { cast: false }); patch.scale.z = .75;
  function brickHouseDetails(g) {      // face « façade » = +y local du brick posé à plat puis basculé (voir story)
    const d = new THREE.Group(); const dm = M('#4a2f1c', { r: .8 }), ro = M('#8a2f22', { r: .8 });
    add(d, bx(.07, .014, .1), dm, [0, .067, .05]); add(d, bx(.09, .012, .115), M('#e9dcc0'), [0, .063, .045]);                       // porte + chambranle
    add(d, bx(.055, .012, .055), HOUSE_WIN, [.07, .064, -.04], { cast: false }); add(d, bx(.072, .01, .072), M('#e9dcc0'), [.07, .062, -.04]);           // fenêtre
    add(d, bx(.04, .045, .04), M('#7b7468'), [-.08, 0, -.125]);                                                                    // cheminée
    const rf = new THREE.Group(); d.add(rf); d.userData.roof = rf; add(rf, bx(.29, .15, .018), ro, [0, 0, -.108]); add(rf, bx(.29, .02, .02), M('#6a2218'), [0, .075, -.118]);
    return d;
  }
  S.brickHouses = []; const HP = [[-.55, -.1, .25, true], [-.1, -.42, -.15, true], [.4, -.22, .1, true], [.85, .15, -.3, false], [-.95, .3, .4, false], [.0, .4, .0, false], [.55, .62, .2, false]];
  HP.forEach(([x, z, ry, base], i) => {
    const hg = new THREE.Group(); hg.position.set(x, .1, z); hg.rotation.y = ry; mini.add(hg); const br = S.makeBrick(i); br.rotation.x = Math.PI / 2; hg.add(br);        // brick basculé : la face +y (0,24×0,2) devient la façade (+z)
    const det = brickHouseDetails(); det.rotation.x = 0; br.add(det); hg.userData = { brick: br, det, base, x, z, ry }; S.brickHouses.push(hg);
  });
  const miniLamp = (x, z) => { const l = new THREE.Group(); add(l, bx(.012, .22, .012), M('#2c2c32'), [0, .11, 0]); add(l, bx(.045, .05, .045), LAMP_GLASS, [0, .245, 0], { cast: false }); l.position.set(x, 0, z); mini.add(l); }; miniLamp(-.3, .3); miniLamp(.35, .25); miniLamp(.7, -.3); miniLamp(-.8, -.2);
  for (let i = 0; i < 9; i++) add(mini, bx(.025, .025, .025), M(['#f5c542', '#e24b5a', '#f4f1ea', '#ff8a3d'][i % 4]), [(hash(i * 2) - .5) * 2.2, .03, .75 + hash(i * 3) * .3], { cast: false });
  const mwell = add(mini, new THREE.CylinderGeometry(.07, .075, .09, 14), M('#8f8a7e'), [.25, .045, .12]); add(mini, new THREE.CylinderGeometry(.055, .055, .01, 14), M('#2a4a6a', { r: .2 }), [.25, .09, .12]);
  S.holeBack = add(scene, bx(1.4, .66, .02), M('#1d130e', { r: 1 }), [(S.heroCells[0].p[0] + S.heroCells[1].p[0]) / 2 + .06, (S.heroCells[0].p[1] + S.heroCells[2].p[1]) / 2, ZW - .135], { cast: false });   // fond sombre vu à travers le trou
  // ----- la boutique des souris dans le trou du mur -----
  const shop = new THREE.Group(); const hc = S.heroCells; const sx = (hc[0].p[0] + hc[1].p[0]) / 2 + .06, sy = (hc[0].p[1] + hc[2].p[1]) / 2; shop.position.set(sx, sy, ZW); S.shop = shop; scene.add(shop); shop.visible = false;
  const wood = M('#8a5a34', { r: .8, x: { map: plankTex() } }), darkw = M('#4a2f1c', { r: .85 });
  add(shop, bx(.62, .3, .02), M('#7a4a26', { r: 1, x: { emissive: new THREE.Color('#8a5a30'), emissiveIntensity: .32 } }), [0, 0, -.085]);                                                                // fond de la boutique
  add(shop, bx(.62, .016, .17), M('#e8cfa0'), [0, -.1, -.005]);                                                                         // comptoir (dessus)
  add(shop, bx(.62, .08, .02), wood, [0, -.13, .07]);
  for (let i = 0; i < 3; i++) { const w = add(shop, new THREE.CylinderGeometry(.034, .034, .03, 3), M('#f5c542', { r: .6 }), [-.12 + i * .1, -.075, .01], { r: [Math.PI / 2, 0, i * .8] }); }
  add(shop, new THREE.CylinderGeometry(.045, .045, .035, 18), M('#f2d06a', { r: .6 }), [.22, -.078, .0]).rotation.x = 0;
  add(shop, new THREE.SphereGeometry(.022, 10, 8), M('#fff1b8', { x: { emissive: new THREE.Color('#ffc766'), emissiveIntensity: 2.4 } }), [0, .09, -.02], { cast: false }); add(shop, bx(.006, .08, .006), darkw, [0, .13, -.02]);
  const lw = M('#d2a468', { r: .75 }); const fr = (w, h, x, y) => add(shop, bx(w, h, .07), lw, [x, y, .075]); fr(.7, .035, 0, .17); fr(.7, .035, 0, -.17); fr(.035, .34, -.33, 0); fr(.035, .34, .33, 0);
  const aw = add(shop, bx(.74, .006, .14), M('#fff', { r: .9, x: { map: stripeTex() } }), [0, .2, .1], { r: [.5, 0, 0] });
  S.shopSign = add(shop, bx(.34, .1, .012), M('#fff', { r: .9, x: { map: textTex(['MERCI !'], 340, 100, { bg: '#25362d', border: '#c9a56a', size: 62, lh: 70 }) } }), [0, -.215, .11]); S.shopSign.rotation.x = -.12;
  S.shopMouse = makeMouse({ fur: '#d9cbb9', s: 1.15 }); S.shopMouse.root.position.set(0, -.1, -.03); S.shopMouse.apply({ up: 1.0 }, 0, 0); shop.add(S.shopMouse.root);
  // objets dynamiques réutilisables
  S.makeCap = () => { const g = new THREE.Group(); add(g, rb(.33, .1, .33, .035), M('#d4552b'), [0, .05, 0]); add(g, rb(.3, .025, .16, .01), M('#d4552b'), [0, .012, .2]); add(g, bx(.04, .03, .04), M('#fff'), [0, .11, 0]); return g; };
  S.makeLeaf = () => { const g = new THREE.Group(); add(g, rb(.5, .02, .34, .01), M('#4aa05a', { r: .8 }), [0, 0, 0]).rotation.z = .25; return g; };
  return S;
}

// applique un environnement mélangé
export function applyEnv(S, e, focus) {
  S.hemi.color.copy(asColor(e.hs)); S.hemi.groundColor.copy(asColor(e.hg)); S.hemi.intensity = e.hi;
  S.sun.color.copy(asColor(e.sun)); S.sun.intensity = e.si; const d = new THREE.Vector3(...e.sd).normalize(); S.sunDir = d;
  const [fx, fz, fr] = focus; S.sun.target.position.set(fx, 0, fz); S.sun.position.set(fx + d.x * 40, d.y * 40, fz + d.z * 40); S.sun.target.updateMatrixWorld();
  const c = S.sun.shadow.camera; c.left = -fr; c.right = fr; c.top = fr; c.bottom = -fr; c.near = 1; c.far = 100; c.updateProjectionMatrix();
  S.fog.color.copy(asColor(e.fog)); S.fog.near = e.fogN; S.fog.far = e.fogF;
  const u = S.sky.mat.uniforms; u.uTop.value.copy(asColor(e.top)); u.uMid.value.copy(asColor(e.mid)); u.uBot.value.copy(asColor(e.bot)); u.uSun.value.copy(d); u.uSunCol.value.copy(asColor(e.sun)); u.uSunAmt.value = e.sunGlow; u.uMoonAmt.value = e.moon;
  S.stars.material.opacity = clamp(e.stars); S.cloudMat.color.copy(asColor(e.cloud));
  S.winMat.emissiveIntensity = e.win; S.lampMat.emissiveIntensity = e.lamp * 2.2; S.lampPools.forEach(p => { p.material.opacity = e.lamp * .45; });
}

// ============================================================ LA VILLE (histoire « doro ») ============================================================
function coinTexture() {
  const cv = newCanvas(256, 256), c = cv.getContext('2d'); const g = c.createRadialGradient(100, 90, 10, 128, 128, 128); g.addColorStop(0, '#fff0a0'); g.addColorStop(1, '#dc9a26');
  c.fillStyle = g; c.beginPath(); c.arc(128, 128, 126, 0, 7); c.fill(); c.strokeStyle = '#a8701a'; c.lineWidth = 10; c.beginPath(); c.arc(128, 128, 106, 0, 7); c.stroke();
  c.strokeStyle = 'rgba(255,244,180,.85)'; c.lineWidth = 5; c.beginPath(); c.arc(128, 128, 117, 0, 7); c.stroke();
  c.fillStyle = '#9c6616'; c.beginPath(); c.arc(124, 128, 62, 0, 7); c.fill(); c.fillStyle = '#f2c14a'; c.beginPath(); c.arc(148, 116, 58, 0, 7); c.fill();       // croissant de lune = la nuit
  c.fillStyle = '#9c6616'; for (const [x, y, r] of [[170, 150, 9], [186, 120, 6], [150, 168, 6]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  return canvasTex(cv, 8);
}
export function makeCoin(r = .12) {
  const t = coinTexture(); const side = M('#e0a52f', { r: .35, x: { emissive: new THREE.Color('#6b4710'), emissiveIntensity: .25 } }); const face = M('#ffffff', { r: .4, x: { map: t, emissive: new THREE.Color('#ffffff'), emissiveMap: t, emissiveIntensity: .22 } });
  const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, r * .16, 32), [side, face, face]); m.rotation.x = Math.PI / 2; m.castShadow = true; g.add(m); return g;
}
function makeCard() {
  const cv = newCanvas(512, 324), c = cv.getContext('2d'); const g = c.createLinearGradient(0, 0, 512, 324); g.addColorStop(0, '#1d2b52'); g.addColorStop(1, '#0c1226'); c.fillStyle = g; rrect(c, 0, 0, 512, 324, 28); c.fill();
  c.fillStyle = '#e8b53a'; rrect(c, 44, 112, 84, 66, 10); c.fill(); c.strokeStyle = '#8a6416'; c.lineWidth = 3; c.beginPath(); c.moveTo(44, 145); c.lineTo(128, 145); c.moveTo(86, 112); c.lineTo(86, 178); c.stroke();
  c.fillStyle = '#f4f1ea'; c.font = FONT(900, 60); c.fillText('DORO', 44, 70); c.fillStyle = '#f2c14a'; c.font = FONT(800, 26); c.fillText('CARTE BANCAIRE', 44, 280);
  c.strokeStyle = '#f2c14a'; c.lineWidth = 6; for (let i = 1; i <= 3; i++) { c.beginPath(); c.arc(430, 150, 14 * i, -.9, .9); c.stroke(); } c.fillStyle = '#f2c14a'; c.beginPath(); c.arc(448, 232, 30, 0, 7); c.fill(); c.fillStyle = '#1d2b52'; c.beginPath(); c.arc(458, 224, 27, 0, 7); c.fill();
  const t = canvasTex(cv, 8); const front = new THREE.MeshStandardMaterial({ map: t, roughness: .4, emissive: new THREE.Color('#ffffff'), emissiveMap: t, emissiveIntensity: .35 }), edge = M('#101830', { r: .5 });
  const gp = new THREE.Group(); const m = new THREE.Mesh(new RoundedBoxGeometry(.34, .215, .012, 2, .01), [edge, edge, edge, edge, front, M('#0c1226')]); m.castShadow = true; gp.add(m); return gp;
}
function makeMoveBox(sz = .5) { const g = new THREE.Group(); add(g, bx(sz, sz * .8, sz * .8), M('#c8a06a', { r: .9 }), [0, sz * .4, 0]); add(g, bx(sz * .18, sz * .02, sz * .8), M('#e2cfa0', { r: .6 }), [0, sz * .81, 0]); add(g, bx(sz * 1.02, sz * .1, sz * .82), M('#b88e56', { r: .9 }), [0, sz * .62, 0]); return g; }
function makeNote() { const g = new THREE.Group(); add(g, bx(.26, .012, .13), M('#78c28a', { r: .8 }), [0, 0, 0]); add(g, bx(.07, .014, .13), M('#e8f3e6', { r: .8 }), [0, 0, 0]); add(g, new THREE.CylinderGeometry(.03, .03, .016, 14), M('#4a9a62', { r: .8 }), [0, 0, 0]); return g; }
function makeScale() {
  const g = new THREE.Group(), gold = M('#d9a33a', { r: .4 }), wood = M('#6b4a2e'); add(g, bx(.5, .05, .3), wood, [0, .025, 0]); add(g, bx(.05, .62, .05), gold, [0, .33, 0]);
  const beam = new THREE.Group(); beam.position.set(0, .66, 0); g.add(beam); add(beam, bx(.9, .04, .05), gold, [0, 0, 0]); add(beam, new THREE.SphereGeometry(.04, 12, 10), gold, [0, 0, 0]);
  const pans = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * .45, 0, 0); beam.add(p); add(p, bx(.012, .34, .012), gold, [0, -.17, 0]); add(p, new THREE.CylinderGeometry(.19, .15, .03, 22), gold, [0, -.35, 0]); return p; });
  g.userData.apply = e => { g.position.set(...e.p); g.scale.setScalar(e.s); beam.rotation.z = e.r[2]; pans.forEach(p => { p.rotation.z = -e.r[2]; }); }; g.userData.pans = pans; return g;
}
function makeVan() {
  const g = new THREE.Group(), body = M('#f1ede4', { r: .7 }), dk = M('#23252c', { r: .6 }); add(g, bx(1.9, 1.05, 1.0), body, [-.3, .8, 0]); add(g, bx(.75, .7, 1.0), body, [.9, .62, 0]); add(g, bx(.06, .38, .84), M('#3a5a7a', { r: .2 }), [1.26, .72, 0]);
  add(g, bx(1.92, .12, 1.02), M('#e5560a', { r: .6 }), [-.3, .45, 0]); for (const [x, z] of [[-.75, .52], [-.75, -.52], [.8, .52], [.8, -.52]]) { const w = add(g, new THREE.CylinderGeometry(.24, .24, .16, 18), dk, [x, .24, z]); w.rotation.x = Math.PI / 2; }
  return g;
}
function winTexture(kind) {
  const cv = newCanvas(128, 128), c = cv.getContext('2d'); const g = c.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#ffe29a'); g.addColorStop(1, '#ffb347'); c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  c.fillStyle = 'rgba(48,24,12,.93)'; const head = (x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }, body = (x, y, w, h) => { rrect(c, x - w / 2, y, w, h, w / 3); c.fill(); };
  if (kind === 'couple') { head(48, 64, 14); body(48, 80, 36, 60); head(80, 68, 13); body(80, 84, 34, 60); c.fillRect(56, 92, 18, 8); } else if (kind === 'single') { head(64, 66, 15); body(64, 82, 40, 60); }
  c.fillStyle = '#4a2f1c'; c.fillRect(60, 0, 8, 128); c.fillRect(0, 60, 128, 8); return canvasTex(cv, 4);
}
function makeTownhouse(o = {}) {
  const w = o.w ?? 3.4, d = o.d ?? 3.0, h = o.h ?? 3.3, rh = o.rh ?? 1.4, timber = '#5b3d28';
  const g = new THREE.Group(); const mP = M(o.plaster ?? '#eadfc4', { r: .95 }), mT = M(timber, { r: .8 }), mR = M(o.roof ?? '#a8432d', { r: .8 }), mD = M(o.door ?? '#6a4326', { r: .7 }), wins = [];
  const mkWin = kind => new THREE.MeshStandardMaterial({ color: '#243044', roughness: .3, emissive: new THREE.Color('#ffffff'), emissiveMap: winTexture(kind), emissiveIntensity: 0 });
  const win = (x, y, ww, hh, kind) => { const m = mkWin(kind); wins.push(m); const gp = new THREE.Group(); gp.position.set(x, y, d / 2 + .03); g.add(gp); add(gp, bx(ww + .14, hh + .14, .06), M('#e9e0cc'), [0, 0, 0]); add(gp, bx(ww, hh, .06), m, [0, 0, .04], { cast: false }); return gp; };
  add(g, bx(w, h, d), mP, [0, h / 2, 0]);
  for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) add(g, bx(.14, h, .14), mT, [x, h / 2, z]);
  for (const y of [.06, h * .5, h - .06]) { add(g, bx(w + .05, .12, .12), mT, [0, y, d / 2 + .005]); add(g, bx(.12, .12, d + .05), mT, [-w / 2 - .005, y, 0]); add(g, bx(.12, .12, d + .05), mT, [w / 2 + .005, y, 0]); }
  const gab = new THREE.Shape(); gab.moveTo(-w / 2, 0); gab.lineTo(w / 2, 0); gab.lineTo(0, rh); gab.closePath(); const gm = new THREE.Mesh(new THREE.ExtrudeGeometry(gab, { depth: d, bevelEnabled: false }), mP); gm.position.set(0, h, -d / 2); gm.castShadow = gm.receiveShadow = true; g.add(gm);
  const sl = Math.hypot(w / 2 + .25, rh), ang = Math.atan2(rh, w / 2); for (const s of [-1, 1]) { const r = add(g, bx(sl, .12, d + .5), mR, [s * (w / 4 + .06), h + rh / 2 + .05, 0]); r.rotation.z = -s * ang; }
  add(g, bx(.3, 1.0, .3), M('#7b7468'), [-w * .28, h + rh * .8, -d * .2]);
  const wk = o.winKinds || ['plain', 'plain', 'plain', 'plain', 'plain'];
  win(-1.1, .95, .55, .6, wk[0]); win(1.1, .95, .55, .6, wk[1]); win(-1.1, 2.4, .55, .6, wk[2]); win(1.1, 2.4, .55, .6, wk[3]); const bdoor = win(0, 2.35, .72, 1.1, wk[4]);
  // porte d'entrée (ouvrable si openDoor) : un panneau chaud « l'intérieur » est dévoilé quand elle s'ouvre
  let door = null; if (o.openDoor) {
    add(g, bx(.84, 1.34, .02), M('#ffe2a8', { r: 1, x: { emissive: new THREE.Color('#ffb347'), emissiveIntensity: 1.6 } }), [0, .67, d / 2 + .02], { cast: false });
    const pivot = new THREE.Group(); pivot.position.set(-.42, 0, d / 2 + .05); g.add(pivot); add(pivot, bx(.84, 1.34, .06), mD, [.42, .67, 0]); add(pivot, new THREE.SphereGeometry(.04, 8, 8), M('#d8b24a', { m: .6, r: .4 }), [.72, .66, .05]); door = pivot;
  } else { add(g, bx(.84, 1.34, .06), mD, [0, .67, d / 2 + .03]); add(g, new THREE.SphereGeometry(.04, 8, 8), M('#d8b24a', { m: .6, r: .4 }), [.28, .66, d / 2 + .08]); }
  add(g, bx(1.0, .06, .5), M('#a39d90'), [0, .03, d / 2 + .25]);                                        // seuil
  // balcon
  const bw = 1.8; add(g, bx(bw, .12, .95), M('#8a6a4a', { r: .85 }), [0, 1.62, d / 2 + .47]);
  for (let i = 0; i <= 5; i++) add(g, bx(.05, .55, .05), mT, [-bw / 2 + .04 + i * (bw - .08) / 5, 1.96, d / 2 + .9]); add(g, bx(bw, .06, .08), mT, [0, 2.26, d / 2 + .9]);
  for (const s of [-1, 1]) { for (let i = 0; i <= 2; i++) add(g, bx(.05, .55, .05), mT, [s * (bw / 2 - .04), 1.96, d / 2 + .9 - i * .43]); add(g, bx(.08, .06, .9), mT, [s * (bw / 2 - .04), 2.26, d / 2 + .47]); }
  for (let i = 0; i < 3; i++) add(g, bx(.07, .07, .07), M(['#e24b5a', '#f5c542', '#f4f1ea'][i]), [-.6 + i * .15, 1.74, d / 2 + .12], { cast: false });
  g.userData = { wins, door };
  return g;
}
function makeBank() {
  const g = new THREE.Group(); const stone = M('#e0d9c8', { r: .9 }), warm = M('#7a5a36', { r: .85, x: { emissive: new THREE.Color('#9a5f20'), emissiveIntensity: .55 } }), gold = M('#d6a232', { r: .4, x: { emissive: new THREE.Color('#5a3c0a'), emissiveIntensity: .3 } }), wood = M('#8a5a34', { r: .75 });
  const W = 9, H = 4.7, D = 4.8, AW = 4.4, AH = 2.8, AD = 2.3, side = (W - AW) / 2;
  add(g, bx(side, H, D), stone, [-(AW / 2 + side / 2), H / 2, 0]); add(g, bx(side, H, D), stone, [(AW / 2 + side / 2), H / 2, 0]); add(g, bx(AW, H - AH, D), stone, [0, AH + (H - AH) / 2, 0]);
  add(g, bx(AW, AH, D - AD), warm, [0, AH / 2, -D / 2 + (D - AD) / 2]); add(g, bx(AW, .25, AD), M('#cfc6b0', { r: .5 }), [0, .125, D / 2 - AD / 2]);        // fond chaud, plancher
  for (let i = 0; i < 3; i++) add(g, bx(AW + 1.4 + i * .5, .12, .8 + i * .25), M('#c9c2b0', { r: .9 }), [0, .06 + (2 - i) * .0, D / 2 + .35 + i * .25 + .2], { r: [0, 0, 0] }).position.y = .06 - i * .0;
  add(g, bx(W + .5, .3, D + .4), M('#c9c2b0'), [0, H + .15, 0]); const ped = new THREE.Shape(); ped.moveTo(-AW / 2 - .6, 0); ped.lineTo(AW / 2 + .6, 0); ped.lineTo(0, 1.0); ped.closePath(); const pm = new THREE.Mesh(new THREE.ExtrudeGeometry(ped, { depth: .5, bevelEnabled: false }), stone); pm.position.set(0, H + .3, D / 2 - .5); pm.castShadow = pm.receiveShadow = true; g.add(pm);
  for (const x of [-AW / 2 - .22, AW / 2 + .22]) { add(g, new THREE.CylinderGeometry(.24, .26, AH + .1, 20), stone, [x, (AH + .1) / 2, D / 2 + .05]); add(g, bx(.62, .14, .62), M('#c9c2b0'), [x, AH + .12, D / 2 + .05]); add(g, bx(.62, .14, .62), M('#c9c2b0'), [x, .07, D / 2 + .05]); }
  const sc = newCanvas(512, 128), sx = sc.getContext('2d'); sx.fillStyle = '#1d1712'; sx.fillRect(0, 0, 512, 128); sx.strokeStyle = '#d6a232'; sx.lineWidth = 8; sx.strokeRect(10, 10, 492, 108); sx.fillStyle = '#f2c14a'; sx.font = FONT(900, 84); sx.textAlign = 'center'; sx.textBaseline = 'middle'; sx.fillText('BANQUE', 256, 70);
  add(g, bx(3.6, .9, .12), new THREE.MeshStandardMaterial({ map: canvasTex(sc, 8), roughness: .6, emissive: new THREE.Color('#ffffff'), emissiveMap: canvasTex(sc, 8), emissiveIntensity: .45 }), [0, AH + .55, D / 2 + .08]);
  const sg = newCanvas(512, 160), sgx = sg.getContext('2d'); sgx.fillStyle = '#2a1d12'; sgx.fillRect(0, 0, 512, 160); sgx.strokeStyle = '#d6a232'; sgx.lineWidth = 6; sgx.strokeRect(8, 8, 496, 144); sgx.fillStyle = '#f4f1ea'; sgx.font = FONT(900, 58); sgx.textAlign = 'center'; sgx.textBaseline = 'middle'; sgx.fillText('ICI ON COMPTE', 256, 56); sgx.fillStyle = '#f2c14a'; sgx.fillText('LES DORO', 256, 118);
  const stex = canvasTex(sg, 8); const sign = add(g, bx(1.7, .54, .08), new THREE.MeshStandardMaterial({ map: stex, roughness: .6, emissive: new THREE.Color('#ffffff'), emissiveMap: stex, emissiveIntensity: .5 }), [0, 2.3, -D / 2 + (D - AD) + .08]);
  const vault = add(g, new THREE.CylinderGeometry(.82, .82, .16, 36), M('#7e8794', { r: .4, m: .3 }), [-1.35, 1.25, -D / 2 + (D - AD) + .1]); vault.rotation.x = Math.PI / 2; const rim = add(g, new THREE.TorusGeometry(.82, .07, 12, 40), gold, [-1.35, 1.25, -D / 2 + (D - AD) + .2]); add(g, new THREE.CylinderGeometry(.1, .1, .12, 14), gold, [-1.35, 1.25, -D / 2 + (D - AD) + .24]).rotation.x = Math.PI / 2;
  const cz = D / 2 - AD + 1.35; add(g, bx(3.3, .5, .5), wood, [0, .25 + .25, cz]); add(g, bx(3.45, .07, .66), gold, [0, .25 + .535, cz]); add(g, bx(3.35, .05, .12), gold, [0, .25 + .35, cz + .3]);
  g.userData = { counterY: .25 + .57, counterZ: cz, floorY: .25, tellerZ: cz - .55 };
  return g;
}

export function buildCity(scene) {
  const S = {}; atmosphere(scene, S); S.isCity = true;
  const gnd = add(scene, new THREE.PlaneGeometry(500, 500), M('#ffffff', { r: 1, x: { map: grassTex() } }), [0, 0, 0], { cast: false }); gnd.rotation.x = -Math.PI / 2;
  const street = add(scene, new THREE.PlaneGeometry(4.6, 60), M('#ffffff', { r: .95, x: { map: (() => { const t = cobbleTex(); t.repeat.set(2, 14); return t; })() } }), [0, .006, -6], { cast: false }); street.rotation.x = -Math.PI / 2;
  for (const s of [-1, 1]) { add(scene, bx(.9, .07, 60), M('#b9b2a2', { r: .9 }), [s * 2.75, .035, -6], { cast: false }); add(scene, bx(.12, .1, 60), M('#8e887a', { r: .9 }), [s * 2.31, .05, -6], { cast: false }); }
  [[-70, -90, 55, .32, '#78b068'], [10, -110, 70, .3, '#6aa65f'], [75, -85, 50, .36, '#84b86f']].forEach(([x, z, r, sy, c]) => { const h = add(scene, new THREE.SphereGeometry(r, 24, 14), M(c, { r: 1 }), [x, 0, z], { cast: false, recv: false }); h.scale.y = sy; });
  // maisons : rangées face à face ; Sacha à gauche, Léa en face
  const ZS = [5.4, 1.6, -2.2, -6.0, -9.8], plas = ['#eadfc4', '#f1e3c8', '#e7d2b0', '#efe0cb', '#dfd0b4'], roofs = ['#a8432d', '#6d4a3a', '#4a6a8a', '#9a3f2d', '#5a6a4a'], doors = ['#6a4326', '#3f5f7a', '#7a2f2f', '#4a6a4a', '#5a4a7a'];
  const kinds = ['couple', 'single', 'plain', 'couple', 'couple', 'single'];
  S.houses = {}; S.houseWins = [];
  for (const side of [-1, 1]) ZS.forEach((z, i) => {
    const id = side < 0 ? (i === 1 ? 'sacha' : 'L' + i) : (i === 1 ? 'lea' : 'R' + i); const k = j => kinds[(i * 3 + j + (side < 0 ? 0 : 2)) % kinds.length];
    const hs = makeTownhouse({ plaster: plas[(i + (side < 0 ? 0 : 2)) % 5], roof: roofs[(i * 2 + (side < 0 ? 1 : 3)) % 5], door: doors[(i + (side < 0 ? 1 : 3)) % 5], openDoor: id === 'lea', winKinds: id === 'sacha' ? ['single', 'single', 'single', 'single', 'single'] : id === 'lea' ? ['plain', 'plain', 'plain', 'plain', 'plain'] : [k(0), k(1), k(2), k(3), k(4)] });
    hs.position.set(side * 4.6, 0, z); hs.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2; scene.add(hs); S.houses[id] = hs; S.houseWins.push({ id, mats: hs.userData.wins });
    if (id === 'lea') S.leaDoor = hs.userData.door;
  });
  // porte de Léa : lueur chaude au sol quand elle s'ouvre
  const glow = add(scene, new THREE.CircleGeometry(1.5, 28), new THREE.MeshBasicMaterial({ color: '#ffb766', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), [3.0, .02, 1.6], { cast: false, recv: false }); glow.rotation.x = -Math.PI / 2; glow.scale.set(1.2, .8, 1); S.doorGlow = glow;
  S.setDoor = a => { if (S.leaDoor) S.leaDoor.rotation.y = -a; glow.material.opacity = clamp(a / .5) * .6; };
  // lampadaires, arbres
  S.lampPools = []; [[-2.55, 3.4], [2.55, -0.4], [-2.55, -4.2], [2.55, -8.0]].forEach(([x, z]) => { const l = makeLampPost(); l.position.set(x, .07, z); scene.add(l); const p = add(scene, new THREE.CircleGeometry(2.4, 28), new THREE.MeshBasicMaterial({ color: '#ffc46b', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), [x, .09, z], { cast: false, recv: false }); p.rotation.x = -Math.PI / 2; S.lampPools.push(p); });
  [[-2.7, -0.4], [2.7, 7.6], [-2.7, -8.0], [2.7, -4.2], [-2.7, 6.9]].forEach(([x, z], i) => { const t = makeTree(2.5, i * 5 + 2, i); t.position.set(x, .07, z); scene.add(t); });
  const van = makeVan(); van.position.set(2.25, .07, 5.8); van.rotation.y = Math.PI / 2; scene.add(van); S.van = van;
  // la banque au bout de la rue
  const bank = makeBank(); bank.position.set(0, 0, -15.5); scene.add(bank); S.bank = bank; S.bankInfo = { z: -15.5, ...bank.userData };
  // arrière-plan : maisons lointaines
  [[-7.5, -19, .15], [8, -20, -.2], [-12, -24, .3], [13, -25, -.1], [0, -30, 0]].forEach(([x, z, ry], i) => { const h = makeHouse({ w: 4, h: 3, plaster: plas[i % 5], roof: roofs[(i + 2) % 5], rh: 1.6 }); h.position.set(x, 0, z); h.rotation.y = ry; scene.add(h); });
  [[-14, -8, 4.2], [14, -6, 4.6], [-16, 4, 4.4], [16, 6, 4.2], [-11, -16, 4.8], [12, -14, 5]].forEach(([x, z, hh], i) => { const t = makeTree(hh, i * 3 + 1, i); t.position.set(x, 0, z); scene.add(t); });
  // objets dynamiques
  S.makeThing = (kind, v = 0) => { if (kind === 'coin') return makeCoin(.12 * (v || 1)); if (kind === 'card') return makeCard(); if (kind === 'box') return makeMoveBox(.5 * (v || 1)); if (kind === 'note') return makeNote(); if (kind === 'scale') return makeScale(); throw new Error('objet inconnu ' + kind); };
  return S;
}
