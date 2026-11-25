import * as THREE from 'three';
export { THREE };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = t => { t = clamp(t); return 1 - Math.pow(1 - t, 3); };
export const easeIO = t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
export const pop = t => { t = clamp(t); const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
export function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
export function M(color, rough = .75, metal = 0, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
}
export function add(parent, geom, mat, o = {}) {
  const m = new THREE.Mesh(geom, mat);
  if (o.p) m.position.set(...o.p);
  if (o.s) m.scale.set(...(Array.isArray(o.s) ? o.s : [o.s, o.s, o.s]));
  if (o.r) m.rotation.set(...o.r);
  m.castShadow = o.cast !== false; m.receiveShadow = o.recv !== false;
  parent.add(m); return m;
}
export const G = {
  sph: (r, w = 28, h = 20, ...rest) => new THREE.SphereGeometry(r, w, h, ...rest),
  cap: (r, l, s = 6, rs = 14) => new THREE.CapsuleGeometry(r, l, s, rs),
  cyl: (rt, rb, h, s = 24) => new THREE.CylinderGeometry(rt, rb, h, s),
  tor: (R, r, rs = 12, ts = 36, arc = Math.PI * 2) => new THREE.TorusGeometry(R, r, rs, ts, arc),
  box: (w, h, d) => new THREE.BoxGeometry(w, h, d),
  pl: (w, h) => new THREE.PlaneGeometry(w, h),
};
export function canvasTex(w, h, draw, aniso = 4) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), c);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; t.userData.canvas = c;
  return t;
}
export function rrect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
