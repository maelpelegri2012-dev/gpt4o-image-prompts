// Décor « studio » : sol, grille, lumières, halo, poussière — deux ambiances (sombre / clair)
import { THREE, PAL, newCanvas, canvasTex, toon } from './core.js';
import { dust } from './props.js';

export const THEME_DEF = {
  dark:  { bg: '#0b0b0e', fog: [9, 34], floor: '#17171d', grid: '#ffffff', gridOp: .07, hemi: ['#ffffff', '#6f6f7c', .95], key: 2.1, rim: ['#cfd6ff', 1.35], glow: .22, ring: PAL.orange, vign: .38, dustOp: .55 },
  light: { bg: '#e8e4db', fog: [9, 34], floor: '#d8d3c8', grid: '#000000', gridOp: .08, hemi: ['#ffffff', '#b9b4a8', 1.25], key: 2.0, rim: ['#ffffff', .7], glow: 0, ring: PAL.orange, vign: .10, dustOp: .25 },
  orange: { bg: '#ff6a13', fog: [9, 34], floor: '#e45a08', grid: '#000000', gridOp: .10, hemi: ['#fff3e8', '#b8581f', 1.3], key: 1.9, rim: ['#ffd7b8', 1.0], glow: 0, ring: '#0b0b0e', vign: .12, dustOp: .0 },
};

export function buildWorld(scene) {
  const g = new THREE.Group(); scene.add(g);
  const hemi = new THREE.HemisphereLight('#fff', '#777', 1); scene.add(hemi);
  const key = new THREE.DirectionalLight('#ffffff', 2); key.position.set(-2.6, 4.4, 3.8); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -3.6, right: 3.6, top: 3.6, bottom: -3.6, near: .5, far: 16 }); key.shadow.bias = -.0005; key.shadow.radius = 5; key.shadow.normalBias = .02; scene.add(key); scene.add(key.target);
  const rim = new THREE.DirectionalLight('#cfd6ff', 1.3); rim.position.set(2.8, 2.8, -3.4); scene.add(rim);
  // sol
  const floorMat = new THREE.MeshToonMaterial({ color: '#17171d', gradientMap: toon('#fff', { steps: [.78, .9, 1] }).gradientMap });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(40, 96), floorMat); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor);
  // grille (texture répétée)
  const gc = newCanvas(512, 512), gx = gc.getContext('2d'); gx.strokeStyle = '#fff'; gx.lineWidth = 3; gx.strokeRect(1.5, 1.5, 509, 509); gx.lineWidth = 1.5; gx.beginPath(); gx.moveTo(256, 0); gx.lineTo(256, 512); gx.moveTo(0, 256); gx.lineTo(512, 256); gx.stroke();
  const gt = canvasTex(gc, 16); gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set(20, 20);
  const gridMat = new THREE.MeshBasicMaterial({ map: gt, transparent: true, opacity: .07, depthWrite: false, color: '#fff', toneMapped: false }); const grid = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), gridMat); grid.rotation.x = -Math.PI / 2; grid.position.y = .002; g.add(grid);
  // anneau de scène + halo arrière
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.18, 1.215, 96), new THREE.MeshBasicMaterial({ color: PAL.orange, transparent: true, opacity: .9, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = .004; g.add(ring);
  const hc = newCanvas(256, 256), hx = hc.getContext('2d'); const gr = hx.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, 'rgba(255,106,19,.9)'); gr.addColorStop(.45, 'rgba(255,106,19,.28)'); gr.addColorStop(1, 'rgba(255,106,19,0)'); hx.fillStyle = gr; hx.fillRect(0, 0, 256, 256);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: canvasTex(hc), transparent: true, depthWrite: false, opacity: .22, toneMapped: false })); halo.position.set(0, 1.9, -5.5); g.add(halo);
  const ringBack = new THREE.Mesh(new THREE.TorusGeometry(1.5, .014, 10, 120), new THREE.MeshBasicMaterial({ color: PAL.orange, toneMapped: false })); ringBack.position.set(0, 1.55, -2.6); g.add(ringBack);
  const dst = dust(70, [7, 4.2, 6], 5); dst.position.set(0, 0, 0); g.add(dst);
  function setTheme(name, t = 0) {
    const d = THEME_DEF[name] || THEME_DEF.dark;
    scene.background = new THREE.Color(d.bg); scene.fog = new THREE.Fog(d.bg, d.fog[0], d.fog[1]);
    floorMat.color.set(d.floor); gridMat.color.set(d.grid); gridMat.opacity = d.gridOp; hemi.color.set(d.hemi[0]); hemi.groundColor.set(d.hemi[1]); hemi.intensity = d.hemi[2]; key.intensity = d.key; rim.color.set(d.rim[0]); rim.intensity = d.rim[1];
    halo.visible = d.glow > 0; halo.material.opacity = d.glow; ring.material.color.set(d.ring); ringBack.material.color.set(d.ring); dst.material.opacity = d.dustOp; dst.visible = d.dustOp > 0;
    const p = dst.geometry.attributes.position, b = dst.userData.base; for (let i = 0; i < p.count; i++) { p.setXYZ(i, b[i * 3] + Math.sin(t * .3 + i) * .08, b[i * 3 + 1] + ((t * .05 + i * .13) % 1) * .3 - .15 + Math.sin(t * .5 + i * 2) * .05, b[i * 3 + 2]); } p.needsUpdate = true;
    return d;
  }
  return { group: g, setTheme, key, rim, hemi, ring, ringBack, halo };
}
