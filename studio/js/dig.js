// « Creuse ! » : 4 bonshommes en bâtons creusent chacun un tunnel dans une montagne, la nuit, depuis un échafaudage à 4 étages.
// Chacun a une icône au-dessus de la tête (pas de texte) : batterie (motivation), étoile (talent), flamme rouge (obsession), couronne (ego).
// Trois abandonnent l'un après l'autre ; le rouge ne s'arrête jamais et perce la montagne pile sur le drop, de l'autre côté le soleil se lève.
// Tout est dessiné en Canvas 2D en fonction du temps (déterministe), coups de pioche calés sur les temps de la musique.
// API commune : window.ready, frameAt(t), pngAt(t), coverAt(t), timeline() — compatible render.cjs / snap.cjs. Réglages : videos/<v>/dig.json (docs/STORY_MODE.md § « Creuse ! »).
const q = new URLSearchParams(location.search); const VID = q.get('v') || 'g01';
const W = 1080, H = 1920, FPS = 60, TAU = Math.PI * 2;
const C = await (await fetch(`/videos/${VID}/dig.json`)).json();
const comp = document.createElement('canvas'); comp.width = W; comp.height = H; document.body.appendChild(comp); const cx = comp.getContext('2d');

// ---------- outils ----------
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const R = rng(C.seed || 1), rr = (a, b) => a + (b - a) * R();
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, u) => a + (b - a) * u, ease = u => u * u * (3 - 2 * u);
const easeOut = u => 1 - Math.pow(1 - u, 3), sstep = (a, b, x) => ease(clamp((x - a) / (b - a)));
const hexRgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const rgba = (h, a) => { const [r, g, b] = Array.isArray(h) ? h : hexRgb(h); return `rgba(${r | 0},${g | 0},${b | 0},${clamp(a).toFixed(3)})`; };
const mixc = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
const noise = (x, s = 0) => Math.sin(x * 1.7 + s) * .5 + Math.sin(x * 3.9 + s * 2.3) * .3 + Math.sin(x * 9.1 + s * .7) * .2;

const SPB = C.spb, beat = k => C.beat0 + k * SPB, TOTAL = C.total;
const WX = C.wallX, DEPTH = C.depth, WX1 = WX + DEPTH, FLOORS = C.floors, GROUND = C.ground, TH = C.tunnelH || 212;
const TBR = beat(C.breakthrough);                    // la percée (le drop)
const LAY = C.layers.map(([x0, k]) => [WX + x0, k]);   // couches de la montagne (profondeur → x du monde)
const MAT = x => { let m = LAY[0][1]; for (const [x0, k] of LAY) if (x >= x0) m = k; return m; };   // matière au point x (monde)
const HARD = { soil: 0, clay: 0, rock: 1, granite: 1 };

// ---------- les creuseurs ----------
const DG = C.diggers.map((d, i) => {
  const bs = []; for (const [b0, b1, st] of d.strikes) for (let b = b0; b < b1 - 1e-9; b += st) bs.push(b);
  if (d.final != null) bs.push(d.final);
  const Lc = b => { const P = d.L; if (b <= P[0][0]) return P[0][1]; for (let k = 1; k < P.length; k++) if (b <= P[k][0]) return lerp(P[k - 1][1], P[k][1], (b - P[k - 1][0]) / (P[k][0] - P[k - 1][0])); return P[P.length - 1][1]; };
  const ts = bs.map(beat), Ls = bs.map(b => d.final != null && b === d.final ? DEPTH + 60 : Lc(b));
  const restT = d.rest === 'win' ? TBR + .45 : ts[ts.length - 1] + .38;
  return { ...d, i, fy: FLOORS[i], ts, Ls, restT, ph: rr(0, TAU) };
});
const OB = DG.find(d => d.rest === 'win');
function faceAt(d, t) {               // profondeur du front de taille (avance par à-coups à chaque coup)
  let lo = 0, hi = d.ts.length; while (lo < hi) { const m = (lo + hi) >> 1; if (d.ts[m] <= t) lo = m + 1; else hi = m; }
  const i = lo - 1; if (i < 0) return 0; const prev = i ? d.Ls[i - 1] : 0; return lerp(prev, d.Ls[i], easeOut(clamp((t - d.ts[i]) / .08)));
}
const feetX = (d, t) => Math.max(WX - 78, WX + Math.min(faceAt(d, t - .14), DEPTH - 40) - 86);

// angle de la pioche (0 = vers l'avant, négatif = vers le haut) + inclinaison du buste
const TUP = -1.95, THIT = .28;
function swing(d, t) {
  let lo = 0, hi = d.ts.length; while (lo < hi) { const m = (lo + hi) >> 1; if (d.ts[m] < t) lo = m + 1; else hi = m; }
  const tn = lo < d.ts.length ? d.ts[lo] : null, tp = lo ? d.ts[lo - 1] : -1, fin = d.final != null && lo === d.ts.length - 1;
  const up = fin ? -2.55 : TUP, D = fin ? .15 : Math.min(.13, tn != null ? (tn - Math.max(tp, 0)) * .42 : .13);
  if (tn == null) { const u = clamp((t - tp) / .1); return { th: THIT - .12 * Math.sin(Math.PI * u), lean: .22 }; }
  if (tn - t < D) { const u = 1 - (tn - t) / D; return { th: lerp(up, THIT, u * u), lean: lerp(fin ? -.4 : -.12, .25, u * u) }; }
  if (tp >= 0 && t - tp < .1) { const u = (t - tp) / .1; return { th: THIT - .14 * Math.sin(Math.PI * u), lean: .25 }; }
  const a = tp >= 0 ? tp + .1 : -1, b = tn - D, u = ease(clamp((t - a) / Math.max(.01, b - a)));
  return { th: lerp(THIT, up, u), lean: lerp(.25, fin ? -.4 : -.12, u) };
}
// ---------- poses (joints relatifs aux pieds, le bonhomme regarde vers la droite) ----------
const rot = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
function ik(a, b, l1, l2, bend) {     // genou / coude entre a et b
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.min(Math.hypot(dx, dy), l1 + l2 - .01), an = Math.atan2(dy, dx), c = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
  const k = an + bend * Math.acos(c); return [a[0] + Math.cos(k) * l1, a[1] + Math.sin(k) * l1];
}
function swingPose(sw, t, ph) {
  const bob = Math.sin(t * 2.4 + ph) * 1.5, hip = [lerp(-2, 8, clamp(sw.lean + .3)), -86 + bob + 6 * Math.max(0, sw.lean)];
  const neck = add(hip, rot([0, -62], sw.lean)), head = add(neck, rot([5, -21], sw.lean * 1.2)), sh = add(neck, rot([0, 7], sw.lean));
  const dir = [Math.cos(sw.th), Math.sin(sw.th)], h1 = add(sh, [dir[0] * 54, dir[1] * 54]), h2 = add(sh, [dir[0] * 42, dir[1] * 42]);
  const fB = [-24, 0], fF = [28, 0];
  return { head, neck, hip, sh, h1, h2, e1: ik(sh, h1, 31, 31, -1), e2: ik(sh, h2, 28, 28, -1), fB, fF, kB: ik(hip, fB, 46, 46, -1), kF: ik(hip, fF, 46, 46, -1),
    pa: add(h2, [-dir[0] * 16, -dir[1] * 16]), pb: add(h1, [dir[0] * 70, dir[1] * 70]), pd: sw.th };
}
const REST = {
  sit: { head: [-2, -94], neck: [-12, -76], hip: [-16, -14], sh: [-12, -70], h1: [26, -44], h2: [22, -42], e1: [4, -52], e2: [2, -50], fB: [34, 0], fF: [44, 0], kB: [20, -44], kF: [30, -46], pa: [30, -6], pb: [118, -4], pd: .02 },
  lie: { head: [-88, -24], neck: [-66, -16], hip: [0, -12], sh: [-64, -18], h1: [-94, -36], h2: [-90, -40], e1: [-70, -44], e2: [-66, -46], fB: [44, -3], fF: [86, -10], kB: [24, -44], kF: [46, -14], pa: [96, -4], pb: [150, -96], pd: -1.4 },
  sulk: { head: [-6, -168], neck: [-2, -148], hip: [0, -86], sh: [-2, -141], h1: [12, -118], h2: [-14, -116], e1: [-22, -112], e2: [20, -110], fB: [-14, 0], fF: [14, 0], kB: [-14, -44], kF: [16, -44], pa: [-40, -3], pb: [-128, -6], pd: 3.1 },
  win: { head: [6, -170], neck: [2, -149], hip: [0, -86], sh: [2, -142], h1: [-6, -222], h2: [10, -218], e1: [-20, -184], e2: [24, -182], fB: [-20, 0], fF: [22, 0], kB: [-16, -44], kF: [18, -44], pa: [-40, -228], pb: [50, -216], pd: -.05 },
};
function poseAt(d, t) {
  const sw = swingPose(swing(d, t), t, d.ph), b = ease(clamp((t - d.restT) / .5)); if (b <= 0) return sw;
  let r = REST[d.rest]; if (d.rest === 'win') { const pump = Math.sin((t - d.restT) * 9) * 6 * clamp((t - d.restT - .4) * 2); r = { ...r, h1: add(r.h1, [0, pump]), h2: add(r.h2, [0, pump]), pa: add(r.pa, [0, pump]), pb: add(r.pb, [0, pump]), e1: add(r.e1, [0, pump * .5]), e2: add(r.e2, [0, pump * .5]) }; }
  const o = {}; for (const k in sw) o[k] = k === 'pd' ? lerp(sw.pd, r.pd, b) : [lerp(sw[k][0], r[k][0], b), lerp(sw[k][1], r[k][1], b)]; return o;
}

// ---------- texture de la montagne (calculée une fois) ----------
const TY0 = -1500, TH0 = 4000, TX0 = WX - 40, TW = DEPTH + 120;
const topY = x => -420 - 700 * Math.pow(Math.sin(clamp((x - WX) / DEPTH) * Math.PI), .8) - 90 * noise(x / 160, 3) - 40 * noise(x / 47, 8);
const edgeL = y => WX + 7 * noise(y / 60, 1) + 4 * noise(y / 17, 5), edgeR = y => WX1 + 10 * noise(y / 70, 2) + 6 * noise(y / 21, 9);
const WALL = document.createElement('canvas'); WALL.width = TW; WALL.height = TH0;
(function paintWall() {
  const g = WALL.getContext('2d'), X = x => x - TX0, Y = y => y - TY0;
  g.save(); g.beginPath(); g.moveTo(X(edgeL(TY0 + TH0)), Y(TY0 + TH0));
  for (let y = TY0 + TH0; y > topY(WX); y -= 12) g.lineTo(X(edgeL(y)), Y(y));
  for (let x = WX; x <= WX1; x += 10) g.lineTo(X(x), Y(topY(x)));
  for (let y = topY(WX1); y < TY0 + TH0; y += 12) g.lineTo(X(edgeR(y)), Y(y));
  g.closePath(); g.clip();
  const LC = { soil: '#5f4029', clay: '#4c3322', rock: '#55565d', granite: '#3b3c44' };
  for (const [x0, k] of LAY) { g.fillStyle = LC[k]; g.beginPath(); g.moveTo(X(x0 + 30 * noise(TY0 / 90, x0)), 0); for (let y = TY0; y <= TY0 + TH0; y += 20) g.lineTo(X(x0 + 34 * noise(y / 90, x0) + 14 * noise(y / 23, x0 + 1)), Y(y)); g.lineTo(TW, TH0); g.lineTo(TW, 0); g.closePath(); g.fill(); }
  for (let i = 0; i < 9000; i++) {                       // taches (grain)
    const x = rr(WX, WX1), y = rr(TY0, TY0 + TH0), m = MAT(x), r = rr(3, 16);
    g.fillStyle = m === 'soil' || m === 'clay' ? `rgba(${R() < .5 ? '255,220,180' : '0,0,0'},${rr(.03, .08).toFixed(3)})` : `rgba(${R() < .5 ? '255,255,255' : '0,0,0'},${rr(.03, .07).toFixed(3)})`;
    g.beginPath(); g.ellipse(X(x), Y(y), r, r * rr(.5, 1), rr(0, 3), 0, TAU); g.fill();
  }
  for (let i = 0; i < 2600; i++) {                       // cailloux (terre) / éclats (roche)
    const x = rr(WX, WX1), y = rr(TY0, TY0 + TH0), m = MAT(x); if (m === 'granite' && R() < .5) continue;
    const r = m === 'soil' ? rr(4, 11) : m === 'clay' ? rr(5, 15) : rr(3, 9), c = m === 'soil' ? [150, 115, 80] : m === 'clay' ? [120, 90, 68] : [130, 132, 140];
    g.fillStyle = rgba(mixc(c, [255, 255, 255], rr(0, .15)), rr(.35, .7)); g.beginPath(); g.ellipse(X(x), Y(y), r, r * rr(.55, .85), rr(0, 3), 0, TAU); g.fill();
    g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(X(x) + r * .2, Y(y) + r * .3, r * .9, r * .45, 0, 0, Math.PI); g.fill();
  }
  g.lineCap = 'round';
  for (let i = 0; i < 260; i++) {                        // racines dans la terre du bord
    let x = WX + Math.pow(R(), 1.6) * 420, y = rr(TY0 + 1300, GROUND); g.strokeStyle = `rgba(170,120,70,${rr(.25, .55).toFixed(3)})`; g.lineWidth = rr(1, 2.6); g.beginPath(); g.moveTo(X(x), Y(y));
    for (let k = 0; k < 9; k++) { x += rr(-6, 10); y += rr(8, 22); g.lineTo(X(x), Y(y)); } g.stroke();
  }
  for (let i = 0; i < 340; i++) {                        // fissures dans la roche
    let x = rr(LAY[2][0], WX1), y = rr(TY0, TY0 + TH0), a = rr(0, TAU); if (MAT(x) !== 'rock' && MAT(x) !== 'granite') continue;
    g.strokeStyle = `rgba(15,15,20,${rr(.35, .7).toFixed(3)})`; g.lineWidth = rr(1, 2.2); g.beginPath(); g.moveTo(X(x), Y(y));
    for (let k = 0; k < 7; k++) { a += rr(-.7, .7); x += Math.cos(a) * rr(8, 26); y += Math.sin(a) * rr(8, 26); g.lineTo(X(x), Y(y)); } g.stroke();
  }
  for (let i = 0; i < 90; i++) {                         // veines de quartz dans le granite
    let x = rr(LAY[3][0], WX1), y = rr(TY0, TY0 + TH0), a = rr(-.6, .6); g.strokeStyle = `rgba(225,225,240,${rr(.2, .45).toFixed(3)})`; g.lineWidth = rr(1.5, 4); g.beginPath(); g.moveTo(X(x), Y(y));
    for (let k = 0; k < 10; k++) { a += rr(-.4, .4); x += Math.cos(a) * 22; y += Math.sin(a) * 22; g.lineTo(X(x), Y(y)); } g.stroke();
  }
  for (let i = 0; i < 260; i++) { const x = rr(WX1 - 420, WX1), y = rr(TY0, TY0 + TH0); g.fillStyle = `rgba(255,${rr(190, 225) | 0},90,${rr(.4, .9).toFixed(3)})`; g.fillRect(X(x), Y(y), rr(1.5, 4), rr(1.5, 4)); }
  for (let i = 0; i < 5000; i++) { const x = rr(LAY[3][0], WX1), y = rr(TY0, TY0 + TH0); g.fillStyle = `rgba(${R() < .5 ? '210,210,220' : '10,10,14'},${rr(.25, .6).toFixed(3)})`; g.fillRect(X(x), Y(y), 2, 2); }
  let gr = g.createLinearGradient(X(WX), 0, X(WX + 70), 0); gr.addColorStop(0, 'rgba(0,0,0,.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, X(WX + 70), TH0);
  gr = g.createLinearGradient(X(WX1 - 160), 0, X(WX1), 0); gr.addColorStop(0, 'rgba(255,170,90,0)'); gr.addColorStop(1, 'rgba(255,170,90,.16)'); g.fillStyle = gr; g.fillRect(X(WX1 - 160), 0, 200, TH0);
  gr = g.createLinearGradient(0, Y(-900), 0, Y(GROUND)); gr.addColorStop(0, 'rgba(0,0,0,.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, TW, Y(GROUND));
  g.restore();
})();

// ---------- particules précalculées (terre, éclats, étincelles), événements pour le son ----------
const PART = [], STRIKES = [], DROPS = [];
for (const d of DG) d.ts.forEach((t, k) => {
  const L = d.Ls[k], prev = k ? d.Ls[k - 1] : 0, stuck = L - prev < 1 && d.final !== d.ts[k], x = WX + Math.min(prev, DEPTH), y = d.fy - 70 + rr(-30, 30), m = MAT(x + 2), hard = HARD[m], fin = d.final != null && k === d.ts.length - 1;
  STRIKES.push({ t, d: d.i, mat: m, hard, stuck, fin, x });
  const n = fin ? 70 : hard ? 7 : 10;
  for (let i = 0; i < n; i++) { const a = fin ? rr(-1.2, 1.2) : Math.PI + rr(-1.1, .9), v = fin ? rr(300, 1300) : rr(150, 520), c = hard ? (R() < .5 ? '#8b8c94' : '#62636b') : (R() < .5 ? '#7a5638' : '#a07650');
    PART.push({ t, x: fin ? WX1 - 20 : x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (fin ? 200 : 120), g: 1500, life: fin ? 1.6 : rr(.45, .8), r: fin ? rr(4, 13) : rr(2.5, 6.5), c, floor: fin ? GROUND + 200 : d.fy - 3, kind: 'chunk' }); }
  if (hard) for (let i = 0; i < (stuck ? 22 : 12); i++) { const a = Math.PI + rr(-1.4, 1.4), v = rr(300, 900); PART.push({ t, x, y: y + rr(-10, 10), vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 600, life: rr(.15, .35), r: rr(1.2, 2.4), c: R() < .5 ? '#fff3b0' : '#ffd166', kind: 'spark' }); }
  for (let i = 0; i < (fin ? 10 : 2); i++) PART.push({ t, x: x - rr(0, 20), y: y + rr(-20, 30), vx: rr(-90, -20), vy: rr(-40, 10), g: 0, life: rr(.6, 1.1), r: rr(14, 30) * (fin ? 2 : 1), c: hard ? '#9a9aa2' : '#8a6a4c', kind: 'dust' });
});
for (const d of DG) if (d.rest !== 'win') DROPS.push({ t: d.restT + .25, d: d.i });
for (let i = 0; i < 26; i++) PART.push({ t: TBR + rr(0, .4), x: WX1 + rr(-10, 30), y: OB.fy - rr(10, 200), vx: rr(80, 520), vy: rr(-300, 50), g: 1400, life: 2, r: rr(5, 16), c: R() < .5 ? '#6b6c74' : '#4a4b53', floor: GROUND + 2, kind: 'chunk' });
PART.sort((a, b) => a.t - b.t);

// ---------- caméra ----------
const CAM = (() => {        // position lissée (comme une vraie caméra qui suit le rouge) calculée image par image
  const n = Math.ceil(TOTAL * FPS) + 2, xs = new Float64Array(n); let x = 0, v = 0;
  for (let i = 0; i < n; i++) { const t = i / FPS, tg = t < (C.panFrom || 1.6) ? 0 : Math.max(0, WX + faceAt(OB, t) - (C.camLead || 610)); const k = 9, dt = 1 / FPS; v += (k * k * (tg - x) - 2 * k * v) * dt; x += v * dt; xs[i] = x; }
  return xs;
})();
function camAt(t) {
  const i = clamp(t * FPS, 0, CAM.length - 1.001), k = Math.floor(i); let x = lerp(CAM[k], CAM[k + 1], i - k) + 540, y = 960, z = 1;
  const tc = beat(C.cutFrom || 44.2), zin = sstep(tc, TBR - .05, t) * (1 - sstep(TBR, TBR + .12, t));
  const fx = WX + faceAt(OB, t) - 120, fy = OB.fy - 110; z = lerp(1, C.zoomIn || 1.5, ease(zin)); x = lerp(x, fx, zin * .7); y = lerp(y, fy, zin * .8);
  z *= 1 + .035 * sstep(beat(21), beat(22), t) * (1 - zin);
  const zo = sstep(C.outFrom || 21.05, C.outTo || 22.55, t), E = C.endView;   // vue finale : toute la montagne, les 4 tunnels
  return { x: lerp(x, E[0], zo), y: lerp(y, E[1], zo), z: lerp(z, E[2], ease(zo)) * (1 + .03 * (1 - zo) * 0) };
}
function shakeAt(t) {
  let s = 0; for (const e of STRIKES) { const d = t - e.t; if (d < 0 || d > .3) continue; s += (e.fin ? 22 : e.d === OB.i ? 3 : 1.4) * Math.exp(-d / (e.fin ? .12 : .05)); }
  return [s * Math.sin(t * 93), s * Math.cos(t * 77)];
}

// ---------- rendu ----------
const STARS = [...Array(160)].map(() => [rr(0, W), rr(0, H * .8), rr(.5, 1.8), rr(0, TAU), rr(.6, 2.5)]);
const NIGHT = [[0, '#0b0b1f'], [.42, '#1c1838'], [.62, '#3a2a4f'], [.72, '#5c3a52'], [.78, '#6e4252']];
const DAWN = [[0, '#141a3c'], [.3, '#5d5a92'], [.55, '#f2a07a'], [.66, '#ffcf86'], [.72, '#fff0c2']];
const SKY2 = document.createElement('canvas'); SKY2.width = W; SKY2.height = H;
function skyGrad(stops, y0, y1) { const g = cx.createLinearGradient(0, y0, 0, y1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; }
const sx = (w, cm) => (w - cm.x) * cm.z + W / 2, sy = (w, cm) => (w - cm.y) * cm.z + H / 2;
function drawSky(t, cm) {
  const hz = sy(GROUND, cm), top = hz - 1480 * cm.z;                  // ciel accroché à l'horizon
  cx.fillStyle = skyGrad(NIGHT, top, hz); cx.fillRect(0, 0, W, H);
  const xr = sx(WX1 + 40, cm), bk = sstep(TBR - .3, TBR + 1.2, t);
  const ramp = 1300 * cm.z, x0 = xr - ramp * .6;
  if (x0 < W) { const g2 = SKY2.getContext('2d'); g2.globalCompositeOperation = 'source-over'; g2.clearRect(0, 0, W, H);   // ciel d'aube fondu dans la nuit (masque en dégradé, sans bandes)
    const dg = g2.createLinearGradient(0, top, 0, hz); DAWN.forEach(([o, c]) => dg.addColorStop(o, c)); g2.fillStyle = dg; g2.fillRect(0, 0, W, H);
    g2.globalCompositeOperation = 'destination-in'; const mk = g2.createLinearGradient(x0, 0, x0 + ramp, 0); mk.addColorStop(0, 'rgba(0,0,0,0)'); mk.addColorStop(1, 'rgba(0,0,0,1)'); g2.fillStyle = mk; g2.fillRect(0, 0, W, H);
    cx.drawImage(SKY2, 0, 0); cx.save(); cx.beginPath(); cx.rect(Math.max(0, x0), 0, W, H); cx.clip();
    const sxp = sx(WX1 + 560, cm), syp = sy(GROUND - 120, cm), rs = 110 * cm.z, g = cx.createRadialGradient(sxp, syp, rs * .6, sxp, syp, rs * (6 + 3 * bk));   // soleil
    g.addColorStop(0, `rgba(255,236,170,${(.9).toFixed(3)})`); g.addColorStop(.25, `rgba(255,190,110,${(.35 + .2 * bk).toFixed(3)})`); g.addColorStop(1, 'rgba(255,160,90,0)'); cx.fillStyle = g; cx.fillRect(0, 0, W, H);
    cx.fillStyle = '#fff6da'; cx.beginPath(); cx.arc(sxp, syp, rs, 0, TAU); cx.fill(); cx.restore(); }
  cx.save(); cx.beginPath(); cx.rect(0, 0, Math.max(0, x0 + ramp * .5), H); cx.clip(); cx.globalCompositeOperation = 'lighter';
  for (const [x, y, r, ph, f] of STARS) { const a = .25 + .5 * Math.max(0, Math.sin(ph + t * f)); cx.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`; cx.beginPath(); cx.arc(((x - cm.x * .05 * cm.z) % W + W) % W, y * (.5 + .5 * cm.z), r, 0, TAU); cx.fill(); }
  const mx = sx(WX - 560, cm) * .35 + 235 * .65 - (cm.x - 540) * .04, my = sy(470, cm) * .4 + 440 * .6, mr = 36 * (.6 + .4 * cm.z);   // lune
  let g = cx.createRadialGradient(mx, my, mr * .8, mx, my, mr * 4); g.addColorStop(0, 'rgba(220,225,255,.28)'); g.addColorStop(1, 'rgba(200,210,255,0)'); cx.fillStyle = g; cx.fillRect(mx - mr * 4, my - mr * 4, mr * 8, mr * 8);
  cx.globalCompositeOperation = 'source-over'; cx.fillStyle = '#eceef6'; cx.beginPath(); cx.arc(mx, my, mr, 0, TAU); cx.fill(); cx.restore();
}
function drawHills(t, cm) {            // montagnes lointaines (nuit à gauche, aube à droite), légère parallaxe
  const px = .55, ox = cm.x * (1 - px);
  const layer = (pts, col) => { cx.fillStyle = col; cx.beginPath(); cx.moveTo(sx(pts[0][0] + ox, cm), sy(GROUND + 400, cm)); for (const [x, y] of pts) cx.lineTo(sx(x + ox, cm), sy(y, cm)); cx.lineTo(sx(pts[pts.length - 1][0] + ox, cm), sy(GROUND + 400, cm)); cx.closePath(); cx.fill(); };
  layer([[-2400, 1460], [-1500, 1300], [-900, 1220], [-600, 1260], [-300, 1180], [0, 1200], [300, 1340], [700, 1350], [1000, 1460]], '#191426');
  layer([[WX1 - 200, 1460], [WX1 + 200, 1330], [WX1 + 600, 1390], [WX1 + 1000, 1300], [WX1 + 1500, 1380], [WX1 + 2600, 1340], [WX1 + 3000, 1460]], '#5a3d58');
}
function drawGround(cm) {
  const y = sy(GROUND, cm); cx.fillStyle = '#100c16'; cx.fillRect(0, y, W, H - y);
  const xr = sx(WX1, cm); if (xr < W) { const g = cx.createLinearGradient(0, y, 0, y + 260 * cm.z); g.addColorStop(0, '#3a2733'); g.addColorStop(1, '#120c14'); cx.fillStyle = g; cx.fillRect(xr, y, W - xr, H - y);
    cx.strokeStyle = 'rgba(255,190,120,.5)'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(xr, y); cx.lineTo(W, y); cx.stroke(); }
}
function drawScaffold(t, cm) {
  cx.save(); cx.setTransform(cm.z, 0, 0, cm.z, W / 2 - cm.x * cm.z, H / 2 - cm.y * cm.z); cx.lineCap = 'butt';
  const top = FLOORS[0] - TH - 30, xs = [WX - 205, WX - 105];
  cx.strokeStyle = '#4b4d57'; cx.lineWidth = 6; for (const x of xs) { cx.beginPath(); cx.moveTo(x, top); cx.lineTo(x, GROUND + 30); cx.stroke(); }
  cx.strokeStyle = '#3c3e47'; cx.lineWidth = 3; for (let i = 0; i < FLOORS.length; i++) { const y0 = i ? FLOORS[i - 1] : top, y1 = FLOORS[i]; cx.beginPath(); cx.moveTo(xs[0], y0 + 8); cx.lineTo(xs[1] + 60, y1 - 8); cx.stroke(); }
  cx.beginPath(); cx.moveTo(xs[0], GROUND); cx.lineTo(xs[1] + 10, GROUND + 70); cx.stroke();
  for (const y of [top, ...FLOORS]) { cx.fillStyle = '#5a5c66'; cx.fillRect(xs[0] - 14, y, WX - xs[0] + 16, 9); cx.fillStyle = 'rgba(0,0,0,.4)'; cx.fillRect(xs[0] - 14, y + 9, WX - xs[0] + 16, 4); }
  const lx = xs[1] - 46, ly = top + 18, fl = .8 + .2 * Math.sin(t * 13) * Math.sin(t * 7.3);   // lanterne
  cx.globalCompositeOperation = 'lighter'; const g = cx.createRadialGradient(lx, ly, 2, lx, ly, 120); g.addColorStop(0, `rgba(255,200,110,${(.45 * fl).toFixed(3)})`); g.addColorStop(1, 'rgba(255,170,80,0)'); cx.fillStyle = g; cx.fillRect(lx - 120, ly - 120, 240, 240);
  cx.globalCompositeOperation = 'source-over'; cx.fillStyle = '#ffd27a'; cx.fillRect(lx - 5, ly - 8, 10, 15); cx.restore();
}
function drawWall(cm) { cx.drawImage(WALL, sx(TX0, cm), sy(TY0, cm), TW * cm.z, TH0 * cm.z); }
function tunnelPath(d, L, t, thr) {    // tunnel vu en coupe : plafond, sol, front de taille irrégulier (ou débouché net sur la falaise)
  const y0 = d.fy - TH, y1 = d.fy + 3, xL = WX - 4, xf = thr ? WX1 + 16 : WX + L; cx.beginPath(); cx.moveTo(xL, y0 + 6 * noise(xL / 50, d.i));
  for (let x = xL; x < xf; x += 18) cx.lineTo(x, y0 + 6 * noise(x / 50, d.i) + 3 * noise(x / 13, d.i + 4));
  for (let k = 0; k <= 12; k++) { const u = k / 12, y = lerp(y0, y1, u), bul = thr ? 0 : Math.sin(u * Math.PI) * 26; cx.lineTo(thr ? edgeR(y) + 16 : xf + bul + 6 * noise(y / 19 + L * .01, d.i), y); }
  for (let x = xf; x > xL; x -= 18) cx.lineTo(x, y1); cx.closePath();
}
function drawTunnels(t, cm) {
  cx.save(); cx.setTransform(cm.z, 0, 0, cm.z, W / 2 - cm.x * cm.z, H / 2 - cm.y * cm.z);
  const bk = sstep(TBR - .02, TBR + .25, t);
  for (const d of DG) {
    const L = faceAt(d, t); if (L < 1) continue; const thr = d === OB && t >= TBR;
    tunnelPath(d, L, t, thr); cx.save(); cx.clip();
    cx.fillStyle = '#140d0a'; cx.fillRect(WX - 10, d.fy - TH - 20, DEPTH + 200, TH + 40);
    const fx = feetX(d, t), lampOn = t < d.restT ? 1 : d.rest === 'win' ? 1 : .35, lx = fx + 70, ly = d.fy - 160;   // lumière de la lampe frontale
    let g = cx.createRadialGradient(lx, ly, 10, lx + 40, ly + 40, 330); g.addColorStop(0, `rgba(255,214,140,${(.42 * lampOn).toFixed(3)})`); g.addColorStop(.5, `rgba(200,140,80,${(.16 * lampOn).toFixed(3)})`); g.addColorStop(1, 'rgba(120,80,50,0)');
    cx.fillStyle = g; cx.fillRect(lx - 340, d.fy - TH - 20, 720, TH + 40);
    cx.fillStyle = 'rgba(120,90,65,.35)'; cx.fillRect(WX - 10, d.fy - 14, L + 40, 17);         // déblais au sol
    if (d === OB && L > DEPTH - 260 && !thr) { const k = clamp((L - (DEPTH - 260)) / 220); cx.globalCompositeOperation = 'lighter';   // lumière qui filtre par les fissures
      g = cx.createRadialGradient(WX + L + 30, d.fy - 100, 4, WX + L + 30, d.fy - 100, 160); g.addColorStop(0, `rgba(255,200,120,${(.35 * k).toFixed(3)})`); g.addColorStop(1, 'rgba(255,170,90,0)'); cx.fillStyle = g; cx.fillRect(WX + L - 140, d.fy - TH, 320, TH); cx.globalCompositeOperation = 'source-over'; }
    if (thr) { cx.globalCompositeOperation = 'lighter'; g = cx.createLinearGradient(WX1 + 60, 0, WX1 - 900, 0); g.addColorStop(0, `rgba(255,225,160,${(.95 * bk).toFixed(3)})`); g.addColorStop(.4, `rgba(255,180,110,${(.4 * bk).toFixed(3)})`); g.addColorStop(1, 'rgba(255,150,90,0)'); cx.fillStyle = g; cx.fillRect(WX1 - 900, d.fy - TH - 20, 1000, TH + 40); cx.globalCompositeOperation = 'source-over'; }
    cx.restore();
    tunnelPath(d, L, t, thr); cx.strokeStyle = 'rgba(0,0,0,.55)'; cx.lineWidth = 6; cx.stroke(); cx.strokeStyle = thr ? `rgba(255,200,140,${(.5 * bk).toFixed(3)})` : 'rgba(255,220,180,.08)'; cx.lineWidth = 2; cx.stroke();
  }
  cx.restore();
}
function drawFigure(d, t, cm) {
  const p = poseAt(d, t), ox = feetX(d, t), oy = d.fy, red = d === OB, P = q => [ox + q[0], oy + q[1]];
  cx.save(); cx.setTransform(cm.z, 0, 0, cm.z, W / 2 - cm.x * cm.z, H / 2 - cm.y * cm.z); cx.lineCap = 'round'; cx.lineJoin = 'round';
  cx.fillStyle = 'rgba(0,0,0,.35)'; cx.beginPath(); cx.ellipse(ox + 2, oy + 1, 44, 6, 0, 0, TAU); cx.fill();
  const body = red ? '#ffffff' : '#c3c6d0', line = (a, b, w) => { cx.beginPath(); cx.moveTo(...P(a)); cx.lineTo(...P(b)); cx.lineWidth = w; cx.stroke(); };
  if (red && t < TBR + 2) { cx.globalCompositeOperation = 'lighter'; const g = cx.createRadialGradient(ox, oy - 100, 10, ox, oy - 100, 150); g.addColorStop(0, `rgba(255,50,40,${(.22 + .1 * Math.sin(t * 9)).toFixed(3)})`); g.addColorStop(1, 'rgba(255,40,30,0)'); cx.fillStyle = g; cx.fillRect(ox - 150, oy - 250, 300, 300); cx.globalCompositeOperation = 'source-over'; }
  const pick = (w, col) => { cx.strokeStyle = col; line(p.pa, p.pb, w); const dir = [Math.cos(p.pd), Math.sin(p.pd)], pr = [-dir[1], dir[0]], hb = P(p.pb);
    cx.beginPath(); cx.moveTo(hb[0] + pr[0] * 34 - dir[0] * 6, hb[1] + pr[1] * 34 - dir[1] * 6); cx.quadraticCurveTo(hb[0] + dir[0] * 10, hb[1] + dir[1] * 10, hb[0] - pr[0] * 34 - dir[0] * 6, hb[1] - pr[1] * 34 - dir[1] * 6); cx.lineWidth = w + 2; cx.stroke(); };
  pick(9, '#141414'); pick(4.5, '#8a6a48');
  cx.strokeStyle = 'rgba(160,82,40,1)'; const hb = P(p.pb), dir = [Math.cos(p.pd), Math.sin(p.pd)], pr = [-dir[1], dir[0]];
  cx.strokeStyle = '#9da3ad'; cx.lineWidth = 5; cx.beginPath(); cx.moveTo(hb[0] + pr[0] * 32 - dir[0] * 6, hb[1] + pr[1] * 32 - dir[1] * 6); cx.quadraticCurveTo(hb[0] + dir[0] * 10, hb[1] + dir[1] * 10, hb[0] - pr[0] * 32 - dir[0] * 6, hb[1] - pr[1] * 32 - dir[1] * 6); cx.stroke();
  for (const [w, col] of [[15, '#0d0d10'], [9.5, body]]) { cx.strokeStyle = col;
    line(p.hip, p.kB, w); line(p.kB, p.fB, w); line(p.hip, p.kF, w); line(p.kF, p.fF, w); line(p.hip, p.neck, w + 1); line(p.sh, p.e2, w); line(p.e2, p.h2, w); line(p.sh, p.e1, w); line(p.e1, p.h1, w); }
  const hd = P(p.head); cx.fillStyle = '#0d0d10'; cx.beginPath(); cx.arc(hd[0], hd[1], 19, 0, TAU); cx.fill(); cx.fillStyle = body; cx.beginPath(); cx.arc(hd[0], hd[1], 15.5, 0, TAU); cx.fill();
  const fwd = d.rest === 'sulk' && t > d.restT ? -1 : 1; cx.strokeStyle = red ? '#ff2d2d' : '#1b1b20'; cx.lineWidth = 6; cx.beginPath(); cx.arc(hd[0], hd[1], 15, -2.6, -.5); cx.stroke();   // bandeau
  const lmp = [hd[0] + 13 * fwd, hd[1] - 7]; cx.globalCompositeOperation = 'lighter'; const lon = t < d.restT || d.rest === 'win' ? 1 : .3;
  const g = cx.createRadialGradient(...lmp, 1, ...lmp, 26); g.addColorStop(0, `rgba(255,230,150,${(.9 * lon).toFixed(3)})`); g.addColorStop(1, 'rgba(255,200,100,0)'); cx.fillStyle = g; cx.fillRect(lmp[0] - 26, lmp[1] - 26, 52, 52);
  cx.globalCompositeOperation = 'source-over'; cx.fillStyle = '#ffe9a6'; cx.beginPath(); cx.arc(...lmp, 3.6, 0, TAU); cx.fill();
  cx.restore();
}
// icônes (sans texte) au-dessus des têtes : batterie qui se vide, étoile, couronne qui tombe, flamme rouge qui grandit
function drawIcon(d, t, cm) {
  const p = poseAt(d, t), hx = feetX(d, t) + p.head[0], hy = d.fy + p.head[1] - 58, s = 1 / Math.pow(cm.z, .3);
  const X = sx(hx, cm), Y = sy(hy, cm) - (s - 1) * 30; if (X < -80 || X > W + 80) return;
  cx.save(); cx.translate(X, Y); cx.scale(s, s); cx.lineJoin = 'round'; cx.lineCap = 'round';
  const done = clamp((t - d.restT) / .4), nS = d.ts.filter(x => x <= t).length;
  if (d.icon === 'battery') {
    const lvl = clamp(1 - nS / d.ts.length * 1.08), blink = lvl <= .02 && Math.sin(t * 18) > 0, col = lvl > .5 ? '#5dff7a' : lvl > .2 ? '#ffd24a' : '#ff4a4a';
    cx.fillStyle = 'rgba(10,10,14,.75)'; cx.beginPath(); cx.roundRect(-30, -15, 60, 30, 6); cx.fill(); cx.strokeStyle = '#e8e8ee'; cx.lineWidth = 3.5; cx.beginPath(); cx.roundRect(-26, -12, 48, 24, 4); cx.stroke(); cx.fillStyle = '#e8e8ee'; cx.fillRect(23, -5, 5, 10);
    if (!blink) { cx.fillStyle = col; cx.fillRect(-22, -8, Math.max(lvl > .02 ? 4 : 0, 40 * lvl), 16); } if (lvl <= .02 && blink) { cx.strokeStyle = '#ff4a4a'; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(-14, -8); cx.lineTo(10, 8); cx.stroke(); }
  } else if (d.icon === 'star') {
    const a = 1 - .55 * done, sc = 1 - .25 * done; cx.globalAlpha = a; cx.scale(sc, sc); cx.fillStyle = done > .5 ? '#9a9aa6' : '#ffd84a'; cx.strokeStyle = '#1a1a1f'; cx.lineWidth = 3;
    cx.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 9 : 22, an = -Math.PI / 2 + i * Math.PI / 5 + .15 * Math.sin(t * 2); cx.lineTo(Math.cos(an) * r, Math.sin(an) * r); } cx.closePath(); cx.stroke(); cx.fill();
  } else if (d.icon === 'crown') {
    const f = clamp((t - d.restT + .1) / .7); cx.translate(18 * f, 120 * f * f); cx.rotate(1.9 * f); cx.globalAlpha = 1 - clamp((t - d.restT - .5) / .4);
    cx.fillStyle = '#ffcc3d'; cx.strokeStyle = '#1a1a1f'; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(-22, 12); cx.lineTo(-24, -10); cx.lineTo(-11, 0); cx.lineTo(0, -16); cx.lineTo(11, 0); cx.lineTo(24, -10); cx.lineTo(22, 12); cx.closePath(); cx.stroke(); cx.fill();
    cx.fillStyle = '#ff4d6d'; cx.beginPath(); cx.arc(0, 4, 3.5, 0, TAU); cx.fill();
  } else if (d.icon === 'flame') {
    const grow = (1 + .45 * sstep(beat(21), beat(44), t) * (1 - .6 * sstep(TBR, TBR + 1.5, t))) * (1 + .1 * Math.max(0, Math.sin(t * 14))), fl = Math.sin(t * 17) * 2;
    cx.scale(grow, grow); cx.globalCompositeOperation = 'lighter'; let g = cx.createRadialGradient(0, 2, 2, 0, 2, 40); g.addColorStop(0, 'rgba(255,70,40,.55)'); g.addColorStop(1, 'rgba(255,40,30,0)'); cx.fillStyle = g; cx.fillRect(-40, -38, 80, 80); cx.globalCompositeOperation = 'source-over';
    cx.fillStyle = '#ff2d2d'; cx.strokeStyle = '#1a1a1f'; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(0, 18); cx.bezierCurveTo(-20, 16, -20, -4, -8 + fl * .5, -10); cx.bezierCurveTo(-8, -2, -2, -2, 0 + fl, -24); cx.bezierCurveTo(12, -12, 20, 4, 14, 12); cx.bezierCurveTo(10, 18, 4, 18, 0, 18); cx.closePath(); cx.stroke(); cx.fill();
    cx.fillStyle = '#ffc04a'; cx.beginPath(); cx.moveTo(0, 15); cx.bezierCurveTo(-9, 13, -8, 2, -2, -2); cx.bezierCurveTo(0, 4, 4, 2, 4 + fl * .3, -6); cx.bezierCurveTo(10, 2, 9, 13, 0, 15); cx.fill();
  }
  cx.restore();
}
function drawParts(t, cm) {
  cx.save(); cx.setTransform(cm.z, 0, 0, cm.z, W / 2 - cm.x * cm.z, H / 2 - cm.y * cm.z);
  let lo = 0, hi = PART.length; while (lo < hi) { const m = (lo + hi) >> 1; if (PART[m].t < t - 2.2) lo = m + 1; else hi = m; }
  for (let i = lo; i < PART.length && PART[i].t <= t; i++) {
    const p = PART[i], d = t - p.t; if (d > p.life) continue; const a = 1 - d / p.life;
    if (p.kind === 'dust') { const r = p.r * (1 + d * 2.2); cx.fillStyle = rgba(p.c, .22 * a); cx.beginPath(); cx.arc(p.x + p.vx * d, p.y + p.vy * d, r, 0, TAU); cx.fill(); continue; }
    let x = p.x + p.vx * d, y = p.y + p.vy * d + .5 * p.g * d * d; if (p.floor != null && y > p.floor - p.r) { y = p.floor - p.r; }
    if (p.kind === 'spark') { cx.globalCompositeOperation = 'lighter'; cx.strokeStyle = rgba(p.c, a); cx.lineWidth = p.r; cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x - p.vx * .025, y - (p.vy + p.g * d) * .025); cx.stroke(); cx.globalCompositeOperation = 'source-over'; continue; }
    cx.fillStyle = rgba(p.c, Math.min(1, a * 1.6)); cx.beginPath(); cx.arc(x, y, p.r, 0, TAU); cx.fill();
  }
  cx.restore();
}
function drawRays(t, cm) {             // rayons de soleil par le trou après la percée
  const k = sstep(TBR, TBR + .6, t); if (k <= 0) return; const ox = sx(WX1 + 40, cm), oy = sy(OB.fy - TH / 2, cm);
  cx.save(); cx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 9; i++) { const a = Math.PI + (i - 4) * .09 + .03 * Math.sin(t * 1.3 + i), L = (900 + 300 * Math.sin(i * 7.1)) * cm.z, w = (60 + 30 * (i % 3)) * cm.z;
    const g = cx.createLinearGradient(ox, oy, ox + Math.cos(a) * L, oy + Math.sin(a) * L); g.addColorStop(0, `rgba(255,220,150,${(.2 * k).toFixed(3)})`); g.addColorStop(1, 'rgba(255,200,120,0)');
    cx.fillStyle = g; cx.beginPath(); cx.moveTo(ox, oy - w * .15); cx.lineTo(ox + Math.cos(a) * L - Math.sin(a) * w, oy + Math.sin(a) * L + Math.cos(a) * w); cx.lineTo(ox + Math.cos(a) * L + Math.sin(a) * w, oy + Math.sin(a) * L - Math.cos(a) * w); cx.lineTo(ox, oy + w * .15); cx.closePath(); cx.fill(); }
  cx.restore();
}
function frame(t) {
  const cm0 = camAt(t), [shx, shy] = shakeAt(t), cm = { x: cm0.x - shx / cm0.z, y: cm0.y - shy / cm0.z, z: cm0.z };
  cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalCompositeOperation = 'source-over'; cx.globalAlpha = 1;
  drawSky(t, cm); drawHills(t, cm); drawWall(cm); drawGround(cm); drawScaffold(t, cm); drawTunnels(t, cm);
  for (const d of DG) drawFigure(d, t, cm); drawParts(t, cm); drawRays(t, cm); for (const d of DG) drawIcon(d, t, cm);
  cx.setTransform(1, 0, 0, 1, 0, 0);
  const fl = t >= TBR ? .7 * Math.exp(-(t - TBR) / .22) : 0; if (fl > .01) { cx.globalCompositeOperation = 'lighter'; cx.fillStyle = `rgba(255,236,200,${fl.toFixed(3)})`; cx.fillRect(0, 0, W, H); cx.globalCompositeOperation = 'source-over'; }
  const g = cx.createRadialGradient(W / 2, H / 2, H * .32, W / 2, H / 2, H * .78); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.45)'); cx.fillStyle = g; cx.fillRect(0, 0, W, H);
}
window.frameAt = t => { frame(t); return comp.toDataURL('image/jpeg', .95).slice(23); };
window.pngAt = t => { frame(t); return comp.toDataURL('image/png').slice(22); };
window.coverAt = t => { frame(t); return comp.toDataURL('image/png').slice(22); };
window.timeline = () => ({
  total: TOTAL, fps: FPS, shots: [], music: C.music, breakthrough: +TBR.toFixed(4),
  strikes: STRIKES.map(s => { const cm = camAt(s.t), X = sx(s.x, cm); return { t: +s.t.toFixed(4), d: s.d, mat: s.mat, hard: s.hard, stuck: s.stuck, fin: s.fin, main: s.d === OB.i, pan: +clamp((X - W / 2) / (W / 2), -1, 1).toFixed(3), vis: X > -150 && X < W + 150 ? 1 : 0 }; }),
  drops: DROPS.map(e => ({ t: +e.t.toFixed(4), d: e.d }))
});
window.debugState = t => ({ cam: camAt(t), faces: DG.map(d => faceAt(d, t)) });
window.ready = true;
