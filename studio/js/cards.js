// Cartes « interface » 3D : un panneau dont le contenu est décrit par des lignes (rows) qui apparaissent au fil de la voix
import { THREE, PAL, FONT, newCanvas, canvasTex, rrect, clamp, lerp, ease, pop, smooth } from './core.js';

const PPM = 560;   // pixels de texture par unité 3D
export const THEMES = {
  dark:   { bg: '#16161c', border: '#33333c', text: '#F4F1EA', muted: '#A2A2AD', accent: PAL.orange, accentText: '#0B0B0E', track: '#2a2a33', good: PAL.orange, rowBg: '#1f1f27' },
  light:  { bg: '#F4F1EA', border: '#d9d4c9', text: '#0E0E12', muted: '#6c685f', accent: PAL.orange, accentText: '#0B0B0E', track: '#ddd8cd', good: PAL.orange, rowBg: '#ebe6db' },
  orange: { bg: PAL.orange, border: '#ff8a3d', text: '#0B0B0E', muted: 'rgba(11,11,14,.62)', accent: '#0B0B0E', accentText: '#F4F1EA', track: 'rgba(11,11,14,.18)', good: '#0B0B0E', rowBg: 'rgba(11,11,14,.10)' },
};
const SZ = { tag: 30, h1: 78, h2: 56, p: 42, item: 46, big: 200, src: 27, kv: 46 };

function icon(c, kind, x, y, r, th, n) {
  c.save(); c.translate(x, y); c.lineCap = 'round'; c.lineJoin = 'round';
  if (kind === 'num') { c.fillStyle = th.accent; c.beginPath(); c.arc(0, 0, r * 1.05, 0, Math.PI * 2); c.fill(); c.fillStyle = th.accentText; c.font = FONT(900, r * 1.35); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(n || 1), 0, r * .06); }
  if (kind === 'check' || kind === 'cross' || kind === 'warn' || kind === 'dot') {
    c.fillStyle = kind === 'cross' ? (th.bg === PAL.orange ? '#0B0B0E' : '#5a5a66') : kind === 'warn' ? (th.bg === PAL.orange ? '#0B0B0E' : PAL.orange) : th.accent;
    c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fill();
    c.strokeStyle = th.accentText; c.lineWidth = r * .24;
    if (kind === 'check') { c.strokeStyle = '#0B0B0E'; c.beginPath(); c.moveTo(-r * .42, r * .02); c.lineTo(-r * .1, r * .36); c.lineTo(r * .46, -r * .3); c.stroke(); }
    else if (kind === 'cross') { c.strokeStyle = '#F4F1EA'; c.beginPath(); c.moveTo(-r * .32, -r * .32); c.lineTo(r * .32, r * .32); c.moveTo(r * .32, -r * .32); c.lineTo(-r * .32, r * .32); c.stroke(); }
    else if (kind === 'warn') { const ic = th.bg === PAL.orange ? '#F4F1EA' : '#0B0B0E'; c.strokeStyle = ic; c.beginPath(); c.moveTo(0, -r * .5); c.lineTo(0, r * .12); c.stroke(); c.fillStyle = ic; c.beginPath(); c.arc(0, r * .42, r * .13, 0, Math.PI * 2); c.fill(); }
  }
  c.restore();
}

// ---------- mise en page ----------
function layout(rows, W, th, pad) {
  const m = newCanvas(8, 8).getContext('2d'); let y = pad; const inner = W - pad * 2;
  rows.forEach((r, i) => {
    r.y = y; const k = r.t;
    if (k === 'gap') r.h = r.h || 28;
    else if (k === 'div') r.h = 20;
    else if (k === 'tag') { m.font = FONT(900, SZ.tag); r.w = m.measureText(r.s).width + 44; r.h = SZ.tag * 1.85 + 14; }
    else if (k === 'h1' || k === 'h2' || k === 'p' || k === 'src') {
      const size = r.size || SZ[k], lh = size * (k === 'p' ? 1.28 : 1.1); m.font = FONT(k === 'p' || k === 'src' ? 600 : 900, size);
      r.lines = wrapWords(m, r.s, inner); r.lh = lh; r.size = size; r.h = r.lines.length * lh + 8;
    } else if (k === 'big') { r.size = r.size || SZ.big; r.h = r.size * 1.0 + (r.cap ? 46 : 0); }
    else if (k === 'item') {
      const size = r.size || SZ.item; m.font = FONT(700, size); r.size = size; r.lines = wrapWords(m, r.s, inner - size * 1.5); r.lh = size * 1.2; r.h = Math.max(size * 1.35, r.lines.length * r.lh) + 22;
    } else if (k === 'kv') { r.size = r.size || SZ.kv; r.h = r.size * 1.5; }
    else if (k === 'bar') { r.h = 118; }
    else if (k === 'range') { r.h = 210; }
    else if (k === 'pill') { r.size = r.size || 40; r.h = r.size * 1.9; }
    y += r.h + (r.mb ?? (k === 'h1' ? 14 : k === 'tag' ? 18 : 6));
  });
  return y + pad - 6;
}
function parseWords(raw) {
  const out = []; let on = false;
  String(raw).split('\n').forEach((par, pi) => {
    if (pi > 0) out.push({ nl: true });
    par.split(' ').forEach(tok => { if (tok === '') return; let acc = on, clean = ''; for (const ch of tok) { if (ch === '*') { on = !on; if (on) acc = true; } else clean += ch; } out.push({ w: clean, acc }); });
  });
  return out;
}
function wrapWords(ctx, raw, maxW) {
  const lines = [[]]; let cur = '';
  parseWords(raw).forEach(wd => {
    if (wd.nl) { lines.push([]); cur = ''; return; }
    const t = cur ? cur + ' ' + wd.w : wd.w;
    if (ctx.measureText(t).width > maxW && lines[lines.length - 1].length) { lines.push([wd]); cur = wd.w; } else { lines[lines.length - 1].push(wd); cur = t; }
  });
  return lines;
}
function drawWords(c, ln, x, y, colors) {
  const sp = c.measureText(' ').width; ln.forEach(wd => { c.fillStyle = wd.acc ? colors[1] : colors[0]; c.fillText(wd.w, x, y); x += c.measureText(wd.w).width + sp; });
}
const lineW = (c, ln) => ln.reduce((a, wd) => a + c.measureText(wd.w).width, 0) + c.measureText(' ').width * Math.max(0, ln.length - 1);

export function makeCard(spec) {
  const th = THEMES[spec.theme || 'dark']; const w = spec.w || 1.5; const Wp = Math.round(w * PPM); const pad = Math.round((spec.pad ?? .07) * PPM);
  const rows = (spec.rows || []).map((r, i) => Object.assign({ t: 'p' }, r)); let tcur = 0.15;
  rows.forEach(r => { if (r.at === undefined && r.t !== 'gap' && r.t !== 'div') { r.at = tcur; tcur += .16; } else if (r.at !== undefined) tcur = Math.max(tcur, r.at + .12); });
  const Hp = Math.round(Math.max(spec.minH ? spec.minH * PPM : 0, layout(rows, Wp, th, pad)));
  const cv = newCanvas(Wp, Hp), c = cv.getContext('2d'); const tex = canvasTex(cv, 8);
  const geo = new THREE.PlaneGeometry(Wp / PPM, Hp / PPM);
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, side: THREE.DoubleSide, depthWrite: false });
  const mesh = new THREE.Mesh(geo, mat); const group = new THREE.Group(); group.add(mesh); mesh.renderOrder = 3;
  // ombre douce
  const sc = newCanvas(256, 256), sx = sc.getContext('2d'); sx.filter = 'blur(14px)'; sx.fillStyle = 'rgba(0,0,0,.55)'; rrect(sx, 40, 40, 176, 176, 30); sx.fill();
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(Wp / PPM * 1.28, Hp / PPM * 1.28), new THREE.MeshBasicMaterial({ map: canvasTex(sc), transparent: true, depthWrite: false, opacity: spec.theme === 'light' ? .55 : .9 })); sh.position.set(.015, -.03, -.012); group.add(sh); sh.renderOrder = 2;
  let lastKey = '';
  function draw(lt) {
    const key = Math.round(lt * 60) + ''; if (key === lastKey) return; lastKey = key;
    c.clearRect(0, 0, Wp, Hp);
    c.fillStyle = th.bg; rrect(c, 0, 0, Wp, Hp, 38); c.fill(); c.strokeStyle = th.border; c.lineWidth = 3; rrect(c, 1.5, 1.5, Wp - 3, Hp - 3, 37); c.stroke();
    rows.forEach(r => {
      const a = ease((lt - r.at) / .32); if (a <= 0) return; const x0 = pad + (1 - a) * 46; c.save(); c.globalAlpha = a; const k = r.t;
      if (k === 'tag') { c.fillStyle = r.fill || th.accent; rrect(c, x0, r.y + 6, r.w, r.h - 14, (r.h - 14) / 2); c.fill(); c.fillStyle = r.fg || th.accentText; c.font = FONT(900, SZ.tag); c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(r.s, x0 + 22, r.y + r.h / 2 - 1); }
      else if (k === 'h1' || k === 'h2' || k === 'p' || k === 'src') {
        c.font = FONT(k === 'p' || k === 'src' ? 600 : 900, r.size); c.textBaseline = 'alphabetic'; c.textAlign = 'left';
        const base0 = k === 'src' ? [th.muted, th.accent] : [(k === 'p' && r.muted) ? th.muted : th.text, r.accent || th.accent];
        r.lines.forEach((ln, i) => { const x = r.align === 'center' ? Wp / 2 - lineW(c, ln) / 2 : x0; drawWords(c, ln, x, r.y + r.size * .92 + i * r.lh, base0); });
      } else if (k === 'big') {
        const target = r.num !== undefined ? r.num : null; let s = r.s; if (target !== null) s = (r.pre || '') + Math.round(target * smooth((lt - r.at) / (r.count || .9))).toLocaleString('fr-FR') + (r.suf || '');
        c.font = FONT(900, r.size); c.textBaseline = 'alphabetic'; c.textAlign = r.align === 'center' ? 'center' : 'left'; c.fillStyle = r.color || th.accent; c.fillText(s, r.align === 'center' ? Wp / 2 : x0, r.y + r.size * .86);
        if (r.cap) { c.font = FONT(700, 34); c.fillStyle = th.muted; c.fillText(r.cap, r.align === 'center' ? Wp / 2 : x0, r.y + r.size + 30); }
      } else if (k === 'item') {
        icon(c, r.icon || 'check', x0 + r.size * .5, r.y + r.size * .72, r.size * .46, th, r.n); c.font = FONT(700, r.size); c.fillStyle = th.text; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
        r.lines.forEach((ln, i) => drawWords(c, ln, x0 + r.size * 1.25, r.y + r.size * .92 + i * r.lh, [th.text, th.accent]));
      } else if (k === 'kv') {
        c.font = FONT(700, r.size); c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillStyle = r.muted ? th.muted : th.text; c.fillText(r.k, x0, r.y + r.h / 2); c.textAlign = 'right'; c.font = FONT(900, r.size); c.fillStyle = r.color || th.accent; c.fillText(r.v, Wp - pad, r.y + r.h / 2);
      } else if (k === 'bar') {
        const bw = Wp - pad * 2; c.font = FONT(700, 36); c.fillStyle = th.text; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(r.k, x0, r.y + 38); c.textAlign = 'right'; c.font = FONT(900, 38); c.fillStyle = r.color || th.accent; c.fillText(r.v, Wp - pad, r.y + 38);
        c.fillStyle = th.track; rrect(c, pad, r.y + 56, bw, 32, 16); c.fill(); const f = clamp(r.n / (r.max || 1)) * smooth((lt - r.at) / .8); c.fillStyle = r.color || th.accent; rrect(c, pad, r.y + 56, Math.max(32, bw * f), 32, 16); c.fill();
      } else if (k === 'range') {
        const bw = Wp - pad * 2, ty = r.y + 120, lo = r.min, hi = r.max, X = v => pad + bw * (v - lo) / (hi - lo); const g = smooth((lt - r.at) / .8);
        c.fillStyle = th.track; rrect(c, pad, ty - 12, bw, 24, 12); c.fill(); const x1 = X(r.q1 ?? lo), x2 = X(r.q2 ?? hi); c.fillStyle = th.accent; rrect(c, x1, ty - 12, Math.max(24, (x2 - x1) * g), 24, 12); c.fill();
        const mk = (v, lab, top) => { const x = X(v); c.fillStyle = th.text; c.beginPath(); c.arc(x, ty, 17, 0, Math.PI * 2); c.fill(); c.fillStyle = th.bg; c.beginPath(); c.arc(x, ty, 8, 0, 7); c.fill(); c.font = FONT(900, 44); c.fillStyle = th.text; c.textAlign = x < pad + 70 ? 'left' : x > Wp - pad - 70 ? 'right' : 'center'; c.fillText(lab, x < pad + 70 ? pad : x > Wp - pad - 70 ? Wp - pad : x, ty + (top ? -34 : 70)); };
        if (g > .2) { mk(lo, r.lo || (lo + ' €'), 1); mk(hi, r.hi || (hi + ' €'), 1); if (r.med !== undefined && g > .6) mk(r.med, r.medl || (r.med + ' €'), 0); }
      } else if (k === 'pill') {
        c.font = FONT(900, r.size); const tw = c.measureText(r.s).width + r.size * 1.2; const x = r.align === 'center' ? Wp / 2 - tw / 2 : x0; c.fillStyle = r.fill || th.rowBg; rrect(c, x, r.y, tw, r.h, r.h / 2); c.fill(); c.fillStyle = r.fg || th.text; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(r.s, x + tw / 2, r.y + r.h / 2 + 2);
      } else if (k === 'div') { c.fillStyle = th.border; c.fillRect(pad, r.y + 8, Wp - pad * 2, 3); }
      c.restore();
    });
    tex.needsUpdate = true;
  }
  draw(0);
  return { group, draw, w: Wp / PPM, h: Hp / PPM, rows, dispose() { tex.dispose(); geo.dispose(); } };
}

// étiquette (sprite orienté vers la caméra)
export function makeLabel(text, o = {}) {
  const size = o.size || 54, m = newCanvas(8, 8).getContext('2d'); m.font = FONT(o.weight || 900, size); const lines = String(text).split('\n'); const tw = Math.max(...lines.map(l => m.measureText(l).width));
  const padx = o.bg ? size * .6 : 8, pady = o.bg ? size * .38 : 8; const Wc = Math.ceil(tw + padx * 2), Hc = Math.ceil(lines.length * size * 1.15 + pady * 2);
  const cv = newCanvas(Wc, Hc), c = cv.getContext('2d');
  if (o.bg) { c.fillStyle = o.bg; rrect(c, 0, 0, Wc, Hc, Hc / 2 > 40 ? 34 : Hc / 2); c.fill(); }
  c.font = FONT(o.weight || 900, size); c.fillStyle = o.color || '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
  lines.forEach((l, i) => c.fillText(l, Wc / 2, pady + size * .6 + i * size * 1.15));
  const t = canvasTex(cv, 8); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })); const u = o.unit || 1 / 420; sp.scale.set(Wc * u, Hc * u, 1); sp.renderOrder = 4; return sp;
}
