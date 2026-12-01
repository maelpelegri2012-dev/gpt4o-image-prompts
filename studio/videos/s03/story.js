// « War Dogs — the real story » : histoire racontée en anglais (voix off + sous-titres dynamiques + bruitages), 3D en noir et blanc, ≈ 60 s
// Faits vérifiés : Rolling Stone (G. Lawson, 2011), Wikipédia (Diveroli, Packouz, film), communiqué Jenner & Block (22/03/2022) — voir legende.md
import { createStory, PI } from '/js/storylib.js';
import { makeCast } from './cast.js';
const S = createStory(); makeCast(S); const { ST } = S; S.useSets(); S.useVoice(); S.look({ mono: true, accent: '#f2c14e', accent2: '#f2c14e' });
const V = await (await fetch('/videos/s03/build/voice.json')).json();
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
const cue = (i, word, n = 0, edge = 'a') => { const key = norm(word); let c = n; for (const w of V.segs[i].words) { const k = norm(w.w); if (k === key || (key.length > 3 && k.startsWith(key))) { if (c-- === 0) return edge === 'b' ? w.b : w.a; } } throw new Error(`mot introuvable « ${word} » (ligne ${i})`); };
const t0 = i => V.segs[i].start, t1 = i => V.segs[i].start + V.segs[i].dur;
const TOTAL = V.total; S.total(TOTAL);
const FAR = 600; for (const n of Object.keys(ST.actors)) S.at(n, 0, FAR, FAR);
const shot = (id, a0, a1, a, b, o = {}) => S.shot(a0, a1, { id, a, b, ...o });
const TK = (name, t, p, r = [0, 0, 0], s = 1) => ST.things[name].keys.push({ t, p, r, s, ease: 'smooth' });
const put = (n, t, x, z, ry = 0, y = 0) => { S.show(n, t); S.at(n, t, x, z, ry, y); };
const gone = (n, t) => S.hide(n, t);
const typing = (a, b, step = .13) => { let i = 0; for (let t = a; t < b; t += step * (.8 + (Math.abs(Math.sin(++i * 12.9898) * 43758.5453) % 1) * .5)) S.sfx(t, 'key', { v: .5 }); };
const WH = [0, 0], RM = [40, 0], PN = [80, 0], CT = [120, 0], CL = [160, 0], HM = [200, 0], ST_ = [240, 0];

// ================= ambiance : lumière, fond sonore, enseigne de l'entrepôt =================
S.env(0, 'noir', 0); S.sign(0, '');
S.bed(0, TOTAL, 'roomtone', .9); S.bed(0, 4.7, 'drone', .35); S.bed(55.5, TOTAL, 'drone', .55);

// ================= 0 — « War Dogs was real. And the true story is even crazier than the movie. » (0 → 4.7) =================
put('efraim', .02, -.6, -8.6, 0); put('david', .02, .6, -8.6, 0); S.face('efraim', 0, 'smirk'); S.face('david', 0, 'neutral');
S.go('efraim', .1, [[-.55, -1.7]], { v: 1.05 }); S.go('david', .1, [[.55, -1.7]], { v: 1.05 });
shot('hook', 0, 4.72, { p: [0, 1.5, 10.5], l: [0, 1.15, -8], f: 46 }, { p: [0, 1.15, 3.4], l: [0, 1.15, -8], f: 42 }, { shake: .002, focus: [0, -2, 14] });
S.text(cue(0, 'War'), 2.0, 'WAR *DOGS*', 'card', { y: 640, size: 160 }); S.text(2.0, 3.05, 'THE *REAL* STORY', 'card', { y: 640, size: 104 }); S.text(cue(0, 'crazier') - .05, 4.62, 'EVEN *CRAZIER*\nTHAN THE MOVIE', 'card', { y: 640, size: 104 });
S.sfx(.4, 'whoosh', { v: .6 }); S.sfx(cue(0, 'War') - .02, 'thump', { v: .6 }); S.sfx(cue(0, 'real', 0, 'b') + .12, 'sting2', { v: .4 }); S.sfx(cue(0, 'crazier', 0, 'b') + .05, 'thump', { v: .35 });   // les coups tombent dans les silences de la voix

// ================= 1 — la Guerre froide a laissé des entrepôts pleins ; les marchands revendent ; le Pentagone achète (4.7 → 10.4) =================
gone('efraim', 4.6); gone('david', 4.6);
const L1 = t0(1); S.sign(L1 - .03, 'EASTERN EUROPE');
shot('stock', L1 - .03, cue(1, 'Dealers') - .1, { p: [2.4, .95, 8.5], l: [-1.2, 1.5, -7], f: 42 }, { p: [1.2, .95, 2.4], l: [-1.0, 1.4, -7], f: 40 }, { shake: .003, focus: [0, -2, 14] });
S.text(cue(1, 'Cold') - .05, cue(1, 'weapons') + .3, 'COLD WAR\n*STOCKPILES*', 'card', { y: 930, size: 112 });
put('w1', 4.8, 3.0, -4.2, -PI / 2); S.hold('w1', 4.8, 'box'); S.pose('w1', 4.8, 'carry', 0); S.go('w1', 4.9, [[-3.0, -4.2]], { v: 1.0 });
S.sfx(L1 + .2, 'cloth', { v: .5 });
// le marchand revend une caisse
const DL = cue(1, 'Dealers') - .1;
put('dealer', DL - .05, -.5, -2.0, PI / 2); S.hold('dealer', DL - .05, 'box'); S.pose('dealer', DL - .05, 'offer', 0); S.face('dealer', DL, 'smirk');
put('buyer', DL - .05, .5, -2.0, -PI / 2); S.pose('buyer', DL - .05, 'idle', 0); S.face('buyer', DL, 'neutral');
shot('dealer', DL, cue(1, 'Pentagon') - .12, { p: [0, 1.15, 2.6], l: [0, .78, -2.0], f: 38 }, { p: [0, 1.1, 2.1], l: [0, .8, -2.0], f: 34 }, { shake: .003, focus: [0, -2, 10] });
S.tag(cue(1, 'Dealers') + .05, 1.3, 'dealer', 'DEALERS');
S.hold('dealer', cue(1, 'them') + .1, null); S.hold('buyer', cue(1, 'them') + .1, 'box'); S.pose('buyer', cue(1, 'them') + .05, 'carry', .2); S.pose('dealer', cue(1, 'them') + .1, 'hips', .2);
S.sfx(cue(1, 'resold') + .02, 'cloth_soft', { v: .7 }); S.sfx(cue(1, 'them') + .12, 'box_drop', { v: .6 }); S.sfx(cue(1, 'them') + .5, 'cha_ching', { v: .5 });
gone('dealer', t1(1) + .3); gone('buyer', t1(1) + .3); gone('w1', 6.9);
const PT = cue(1, 'Pentagon') - .12;
S.env(PT, 'noirday', .25); shot('pent', PT, t0(2) - .03, { p: [80, 40, 36], l: [80, 0, -1.5], f: 40 }, { p: [80, 29, 25], l: [80, 0, -2], f: 40 }, { shake: .002, focus: [80, 0, 24] });
S.text(cue(1, 'Pentagon') + .0, t1(1) + .35, 'THE *PENTAGON*\nWAS BUYING', 'card', { y: 640, size: 108 }); S.sfx(PT, 'whoosh', { v: .6 }); S.sfx(cue(1, 'Pentagon'), 'sting', { v: .6 });

// ================= 2 — Efraim Diveroli, ado, gagne des contrats du Pentagone sur un site public (10.4 → 15.8) =================
S.env(t0(2) - .03, 'noirsoft', .3);
const EF = t0(2); put('efraim', EF - .05, 39.7, -2.1, 0, .03); S.pose('efraim', EF - .05, 'sitType', 0); S.face('efraim', EF - .05, 'smirk');
shot('room1', EF - .03, cue(2, 'teenager') + .6, { p: [39.5, 1.7, 1.9], l: [39.7, .72, -2.1], f: 38 }, { p: [39.6, 1.6, 1.3], l: [39.7, .74, -2.1], f: 34 }, { shake: .003, focus: [40, -1.5, 8] });
S.tag(EF + .15, 2.5, 'efraim', 'EFRAIM DIVEROLI'); S.tag(cue(2, 'teenager') - .05, 1.5, 'efraim', 'A TEENAGER');
typing(EF + .3, t1(2));
shot('room1b', cue(2, 'teenager') + .6, t0(3) - .03, { p: [39.9, 1.5, 1.0], l: [39.7, .74, -2.1], f: 32 }, { p: [39.8, 1.45, .7], l: [39.7, .76, -2.1], f: 28 }, { shake: .003, focus: [40, -1.5, 8] });
S.text(cue(2, 'bidding') - .05, t1(2) + .25, 'PUBLIC CONTRACT BIDS|BOOTS;HELMETS;AMMUNITION', 'screen', { y: 590 });
S.face('efraim', cue(2, 'bidding'), 'happy'); S.sfx(cue(2, 'bidding'), 'pop', { v: .6 }); S.sfx(cue(2, 'website'), 'ding', { v: .5 });

// ================= 3 — 2005 : son ami David Packouz, masseur, le rejoint (15.8 → 20.7) =================
const DV = t0(3);
S.text(cue(3, '2005'), cue(3, 'his') - .05, '2005', 'day', { y: 330 }); S.sfx(cue(3, '2005'), 'pop', { v: .6 });
put('david', DV, 43.8, -.9, -PI / 2); S.pose('david', DV, 'idle', 0); S.face('david', DV, 'happy');
const DA = S.go('david', DV + .1, [[41.2, -.9], [41.0, -1.4]], { v: 1.35, ry: -PI / 2 });
shot('room2', DV - .03, t0(4) - .03, { p: [40.35, 1.3, 3.5], l: [40.35, .8, -1.8], f: 44 }, { p: [40.35, 1.25, 3.1], l: [40.35, .8, -1.8], f: 42 }, { shake: .003, focus: [40.5, -1, 9] });
S.pose('efraim', DV + 1.0, 'sit', .3); S.turn('efraim', DV + 1.0, PI / 2 - .5, .5); S.face('efraim', DV + 1.0, 'happy');
S.tag(cue(3, 'David'), 2.9, 'david', 'DAVID PACKOUZ|massage therapist');
S.pose('david', cue(3, 'joined') - .1, 'offer', .25); S.face('david', cue(3, 'joined'), 'happy'); S.sfx(cue(3, 'joined') + .1, 'cloth_soft', { v: .6 });

// ================= 4 — 2007 : AEY décroche un contrat de ≈ 300 M$ pour l'armée afghane (20.7 → 28.7) =================
const C4 = t0(4);
S.text(cue(4, '2007'), cue(4, 'their') - .05, '2007', 'day', { y: 330 }); S.sfx(cue(4, '2007'), 'pop', { v: .6 });
S.pose('david', C4 + .2, 'idle', .3); S.pose('efraim', C4 + .2, 'sit', .2); S.face('efraim', C4 + .2, 'smirk');
shot('contract', C4 - .03, cue(4, 'supply') - .15, { p: [40.35, 1.3, 3.5], l: [40.35, .85, -1.8], f: 44 }, { p: [40.35, 1.2, 2.9], l: [40.35, .88, -1.8], f: 40 }, { shake: .003, focus: [40.5, -1, 9] });
S.text(cue(4, 'AEY') - .05, cue(4, 'won') + .75, 'AEY INC.|their company', 'lower', { y: 1130 }); S.sfx(cue(4, 'AEY'), 'ding', { v: .5 });
S.hud(cue(4, 'won') - .05, 'AEY CONTRACT', 0, 0, { dur: .1, prefix: '$', sep: true, unit: '', w: 690 }); S.hud(cue(4, 'nearly'), 'AEY CONTRACT', 0, 298000000, { dur: 1.7, flash: true, prefix: '$', sep: true, unit: '', w: 690 });
S.sfx(cue(4, 'nearly') + .2, 'coins', { v: .7 }); S.sfx(cue(4, 'dollar'), 'cha_ching', { v: .8 });
S.text(cue(4, 'dollar') + .15, cue(4, 'supply') + .3, 'AWARDED', 'stamp', { y: 760, size: 140, rot: -.1 }); S.sfx(cue(4, 'dollar') + .15, 'stamp', { v: 1 });
S.fx(cue(4, 'dollar') - .1, cue(4, 'supply') + .6, 'coinrain', { n: 26 });
S.face('efraim', cue(4, 'dollar'), 'wow'); S.face('david', cue(4, 'dollar'), 'wow');
// l'armée afghane reçoit les munitions (entrepôt, enseigne AFGHANISTAN)
const AF = cue(4, 'supply') - .15; S.hudHide(t1(4) + .5);
S.env(AF, 'noirtop', .2); S.sign(AF, 'AFGHANISTAN'); gone('efraim', AF); gone('david', AF);
for (const [n, x, z] of [['s1', -1.0, -1.2], ['s2', .1, -1.5], ['s3', 1.1, -1.2]]) { put(n, AF, x, z, 0); S.pose(n, AF, 'idle', 0); S.face(n, AF, 'neutral'); }
S.thing('a1', 'crate', 2); S.thing('a2', 'crate', 2); S.thing('a3', 'crate', 2);
[['a1', -1.2, -3.0], ['a2', -.55, -3.0], ['a3', -.88, -3.0]].forEach(([n, x, z], i) => { S.tshow(n, AF); TK(n, AF, [x, i === 2 ? .6 : 0, z], [0, (i - 1) * .05, 0], 1); });
shot('afghan', AF, t1(4) + .45, { p: [.1, 1.15, 4.6], l: [0, .85, -2], f: 40 }, { p: [0, 1.05, 3.6], l: [0, .85, -2], f: 36 }, { shake: .003, focus: [0, -2, 9] });
S.tag(cue(4, 'Afghan') - .05, 1.8, 's2', 'AFGHAN ARMY'); S.pose('s1', cue(4, 'Afghan') + .1, 'salute', .25); S.pose('s3', cue(4, 'Afghan') + .1, 'salute', .25); S.sfx(cue(4, 'Afghan') + .15, 'cloth', { v: .5 });
S.sfx(cue(4, 'ammunition'), 'box_drop', { v: .8 }); S.sfx(cue(4, 'ammunition') + .35, 'box_drop', { v: .6 });

// ================= 5 — Packouz avait 25 ans, Diveroli 21 (28.7 → 32.1) =================
const A5 = t0(5);
S.env(A5 - .03, 'noirsoft', .25); for (const n of ['s1', 's2', 's3']) gone(n, A5 - .03); ['a1', 'a2', 'a3'].forEach(n => S.thide(n, A5 - .03));
put('david', A5 - .03, 39.7, -1.6, 0); S.pose('david', A5 - .03, 'idle', 0); S.face('david', A5 - .03, 'smirk'); put('efraim', A5 - .03, 40.7, -1.6, 0, 0); S.pose('efraim', A5 - .03, 'hips', 0); S.face('efraim', A5 - .03, 'smirk');
shot('ages', A5 - .03, t0(6) - .03, { p: [40.2, 1.2, 3.8], l: [40.2, .82, -1.6], f: 38 }, { p: [40.2, 1.15, 3.3], l: [40.2, .84, -1.6], f: 36 }, { shake: .003, focus: [40, -1, 8] });
S.tag(cue(5, 'twenty-five'), 1.55, 'david', '25|David Packouz', 1.25); S.tag(cue(5, 'twenty-one'), 1.9, 'efraim', '21|Efraim Diveroli', 1.25); S.sfx(cue(5, 'twenty-five'), 'pop_hi', { v: .6 }); S.sfx(cue(5, 'twenty-one'), 'pop_hi', { v: .6 });

// ================= 6 — munitions chinoises achetées en Albanie, interdites par le contrat : on les reconditionne (32.1 → 38.9) =================
const AL = t0(6);
S.env(AL - .03, 'noirtop', .2); S.sign(AL - .03, 'ALBANIA'); gone('david', AL - .03); gone('efraim', AL - .03);
const CR = [[-1.05, 0, -2.4], [-.4, 0, -2.4], [.25, 0, -2.4], [.9, 0, -2.4], [-.72, .6, -2.4], [.58, .6, -2.4]];
CR.forEach((p, i) => { S.thing('cn' + i, 'crate', 0); S.thing('al' + i, 'crate', 1); S.tshow('cn' + i, AL - .03); TK('cn' + i, AL - .03, p, [0, (hash(i) - .5) * .1, 0], 1); TK('al' + i, AL - .03, p, [0, (hash(i) - .5) * .1, 0], 1); });
function hash(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
put('w1', AL - .03, -1.7, -1.7, PI / 2 + .3); put('w2', AL - .03, 1.6, -1.7, -PI / 2 - .3); put('w3', AL - .03, 1.4, -.9, -PI / 2 - .5); S.pose('w1', AL, 'idle', 0); S.pose('w2', AL, 'idle', 0); S.pose('w3', AL, 'idle', 0);
shot('albania', AL - .03, cue(6, 'banned') - .1, { p: [1.2, 1.25, 5.0], l: [-.1, .85, -2.4], f: 42 }, { p: [.6, 1.1, 3.8], l: [-.1, .85, -2.4], f: 38 }, { shake: .003, focus: [0, -2, 9] });
S.tag(cue(6, 'Albania') - .1, 1.5, 'w3', 'ALBANIA'); S.tag(cue(6, 'Chinese-made') - .05, 1.8, 'w1', 'CHINESE-MADE');
S.sfx(cue(6, 'cheap'), 'box_drop', { v: .5 }); S.sfx(cue(6, 'bought') + .2, 'cha_ching', { v: .45 });
S.text(cue(6, 'banned') - .02, cue(6, 'contract', 0, 'b') + .35, 'BANNED', 'stamp', { y: 700, size: 150, rot: -.1 }); S.sfx(cue(6, 'banned') - .02, 'stamp', { v: 1 }); S.sfx(cue(6, 'banned'), 'sting2', { v: .5 });
// reconditionnement : les étiquettes « CHINA » deviennent « ALBANIA »
const RP = cue(6, 'repackaged') - .15;
shot('repack', cue(6, 'banned') - .1, t0(7) - .03, { p: [.7, 1.25, 4.0], l: [-.1, .85, -2.4], f: 38 }, { p: [0, 1.1, 3.0], l: [-.1, .85, -2.4], f: 33 }, { shake: .003, focus: [0, -2, 8] });
S.pose('w1', RP - .1, 'hammer', .15); S.pose('w2', RP - .1, 'hammer', .15); S.pose('w3', RP - .1, 'scrape', .15);
CR.forEach((p, i) => { const tt = RP + i * .17; S.thide('cn' + i, tt); S.tshow('al' + i, tt); TK('al' + i, tt, p, [0, (hash(i) - .5) * .1, 0], 1.22); TK('al' + i, tt + .22, p, [0, (hash(i) - .5) * .1, 0], 1); S.sfx(tt, 'stamp', { v: .6 + .1 * (i % 3) }); });
S.text(RP + .9, t1(6) + .45, 'REPACKAGED', 'stamp', { y: 760, size: 112, rot: .07 });
S.sfx(cue(6, 'hide') , 'paper_flutter', { v: .5 });

// ================= 7 — 2008 : la presse révèle l'affaire ; le gouvernement suspend la société (38.9 → 44.0) =================
const N7 = t0(7);
S.env(N7 - .03, 'noirsoft', .25); ['w1', 'w2', 'w3'].forEach(n => gone(n, N7 - .03)); CR.forEach((p, i) => { S.thide('al' + i, N7 - .03); S.thide('cn' + i, N7 - .03); });
S.sign(N7 - .03, 'EASTERN EUROPE');
put('efraim', N7 - .03, 39.7, -2.1, 0, .03); S.pose('efraim', N7 - .03, 'sit', 0); S.face('efraim', N7 - .03, 'neutral'); put('david', N7 - .03, 41.0, -1.4, -PI / 2); S.pose('david', N7 - .03, 'idle', 0); S.face('david', N7 - .03, 'neutral');
shot('news', N7 - .03, cue(7, 'suspended') - .1, { p: [40.35, 1.3, 3.5], l: [40.35, .85, -1.8], f: 44 }, { p: [40.35, 1.22, 3.0], l: [40.35, .86, -1.8], f: 42 }, { shake: .003, focus: [40.5, -1, 9] });
S.text(cue(7, '2008'), cue(7, 'the', 0, 'b') + .15, '2008', 'day', { y: 330 }); S.sfx(cue(7, '2008'), 'pop', { v: .6 });
S.text(cue(7, 'New') - .1, cue(7, 'suspended') + .05, 'ARMS SUPPLIER UNDER SCRUTINY|Ammunition for Afghan forces, questioned', 'paper', { y: 740, rot: -.05, mast: 'FRONT PAGE' });
S.sfx(cue(7, 'New') - .1, 'paper_flutter', { v: .8 }); S.sfx(cue(7, 'New'), 'thump', { v: .6 });
S.face('efraim', cue(7, 'broke'), 'shock'); S.face('david', cue(7, 'broke'), 'scared'); S.pose('efraim', cue(7, 'broke'), 'shock', .2); S.pose('david', cue(7, 'broke'), 'scared', .2);
shot('suspended', cue(7, 'suspended') - .1, t0(8) - .03, { p: [40.35, 1.2, 2.8], l: [40.35, .85, -1.8], f: 40 }, { p: [40.35, 1.15, 2.4], l: [40.35, .87, -1.8], f: 36 }, { shake: .004, focus: [40.5, -1, 9] });
S.text(cue(7, 'suspended') + .02, t1(7) + .55, 'SUSPENDED', 'stamp', { y: 740, size: 140, rot: -.11 }); S.sfx(cue(7, 'suspended') + .02, 'stamp', { v: 1 }); S.sfx(cue(7, 'suspended') + .05, 'sting2', { v: .6 });

// ================= 8 — Diveroli : 4 ans de prison ; Packouz : 7 mois d'assignation à résidence (44.0 → 48.7) =================
const J8 = t0(8);
S.env(J8 - .03, 'noirsoft', .2); gone('efraim', J8 - .03); gone('david', J8 - .03);
put('judge', J8 - .03, 120, -3.35, 0, .55); S.hold('judge', J8 - .03, 'gavel'); S.pose('judge', J8 - .03, 'idle', 0); S.face('judge', J8 - .03, 'neutral');
put('efraim', J8 - .03, 119.1, -.5, PI); S.pose('efraim', J8 - .03, 'idle', 0); S.face('efraim', J8 - .03, 'sad'); put('david', J8 - .03, 120.9, -.5, PI); S.pose('david', J8 - .03, 'idle', 0); S.face('david', J8 - .03, 'sad');
shot('court', J8 - .03, cue(8, 'prison') - .12, { p: [121.4, 1.55, 3.4], l: [120.2, .85, -2.4], f: 42 }, { p: [120.9, 1.4, 2.6], l: [120.1, .85, -2.4], f: 38 }, { shake: .003, focus: [120, -1.5, 9] });
S.pose('judge', cue(8, 'four') - .25, 'hammer', .12); S.pose('judge', cue(8, 'years') + .6, 'idle', .2); S.sfx(cue(8, 'four') + .05, 'gavel', { v: 1 }); S.sfx(cue(8, 'four') + .3, 'gavel', { v: .8 });
S.text(cue(8, 'four') + .02, cue(8, 'prison') - .05, '*4 YEARS*', 'card', { y: 640, size: 190 });
const CE = cue(8, 'prison') - .12; S.env(CE, 'noirhard', .1); gone('judge', CE); gone('david', CE); put('efraim', CE, 160.15, .9, 0); S.pose('efraim', CE, 'bars', .1); S.face('efraim', CE, 'sad');
shot('cell', CE, cue(8, 'Packouz') - .08, { p: [160, 1.0, 6.2], l: [160, .9, -1], f: 40 }, { p: [160.05, .98, 5.2], l: [160, .92, -1], f: 36 }, { shake: .003, focus: [160, -1, 9] });
S.sfx(CE + .05, 'clang', { v: 1 }); S.sfx(CE + .35, 'clang', { v: .5 });
const HS = cue(8, 'Packouz') - .08;
S.env(HS, 'noirsoft', .2); gone('efraim', HS); put('david', HS, 199.2, -1.9, 0, .13); S.pose('david', HS, 'sit', 0); S.face('david', HS, 'sad');
shot('home', HS, t0(9) - .03, { p: [199.7, 1.2, 4.7], l: [199.4, .8, -2], f: 42 }, { p: [199.5, 1.1, 3.6], l: [199.3, .8, -2], f: 36 }, { shake: .003, focus: [200, -1, 8] });
S.text(cue(8, 'seven') - .03, cue(8, 'house') - .05, '*7 MONTHS*', 'card', { y: 640, size: 170 }); S.text(cue(8, 'house') - .02, t1(8) + .4, '*HOUSE*\nARREST', 'card', { y: 640, size: 150 });
S.sfx(cue(8, 'seven'), 'thump', { v: .6 }); S.sfx(cue(8, 'house'), 'door_close', { v: .8 });

// ================= 9 — aujourd'hui : Packouz fabrique des boîtes à rythmes ; 2022 : l'armée lève l'interdiction de contrats de Diveroli (48.8 → 55.9) =================
const ST9 = t0(9);
S.env(ST9 - .03, 'noirsoft', .25); gone('david', ST9 - .03);
put('david', ST9 - .03, 239.8, -.9, 0); S.hold('david', ST9 - .03, 'guitar'); S.pose('david', ST9 - .03, 'strum', 0); S.face('david', ST9 - .03, 'happy');
shot('studio', ST9 - .03, cue(9, 'And') - .05, { p: [240, 1.2, 3.9], l: [240, .85, -1.4], f: 42 }, { p: [240.1, 1.1, 3.0], l: [240, .82, -1.2], f: 38 }, { shake: .003, focus: [240, -1, 8] });
S.text(cue(9, 'Packouz') - .05, cue(9, 'machines', 0, 'b') + .5, 'DAVID PACKOUZ|builds drum machines', 'lower', { y: 1130 });
S.bubble(cue(9, 'builds') + .1, 1.0, 'david', 'note'); S.bubble(cue(9, 'machines') - .1, 1.1, 'david', 'note');
[cue(9, 'Today'), cue(9, 'builds') + .05, cue(9, 'drum'), cue(9, 'machines') + .1].forEach((t, i) => S.sfx(t, 'pluck', { v: .5 + .05 * i, r: i / 4 }));
const R9 = cue(9, 'And') - .05;
S.env(R9, 'noirsoft', .2); gone('david', R9); S.hold('david', R9, null); put('efraim', R9, 40.2, -1.7, 0); S.hold('efraim', R9, 'paper'); S.pose('efraim', R9, 'offer', 0); S.face('efraim', R9, 'neutral');
shot('letter', R9, cue(9, 'ended') - .12, { p: [40.2, 1.25, 2.6], l: [40.2, .8, -1.7], f: 36 }, { p: [40.2, 1.2, 2.1], l: [40.2, .82, -1.7], f: 32 }, { shake: .003, focus: [40, -1.5, 8] });
S.text(cue(9, '2022'), cue(9, 'the', 0, 'b') + .1, '2022', 'day', { y: 330 }); S.sfx(cue(9, '2022'), 'pop', { v: .6 });
S.face('efraim', cue(9, 'ended'), 'happy');
const PN2 = cue(9, 'ended') - .12;
S.env(PN2, 'noirday', .25); gone('efraim', PN2); S.hold('efraim', PN2, null);
shot('pent2', PN2, t1(9) + .5, { p: [80, 34, 30], l: [80, 0, -1.5], f: 40 }, { p: [80, 44, 40], l: [80, 0, -1.5], f: 42 }, { shake: .002, focus: [80, 0, 24] });
S.text(cue(9, 'ended') - .02, cue(9, 'fifteen-year') - .05, 'BAN ENDED', 'stamp', { y: 760, size: 150, rot: -.09, color: '#0b0b0e' }); S.sfx(cue(9, 'ended') - .02, 'stamp', { v: 1 }); S.sfx(cue(9, 'ended'), 'ding', { v: .5 });
S.text(cue(9, 'fifteen-year') - .02, t1(9) + .45, '15-YEAR\n*CONTRACTING\nBAN*', 'card', { y: 640, size: 100 });

// ================= 10 — « Was the movie too soft on them? » (55.9 → fin) =================
const Q = t0(10);
S.env(Q - .1, 'noir', .5); S.sign(Q - .1, ''); put('efraim', Q - .05, -.6, -3.0, 0); put('david', Q - .05, .6, -3.0, 0); S.pose('efraim', Q, 'hips', 0); S.pose('david', Q, 'crossed', 0); S.face('efraim', Q, 'smirk'); S.face('david', Q, 'neutral');
shot('final', Q - .1, TOTAL, { p: [0, 1.0, 4.0], l: [0, 1.1, -8], f: 42 }, { p: [0, 3.2, 11.5], l: [0, 1.6, -8], f: 48 }, { shake: .002, focus: [0, -2, 14] });
S.text(Q - .05, TOTAL - .6, 'WAS THE MOVIE\n*TOO SOFT*\nON THEM?', 'card', { y: 640, size: 118 }); S.sfx(Q, 'sting2', { v: .5 }); S.sfx(cue(10, 'soft'), 'thump', { v: .6 });
S.fade(TOTAL - 1.0, TOTAL, 0, 1);
export default ST;
