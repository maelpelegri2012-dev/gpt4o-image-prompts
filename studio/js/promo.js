// Lecteur « pub de lancement » minimaliste (fond blanc, typographie animée, interface qui se remplit toute seule),
// précédé d'une accroche « terminal ». Contenu (textes, langue) : /videos/<v>/promo.js. Rendu pur en fonction du temps.
import { W, H, clamp, lerp, ease, hash, rrect } from './core.js';

const q = new URLSearchParams(location.search); const VID = q.get('v') || 'p01'; const FPS = 30;
const C = (await import(`/videos/${VID}/promo.js`)).default;
async function fonts() {
  const list = [['Inter Display', '/fonts/InterDisplay-SemiBold.otf', { weight: '600' }], ['Inter Display', '/fonts/InterDisplay-Bold.otf', { weight: '700' }],
    ['InterV', '/fonts/Inter-var.woff2', { weight: '100 900' }], ['Instrument Serif', '/fonts/InstrumentSerif-Italic.woff2', { style: 'italic', weight: '400' }]];
  for (const [n, u, d] of list) { const f = new FontFace(n, `url(${u})`, d); await f.load(); document.fonts.add(f); }
  await document.fonts.ready;
}
await fonts();
const BG = '#f7f7f5', INK = '#111113', MUTED = '#8b8b91', LINE = '#e4e4e0', SOFT = '#efefec';
const SANS = (w, s) => `${w} ${s}px "Inter Display","InterV",sans-serif`, UI = (w, s) => `${w} ${s}px "InterV",sans-serif`,
  SERIF = s => `italic 400 ${s}px "Instrument Serif",serif`, MONO = s => `${s}px "DejaVu Sans Mono",monospace`;
const cv = document.createElement('canvas'); cv.width = W; cv.height = H; document.body.appendChild(cv); const x = cv.getContext('2d');
const k01 = (t, a, d) => clamp((t - a) / d);
const eo = ease, eio = u => { u = clamp(u); return u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; }, ein = u => clamp(u) ** 3;
const back = u => { u = clamp(u); const c = 1.4; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); };
const fmt = (v, o) => { const s = (o.dec ? v.toFixed(o.dec) : String(Math.round(v))).replace('.', o.comma ? ',' : '.'); return (o.pre || '') + s + (o.suf || ''); };

// ---------- texte riche : « mots *serif italique* » avec apparition mot par mot ----------
function layout(str, size) {
  x.save(); try { return layout0(str, size); } finally { x.restore(); }
}
function layout0(str, size) {
  const sp = (x.font = SANS(600, size), x.letterSpacing = `${-size * .028}px`, x.measureText(' ').width);
  return str.split('\n').map(line => {
    const words = []; let serif = false;
    line.split(' ').forEach(tok => {
      if (!tok) return; let t = tok; const s0 = t.startsWith('*'); if (s0) { serif = true; t = t.slice(1); } const s1 = t.endsWith('*'); if (s1) t = t.slice(0, -1);
      const isS = serif; if (s1) serif = false;
      x.font = isS ? SERIF(size * 1.2) : SANS(600, size); x.letterSpacing = isS ? '0px' : `${-size * .028}px`; words.push({ t, serif: isS, w: x.measureText(t).width });
    });
    const width = words.reduce((a, w) => a + w.w, 0) + sp * Math.max(0, words.length - 1); return { words, width, sp };
  });
}
// o: {t0 (début), stag, dur, out (instant de sortie), lh, color, align:'center'|'left', x}
function rich(str, cy, size, t, o = {}) {
  const L = layout(str, size); const lh = size * (o.lh || 1.12); let wi = 0; const n0 = L.length;
  const kout = o.out != null ? eio(k01(t, o.out, o.outd || .28)) : 0; if (kout >= 1) return;
  L.forEach((ln, li) => {
    let px = o.align === 'left' ? (o.x || 90) : W / 2 - ln.width / 2; const py = cy + (li - (n0 - 1) / 2) * lh + size * .34;
    ln.words.forEach(w => {
      const k = eo(k01(t, (o.t0 || 0) + wi * (o.stag ?? .07), o.dur || .5)); wi++;
      if (k > 0) {
        x.save(); x.globalAlpha = k * (1 - kout); const bl = (1 - k) * 16 + kout * 18; if (bl > .3) x.filter = `blur(${bl.toFixed(1)}px)`;
        x.font = w.serif ? SERIF(size * 1.2) : SANS(600, size); x.letterSpacing = w.serif ? '0px' : `${-size * .028}px`; x.fillStyle = o.color || INK; x.textBaseline = 'alphabetic';
        x.fillText(w.t, px, py + (1 - k) * size * .35 - kout * size * .25); x.restore();
      }
      px += w.w + ln.sp;
    });
  });
}

// ---------- éléments d'interface ----------
function shadowCard(px, py, w, h, r = 26, o = {}) {
  x.save(); x.shadowColor = `rgba(20,20,25,${o.sh ?? .09})`; x.shadowBlur = o.blur ?? 40; x.shadowOffsetY = o.oy ?? 14; x.fillStyle = o.fill || '#fff'; rrect(x, px, py, w, h, r); x.fill(); x.restore();
  x.save(); x.strokeStyle = o.line || LINE; x.lineWidth = 2; rrect(x, px, py, w, h, r); x.stroke(); x.restore();
}
function chip(c, cx_, cy_, s = 1, a = 1, bl = 0) {
  x.save(); x.globalAlpha = a; if (bl > .3) x.filter = `blur(${bl.toFixed(1)}px)`; x.translate(cx_, cy_); x.scale(s, s);
  x.font = UI(600, 30); const w = Math.max(x.measureText(c[0]).width, (x.font = UI(400, 26), x.measureText(c[1]).width)) + 140; const h = 116;
  shadowCard(-w / 2, -h / 2, w, h, 20, { sh: .07, blur: 26, oy: 8 });
  x.fillStyle = SOFT; x.beginPath(); x.arc(-w / 2 + 56, 0, 25, 0, 7); x.fill(); x.fillStyle = INK; x.beginPath(); x.arc(-w / 2 + 56, 0, 7, 0, 7); x.fill();
  x.textBaseline = 'alphabetic'; x.fillStyle = INK; x.font = UI(600, 30); x.fillText(c[0], -w / 2 + 100, -7); x.fillStyle = MUTED; x.font = UI(400, 26); x.fillText(c[1], -w / 2 + 100, 30);
  x.restore();
}
function pill(txt, cx_, cy_, o = {}) {
  x.save(); x.font = UI(o.w || 600, o.size || 26); const w = x.measureText(txt).width + (o.pad || 44), h = (o.size || 26) * 1.9;
  const x0 = o.left ? cx_ : o.right ? cx_ - w : cx_ - w / 2;
  x.fillStyle = o.fill || INK; rrect(x, x0, cy_ - h / 2, w, h, h / 2); x.fill(); if (o.stroke) { x.strokeStyle = o.stroke; x.lineWidth = 2; x.stroke(); }
  x.fillStyle = o.color || '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, x0 + w / 2, cy_ + 1); x.restore(); return w;
}
function check(cx_, cy_, k, r = 18) {   // case cochée (k : 0 = sablier, 1 = coche)
  x.save(); x.translate(cx_, cy_);
  if (k < 1) { x.strokeStyle = LINE; x.lineWidth = 4; x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); x.strokeStyle = INK; x.beginPath(); const a = (performanceT * 9) % (Math.PI * 2); x.arc(0, 0, r, a, a + 1.6); x.stroke(); }
  else { x.fillStyle = INK; x.beginPath(); x.arc(0, 0, r * back(k01(performanceT, checkT, .25)), 0, 7); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 4; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(-r * .42, 0); x.lineTo(-r * .1, r * .32); x.lineTo(r * .45, -r * .3); x.stroke(); }
  x.restore();
}
let performanceT = 0, checkT = 0;
function cursor(px, py, press = 0) {
  x.save(); x.translate(px, py); x.scale(1.5 * (1 - press * .12), 1.5 * (1 - press * .12)); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, 30); x.lineTo(8, 23); x.lineTo(13, 35); x.lineTo(18, 33); x.lineTo(13, 21); x.lineTo(23, 21); x.closePath();
  x.fillStyle = INK; x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 2.2; x.stroke(); x.restore();
}
function logoMark(cx_, cy_, s, k) {     // « K » géométrique qui se dessine (k 0→1)
  x.save(); x.translate(cx_, cy_); x.scale(s, s); x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = INK; x.lineWidth = 22;
  const seg = (ax, ay, bx, by, kk) => { if (kk <= 0) return; x.beginPath(); x.moveTo(ax, ay); x.lineTo(lerp(ax, bx, kk), lerp(ay, by, kk)); x.stroke(); };
  seg(-30, -62, -30, 62, eo(k * 2)); seg(42, -62, -18, 2, eo(k * 2 - .6)); seg(-6, -10, 46, 62, eo(k * 2 - 1));
  x.fillStyle = INK; x.beginPath(); x.arc(52, -58, 11 * eo(k * 2 - 1.2), 0, 7); x.fill(); x.restore();
}
// logo + nom côte à côte, centrés : k1 = tracé du logo, k2 = apparition du nom (le logo part du centre puis glisse à gauche)
function lockup(cy_, k1, k2, slide) {
  x.save(); x.font = SANS(700, 150); x.letterSpacing = '-7.5px'; const tw = x.measureText(C.name).width; x.restore();
  const gw = 130 + 46 + tw, left = W / 2 - gw / 2; const mx = lerp(W / 2 - 14, left + 51, slide);
  logoMark(mx, cy_, 1.25, k1); wordmark(C.name, mx - 51 + 176, cy_ + 6, 150, k2, 'left');
}
function wordmark(txt, cx_, cy_, size, k, align = 'center') {
  x.save(); x.globalAlpha = eo(k); x.font = SANS(700, size); x.letterSpacing = `${-size * .05}px`; x.fillStyle = INK; x.textAlign = align; x.textBaseline = 'middle';
  if (k < 1) x.filter = `blur(${((1 - eo(k)) * 12).toFixed(1)}px)`; x.fillText(txt, cx_ + (1 - eo(k)) * 30, cy_); x.restore();
}

// ---------- scènes ----------
function sticker(cy_, sk, boxed) {   // texte façon TikTok : contour noir (sur fond sombre) ou étiquette noire (sur fond blanc)
  x.save(); x.translate(W / 2, cy_); x.scale(sk, sk); x.font = SANS(700, 64); x.letterSpacing = '1px'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  const L = C.hook.sticker.split('\n'), lh = boxed ? 86 : 76;
  if (boxed) L.forEach((l, i) => { const w = x.measureText(l).width + 56, yy = (i - (L.length - 1) / 2) * lh; x.fillStyle = INK; rrect(x, -w / 2, yy - 43, w, 86, 18); x.fill(); });
  L.forEach((l, i) => { const yy = (i - (L.length - 1) / 2) * lh; if (!boxed) { x.lineWidth = 9; x.strokeStyle = '#000'; x.strokeText(l, 0, yy); } x.fillStyle = '#fff'; x.fillText(l, 0, yy + 2); }); x.restore();
}
const S = [];
const scene = (t0, t1, f) => S.push({ t0, t1, f });

// 0 · accroche « terminal » filmé à la main, autocollant TikTok
scene(0, 3.35, (t) => {
  const g = x.createRadialGradient(W / 2, H * .45, 100, W / 2, H * .5, H * .8); g.addColorStop(0, '#3a3d3a'); g.addColorStop(1, '#0c0d0c'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  const zk = ein(k01(t, 2.7, .62)); const z = 1 + zk * 7;
  x.save(); const shx = Math.sin(t * 5.3) * 6 + Math.sin(t * 13.1) * 2.5, shy = Math.cos(t * 4.1) * 7 + Math.sin(t * 11.7) * 2;
  x.translate(W / 2 + shx * (1 - zk), H * .5 + shy * (1 - zk)); x.scale(z * 1.1, z * 1.1); x.rotate((-2.2 + Math.sin(t * 1.3) * .6) * Math.PI / 180 * (1 - zk)); x.transform(1, -.035 * (1 - zk), .05 * (1 - zk), 1, 0, 0);
  // moniteur
  const MW = 960, MH = 620; x.fillStyle = '#060606'; rrect(x, -MW / 2 - 18, -MH / 2 - 18, MW + 36, MH + 36, 26); x.fill();
  x.fillStyle = '#17181a'; rrect(x, -MW / 2, -MH / 2, MW, MH, 10); x.fill();
  x.save(); rrect(x, -MW / 2, -MH / 2, MW, MH, 10); x.clip();
  x.fillStyle = '#232427'; x.fillRect(-MW / 2, -MH / 2, MW, 46); [['#ff5f57', 0], ['#febc2e', 1], ['#28c840', 2]].forEach(([c, i]) => { x.fillStyle = c; x.beginPath(); x.arc(-MW / 2 + 30 + i * 26, -MH / 2 + 23, 8, 0, 7); x.fill(); });
  x.fillStyle = '#8d8f94'; x.font = MONO(20); x.textAlign = 'center'; x.fillText('terminal', 0, -MH / 2 + 30); x.textAlign = 'left';
  const L = C.hook.lines; let y = -MH / 2 + 124; x.font = MONO(32);
  L.forEach((l, i) => {
    if (t < l.t) return; const n = l.type ? Math.floor((t - l.t) * (l.cps || 34)) : l.s.length; const s = l.s.slice(0, n);
    x.fillStyle = l.c || '#e8e8e8'; x.fillText(s, -MW / 2 + 44, y);
    if (l.type && n < l.s.length && Math.floor(t * 4) % 2 === 0) { const cw = x.measureText(s).width; x.fillStyle = '#e8e8e8'; x.fillRect(-MW / 2 + 46 + cw, y - 27, 16, 34); }
    y += l.gap || 56;
  });
  const gl = x.createLinearGradient(-MW / 2, -MH / 2, MW / 2, MH / 2); gl.addColorStop(0, 'rgba(255,255,255,.07)'); gl.addColorStop(.5, 'rgba(255,255,255,0)'); gl.addColorStop(1, 'rgba(255,255,255,.03)'); x.fillStyle = gl; x.fillRect(-MW / 2, -MH / 2, MW, MH);
  x.restore();
  x.fillStyle = '#0a0a0a'; x.fillRect(-60, MH / 2 + 18, 120, 140); x.restore();
  // flou de mise au point léger (filmé au téléphone)
  const wf = clamp((t - 2.95) / .4); if (wf > 0) { x.fillStyle = `rgba(247,247,245,${eo(wf)})`; x.fillRect(0, 0, W, H); }
  // autocollant
  const sk = back(k01(t, .15, .3)) * (1 - clamp((t - 2.85) / .2)); if (sk > 0) {
    sticker(430, sk);
  }
});

// fond clair + petites cartes « corvées » qui flottent
function chipsField(t, a, seed = 1, spread = 1, burst = 0) {
  const P = [[-300, -500], [290, -640], [-320, 450], [300, 590], [-400, -250], [380, 250], [-60, -790], [120, 800]];
  C.chips.forEach((c, i) => {
    const [px, py] = P[i % P.length]; const dz = .78 + hash(i * 3.1 + seed) * .5; const dr = t * (14 + 10 * hash(i + seed)) * (i % 2 ? 1 : -1);
    const bx = px * spread * (1 + burst * .5), by = py * spread * (1 + burst * .5);
    chip(c, W / 2 + bx + dr, H / 2 + by + Math.sin(t * .8 + i) * 10, dz * (1 + burst * .15), a * (.55 + .45 * (1 - Math.abs(dz - 1))), Math.abs(dz - 1.02) * 10 + burst * 6);
  });
}
// 1 · « Vendre en ligne ne devrait pas vouloir dire tout faire. »
scene(3.35, 5.75, (t, lt) => {
  chipsField(t, eo(k01(lt, 0, .6)) * (1 - k01(lt, 2.15, .25)), 1, lerp(1.15, 1, eo(k01(lt, 0, 1.2))));
  x.save(); const z = lerp(1.05, 1, eo(k01(lt, 0, 1.4))); x.translate(W / 2, H / 2); x.scale(z, z); x.translate(-W / 2, -H / 2);
  rich(C.s1, H / 2, 86, lt, { t0: .1, stag: .08, out: 2.12 }); x.restore();
});
// 2 · mots rapides
C.words.forEach((wd, i) => scene(5.75 + i * .82, 5.75 + (i + 1) * .82, (t, lt) => {
  const b = eo(k01(lt, 0, .5)); x.save(); x.globalAlpha = 1; chipsField(t + i * 3, .9 * (1 - k01(lt, .7, .12)), 7 + i * 5, lerp(.35, 1.05, b), 1 - b); x.restore();
  const z = lerp(1.22, 1, eo(k01(lt, 0, .32))); x.save(); x.translate(W / 2, H / 2); x.scale(z, z); x.translate(-W / 2, -H / 2);
  rich(wd, H / 2, 132, lt, { t0: 0, dur: .28, out: .7, outd: .12 }); x.restore();
}));
// 3 · « Et si tu n'avais plus à le faire ? »
const t3 = 5.75 + C.words.length * .82;
scene(t3, t3 + 1.7, (t, lt) => { rich(C.s3, H / 2, 90, lt, { t0: .05, stag: .13, dur: .55, out: 1.45, outd: .25 }); });
// 4 · logo
const t4 = t3 + 1.7;
scene(t4, t4 + 1.35, (t, lt) => {
  const out = eio(k01(lt, 1.08, .27)); x.save(); x.globalAlpha = 1 - out; x.filter = out > .02 ? `blur(${(out * 14).toFixed(1)}px)` : 'none';
  lockup(H / 2, k01(lt, 0, .62), k01(lt, .5, .45), eio(k01(lt, .42, .5))); x.restore();
});
// 5 · « Donne-lui un objectif. » + saisie
const t5 = t4 + 1.35;
scene(t5, t5 + 3.6, (t, lt) => {
  const out = eio(k01(lt, 3.32, .28)); x.save(); x.globalAlpha = 1 - out; if (out > .02) x.filter = `blur(${(out * 14).toFixed(1)}px)`;
  const up = eo(k01(lt, 0, .5)); rich(C.goal.h, 760 + (1 - up) * 30, 80, lt, { t0: 0, stag: .09 });
  const bw = 960, bh = 236, bx = W / 2 - bw / 2, by = 860; const bk = eo(k01(lt, .25, .5));
  x.save(); x.globalAlpha *= bk; x.translate(0, (1 - bk) * 40); shadowCard(bx, by, bw, bh, 36);
  const typ0 = .75, cps = C.goal.cps || 26; const n = clamp(Math.floor((lt - typ0) * cps), 0, C.goal.prompt.length);
  x.font = UI(500, 40); x.textBaseline = 'middle'; const lines = []; let cur = '';
  C.goal.prompt.split(' ').forEach(wd => { const tst = cur ? cur + ' ' + wd : wd; if (x.measureText(tst).width > bw - 200 && cur) { lines.push(cur + ' '); cur = wd; } else cur = tst; }); lines.push(cur);
  let rem = n, cx1 = bx + 48, cy1 = by + 72;
  if (!n) { x.fillStyle = MUTED; x.fillText(C.goal.ph, bx + 48, cy1); }
  lines.forEach((ln, i) => { const s = ln.slice(0, Math.max(0, rem)); rem -= ln.length; if (!s) return; x.fillStyle = INK; x.fillText(s, bx + 48, by + 72 + i * 56); cx1 = bx + 48 + x.measureText(s).width; cy1 = by + 72 + i * 56; });
  if (Math.floor(lt * 3.2) % 2 === 0 || (n > 0 && n < C.goal.prompt.length)) { x.fillStyle = INK; x.fillRect(cx1 + 3, cy1 - 25, 3, 50); }
  const tc = 2.85, press = clamp(1 - Math.abs(lt - tc) / .12); const sbx = bx + bw - 76, sby = by + bh - 70;
  x.fillStyle = n >= C.goal.prompt.length ? INK : '#c9c9c6'; x.beginPath(); x.arc(sbx, sby, 34 * (1 - press * .12), 0, 7); x.fill();
  x.strokeStyle = '#fff'; x.lineWidth = 5; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(sbx, sby + 13); x.lineTo(sbx, sby - 13); x.moveTo(sbx - 11, sby - 3); x.lineTo(sbx, sby - 14); x.lineTo(sbx + 11, sby - 3); x.stroke();
  if (lt > tc) { const r = eo(k01(lt, tc, .45)); x.strokeStyle = `rgba(17,17,19,${.35 * (1 - r)})`; x.lineWidth = 3; x.beginPath(); x.arc(sbx, sby, 34 + r * 40, 0, 7); x.stroke(); }
  x.restore();
  const mk = eio(k01(lt, 2.25, .55)); if (lt > 2.1) cursor(lerp(W - 40, sbx + 6, mk), lerp(H - 300, sby + 6, mk), press);
  x.restore();
});
// 6 · plan de tâches qui se coche
const t6 = t5 + 3.6;
scene(t6, t6 + 2.05, (t, lt) => {
  performanceT = lt; const out = eio(k01(lt, 1.8, .25)); x.save(); x.globalAlpha = 1 - out; if (out > .02) x.filter = `blur(${(out * 14).toFixed(1)}px)`;
  const z = lerp(1.06, 1.0, eo(k01(lt, 0, 2))); x.translate(W / 2, H / 2); x.scale(z, z); x.translate(-W / 2, -H / 2);
  const pw = 960, rows = C.tasks.items, ph = 210 + rows.length * 118, px = W / 2 - pw / 2, py = H / 2 - ph / 2; const ck = eo(k01(lt, 0, .4));
  x.globalAlpha *= ck; shadowCard(px, py + (1 - ck) * 40, pw, ph, 32);
  x.textBaseline = 'alphabetic'; x.fillStyle = MUTED; x.font = UI(500, 28); x.fillText(C.tasks.label, px + 48, py + 74);
  x.fillStyle = INK; x.font = UI(600, 34); let f = 34; while (x.measureText(C.goal.prompt).width > pw - 96 && f > 22) { f--; x.font = UI(600, f); } x.fillText(C.goal.prompt, px + 48, py + 124);
  x.fillStyle = LINE; x.fillRect(px + 48, py + 162, pw - 96, 2);
  rows.forEach((r, i) => {
    const a = .25 + i * .3; if (lt < a) return; const rk = eo(k01(lt, a, .3)); const yy = py + 236 + i * 118;
    x.save(); x.globalAlpha *= rk; x.translate((1 - rk) * 30, 0); checkT = a + .38; check(px + 74, yy, lt >= checkT ? 1 : 0, 21);
    x.fillStyle = INK; x.font = UI(500, 34); x.textBaseline = 'middle'; x.fillText(r[0], px + 122, yy); x.fillStyle = MUTED; x.font = UI(400, 27); x.textAlign = 'right'; x.fillText(r[1], px + pw - 48, yy); x.restore();
  });
  x.restore();
});
// 7 · cartes « Recherche. Annonce. Prix. »
const t7 = t6 + 2.05, CD = 1.15;
function cardResearch(lt, c) {
  x.fillStyle = MUTED; x.font = UI(500, 24); x.fillText(c.kicker, 48, 70); pill(c.badge, 820 - 48, 62, { size: 22, right: true, pad: 36, fill: SOFT, color: INK });
  x.fillStyle = INK; x.font = SANS(600, 46); x.letterSpacing = '-1px'; x.fillText(c.title, 48, 140); x.letterSpacing = '0px'; x.fillStyle = MUTED; x.font = UI(400, 26); x.fillText(c.sub, 48, 184);
  const vals = [22, 30, 34, 38, 41, 36, 39, 44, 37, 40, 33, 38]; const bx = 48, by = 470, bw = 724; const mx = 46;
  vals.forEach((v, i) => { const kk = eo(k01(lt, .15 + i * .03, .4)); const hh = v / mx * 230 * kk; x.fillStyle = i === 3 ? INK : '#d8d8d4'; rrect(x, bx + i * (bw / vals.length) + 6, by - hh, bw / vals.length - 12, hh, 8); x.fill(); });
  x.fillStyle = LINE; x.fillRect(48, by + 10, 724, 2);
  c.rows.forEach((r, i) => { const yy = 560 + i * 62; x.fillStyle = MUTED; x.font = UI(400, 28); x.textAlign = 'left'; x.fillText(r[0], 48, yy); x.fillStyle = INK; x.font = UI(600, 28); x.textAlign = 'right'; x.fillText(r[1], 772, yy); x.textAlign = 'left'; });
}
function cardList(lt, c) {
  x.fillStyle = MUTED; x.font = UI(500, 24); x.fillText(c.kicker, 48, 70);
  const g = x.createLinearGradient(48, 100, 48, 390); g.addColorStop(0, '#e9e9e6'); g.addColorStop(1, '#dcdcd8'); x.fillStyle = g; rrect(x, 48, 100, 724, 290, 20); x.fill();
  x.strokeStyle = '#b9b9b5'; x.lineWidth = 6; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(410, 175); x.quadraticCurveTo(410, 150, 432, 150); x.moveTo(410, 175); x.lineTo(410, 190); x.lineTo(300, 260); x.lineTo(520, 260); x.lineTo(410, 190); x.stroke();
  x.fillStyle = '#9d9d99'; x.font = UI(500, 22); x.textAlign = 'center'; x.fillText(c.photo, 410, 330); x.textAlign = 'left';
  const tn = clamp(Math.floor((lt - .08) * 95), 0, c.title.length); x.fillStyle = INK; x.font = SANS(600, 38); x.letterSpacing = '-.6px'; x.fillText(c.title.slice(0, tn), 48, 450); x.letterSpacing = '0px';
  let acc = c.title.length; c.desc.forEach((d, i) => { const n = clamp(Math.floor((lt - .08) * 95) - acc, 0, d.length); acc += d.length; x.fillStyle = '#55555b'; x.font = UI(400, 27); x.fillText(d.slice(0, n), 48, 508 + i * 44); });
  let px = 48; c.tags.forEach((tg, i) => { const kk = eo(k01(lt, .7 + i * .08, .25)); if (kk <= 0) return; x.save(); x.globalAlpha *= kk; px += pill(tg, px, 680, { size: 22, left: true, fill: SOFT, color: INK, pad: 32 }) + 12; x.restore(); });
}
function cardPrice(lt, c) {
  x.fillStyle = MUTED; x.font = UI(500, 24); x.fillText(c.kicker, 48, 70);
  const v = lerp(0, c.price.v, eo(k01(lt, .05, .55))); x.fillStyle = INK; x.font = SANS(600, 150); x.letterSpacing = '-6px'; x.fillText(fmt(v, c.price), 40, 230); x.letterSpacing = '0px';
  c.comps.forEach((r, i) => { const kk = eo(k01(lt, .25 + i * .1, .3)); if (kk <= 0) return; const yy = 330 + i * 78; x.save(); x.globalAlpha *= kk; x.fillStyle = SOFT; rrect(x, 48, yy - 30, 724, 60, 14); x.fill();
    x.fillStyle = '#55555b'; x.font = UI(400, 26); x.textBaseline = 'middle'; x.fillText(r[0], 72, yy); x.fillStyle = INK; x.font = UI(600, 26); x.textAlign = 'right'; x.fillText(r[1], 748, yy); x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.restore(); });
  x.fillStyle = LINE; x.fillRect(48, 600, 724, 2); x.fillStyle = MUTED; x.font = UI(400, 28); x.fillText(c.margin[0], 48, 660);
  const mk = eo(k01(lt, .5, .4)); x.fillStyle = INK; x.font = UI(700, 34); x.textAlign = 'right'; x.globalAlpha *= mk; x.fillText(c.margin[1], 772, 662); x.textAlign = 'left';
}
const CARDS = [cardResearch, cardList, cardPrice];
scene(t7, t7 + CD * 3, (t, lt) => {
  const out = eio(k01(lt, CD * 3 - .22, .22)); x.save(); x.globalAlpha = 1 - out; if (out > .02) x.filter = `blur(${(out * 14).toFixed(1)}px)`;
  const ci = Math.min(2, Math.floor(lt / CD)); const cl = lt - ci * CD;
  for (let j = Math.max(0, ci - 1); j <= ci; j++) {
    const ent = j === ci ? eo(k01(cl, 0, .42)) : 1; const left = j < ci ? eo(k01(cl, 0, .42)) : 0;
    const cxp = W / 2 + (1 - ent) * 760 - left * 640, sc = 1 - left * .2, al = (j === ci ? ent : 1 - left * .65);
    x.save(); x.globalAlpha *= al; if (j < ci && left > .05) x.filter = `blur(${(left * 6).toFixed(1)}px)`; x.translate(cxp, 900); x.scale(sc * 1.14, sc * 1.14); x.translate(-410, -380);
    shadowCard(0, 0, 820, 760, 34); x.textBaseline = 'alphabetic'; x.textAlign = 'left'; CARDS[j](j === ci ? cl : CD, C.cards[j]); x.restore();
  }
  // grand mot en bas à gauche
  const lk = eo(k01(cl, .08, .3)); x.save(); x.globalAlpha *= lk; if (lk < 1) x.filter = `blur(${((1 - lk) * 10).toFixed(1)}px)`; x.font = SANS(600, 88); x.letterSpacing = '-2.5px'; x.fillStyle = INK; x.fillText(C.cards[ci].label, 80, 1520 + (1 - lk) * 24); x.restore();
  x.restore();
});
// 8 · tableau de bord
const t8 = t7 + CD * 3;
scene(t8, t8 + 1.55, (t, lt) => {
  const out = eio(k01(lt, 1.3, .25)); x.save(); x.globalAlpha = 1 - out; if (out > .02) x.filter = `blur(${(out * 14).toFixed(1)}px)`;
  const z = lerp(1.08, 1.0, eo(k01(lt, 0, 1.5))); x.translate(W / 2, H / 2); x.scale(z, z); x.translate(-W / 2, -H / 2);
  const D = C.dash; const pw = 940, ph = 1060, px = W / 2 - pw / 2, py = H / 2 - ph / 2 - 20; const ck = eo(k01(lt, 0, .35)); x.globalAlpha *= ck; shadowCard(px, py, pw, ph, 36);
  x.textBaseline = 'alphabetic'; x.fillStyle = INK; x.font = SANS(600, 64); x.letterSpacing = '-2px'; x.fillText(D.hello, px + 56, py + 120); x.letterSpacing = '0px'; x.fillStyle = MUTED; x.font = UI(400, 28); x.fillText(D.sub, px + 56, py + 170);
  D.stats.forEach((s, i) => { const yy = py + 230 + i * 150; const kk = eo(k01(lt, .12 + i * .1, .35)); x.save(); x.globalAlpha *= kk; x.fillStyle = SOFT; rrect(x, px + 56, yy, pw - 112, 124, 22); x.fill();
    x.fillStyle = MUTED; x.font = UI(500, 26); x.fillText(s.k, px + 92, yy + 74); x.fillStyle = INK; x.font = SANS(600, 54); x.textAlign = 'right'; x.letterSpacing = '-1.5px'; x.fillText(fmt(lerp(0, s.v, eo(k01(lt, .2 + i * .1, .6))), s), px + pw - 92, yy + 82); x.letterSpacing = '0px'; x.textAlign = 'left'; x.restore(); });
  const cx0 = px + 56, cw = pw - 112, cy0 = py + 960, chh = 230; const pts = [.2, .28, .25, .4, .38, .52, .5, .66, .62, .8, .86]; const pk = eo(k01(lt, .3, .9));
  x.strokeStyle = INK; x.lineWidth = 6; x.lineJoin = 'round'; x.lineCap = 'round'; x.beginPath(); const nn = (pts.length - 1) * pk;
  for (let i = 0; i <= Math.floor(nn); i++) { const px_ = cx0 + i / (pts.length - 1) * cw, py_ = cy0 - pts[i] * chh; i ? x.lineTo(px_, py_) : x.moveTo(px_, py_); }
  const fi = Math.floor(nn), fr = nn - fi; if (fi < pts.length - 1) x.lineTo(cx0 + (fi + fr) / (pts.length - 1) * cw, cy0 - lerp(pts[fi], pts[fi + 1], fr) * chh); x.stroke();
  x.restore();
});
// 9 · « Plus de ventes. Moins de corvées. »
const t9 = t8 + 1.55;
scene(t9, t9 + 1.55, (t, lt) => rich(C.s9, H / 2, 92, lt, { t0: .05, stag: .1, out: 1.3, outd: .25 }));
// 10 · « Arrête de tout faire. » → « Commence à diriger. »
const t10 = t9 + 1.55;
scene(t10, t10 + 1.6, (t, lt) => { rich(C.s10a, H / 2, 96, lt, { t0: .02, stag: .08, out: .72, outd: .2 }); rich(C.s10b, H / 2, 96, lt, { t0: .82, stag: .09, out: 1.4, outd: .2 }); });
// 11 · fin : logo, slogan, pastille « concept »
const t11 = t10 + 1.6, TOTAL = +(t11 + 2.3).toFixed(2);
scene(t11, TOTAL, (t, lt) => {
  lockup(H / 2 - 60, k01(lt, 0, .6), k01(lt, .3, .45), eio(k01(lt, .25, .5)));
  const sk = eo(k01(lt, .6, .45)); x.save(); x.globalAlpha = sk; if (sk < 1) x.filter = `blur(${((1 - sk) * 10).toFixed(1)}px)`; x.fillStyle = '#4b4b50'; x.font = UI(500, 40); x.textAlign = 'center'; x.fillText(C.end.tag, W / 2, H / 2 + 80 + (1 - sk) * 16); x.restore();
  const pk = back(k01(lt, .85, .4)); if (pk > 0) { x.save(); x.translate(W / 2, H / 2 + 175); x.scale(pk, pk); pill(C.end.pill, 0, 0, { size: 28, pad: 64 }); x.restore(); }
});

function frame(t) {
  t = clamp(t, 0, TOTAL - 1e-3); x.setTransform(1, 0, 0, 1, 0, 0); x.filter = 'none'; x.globalAlpha = 1; x.letterSpacing = '0px'; x.textAlign = 'left'; x.fillStyle = BG; x.fillRect(0, 0, W, H);
  for (const s of S) if (t >= s.t0 && t < s.t1) { x.save(); s.f(t, t - s.t0); x.restore(); }
}
window.frameAt = t => { frame(t); return cv.toDataURL('image/jpeg', .95).slice(23); };
window.pngAt = t => { frame(t); return cv.toDataURL('image/png').slice(22); };
window.coverAt = t => { frame(C.cover ?? t); x.save(); x.letterSpacing = '0px'; sticker(590, 1, true); x.restore(); return cv.toDataURL('image/png').slice(22); };
window.timeline = () => {
  const sfx = []; const add = (t, k, v = 1, pan = 0) => sfx.push({ t: +t.toFixed(3), k, v, pan, r: hash(t * 7.7) });
  C.hook.lines.forEach(l => { if (l.type) for (let i = 0; i < l.s.length; i += 2) add(l.t + i / (l.cps || 34), 'key', .35, (hash(i) - .5) * .4); else add(l.t, 'tick', .5); });
  add(2.35, 'riser', .6); add(3.3, 'whoosh', .7);
  add(3.45, 'pop', .25, -.3); add(3.6, 'pop', .22, .3); add(3.75, 'pop', .2, 0);
  C.words.forEach((_, i) => { add(5.75 + i * .82, 'hit', .45); add(5.73 + i * .82, 'whoosh', .35, i % 2 ? .3 : -.3); });
  add(t3, 'whoosh', .4); add(t4 - 1, 'riser', .55); add(t4 + .05, 'boom', .45); add(t4 + .5, 'sparkle', .3);
  add(t5, 'whoosh', .4); for (let i = 0; i < C.goal.prompt.length; i += 2) add(t5 + .75 + i / (C.goal.cps || 26), 'key', .38, (hash(i * 3) - .5) * .3); add(t5 + 2.85, 'lamp_click', .8); add(t5 + 3.35, 'whoosh', .45);
  C.tasks.items.forEach((_, i) => { add(t6 + .25 + i * .3, 'tick', .4); add(t6 + .63 + i * .3, 'pop_hi', .35); });
  [0, 1, 2].forEach(i => add(t7 + i * CD - .02, 'whoosh', .45, .4)); add(t7 + 2 * CD + .2, 'coin', .45);
  add(t8, 'whoosh', .4); add(t8 + .5, 'ding', .25);
  add(t9, 'whoosh', .35); add(t10, 'whoosh', .35); add(t10 + .8, 'whoosh', .3); add(t11 - .9, 'riser', .5); add(t11 + .02, 'boom', .5); add(t11 + .85, 'pop', .4);
  sfx.sort((a, b) => a.t - b.t); return { total: TOTAL, fps: FPS, shots: S.map((s, i) => ({ id: 'p' + i, t0: s.t0, t1: s.t1 })), sfx, beds: [] };
};
window.ready = true;
