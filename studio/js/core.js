// Studio v2 — noyau : outils maths, palette, matériaux « toon » + contours, textes sur canvas
import * as THREE from 'three';
export { THREE };
export const W = 1080, H = 1920;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
export const ease = t => { t = clamp(t); return 1 - Math.pow(1 - t, 3); };
export const easeIO = t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const pop = t => { t = clamp(t); const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
export const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export const DEG = Math.PI / 180;

// Palette de la série : noir, blanc cassé, gris, un seul accent orange (comme la photo de profil)
export const PAL = {
  ink: '#0B0B0E', ink2: '#15151A', graphite: '#24242B', line: '#33333B', gray: '#8E8E98', mist: '#CFCFD6',
  paper: '#F4F1EA', paper2: '#E7E2D8', white: '#FFFFFF', orange: '#FF6A13', orange2: '#FF9147', orangeD: '#C74A00',
  skin: '#EFC5A2', skinD: '#D99C76', cream: '#F3EBDD', creamD: '#D9CDB9', hair: '#1A1311', hairH: '#4A4048', lip: '#C8473A',
};

// ---------- matériaux « toon » (ombrage en paliers) + contour par coque inversée ----------
const _gradCache = {};
export function toonGrad(steps = [.30, .58, .82, 1]) {
  const k = steps.join(',');
  if (_gradCache[k]) return _gradCache[k];
  const d = new Uint8Array(steps.length * 4);
  steps.forEach((s, i) => { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = Math.round(255 * s); d[i * 4 + 3] = 255; });
  const t = new THREE.DataTexture(d, steps.length, 1, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true;
  return (_gradCache[k] = t);
}
export function toon(color, o = {}) {
  return new THREE.MeshToonMaterial({ color, gradientMap: toonGrad(o.steps), ...(o.extra || {}) });
}
export const OUTLINE_PX = { value: 2.0 };   // épaisseur des contours (pixels de rendu), mise à jour à chaque image
const OL_VS = `uniform float uThick; uniform float uPx;
void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vec3 n = normalize(normalMatrix * normal);
  mv.xyz += n * uThick * uPx * (-mv.z); gl_Position = projectionMatrix * mv; }`;
const OL_FS = `uniform vec3 uColor; void main(){ gl_FragColor = vec4(uColor,1.0); }`;
export const OL_PX = { value: 0.002 };       // 2*tan(fov/2)/hauteurRendu
export function outlineMat(color = '#0d0a09', px = 1) {
  return new THREE.ShaderMaterial({ vertexShader: OL_VS, fragmentShader: OL_FS, side: THREE.BackSide,
    uniforms: { uThick: { value: px * OUTLINE_PX.value }, uPx: OL_PX, uColor: { value: new THREE.Color(color) } } });
}
export function outline(mesh, px = 1, color = '#0d0a09') {
  const o = new THREE.Mesh(mesh.geometry, outlineMat(color, px)); o.renderOrder = -1; o.userData.isOutline = true; mesh.add(o); return o;
}
export function mesh(parent, geom, mat, o = {}) {
  const m = new THREE.Mesh(geom, mat);
  if (o.p) m.position.set(...o.p);
  if (o.s) m.scale.set(...(Array.isArray(o.s) ? o.s : [o.s, o.s, o.s]));
  if (o.r) m.rotation.set(...o.r);
  m.castShadow = o.cast !== false; m.receiveShadow = o.recv !== false;
  if (o.ol) outline(m, o.ol === true ? 1 : o.ol, o.olc);
  if (parent) parent.add(m); return m;
}
export const G = {
  sph: (r, w = 36, h = 24, ...a) => new THREE.SphereGeometry(r, w, h, ...a),
  cap: (r, l, s = 8, rs = 20) => new THREE.CapsuleGeometry(r, l, s, rs),
  cyl: (rt, rb, h, s = 40) => new THREE.CylinderGeometry(rt, rb, h, s),
  tor: (R, r, rs = 16, ts = 64, arc = Math.PI * 2) => new THREE.TorusGeometry(R, r, rs, ts, arc),
  box: (w, h, d) => new THREE.BoxGeometry(w, h, d),
  pl: (w, h) => new THREE.PlaneGeometry(w, h),
};

// ---------- canvas / texte ----------
export const FONT = (w, s) => `${w} ${s}px "Inter Display","Inter",sans-serif`;
export function newCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
export function canvasTex(c, aniso = 8) {
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}
export function rrect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
// texte avec retour à la ligne ; renvoie la hauteur utilisée. o: size, weight, color, align, lh (interligne), maxW
export function wrapText(ctx, text, x, y, o = {}) {
  const size = o.size || 40, lh = (o.lh || 1.18) * size; ctx.font = FONT(o.weight || 800, size); ctx.fillStyle = o.color || '#fff';
  ctx.textAlign = o.align || 'left'; ctx.textBaseline = 'alphabetic';
  const lines = []; String(text).split('\n').forEach(par => {
    const ws = par.split(' '); let cur = '';
    ws.forEach(w => { const t = cur ? cur + ' ' + w : w; if (o.maxW && ctx.measureText(t).width > o.maxW && cur) { lines.push(cur); cur = w; } else cur = t; });
    lines.push(cur);
  });
  if (o.measure) return lines.length * lh;
  lines.forEach((l, i) => ctx.fillText(l, x, y + i * lh));
  return lines.length * lh;
}
// texte avec segments colorés : « mot *accent* mot » -> accent en orange
export function richLine(ctx, text, x, y, o = {}) {
  const size = o.size || 40; ctx.font = FONT(o.weight || 800, size); ctx.textBaseline = 'alphabetic';
  const parts = text.split('*'); const ws = parts.map(p => ctx.measureText(p).width); const tot = ws.reduce((a, b) => a + b, 0);
  let cx = o.align === 'center' ? x - tot / 2 : o.align === 'right' ? x - tot : x; ctx.textAlign = 'left';
  parts.forEach((p, i) => { ctx.fillStyle = i % 2 ? (o.accent || PAL.orange) : (o.color || '#fff'); ctx.fillText(p, cx, y); cx += ws[i]; });
  return tot;
}
export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// ---------- chargement des polices ----------
export async function loadFonts() {
  const faces = [[800, 'ExtraBold'], [900, 'Black'], [700, 'Bold'], [600, 'SemiBold']];
  for (const [w, n] of faces) { const f = new FontFace('Inter Display', `url(/fonts/InterDisplay-${n}.otf)`, { weight: String(w) }); await f.load(); document.fonts.add(f); }
  await document.fonts.ready;
}
