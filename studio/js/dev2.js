import { THREE, W, H, OL_PX, loadFonts, PAL } from './core.js';
import { makeCard } from './cards.js';
import * as PR from './props.js';
await loadFonts();
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(PAL.ink2);
const cam = new THREE.PerspectiveCamera(30, W / H, .1, 100);
scene.add(new THREE.HemisphereLight('#ffffff', '#7a7a88', 1.15));
const key = new THREE.DirectionalLight('#ffffff', 2.2); key.position.set(-2.2, 4, 3.4); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: .5, far: 14 }); key.shadow.bias = -.0004; scene.add(key);
const rim = new THREE.DirectionalLight('#cfd6ff', 1.3); rim.position.set(2.5, 2.6, -3); scene.add(rim);
const floor = new THREE.Mesh(new THREE.CircleGeometry(12, 64), new THREE.MeshToonMaterial({ color: '#1b1b21' })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
let cur = [];
window.snap = cfg => {
  cur.forEach(o => scene.remove(o)); cur = [];
  for (const it of cfg.items) {
    let o, tick;
    if (it.type === 'card') { const cd = makeCard(it.spec); cd.draw(it.lt ?? 9); o = cd.group; }
    else if (it.type === 'bars') { o = PR.bars3d(it.spec); o.userData.update(it.lt ?? 9); }
    else if (it.type === 'flow') { o = PR.flow3d(it.spec); o.userData.update(it.lt ?? 9); }
    else if (it.type === 'pins') { o = PR.pinMap(it.spec); o.userData.update(it.lt ?? 9); }
    else if (it.type === 'word') o = PR.word3d(it.text, it.opt || {});
    else if (it.type === 'tag') o = PR.priceTag(it.text, it.opt || {});
    else o = PR[it.type](...(it.args || []));
    o.position.set(...(it.pos || [0, 0, 0])); o.rotation.set(...(it.rot || [0, 0, 0])); if (it.s) o.scale.setScalar(it.s); scene.add(o); cur.push(o);
  }
  const c = cfg.cam; cam.fov = c.f; cam.aspect = W / H; cam.updateProjectionMatrix(); cam.position.set(...c.p); cam.lookAt(...c.l); OL_PX.value = 2 * Math.tan(cam.fov * Math.PI / 360) / H;
  renderer.render(scene, cam); return renderer.domElement.toDataURL('image/png').slice(22);
};
window.ready = true;
