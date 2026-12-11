// h01 « Si tu étais passager du vol United 93 » — court-métrage 2,5D (personnages 3D fictifs, voir personnages.md ; faits : research.md).
// Temps calés sur build/voice.json (script.json). Images : src/*.jpg (générées en local) -> py/depth_prep.py -> img/.
const F = (x, y, z, ry = 0, rx = 0, roll = 0) => ({ x, y, z, ry, rx, roll });
const WARM = { sat: 1.08, con: 1.06, bri: 1.02, warm: .12 }, COLD = { sat: .78, con: 1.14, bri: .9, hue: -6 }, DARK = { sat: .7, con: 1.18, bri: .78, hue: -8 };
const assets = {
  s01_window: { relief: .55, breath: .004 }, s02_takeoff: { relief: .45 }, s03_cabin: { relief: .6 }, s03b_curtain: { relief: .7 },
  s04_coffee: { relief: .5 }, s05_back: { relief: .55, breath: .006, period: 2.3 }, s06_phone: { relief: .5 },
  s07_call: { relief: .5, breath: .005, period: 2.6 }, s07t_towers: { relief: .4 }, s07u_impact: { relief: .45 }, s08_vote: { relief: .55, breath: .004 },
  s09_stand: { relief: .55, breath: .006, period: 2.0 }, s11_field: { relief: .5 }, s12_memorial: { relief: .55 },
};
const ROUTE = [[-74.17, 40.69], [-75.6, 40.9], [-77.9, 41.15], [-80.3, 41.32], [-81.45, 41.3], [-81.2, 40.95], [-80.3, 40.45], [-78.9, 40.05]];
const shots = [
  { t0: 0.00, a: 's01_window', from: F(.5, .40, 1.12, -4), to: F(.5, .38, 1.34, 3), grade: WARM, light: { x: .9, y: .28, r: .7, a: .32, flick: .05 }, dust: .9, in: 'cut' },
  { t0: 3.30, a: 's02_takeoff', from: F(.5, .52, 1.1, -6, -3), to: F(.5, .50, 1.32, 5, -2), grade: WARM, in: 'whip', dir: 1, shake: .5 },
  { t0: 6.20, a: 's02_takeoff', from: F(.5, .48, 1.45, 7), to: F(.5, .47, 1.7, -4), grade: WARM, in: 'cut', shake: .4 },
  { t0: 9.60, a: 's03_cabin', from: F(.5, .5, 1.1, 5), to: F(.5, .5, 1.28, -4), grade: WARM, light: { x: .15, y: .3, r: .6, a: .25 }, dust: .7, in: 'fade', fd: .5 },
  { t0: 12.70, a: 's03_cabin', from: F(.44, .45, 1.4, -6), to: F(.52, .45, 1.6, 4), grade: WARM, dust: .6, in: 'cut' },
  { t0: 15.65, a: 's03b_curtain', from: F(.5, .5, 1.1), to: F(.5, .48, 1.45), grade: DARK, tint: 'rgba(150,20,20,.35)', ease: 'io', in: 'cut', shake: .3 },
  { t0: 17.45, a: 's04_coffee', from: F(.5, .5, 1.15, -4), to: F(.5, .52, 1.3, 3), grade: { sat: .95, con: 1.1, bri: .95 }, in: 'cut', shake: .35,
    jolts: [{ t: 20.15, a: 18, roll: 7, z: .12, d: 1.5 }, { t: 21.0, a: 6, roll: 3, d: .7 }] },
  { t0: 21.85, a: 's05_back', from: F(.5, .42, 1.15, 5), to: F(.5, .4, 1.38, -3), grade: COLD, in: 'cut', shake: .7 },
  { t0: 25.15, a: 's06_phone', from: F(.5, .5, 1.15, -5), to: F(.52, .5, 1.42, 3), grade: COLD, in: 'whip', dir: -1, shake: .45 },
  { t0: 27.35, a: 's07_call', from: F(.5, .4, 1.12, 3), to: F(.5, .39, 1.3, -3), grade: COLD, in: 'cut', shake: .35 },
  // « deux avions ont frappé les tours de New York » : ce que les passagers apprennent au téléphone (reconstitution sobre, aucune victime à l'image)
  { t0: 29.12, a: 's07t_towers', from: F(.5, .5, 1.2), to: F(.52, .52, 1.3), grade: { sat: .92, con: 1.08, bri: 1 }, ease: 'lin', in: 'cut', shake: .15,
    plane: { t0: 29.3, t1: 30.12, x0: 1200, y0: 850, x1: 684, y1: 1013, size: 135 } },   // la tour de gauche brûle déjà (8 h 46) ; le second avion arrive (9 h 03)
  { t0: 30.12, a: 's07u_impact', from: F(.52, .52, 1.3), to: F(.54, .53, 1.46), grade: { sat: .95, con: 1.1, bri: 1 }, in: 'cut', shake: .8,
    jolts: [{ t: 30.14, a: 14, roll: 4, z: .1, d: 1.1 }] },
  { t0: 31.45, a: 's08_vote', from: F(.5, .45, 1.12, -5), to: F(.5, .44, 1.3, 4), grade: DARK, in: 'fade', fd: .35, shake: .4 },
  { t0: 34.80, a: 's09_stand', from: F(.5, .42, 1.1, 4, 3), to: F(.5, .4, 1.45, -3, 2), grade: DARK, ease: 'out', in: 'cut', shake: .8,
    jolts: [{ t: 36.15, a: 10, roll: 3, z: .07, d: .9 }] },
  { t0: 37.55, a: 's03b_curtain', from: F(.5, .5, 1.42, -3), to: F(.5, .49, 1.95, 2), grade: DARK, tint: 'rgba(150,20,20,.28)', ease: 'io', in: 'whip', dir: 1, shake: .9,   // « tout le monde court vers la première classe » : poussée vers le rideau
    jolts: [{ t: 38.2, a: 5, roll: 2, d: .8 }, { t: 41.0, a: 7, roll: 3, d: .9 }, { t: 42.6, a: 9, roll: 4, d: 1 }] },
  { t0: 43.95, kind: 'black', in: 'cut' },
  { t0: 44.50, a: 's11_field', from: F(.5, .5, 1.1, 0, 4), to: F(.5, .52, 1.3, 0, 2), grade: { sat: .85, con: 1.04, bri: .98, hue: -4 }, ease: 'lin', in: 'fade', fd: .8, shake: .1 },
  { t0: 49.75, kind: 'map', in: 'fade', fd: .45, route: ROUTE, draw: 1.9, dash: [[-78.9, 40.05], [-77.04, 38.9]], dashAt: 1.1, dist: 44, labelSize: 74, nameSize: 34,
    labels: [{ lon: -74.17, lat: 40.69, txt: 'Newark', sub: '8 h 42', at: 0, align: 'right', dy: -40 }, { lon: -81.45, lat: 41.3, txt: 'Ohio', sub: '9 h 28', at: .55, align: 'right', dy: -60, until: 3.0 },
      { lon: -78.9, lat: 40.05, txt: 'Shanksville', sub: '10 h 03', at: 1, hot: true, dy: 30 }, { lon: -77.04, lat: 38.9, txt: 'Washington', sub: '≈ 20 min', after: 1.6 }],
    from: { lon: -77.8, lat: 40.45, z: 1, rx: 30 }, to: { lon: -77.3, lat: 39.7, z: 1.4, rx: 24 }, ease: 'io', shake: 0 },
  { t0: 55.40, a: 's12_memorial', from: F(.5, .5, 1.1, -6), to: F(.5, .5, 1.3, 4), grade: { sat: .95, con: 1.05, bri: 1, warm: .1 }, in: 'fade', fd: .6, shake: .1, dust: .4 },
  { t0: 58.20, a: 's12_memorial', from: F(.5, .48, 1.32, 4), to: F(.5, .48, 1.45, 6), grade: { sat: .7, con: 1.05, bri: .55, warm: .1 }, in: 'fade', fd: .5, shake: .05 },
];
const LAB = 'RECONSTITUTION';
const texts = [
  { t0: 0, t1: 49.75, style: 'label', txt: LAB }, { t0: 55.4, t1: 58.2, style: 'label', txt: LAB }, { t0: 49.9, t1: 55.4, style: 'label', txt: 'TRAJET SIMPLIFIÉ' },
  { t0: .3, t1: 3.25, style: 'type', txt: 'MARDI 11 SEPTEMBRE 2001', y: 240 },
  { t0: 6.3, t1: 9.55, style: 'type', txt: 'VOL 93 · NEWARK → SAN FRANCISCO', y: 240, size: 36 },
  { t0: 10.1, t1: 12.6, style: 'type', txt: '8 H 42 · DÉCOLLAGE', y: 240 },
  { t0: 13.48, t1: 14.55, style: 'clock', txt: '33', cap: 'PASSAGERS', y: 800, size: 230 },
  { t0: 14.57, t1: 15.62, style: 'clock', txt: '7', cap: "MEMBRES D'ÉQUIPAGE", y: 800, size: 230 },
  { t0: 15.68, t1: 17.4, style: 'clock', txt: '4', cap: "PIRATES DE L'AIR", y: 800, size: 230, hot: true },
  { t0: 17.47, t1: 20.1, style: 'clock', txt: '9 H 28', cap: "AU-DESSUS DE L'OHIO", y: 470 },
  { t0: 29.2, t1: 31.4, style: 'type', txt: 'WORLD TRADE CENTER · 8 H 46 ET 9 H 03', y: 240, size: 34 },
  { t0: 34.85, t1: 37.5, style: 'clock', txt: '9 H 57', cap: "L'ASSAUT", y: 1060, hot: true },
  { t0: 39.42, t1: 44.0, style: 'quote', seg: 10, y: 830 },
  { t0: 44.52, t1: 47.4, style: 'clock', txt: '10 H 03', cap: 'SHANKSVILLE, PENNSYLVANIE', y: 470 },
  { t0: 52.38, t1: 55.35, style: 'kicker', txt: 'LE CAPITOLE OU LA MAISON-BLANCHE', size: 40, y: 330, hot: true },
  { t0: 56.0, t1: 58.15, style: 'title', txt: '40 NOMS\n*gravés dans le marbre*', size: 96, y: 560 },
  { t0: 58.25, t1: 63.8, style: 'title', txt: 'Quelle histoire *vraie*\nveux-tu vivre ensuite ?', size: 92, y: 700 },
  { t0: 59.3, t1: 63.8, style: 'kicker', txt: 'DIS-LE EN COMMENTAIRE', y: 960 },
  { t0: 58.6, t1: 63.8, style: 'small', y: 1655, size: 27, txt: "Sources : Rapport de la Commission du 11-Septembre (2004), chap. 1 · National Park Service\nReconstitution : personnages fictifs, images générées par IA · Carte : Natural Earth" },
];
const tk = (t0, n, v = .22, dt = .066) => Array.from({ length: n }, (_, i) => [t0 + i * dt, 'tick', v]);
const sfx = [
  [.05, 'boom', .55], ...tk(.32, 11), [3.15, 'jetpass', .9], [6.2, 'hit', .3], ...tk(6.32, 15, .2), [9.9, 'chime'], ...tk(10.12, 9, .2),
  [13.5, 'hit', .5], [14.58, 'hit', .5], [15.7, 'boom', .75], [17.48, 'hit', .6], [19.1, 'rumble', .9], [20.15, 'jolt'], [20.16, 'boom', .8], [20.3, 'clatter', .6],
  [21.95, 'heartbeat', .7], [23.05, 'heartbeat', .7], [24.15, 'heartbeat', .7], [25.45, 'handset', .9], [29.2, 'jetpass', .55], [30.12, 'boom', .85], [30.2, 'rumble', .7],
  [31.6, 'heartbeat', .45], [33.9, 'riser', .8], [34.86, 'hit', .9], [36.15, 'whoosh', .7], [36.15, 'jolt', .55], [36.3, 'clatter', .45], [37.6, 'rumble', .55],
  [41.0, 'jolt', .35], [42.6, 'jolt', .45], [44.53, 'boom', .35], [49.75, 'whoosh', .45], [50.6, 'tick', .5], [51.05, 'tick', .5], [51.65, 'pop', .5], [52.38, 'hit', .5],
  [55.45, 'whoosh', .25], [58.25, 'hit', .25],
].map(([t, k, v]) => ({ t, k, v: v ?? 1 }));
export default {
  total: 63.8, voice: true, accent: '#ffc65c', hot: '#ff5a4a', subY: 1390, subSize: 84, vign: .62, grain: .075, mapData: 'map.json',
  assets, shots, texts, sfx,
  keys: ['11', 'septembre', '2001', 'united', '93', 'newark', 'san', 'francisco', '8', 'h', '42', '33', 'passagers', '7', "d'équipage", '9', '28', "l'ohio", '200', 'mètres',
    'téléphone', "l'impensable", 'tours', 'new', 'york', 'votez', 'reprendre', '57', '10', '03', 'pennsylvanie', '20', 'minutes', 'washington', 'capitole', 'maison-blanche',
    'sans', 'armes', 'empêché', 'histoire', 'vraie', 'commentaire'],
  hotKeys: ['détourné', 'cible', '4', 'pirates', 'chute', 'couteaux', 'bombe', "l'arrière", "l'assaut", "s'écrase", 'aucun', 'survivant'],
  hideSubs: [[39.45, 44.45]],
  flashes: [{ t: 20.15, a: .55, d: .22 }, { t: 30.12, a: .85, d: .28 }, { t: 36.15, a: .35, d: .16 }],
  fades: [{ t0: 62.6, t1: 63.8, a0: 0, a1: 1 }],
  beds: [{ t0: 3.1, t1: 9.9, k: 'wind', v: .35 }, { t0: 9.3, t1: 43.95, k: 'cabin', v: .55 }, { t0: 15.6, t1: 44.0, k: 'drone', v: .5 }, { t0: 27.4, t1: 31.4, k: 'line', v: .6 },
    { t0: 44.5, t1: 63.8, k: 'wind', v: .45 }, { t0: 45.0, t1: 58.0, k: 'birds', v: .3 }, { t0: 49.7, t1: 63.8, k: 'drone', v: .22 }],
  voicefx: [{ t0: 39.5, t1: 43.95, k: 'phone' }],
  cover: { t: 2, a: 's01_window', f: F(.5, .42, 1.12), grade: { sat: .9, con: 1.08, bri: .96, warm: .06 }, top: '11 SEPTEMBRE 2001', title: 'SI TU ÉTAIS\nDANS LE VOL 93', sub: 'le seul avion qui n’a pas atteint sa cible', y: 230, size: 128 },
};
