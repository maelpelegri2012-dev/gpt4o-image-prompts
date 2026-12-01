// banc d'essai des décors « War Dogs » : un plan de 1 s par décor
import { createStory, PI } from '/js/storylib.js';
import { makeCast } from '../s03/cast.js';
const S = createStory(); makeCast(S); const { ST } = S; S.useSets(); S.look({ mono: true, accent: '#f2c14e', accent2: '#f2c14e' }); S.total(12);
const FAR = 400; for (const n of Object.keys(ST.actors)) S.at(n, 0, FAR, FAR);
const shot = (id, a0, a1, a, b, o = {}) => S.shot(a0, a1, { id, a, b, ...o });
S.env(0, 'noir', 0);
// 1 entrepôt (aisle) : un docker + 2 ouvriers
shot('wh', 0, 1, { p: [0, 1.5, 9], l: [0, 1.2, -8], f: 46 }, null, { focus: [0, -2, 12] });
S.at('dealer', .01, -.8, 2, PI, 0); S.at('w1', .01, .9, 0, 0, 0); S.hold('w1', 0, 'box'); S.pose('w1', 0, 'carry', 0);
// 2 chambre
shot('room', 1, 2, { p: [38.8, 1.2, 2.6], l: [40, .8, -2.2], f: 42 }, null, { focus: [40, -1, 6] });
S.at('efraim', 1.01, 39.6, -1.78, PI, 0); S.pose('efraim', 1.01, 'sitType', 0); S.at('david', 1.01, 41.6, -1.0, -PI / 2, 0);
// 3 pentagone
shot('pent', 2, 3, { p: [80, 20, 21], l: [80, 0, -1], f: 40 }, null, { focus: [80, 0, 22] });
// 4 tribunal (derrière les accusés)
shot('court', 3, 4, { p: [120, 1.6, 4.2], l: [120, 1.0, -3], f: 44 }, null, { focus: [120, -1, 9] });
S.at('judge', 3.01, 120, -3.4, 0, .55); S.hold('judge', 3, 'gavel'); S.pose('judge', 3, 'hammer', 0); S.at('efraim', 3.01, 118.55, -.2, PI, 0); S.at('david', 3.01, 121.45, -.2, PI, 0);
// 5 cellule
shot('cell', 4, 5, { p: [160, 1.0, 6.0], l: [160, .9, -1], f: 40 }, null, { focus: [160, -1, 8] });
S.at('efraim', 4.01, 160.2, .8, 0, 0); S.pose('efraim', 4.01, 'bars', 0);
// 6 salon
shot('home', 5, 6, { p: [199.6, 1.2, 4.6], l: [199.4, .8, -2], f: 42 }, null, { focus: [200, -1, 8] });
S.at('david', 5.01, 199.2, -1.9, 0, .13); S.pose('david', 5.01, 'sit', 0);
// 7 studio
shot('studio', 6, 7, { p: [240, 1.1, 3.0], l: [240, .85, -1.5], f: 42 }, null, { focus: [240, -1, 8] });
S.at('david', 6.01, 239.8, -.9, 0, 0); S.hold('david', 6, 'guitar'); S.pose('david', 6.01, 'strum', 0);
// 8 entrepôt, plan large de nuit avec des caisses étiquetées
S.thing('c1', 'crate', 0); S.thing('c2', 'crate', 1); S.tshow('c1', 7); S.tshow('c2', 7);
S.tk('c1', 7, [-1.0, 0, -3], [0, .2, 0], 1); S.tk('c2', 7, [1.0, 0, -3], [0, -.2, 0], 1);
shot('wh2', 7, 8, { p: [0, 1.3, 3.2], l: [0, .8, -3], f: 46 }, null, { focus: [0, -2, 8] });
S.at('s1', 7.01, -.3, -1.2, 0, 0); S.pose('s1', 7.01, 'salute', 0); S.at('s2', 7.01, .6, -1.5, 0, 0);
export default ST;
