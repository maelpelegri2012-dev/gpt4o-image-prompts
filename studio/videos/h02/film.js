// h02 « Si tu étais passager du vol United 175 » — court-métrage 2,5D (personnages 3D fictifs, voir personnages.md ; faits : research.md).
// Voix : Qwen3-TTS en local (py/tts_qwen.py), temps calés sur build/voice.json. Images : src/*.jpg -> py/depth_prep.py -> img/.
// Montage rapide (un plan toutes les 1,5–3 s) ; accroche = plan subjectif par le hublot (la tour en feu), puis retour au décollage.
const F = (x, y, z, ry = 0, rx = 0, roll = 0) => ({ x, y, z, ry, rx, roll });
const WARM = { sat: 1.08, con: 1.06, bri: 1.02, warm: .12 }, COLD = { sat: .78, con: 1.14, bri: .9, hue: -6 }, DARK = { sat: .7, con: 1.18, bri: .74, hue: -8 };
const SKY = { sat: .95, con: 1.08, bri: 1.02 };
const PH = { y: .43, w: .64, h: .44 };                       // hublot (plan subjectif)
const assets = {
  s01_window: { relief: .55, breath: .004 }, s02_takeoff: { relief: .45 }, s03_cabin: { relief: .6 }, s03b_curtain: { relief: .7 },
  s04_coffee: { relief: .5 }, s05_back: { relief: .55, breath: .006, period: 2.3 }, s06_phone: { relief: .5 },
  s07t_towers: { relief: .35 }, s07u_impact: { relief: .4 },
  w01_shoulder: { relief: .55, breath: .004 }, w02_horror: { relief: .5, breath: .007, period: 1.6 },
  w03_tv: { relief: .55 }, w03_tvb: { relief: .55 }, w04_pool: { relief: .5 },
};
const shots = [
  // ACCROCHE 0–2,8 s : par le hublot, la tour brûle ; l'avion s'incline (flash-forward)
  { t0: 0.00, a: 's07t_towers', from: F(.5, .56, 1.12, 0, 0, -4), to: F(.5, .52, 1.5, 0, 0, -13), ease: 'io', grade: SKY, in: 'cut', shake: .9, porthole: { ...PH, shade: .08 } },
  { t0: 1.45, a: 'w02_horror', from: F(.55, .34, 1.5, -3), to: F(.55, .31, 1.9, 3), grade: COLD, in: 'cut', shake: 1.1, jolts: [{ t: 1.47, a: 10, roll: 3, z: .08, d: .7 }] },
  // « Et toi… tu es assis dedans. » : retour au calme du matin
  { t0: 2.85, a: 's01_window', from: F(.5, .42, 1.1, -4), to: F(.5, .38, 1.42, 3), grade: WARM, light: { x: .9, y: .28, r: .7, a: .32, flick: .05 }, dust: .9, in: 'cut', shake: .2 },
  // IMMERSION
  { t0: 4.96, a: 's02_takeoff', from: F(.5, .52, 1.1, -6, -3), to: F(.5, .5, 1.36, 5, -2), grade: WARM, in: 'whip', dir: 1, shake: .5 },
  { t0: 6.85, a: 's02_takeoff', from: F(.62, .2, 1.55, 6), to: F(.6, .22, 1.8, -3), grade: WARM, in: 'cut', shake: .4 },
  { t0: 8.66, a: 's03_cabin', from: F(.5, .5, 1.1, 5), to: F(.5, .48, 1.32, -4), grade: WARM, light: { x: .15, y: .3, r: .6, a: .25 }, dust: .7, in: 'whip', dir: -1 },
  { t0: 10.74, a: 's03_cabin', from: F(.44, .42, 1.45, -6), to: F(.5, .42, 1.65, 4), grade: WARM, dust: .6, in: 'cut' },
  // TENSION
  { t0: 12.16, a: 's03b_curtain', from: F(.5, .5, 1.1), to: F(.5, .48, 1.4), grade: { sat: .9, con: 1.1, bri: .9 }, ease: 'io', in: 'cut', shake: .3 },
  { t0: 16.25, a: 's02_takeoff', from: F(.4, .31, 1.7, -3), to: F(.42, .3, 1.95, 3), grade: { sat: .8, con: 1.1, bri: .95 }, in: 'whip', dir: 1, shake: .3,
    plane: { t0: 16.3, t1: 18.5, x0: 1180, y0: 560, x1: 240, y1: 470, size: 70 } },              // l'autre avion, déjà détourné (American 11)
  { t0: 18.56, a: 's05_back', from: F(.5, .42, 1.12, 5), to: F(.5, .4, 1.42, -3), grade: COLD, in: 'cut', shake: .6, tint: 'rgba(150,20,20,.0)' },
  { t0: 20.24, a: 's05_back', from: F(.5, .36, 1.55, -3), to: F(.5, .35, 1.75, 2), grade: DARK, tint: 'rgba(150,20,20,.35)', in: 'cut', shake: 1.1, jolts: [{ t: 20.26, a: 9, roll: 3, z: .08, d: .6 }] },
  { t0: 21.02, kind: 'black', in: 'cut' },                                                         // COUTEAUX. GAZ IRRITANT. MENACE DE BOMBE. (texte seul)
  { t0: 23.91, a: 's03b_curtain', from: F(.5, .5, 1.42, -3), to: F(.5, .49, 1.9, 2), grade: DARK, tint: 'rgba(150,20,20,.32)', ease: 'io', in: 'cut', shake: .9,
    jolts: [{ t: 25.4, a: 7, roll: 3, d: .8 }] },
  { t0: 26.52, a: 's04_coffee', from: F(.5, .5, 1.15, -4), to: F(.5, .52, 1.35, 3), grade: { sat: .9, con: 1.12, bri: .92 }, in: 'cut', shake: .6,
    jolts: [{ t: 26.66, a: 18, roll: 7, z: .12, d: 1.2 }, { t: 27.44, a: 12, roll: -6, d: .9 }, { t: 28.3, a: 8, roll: 4, d: .8 }] },
  { t0: 29.39, a: 's06_phone', from: F(.5, .5, 1.15, -5), to: F(.52, .5, 1.42, 3), grade: COLD, in: 'whip', dir: -1, shake: .5 },
  { t0: 30.86, a: 's06_phone', from: F(.48, .45, 1.5, 3), to: F(.48, .45, 1.62, -2), grade: { ...COLD, bri: .6 }, in: 'cut', shake: .4 },
  // RÉVÉLATION : par le hublot, New York
  { t0: 34.02, a: 'w01_shoulder', from: F(.6, .39, 1.3, 3), to: F(.635, .37, 1.45, -2), grade: { sat: .95, con: 1.06, bri: 1 }, in: 'whip', dir: 1, shake: .35 },
  { t0: 34.97, a: 's07t_towers', from: F(.5, .6, 1.05), to: F(.5, .58, 1.18), grade: SKY, ease: 'lin', in: 'cut', shake: .35, porthole: PH },
  { t0: 35.92, a: 's07t_towers', from: F(.49, .5, 1.45), to: F(.49, .48, 1.75), grade: SKY, in: 'cut', shake: .45, porthole: PH },
  { t0: 37.03, a: 's07t_towers', from: F(.5, .6, 1.12, 0, 0, 0), to: F(.52, .6, 1.3, 0, 0, -22), ease: 'io', grade: SKY, in: 'cut', shake: .7, porthole: PH },   // l'avion vire (roulis)
  { t0: 38.16, a: 'w02_horror', from: F(.55, .33, 1.7, -3), to: F(.55, .31, 2.1, 3), grade: COLD, in: 'cut', shake: 1.2, jolts: [{ t: 38.18, a: 12, roll: 4, z: .1, d: .7 }] },
  { t0: 39.30, a: 's07t_towers', from: F(.53, .6, 1.12, 0, 0, -18), to: F(.565, .55, 2.3, 0, 0, -9), ease: 'expo', grade: SKY, in: 'cut', shake: 1.6, porthole: { ...PH, dim: .15 } },  // droit sur la tour sud
  { t0: 40.98, kind: 'black', in: 'cut' },                                                         // impact : noir et silence
  // « À la télé… » : ce que le monde a vu
  { t0: 43.04, a: 'w03_tv', from: F(.62, .47, 1.45, -3), to: F(.6, .46, 1.62, 2), grade: { sat: .9, con: 1.05, bri: .95, warm: .08 }, in: 'fade', fd: .35, shake: .15 },
  { t0: 46.43, a: 'w03_tv', from: F(.52, .443, 2.0), to: F(.52, .443, 2.25), grade: { sat: .9, con: 1.05, bri: .95, warm: .08 }, ease: 'lin', in: 'cut', shake: .12,
    plane: { t0: 46.6, t1: 47.49, x0: 790, y0: 890, x1: 612, y1: 948, size: 40 } },   // à la télévision, le second avion arrive
  { t0: 47.49, a: 'w03_tvb', from: F(.52, .443, 2.25), to: F(.52, .443, 2.45), grade: { sat: .9, con: 1.08, bri: .95, warm: .08 }, in: 'cut', shake: .6, jolts: [{ t: 47.5, a: 6, roll: 1, z: .04, d: .6 }] },
  // CONCLUSION
  { t0: 48.92, a: 'w04_pool', from: F(.5, .5, 1.1, -6), to: F(.5, .5, 1.3, 4), grade: { sat: .9, con: 1.05, bri: .98 }, in: 'fade', fd: .5, shake: .1 },
  { t0: 52.64, a: 'w04_pool', from: F(.5, .48, 1.32, 4), to: F(.5, .48, 1.45, 6), grade: { sat: .7, con: 1.05, bri: .5 }, in: 'fade', fd: .4, shake: .05 },
];
const LAB = 'RECONSTITUTION';
const texts = [
  { t0: 0, t1: 21.0, style: 'label', txt: LAB }, { t0: 23.9, t1: 40.98, style: 'label', txt: LAB }, { t0: 43.04, t1: 52.6, style: 'label', txt: LAB },
  { t0: .25, t1: 1.43, style: 'clock', txt: '49 MIN', cap: "AVANT L'IMPACT", y: 1610, hot: true },
  { t0: 5.0, t1: 6.8, style: 'type', txt: 'MARDI 11 SEPTEMBRE 2001', y: 240 },
  { t0: 6.88, t1: 8.6, style: 'clock', txt: '8 H 14', cap: 'BOSTON', y: 470 },
  { t0: 8.75, t1: 12.1, style: 'type', txt: 'VOL 175 · BOSTON → LOS ANGELES', y: 240, size: 36 },
  { t0: 12.2, t1: 16.2, style: 'clock', txt: '8 H 42', cap: 'MESSAGE SUSPECT À LA RADIO', y: 470 },
  { t0: 21.02, t1: 21.68, style: 'clock', txt: 'COUTEAUX', size: 170, y: 900, hot: true, scrim: 0 },
  { t0: 21.70, t1: 22.95, style: 'clock', txt: 'GAZ IRRITANT', size: 120, y: 900, hot: true, scrim: 0 },
  { t0: 22.97, t1: 23.88, style: 'clock', txt: 'MENACE DE BOMBE', size: 100, y: 900, hot: true, scrim: 0 },
  { t0: 30.9, t1: 33.95, style: 'quote', seg: 11, y: 830 },
  { t0: 34.97, t1: 36.9, style: 'type', txt: 'NEW YORK · TOUR NORD FRAPPÉE À 8 H 46', y: 1500, size: 32 },
  { t0: 39.32, t1: 40.96, style: 'clock', txt: '9 H 03', cap: '+ DE 800 KM/H', y: 1610, hot: true },
  { t0: 47.5, t1: 48.9, style: 'kicker', txt: '● EN DIRECT', size: 52, y: 330, hot: true },
  { t0: 49.2, t1: 52.6, style: 'clock', txt: '2 977', cap: 'VIES PERDUES CE MATIN-LÀ', y: 470 },
  { t0: 52.7, t1: 57.86, style: 'title', txt: 'Et toi…\ntu aurais appelé *qui* ?', size: 96, y: 700 },
  { t0: 54.75, t1: 57.86, style: 'kicker', txt: 'DIS-LE EN COMMENTAIRE', y: 960 },
  { t0: 53.2, t1: 57.86, style: 'small', y: 1655, size: 27, txt: "Sources : Rapport de la Commission du 11-Septembre (2004), chap. 1 · NTSB / MIT · 9/11 Memorial & Museum\nReconstitution : personnages fictifs, images générées par IA · Voix de synthèse" },
];
const tk = (t0, n, v = .22, dt = .066) => Array.from({ length: n }, (_, i) => [t0 + i * dt, 'tick', v]);
const sfx = [
  [0, 'jetpass', 1], [.02, 'heartbeat', .9], [.9, 'heartbeat', .9], [1.45, 'hit', .8], [1.75, 'heartbeat', 1], [2.3, 'riser', .5],
  [2.85, 'boom', .45], ...tk(5.05, 11), [4.96, 'whoosh', .5], [6.0, 'jetpass', .6], [6.88, 'hit', .4], [8.66, 'whoosh', .4], [8.75, 'chime'], ...tk(8.8, 12, .2),
  [12.2, 'hit', .5], [16.25, 'whoosh', .4], [16.4, 'jetpass', .35], [18.6, 'heartbeat', .6], [19.5, 'heartbeat', .6], [20.26, 'boom', .7], [20.3, 'jolt', .6],
  [21.04, 'hit', 1], [21.72, 'hit', 1], [22.99, 'hit', 1], [23.92, 'boom', .6], [24.1, 'rumble', .7], [25.4, 'jolt', .5],
  [26.66, 'jolt'], [26.68, 'boom', .7], [26.8, 'clatter', .6], [27.44, 'jolt', .7], [28.3, 'jolt', .5], [29.39, 'whoosh', .5], [29.5, 'handset', .9],
  [34.02, 'whoosh', .5], [34.97, 'hit', .45], [35.0, 'jetpass', .5], [35.92, 'heartbeat', .7], [36.8, 'heartbeat', .7], [37.03, 'rumble', .8], [37.1, 'riser', .7],
  [38.16, 'hit', .8], [38.2, 'heartbeat', .9], [38.9, 'heartbeat', 1], [39.3, 'jetpass', 1.2], [39.35, 'riser', 1],
  [43.04, 'whoosh', .25], [46.43, 'hit', .35], [46.5, 'jetpass', .35], [47.5, 'boom', .55], [48.92, 'whoosh', .25], [52.64, 'hit', .25],
].map(([t, k, v]) => ({ t, k, v: v ?? 1 }));
export default {
  total: 57.86, voice: true, accent: '#ffc65c', hot: '#ff5a4a', subY: 1390, subSize: 84, vign: .62, grain: .075,
  assets, shots, texts, sfx,
  keys: ['49', 'minutes', 'toi', 'toi…', '11', 'septembre', '2001', 'boston', '8', 'h', '14', 'united', '175', 'los', 'angeles', '42', 'radio', 'avion…', 'new', 'york',
    '9', '03', '800', 'km/h', 'télé', 'millions', 'nord', 'direct', '2', '977', '2977', 'personnes', 'qui', 'commentaire', 'papa', 'hublot'],
  hotKeys: ['percuter', 'tour', 'dedans', 'suspect', 'détourné', 'couteaux', 'gaz', 'irritant', 'bombe', 'tués', 'poignardée', 'vomissent', 'brusques', 'brûle', 'deuxième', 'vire…', 'rapide', 'vie', 'arriver'],
  hideSubs: [[21.0, 23.9], [30.86, 33.95], [52.6, 58]],
  flashes: [{ t: 1.45, a: .3, d: .15 }, { t: 20.24, a: .35, d: .18 }, { t: 26.66, a: .4, d: .2 }, { t: 40.9, a: 1, d: .1 }, { t: 47.5, a: .5, d: .25 }],
  fades: [{ t0: 56.9, t1: 57.86, a0: 0, a1: 1 }],
  beds: [{ t0: 0, t1: 2.85, k: 'wind', v: .5 }, { t0: 2.85, t1: 21.0, k: 'cabin', v: .5 }, { t0: 12.2, t1: 16.2, k: 'line', v: .35 }, { t0: 18.5, t1: 40.98, k: 'drone', v: .5 },
    { t0: 23.9, t1: 40.98, k: 'cabin', v: .55 }, { t0: 29.4, t1: 33.9, k: 'line', v: .55 }, { t0: 34.0, t1: 40.98, k: 'wind', v: .5 }, { t0: 48.9, t1: 57.86, k: 'wind', v: .3 }, { t0: 43.0, t1: 57.86, k: 'drone', v: .2 }],
  voicefx: [{ t0: 30.81, t1: 33.8, k: 'phone' }],
  mutes: [[40.98, 43.0]],   // impact : noir, plus aucun bruit (seule la fin de la phrase « … km/h »)
  cover: { t: 2, a: 's07t_towers', f: F(.5, .4, 1.12), porthole: { ...PH, y: .655, h: .42, w: .68 }, grade: SKY, top: '11 SEPTEMBRE 2001', title: 'SI TU ÉTAIS\nDANS LE 2ᵉ AVION', sub: 'par le hublot, tu as vu la tour brûler', y: 230, size: 120 },
};
