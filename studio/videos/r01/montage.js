// « The real Wolf of Wall Street » — montage en relief (photos libres détourées, 2,5D), noir et blanc + or, voix anglaise.
// Temps calés sur build/voice.json (voir script.json). Photos : voir src/credits.json.
const have = async n => { try { const r = await fetch(`/videos/r01/img/${n}_bg.jpg`, { method: 'HEAD' }); return r.ok; } catch (e) { return false; } };
const OPT = { dicaprio: 'nyse', mic: 'phone', bill: 'floor2' };            // photos facultatives -> remplaçantes
const A = {}; for (const [n, alt] of Object.entries(OPT)) A[n] = (await have(n)) ? n : alt;

const assets = {
  belfort: { relief: .6 }, belfort2010: { relief: .6 }, wallsign: { relief: .3 }, nyse: { relief: .25 }, floor: { relief: .45 }, floor2: { subject: false },
  phone: { relief: .4 }, court: { relief: .3 }, cuffs: { relief: .3 },
};
for (const n of Object.values(A)) if (!assets[n]) assets[n] = n === 'bill' ? { relief: .25 } : { relief: .55 };

const CREDX = ['Jim.henderson, Battlesnake1 CC0', A.dicaprio === 'dicaprio' ? 'U.S. Dept. of State (PD)' : '', A.mic === 'mic' ? 'Florian-Media CC0' : ''].filter(Boolean).join(' · ');
const F = (x, y, z, ry = 0, rx = 0, roll = 0) => ({ x, y, z, ry, rx, roll });
const shots = [
  { t0: 0.00, a: A.dicaprio, from: F(.5, .36, 1.15, -10), to: F(.5, .34, 1.4, 8), ease: 'smooth', in: 'cut' },
  { t0: 1.40, a: 'wallsign', from: F(.45, .48, 1.0, 12, 0, -4), to: F(.45, .48, 1.25, -6, 0, 2), in: 'whip', dir: 1 },
  { t0: 2.55, a: 'belfort', from: F(.45, .42, 1.05, -14), to: F(.45, .42, 1.3, 10), in: 'cut' },
  { t0: 3.86, a: 'belfort2010', from: F(.5, .4, 1.2, 10), to: F(.5, .4, 1.45, -6), in: 'whip', dir: -1 },
  { t0: 5.50, a: 'belfort', from: F(.43, .4, 1.35, -8, 0, 3), to: F(.43, .4, 1.6, 6, 0, -1), in: 'cut' },
  { t0: 7.00, a: 'floor2', from: F(.5, .45, 1.0), to: F(.5, .5, 1.25), ease: 'smooth', in: 'whip', dir: 1 },
  { t0: 8.30, a: 'floor', from: F(.55, .35, 1.3, 14), to: F(.55, .35, 1.5, -10), in: 'cut' },
  { t0: 9.14, a: 'floor2', from: F(.5, .5, 1.45, 0, 0, -3), to: F(.5, .5, 1.15, 0, 0, 2), in: 'cut', bright: .62 },
  { t0: 10.70, a: 'floor', from: F(.5, .38, 1.1, -16), to: F(.5, .38, 1.35, 12), in: 'whip', dir: -1 },
  { t0: 12.75, a: 'phone', from: F(.62, .38, 1.15, 10), to: F(.62, .38, 1.4, -8), in: 'cut' },
  { t0: 14.20, kind: 'chart', p0: 0, p1: .5, in: 'whip', dir: 1 },
  { t0: 15.80, a: 'phone', from: F(.5, .5, 1.05, -12), to: F(.5, .5, 1.3, 8), in: 'cut' },
  { t0: 16.75, a: 'floor', from: F(.55, .35, 1.7, 10), to: F(.55, .35, 2.0, -6), in: 'whip', dir: 1 },
  { t0: 18.40, kind: 'chart', p0: .5, p1: 1, in: 'cut' },
  { t0: 20.50, a: 'belfort2010', from: F(.5, .38, 1.3, -12, 0, -4), to: F(.5, .38, 1.6, 10, 0, 3), in: 'whip', dir: -1 },
  { t0: 21.80, a: 'belfort', from: F(.43, .38, 1.8, 6), to: F(.43, .38, 2.1, -6), in: 'cut', contrast: 1.5, shake: 1.2 },
  { t0: 23.50, a: 'nyse', from: F(.5, .45, 1.1, -14), to: F(.5, .45, 1.3, 10), in: 'whip', dir: 1 },
  { t0: 25.20, a: 'floor2', from: F(.5, .5, 1.3), to: F(.5, .5, 1.1), in: 'cut', bright: .7 },
  { t0: 26.88, a: 'court', from: F(.5, .4, 1.05, 12, -8), to: F(.5, .4, 1.25, -8, -8), in: 'whip', dir: -1 },
  { t0: 28.45, a: 'belfort', from: F(.45, .42, 1.3, -10), to: F(.45, .42, 1.55, 8), in: 'cut' },
  { t0: 30.55, a: A.bill, from: F(.5, .5, 1.6, 14, 0, -6), to: F(.5, .5, 2.0, -8, 0, 4), in: 'whip', dir: 1 },
  { t0: 31.70, a: 'court', from: F(.5, .55, 1.6, 10), to: F(.5, .55, 1.9, -6), in: 'whip', dir: -1 },
  { t0: 32.50, a: A.mic, from: A.mic === 'mic' ? F(.35, .52, 1.0, -10) : F(.5, .5, 1.6, -8), to: A.mic === 'mic' ? F(.35, .52, 1.3, 10) : F(.5, .5, 2.0, 8), in: 'cut' },
  { t0: 33.80, a: 'floor', from: F(.55, .35, 1.4, -14), to: F(.55, .35, 1.7, 12), in: 'whip', dir: 1, contrast: 1.4, bright: .85 },
  { t0: 35.75, a: 'cuffs', from: F(.5, .3, 1.05, -10), to: F(.5, .3, 1.25, 10), in: 'whip', dir: -1 },
  { t0: 37.85, a: 'phone', from: F(.45, .55, 1.3, 12), to: F(.45, .55, 1.6, -6), in: 'cut', bright: .8 },
  { t0: 40.65, a: 'court', from: F(.5, .35, 1.4, -10, -6), to: F(.5, .35, 1.7, 8, -6), in: 'whip', dir: 1 },
  { t0: 43.15, a: 'belfort2010', from: F(.5, .42, 1.35, 10), to: F(.5, .42, 1.65, -10), in: 'cut' },
  { t0: 46.05, a: 'wallsign', from: F(.45, .45, 1.2, -10, 0, 4), to: F(.45, .45, 1.5, 8, 0, -2), in: 'whip', dir: -1 },
  { t0: 47.70, a: 'court', from: F(.5, .45, 1.2, 8), to: F(.5, .45, 1.45, -8), in: 'cut' },
  { t0: 49.80, a: 'belfort', from: F(.45, .45, 1.3, -12), to: F(.45, .45, 1.6, 8), in: 'whip', dir: 1 },
  { t0: 51.45, a: A.mic, from: A.mic === 'mic' ? F(.35, .54, 1.1, 10, 0, -4) : F(.5, .5, 1.8, 10), to: A.mic === 'mic' ? F(.35, .54, 1.4, -10, 0, 3) : F(.5, .5, 2.3, -10), in: 'cut' },
  { t0: 53.15, a: 'belfort2010', from: F(.5, .38, 1.25, -8), to: F(.5, .38, 1.75, 6), ease: 'io', in: 'whip', dir: -1 },
];

const punch = [[.3, .1], [2.98, .14], [4.06, .1], [9.3, .22, 10], [12.05, .1], [14.84, .12], [15.34, .12], [19.61, .25, 14], [21.37, .1], [22.45, .15], [23.66, .18], [25.6, .2], [27.01, .18],
  [28.93, .15], [29.99, .1], [30.85, .1], [32.98, .12], [33.54, .15], [36.16, .12], [39.1, .12], [42.12, .15], [45.08, .2, 10], [46.23, .18], [48.93, .15], [50.86, .1], [52.24, .3, 14], [54.04, .12]]
  .map(([t, a, s]) => ({ t, a, s: s ?? 6 }));
const glitch = [[2.48, .14], [19.55, .25], [22.42, .3], [32.92, .22], [51.45, .1], [52.18, .35]].map(([t, d]) => ({ t, d }));
const flashes = [[2.55, .9, .2], [9.28, .6, .18], [19.61, .5, .18], [20.78, .5, .1], [20.95, .45, .1], [21.15, .5, .1], [21.37, .55, .1], [23.5, .5, .12], [26.88, .5, .12], [46.05, .5, .12], [52.24, .8, .25]]
  .map(([t, a, d]) => ({ t, a, d }));
const texts = [
  { t0: .25, t1: 1.38, style: 'kicker', txt: A.dicaprio === 'dicaprio' ? 'THE MOVIE · 2013' : 'TRUE STORY', y: 300 },
  { t0: 2.7, t1: 3.8, style: 'kicker', txt: 'THE REAL ONE', y: 300 },
  { t0: 4.0, t1: 6.95, style: 'name', txt: 'JORDAN BELFORT|Former meat salesman · Queens, NY', y: 980 },
  { t0: 8.1, t1: 9.1, style: 'kicker', txt: 'LONG ISLAND, NEW YORK', y: 300 },
  { t0: 9.28, t1: 10.65, style: 'slam', txt: 'STRATTON\n*OAKMONT*', size: 150, y: 700 },
  { t0: 11.6, t1: 13.85, style: 'count', from: 0, to: 1000, suf: '+', cap: 'BROKERS ON THE PHONES', dur: .9, y: 700 },
  { t0: 23.66, t1: 25.15, style: 'slam', txt: '*1996*', size: 230, y: 700 },
  { t0: 25.6, t1: 26.85, style: 'stamp', txt: 'SHUT DOWN', y: 760 },
  { t0: 27.0, t1: 28.42, style: 'slam', txt: '*1999*', size: 230, y: 700 },
  { t0: 28.93, t1: 30.5, style: 'stamp', txt: 'INDICTED', y: 760, rot: .08 },
  { t0: 29.5, t1: 31.6, style: 'kicker', txt: 'SECURITIES FRAUD · MONEY LAUNDERING', size: 38, y: 300 },
  { t0: 33.54, t1: 35.7, style: 'stamp', txt: 'FBI WIRE', y: 760, rot: -.08 },
  { t0: 36.16, t1: 37.8, style: 'count', from: 0, to: 22, cap: 'MONTHS IN PRISON', dur: .6, size: 210, y: 700 },
  { t0: 38.9, t1: 40.6, style: 'count', from: 0, to: 200000000, pre: '$', cap: 'LOST BY HIS VICTIMS', dur: .8, size: 130, y: 700 },
  { t0: 41.75, t1: 43.1, style: 'count', from: 0, to: 110000000, pre: '$', cap: 'ORDERED TO REPAY', dur: .7, size: 130, y: 700 },
  { t0: 44.4, t1: 45.95, style: 'slam', txt: 'PAID:\n*< $13M*', size: 150, y: 700 },
  { t0: 46.23, t1: 47.65, style: 'slam', txt: '*2026*', size: 230, y: 700 },
  { t0: 48.5, t1: 49.75, style: 'stamp', txt: 'OBLIGATION ENDED', size: 88, y: 760 },
  { t0: 49.9, t1: 51.4, style: 'kicker', txt: 'TODAY', y: 300 },
  { t0: 52.24, t1: 53.12, style: 'slam', txt: '*AI*', size: 320, y: 700 },
  { t0: 53.95, t1: 56.6, style: 'slam', txt: 'TOO\n*KIND?*', size: 170, y: 700 },
  { t0: 54.8, t1: 56.6, style: 'kicker', txt: 'YOUR VERDICT IN THE COMMENTS', size: 40, y: 1560 },
  { t0: 54.6, t1: 56.68, style: 'small', y: 1700, size: 26, txt: 'Photos: Wikimedia Commons, modified (cut-out, B&W)\nTai Lopez CC BY 3.0 · Ralph Zuranski CC BY 2.0 · Acediscovery CC BY 4.0\nKidfly182 CC BY 4.0 · Shixart1985 CC BY 2.0 · Library of Congress (PD)\n' + CREDX },
];
const sfx = [
  [.05, 'boom', .7], [2.5, 'glitch'], [2.62, 'hit'], [5.5, 'hit', .55], [8.28, 'riser'], [9.28, 'boom'],
  ...Array.from({ length: 10 }, (_, i) => [11.6 + i * .085, 'tick', .8]), [12.78, 'ring'], [15.8, 'hit', .5], [18.35, 'hit', .45], [18.62, 'riser', .7], [19.61, 'boom'], [19.56, 'glitch'],
  [20.78, 'shutter'], [20.95, 'shutter', .8], [21.15, 'shutter'], [21.37, 'shutter', .9], [22.45, 'glitch'], [23.66, 'hit'], [25.62, 'stamp'], [27.0, 'hit'], [28.95, 'gavel'],
  [30.55, 'cha_ching', .6], [32.95, 'glitch'], [33.56, 'stamp'], [35.8, 'clang'], ...Array.from({ length: 7 }, (_, i) => [36.18 + i * .085, 'tick', .8]), [39.8, 'cha_ching', .8],
  ...Array.from({ length: 8 }, (_, i) => [41.78 + i * .085, 'tick', .8]), [42.3, 'hit', .7], [44.08, 'riser', .6], [45.08, 'boom', .8], [46.23, 'hit'], [48.52, 'gavel'],
  [51.24, 'riser'], [52.2, 'glitch'], [52.24, 'boom'], [53.95, 'hit', .6],
].map(([t, k, v]) => ({ t, k, v: v ?? 1 }));

export default {
  total: 56.68, voice: true, mono: true, accent: '#f2c14e', subY: 1330, vign: .55, grain: .08,
  assets: Object.fromEntries(Object.entries(assets)), shots, punch, glitch, flashes, texts, sfx,
  fades: [{ t0: 55.9, t1: 56.68, a0: 0, a1: 1 }],
  beds: [{ t0: 0, t1: 56.68, k: 'drone', v: .35 }],
  cover: { t: 7.5, a: 'belfort2010', f: F(.5, .27, .98, -6), top: 'THE REAL', title: 'WOLF OF\nWALL STREET', sub: "Jordan Belfort's true story", y: 250 },
};
