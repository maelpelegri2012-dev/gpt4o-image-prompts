// « Qui vole les briques du mur ? » — histoire muette (bruitages seulement), ≈ 86 s, personnages en blocs
import { createStory, PI, heading } from '/js/storylib.js';
import { evalTrack } from '/js/blocky.js';
import { makeCast, cellPos, HERO } from './cast.js';
const S = createStory(); makeCast(S); const { ST } = S;
for (const n of Object.keys(ST.actors)) S.at(n, 0, 60, 60);
const posOf = (n, t) => evalTrack(ST.actors[n].move, t).p;
const T = (n, off) => (u, t) => { const p = posOf(n, t); return [p[0] + off[0], p[1] + off[1], p[2] + off[2]]; };
const R0 = [0, 0, 0];
// objets : mv = glisser depuis la dernière position ; put = apparaître en p0 puis aller en p1
const mv = (name, t0, t1, p, r, s = 1, e = 'smooth') => { const th = ST.things[name]; const l = th.keys[th.keys.length - 1]; if (t0 > l.t + .002) th.keys.push({ t: t0, p: l.p, r: l.r, s: l.s, ease: 'lin' }); th.keys.push({ t: t1, p, r: r ?? l.r, s, ease: e }); };
const put = (name, t0, p0, t1, p1, e = 'out', r = R0) => { const th = ST.things[name]; const l = th.keys[th.keys.length - 1]; if (t0 - .001 > l.t) th.keys.push({ t: t0 - .001, p: l.p, r: l.r, s: l.s, ease: 'lin' }); th.keys.push({ t: t0, p: p0, r, s: 1, ease: 'lin' }); th.keys.push({ t: t1, p: p1, r, s: 1, ease: e }); };
const shot = (id, t0, t1, a, b, o = {}) => S.shot(t0, t1, { id, a, b, ...o });
const BS = [-.25, -3.3], CELL = HERO.map(h => cellPos(...h));            // BS : place du maçon devant le trou ; A B C D
const PILE = { c0: [-3.56, .06, -3.1], c1: [-3.32, .06, -3.1], c2: [-3.08, .06, -3.1], c3: [-2.84, .06, -3.1], q4: [-3.32, .18, -3.1], q5: [-3.08, .18, -3.1], q6: [-3.2, .30, -3.1] };
for (const k in PILE) { S.tk(k, 0, PILE[k], R0); S.tshow(k, 0); }
HERO.forEach((h, i) => { S.tk('h' + i, 0, CELL[i], R0); if (i > 0) S.tshow('h' + i, 0); });                     // la brique A manque dès le début
S.total(86.5); S.sign(0, 'JOUR 1');
ST.noRoof = [6];

// ================= ambiance =================
S.env(0, 'dawn', 0); S.env(9.4, 'morning', 4); S.env(14.6, 'day', 2); S.env(16.7, 'dusk', 1.8); S.env(18.6, 'night', .15);
S.env(19.0, 'dawn', .01); S.env(21.6, 'morning', 3); S.env(24.6, 'day', 1.0); S.env(25.7, 'dusk', 1.0); S.env(26.9, 'night', .15);
S.env(27.4, 'dawn', .01); S.env(30.2, 'morning', 2); S.env(32.0, 'day', 1.1); S.env(33.0, 'dusk', 1.0); S.env(33.9, 'night', .7);
S.env(51.0, 'rain', 3.2); S.env(62.2, 'dawn', 6.5); S.env(69.8, 'morning', 2); S.env(79.0, 'dawn', 3);
S.bed(0, 9.4, 'birds', .8); S.bed(9.4, 18.8, 'birds', .55); S.bed(19, 27, 'birds', .6); S.bed(27.4, 34, 'birds', .5);
S.bed(33.8, 51.4, 'crickets', .8); S.bed(34, 62, 'wind', .5); S.bed(50.6, 63.5, 'rain', 1); S.bed(62, 86.5, 'birds', .7); S.bed(66, 86.5, 'wind', .3);

// ================= A : « Dans cette ville… » (0 → 4.8) =================
shot('aerien', 0, 4.8, { p: [8.0, 20, 21], l: [-1.2, .2, -2.6], f: 44 }, { p: [3.6, 8.4, 12.6], l: [-.8, 1.0, -3.2], f: 40 }, { shake: .002, focus: [-1, -2, 26] });
S.text(.4, 4.75, 'Dans cette ville…', 'intro', { y: 560, size: 84 }); S.text(2.3, 4.75, '…des briques disparaissent', 'intro', { y: 668, size: 58, cps: 15 });
S.at('berthe', 0, 8.5, 3.6, -2.2); S.go('berthe', .3, [[5.6, 2.0], [4.2, 1.4]], { v: 1.0 });
S.at('tom', 0, -8.5, 4.6, 1.7); S.go('tom', .5, [[-3, 3.3]], { gait: 'kid', v: 2.6 });
S.at('papy', 0, 7.5, -1.2, -2.0); S.go('papy', 1.5, [[5.4, -1.4]], { v: .8 });

// ================= B : jour 1, le trou (4.8 → 9.4) =================
S.hide('berthe', 4.7); S.hide('tom', 4.7); S.hide('papy', 4.7);
S.at('bastien', 4.7, -3.0, -2.4, PI / 2); S.hold('bastien', 4.7, 'trowel');
S.go('bastien', 4.8, [[-.7, -2.4], BS], { v: 1.9, ry: PI });
shot('b1', 4.8, 6.9, { p: T('bastien', [1.1, .9, 3.3]), l: T('bastien', [.4, .62, 0]), f: 40 }, null, { shake: .005 });
S.text(5.0, 6.6, 'JOUR 1', 'day', { y: 330 });
S.pose('bastien', 7.1, 'shock', .12); S.face('bastien', 7.1, 'shock'); S.sfx(7.1, 'sting', { v: .9 });
shot('b2', 6.9, 8.0, { p: [.5, .84, -2.55], l: [.12, .78, -4.0], f: 28 }, { p: [.45, .84, -2.9], l: [.12, .78, -4.0], f: 24 }, { shake: .002, focus: [0, -3, 5] });
S.at('m15', 7.2, .02, -3.97, 0, .72); S.pose('m15', 7.2, 'look'); S.sfx(7.3, 'squeak', { v: .4 }); S.go('m15', 7.75, [[.02, -4.8, 0]], { v: 1.8, turn: .1 }); S.sfx(6.9, 'whoosh', { v: .5 });
S.turn('bastien', 7.9, .15, .35); S.pose('bastien', 8.3, 'fist', .2); S.face('bastien', 9.0, 'angry');
shot('b3', 8.0, 9.4, { p: [-.1, 1.05, -.85], l: [-.25, .98, -3.3], f: 36 }, { p: [-.12, 1.07, -1.05], l: [-.25, 1.0, -3.3], f: 31 }, { shake: .004, focus: [0, -3, 6] });
S.bubble(8.5, 1.1, 'bastien', '!'); S.bubble(9.0, .8, 'bastien', 'angry');

// ================= C : la foule, le chat (9.4 → 14.6) =================
const crowd = { rose: [-1.3, -2.0], tom: [-.55, -1.35], berthe: [1.1, -1.9], papy: [1.75, -1.15] };
S.show('berthe', 9.3); S.show('tom', 9.3); S.show('papy', 9.3); S.show('rose', 9.3);
S.at('rose', 9.3, -3.3, -.9, PI / 2); S.go('rose', 9.4, [crowd.rose], { v: 2.0, ry: heading(crowd.rose, [0, -4]) });
S.at('tom', 9.3, -3.0, -1.2, PI / 2); S.go('tom', 9.4, [crowd.tom], { gait: 'kid', v: 2.6, ry: heading(crowd.tom, [0, -4]) });
S.at('berthe', 9.3, 3.4, -.9, -PI / 2); S.go('berthe', 9.4, [crowd.berthe], { v: 2.0, ry: heading(crowd.berthe, [0, -4]) });
S.at('papy', 9.3, 3.1, -.6, -PI / 2); S.go('papy', 9.4, [crowd.papy], { v: 1.5, ry: heading(crowd.papy, [0, -4]) });
S.at('minou', 9.0, -.9, -2.55, .2); S.pose('minou', 9.0, 'sit');
shot('c1', 9.4, 11.9, { p: [.5, 1.8, 3.8], l: [-.2, .9, -2.6], f: 50 }, { p: [.3, 1.6, 3.0], l: [-.2, .9, -2.6], f: 46 }, { shake: .004, focus: [0, -2, 8] });
S.pose('rose', 11.0, 'think'); S.face('rose', 11.0, 'think'); S.bubble(11.2, 1.0, 'rose', '?');
S.pose('berthe', 10.9, 'hips'); S.face('berthe', 10.9, 'shock'); S.pose('papy', 11.0, 'crossed'); S.face('papy', 11.0, 'angry'); S.pose('tom', 10.9, 'point'); S.face('tom', 10.9, 'wow'); S.bubble(10.9, .9, 'tom', '!');
shot('c2', 11.9, 13.3, { p: [-.4, .42, -1.25], l: [-.95, .24, -2.55], f: 30 }, { p: [-.55, .40, -1.45], l: [-.95, .26, -2.55], f: 27 }, { shake: .003, focus: [-1, -2, 6] });
S.face('minou', 11.9, 'smirk'); S.face('minou', 12.7, 'wow'); S.pose('minou', 12.7, 'look'); S.bubble(12.8, 1.2, 'minou', '?'); S.sfx(12.8, 'meow', { v: .7 });
S.turn('bastien', 12.9, [-.9, -2.55], .3); S.pose('bastien', 13.0, 'point', .15); S.face('bastien', 13.0, 'angry');
for (const n of ['rose', 'tom', 'berthe', 'papy']) S.turn(n, 12.95, [-.9, -2.55], .3);
S.face('berthe', 13.0, 'angry'); S.face('papy', 13.0, 'shock'); S.pose('papy', 13.0, 'point'); S.face('rose', 13.0, 'shock'); S.pose('rose', 13.0, 'shrug');
shot('c3', 13.3, 14.6, { p: [1.0, 1.0, -.2], l: [-.55, .85, -2.9], f: 38 }, { p: [.8, .98, -.5], l: [-.55, .85, -2.9], f: 34 }, { shake: .004, focus: [-1, -2.5, 7] });
S.sfx(13.0, 'sting2', { v: .6 });

// ================= D : on répare, le soleil tourne (14.6 → 19) =================
S.pose('minou', 14.2, 'alert'); S.go('minou', 14.4, [[1.6, -2.4]], { v: 1.6 }); S.pose('minou', 15.4, 'sit'); S.hide('minou', 16.6);
const leave = (n, t, pts, v = 2.6) => { S.pose(n, t - .3, 'idle'); S.face(n, t - .3, 'neutral'); S.go(n, t, pts, { v }); S.hide(n, t + 6); };
leave('rose', 14.9, [[-4.6, -.6], [-8, -.6]]); leave('tom', 14.9, [[-4.2, -1.0], [-8, 0]], 3.0); leave('berthe', 14.8, [[5.0, -.9], [9, -.9]]); leave('papy', 14.8, [[4.2, -.8], [9, -.8]], 2.0);
S.pose('bastien', 14.8, 'idle', .2); S.face('bastien', 14.8, 'neutral');
S.go('bastien', 14.9, [[-3.0, -2.55]], { v: 3.6, ry: PI });            // vers le tas de briques (accéléré)
S.thide('q6', 16.2); S.hold('bastien', 16.2, 'brick'); S.pose('bastien', 16.2, 'carry', .2); S.sfx(16.2, 'brick_pick', { at: 'bastien' });
S.go('bastien', 16.25, [BS], { v: 3.6, ry: PI });
S.hold('bastien', 17.6, null); S.pose('bastien', 17.6, 'scrape', .15); S.tshow('h0', 17.6); put('h0', 17.6, [BS[0], .62, BS[1] - .3], 17.95, CELL[0], 'out');
S.sfx(17.95, 'brick_place', { at: [0, .8, -4] }); S.sfx(18.0, 'scrape', { at: [0, .8, -3.9], v: .6 }); S.sfx(18.25, 'scrape', { at: [0, .8, -3.9], v: .5 });
S.pose('bastien', 18.3, 'hips', .2); S.face('bastien', 18.3, 'happy'); S.sfx(18.4, 'pat', { at: [0, .8, -3.9] });
shot('d', 14.6, 19.0, { p: T('bastien', [.5, .85, 2.9]), l: T('bastien', [0, .62, 0]), f: 44 }, null, { shake: .004, focus: [-1.5, -2.5, 8] });
S.fade(18.4, 18.95, 0, 1); S.fade(18.95, 19.0, 1, 1); S.sfx(14.8, 'whoosh', { v: .5 });

// ================= E : jour 2, deux briques (19 → 27.4) =================
S.sign(18.9, 'JOUR 2'); S.thide('h0', 18.9); S.thide('h1', 18.9);                       // volées pendant la nuit
S.fade(19.0, 19.55, 1, 0); S.text(19.2, 20.8, 'JOUR 2', 'day', { y: 330 });
S.show('bastien', 18.9); S.at('bastien', 18.95, 3.2, -2.4, -PI / 2); S.hold('bastien', 18.95, 'trowel'); S.pose('bastien', 18.95, 'idle', 0); S.face('bastien', 18.95, 'neutral');
S.go('bastien', 19.0, [[.7, -2.4], BS], { v: 1.9, ry: PI });
shot('e1', 19.0, 21.3, { p: T('bastien', [-1.0, .75, 2.1]), l: T('bastien', [-.25, .62, 0]), f: 38 }, null, { shake: .005 });
S.pose('bastien', 21.15, 'shock', .1); S.face('bastien', 21.15, 'shock'); S.sfx(21.1, 'sting', { v: 1 }); S.sfx(21.3, 'clatter', { v: .8 });
S.turn('bastien', 21.2, .1, .25); S.bubble(21.5, 1.2, 'bastien', '!');
shot('e2', 21.3, 22.5, { p: [.1, 1.12, -1.4], l: [-.2, 1.0, -3.3], f: 40 }, { p: [.0, 1.1, -2.0], l: [-.25, 1.02, -3.3], f: 22 }, { shake: .006, focus: [0, -3, 6] });
// panique des villageois : trois plans éclair
for (const n of ['rose', 'papy', 'berthe', 'tom']) S.show(n, 22.0);
S.at('rose', 22.0, -1.5, -1.9, 0); S.pose('rose', 22.0, 'scared'); S.face('rose', 22.0, 'scared'); S.bubble(22.6, .8, 'rose', '!');
S.at('papy', 22.0, 1.6, -2.0, 0); S.pose('papy', 22.9, 'fist', .1); S.face('papy', 22.9, 'angry'); S.bubble(23.2, .7, 'papy', 'angry');
S.at('berthe', 22.0, .8, -1.5, 0); S.pose('berthe', 23.6, 'shock', .1); S.face('berthe', 23.6, 'shock'); S.at('tom', 22.0, .2, -1.2, 0); S.pose('tom', 23.6, 'scared', .1); S.face('tom', 23.6, 'scared');
shot('e3a', 22.5, 23.3, { p: [-1.3, 1.0, -.7], l: [-1.5, .9, -1.9], f: 34 }, null, { shake: .01, focus: [-1.5, -2, 6] });
shot('e3b', 23.3, 24.0, { p: [1.9, 1.05, -.9], l: [1.6, .9, -2.0], f: 34 }, null, { shake: .01, focus: [1.6, -2, 6] });
shot('e3c', 24.0, 24.6, { p: [.5, 1.1, 1.0], l: [.5, .85, -1.4], f: 40 }, { p: [.5, 1.1, .6], l: [.5, .85, -1.4], f: 36 }, { shake: .01, focus: [0, -2, 6] });
S.sfx(22.5, 'whoosh', { v: .5 }); S.sfx(23.3, 'whoosh', { v: .5 }); S.sfx(24.0, 'whoosh', { v: .5 });
// 2e réparation accélérée (les 2 briques du haut du tas servent)
for (const n of ['rose', 'papy', 'berthe', 'tom']) { S.pose(n, 24.3, 'idle'); S.go(n, 24.6, [[(n === 'rose' || n === 'tom') ? -8 : 9, -1.0]], { v: 3 }); S.hide(n, 28.5); }
S.thide('q4', 24.7); S.thide('q5', 24.7); S.pose('bastien', 24.5, 'scrape', .15); S.face('bastien', 24.5, 'angry'); S.turn('bastien', 24.5, PI, .3);
S.tshow('h0', 25.1); put('h0', 25.1, [CELL[0][0], CELL[0][1], -3.55], 25.4, CELL[0], 'out'); S.tshow('h1', 25.7); put('h1', 25.7, [CELL[1][0], CELL[1][1], -3.55], 26.0, CELL[1], 'out');
S.sfx(25.4, 'brick_place', { at: [0, .8, -4] }); S.sfx(26.0, 'brick_place', { at: [.24, .8, -4] }); S.sfx(25.6, 'scrape', { at: [0, .8, -3.9], v: .5 }); S.sfx(26.2, 'scrape', { at: [0, .8, -3.9], v: .5 });
S.pose('bastien', 26.4, 'hips', .2); S.face('bastien', 26.4, 'smirk');
shot('e4', 24.6, 27.2, { p: [-.2, 1.45, 2.9], l: [-.1, .85, -3.4], f: 50 }, { p: [-.1, 1.35, 2.5], l: [-.1, .85, -3.4], f: 46 }, { shake: .003, focus: [0, -2.5, 8] });
S.fade(26.7, 27.25, 0, 1); S.fade(27.25, 27.4, 1, 1);

// ================= F : jour 3, quatre briques — le plan de la nuit (27.4 → 34.6) =================
S.sign(27.3, 'JOUR 3'); ['h0', 'h1', 'h2', 'h3'].forEach(n => S.thide(n, 27.3));
S.fade(27.4, 27.9, 1, 0); S.text(27.6, 29.2, 'JOUR 3', 'day', { y: 330 });
S.show('bastien', 27.3); S.at('bastien', 27.35, -1.9, -2.5, PI / 2); S.hold('bastien', 27.35, 'trowel'); S.pose('bastien', 27.35, 'idle', 0); S.face('bastien', 27.35, 'happy');
S.go('bastien', 27.4, [[-.8, -2.5]], { v: 1.0, ry: PI });
shot('f1', 27.4, 29.9, { p: [-.4, 1.15, .7], l: [-.45, .85, -3.3], f: 52 }, { p: [-.5, 1.1, .3], l: [-.45, .85, -3.3], f: 46 }, { shake: .003, focus: [0, -2, 8] });
S.face('bastien', 28.6, 'neutral'); S.pose('bastien', 28.9, 'shrug', .4); S.face('bastien', 28.9, 'shock'); S.bubble(29.1, 1.2, 'bastien', '...'); S.sfx(28.9, 'gasp_wind', { v: .6 });
S.hold('bastien', 29.4, null); S.turn('bastien', 29.5, .1, .4); S.pose('bastien', 29.8, 'kneel', .6); S.face('bastien', 30.0, 'sad'); S.bubble(30.3, 1.2, 'bastien', 'sweat'); S.sfx(29.9, 'thud_soft', { at: 'bastien', v: .7 });
shot('f2', 29.9, 32.2, { p: [-.5, .85, -.9], l: [-.8, .66, -2.5], f: 36 }, { p: [-.55, .82, -1.2], l: [-.8, .62, -2.5], f: 31 }, { shake: .004, focus: [-.8, -2.4, 6] });
S.face('bastien', 31.0, 'think'); S.face('bastien', 31.4, 'smirk'); S.bubble(31.4, 1.0, 'bastien', 'idea'); S.sfx(31.4, 'ding', { v: .5 }); S.pose('bastien', 32.0, 'pointUp', .3);
for (const n of ['rose', 'papy', 'berthe', 'tom']) S.show(n, 30.3);
S.at('rose', 30.3, -4.5, -.8, PI / 2); S.go('rose', 30.4, [[-2.0, -1.7]], { v: 1.9, ry: heading([-2.0, -1.7], BS) });
S.at('berthe', 30.3, 4.6, -.7, -PI / 2); S.go('berthe', 30.4, [[.9, -1.7]], { v: 1.9, ry: heading([.9, -1.7], BS) });
S.at('tom', 30.3, 3.6, -1.5, -PI / 2); S.go('tom', 30.4, [[.55, -1.55]], { gait: 'kid', v: 2.4, ry: heading([.55, -1.55], BS) });
S.at('papy', 30.3, 4.0, -1.3, -PI / 2); S.go('papy', 30.4, [[1.6, -1.1]], { v: 1.6, ry: heading([1.6, -1.1], BS) });
S.pose('rose', 32.4, 'cheer'); S.face('rose', 32.4, 'happy'); S.pose('berthe', 32.5, 'cheer'); S.face('berthe', 32.5, 'happy'); S.pose('tom', 32.4, 'cheer'); S.face('tom', 32.4, 'laugh'); S.pose('papy', 32.6, 'fist'); S.face('papy', 32.6, 'happy');
shot('f3', 32.2, 34.6, { p: [-.3, 1.5, 3.9], l: [-.15, .9, -2.4], f: 54 }, { p: [-.15, 1.4, 3.5], l: [-.15, .9, -2.4], f: 50 }, { shake: .004, focus: [0, -2, 8] });
S.sfx(33.0, 'cheer_small', { v: .5 }); S.fade(34.25, 34.6, 0, 1);

// ================= G : la nuit, l'affût (34.6 → 41.2) =================
S.thide('h0', 34.5); ['rose', 'papy', 'berthe', 'tom'].forEach(n => S.hide(n, 34.5));
S.fade(34.6, 35.1, 1, 0);
S.at('bastien', 34.55, -1.2, -2.3, -PI / 2); S.hold('bastien', 34.55, 'lantern'); S.pose('bastien', 34.6, 'tiptoe', .1); S.face('bastien', 34.55, 'neutral');
const tipEnd = S.go('bastien', 34.7, [[-2.2, -2.4], [-4.1, -2.95]], { gait: 'tiptoe', v: .95, ry: 1.6 });
shot('g1', 34.6, 38.0, { p: T('bastien', [1.2, .7, 3.0]), l: T('bastien', [-.4, .5, 0]), f: 42 }, null, { shake: .004, focus: [-3, -2.5, 8] });
S.pose('bastien', tipEnd - .1, 'hide', .5); S.hold('bastien', 37.4, null); S.sfx(37.4, 'puff', { at: 'bastien', v: .5 });
S.sfx(34.9, 'owl', { v: .5 }); S.sfx(38.9, 'owl', { v: .35 });
shot('g2', 38.0, 39.7, { p: [-2.0, .9, -1.15], l: [-3.95, .62, -2.95], f: 36 }, { p: [-2.2, .88, -1.35], l: [-4.0, .6, -2.95], f: 31 }, { shake: .003, focus: [-4, -2.5, 6] });
S.pose('bastien', 38.2, 'look'); S.face('bastien', 38.9, 'sleepy'); S.pose('bastien', 38.9, 'sleepy', .5); S.bubble(39.1, 1.2, 'bastien', 'zzz'); S.sfx(39.1, 'yawn_breath', { v: .4 });
S.show('minou', 39.4); S.at('minou', 39.45, -4.55, -2.75, .5, .5); S.pose('minou', 39.45, 'alert'); S.pose('minou', 40.6, 'sit'); S.hide('minou', 48.6);
shot('g3', 39.7, 41.2, { p: [-3.2, .9, -1.7], l: [-4.35, .65, -2.85], f: 34 }, { p: [-3.3, .9, -1.9], l: [-4.35, .65, -2.85], f: 30 }, { shake: .008, focus: [-4, -2.5, 6] });
S.face('bastien', 40.0, 'scared'); S.pose('bastien', 40.0, 'scared', .08); S.bubble(40.0, .8, 'bastien', '!'); S.sfx(39.9, 'meow', { v: .6 }); S.sfx(40.0, 'sting', { v: .8 });
S.pose('bastien', 40.9, 'hide', .3); S.face('bastien', 40.9, 'neutral');

// ================= H : les souris, le convoi de briques (41.2 → 50.2) =================
S.sfx(41.0, 'rustle', { at: [-2.2, 0, -3.1], v: .9 }); S.bed(41.0, 49.0, 'skitter', .8);

const COMMON = [[-4.35, -3.25], [-5.35, -3.1], [-6.3, -1.95]];
const HX = [[-7.35, -1.75, -.3, [[-6.9, -2.1]]], [-9.15, -1.6, .4, [[-6.7, -1.0], [-9.2, -.95]]], [-8.2, -1.5, 0, [[-6.7, -1.0], [-8.2, -.95]]], [-7.65, -1.28, .2, [[-6.7, -1.0]]]];
function mkPath(pts) { const seg = []; let L = 0; for (let i = 0; i < pts.length - 1; i++) { const d = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); seg.push({ a: pts[i], b: pts[i + 1], d, L0: L }); L += d; } return { seg, L }; }
function pathAt(P, s) { s = Math.min(Math.max(s, 0), P.L); const g = P.seg.find(q => s <= q.L0 + q.d + 1e-9) || P.seg[P.seg.length - 1]; const u = g.d ? (s - g.L0) / g.d : 0; return { x: g.a[0] + (g.b[0] - g.a[0]) * u, z: g.a[1] + (g.b[1] - g.a[1]) * u, h: Math.atan2(g.b[0] - g.a[0], g.b[1] - g.a[1]) }; }
const hAt = (P, s) => { let sx = 0, cz = 0; for (let i = -2; i <= 2; i++) { const q = pathAt(P, s + i * .15); sx += Math.sin(q.h); cz += Math.cos(q.h); } return Math.atan2(sx, cz); };
const T0 = 42.3, V = 1.25, UNIT = [], OFF = [[-.07, -.055], [.07, -.055], [-.07, .055], [.07, .055]];
for (let k = 0; k < 4; k++) {
  const Tk = T0 + k * .75, brickXZ = [PILE['c' + k][0], PILE['c' + k][2]], fin = HX[k]; const P = mkPath([brickXZ, ...COMMON, ...fin[3], [fin[0], fin[1]]]); const tWalk = Tk + .4, tEnd = tWalk + P.L / V; UNIT.push({ k, P, tWalk, tEnd, Tk });
  for (let j = 0; j < 4; j++) {                                           // les 4 souris accourent sous la brique
    const m = 'm' + (4 * k + j), sp = [brickXZ[0] + OFF[j][0], brickXZ[1] + OFF[j][1]], x0 = -1.8 + j * .2, z0 = -2.45 - (j % 2) * .3, d = Math.hypot(sp[0] - x0, sp[1] - z0);
    S.at(m, Tk - 1.6, x0, z0, -PI / 2, 0); S.go(m, Tk - 1.55, [sp], { v: d / 1.3, turn: .1, ry: -PI / 2, turnEnd: .1 }); S.pose(m, Tk, 'crouch', .1);
  }
  mv('c' + k, Tk + .05, Tk + .4, [PILE['c' + k][0], .17, PILE['c' + k][2]], R0, 1, 'smooth');       // la brique se soulève
  for (let t = tWalk; t <= tEnd + 1e-6; t += .1) {                         // le convoi marche
    const s = (t - tWalk) * V, q = pathAt(P, s), h = hAt(P, s), f = [Math.sin(h), Math.cos(h)], r = [Math.cos(h), -Math.sin(h)];
    ST.things['c' + k].keys.push({ t, p: [q.x, .17, q.z], r: [0, h + PI / 2, 0], s: 1, ease: 'lin' });
    for (let j = 0; j < 4; j++) { const ox = OFF[j][1], oz = -OFF[j][0]; ST.actors['m' + (4 * k + j)].move.push({ t, p: [q.x + f[0] * oz + r[0] * ox, 0, q.z + f[1] * oz + r[1] * ox], ry: h, walk: true, ease: 'lin', gait: 'mouse' }); }
  }
  const swap = tEnd + .75;                                                 // arrivée : la brique bascule et devient une maison
  mv('c' + k, tEnd + .1, swap, [fin[0], .1, fin[1]], [PI / 2, fin[2], 0], 1, 'bounce');
  for (let j = 0; j < 4; j++) { const m = 'm' + (4 * k + j); S.pose(m, tEnd + .1, 'cheer', .15); S.pose(m, swap + 1.2, 'idle', .2); }
  S.sfx(tEnd + .55, 'thump', { at: [fin[0], .1, fin[1]], v: .8 });
  if (k < 3) { S.thide('c' + k, swap); S.houseAppear(3 + k, swap); S.sfx(swap, 'sparkle', { at: [fin[0], .2, fin[1]], v: .35 }); }
}
shot('h1', 41.2, 42.4, { p: [-1.9, .5, -.5], l: [-2.9, .12, -3.0], f: 44 }, { p: [-2.1, .42, -.9], l: [-3.0, .12, -3.0], f: 40 }, { shake: .003, focus: [-3, -3, 7] });
shot('h2', 42.4, 45.0, { p: [-1.7, .3, -1.7], l: [-3.0, .16, -3.1], f: 42 }, { p: [-2.5, .32, -1.8], l: [-3.4, .16, -3.1], f: 40 }, { shake: .003, focus: [-3.2, -3, 6] });
S.face('bastien', 41.3, 'wow'); S.pose('bastien', 41.3, 'peek', .2);
const u0 = UNIT[0];
shot('h3', 45.0, 48.2, { p: (u, t) => { const q = pathAt(u0.P, Math.max(0, (t - u0.tWalk) * V)); return [q.x + .9, .22, q.z + 1.3]; }, l: (u, t) => { const q = pathAt(u0.P, Math.max(0, (t - u0.tWalk) * V)); return [q.x - .1, .13, q.z]; }, f: 40 }, null, { shake: .004, focus: [-5.5, -2.5, 7] });
shot('h4', 48.2, 50.2, { p: T('bastien', [.7, .8, 2.4]), l: T('bastien', [-.5, .5, 0]), f: 36 }, null, { shake: .003, focus: [-4.2, -2.5, 6] });
S.pose('bastien', 48.4, 'tiptoe', .2); S.face('bastien', 48.4, 'wow'); S.go('bastien', 48.5, [[-4.85, -3.05]], { gait: 'tiptoe', v: .8, ry: -PI / 2 }); S.pose('bastien', 49.6, 'peek', .3);

// ================= I : la découverte, la pluie (50.2 → 62.6) =================
S.bubble(50.6, .9, 'bastien', '!');
const FAM = [-7.6, -.9];
S.at('maman', 49.9, FAM[0], FAM[1], PI, 0); S.at('bebe1', 49.9, FAM[0] + .14, FAM[1] + .05, PI + .3, 0); S.at('bebe2', 49.9, FAM[0] - .09, FAM[1] + .1, PI - .4, 0);
['maman', 'bebe1', 'bebe2'].forEach(n => S.pose(n, 50.0, 'shiver'));
shot('i1', 50.2, 52.8, { p: [-8.9, .3, .4], l: [-5.4, .5, -2.9], f: 30 }, { p: [-9.0, .28, .6], l: [-5.1, .52, -3.0], f: 26 }, { shake: .004, focus: [-6.5, -2, 7] });
S.sfx(50.9, 'thunder', { v: .8 }); S.flash(51.2, .7);
shot('i2', 52.8, 54.6, { p: [-7.5, .6, -1.9], l: [-4.9, .68, -3.05], f: 32 }, { p: [-7.2, .6, -2.1], l: [-4.9, .68, -3.05], f: 27 }, { shake: .003, focus: [-5, -2.5, 6] });
S.face('bastien', 52.8, 'shock'); S.face('bastien', 53.8, 'tender'); S.bubble(53.9, 1.2, 'bastien', 'heart');
shot('i3', 54.6, 57.6, { p: [-7.6, .28, .45], l: [-7.6, .16, -.9], f: 36 }, { p: [-7.6, .24, .2], l: [-7.6, .14, -.9], f: 30 }, { shake: .003, focus: [-7.6, -1, 5] });
S.flash(56.0, .8); S.sfx(56.0, 'thunder', { v: 1 });
S.pose('bastien', 57.1, 'idle', .3); S.face('bastien', 57.1, 'tender');
S.go('bastien', 57.2, [[-6.2, -3.0], [-6.5, -1.2], [-6.9, -.5]], { v: 1.4, ry: heading([-6.9, -.5], FAM) });
S.pose('bastien', 60.0, 'kneelPlace', .5);
shot('i4', 57.6, 60.6, { p: (u, t) => { const b = posOf('bastien', t); return [b[0] - 1.8, .7, Math.min(b[2] + 2.0, .45)]; }, l: T('bastien', [.4, .4, -.2]), f: 40 }, null, { shake: .004, focus: [-7, -1.5, 7] });
// il offre sa casquette : elle devient le toit de la dernière maison
S.hat('bastien', 60.7, false); S.tshow('cap', 60.7); put('cap', 60.7, [-6.95, .6, -.55], 61.4, [-7.4, .95, -1.0], 'smooth'); mv('cap', 61.4, 61.9, [-7.65, .2, -1.28], R0, 1, 'bounce');
S.sfx(61.9, 'cloth_soft', { v: .7, at: [-7.65, .2, -1.28] });
shot('i5', 60.6, 62.6, { p: [-8.8, .62, .7], l: [-7.55, .42, -1.0], f: 36 }, { p: [-8.6, .55, .5], l: [-7.55, .35, -1.05], f: 32 }, { shake: .003, focus: [-7.4, -1, 6] });
S.pose('maman', 62.0, 'up', .3); S.pose('bebe1', 62.1, 'cheer', .2); S.pose('bebe2', 62.2, 'cheer', .2);

// ================= J : l'aube, les remerciements (62.6 → 69.8) =================
S.pose('bastien', 62.6, 'hips', .4); S.face('bastien', 62.6, 'happy'); S.bubble(63.0, 1.4, 'bastien', 'heart'); S.sfx(63.0, 'sparkle', { v: .6 }); S.sfx(63.2, 'squeak_chorus', { v: .6 });
S.houseAppear(6, 62.9); S.thide('c3', 62.9);
shot('j1', 62.6, 65.8, { p: [-5.6, 1.3, 1.3], l: [-7.6, .45, -1.3], f: 48 }, { p: [-6.2, 1.5, 1.8], l: [-7.5, .5, -1.2], f: 52 }, { shake: .003, focus: [-7.5, -1, 8] });
for (let k = 0; k < 12; k++) S.pose('m' + k, 63.3 + k * .06, 'cheer', .2);
shot('j2', 65.8, 69.8, { p: [-3.4, 3.2, 5.5], l: [-7.3, .3, -1.8], f: 44 }, { p: [-5.6, 5.4, 6.6], l: [-7.3, .3, -2.0], f: 50 }, { shake: .002, focus: [-7, -1.5, 10] });

// ================= K : le matin, JOUR 4 — tous au-dessus de la haie (69.8 → 77.8) =================
S.sign(69.6, 'JOUR 4'); S.fade(69.15, 69.6, 0, 1); S.fade(69.6, 70.1, 1, 0); S.text(70.2, 71.9, 'JOUR 4', 'day', { y: 330 });
S.hat('bastien', 69.6, false);
const PEEK = { bastien: -8.7, tom: -8.25, rose: -7.8, berthe: -7.35, papy: -6.9 };
const order = ['bastien', 'tom', 'rose', 'berthe', 'papy'];
order.forEach((n, i) => { S.show(n, 69.6); S.hold(n, 69.6, null); S.pose(n, 69.6, n === 'bastien' ? 'shh' : 'tiptoe', 0); S.face(n, 69.6, n === 'bastien' ? 'smirk' : 'neutral'); });
order.forEach((n, i) => { const x0 = -1.2 - i * .7; S.at(n, 69.6, x0, 2.2, -PI / 2); S.go(n, 69.7 + i * .1, [[PEEK[n], 2.2], [PEEK[n], 1.45]], { gait: 'tiptoe', v: n === 'tom' ? 1.5 : 1.45, ry: PI, turnEnd: .2 }); });
shot('k1', 69.8, 72.8, { p: T('bastien', [2.2, .9, 3.6]), l: T('bastien', [-.5, .7, 0]), f: 42 }, null, { shake: .004 });
shot('k2', 72.8, 75.0, { p: T('bastien', [-1.2, .8, 2.6]), l: T('bastien', [0, .8, 0]), f: 40 }, null, { shake: .004 });
order.forEach((n, i) => { S.pose(n, 74.8 + i * .08, 'lean', .3); S.face(n, 74.8 + i * .08, 'tender'); S.bubble(75.2 + i * .55, 1.3, n, 'heart'); });
shot('k3', 75.0, 77.8, { p: [-7.8, .72, -2.9], l: [-7.8, .95, 1.45], f: 46 }, { p: [-7.8, .72, -2.4], l: [-7.8, .95, 1.45], f: 46 }, { shake: .002, focus: [-7.8, .5, 7] });
for (let k = 0; k < 4; k++) S.pose('m' + k, 75.2 + k * .1, 'cheer', .2);

// ================= L : la boutique dans le mur, final (77.8 → 86.5) =================
S.at('bastien', 77.75, BS[0] + .1, BS[1], PI); S.pose('bastien', 77.75, 'idle', 0); S.face('bastien', 77.75, 'neutral'); S.hat('bastien', 77.75, false);
for (const n of ['rose', 'papy', 'berthe', 'tom']) S.hide(n, 77.7);
S.shopAt(79.4); S.sfx(79.4, 'tada', { v: .6 }); S.face('bastien', 79.5, 'wow'); S.face('bastien', 80.4, 'tender'); S.pose('bastien', 80.2, 'idle', .3); S.bubble(80.6, 1.4, 'bastien', 'heart');
shot('l1', 77.8, 80.6, { p: [.55, 1.0, -.9], l: [.3, .82, -4.0], f: 36 }, { p: [.5, .95, -1.6], l: [.2, .85, -4.0], f: 26 }, { shake: .003, focus: [0, -3, 6] });
shot('l2', 80.6, 83.2, { p: [.45, .9, -1.9], l: [.2, .8, -4.0], f: 34 }, { p: [.4, .88, -2.4], l: [.2, .8, -4.0], f: 26 }, { shake: .002, focus: [0, -3.5, 4] });
S.sfx(81.2, 'squeak', { v: .6 }); S.sfx(82.2, 'bell_tiny', { v: .5 });
shot('l3', 83.2, 86.5, { p: [-3.0, 2.6, 8.5], l: [-4.6, 1.0, -3.0], f: 46 }, { p: [-4.6, 8.0, 15.0], l: [-4.6, 1.0, -3.0], f: 50 }, { shake: .001, focus: [-3, -2, 26] });
S.fade(85.3, 86.5, 0, 1);

// ================= bruitages complémentaires =================
for (let i = 0; i < 17; i++) S.sfx(.4 + i / 13, 'key', { v: .5 });            // machine à écrire : « Dans cette ville… »
for (let i = 0; i < 26; i++) S.sfx(2.3 + i / 15, 'key', { v: .45 });          // « …des briques disparaissent »
[5.0, 19.2, 27.6, 70.2].forEach(t => S.sfx(t, 'chalk', { v: .8 }));                // cartons « JOUR n »
[16.6, 25.6, 32.9].forEach(t => S.sfx(t, 'whirr', { v: .6 }));                     // le soleil tourne (accéléré)
S.sfx(39.45, 'thud_soft', { at: [-4.55, .5, -2.75], v: .6 });                      // le chat saute sur le tonneau
UNIT.forEach(u => S.sfx(u.Tk + .05, 'brick_pick', { at: [PILE['c' + u.k][0], .1, PILE['c' + u.k][2]], v: .7 }));
export default ST;
