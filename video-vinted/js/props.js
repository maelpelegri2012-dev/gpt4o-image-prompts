import { THREE, M, add, G, V3, canvasTex, rrect, clamp, lerp, rng } from './lib.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
const { Group } = THREE;
export const TEAL = '#09b1ba';
export const JC = { teal: 0x14b3a8, pink: 0xe8387c, yellow: 0xffc734, white: 0xf4f1ea, navy: 0x1d2b5e, black: 0x1a1a1f };

// ---------- veste de ski années 90 (produit vedette) ----------
export function makeJacket(o = {}) {
  const g = new Group(); const S = o.scale || 1;
  const mt = c => M(c, .86), P = G.sph(1, 32, 18);
  // cintre
  const wood = M(0xb98a52, .6);
  add(g, G.tor(.035, .006, 8, 16, Math.PI * 1.5), M(0xb8b8c0, .4, .9), { p: [0, .09, 0], r: [0, 0, Math.PI * .75] });
  add(g, G.cyl(.008, .008, .06, 8), M(0xb8b8c0, .4, .9), { p: [0, .05, 0] });
  add(g, G.box(.27, .016, .02), wood, { p: [-.12, .0, 0], r: [0, 0, -.22] }); add(g, G.box(.27, .016, .02), wood, { p: [.12, 0, 0], r: [0, 0, .22] });
  // corps matelassé, color-block
  const rows = [[-.06, .245, .125, JC.teal], [-.17, .26, .13, JC.teal], [-.28, .265, .132, JC.pink], [-.39, .265, .132, JC.pink], [-.5, .27, .13, JC.yellow], [-.6, .27, .126, JC.yellow]];
  rows.forEach(([y, w, d, c]) => add(g, P, mt(c), { p: [0, y, 0], s: [w, .066, d] }));
  add(g, G.cyl(.2, .25, .56, 28), mt(JC.pink), { p: [0, -.33, 0], s: [1.08, 1, .6] });
  // zigzag blanc sur la poitrine
  for (let i = 0; i < 6; i++) add(g, G.box(.06, .014, .012), mt(JC.white), { p: [-.14 + i * .056, -.255 + (i % 2) * .03, .126], r: [0, 0, (i % 2 ? 1 : -1) * .55] });
  // col montant noir + intérieur
  add(g, G.tor(.085, .04, 14, 28), mt(JC.black), { p: [0, -.0, 0], r: [Math.PI / 2, 0, 0] });
  add(g, G.tor(.075, .02, 10, 24), mt(JC.white), { p: [0, .01, 0], r: [Math.PI / 2, 0, 0] });
  // écusson
  const patch = canvasTex(256, 128, (c) => { c.fillStyle = '#1a1a1f'; rrect(c, 4, 4, 248, 120, 18); c.fill(); c.strokeStyle = '#ffc734'; c.lineWidth = 6; rrect(c, 12, 12, 232, 104, 12); c.stroke(); c.fillStyle = '#fff'; c.font = '900 52px "Inter Display"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ALPINE', 128, 50); c.font = '800 28px "Inter Display"'; c.fillStyle = '#ffc734'; c.fillText('SKI TEAM 92', 128, 94); });
  add(g, G.pl(.085, .042), new THREE.MeshStandardMaterial({ map: patch, roughness: .8 }), { p: [.1, -.13, .132], cast: false });
  // fermeture
  add(g, G.box(.012, .56, .006), mt(JC.black), { p: [0, -.33, .134] });
  const zip = new Group(); zip.position.set(0, -.1, .14); g.add(zip);
  add(zip, G.box(.02, .03, .01), M(0xcfcfd6, .3, .9)); add(zip, G.cap(.006, .03, 3, 6), M(0xcfcfd6, .3, .9), { p: [0, -.035, .004] });
  // manches (couleurs alternées), poignets noirs
  const slv = [];
  [-1, 1].forEach(s => {
    const sg = new Group(); sg.position.set(s * .25, -.07, 0); sg.rotation.z = s * .42; g.add(sg);
    [[-.07, JC.teal], [-.18, JC.pink], [-.29, JC.pink], [-.39, JC.teal]].forEach(([y, c], i) => add(sg, P, mt(c), { p: [0, y, 0], s: [.07 - i * .004, .06, .07 - i * .004] }));
    add(sg, G.cyl(.058, .05, .46, 18), mt(JC.pink), { p: [0, -.23, 0] });
    add(sg, G.tor(.048, .016, 10, 22), mt(JC.black), { p: [0, -.47, 0], r: [Math.PI / 2, 0, 0] });
    slv.push(sg);
  });
  // étiquette de prix pendue
  const tagT = canvasTex(256, 160, (c, cv) => { c.fillStyle = '#f6efe0'; rrect(c, 4, 4, 248, 152, 16); c.fill(); c.fillStyle = '#d33'; c.beginPath(); c.arc(128, 26, 10, 0, 6.3); c.fill(); c.fillStyle = '#222'; c.font = '900 90px "Inter Display"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(o.price || '8 €', 128, 92); });
  const tag = new Group(); tag.position.set(-.18, -.52, .15); g.add(tag);
  add(tag, G.pl(.08, .05), new THREE.MeshStandardMaterial({ map: tagT, roughness: .9, side: THREE.DoubleSide }), { p: [0, -.03, 0], cast: false });
  add(tag, G.cyl(.0015, .0015, .06, 4), M(0x333333), { p: [0, .02, 0] });
  g.scale.setScalar(S); g.userData = { zip, tag, slv };
  return g;
}
export function makeCoat(color, seed = 1) {
  const g = new Group(); const r = rng(seed);
  const mt = M(color, .9); const h = .62 + r() * .16, w = .15 + r() * .03;
  add(g, G.cap(w * .72, h - .32, 4, 14), mt, { p: [0, -h / 2 - .02, 0], s: [1.28, 1, .62] });
  add(g, G.cyl(w * .9, w * 1.12, h * .5, 16), mt, { p: [0, -h * .72, 0], s: [1.05, 1, .6] });
  [-1, 1].forEach(s => add(g, G.cap(.042, .3, 4, 10), mt, { p: [s * (w + .1), -.17 - r() * .02, 0], r: [0, 0, s * .22] }));
  add(g, G.tor(.06, .026, 8, 16), M(new THREE.Color(color).multiplyScalar(.6), .9), { p: [0, -.02, 0], r: [Math.PI / 2, 0, 0] });
  add(g, G.box(.2, .014, .012), M(0xb98a52, .6), { p: [-.06, .012, 0], r: [0, 0, -.25] }); add(g, G.box(.2, .014, .012), M(0xb98a52, .6), { p: [.06, .012, 0], r: [0, 0, .25] });
  return g;
}

// ---------- téléphone avec écran animé ----------
function jacketIcon(c, cx, cy, s) {
  c.save(); c.translate(cx, cy); c.scale(s, s);
  const col = (y, h, cc) => { c.fillStyle = cc; rrect(c, -70, y, 140, h, 14); c.fill(); };
  col(-80, 52, '#14b3a8'); col(-34, 52, '#e8387c'); col(12, 56, '#e8387c'); col(56, 36, '#ffc734');
  [-1, 1].forEach(sd => { c.save(); c.rotate(sd * .35); c.fillStyle = '#e8387c'; rrect(c, sd > 0 ? 56 : -86, -62, 30, 120, 14); c.fill(); c.restore(); });
  c.fillStyle = '#1a1a1f'; rrect(c, -34, -92, 68, 22, 10); c.fill();
  c.strokeStyle = '#fff'; c.lineWidth = 6; c.beginPath(); for (let i = 0; i < 6; i++) c.lineTo(-45 + i * 18, -20 + (i % 2) * 16); c.stroke();
  c.restore();
}
function ui(c, w, h, st) {
  const k = w / 540; c.save(); c.scale(k, k); const W = 540, H = h / k;
  c.fillStyle = '#fff'; c.fillRect(0, 0, W, H);
  const T = (s, x, y, f, col = '#222', al = 'left') => { c.font = f; c.fillStyle = col; c.textAlign = al; c.textBaseline = 'middle'; c.fillText(s, x, y); };
  c.fillStyle = '#f3f3f3'; c.fillRect(0, 0, W, 54); T('18:07', 30, 28, '800 22px "Inter Display"');
  const p = st.p || 0;
  if (st.screen === 'camera') {
    c.fillStyle = '#111'; c.fillRect(0, 54, W, H - 54);
    const g = c.createLinearGradient(0, 100, 0, 800); g.addColorStop(0, '#dfe6ee'); g.addColorStop(1, '#bcc6d2'); c.fillStyle = g; rrect(c, 24, 96, W - 48, 720, 30); c.fill();
    jacketIcon(c, W / 2, 440, 2.4);
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 2; [1, 2].forEach(i => { c.beginPath(); c.moveTo(24 + (W - 48) * i / 3, 96); c.lineTo(24 + (W - 48) * i / 3, 816); c.stroke(); c.beginPath(); c.moveTo(24, 96 + 720 * i / 3); c.lineTo(W - 24, 96 + 720 * i / 3); c.stroke(); });
    c.fillStyle = '#fff'; c.beginPath(); c.arc(W / 2, H - 150, 52, 0, 6.3); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 6; c.beginPath(); c.arc(W / 2, H - 150, 66, 0, 6.3); c.stroke();
    if (st.flash) { c.fillStyle = `rgba(255,255,255,${st.flash})`; c.fillRect(0, 0, W, H); }
  } else if (st.screen === 'listing') {
    T('Vendre un article', W / 2, 78, '900 34px "Inter Display"', '#222', 'center');
    c.fillStyle = '#f0f9fa'; rrect(c, 28, 110, 150, 150, 18); c.fill(); jacketIcon(c, 103, 185, .62);
    [0, 1].forEach(i => { c.fillStyle = '#eef0f2'; rrect(c, 194 + i * 112, 110, 100, 150, 18); c.fill(); if (i === 0) jacketIcon(c, 244, 185, .46); });
    const title = 'Veste de ski vintage 90s Killy L'; const n = Math.floor(clamp(p * 1.6) * title.length);
    T('Titre', 34, 306, '700 24px "Inter Display"', '#888'); c.strokeStyle = TEAL; c.lineWidth = 3; rrect(c, 28, 326, W - 56, 76, 14); c.stroke();
    T(title.slice(0, n) + (n < title.length && (st.blink || 0) ? '|' : ''), 44, 365, '800 27px "Inter Display"');
    T('Description', 34, 440, '700 24px "Inter Display"', '#888');
    const chips = ['#vintage', '#90s', '#ski', '#colorblock', 'Très bon état']; let x = 28, y = 470;
    chips.forEach((s, i) => { const a = clamp((p - .55 - i * .07) / .08); if (a <= 0) return; c.font = '800 24px "Inter Display"'; const w = c.measureText(s).width + 36; if (x + w > W - 24) { x = 28; y += 62; } c.globalAlpha = a; c.fillStyle = i < 4 ? '#e1f6f7' : '#fdf0d8'; rrect(c, x, y, w, 48, 24); c.fill(); T(s, x + 18, y + 25, '800 24px "Inter Display"', i < 4 ? '#087a82' : '#8a5b00'); c.globalAlpha = 1; x += w + 12; });
    T('Prix', 34, 640, '700 24px "Inter Display"', '#888'); c.strokeStyle = '#ddd'; rrect(c, 28, 660, W - 56, 76, 14); c.stroke();
    const pr = clamp((p - .85) / .1); T(pr > 0 ? '35,00 €' : '', 44, 700, '900 34px "Inter Display"');
    const press = st.press || 0; c.fillStyle = press ? '#078b92' : TEAL; rrect(c, 28 + press * 4, 800 + press * 4, W - 56 - press * 8, 84 - press * 8, 42); c.fill(); T('Ajouter', W / 2, 842, '900 32px "Inter Display"', '#fff', 'center');
  } else if (st.screen === 'results') {
    T('Veste ski vintage', W / 2, 78, '900 32px "Inter Display"', '#222', 'center');
    const items = [['7 €', '#ffc734', 'Columbia'], ['21 €', '#14b3a8', 'Killy'], ['35 €', '#e8387c', 'Rodeo 90s'], ['79 €', '#1d2b5e', 'Fila']];
    items.forEach(([pr, cc, nm], i) => {
      const a = clamp((p - i * .12) / .15); const x = 24 + (i % 2) * 252, y = 120 + Math.floor(i / 2) * 390 + (1 - a) * 40; c.globalAlpha = a;
      c.fillStyle = '#f4f5f7'; rrect(c, x, y, 240, 370, 20); c.fill(); c.fillStyle = cc; rrect(c, x + 12, y + 12, 216, 240, 14); c.globalAlpha = a * .22; c.fill(); c.globalAlpha = a; jacketIcon(c, x + 120, y + 132, .8);
      T(pr, x + 18, y + 290, '900 40px "Inter Display"'); T(nm, x + 18, y + 335, '700 24px "Inter Display"', '#777'); c.globalAlpha = 1;
    });
    const hl = clamp((p - .6) / .2); if (hl > 0) { c.strokeStyle = TEAL; c.lineWidth = 6; rrect(c, 20, 116, 504, 760, 24); c.globalAlpha = hl; c.stroke(); c.globalAlpha = 1; }
  } else if (st.screen === 'sold') {
    T('Messages', W / 2, 78, '900 32px "Inter Display"', '#222', 'center');
    const a = clamp(p / .2), s = 1 + .06 * Math.sin(p * 20) * (1 - clamp(p / .6));
    c.save(); c.translate(W / 2, 270); c.scale(s * a, s * a); c.fillStyle = TEAL; rrect(c, -230, -90, 460, 180, 30); c.fill();
    T('🎉 Vendu !', 0, -34, '900 46px "Inter Display"', '#fff', 'center'); T('Ta veste de ski est vendue', 0, 20, '700 28px "Inter Display"', '#fff', 'center'); T('+ 35,00 €', 0, 62, '900 38px "Inter Display"', '#fff', 'center'); c.restore();
    const msgs = [['Salut, toujours dispo ?', 0], ['Oui ! Envoi demain 📦', 1], ['Top, je réserve !', 0]];
    msgs.forEach(([m, me], i) => { const b = clamp((p - .3 - i * .14) / .1); if (b <= 0) return; c.globalAlpha = b; c.font = '700 28px "Inter Display"'; const w = c.measureText(m).width + 44; const x = me ? W - 28 - w : 28; c.fillStyle = me ? TEAL : '#eceff1'; rrect(c, x, 440 + i * 100, w, 70, 35); c.fill(); T(m, x + 22, 476 + i * 100, '700 28px "Inter Display"', me ? '#fff' : '#222'); c.globalAlpha = 1; });
  }
  c.restore();
}
export function makePhone(o = {}) {
  const g = new Group(); const S = o.scale || 1;
  add(g, new RoundedBoxGeometry(.076, .158, .0085, 4, .012), M(0x17181c, .35, .5), {});
  const tex = canvasTex(540, 1170, (c) => ui(c, 540, 1170, { screen: 'camera' }), 8);
  const scr = add(g, G.pl(.068, .1473), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), { p: [0, 0, .0044], cast: false });
  add(g, G.cyl(.011, .011, .003, 20), M(0x0c0c10, .3, .8), { p: [-.016, .06, -.006], r: [Math.PI / 2, 0, 0] });
  add(g, G.cyl(.004, .004, .0035, 12), M(0x223344, .1, .9), { p: [-.016, .06, -.0068], r: [Math.PI / 2, 0, 0] });
  g.scale.setScalar(S);
  const ctx = tex.userData.canvas.getContext('2d');
  g.userData = { show: (st) => { ui(ctx, 540, 1170, st); tex.needsUpdate = true; } };
  return g;
}

// ---------- colis, pièces, ordinateur, trépied ----------
export function makeParcel(w = .46, h = .12, d = .34) {
  const g = new Group(); const card = M(0xc89a62, .9), dark = M(0xa97c47, .9);
  add(g, G.box(w, h, d), card, {});
  add(g, G.box(w * .16, h + .002, d + .002), M(0xe9d7ae, .5), { p: [0, 0, 0] });
  const lab = canvasTex(256, 160, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 256, 160); c.fillStyle = '#111'; for (let i = 0; i < 28; i++) c.fillRect(20 + i * 7 + (i % 3), 20, 3 + (i % 2) * 2, 48); c.font = '800 20px "Inter Display"'; c.fillText('MONDIAL RELAY', 20, 100); c.font = '600 16px "Inter Display"'; c.fillText('Colis 0,8 kg · Vinted Go', 20, 128); });
  add(g, G.pl(.16, .1), new THREE.MeshStandardMaterial({ map: lab, roughness: .8 }), { p: [w * .22, h / 2 + .002, .02], r: [-Math.PI / 2, 0, .1], cast: false });
  return g;
}
export function makeCoin(r = .05) {
  const t = canvasTex(128, 128, (c) => { const gr = c.createRadialGradient(64, 54, 6, 64, 64, 62); gr.addColorStop(0, '#ffe58a'); gr.addColorStop(1, '#f2b01c'); c.fillStyle = gr; c.fillRect(0, 0, 128, 128); c.strokeStyle = '#c98a0b'; c.lineWidth = 8; c.beginPath(); c.arc(64, 64, 50, 0, 6.3); c.stroke(); c.fillStyle = '#b67a08'; c.font = '900 70px "Inter Display"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('€', 64, 68); });
  const mats = [M(0xf2b01c, .3, .9), new THREE.MeshStandardMaterial({ map: t, roughness: .3, metalness: .7 }), new THREE.MeshStandardMaterial({ map: t, roughness: .3, metalness: .7 })];
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, r * .16, 32), mats); m.castShadow = true; m.receiveShadow = true; return m;
}
export function makeLaptop(screenTex) {
  const g = new Group(); add(g, G.box(.34, .012, .23), M(0xb9bcc4, .35, .8), {});
  const lid = new Group(); lid.position.set(0, .006, -.115); lid.rotation.x = -.35; g.add(lid);
  add(lid, G.box(.34, .22, .008), M(0xb9bcc4, .35, .8), { p: [0, .11, 0] });
  if (screenTex) add(lid, G.pl(.32, .2), new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false }), { p: [0, .11, .0045], cast: false });
  return g;
}
export function makeRingTripod(h = 1.35) {
  const g = new Group(); const mt = M(0x222226, .5, .6);
  for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3; add(g, G.cyl(.012, .01, h * .7, 8), mt, { p: [Math.sin(a) * .13, h * .33, Math.cos(a) * .13], r: [Math.cos(a) * .2, 0, -Math.sin(a) * .2] }); }
  add(g, G.cyl(.015, .015, h * .72, 10), mt, { p: [0, h * .66, 0] });
  const ring = add(g, G.tor(.15, .018, 10, 40), M(0xffffff, .3, 0, { emissive: 0xfff6e6, emissiveIntensity: 2.2 }), { p: [0, h, 0], cast: false });
  add(g, G.cyl(.012, .012, .08, 8), mt, { p: [0, h, -.02], r: [Math.PI / 2, 0, 0] });
  g.userData.ring = ring; return g;
}
export function textPlane(w, h, draw, px = 512) {
  const t = canvasTex(px, Math.round(px * h / w), draw);
  return new THREE.Mesh(G.pl(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: .85, transparent: true }));
}

export function makeFolded() {
  const g = new Group();
  [[JC.teal, 0], [JC.pink, .055], [JC.yellow, .11]].forEach(([c, y]) => add(g, new RoundedBoxGeometry(.4, .06, .3, 3, .022), M(c, .88), { p: [0, y, 0] }));
  add(g, new RoundedBoxGeometry(.1, .062, .302, 2, .02), M(JC.black, .85), { p: [-.12, .055, 0] });
  add(g, G.box(.13, .012, .09), M(0x1a1a1f, .8), { p: [.08, .142, .05], r: [0, .2, 0] });
  return g;
}
