// « 5 anneaux avant le drop » : une balle (avec gravité) rebondit dans 5 grands anneaux concentriques qui tournent. Chaque anneau traversé se brise et « ouvre » le son
// (musique étouffée derrière 5 murs, qui s'éclaircit anneau après anneau ; le 5ᵉ casse pile sur le drop). Ensuite : la balle éclate en balles colorées qui se multiplient
// quand elles se touchent, explosion finale, puis les anneaux se reforment un par un (boucle parfaite avec la 1ʳᵉ image).
// Trajectoire calculée d'avance (déterministe) : pour chaque anneau on cherche un rebond qui le traverse pile sur le temps voulu, puis la vitesse de rotation
// de l'anneau qui met son trou à cet endroit à ce moment-là, avec des frôlements avant (suspense).
// API commune : window.ready, frameAt(t), pngAt(t), coverAt(t), timeline() — compatible render.cjs / snap.cjs. Réglages : videos/<v>/drop.json (docs/STORY_MODE.md § « 5 anneaux avant le drop »).
const q = new URLSearchParams(location.search); const VID = q.get('v') || 'd01';
const W = 1080, H = 1920, FPS = 60, TAU = Math.PI * 2;
const C = await (await fetch(`/videos/${VID}/drop.json`)).json();
for (const [n, u, d] of [['IDB', '/fonts/InterDisplay-Black.otf', { weight: '900' }], ['InterV', '/fonts/Inter-var.woff2', { weight: '100 900' }]]) {
  try { const f = new FontFace(n, `url(${u})`, d); await f.load(); document.fonts.add(f); } catch (e) { console.warn('police', n, e); }
}
const SPEC = C.viz ? await (await fetch(`/videos/${VID}/${C.viz.file}`)).json() : null;
const comp = document.createElement('canvas'); comp.width = W; comp.height = H; document.body.appendChild(comp); const cx = comp.getContext('2d');

// ---------- outils ----------
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const R = rng(C.seed || 1), rr = (a, b) => a + (b - a) * R();
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, u) => a + (b - a) * u;
const wrap = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
const ease = u => u * u * (3 - 2 * u), outBack = u => { const c = 1.9; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); };
const hexRgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const rgba = (h, a) => { const [r, g, b] = Array.isArray(h) ? h : hexRgb(h); return `rgba(${r | 0},${g | 0},${b | 0},${clamp(a).toFixed(3)})`; };
const mixc = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];

const SPB = C.spb, beat = k => C.beat0 + k * SPB, TOTAL = C.total;
const RR = C.R, NR = RR.length, LW = C.lw, BR = C.ballR, G = C.g, COL = C.colors;
const GW = RR.map(r => Math.min(1.1, C.gapArc / r));          // largeur angulaire des trous (longueur d'arc constante)
const TB = C.breaks.map(beat);                                // temps visés pour la traversée de chaque anneau (le dernier = le drop)
const DT = 1 / 2400, Rin = k => RR[k] - LW / 2 - BR;

// ---------- simulation de la balle ----------
// Euler semi-implicite dans l'anneau k ; à chaque contact onHit(h) : true = la balle passe (trou), sinon rebond (léger désordre + énergie ramenée vers la cible)
function run(k, s, rs, kap, tEnd, onHit, rec) {
  const Ri = Rin(k), E = G * Ri * (kap * kap / 2 + 1);
  while (s.t < tEnd - 1e-9) {
    s.vy += G * DT; s.x += s.vx * DT; s.y += s.vy * DT; s.t += DT; if (rec) rec(s);
    const d = Math.hypot(s.x, s.y);
    if (d > Ri) {
      const nx = s.x / d, ny = s.y / d, vn = s.vx * nx + s.vy * ny;
      if (vn > 0) {
        const h = { t: s.t, x: s.x, y: s.y, vx: s.vx, vy: s.vy, vn, a: Math.atan2(s.y, s.x) };
        if (onHit(h)) return h;
        const da = (rs() - .5) * .14, c = Math.cos(da), sn = Math.sin(da), mx = nx * c - ny * sn, my = nx * sn + ny * c, vm = s.vx * mx + s.vy * my;
        s.vx -= 2 * vm * mx; s.vy -= 2 * vm * my; s.x = nx * Ri; s.y = ny * Ri;
        const sp = Math.hypot(s.vx, s.vy) || 1, vt = Math.sqrt(Math.max(4e4, 2 * (E + G * s.y))), ns = lerp(sp, vt, .45);
        s.vx *= ns / sp; s.vy *= ns / sp;
      }
    }
  }
  return null;
}
// trajectoire libre après un contact « trou » : temps où le centre passe le rayon de l'anneau, angles pendant toute la traversée
function crossing(k, h) {
  const sp = Math.hypot(h.vx, h.vy); if (h.vn / sp < .45) return null;
  const s = { x: h.x, y: h.y, vx: h.vx, vy: h.vy, t: h.t }, ts = [s.t], as = [h.a], Rout = RR[k] + LW / 2 + BR + 2; let tx = null;
  for (let i = 0; i < 3000; i++) {
    s.vy += G * DT; s.x += s.vx * DT; s.y += s.vy * DT; s.t += DT; const d = Math.hypot(s.x, s.y);
    ts.push(s.t); as.push(Math.atan2(s.y, s.x)); if (tx == null && d >= RR[k]) tx = s.t; if (d >= Rout) return { tx, ts, as };
  }
  return null;
}
// vitesse de rotation de l'anneau : le trou doit envelopper la traversée et éviter tous les rebonds d'avant (en les frôlant si possible)
function omega(k, prev, cr) {
  const sg = (C.dir && C.dir[k]) || (k % 2 ? -1 : 1), half = GW[k] / 2, AB = Math.asin(BR / RR[k]), ABi = Math.asin(BR / Rin(k)); let best = null;
  for (let m = C.wMin || .7; m <= (C.wMax || 2) + 1e-9; m += .02) {
    const w = sg * m, ref = cr.as[0] - w * cr.ts[0]; let lo = 0, hi = 0;
    for (let j = 1; j < cr.ts.length; j++) { const d = wrap(cr.as[j] - w * cr.ts[j] - ref); lo = Math.min(lo, d); hi = Math.max(hi, d); }
    if ((hi - lo) / 2 > half - AB - .02) continue;
    const gc = ref + (lo + hi) / 2; let mn = 9;
    for (const h of prev) mn = Math.min(mn, Math.abs(wrap(h.a - w * h.t - gc)) - half - ABi);
    if (mn < .03) continue;
    const sc = Math.abs(Math.min(mn, .6) - (C.nearMiss || .09)) + .02 * Math.abs(m - 1.3);
    if (!best || sc < best.sc) best = { sc, w, gc, mn };
  }
  return best;
}
const omg = new Float64Array(NR), gapC = new Float64Array(NR), tX = new Float64Array(NR), hits = [], PX = [], PY = [];
let st = { t: 0, x: C.start[0], y: C.start[1], vx: C.start[2], vy: C.start[3] }; PX.push(st.x); PY.push(st.y);
const rec = s => { PX.push(s.x); PY.push(s.y); };
for (let k = 0; k < NR; k++) {
  const Tk = TB[k], minH = Tk - st.t > 1.2 ? 3 : 2; let best = null;
  for (let tr = 0; tr < 8000; tr++) {
    const kap = (C.kap || 1) * (1 + (R() - .5) * .3), sd = ((C.seed || 1) * 7919 + k * 104729 + tr * 31) >>> 0;
    const s = { ...st }, hs = []; run(k, s, rng(sd), kap, Tk + .02, h => { hs.push(h); return false; });
    let bad = hs.length; for (let i = 0; i < hs.length; i++) if (hs[i].vn < 160) { bad = i; break; }
    for (let i = minH - 1; i < hs.length && i <= bad; i++) {
      const cr = crossing(k, hs[i]); if (!cr || cr.tx == null || Math.abs(cr.tx - Tk) > .006) continue;
      const om = omega(k, hs.slice(0, i), cr); if (!om) continue;
      const sc = om.sc + 2 * Math.abs(cr.tx - Tk);
      if (!best || sc < best.sc) best = { sc, kap, sd, i, om, tx: cr.tx, tr };
    }
    if (best && (tr > 400 || best.sc < .03)) break;
  }
  if (!best) throw new Error(`anneau ${k} : aucune trajectoire trouvée`);
  let n = 0; const s = { ...st };
  run(k, s, rng(best.sd), best.kap, 1e9, h => { if (n++ === best.i) return true; hits.push({ t: h.t, k, a: h.a, vn: h.vn, x: h.x, y: h.y }); return false; }, rec);
  omg[k] = best.om.w; gapC[k] = best.om.gc; tX[k] = best.tx; st = s;
  console.log(`anneau ${k + 1} : traversé à ${best.tx.toFixed(3)} s (visé ${Tk.toFixed(3)}), ${best.i} rebonds, ω ${best.om.w.toFixed(2)} rad/s, frôlement ${best.om.mn.toFixed(3)} rad, essai ${best.tr}`);
}
while (st.t < tX[NR - 1] - 1e-9) { st.vy += G * DT; st.x += st.vx * DT; st.y += st.vy * DT; st.t += DT; rec(st); }
const tP = tX[NR - 1];                                        // le drop : la balle sort du 5ᵉ anneau
const ballAt = t => { const x = clamp(t / DT, 0, PX.length - 1.001), i = Math.floor(x), u = x - i; return [lerp(PX[i], PX[i + 1], u), lerp(PY[i], PY[i + 1], u)]; };

// ---------- fête après le drop : balles colorées qui se multiplient (sans gravité), explosion finale ----------
const PT = C.party, RA = PT.arena, RB2 = PT.r, V0 = PT.v, PCOL = PT.colors, TBOOM = beat(C.boom), TAPP = beat(C.appear);
const reformT = new Float64Array(NR); C.reform.forEach((b, i) => { reformT[NR - 1 - i] = beat(b); });   // les anneaux se reforment de l'extérieur vers l'intérieur
const NF = Math.ceil(TOTAL * FPS) + 2, PF = new Array(NF).fill(null), PEV = [];
(function party() {
  const r = rng((C.seed || 1) * 4241 + 17), DTs = 1 / 600, balls = [];
  const i0 = PX.length - 1, p = [PX[i0], PY[i0]], base = Math.atan2(-p[1], -p[0]);
  for (let i = 0; i < PT.start; i++) {
    const a = base + (i / (PT.start - 1) - .5) * 2.7 + (r() - .5) * .15, sp = V0 * (1 + .2 * r());
    balls.push({ x: p[0] + Math.cos(a) * RB2 * 1.3, y: p[1] + Math.sin(a) * RB2 * 1.3, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, c: i % PCOL.length, t: tP });
  }
  const capAt = t => Math.round(PT.start + (PT.max - PT.start) * Math.pow(clamp((t - tP) / PT.grow), .8));
  const kickAt = t => { const kb = Math.floor((t - C.beat0) / SPB + 1e-9); return Math.exp(-(t - beat(kb)) / .13); };
  let t = tP, fi = Math.ceil(tP * FPS - 1e-9), lastSpawn = -9, lastWall = -9, boomed = false;
  while (fi < NF) {
    t += DTs;
    if (!boomed && t >= TBOOM) { boomed = true; for (const b of balls) { const d = Math.hypot(b.x, b.y) || 1, k = 1300 + 1100 * r(); b.vx = b.vx * .3 + b.x / d * k; b.vy = b.vy * .3 + b.y / d * k; } }
    for (const b of balls) { b.x += b.vx * DTs; b.y += b.vy * DTs; }
    if (!boomed) {
      const lim = RA - RB2;
      for (const b of balls) { const d = Math.hypot(b.x, b.y); if (d > lim) { const nx = b.x / d, ny = b.y / d, vn = b.vx * nx + b.vy * ny;
        if (vn > 0) { b.vx -= 2 * vn * nx; b.vy -= 2 * vn * ny; if (t - lastWall > .05) { PEV.push({ t, x: b.x, y: b.y, k: 'wall', c: b.c }); lastWall = t; } } b.x = nx * lim; b.y = ny * lim; } }
      const n = balls.length, mn = 2 * RB2;
      for (let i = 0; i < n; i++) { const a = balls[i]; for (let j = i + 1; j < n; j++) { const b = balls[j];
        const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy; if (d2 >= mn * mn || d2 < 1e-9) continue;
        const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny, ov = (mn - d) / 2;
        a.x -= nx * ov; a.y -= ny * ov; b.x += nx * ov; b.y += ny * ov;
        if (rv < 0) { a.vx += rv * nx; a.vy += rv * ny; b.vx -= rv * nx; b.vy -= rv * ny;
          if (balls.length < capAt(t) && t - lastSpawn > PT.gap) { const sg = r() < .5 ? -1 : 1, px = -ny * sg, py = nx * sg, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, c = Math.floor(r() * PCOL.length);
            balls.push({ x: mx + px * RB2 * 2.2, y: my + py * RB2 * 2.2, vx: px * V0, vy: py * V0, c, t }); lastSpawn = t; PEV.push({ t, x: mx, y: my, k: 'spawn', c }); } }
      } }
      const vt = V0 * (1 + (PT.kick || .3) * kickAt(t));
      for (const b of balls) { const sp = Math.hypot(b.vx, b.vy) || 1, ns = lerp(sp, vt, .02); b.vx *= ns / sp; b.vy *= ns / sp; }
    }
    while (fi < NF && fi / FPS <= t + 1e-9) { const A = new Float32Array(balls.length * 4); balls.forEach((b, i) => { A[i * 4] = b.x; A[i * 4 + 1] = b.y; A[i * 4 + 2] = b.c; A[i * 4 + 3] = b.t; }); PF[fi++] = A; }
  }
})();

// ---------- effets précalculés : éclats, ondes, étincelles, flashs, secousses ----------
const SHARDS = [], WAVES = [], SPARKS = [], FLASH = [], SHAKE = [];
function addSparks(t, x, y, dir, n, sp, life, cols, spread) { for (let i = 0; i < n; i++) { const a = dir + rr(-spread, spread), v = rr(sp * .3, sp); SPARKS.push({ t, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rr(life * .5, life), sz: rr(1.8, 4), c: cols[Math.floor(R() * cols.length)] }); } }
function shatter(t, r, col, a0, span, n, vmax, life) { const fr = []; for (let i = 0; i < n; i++) { const u0 = i / n, u1 = (i + 1) / n - rr(.01, .03) / n * 10, a = a0 + span * u0, b = a0 + span * Math.max(u0 + .01, u1); fr.push({ a0: a, a1: b, m: (a + b) / 2, v: rr(vmax * .35, vmax), spin: rr(-1.6, 1.6) }); } SHARDS.push({ t, r, col, life, fr }); }
const thAt = (k, t) => omg[k] * (t >= reformT[k] - .5 ? t - TOTAL : t);   // angle de l'anneau (remis à zéro pour la reformation : boucle parfaite)
for (let k = 0; k < NR; k++) {
  const t = tX[k], last = k === NR - 1, half = GW[k] / 2, g = gapC[k] + thAt(k, t), cap = LW / 2 / RR[k], p = ballAt(t);
  shatter(t, RR[k], COL[k], g + half + cap, TAU - 2 * half - 2 * cap, last ? 26 : 16, last ? 900 : 560, last ? 1.3 : .95);
  WAVES.push({ t, r0: RR[k], sp: last ? 1900 : 900, col: COL[k], w: last ? 26 : 12, life: last ? .9 : .5 });
  if (last) { WAVES.push({ t: t + .07, r0: RR[k] * .6, sp: 1500, col: '#ffffff', w: 14, life: .8 }); WAVES.push({ t: t + .14, r0: 120, sp: 1200, col: COL[0], w: 10, life: .8 }); }
  addSparks(t, p[0], p[1], Math.atan2(p[1], p[0]), last ? 90 : 26, last ? 1500 : 800, last ? .8 : .5, last ? [...COL, '#ffffff'] : [COL[k], '#ffffff'], last ? Math.PI : 1.1);
  FLASH.push({ t, a: last ? .55 : .16, tau: last ? .2 : .1, col: last ? '#ffffff' : COL[k] }); SHAKE.push({ t, A: last ? 18 : 6, ph: rr(0, 9) });
}
for (const h of hits) addSparks(h.t, h.x, h.y, h.a + Math.PI, 5, 420, .3, [COL[h.k], '#ffffff'], 1.0);
for (const e of PEV) if (e.k === 'spawn') addSparks(e.t, e.x, e.y, rr(0, TAU), 6, 480, .3, [PCOL[e.c], '#ffffff'], Math.PI);
shatter(TBOOM, RA, '#e9f6ff', 0, TAU, 30, 1000, 1.2);
WAVES.push({ t: TBOOM, r0: 40, sp: 2400, col: '#ffffff', w: 30, life: 1.0 }, { t: TBOOM + .08, r0: 40, sp: 1700, col: COL[0], w: 16, life: .9 }, { t: TBOOM + .16, r0: 40, sp: 1300, col: COL[NR - 1], w: 12, life: .9 });
FLASH.push({ t: TBOOM, a: .6, tau: .24, col: '#ffffff' });
for (const b of (C.phrases || [])) { const t = beat(b); WAVES.push({ t, r0: 30, sp: 1500, col: '#ffffff', w: 12, life: .6 }, { t: t + .06, r0: 30, sp: 1100, col: COL[b % NR], w: 8, life: .6 }); FLASH.push({ t, a: .1, tau: .12, col: '#ffffff' }); } SHAKE.push({ t: TBOOM, A: 22, ph: 3 });
for (let k = 0; k < NR; k++) { WAVES.push({ t: reformT[k] + .26, r0: RR[k], sp: 260, col: COL[k], w: 8, life: .35 }); }
SPARKS.sort((a, b) => a.t - b.t);
const RFL = [...Array(NR)].map(() => []); for (const h of hits) RFL[h.k].push(h.t); for (let k = 0; k < NR; k++) RFL[k].push(reformT[k] + .26);
const ringFlash = (k, t) => { let f = 0; for (const x of RFL[k]) { const d = t - x; if (d >= 0 && d < .3) f = Math.max(f, Math.exp(-d / .07)); } return f; };

// ---------- état en fonction du temps ----------
const broken = t => { let n = 0; for (let k = 0; k < NR; k++) if (t >= tX[k]) n++; return n; };
const formed = t => { let n = 0; for (let k = 0; k < NR; k++) if (t >= reformT[k] + .26) n++; return n; };
const open = t => { let o = 0; for (let k = 0; k < NR; k++) o += ease(clamp((t - tX[k]) / .3)) - ease(clamp((t - reformT[k] - .1) / .3)); return clamp(o / NR); };
const spec = (t, b0, b1) => { if (!SPEC) return 0; const fi = clamp(Math.round(t * SPEC.fps), 0, SPEC.n - 1), NB = SPEC.bands; let s = 0; for (let b = b0; b <= b1; b++) s += SPEC.data[fi * NB + b]; return s / (b1 - b0 + 1) / 255; };
const party = t => t >= tP && t < TBOOM + 1.5 ? ease(clamp((t - tP) / .4)) * (1 - ease(clamp((t - TBOOM) / 1.2))) : 0;
const bassAt = t => spec(t, 0, 3) * party(t);
const beatPulse = t => { const kb = Math.floor((t - C.beat0) / SPB + 1e-9); return Math.exp(-(t - beat(kb)) / .11); };
function zoomAt(t) {
  if (t < tP) return 1; const zp = PT.zoom;
  if (t < TBOOM) return lerp(1, zp, outBack(clamp((t - tP) / .6)));
  return lerp(zp, 1, ease(clamp((t - TBOOM - .25) / .75)));
}
function shakeAt(t) { let x = 0, y = 0; for (const s of SHAKE) { const d = t - s.t; if (d < 0 || d > .6) continue; const a = s.A * Math.exp(-d / .1); x += a * Math.sin(d * 71 + s.ph); y += a * Math.cos(d * 63 + s.ph * 1.3); } return [x, y]; }

// ---------- rendu ----------
const DUST = [...Array(140)].map(() => [rr(0, W), rr(0, H), rr(.6, 2.2), rr(0, TAU), rr(.6, 2.4), rr(-6, 6), rr(-16, -5)]);
const BG0 = [24, 11, 44], BG1 = [46, 20, 74], BGE = [8, 4, 18];
function drawBg(t, O, bass) {
  cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalCompositeOperation = 'source-over'; cx.globalAlpha = 1;
  const c0 = mixc(mixc(BG0, BG1, O), [96, 38, 124], bass * .32), g = cx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, H * .72);
  g.addColorStop(0, rgba(c0, 1)); g.addColorStop(.55, rgba(mixc(c0, BGE, .55), 1)); g.addColorStop(1, rgba(BGE, 1)); cx.fillStyle = g; cx.fillRect(0, 0, W, H);
  cx.globalCompositeOperation = 'lighter';
  for (const [x0, y0, r, ph, f, vx, vy] of DUST) { const x = ((x0 + vx * t) % W + W) % W, y = ((y0 + vy * t) % H + H) % H, a = (.1 + .22 * O + .3 * bass) * (.4 + .6 * Math.max(0, Math.sin(ph + t * f)));
    cx.fillStyle = `rgba(255,230,255,${a.toFixed(3)})`; cx.beginPath(); cx.arc(x, y, r, 0, TAU); cx.fill(); }
  cx.globalCompositeOperation = 'source-over';
}
function strokeArc(r, a0, a1, col, al, wk, lw = LW) {
  cx.lineCap = 'round'; cx.globalCompositeOperation = 'lighter';
  cx.strokeStyle = rgba(col, .13 * al * wk); cx.lineWidth = lw * 4; cx.beginPath(); cx.arc(0, 0, r, a0, a1); cx.stroke();
  cx.strokeStyle = rgba(col, .26 * al * wk); cx.lineWidth = lw * 2; cx.beginPath(); cx.arc(0, 0, r, a0, a1); cx.stroke();
  cx.globalCompositeOperation = 'source-over';
  cx.strokeStyle = rgba(col, al); cx.lineWidth = lw; cx.beginPath(); cx.arc(0, 0, r, a0, a1); cx.stroke();
  cx.strokeStyle = `rgba(255,255,255,${(.5 * al).toFixed(3)})`; cx.lineWidth = lw * .3; cx.beginPath(); cx.arc(0, 0, r - lw * .12, a0, a1); cx.stroke();
}
// petites icônes (sans texte) sur chaque anneau : micro (la voix), haut-parleur 1-2-3 ondes (le son s'ouvre), éclair (le drop)
function icon(k, col) {
  cx.strokeStyle = col; cx.fillStyle = col; cx.lineWidth = 2.6; cx.lineCap = 'round'; cx.lineJoin = 'round';
  const kind = (C.icons || ['mic', 'spk1', 'spk2', 'spk3', 'bolt'])[k];
  if (kind === 'mic') { cx.beginPath(); cx.roundRect(-4.5, -11, 9, 14, 4.5); cx.fill(); cx.beginPath(); cx.arc(0, -2, 8, .15, Math.PI - .15); cx.stroke(); cx.beginPath(); cx.moveTo(0, 6); cx.lineTo(0, 11); cx.moveTo(-5, 11); cx.lineTo(5, 11); cx.stroke(); }
  else if (kind === 'bolt') { cx.beginPath(); cx.moveTo(3, -13); cx.lineTo(-7, 2); cx.lineTo(-1, 2); cx.lineTo(-3, 13); cx.lineTo(7, -2); cx.lineTo(1, -2); cx.closePath(); cx.fill(); }
  else { const n = +kind.slice(3); cx.beginPath(); cx.moveTo(-12, -4); cx.lineTo(-7, -4); cx.lineTo(-1, -10); cx.lineTo(-1, 10); cx.lineTo(-7, 4); cx.lineTo(-12, 4); cx.closePath(); cx.fill();
    for (let i = 0; i < n; i++) { cx.beginPath(); cx.arc(0, 0, 5 + i * 4.5, -.75, .75); cx.stroke(); } }
}
function badge(k, a, r, sc, al, col) {
  if (sc <= 0 || al <= 0) return; cx.save(); cx.globalAlpha = al; cx.translate(Math.cos(a) * r, Math.sin(a) * r); cx.scale(sc, sc);
  cx.globalCompositeOperation = 'lighter'; const g = cx.createRadialGradient(0, 0, 0, 0, 0, 46); g.addColorStop(0, rgba(col, .35)); g.addColorStop(1, rgba(col, 0)); cx.fillStyle = g; cx.fillRect(-46, -46, 92, 92);
  cx.globalCompositeOperation = 'source-over'; cx.fillStyle = '#150a28'; cx.beginPath(); cx.arc(0, 0, 25, 0, TAU); cx.fill(); cx.strokeStyle = col; cx.lineWidth = 3.4; cx.beginPath(); cx.arc(0, 0, 25, 0, TAU); cx.stroke();
  icon(k, col); cx.restore();
}
function drawRings(t) {
  const act = broken(t), bp = beatPulse(t);
  for (let k = NR - 1; k >= 0; k--) {
    const before = t < tX[k], re = t >= reformT[k]; if (!before && !re) continue;
    const half = GW[k] / 2, cap = LW / 2 / RR[k], th = thAt(k, t), g = gapC[k] + th, hf = ringFlash(k, t), isAct = before && k === act;
    const r = RR[k] + 3 * hf + (isAct ? 1.6 * bp : .6 * bp), al = (before ? (isAct ? 1 : .78) : 1), wk = (isAct ? 1.15 : .7) + 1.8 * hf;
    let a0 = g + half + cap, span = TAU - 2 * half - 2 * cap, bsc = 1, bal = 1;
    if (re) { const u = ease(clamp((t - reformT[k]) / .26)); span *= u; const v = clamp((t - reformT[k] - .2) / .25); bsc = v > 0 ? outBack(v) : 0; bal = clamp(v * 3); }
    if (span > .01) strokeArc(r, a0, a0 + span, COL[k], al, wk);
    if (span > .01 && hf > 0) strokeArc(r, a0, a0 + span, '#ffffff', .35 * hf, 0, LW * .6);
    badge(k, g + Math.PI, r, bsc * (1 + .25 * hf), bal * (before ? (isAct ? 1 : .85) : 1), COL[k]);
  }
}
function drawBadgePops(t) {           // l'icône d'un anneau brisé grossit et s'efface
  for (let k = 0; k < NR; k++) { const d = t - tX[k]; if (d < 0 || d > .45) continue; const u = d / .45; badge(k, gapC[k] + thAt(k, tX[k]) + Math.PI, RR[k] + 90 * ease(u), 1 + 1.3 * ease(u), (1 - u) ** 1.5, COL[k]); }
}
function drawShards(t) {
  for (const S of SHARDS) { const d = t - S.t; if (d < 0 || d > S.life) continue; const al = Math.pow(1 - d / S.life, 1.3);
    for (const f of S.fr) { const dist = f.v * d * (1 - .3 * d), mx = Math.cos(f.m) * S.r, my = Math.sin(f.m) * S.r;
      cx.save(); cx.translate(mx + Math.cos(f.m) * dist, my + Math.sin(f.m) * dist); cx.rotate(f.spin * d); cx.translate(-mx, -my); strokeArc(S.r, f.a0, f.a1, S.col, al, 1.2); cx.restore(); } }
}
function drawWaves(t) {
  cx.globalCompositeOperation = 'lighter';
  for (const w of WAVES) { const d = t - w.t; if (d < 0 || d > w.life) continue; const u = d / w.life, r = w.r0 + w.sp * d * (1 - .35 * u);
    cx.strokeStyle = rgba(w.col, .75 * (1 - u) ** 1.4); cx.lineWidth = w.w * (1 - u) + 1.5; cx.beginPath(); cx.arc(0, 0, r, 0, TAU); cx.stroke(); }
  cx.globalCompositeOperation = 'source-over';
}
function drawSparks(t) {
  cx.globalCompositeOperation = 'lighter'; cx.lineCap = 'round';
  let lo = 0, hi = SPARKS.length; while (lo < hi) { const m = (lo + hi) >> 1; if (SPARKS[m].t < t - 1) lo = m + 1; else hi = m; }
  for (let i = lo; i < SPARKS.length && SPARKS[i].t <= t; i++) { const s = SPARKS[i], d = t - s.t; if (d > s.life) continue; const k = Math.exp(-d * 3.2), x = s.x + s.vx * (1 - k) / 3.2, y = s.y + s.vy * (1 - k) / 3.2;
    cx.strokeStyle = s.c; cx.globalAlpha = 1 - d / s.life; cx.lineWidth = s.sz; cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x - s.vx * k * .02, y - s.vy * k * .02); cx.stroke(); }
  cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
}
function drawNumber(t) {           // compte à rebours des anneaux (5 → 1), puis il se recompte quand les anneaux se reforment
  let n = 0, col = COL[0], tc = -9, al = .2, sc = 1;
  if (t < tP) { const b = broken(t); n = NR - b; col = COL[b]; tc = b ? tX[b - 1] : -9; }
  else if (t < tP + .4) { n = 1; col = COL[NR - 1]; const u = (t - tP) / .4; sc = 1 + 1.6 * ease(u); al = .32 * (1 - u); }
  else { const f = formed(t); if (!f) return; n = f; col = COL[NR - f]; tc = reformT[NR - f] + .26; }
  const pop = Math.exp(-Math.max(0, t - tc) / .09); sc *= 1 + .35 * pop; al += .25 * pop;
  cx.save(); cx.scale(sc, sc); cx.font = `900 ${C.numSize || 300}px IDB, InterV, sans-serif`; cx.textAlign = 'center'; cx.textBaseline = 'middle';
  cx.globalCompositeOperation = 'lighter'; cx.fillStyle = rgba(col, al); cx.fillText(String(n), 0, 14); cx.globalCompositeOperation = 'source-over'; cx.restore();
}
function drawBall(t) {
  if (t >= tP && t < TAPP) return; const act = Math.min(broken(t), NR - 1), col = COL[act];
  if (t >= TAPP) { const u = clamp((t - TAPP) / .3); const sc = u > 0 ? outBack(u) : 0; if (sc <= 0) return; ballSprite(0, 0, BR * sc, COL[0]); return; }
  const NTR = 40, dtr = 1 / 600; let prev = ballAt(t); cx.globalCompositeOperation = 'lighter'; cx.lineCap = 'round';
  for (let i = 1; i <= NTR; i++) { const tt = t - i * dtr; if (tt < 0) break; const p = ballAt(tt), u = i / NTR, a = Math.pow(1 - u, 1.5);
    cx.strokeStyle = rgba(mixc(hexRgb(col), [255, 255, 255], .35 * (1 - u)), .7 * a); cx.lineWidth = lerp(BR * 1.8, 2, u); cx.beginPath(); cx.moveTo(prev[0], prev[1]); cx.lineTo(p[0], p[1]); cx.stroke(); prev = p; }
  cx.globalCompositeOperation = 'source-over'; const p = ballAt(t); ballSprite(p[0], p[1], BR, col);
}
function ballSprite(x, y, r, col) {
  cx.globalCompositeOperation = 'lighter'; let g = cx.createRadialGradient(x, y, 0, x, y, r * 4.2); g.addColorStop(0, rgba(col, .7)); g.addColorStop(.3, rgba(col, .25)); g.addColorStop(1, rgba(col, 0));
  cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, r * 4.2, 0, TAU); cx.fill(); cx.globalCompositeOperation = 'source-over';
  g = cx.createRadialGradient(x - r * .3, y - r * .35, 0, x, y, r); g.addColorStop(0, '#ffffff'); g.addColorStop(.5, '#ffffff'); g.addColorStop(1, rgba(mixc(hexRgb(col), [255, 255, 255], .45), 1));
  cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, r, 0, TAU); cx.fill();
}
function drawParty(t) {
  const f = Math.round(t * FPS), A = PF[f]; if (!A) return; const pa = party(t), bass = bassAt(t);
  if (t < TBOOM && pa > 0) {                          // arène qui bat avec la basse
    const r = RA + 9 * bass + 4 * beatPulse(t); strokeArc(r, 0, TAU, '#e9f6ff', pa * .9, .9 + 1.4 * bass, 6);
    cx.globalCompositeOperation = 'lighter'; const d = t - beat(Math.floor((t - C.beat0) / SPB + 1e-9)), u = clamp(d / .45);
    cx.strokeStyle = rgba(COL[Math.floor((t - C.beat0) / SPB) % NR], .5 * pa * (1 - u)); cx.lineWidth = 6 * (1 - u) + 1; cx.beginPath(); cx.arc(0, 0, r + 70 * ease(u), 0, TAU); cx.stroke(); cx.globalCompositeOperation = 'source-over';
  }
  cx.globalCompositeOperation = 'lighter';
  for (const e of PEV) { const d = t - e.t; if (e.k !== 'spawn' || d < 0 || d > .35) continue; const u = d / .35; cx.strokeStyle = rgba(PCOL[e.c], .9 * (1 - u)); cx.lineWidth = 3 * (1 - u) + .5; cx.beginPath(); cx.arc(e.x, e.y, RB2 * .6 + 34 * ease(u), 0, TAU); cx.stroke(); }
  const n = A.length / 4;
  for (let i = 0; i < n; i++) { const x = A[i * 4], y = A[i * 4 + 1]; if (Math.abs(x) > 900 || Math.abs(y) > 1400) continue; const col = PCOL[A[i * 4 + 2]];
    for (let k = 1; k <= 3; k++) { const B = PF[f - k]; if (!B || i * 4 >= B.length) break; cx.strokeStyle = rgba(col, .25 * (1 - k / 4)); cx.lineWidth = RB2 * 1.6 * (1 - k / 5); cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(B[i * 4], B[i * 4 + 1]); cx.lineTo(x, y); cx.stroke(); }
    const g = cx.createRadialGradient(x, y, 0, x, y, RB2 * 3.4); g.addColorStop(0, rgba(col, .5 + .3 * bass)); g.addColorStop(1, rgba(col, 0)); cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, RB2 * 3.4, 0, TAU); cx.fill(); }
  cx.globalCompositeOperation = 'source-over';
  for (let i = 0; i < n; i++) { const x = A[i * 4], y = A[i * 4 + 1]; if (Math.abs(x) > 900 || Math.abs(y) > 1400) continue; const col = PCOL[A[i * 4 + 2]], age = t - A[i * 4 + 3];
    const sc = ease(clamp(age / .1)) * (1 + .35 * Math.exp(-Math.max(0, age - .1) / .07)) * (1 + .12 * bass); if (sc <= 0) continue; const r = RB2 * sc;
    const g = cx.createRadialGradient(x - r * .35, y - r * .4, 0, x, y, r); g.addColorStop(0, '#ffffff'); g.addColorStop(.4, col); g.addColorStop(1, col); cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, r, 0, TAU); cx.fill(); }
}
function drawCoreGlow(t, O) {
  const act = Math.min(broken(t), NR - 1), r = t < tP ? RR[act] : RA, col = t < tP ? COL[act] : '#cfe9ff', a = t < tP ? .16 + .05 * beatPulse(t) : .14 * party(t) + .25 * bassAt(t);
  cx.globalCompositeOperation = 'lighter'; const g = cx.createRadialGradient(0, 0, 0, 0, 0, r * 1.15); g.addColorStop(0, rgba(col, a * .5)); g.addColorStop(.8, rgba(col, a * .25)); g.addColorStop(1, rgba(col, 0));
  cx.fillStyle = g; cx.beginPath(); cx.arc(0, 0, r * 1.15, 0, TAU); cx.fill(); cx.globalCompositeOperation = 'source-over';
}
function frame(t) {
  const O = open(t), bass = bassAt(t), Z = zoomAt(t), [sx, sy] = shakeAt(t);
  drawBg(t, O, bass);
  cx.setTransform(Z, 0, 0, Z, C.cx + sx, C.cy + sy);
  drawCoreGlow(t, O); drawNumber(t); drawRings(t); drawShards(t); drawWaves(t); drawBadgePops(t); drawParty(t); drawSparks(t); drawBall(t);
  cx.setTransform(1, 0, 0, 1, 0, 0);
  for (const fl of FLASH) { const d = t - fl.t; if (d < 0 || d > 1) continue; cx.globalCompositeOperation = 'lighter'; cx.fillStyle = rgba(fl.col, fl.a * Math.exp(-d / fl.tau)); cx.fillRect(0, 0, W, H); cx.globalCompositeOperation = 'source-over'; }
  const g = cx.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, H * .75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.42)'); cx.fillStyle = g; cx.fillRect(0, 0, W, H);
}
window.frameAt = t => { frame(t); return comp.toDataURL('image/jpeg', .95).slice(23); };
window.pngAt = t => { frame(t); return comp.toDataURL('image/png').slice(22); };
window.coverAt = t => { frame(t); return comp.toDataURL('image/png').slice(22); };
window.timeline = () => ({
  total: TOTAL, fps: FPS, shots: [], music: C.music, drop: +tP.toFixed(4), boom: +TBOOM.toFixed(4), appear: +TAPP.toFixed(4),
  bounces: hits.map(h => ({ t: +h.t.toFixed(4), k: h.k, pan: +(h.x / RR[NR - 1]).toFixed(3), vn: Math.round(h.vn) })),
  breaks: Array.from(tX).map((t, k) => ({ t: +t.toFixed(4), k, pan: +(ballAt(t)[0] / RR[NR - 1]).toFixed(3) })),
  reform: Array.from(reformT).map((t, k) => ({ t: +t.toFixed(4), k })),
  pops: PEV.filter(e => e.k === 'spawn').map(e => ({ t: +e.t.toFixed(4), c: e.c, pan: +clamp(e.x / RA, -1, 1).toFixed(3) })),
  walls: PEV.filter(e => e.k === 'wall').map(e => ({ t: +e.t.toFixed(4), pan: +clamp(e.x / RA, -1, 1).toFixed(3) }))
});
window.debugState = t => ({ ball: ballAt(t), broken: broken(t), open: open(t), tX: Array.from(tX), omg: Array.from(omg), balls: PF[Math.round(t * FPS)] ? PF[Math.round(t * FPS)].length / 4 : 0 });
window.ready = true;
