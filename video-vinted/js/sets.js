import { THREE, M, add, G, V3, canvasTex, rrect, clamp, lerp, rng } from './lib.js';
import { makeCoat, makeRingTripod, makeLaptop, makeParcel, textPlane, makeJacket } from './props.js';
import { glowPoints, blobShadow } from './fx.js';
import { buildChar, walkPose, face, resetPose } from './chars.js';
const { Group } = THREE;
const bulbMat = (c, i = 3) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i, roughness: .4 });

function brickTex(base, mortar, w = 256) {
  const t = canvasTex(w, w, (c) => {
    c.fillStyle = mortar; c.fillRect(0, 0, w, w); const rh = w / 16, rw = w / 4;
    const r = rng(5);
    for (let y = 0; y < 16; y++) for (let x = -1; x < 5; x++) { const o = (y % 2) * rw / 2; const sh = (r() - .5) * 26; c.fillStyle = `rgb(${base[0] + sh},${base[1] + sh * .6},${base[2] + sh * .5})`; c.fillRect(x * rw + o + 2, y * rh + 2, rw - 4, rh - 4); }
  }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function woodTex(a = '#b98650', b = '#a5733f') {
  const t = canvasTex(512, 512, (c) => { const r = rng(9); for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? a : b; c.fillRect(0, i * 64, 512, 64); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, i * 64, 512, 3); for (let k = 0; k < 6; k++) c.fillRect(r() * 512, i * 64, 2, 64); } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
export function snowSystem(count, box, size = .05, speed = 1.0, seed = 3) {
  const r = rng(seed); const pos = new Float32Array(count * 3); const base = [];
  for (let i = 0; i < count; i++) base.push([r() * box.x, r() * box.y, r() * box.z, .6 + r() * .8, r() * 6.28]);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size, sizeAttenuation: true, transparent: true, opacity: .92, depthWrite: false }));
  pts.frustumCulled = false;
  const update = (t, cx = 0, cz = 0) => {
    for (let i = 0; i < count; i++) { const b = base[i]; let y = (b[1] - t * speed * b[3] * 1.2) % box.y; if (y < 0) y += box.y;
      pos[i * 3] = cx - box.x / 2 + (b[0] + Math.sin(t * .8 + b[4]) * .3) % box.x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = cz - box.z / 2 + b[2]; }
    geo.attributes.position.needsUpdate = true;
  };
  return { pts, update };
}

// ============================ RUE ENNEIGÉE (nuit) ============================
export function buildStreet() {
  const g = new Group(); const L = [];
  const snow = M(0xe6eef8, .95), road = M(0x2c303a, .85), walk = M(0xd8e2ee, .95);
  add(g, G.pl(120, 80), snow, { p: [0, 0, 0], r: [-Math.PI / 2, 0, 0], cast: false });
  add(g, G.pl(120, 7), road, { p: [0, .01, 4.6], r: [-Math.PI / 2, 0, 0], cast: false });
  add(g, G.pl(120, 3.8), M(0xb7c3d2, .9), { p: [0, .012, 4.6], r: [-Math.PI / 2, 0, 0], cast: false, s: [1, .02, 1] });
  for (let i = -9; i < 9; i++) add(g, G.box(1.2, .01, .12), M(0xf2f2f2, .8), { p: [i * 3, .02, 4.6], cast: false });
  add(g, G.box(120, .14, .25), M(0xa9b6c6, .9), { p: [0, .07, 1.2] });
  const r = rng(4);
  for (let i = 0; i < 26; i++) add(g, G.sph(.5, 12, 8), snow, { p: [-20 + r() * 40, .08, 1.45 + r() * .3], s: [1 + r() * 1.5, .35 + r() * .3, .6 + r() * .4] });
  // bâtiments
  const bt = brickTex([160, 78, 56], '#caa98f'); bt.repeat.set(4, 2.6);
  const bA = add(g, G.box(10, 6.4, 6), new THREE.MeshStandardMaterial({ map: bt, roughness: .9 }), { p: [-7, 3.2, -9] });
  const bt2 = brickTex([214, 196, 168], '#e8dcc6'); bt2.repeat.set(3.5, 2.6);
  add(g, G.box(9, 7.4, 6), new THREE.MeshStandardMaterial({ map: bt2, roughness: .9 }), { p: [3.5, 3.7, -9] });
  const bt3 = brickTex([80, 100, 130], '#a8b4c6'); bt3.repeat.set(4, 2.8);
  add(g, G.box(10, 6.8, 6), new THREE.MeshStandardMaterial({ map: bt3, roughness: .9 }), { p: [-17, 3.4, -9] });
  add(g, G.box(10.4, .5, 6.4), M(0xf6fbff, .95), { p: [-7, 6.55, -9] }); add(g, G.box(9.4, .5, 6.4), M(0xf6fbff, .95), { p: [3.5, 7.6, -9] }); // neige sur toits
  // vitrine + porte + enseigne RESSOURCERIE
  const win = canvasTex(512, 320, (c) => {
    const gr = c.createLinearGradient(0, 0, 0, 320); gr.addColorStop(0, '#ffd9a0'); gr.addColorStop(1, '#ffb866'); c.fillStyle = gr; c.fillRect(0, 0, 512, 320);
    const rr = rng(8); c.fillStyle = '#6b3b2a'; c.fillRect(20, 40, 472, 8);
    for (let i = 0; i < 12; i++) { c.fillStyle = ['#e8387c', '#14b3a8', '#ffc734', '#1d2b5e', '#c85a2e', '#7aa35a'][i % 6]; rrect(c, 30 + i * 38, 52, 30, 120 + rr() * 50, 10); c.fill(); }
    c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(0, 250, 512, 70);
  });
  add(g, G.pl(4.6, 2.6), new THREE.MeshBasicMaterial({ map: win, toneMapped: false }), { p: [-9.1, 1.9, -5.97], cast: false });
  add(g, G.box(4.9, .12, .12), M(0x4a2b1e, .6), { p: [-9.1, .55, -5.94] }); add(g, G.box(4.9, .12, .12), M(0x4a2b1e, .6), { p: [-9.1, 3.2, -5.94] });
  add(g, G.box(1.5, 2.8, .14), M(0x3f7d6a, .5), { p: [-5.6, 1.4, -5.97] }); add(g, G.pl(1.1, 2.1), new THREE.MeshBasicMaterial({ color: 0xffc888, toneMapped: false }), { p: [-5.6, 1.5, -5.89], cast: false });
  add(g, G.sph(.07, 10, 8), M(0xd9b24c, .3, .9), { p: [-5.1, 1.35, -5.85] });
  const sign = canvasTex(1024, 256, (c) => { c.fillStyle = '#1f5a4b'; rrect(c, 4, 4, 1016, 248, 28); c.fill(); c.strokeStyle = '#f6d98a'; c.lineWidth = 8; rrect(c, 20, 20, 984, 216, 20); c.stroke(); c.fillStyle = '#fff4d8'; c.font = '900 110px "Inter Display"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('RESSOURCERIE', 512, 104); c.fillStyle = '#f6d98a'; c.font = '700 44px "Inter Display"'; c.fillText('Vêtements · Déco · Livres · 2 € à 10 €', 512, 188); });
  add(g, G.pl(5.4, 1.35), new THREE.MeshStandardMaterial({ map: sign, roughness: .6, emissive: 0xffffff, emissiveMap: sign, emissiveIntensity: .5 }), { p: [-7.3, 4.6, -5.93], cast: false });
  const aw = canvasTex(256, 64, (c) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#fff4e0' : '#2f7d6d'; c.fillRect(i * 32, 0, 32, 64); } }); aw.wrapS = THREE.RepeatWrapping;
  add(g, G.box(5.6, .1, 1.3), new THREE.MeshStandardMaterial({ map: aw, roughness: .9 }), { p: [-7.3, 3.5, -5.4], r: [.28, 0, 0] });
  add(g, G.box(5.6, .14, 1.0), M(0xf6fbff, .95), { p: [-7.3, 3.62, -5.5], r: [.28, 0, 0] });
  // fenêtres des étages
  [[-10, 5.1], [-7.3, 5.1], [-4.6, 5.1], [1, 5.2], [3.5, 5.2], [6, 5.2], [-19, 4.4], [-16, 4.4], [-14.5, 4.4]].forEach(([x, y], i) => add(g, G.pl(1.1, 1.3), new THREE.MeshBasicMaterial({ color: i % 3 ? 0xffd08a : 0x7fa7d9, toneMapped: false }), { p: [x, y, -5.98], cast: false }));
  // POINT RELAIS en face
  add(g, G.box(12, 6.2, 6), new THREE.MeshStandardMaterial({ map: bt3, roughness: .9 }), { p: [2, 3.1, 16] });
  add(g, G.box(12.4, .5, 6.4), M(0xf6fbff, .95), { p: [2, 6.35, 16] });
  const rs = canvasTex(1024, 256, (c) => { c.fillStyle = '#ffc734'; rrect(c, 4, 4, 1016, 248, 28); c.fill(); c.fillStyle = '#1a1a1f'; c.font = '900 120px "Inter Display"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('POINT RELAIS', 512, 100); c.font = '800 46px "Inter Display"'; c.fillText('Dépôt & retrait de colis 📦', 512, 192); });
  add(g, G.pl(5.6, 1.4), new THREE.MeshStandardMaterial({ map: rs, roughness: .6, emissive: 0xffffff, emissiveMap: rs, emissiveIntensity: .45 }), { p: [2, 4.4, 12.97], r: [0, Math.PI, 0], cast: false });
  add(g, G.pl(4.2, 2.4), new THREE.MeshBasicMaterial({ color: 0xffe4b0, toneMapped: false }), { p: [-.8, 1.9, 12.96], r: [0, Math.PI, 0], cast: false });
  add(g, G.box(1.4, 2.7, .14), M(0x23232a, .5), { p: [3.6, 1.35, 12.95] }); add(g, G.pl(1.0, 2.1), new THREE.MeshBasicMaterial({ color: 0xffd9a0, toneMapped: false }), { p: [3.6, 1.45, 12.87], r: [0, Math.PI, 0], cast: false });
  // lampadaires + guirlandes
  [[-11, 1.3], [-1, 1.3], [8, 1.3]].forEach(([x, z]) => {
    add(g, G.cyl(.06, .08, 4.6, 10), M(0x2a2d34, .5, .6), { p: [x, 2.3, z] }); add(g, G.box(.7, .06, .06), M(0x2a2d34, .5, .6), { p: [x + .3, 4.6, z] });
    add(g, G.sph(.18, 14, 10), bulbMat(0xffd9a0, 4), { p: [x + .62, 4.5, z], cast: false });
    const pl = new THREE.PointLight(0xffc88a, 22, 15, 2); pl.position.set(x + .62, 4.3, z); g.add(pl); L.push(pl);
  });
  const cols = [0xffd36a, 0xff6a8a, 0x6ad7ff, 0xffd36a, 0x9aff8a];
  for (let i = 0; i < 40; i++) { const u = i / 39; add(g, G.sph(.07, 8, 6), bulbMat(cols[i % 5], 3.2), { p: [lerp(-11, 8, u), 4.6 - Math.sin(u * Math.PI) * .9 * -1 - 1.1 + Math.sin(u * Math.PI) * .0, 1.3 + Math.sin(u * 9) * .02], cast: false }); }
  for (let i = 0; i < 30; i++) { const u = i / 29; add(g, G.sph(.065, 8, 6), bulbMat(cols[(i + 2) % 5], 3), { p: [lerp(-12, -2.5, u), 3.95 - Math.sin(u * Math.PI * 6) * .06, -5.2], cast: false }); }
  for (let i = 0; i < 36; i++) { const u = i / 35; add(g, G.sph(.07, 8, 6), bulbMat(cols[i % 5], 3), { p: [-1, 4.7 - Math.sin(u * Math.PI) * .5 - .2 + 0, lerp(1.3, 13, u)], cast: false }); }
  // voiture enneigée
  const cr = new Group(); cr.position.set(6.5, 0, 5.8); cr.rotation.y = .05; g.add(cr);
  add(cr, G.box(3.6, .8, 1.6), M(0x8a2f3a, .5, .3), { p: [0, .65, 0] }); add(cr, G.box(2, .6, 1.5), M(0x2a3345, .3, .3), { p: [-.2, 1.25, 0] });
  add(cr, G.box(2.1, .22, 1.62), M(0xf6fbff, .95), { p: [-.2, 1.6, 0] }); add(cr, G.box(3.5, .12, 1.65), M(0xf6fbff, .95), { p: [.2, 1.08, 0] });
  [[-1.1, .8], [1.1, .8], [-1.1, -.8], [1.1, -.8]].forEach(([x, z]) => add(cr, G.cyl(.38, .38, .3, 20), M(0x151518, .9), { p: [x, .38, z], r: [Math.PI / 2, 0, 0] }));
  // sapins
  [[-2, -4.8], [7.5, -4.9], [-13.2, -5], [11, 10.5]].forEach(([x, z], k) => { for (let i = 0; i < 4; i++) { add(g, G.cyl(.05 + (3 - i) * .22, .2 + (3 - i) * .26, .7, 14), M(0x1f5a3c, .9), { p: [x, .9 + i * .55, z] }); add(g, G.cyl(.05, .05 + (3 - i) * .15, .22, 14), M(0xf6fbff, .95), { p: [x, 1.15 + i * .55, z] }); } add(g, G.sph(.07, 8, 6), bulbMat(0xffd36a, 4), { p: [x, 3.2, z], cast: false }); });
  const glows = [];
  [[-11, 1.3], [-1, 1.3], [8, 1.3]].forEach(([x, z]) => glows.push({ p: [x + .62, 4.5, z], c: 0xffc27a, s: 1.9 }));
  for (let i = 0; i < 40; i++) { const u = i / 39; glows.push({ p: [lerp(-11, 8, u), 4.6 - Math.sin(u * Math.PI) * .9 * -1 - 1.1, 1.3], c: cols[i % 5], s: .34 }); }
  for (let i = 0; i < 30; i++) { const u = i / 29; glows.push({ p: [lerp(-12, -2.5, u), 3.95 - Math.sin(u * Math.PI * 6) * .06, -5.2], c: cols[(i + 2) % 5], s: .3 }); }
  for (let i = 0; i < 36; i++) { const u = i / 35; glows.push({ p: [-1, 4.7 - Math.sin(u * Math.PI) * .5 - .2, lerp(1.3, 13, u)], c: cols[i % 5], s: .32 }); }
  glows.push({ p: [-9.1, 1.9, -5.4], c: 0xffb866, s: 5.5 }, { p: [-5.6, 1.5, -5.4], c: 0xffc888, s: 3.2 }, { p: [-7.3, 4.6, -5.5], c: 0xfff1cc, s: 4.2 }, { p: [2, 4.4, 12.5], c: 0xffd35a, s: 4.2 }, { p: [-.8, 1.9, 12.5], c: 0xffd9a0, s: 5 });
  [[-2, -4.8], [7.5, -4.9], [-13.2, -5], [11, 10.5]].forEach(([x, z]) => glows.push({ p: [x, 3.2, z], c: 0xffd36a, s: .8 }));
  g.add(glowPoints(glows, .85));
  // bonhomme de neige
  { const sm = new Group(); sm.position.set(-1.6, 0, -3.6); g.add(sm); const sw = M(0xf6fbff, .95); add(sm, G.sph(.42, 20, 14), sw, { p: [0, .38, 0] }); add(sm, G.sph(.31, 20, 14), sw, { p: [0, .96, 0] }); add(sm, G.sph(.22, 18, 12), sw, { p: [0, 1.4, 0] });
    add(sm, G.cyl(.01, .045, .2, 8), M(0xff7a2a, .6), { p: [0, 1.4, .24], r: [Math.PI / 2, 0, 0] }); [-1, 1].forEach(sx => add(sm, G.sph(.025, 8, 6), M(0x111111, .6), { p: [sx * .08, 1.46, .19] }));
    add(sm, G.cyl(.13, .17, .22, 16), M(0x23232a, .8), { p: [0, 1.66, 0] }); add(sm, G.cyl(.2, .2, .03, 16), M(0x23232a, .8), { p: [0, 1.56, 0] });
    add(sm, G.cyl(.215, .215, .06, 18), M(0xe8387c, .9), { p: [0, 1.2, 0], s: [1, 1, 1] }); [-1, 1].forEach(sx => add(sm, G.cyl(.015, .015, .5, 6), M(0x4a3020, .9), { p: [sx * .44, 1.02, 0], r: [0, 0, sx * -1.1] })); }
  // passants lointains
  const npcA = buildChar({ skin: 0xe0b090, hair: 0x6a4a2a, jacket: 0x7a2d3a, jacket2: 0x8a3a4a, pants: 0x2a2d36, boots: 0x222222, scarf: 0xe8e0d0, hat: 'beanie', hatColor: 0x2f6b5a, pom: 0xffffff, seed: 21, eye: 0x4a3a2a });
  const npcB = buildChar({ skin: 0x8d5a3b, hair: 0x151010, jacket: 0x3a7ca5, jacket2: 0x4a8cb5, pants: 0x3a3a40, boots: 0x4a3a30, scarf: 0xe8503a, hat: 'curls', hatColor: 0xffc734, seed: 31, eye: 0x2a1a10, lashes: true });
  [npcA, npcB].forEach(n => { n.root.traverse(o => { if (o.isMesh) o.castShadow = false; }); g.add(n.root); });
  const mkCar = (c) => { const cr = new Group(); add(cr, G.box(3.6, .8, 1.6), M(c, .45, .35), { p: [0, .65, 0], cast: false }); add(cr, G.box(2, .6, 1.5), M(0x2a3345, .3, .3), { p: [-.2, 1.25, 0], cast: false });
    [[-1.1, .8], [1.1, .8], [-1.1, -.8], [1.1, -.8]].forEach(([x, z]) => add(cr, G.cyl(.38, .38, .3, 16), M(0x151518, .9), { p: [x, .38, z], r: [Math.PI / 2, 0, 0], cast: false }));
    [-.5, .5].forEach(z => add(cr, G.box(.08, .16, .3), bulbMat(0xfff2c8, 4), { p: [1.8, .72, z], cast: false })); [-.5, .5].forEach(z => add(cr, G.box(.06, .12, .26), bulbMat(0xff2a2a, 2.5), { p: [-1.8, .72, z], cast: false }));
    cr.add(glowPoints([{ p: [2.1, .72, -.5], c: 0xfff0c0, s: 1.6 }, { p: [2.1, .72, .5], c: 0xfff0c0, s: 1.6 }, { p: [-2.0, .72, -.5], c: 0xff3030, s: .7 }, { p: [-2.0, .72, .5], c: 0xff3030, s: .7 }], .9)); return cr; };
  const carA = mkCar(0x2e5d8a), carB = mkCar(0xd9a441); g.add(carA, carB); carB.rotation.y = Math.PI;
  const sn = snowSystem(1800, { x: 36, y: 9, z: 30 }, .075, 1.0);
  g.add(sn.pts);
  const moon = new THREE.DirectionalLight(0x9fb8ff, 1.5); moon.position.set(-4, 10, 8); moon.target.position.set(-5, 0, 0); g.add(moon, moon.target);
  moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); Object.assign(moon.shadow.camera, { left: -9, right: 9, top: 7, bottom: -7, near: 1, far: 30 }); moon.shadow.bias = -.0005; moon.shadow.normalBias = .03;
  const hemi = new THREE.HemisphereLight(0x6f8bc4, 0x2a3040, .85); g.add(hemi);
  const glow = new THREE.PointLight(0xffb868, 30, 11, 2); glow.position.set(-8, 2.2, -3); g.add(glow);
  const glow2 = new THREE.PointLight(0xffc888, 16, 9, 2); glow2.position.set(3, 2.4, 10.8); g.add(glow2);
  const walkNpc = (n, x0, dirx, z, t, sp, ph0) => { resetPose(n); const x = ((t * sp * dirx + x0 + 60) % 80) - 40; n.root.position.set(x, 0, z); n.root.rotation.y = dirx > 0 ? Math.PI / 2 : -Math.PI / 2; walkPose(n, x * 4.6 * (dirx > 0 ? 1 : -1) + ph0); face(n, t, { smile: .4 }); };
  return { group: g, bg: 0x14203a, fog: [0x14203a, 14, 52], exposure: 1.1, moon,
    update: (t, cam) => { sn.update(t, cam ? cam.position.x : -4, cam ? cam.position.z - 6 : 0);
      walkNpc(npcA, -6, 1, 9.8, t, 1.05, 0); walkNpc(npcB, 20, -1, 10.6, t, 1.15, 1.2);
      carA.position.set(((t * 3.4 + 10 + 60) % 80) - 40, 0, 3.2); carB.position.set(((-t * 3.0 + 25 + 80) % 80) - 40, 0, 6.2); } };
}

// ============================ RESSOURCERIE (intérieur) ============================
export function buildThrift() {
  const g = new Group();
  const ft = woodTex('#a8764a', '#966539'); ft.repeat.set(3, 2);
  add(g, G.pl(16, 12), new THREE.MeshStandardMaterial({ map: ft, roughness: .75 }), { r: [-Math.PI / 2, 0, 0], cast: false });
  const wt = brickTex([196, 150, 120], '#e6d6c2'); wt.repeat.set(5, 2.4);
  add(g, G.box(16, 3.8, .2), new THREE.MeshStandardMaterial({ map: wt, roughness: .9 }), { p: [0, 1.9, -6] });
  add(g, G.box(.2, 3.8, 12), M(0xe9dcc8, .9), { p: [-8, 1.9, 0] }); add(g, G.box(.2, 3.8, 12), M(0xe9dcc8, .9), { p: [8, 1.9, 0] });
  add(g, G.box(16, .2, 12), M(0x3a2c24, .9), { p: [0, 3.8, 0] });
  for (let i = -3; i <= 3; i++) add(g, G.box(.2, .25, 12), M(0x4a382d, .8), { p: [i * 2.4, 3.62, 0] });
  // enseigne murale
  const prices = textPlane(3.6, .9, (c) => { c.fillStyle = '#fff4d8'; rrect(c, 4, 4, 504, 120, 20); c.fill(); c.fillStyle = '#c0392b'; c.font = '900 70px "Inter Display"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('VÊTEMENTS 2 € – 10 €', 256, 68); }, 512);
  prices.position.set(-2.6, 2.7, -5.88); g.add(prices);
  // portants + manteaux
  const rack = (x0, x1, z, n, seed) => {
    const rr = rng(seed); const mt = M(0x2a2a30, .4, .8);
    add(g, G.cyl(.02, .02, x1 - x0, 10), mt, { p: [(x0 + x1) / 2, 1.55, z], r: [0, 0, Math.PI / 2] });
    [x0, x1].forEach(x => { add(g, G.cyl(.02, .02, 1.55, 8), mt, { p: [x, .78, z] }); add(g, G.box(.12, .03, .9), mt, { p: [x, .02, z] }); });
    const pal = [0x9a7a5e, 0x4f6b96, 0xb64a4a, 0x5f8a69, 0xd9b878, 0x40404a, 0x9a72b0, 0xe08a3a, 0x6fa0b5, 0xe8e2d4, 0xe8387c, 0x14b3a8];
    for (let i = 0; i < n; i++) { const c = makeCoat(pal[Math.floor(rr() * pal.length)], seed * 31 + i); c.position.set(x0 + .3 + i * ((x1 - x0 - .6) / (n - 1)), 1.5, z + (rr() - .5) * .06); c.rotation.y = (rr() - .5) * .3; g.add(c); }
  };
  rack(-6.4, -1.2, -3.4, 16, 3); rack(-6.8, -1.6, -.4, 16, 4); rack(-6.4, -1.4, 2.6, 15, 5);
  // étagères + piles
  const sh = M(0x6e4a2e, .8);
  [.5, 1.3, 2.1].forEach((y, k) => { add(g, G.box(.5, .05, 5), sh, { p: [7.5, y, -2] }); const rr = rng(20 + k); for (let i = 0; i < 6; i++) { const c = [0xe8387c, 0x14b3a8, 0xffc734, 0x1d2b5e, 0xf4f1ea, 0xc85a2e][Math.floor(rr() * 6)]; add(g, G.box(.36, .12 + rr() * .1, .62), M(c, .95), { p: [7.45, y + .09 + rr() * .02, -4.3 + i * .78] }); add(g, G.box(.34, .1, .6), M(0xdedede, .95), { p: [7.45, y + .2 + .1, -4.3 + i * .78] }); } });
  add(g, G.box(.5, 2.4, 5), sh, { p: [7.9, 1.2, -2], cast: false });
  // comptoir + caisse
  add(g, G.box(2.4, 1.0, .8), M(0x7c5236, .7), { p: [3.6, .5, -4.6] }); add(g, G.box(2.5, .06, .9), M(0xd9c7a8, .6), { p: [3.6, 1.03, -4.6] });
  add(g, G.box(.5, .3, .4), M(0x2a2a30, .5, .5), { p: [3.1, 1.2, -4.6] }); add(g, G.box(.34, .22, .02), new THREE.MeshBasicMaterial({ color: 0x7fe0c0, toneMapped: false }), { p: [3.1, 1.42, -4.4], r: [-.3, 0, 0], cast: false });
  // caisses, plantes, fauteuil
  for (let i = 0; i < 4; i++) add(g, G.box(.7, .4, .5), M(0xa97c47, .9), { p: [-7.3, .2 + (i % 2) * .4, 4.4 - i * .7 + (i > 1 ? .2 : 0)], r: [0, i * .1, 0] });
  add(g, G.box(1, .45, 1), M(0x8a3a3a, .9), { p: [5.8, .25, 3.4] }); add(g, G.box(1, .6, .25), M(0x8a3a3a, .9), { p: [5.8, .65, 3.85] });
  [[6.8, 4.8], [-7.2, -5.4]].forEach(([x, z]) => { add(g, G.cyl(.2, .15, .35, 14), M(0xc27a3a, .8), { p: [x, .18, z] }); for (let i = 0; i < 7; i++) { const a = i * .9; add(g, G.sph(.18, 10, 8), M(0x3d8a55, .85), { p: [x + Math.cos(a) * .18, .55 + (i % 3) * .2, z + Math.sin(a) * .18], s: [1, 1.6, .5], r: [0, a, .3] }); } });
  // chapeaux accrochés + bottes + miroir
  { const rr = rng(33); for (let i = 0; i < 9; i++) { const c = [0xe8387c, 0x14b3a8, 0xffc734, 0x1d2b5e, 0xe08a3a, 0x5f8a69, 0xb64a4a][Math.floor(rr() * 7)]; add(g, G.cyl(.012, .012, .14, 6), M(0x4a3020, .9), { p: [-7.82, 2.1, -4.6 + i * .5], r: [0, 0, Math.PI / 2] });
      add(g, G.sph(.12, 14, 10, 0, Math.PI * 2, 0, Math.PI * .55), M(c, .95), { p: [-7.7, 2.05, -4.6 + i * .5], s: [1, 1.1, 1] }); add(g, G.sph(.035, 8, 6), M(0xffffff, 1), { p: [-7.7, 2.2, -4.6 + i * .5] }); }
    add(g, G.box(.4, .06, 4.4), M(0x6e4a2e, .8), { p: [-7.7, .45, 1.9] });
    for (let i = 0; i < 6; i++) { const bc = [0x6b4a30, 0x2a2a30, 0xc27a3a, 0xe8e2d4, 0x8a3a3a, 0x3d4f6b][i]; add(g, G.cyl(.075, .08, .3, 14), M(bc, .5), { p: [-7.7, .65, .3 + i * .7] }); add(g, G.sph(.09, 12, 10), M(bc, .5), { p: [-7.6, .53, .3 + i * .7], s: [1.5, .8, 1] }); }
    const mir = new Group(); mir.position.set(7.88, 1.5, 3.6); mir.rotation.y = -Math.PI / 2; g.add(mir); add(mir, G.tor(.55, .05, 10, 40), M(0xd9b24c, .3, .8), { s: [1, 1.5, 1] }); add(mir, G.pl(1.05, 1.58), new THREE.MeshStandardMaterial({ color: 0xcfe3ee, roughness: .05, metalness: .6, emissive: 0x6a8ca0, emissiveIntensity: .35 }), { p: [0, 0, .01], cast: false, s: [1, 1, 1] });
    for (let i = 0; i < 16; i++) add(g, G.sph(.05, 8, 6), bulbMat([0xffd36a, 0xff7a9a, 0x7ad7ff][i % 3], 3.5), { p: [-7.5 + i * .95, 3.3 + Math.sin(i * 1.1) * .08, -5.8], cast: false }); }
  // luminaires
  const L = [];
  [[-3.5, 1.5], [0.5, -1.5], [4, 2]].forEach(([x, z], i) => { add(g, G.cyl(.01, .01, 1.2, 4), M(0x222222), { p: [x, 3.1, z] }); add(g, G.sph(.2, 16, 12), bulbMat(0xffd49a, 4), { p: [x, 2.45, z], cast: false });
    if (i < 2) { const p = new THREE.PointLight(0xffc27a, 20, 11, 2); p.position.set(x, 2.3, z); g.add(p); L.push(p); } });
  const key = new THREE.DirectionalLight(0xffe2b8, 3.0); key.position.set(-1, 6, 6); key.target.position.set(-3, 0, 0); g.add(key, key.target);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -8, right: 8, top: 5, bottom: -5, near: 1, far: 20 }); key.shadow.bias = -.0005; key.shadow.normalBias = .03;
  g.add(glowPoints([...[[-3.5, 1.5], [.5, -1.5], [4, 2]].map(([x, z]) => ({ p: [x, 2.45, z], c: 0xffd49a, s: 1.8 })), ...[...Array(16)].map((_, i) => ({ p: [-7.5 + i * .95, 3.3 + Math.sin(i * 1.1) * .08, -5.8], c: [0xffd36a, 0xff7a9a, 0x7ad7ff][i % 3], s: .26 })), { p: [3.1, 1.42, -4.4], c: 0x7fe0c0, s: .7 }], .85));
  g.add(new THREE.HemisphereLight(0xfff0dc, 0x8a6a50, 1.7));
  return { group: g, bg: 0x2a1f18, fog: [0x2a1f18, 12, 30], exposure: 1.15, update: () => { }, slots: { rackJacket: V3(-3.9, 1.5, 2.6) } };
}

// ============================ APPARTEMENT / STUDIO PHOTO ============================
export function buildHome(extra = {}) {
  const g = new Group();
  const ft = woodTex('#c79a63', '#b8884f'); ft.repeat.set(3, 2);
  add(g, G.pl(12, 9), new THREE.MeshStandardMaterial({ map: ft, roughness: .65 }), { r: [-Math.PI / 2, 0, 0], cast: false });
  add(g, G.box(12, 3.2, .2), M(0xf1e9dc, .92), { p: [0, 1.6, -3.6] }); add(g, G.box(.2, 3.2, 9), M(0xede3d3, .92), { p: [-6, 1.6, 0] }); add(g, G.box(.2, 3.2, 9), M(0xede3d3, .92), { p: [6, 1.6, 0] });
  add(g, G.box(12, .2, 9), M(0xf6f2ea, .95), { p: [0, 3.2, 0] });
  add(g, G.box(12, .12, .06), M(0xd9cdb8, .8), { p: [0, .06, -3.48] });
  // fenêtre nuit + neige
  const nt = canvasTex(512, 384, (c) => {
    const gr = c.createLinearGradient(0, 0, 0, 384); gr.addColorStop(0, '#0f1b3d'); gr.addColorStop(1, '#2d4a7a'); c.fillStyle = gr; c.fillRect(0, 0, 512, 384);
    const r = rng(2); for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(255,255,255,${.35 + r() * .6})`; c.beginPath(); c.arc(r() * 512, r() * 384, 1 + r() * 4, 0, 6.3); c.fill(); }
    for (let i = 0; i < 26; i++) { c.fillStyle = ['rgba(255,210,120,.9)', 'rgba(255,120,150,.8)', 'rgba(120,210,255,.8)'][i % 3]; c.beginPath(); c.arc(30 + r() * 450, 300 + r() * 70, 5 + r() * 8, 0, 6.3); c.fill(); }
    c.fillStyle = '#e8eef8'; c.fillRect(0, 350, 512, 40);
  });
  const WX = 2.0; add(g, G.pl(2.6, 1.95), new THREE.MeshBasicMaterial({ map: nt, toneMapped: false }), { p: [WX, 1.75, -3.49], cast: false });
  const fm = M(0xffffff, .5); add(g, G.box(2.8, .1, .12), fm, { p: [WX, 2.78, -3.48] }); add(g, G.box(2.8, .12, .22), fm, { p: [WX, .74, -3.42] });
  [WX - 1.4, WX + 1.4].forEach(x => add(g, G.box(.1, 2.1, .12), fm, { p: [x, 1.76, -3.48] })); add(g, G.box(.06, 2.0, .1), fm, { p: [WX, 1.76, -3.46] }); add(g, G.box(2.6, .06, .1), fm, { p: [WX, 1.76, -3.46] });
  [WX - 1.75, WX + 1.75].forEach((x, i) => add(g, G.cyl(.13, .15, 2.4, 14), M(0xd98a4a, .95), { p: [x, 1.7, -3.2], s: [1, 1, .4] }));
  // guirlande lumineuse (fairy lights)
  for (let i = 0; i < 44; i++) { const u = i / 43; add(g, G.sph(.04, 8, 6), bulbMat([0xffd36a, 0xfff2cf, 0xffb14a][i % 3], 3.5), { p: [lerp(-5.5, 5.5, u), 2.95 - Math.sin(u * Math.PI * 5) * .12 - Math.sin(u * Math.PI) * .05, -3.45], cast: false }); }
  // canapé + tapis + coussins
  add(g, G.cyl(1.7, 1.7, .03, 40), M(0xe8d4b8, 1), { p: [-2.6, .02, .4], cast: false });
  add(g, new THREE.BoxGeometry(2.4, .5, 1.0), M(0x4a6b8a, .95), { p: [-3.6, .3, -1.7] }); add(g, G.box(2.4, .7, .25), M(0x4a6b8a, .95), { p: [-3.6, .7, -2.12] });
  [-1, 1].forEach(s => add(g, G.box(.25, .55, 1.0), M(0x3f5d7a, .95), { p: [-3.6 + s * 1.2, .42, -1.7] }));
  [[0xe8387c, -4.2], [0xffc734, -3.2], [0x14b3a8, -3.0]].forEach(([c, x], i) => add(g, G.sph(.26, 14, 10), M(c, .95), { p: [x, .72, -1.7], s: [1, .9, .35], r: [0, 0, (i - 1) * .3] }));
  // plantes
  [[-5.4, -3], [5.7, -1.6], [-5.3, 3]].forEach(([x, z]) => { add(g, G.cyl(.25, .18, .45, 16), M(0xe9e1d2, .8), { p: [x, .23, z] }); for (let i = 0; i < 12; i++) { const a = i * .8; add(g, G.sph(.2, 10, 8), M(0x2f8a52, .8), { p: [x + Math.cos(a) * .22, .75 + (i % 4) * .22, z + Math.sin(a) * .22], s: [1, 1.8, .45], r: [0, a, .25] }); } });
  // sapin de Noël
  for (let i = 0; i < 4; i++) add(g, G.cyl(.05 + (3 - i) * .16, .18 + (3 - i) * .2, .55, 16), M(0x1f5a3c, .9), { p: [5.1, .75 + i * .42, 2.8] });
  const r = rng(6); for (let i = 0; i < 18; i++) { const h = .5 + r() * 1.3, a = r() * 6.28, rad = (1.9 - h) * .26; add(g, G.sph(.035, 8, 6), bulbMat([0xff4a6a, 0xffd36a, 0x6ad7ff][i % 3], 3), { p: [5.1 + Math.cos(a) * rad, .5 + h, 2.8 + Math.sin(a) * rad], cast: false }); }
  add(g, G.sph(.07, 8, 6), bulbMat(0xffd36a, 5), { p: [5.1, 2.4, 2.8], cast: false });
  // étagère murale + déco + cadres
  add(g, G.box(1.4, .05, .3), M(0x8a6240, .7), { p: [-4.7, 1.85, -3.4] }); [0xe8387c, 0x14b3a8, 0xffc734, 0x1d2b5e].forEach((c, i) => add(g, G.box(.1, .3 + (i % 2) * .08, .22), M(c, .9), { p: [-5.1 + i * .12, 2.03, -3.4] }));
  [[4.5, 2.2, 0xe8387c], [-2.9, 2.0, 0x14b3a8]].forEach(([x, y, c], i) => { add(g, G.box(.7, .9, .04), M(0xffffff, .6), { p: [x + (i ? 0 : 0), y, -3.5] }); add(g, G.box(.58, .78, .045), M(c, .8), { p: [x, y, -3.48] }); });
  // bureau + ordinateur
  add(g, G.box(1.6, .06, .8), M(0xd9b98a, .6), { p: [4.7, .78, -2.8] }); [[-.7, -.3], [.7, -.3], [-.7, .3], [.7, .3]].forEach(([x, z]) => add(g, G.box(.06, .78, .06), M(0x2a2a30, .5, .5), { p: [4.7 + x, .39, -2.8 + z] }));
  const lt = canvasTex(512, 320, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 512, 320); c.fillStyle = '#09b1ba'; c.fillRect(0, 0, 512, 40); c.fillStyle = '#fff'; c.font = '800 24px "Inter Display"'; c.fillText('Mes ventes', 16, 28); const cs = ['#14b3a8', '#e8387c', '#ffc734', '#1d2b5e', '#c85a2e', '#7aa35a']; for (let i = 0; i < 8; i++) { c.fillStyle = '#f1f3f5'; rrect(c, 14 + (i % 4) * 122, 58 + Math.floor(i / 4) * 130, 112, 120, 10); c.fill(); c.fillStyle = cs[i % 6]; rrect(c, 20 + (i % 4) * 122, 64 + Math.floor(i / 4) * 130, 100, 74, 8); c.fill(); c.fillStyle = '#222'; c.font = '900 22px "Inter Display"'; c.fillText(['35 €', '21 €', '79 €', '7 €'][i % 4], 24 + (i % 4) * 122, 164 + Math.floor(i / 4) * 130); } });
  const lap = makeLaptop(lt); lap.position.set(4.6, .81, -2.8); lap.rotation.y = .1; g.add(lap);
  add(g, G.cyl(.015, .015, .5, 8), M(0x222226, .5, .6), { p: [5.3, 1.05, -3.0] }); add(g, G.cyl(.14, .1, .1, 14), bulbMat(0xfff0c8, 2.2), { p: [5.25, 1.34, -3.0], r: [0, 0, .5], cast: false });
  // anneau lumineux + trépied
  const ring = makeRingTripod(1.38); ring.position.set(-.9, 0, 1.3); ring.rotation.y = Math.PI; g.add(ring);
  // mur de prise de vue : crochet
  add(g, G.pl(2.2, 2.4), M(0xf6f1e6, .95), { p: [-1.0, 1.5, -3.49], cast: false }); add(g, G.cyl(.03, .03, .09, 10), M(0xb8b8c0, .4, .9), { p: [-1.0, 2.0, -3.42], r: [Math.PI / 2, 0, 0] });
  // portant de vêtements
  add(g, G.cyl(.015, .015, 1.7, 8), M(0xd9d9de, .4, .8), { p: [4.6, 1.45, .4], r: [0, 0, Math.PI / 2], s: [1, 1, 1] });
  [3.8, 5.4].forEach(x => { add(g, G.cyl(.015, .015, 1.45, 8), M(0xd9d9de, .4, .8), { p: [x, .73, .4] }); add(g, G.box(.1, .02, .6), M(0xd9d9de, .4, .8), { p: [x, .01, .4] }); });
  [[0x6b5a4e], [0x3d4f6b], [0x8a3a3a], [0xb89a62], [0x4a6b52]].forEach(([c], i) => { const k = makeCoat(c, 40 + i); k.position.set(4.0 + i * .3, 1.45, .4); k.rotation.y = .2; g.add(k); });
  // table d'emballage
  add(g, G.box(1.5, .06, .8), M(0xd9b98a, .6), { p: [2.2, .82, 1.9] }); [[-.65, -.3], [.65, -.3], [-.65, .3], [.65, .3]].forEach(([x, z]) => add(g, G.box(.06, .82, .06), M(0x2a2a30, .5, .5), { p: [2.2 + x, .41, 1.9 + z] }));
  const p1 = makeParcel(.5, .14, .38); p1.position.set(2.0, .92, 1.9); p1.rotation.y = 0; g.add(p1);
  const tapeM = M(0xe9d7ae, .5); add(g, G.tor(.05, .022, 10, 20), tapeM, { p: [2.85, .88, 1.75], r: [Math.PI / 2, 0, 0] });
  add(g, G.box(.4, .05, .3), M(0xc89a62, .9), { p: [1.4, .88, 2.1], r: [0, .5, 0] });
  // détails : plaid, livres, tasse, tapis rayé
  add(g, G.box(.9, .06, .5), M(0xe8387c, .95), { p: [-4.2, .58, -1.35], r: [0, .3, 0] }); add(g, G.box(.92, .02, .15), M(0xf4f1ea, .95), { p: [-4.2, .62, -1.35], r: [0, .3, 0] });
  [[0x1d2b5e, 0], [0xffc734, .05], [0xe8387c, .1]].forEach(([c, y], i) => add(g, G.box(.34, .05, .24), M(c, .85), { p: [-2.0, .06 + y, 1.9], r: [0, .2 * i, 0] }));
  add(g, G.cyl(.05, .045, .09, 14), M(0xf4f1ea, .5), { p: [4.9, .85, -2.7] }); add(g, G.tor(.03, .008, 6, 12, Math.PI), M(0xf4f1ea, .5), { p: [4.95, .85, -2.7], r: [0, 0, -Math.PI / 2] });
  const steam = [0, 1, 2].map(i => { const m = new THREE.Mesh(G.pl(.07, .14), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .22, depthWrite: false, side: THREE.DoubleSide })); m.position.set(4.9, .95, -2.7); g.add(m); return m; });
  for (let i = 0; i < 6; i++) add(g, G.box(3.2, .004, .12), M(i % 2 ? 0xd98a4a : 0x4a6b8a, 1), { p: [-2.6, .037, -.9 + i * .3], cast: false });
  g.add(glowPoints([...[...Array(44)].map((_, i) => { const u = i / 43; return { p: [lerp(-5.5, 5.5, u), 2.95 - Math.sin(u * Math.PI * 5) * .12 - Math.sin(u * Math.PI) * .05, -3.45], c: [0xffd36a, 0xfff2cf, 0xffb14a][i % 3], s: .22 }; }), ...[...Array(18)].map((_, i) => { const rr2 = rng(6 + i); const h = .5 + rr2() * 1.3, a = rr2() * 6.28, rad = (1.9 - h) * .26; return { p: [5.1 + Math.cos(a) * rad, .5 + h, 2.8 + Math.sin(a) * rad], c: [0xff4a6a, 0xffd36a, 0x6ad7ff][i % 3], s: .2 }; }), { p: [5.1, 2.4, 2.8], c: 0xffd36a, s: .5 }, { p: [5.25, 1.34, -3.0], c: 0xfff0c8, s: 1.4 }, { p: [-.9, 1.38, 1.9], c: 0xfff2de, s: 1.2 }, { p: [WX, 1.75, -3.3], c: 0x7fa7ff, s: 3.2 }], .85));
  // lumières
  const L = [];
  [[-4.2, 2.6, -1.2, 0xffc27a, 12], [3.2, 2.5, -1.6, 0xffc88a, 12], [3, 2.6, 2.4, 0xffd09a, 10]].forEach(([x, y, z, c, i]) => { const p = new THREE.PointLight(c, i, 10, 2); p.position.set(x, y, z); g.add(p); L.push(p); });
  const rl = new THREE.PointLight(0xfff2de, 8, 6, 2); rl.position.set(-.9, 1.4, 1.0); g.add(rl);
  const key = new THREE.DirectionalLight(0xbcd0ff, 1.25); key.position.set(-1, 5, 6); key.target.position.set(0, 0, -1); g.add(key, key.target);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -7, right: 7, top: 5, bottom: -4, near: 1, far: 20 }); key.shadow.bias = -.0005; key.shadow.normalBias = .03;
  g.add(new THREE.HemisphereLight(0xfff0dc, 0x8a6e52, 1.0));
  return { group: g, bg: 0x1a1f33, fog: [0x1a1f33, 14, 30], exposure: 1.1, ring, hook: V3(-1.0, 2.0, -3.3), laptop: lap, update: (t) => steam.forEach((m, i) => { const a = (t * .5 + i / 3) % 1; m.position.y = .95 + a * .22; m.position.x = 4.9 + Math.sin(a * 6 + i) * .02; m.material.opacity = .24 * (1 - a); m.scale.set(1 + a, 1 + a, 1); }) };
}

// ============================ SCÈNE STUDIO (chiffres) ============================
export function buildStage() {
  const g = new Group();
  add(g, G.cyl(9, 9, .1, 64), M(0x0e3a42, .35, .1), { p: [0, -.05, 0], cast: false });
  add(g, G.cyl(1.0, 1.1, .22, 48), M(0xf2efe8, .35), { p: [0, .11, 0] });
  add(g, G.tor(1.05, .03, 10, 64), bulbMat(0x09b1ba, 2.5), { p: [0, .225, 0], r: [Math.PI / 2, 0, 0], cast: false });
  const back = canvasTex(8, 512, (c) => { const gr = c.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#0b2a31'); gr.addColorStop(.6, '#12535c'); gr.addColorStop(1, '#09b1ba'); c.fillStyle = gr; c.fillRect(0, 0, 8, 512); });
  add(g, new THREE.CylinderGeometry(14, 14, 14, 48, 1, true), new THREE.MeshBasicMaterial({ map: back, side: THREE.BackSide, toneMapped: false, fog: false }), { p: [0, 6.8, 0], cast: false });
  const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(3, 7, 5); key.target.position.set(0, 1, 0); g.add(key, key.target);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -3, near: 1, far: 20 }); key.shadow.bias = -.0005; key.shadow.normalBias = .03;
  const rim = new THREE.PointLight(0xff8a3d, 22, 12, 2); rim.position.set(-3, 2.5, -2); g.add(rim);
  const rim2 = new THREE.PointLight(0x09b1ba, 22, 12, 2); rim2.position.set(3, 2.2, -3); g.add(rim2);
  g.add(new THREE.HemisphereLight(0xcfeef2, 0x0e3a42, .9));
  const beamTex = canvasTex(8, 256, (c) => { const gr = c.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(.6, 'rgba(255,255,255,.12)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 8, 256); }, 1);
  add(g, new THREE.CylinderGeometry(.35, 1.9, 7.2, 40, 1, true), new THREE.MeshBasicMaterial({ map: beamTex, color: 0xa8f0f6, transparent: true, opacity: .28, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }), { p: [0, 3.7, 0], cast: false, recv: false });
  g.add(glowPoints([...[...Array(24)].map((_, i) => ({ p: [Math.cos(i / 24 * 6.28) * 1.05, .24, Math.sin(i / 24 * 6.28) * 1.05], c: 0x09b1ba, s: .22 })), { p: [-3, 2.5, -2], c: 0xff8a3d, s: 4 }, { p: [3, 2.2, -3], c: 0x09b1ba, s: 4 }], .8));
  const sn = snowSystem(500, { x: 14, y: 7, z: 14 }, .05, .5, 8); g.add(sn.pts);
  return { group: g, bg: 0x0b2a31, fog: [0x0b2a31, 12, 40], exposure: 1.1, update: (t) => sn.update(t, 0, 0) };
}
