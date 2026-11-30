// « Dans cette ville… plus tu doro, plus tu es riche » — histoire racontée (voix off + sous-titres dynamiques + bruitages), ≈ 61 s
import { createStory, PI, heading } from '/js/storylib.js';
import { evalTrack } from '/js/blocky.js';
import { makeCast } from './cast.js';
const S = createStory(); makeCast(S); const { ST } = S; S.useCity(); S.useVoice();
// L'histoire est ÉCRITE sur la voix de référence (Piper : build/voice_piper.json = « temps d'écriture ») ; la VIDÉO suit la voix finale
// (build/voice.json, p. ex. la voix fournie par l'utilisateur). Chaque cue() enregistre un repère [instant réel, instant d'écriture] et
// S.warp() (en fin de fichier) recale tout le reste (plans, bruitages, bulles…) sur la nouvelle voix, avec des vitesses de lecture bornées.
const getJson = async f => { try { const r = await fetch('/videos/s02/build/' + f); return r.ok ? await r.json() : null; } catch (e) { return null; } };
const VN = await getJson('voice.json'), V = (await getJson('voice_piper.json')) || VN;
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
const ANCH = [[0, 0, 30]];
const cue = (i, word, n = 0, edge = 'a') => { const key = norm(word); let c = n; for (const [k, w] of V.segs[i].words.entries()) { const q = norm(w.w); if (q === key || (key.length > 3 && q.startsWith(key))) { if (c-- === 0) { const wn = VN.segs[i].words[k]; if (wn && norm(wn.w) === q) ANCH.push([wn[edge === 'b' ? 'b' : 'a'], w[edge === 'b' ? 'b' : 'a'], 3]); return edge === 'b' ? w.b : w.a; } } } throw new Error(`mot introuvable « ${word} » (ligne ${i})`); };
const t0 = i => V.segs[i].start, t1 = i => V.segs[i].start + V.segs[i].dur;
const FAR = 80; for (const n of Object.keys(ST.actors)) S.at(n, 0, FAR, FAR);
const posOf = (n, t) => evalTrack(ST.actors[n].move, t).p;
const T = (n, off) => (u, t) => { const p = posOf(n, t); return [p[0] + off[0], p[1] + off[1], p[2] + off[2]]; };
const R0 = [0, 0, 0], lerp = (a, b, u) => a + (b - a) * u, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = u => u * u * (3 - 2 * u);
const shot = (id, a0, a1, a, b, o = {}) => S.shot(a0, a1, { id, a, b, ...o });
const TK = (name, t, p, r = R0, s = 1) => ST.things[name].keys.push({ t, p, r, s, ease: 'lin' });
const arc = (name, a0, a1, p0, p1, h = 1.2, spin = 6, sc = 1) => { S.tshow(name, a0); for (let t = a0; t <= a1 + 1e-6; t += .1) { const u = (t - a0) / (a1 - a0); TK(name, t, [lerp(p0[0], p1[0], u), lerp(p0[1], p1[1], u) + h * 4 * u * (1 - u), lerp(p0[2], p1[2], u)], [0, spin * (t - a0), 0], sc * (u > .85 ? (1 - u) / .15 : (u < .08 ? u / .08 : 1))); } S.thide(name, a1 + .05); };
const HZ = 1.6, BY = 1.68, SB = [-2.75, HZ], LB = [2.75, HZ];                 // balcons de Sacha (gauche) et de Léa (droite)
S.total(VN.total);

// ================= ambiance : heure du jour, météo, lumières des fenêtres =================
S.env(0, 'dusk', 0); S.env(3.7, 'night', 1.4); S.env(20.5, 'dawn', .8); S.env(21.5, 'day', .8); S.env(22.6, 'dusk', .8); S.env(23.6, 'night', .8);
S.env(27.8, 'morning', .5); S.env(33.4, 'rain', .9); S.env(46.2, 'night', 2.0); S.env(50.8, 'morning', .6); S.env(54.6, 'dawn', 1.4);
S.bed(0, V.total, 'wind', .35); S.bed(3.8, 27.8, 'crickets', .55); S.bed(27.8, 33.6, 'birds', .65); S.bed(33.4, 46.6, 'rain', 1.0); S.bed(46.8, 51.0, 'crickets', .4); S.bed(50.8, V.total, 'birds', .7);
S.litDefault('sacha', 0); S.lit('sacha', 46.4, 1);
[['R2', 20.6, 0], ['R2', 21.2, 1], ['R3', 22.8, 0], ['R3', 23.7, 1], ['L2', 20.9, 0], ['L2', 23.9, 1], ['L3', 21.4, 0], ['L3', 22.9, 1]].forEach(([id, t, v]) => S.lit(id, t, v));

// ================= A — « Dans cette ville… plus tu doro, plus tu es riche » (0 → 3.85) =================
shot('hook', 0, 3.85, { p: [0, 13, 17], l: [0, 1.4, -8], f: 46 }, { p: [0, 4.2, 9.5], l: [0, 2.0, -9], f: 42 }, { shake: .002, focus: [0, -4, 24] });
S.text(.45, 3.9, 'Dans cette ville…', 'intro', { y: 520, size: 88, cps: 23 });   // frappe calée sur « Dans cette ville » (voix fournie : 0,45 → 1,25 s)
S.text(cue(0, 'plus', 0), 3.95, 'PLUS TU *DORO*,\nPLUS TU ES *RICHE*', 'card', { y: 790, size: 100 });
S.fx(cue(0, 'plus', 0) - .05, 4.1, 'coinrain', { n: 34 });
S.sfx(cue(0, 'doro'), 'coins', { v: .8 }); S.sfx(cue(0, 'riche'), 'ding', { v: .6 }); S.sfx(.4, 'whoosh', { v: .5 });

// ================= B/C — la banque : une nuit vaut plus qu'un salaire ; on compte les doro (3.85 → 9.8) =================
const SC = [1.0, .82, -14.05], SS = 1.15, TILT0 = cue(1, 'nuit');
const tilt = t => -.3 * sm(clamp((t - TILT0 - .2) / .75)) + (t > TILT0 + .95 ? Math.sin((t - TILT0 - .95) * 13) * Math.exp(-(t - TILT0 - .95) * 3.4) * .06 : 0);
const plate = (side, th) => [SC[0] + SS * side * .45 * Math.cos(th), SC[1] + SS * (.66 + side * .45 * Math.sin(th) - .35 + .035), SC[2]];
S.tshow('scale', 3.7); S.tshow('big', 3.7); ['n3', 'n4', 'n5'].forEach(n => S.tshow(n, 3.7));
for (let t = 3.7; t <= 9.85; t += .05) {
  const th = tilt(t), pr = plate(1, th), pl = plate(-1, th); TK('scale', t, SC, [0, 0, th], SS); TK('big', t, [pr[0], pr[1] + .3, pr[2]], [0, 0, 0], 1);
  ['n3', 'n4', 'n5'].forEach((n, i) => TK(n, t, [pl[0] + (i - 1) * .02, pl[1] + .035 * (i + 1), pl[2]], [0, .3 * i, 0], 1));
}
S.hide('banquier', 9.85); S.thide('scale', 9.9); S.thide('big', 9.9); ['n3', 'n4', 'n5'].forEach(n => S.thide(n, 9.9));
S.bankLight(3.7, 10.0); S.bankLight(39.6, 44.25, [2.55, 1.5, 1.75], 6);
S.at('banquier', 3.7, .05, -14.55, 0, .25); S.pose('banquier', 3.7, 'crossed'); S.face('banquier', 3.7, 'smirk'); S.pose('banquier', t0(2), 'hips', .3);
shot('banque1', 3.85, 6.5, { p: [1.05, 1.45, -9.8], l: [1.1, 1.2, -14.05], f: 40 }, { p: [1.05, 1.42, -10.6], l: [1.1, 1.22, -14.05], f: 36 }, { shake: .003, focus: [0, -13, 8] });
S.sfx(TILT0 + .55, 'scale_tip', { v: .8 }); S.sfx(TILT0 + 1.0, 'coin', { v: .7 });
// billets balayés, pièces empilées
const NOTES = [[-.4, .845, -14.0], [-.28, .865, -14.1], [-.5, .865, -13.95]];
['n0', 'n1', 'n2'].forEach((n, i) => { S.tshow(n, 6.7 + i * .05); TK(n, 6.7 + i * .05, NOTES[i], [0, .4 * i, 0], 1); TK(n, cue(2, 'billets') + .02, NOTES[i], [0, .4 * i, 0], 1); S.thide(n, cue(2, 'billets') + 1.0); const a0 = cue(2, 'billets') + .02; for (let t = a0; t <= a0 + .85; t += .1) { const u = (t - a0) / .85; TK(n, t, [lerp(NOTES[i][0], -3.4 - i * .4, u), lerp(NOTES[i][1], 2.6 + i * .3, u) + 1.1 * 4 * u * (1 - u), lerp(NOTES[i][2], -10.5, u)], [u * 6, u * 9 + i, u * 5], u > .8 ? (1 - u) / .2 : 1); } });
S.pose('banquier', cue(2, 'billets') - .15, 'scrape', .15); S.pose('banquier', cue(2, 'billets') + .75, 'hips', .25); S.face('banquier', cue(2, 'billets'), 'angry'); S.face('banquier', cue(2, 'doro'), 'happy'); S.pose('banquier', cue(2, 'doro') - .1, 'point', .2);
S.sfx(cue(2, 'billets') - .05, 'paper_flutter', { v: .8 }); S.sfx(cue(2, 'billets') - .1, 'whoosh', { v: .6 });
for (let i = 0; i < 5; i++) { const a = cue(2, 'doro') + i * .1; S.tshow('k' + i, a); TK('k' + i, a - .001, [.2, .82 + .05 * i, -14.0], [-PI / 2, 0, 0], .01); TK('k' + i, a + .15, [.2, .82 + .05 * i + .03, -14.0], [-PI / 2, 0, 0], 1); TK('k' + i, V.total, [.2, .82 + .05 * i + .03, -14.0], [-PI / 2, 0, 0], 1); S.thide('k' + i, 9.9); S.sfx(a, 'coin', { v: .6 }); }
S.sfx(cue(2, 'doro') + .45, 'cha_ching', { v: .8 });
shot('banque2', 6.5, 9.8, { p: [.35, 1.5, -10.4], l: [.35, 1.2, -14.2], f: 46 }, { p: [.4, 1.45, -11.2], l: [.4, 1.22, -14.2], f: 42 }, { shake: .003, focus: [0, -13, 8] });

// ================= D — la rue, les pièces s'envolent des fenêtres (9.8 → 12.5) =================
const WIN = [[-3.0, 2.4, 4.3], [3.0, 2.4, 6.5], [-3.0, .95, -1.1], [3.0, .95, -3.3], [-3.0, 2.4, -3.3], [3.0, 2.4, .5], [-3.0, .95, -7.1], [3.0, 2.4, -6.9], [-3.0, 2.4, 2.7], [3.0, .95, -10.9], [3.0, 2.4, 3.7], [-3.0, .95, 5.9]];
WIN.forEach((w, i) => { const a = 10.0 + i * .17; arc('c' + i, a, a + 2.2, w, [w[0] * .1, 6.8, w[2] - 7], 1.4, 7 + i); S.sfx(a, 'coin', { v: .45 + (i % 3) * .1, at: w }); });
S.hud(10.15, 'UN HABITANT', 120, 120, { dur: .1 }); S.hud(cue(3, 'grossit') - .2, 'UN HABITANT', 120, 980, { dur: 1.0, flash: true, gain: '+860' }); S.hudHide(12.55);
S.sfx(cue(3, 'grossit') + .1, 'cha_ching', { v: .6 });
shot('rue', 9.8, 12.5, { p: [0, 1.6, 11], l: [0, 2.4, -4], f: 46 }, { p: [0, 1.85, 8.6], l: [0, 3.0, -5], f: 44 }, { shake: .003, focus: [0, -2, 22] });

// ================= E — « personne ne dort seul » : couples dans la rue et aux fenêtres (12.5 → 17.7) =================
const COUPLES = [['marc', 'julie', -1.3, 12.5], ['omar', 'nina', .85, 13.3], ['paul', 'zoe', -.2, 14.1]];
COUPLES.forEach(([a, b, x, ts], i) => { [[a, -.22], [b, .22]].forEach(([n, dx], j) => { S.at(n, ts - .02, x + dx, -3.2, 0, 0); S.go(n, ts, [[x + dx, 4.2]], { v: 1.35 + i * .05 }); S.face(n, ts, 'happy'); S.hide(n, 17.5); }); S.bubble(ts + 1.3, 1.2, b, 'heart'); S.sfx(ts + 1.3, 'heart', { v: .4 }); });
shot('couples', 12.5, 14.8, { p: [.2, 1.15, 7.4], l: [0, .95, 0], f: 42 }, { p: [.1, 1.2, 7.0], l: [0, .95, 0], f: 40 }, { shake: .004, focus: [0, 1, 12] });
const dort = cue(4, 'dort');
shot('fenetres', 14.8, 17.7, { p: [0, 1.4, 6.6], l: [-3, 2.4, 1], f: 44 }, { p: [0, 3.2, 5.8], l: [3, 2.8, -2], f: 44 }, { shake: .003, focus: [0, -1, 14] });
S.fx(cue(4, 'pauvre') - .1, cue(4, 'longtemps') + .5, 'coinrain', { n: 18 }); S.sfx(cue(4, 'pauvre'), 'sparkle', { v: .5 });

// ================= F/G/H — Sacha, seul sur son balcon (17.7 → 28) =================
S.at('sacha', 17.65, SB[0], SB[1], PI / 2, BY); S.pose('sacha', 17.65, 'shrug'); S.face('sacha', 17.65, 'sad'); S.pose('sacha', cue(5, 'galerait') + .2, 'lean', .5);
shot('sacha', 17.7, 20.15, { p: [-.6, 2.4, 4.6], l: [-2.85, 2.25, 1.6], f: 36 }, { p: [-1.0, 2.3, 3.9], l: [-2.85, 2.3, 1.6], f: 31 }, { shake: .004, focus: [-2, 2, 8] });
S.hud(18.0, 'SACHA', 0, 0, { dur: .1 }); S.bubble(cue(5, 'galerait') + .2, 1.2, 'sacha', 'sweat'); S.sfx(cue(5, 'galerait'), 'sting2', { v: .45 });
S.hud(cue(6, 'voisins') - .3, 'VOISINS', 300, 300, { dur: .1, slot: 1 }); S.hud(cue(6, 'senrichir') - .1, 'VOISINS', 300, 2600, { dur: 2.8, slot: 1, flash: true });
shot('voisins1', 20.15, 21.7, { p: [-2.1, 2.7, 1.6], l: [3.1, 2.45, 0.4], f: 44 }, { p: [-2.1, 2.7, 1.6], l: [3.1, 2.45, -.4], f: 44 }, { shake: .003, focus: [0, 0, 12] });
shot('voisins_face', 21.7, 22.5, { p: [-1.25, 2.7, 2.1], l: [-2.75, 2.6, 1.6], f: 28 }, null, { shake: .003, focus: [-2, 2, 8] });
shot('voisins2', 22.5, 24.85, { p: [-2.1, 2.7, 1.6], l: [3.1, 2.45, -.4], f: 44 }, { p: [-2.1, 2.7, 1.6], l: [3.1, 2.45, 1.0], f: 44 }, { shake: .003, focus: [0, 0, 12] });
S.sfx(20.55, 'whirr', { v: .6 }); S.sfx(22.6, 'whirr', { v: .6 });
[[3.0, 2.4, -1.1], [3.0, .95, -3.3], [3.0, 2.4, .5], [3.0, .95, 2.7], [3.0, 2.4, -3.3], [3.0, .95, -1.1], [3.0, 2.4, 2.7]].forEach((w, i) => { const a = 20.5 + i * .6; arc('c' + (12 + i), a, a + 1.9, w, [0, 6.4, w[2] - 6], 1.2, 6 + i, 1); S.sfx(a, 'coin', { v: .4, at: w }); });
S.hud(cue(7, 'vide') - 1.2, 'SACHA', 0, 0, { dur: .1, flash: true }); S.hudHide(28.0);
shot('vide', 24.85, 28.0, { p: [-1.45, 2.65, 3.0], l: [-2.75, 2.55, 1.6], f: 30 }, { p: [-1.6, 2.65, 2.7], l: [-2.75, 2.55, 1.6], f: 26 }, { shake: .003, focus: [-2.5, 1.6, 6] });
S.bubble(cue(7, 'desesperement') + .1, 1.4, 'sacha', 'sweat'); S.sfx(cue(7, 'desesperement'), 'gasp_wind', { v: .5 });

// ================= I — Léa emménage juste en face (28 → 31.25) =================
S.pose('sacha', 27.9, 'lean', 0); S.face('sacha', 27.9, 'sleepy');
const LEA_DOOR = [2.85, 1.55];
S.at('lea', 28.95, 1.5, 4.4, 0, 0); S.hold('lea', 28.9, 'box'); S.pose('lea', 28.9, 'carry', 0); S.face('lea', 28.9, 'neutral');
const leaArr = S.go('lea', 29.0, [[2.8, 1.7]], { v: 1.55, turn: .15 }); S.face('lea', cue(8, 'face') + .1, 'smirk'); S.hide('lea', leaArr + .3); S.sfx(29.3, 'box_drop', { at: [2, .2, 5.4], v: .6 });
shot('matin', 28.0, 29.0, { p: [-.9, 2.5, 4.6], l: [-2.8, 2.2, 1.6], f: 36 }, null, { shake: .004, focus: [-1, 1, 8] });
shot('lea_arrive', 29.0, 30.1, { p: [-.6, 1.15, 6.6], l: [2.0, .85, 3.4], f: 44 }, { p: [-.3, 1.2, 5.6], l: [2.3, .9, 2.8], f: 42 }, { shake: .004, focus: [1.5, 3, 8] });
S.face('sacha', cue(8, 'face') - .15, 'wow'); S.bubble(cue(8, 'face') - .1, .9, 'sacha', '!'); S.face('sacha', cue(8, 'face') + .6, 'shy'); S.bubble(cue(8, 'face') + .6, 1.0, 'sacha', 'heart');
shot('sacha_voit', 30.1, 31.25, { p: [-1.0, 2.6, 3.2], l: [-2.8, 2.5, 1.6], f: 32 }, null, { shake: .004, focus: [-2, 2, 8] });

// ================= J — un regard, un sourire en coin, une porte entrouverte un soir d'orage (31.25 → 36) =================
S.show('lea', 31.4); S.at('lea', 31.4, LB[0], LB[1], -PI / 2, BY); S.hold('lea', 31.4, null); S.pose('lea', 31.4, 'lean'); S.face('lea', 31.4, 'neutral'); S.face('lea', cue(9, 'sourire'), 'smirk'); S.hide('lea', 33.6);
shot('regard1', 31.25, 32.5, { p: [-1.6, 2.6, 2.7], l: [-2.75, 2.6, 1.6], f: 28 }, null, { shake: .003, focus: [-2, 2, 8] });
shot('regard2', 32.5, 33.65, { p: [.5, 2.65, 2.2], l: [2.8, 2.6, 1.6], f: 27 }, null, { shake: .003, focus: [2, 2, 8] });
S.face('sacha', 31.3, 'shy'); S.sfx(cue(9, 'regard'), 'heartbeat', { v: .6 }); S.sfx(cue(9, 'sourire') + .2, 'sparkle', { v: .4 });
S.sfx(33.55, 'thunder', { v: .6 }); S.flash(33.6, .5);
S.at('sacha', 33.6, -2.45, HZ, PI / 2, 0); S.pose('sacha', 33.6, 'idle', 0); S.face('sacha', 33.6, 'shy'); S.hold('sacha', 33.6, null);
const sachaArr = S.go('sacha', 33.7, [[2.0, HZ]], { v: 1.25, turn: .1 });
S.doorAngle(33.0, 0); S.doorAngle(cue(9, 'entrouverte') + .1, .55); S.sfx(cue(9, 'entrouverte'), 'door_creak', { v: .8, at: [3.0, 1, 1.6] }); S.flash(cue(9, 'dorage') + .05, .85); S.sfx(cue(9, 'dorage'), 'thunder', { v: 1.0 });
shot('orage', 33.65, 36.0, { p: [-1.0, .95, 5.4], l: [2.9, .95, 1.8], f: 40 }, { p: [-.6, .9, 4.6], l: [2.9, 1.0, 1.7], f: 38 }, { shake: .005, focus: [1, 1.6, 9] });

// ================= K — la carte bancaire vibre (36 → 39.7) =================
const vibre = cue(10, 'vibre'); S.hold('sacha', 36.0, 'card'); S.pose('sacha', 36.0, 'lantern', .3); S.buzz(vibre, vibre + 1.1); S.face('sacha', vibre, 'wow'); S.face('sacha', vibre + 1.2, 'love');
S.sfx(vibre, 'card_buzz', { v: .9, at: 'sacha' }); S.sfx(vibre + .35, 'ding', { v: .7 }); S.sfx(vibre + .5, 'coins', { v: .7 });
S.hud(36.2, 'SACHA', 0, 0, { dur: .1 }); S.hud(vibre + .05, 'SACHA', 0, 1, { dur: .5, flash: true, gain: '+1' }); S.bubble(vibre + .3, 1.2, 'sacha', 'coin');
shot('carte1', 36.0, 37.4, { p: [.4, 1.15, -.7], l: [1.5, .95, 1.6], f: 40 }, null, { shake: .004, focus: [2, 1, 6] });
shot('carte2', 37.4, 39.7, { p: [1.5, 1.05, -.4], l: [2.2, .92, 1.5], f: 28 }, { p: [1.6, 1.05, -.2], l: [2.2, .92, 1.5], f: 25 }, { shake: .003, focus: [2, 1, 5] });

// ================= L — « tu comptes rester pauvre encore longtemps ? » (39.7 → 44.2) =================
S.doorAngle(39.3, .55); S.doorAngle(39.9, 1.35);
S.show('lea', 39.7); S.at('lea', 39.7, 2.92, HZ, -PI / 2, .07); S.hold('lea', 39.7, null); S.pose('lea', 39.7, 'hips'); S.face('lea', 39.7, 'smirk'); S.pose('lea', cue(11, 'soufflé'), 'lean', .4); S.face('lea', cue(11, 'longtemps'), 'wink');
S.pose('sacha', 39.7, 'idle', .3); S.hold('sacha', 39.7, null); S.face('sacha', 39.8, 'love'); S.face('sacha', cue(11, 'comptes'), 'shy'); S.bubble(cue(11, 'pauvre'), 1.2, 'sacha', 'sweat'); S.bubble(cue(11, 'longtemps') + .3, 1.3, 'sacha', 'heart');
S.sfx(cue(11, 'comptes'), 'heartbeat', { v: .8 }); S.sfx(cue(11, 'longtemps') + .2, 'swoon', { v: .6 }); S.flash(42.1, .5); S.sfx(42.0, 'thunder', { v: .5 });
shot('lea_porte', 39.7, 41.7, { p: [1.0, 1.1, 2.9], l: [2.9, 1.05, 1.6], f: 34 }, { p: [1.2, 1.1, 2.6], l: [2.9, 1.08, 1.6], f: 30 }, { shake: .003, focus: [2, 1, 6] });
shot('sacha_rougit', 41.7, 44.2, { p: [3.0, 1.1, 2.0], l: [1.9, 1.0, 1.6], f: 36 }, { p: [3.0, 1.08, 1.9], l: [1.9, 1.0, 1.6], f: 31 }, { shake: .003, focus: [2, 1, 6] });

// ================= M — cette nuit-là : la porte se ferme, les fenêtres s'allument (44.2 → 47.2) =================
S.pose('lea', 44.3, 'hips', .3); S.face('lea', 44.3, 'tender'); S.hide('lea', 44.95); S.hide('sacha', 44.8); S.doorAngle(44.3, 1.35); S.doorAngle(44.95, 0);
S.sfx(44.9, 'door_close', { v: .9, at: [3.0, 1, 1.6] }); S.sfx(45.15, 'lamp_click', { v: .6 }); S.sfx(46.3, 'lamp_click', { v: .6 }); S.sfx(46.5, 'sparkle', { v: .6 }); S.flash(45.2, .4);
S.hud(45.5, 'SACHA', 1, 1, { dur: .1 }); S.hud(46.6, 'SACHA', 1, 8, { dur: 1.0, flash: true, gain: '+7' }); S.sfx(46.7, 'coins', { v: .6 });
shot('porte_ferme', 44.2, 47.25, { p: [-.4, 1.5, 2.0], l: [3.0, 1.2, 1.6], f: 44 }, { p: [-.4, 3.0, 2.2], l: [3.0, 2.7, 1.6], f: 44 }, { shake: .003, focus: [1, 1.6, 8] });

// ================= N — la richesse ne se gagne jamais seul (47.25 → 50.9) =================
[[-3.0, 2.4, 1.0], [3.0, 2.4, 1.6], [-3.0, .95, 2.2], [3.0, .95, 1.0], [-3.0, 2.4, 2.2], [3.0, 2.4, 2.2], [-3.0, 2.4, 0.4], [3.0, .95, 2.2]].forEach((w, i) => { const a = cue(13, 'dans') + .1 + i * .32; arc('c' + (20 + i), a, a + 2.4, w, [w[0] * .05, 7.5, w[2] - 8], 1.6, 6 + i); S.sfx(a, 'coin', { v: .5, at: w }); });
S.hud(cue(13, 'richesse') - .2, 'SACHA', 8, 8, { dur: .1 }); S.hud(cue(13, 'jamais') - .1, 'SACHA', 8, 480, { dur: 1.3, flash: true, gain: '+472' }); S.sfx(cue(13, 'jamais') + .2, 'cha_ching', { v: .8 }); S.sfx(cue(13, 'seul'), 'coins', { v: .7 });
shot('ville_nuit', 47.25, 50.9, { p: [0, 3.2, 9.5], l: [0, 1.8, -1], f: 44 }, { p: [0, 10.5, 14.5], l: [0, 1.5, -3], f: 46 }, { shake: .002, focus: [0, -1, 20] }); S.hudHide(50.95);

// ================= O — le lendemain matin, il souriait… pour deux raisons (50.9 → 54.7) =================
S.show('sacha', 50.85); S.at('sacha', 50.85, SB[0], SB[1], PI / 2, BY); S.hold('sacha', 50.85, 'card'); S.pose('sacha', 50.85, 'lantern', 0); S.face('sacha', 50.85, 'happy'); S.face('sacha', cue(14, 'deux'), 'love');
S.hud(51.0, 'SACHA', 480, 480, { dur: .1 }); S.bubble(cue(14, 'deux') + .1, 1.0, 'sacha', 'coin'); S.bubble(cue(14, 'raisons') - .1, 1.4, 'sacha', 'heart'); S.sfx(cue(14, 'deux') + .1, 'ding', { v: .6 }); S.sfx(cue(14, 'raisons'), 'heart', { v: .7 });
S.show('lea', 52.9); S.at('lea', 52.95, LB[0], LB[1], -PI / 2, BY); S.hold('lea', 52.9, null); S.pose('lea', 52.9, 'wave', 0); S.face('lea', 52.9, 'wink'); S.bubble(53.7, 1.4, 'lea', 'heart');
shot('matin_sacha', 50.9, 52.95, { p: [-1.0, 2.5, 3.4], l: [-2.8, 2.5, 1.6], f: 30 }, null, { shake: .004, focus: [-2, 2, 8] });
shot('lea_salue', 52.95, 54.7, { p: [.8, 2.7, 3.5], l: [2.8, 2.55, 1.6], f: 34 }, { p: [.9, 2.7, 3.3], l: [2.8, 2.55, 1.6], f: 31 }, { shake: .003, focus: [2, 1.5, 10] });
S.sfx(53.0, 'sparkle', { v: .5 }); S.fx(53.0, 54.7, 'coinrain', { n: 14 });

// ================= P — tu doro, ou tu restes fauché ? (54.7 → fin) =================
S.pose('sacha', 55.0, 'cheer', .3); S.pose('lea', 55.0, 'wave', .2);
S.text(cue(15, 'tu', 0) + .05, V.total - .45, 'TU *DORO*,\nOU TU RESTES\n*FAUCHÉ* ?', 'card', { y: 700, size: 104 }); S.fx(cue(15, 'doro') - .1, V.total - .6, 'coinrain', { n: 30 });
S.sfx(cue(15, 'doro'), 'coins', { v: .8 }); S.sfx(cue(15, 'fauche'), 'sting2', { v: .45 });
shot('final', 54.7, V.total, { p: [.9, 2.7, 3.3], l: [2.8, 2.55, 1.6], f: 31 }, { p: [0, 9.5, 20], l: [0, 1.4, -2], f: 50 }, { shake: .002, focus: [0, 0, 24] });
S.fade(V.total - 1.2, V.total, 0, 1);

// ================= recalage sur la voix finale =================
if (VN !== V) {
  V.segs.forEach((s, i) => { if (VN.segs[i].words.length !== s.words.length) throw new Error('lignes de voix différentes : ' + i); ANCH.push([VN.segs[i].words[0].a, s.words[0].a, 1]); });
  ANCH.push([VN.total, V.total, 30]); S.warp(ANCH, { lo: .8, hi: 1.3 });   // vitesse de lecture de l'histoire bornée à 0,8×–1,3×
}
export default ST;
