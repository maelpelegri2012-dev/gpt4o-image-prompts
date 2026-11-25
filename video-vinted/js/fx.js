// Effets partagés : halos lumineux, ombres de contact, textures de tissu procédurales.
import { THREE, M, canvasTex, rng } from './lib.js';

export const GLOWS = [];
let _glowTex = null;
export function glowTexture() {
  if (_glowTex) return _glowTex;
  _glowTex = canvasTex(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.18, 'rgba(255,255,255,.55)'); g.addColorStop(.5, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  }, 1);
  return _glowTex;
}
// list : [{p:[x,y,z], c:0xRRGGBB, s:taille monde}]
export function glowPoints(list, opacity = .9) {
  const geo = new THREE.BufferGeometry(); const pos = new Float32Array(list.length * 3), col = new Float32Array(list.length * 3), siz = new Float32Array(list.length);
  list.forEach((o, i) => { pos.set(o.p, i * 3); const c = new THREE.Color(o.c); col.set([c.r, c.g, c.b], i * 3); siz[i] = o.s; });
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('size', new THREE.BufferAttribute(siz, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { map: { value: glowTexture() }, op: { value: opacity }, scale: { value: 1000 } },
    vertexShader: `attribute float size; uniform float scale; varying vec3 vC; void main(){ vC = color; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mv; gl_PointSize = min(size * scale / -mv.z, 700.0); }`,
    fragmentShader: `uniform sampler2D map; uniform float op; varying vec3 vC; void main(){ vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(vC * t.a * op * 1.6, t.a * op); }`,
    vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  GLOWS.push(mat); const p = new THREE.Points(geo, mat); p.frustumCulled = false; p.userData.glow = true; return p;
}
// l'échelle des points dépend de la hauteur du rendu : mise à jour par main.js
export function setGlowScale(px) { GLOWS.forEach(m => { m.uniforms.scale.value = px; }); }

let _blobTex = null;
export function blobShadow(rx = .45, rz = .35, opacity = .5) {
  if (!_blobTex) _blobTex = canvasTex(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.45, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }, 1);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(rx * 2, rz * 2), new THREE.MeshBasicMaterial({ map: _blobTex, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, fog: false, toneMapped: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = .006; m.renderOrder = 1; return m;
}

// ---- textures de tissu ----
const cache = {};
function tex(key, w, h, draw, repeat) {
  if (cache[key]) return cache[key];
  const t = canvasTex(w, h, draw, 4); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (repeat) t.repeat.set(...repeat); t.colorSpace = THREE.NoColorSpace; cache[key] = t; return t;
}
export function fabricBump() {
  return tex('fabric', 128, 128, (c) => {
    const r = rng(5); c.fillStyle = '#808080'; c.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 128; i += 2) { c.fillStyle = `rgba(${r() > .5 ? 255 : 0},${r() > .5 ? 255 : 0},0,.07)`; c.fillRect(0, i, 128, 1); c.fillRect(i, 0, 1, 128); }
    for (let i = 0; i < 1400; i++) { const v = 100 + r() * 60; c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(r() * 128, r() * 128, 1.5, 1.5); }
  }, [5, 5]);
}
export function knitBump(repeat = [14, 5]) {
  return tex('knit' + repeat.join('x'), 64, 64, (c) => {
    c.fillStyle = '#707070'; c.fillRect(0, 0, 64, 64);
    for (let x = 0; x < 64; x += 8) { const g = c.createLinearGradient(x, 0, x + 8, 0); g.addColorStop(0, '#303030'); g.addColorStop(.5, '#f0f0f0'); g.addColorStop(1, '#303030'); c.fillStyle = g; c.fillRect(x, 0, 8, 64); }
    c.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 0; y < 64; y += 4) c.fillRect(0, y, 64, 1);
  }, repeat);
}
export function denimMap() {
  return tex('denim', 128, 128, (c) => {
    const r = rng(9); c.fillStyle = '#d6d6d6'; c.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 260; i++) { c.strokeStyle = `rgba(${r() > .5 ? 255 : 90},${r() > .5 ? 255 : 90},255,.10)`; c.lineWidth = 1; const x = r() * 128, y = r() * 128; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 6, y + 10); c.stroke(); }
  }, [4, 4]);
}
export function fabricMat(color, o = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? .88, metalness: 0 });
  if (o.bump !== false) { m.bumpMap = o.bumpMap || fabricBump(); m.bumpScale = o.bumpScale ?? 1.6; }
  if (o.map) m.map = o.map;
  return m;
}
export function fuzzPom(color, r = .04, seed = 2) {
  const g = new THREE.Group(); const rr = rng(seed); const m = M(color, 1);
  const base = new THREE.Mesh(new THREE.SphereGeometry(r * .8, 14, 10), m); base.castShadow = true; g.add(base);
  for (let i = 0; i < 26; i++) { const a = rr() * 6.28, b = Math.acos(1 - 2 * rr()); const s = new THREE.Mesh(new THREE.SphereGeometry(r * .36, 8, 6), m); s.position.set(Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)).multiplyScalar(r * .78); s.castShadow = true; g.add(s); }
  return g;
}
