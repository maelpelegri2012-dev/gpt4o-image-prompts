// Banc d'essai : plans fixes pour vérifier visages, poses, souris, mini-village, boutique, bulles, textes
import { createStory } from '/js/storylib.js';
import { makeCast, cellPos, HERO } from '../s01/cast.js';
const S = createStory(); makeCast(S);
S.total(40);
S.env(0, 'day', 0); S.env(30, 'night', 0); S.env(34, 'rain', 0);
for (const n of Object.keys(S.ST.actors)) S.at(n, 0, 60, 60);
const faces = ['neutral', 'happy', 'laugh', 'shock', 'angry', 'sad', 'think', 'scared', 'smirk', 'sleepy', 'wow', 'tender'];
const poses = ['idle', 'shock', 'scared', 'point', 'think', 'hammer', 'scrape', 'wave', 'cheer', 'angry', 'fist', 'hips', 'crossed', 'shrug', 'laugh', 'carry', 'lantern', 'offer', 'hide', 'sleepy', 'kneel', 'kneelPlace', 'tiptoe', 'peek', 'sit'];
const hats = ['cap', 'none', 'hat', 'bonnet', 'chef'];
faces.forEach((f, i) => { S.person('f' + i, { skin: '#efbd94', shirt: ['#efe6d2', '#2e8b72', '#8a5aa0', '#f2c230'][i % 4], pants: '#34456b', hat: hats[i % 5], hatColor: '#e0582b', hair: '#4a2f1d', beard: i % 4 == 3 ? '#eee' : undefined, mustache: i % 3 == 0 ? '#4a2f1d' : undefined }, (i % 6 - 2.5) * .62, 6 - Math.floor(i / 6) * .8, 0); S.face('f' + i, 0, f); });
poses.forEach((p, i) => { S.person('p' + i, { skin: '#efbd94', shirt: ['#efe6d2', '#2e8b72', '#8a5aa0', '#f2c230', '#c93b32'][i % 5], pants: '#34456b', hat: hats[i % 5], hatColor: '#e0582b', hair: '#4a2f1d', apron: i % 2 ? '#7a5232' : undefined }, (i % 5 - 2) * 1.0, 1 + Math.floor(i / 5) * 1.05, 0); S.pose('p' + i, 0, p); S.face('p' + i, 0, faces[i % 12]); });
S.hold('p5', 0, 'trowel'); S.hold('p16', 0, 'lantern'); S.hold('p15', 0, 'brick'); S.hold('p17', 0, 'loaf');
// souris + convoi + chat
for (let i = 0; i < 4; i++) S.at('m' + i, 0, -.1 + (i % 2) * .09, 11 + Math.floor(i / 2) * .12, 0);
S.at('maman', 0, -7.9, 6.4, .3); S.at('bebe1', 0, -7.5, 6.45, -.4); S.at('bebe2', 0, -7.7, 6.6, 3.0); S.pose('maman', 0, 'up'); S.pose('bebe1', 0, 'cheer');
S.tk('c0', 0, [0, .17, 11.06], [0, 0, 0], 1); S.tshow('c0', 0);
S.at('minou', 0, -3.0, 6.4, .5); S.pose('minou', 0, 'sit');
S.show('bastien', 0); S.at('bastien', 0, -.9, -2.2, 0.15); S.hold('bastien', 0, 'trowel'); S.pose('bastien', 0, 'think'); S.face('bastien', 0, 'think');
S.shopAt(0); S.houseAppear(3, 0); S.houseAppear(4, 0); S.houseAppear(5, 0); S.houseAppear(6, 0);
S.sign(0, 'JOUR 2');
S.bubble(36, 3, 'bastien', '!'); S.bubble(36, 3, 'rose', '?'); S.text(36, 40, 'Dans cette ville…', 'intro');
// 0 : visages (gros plan rangée)
S.shot(0, 4, { id: 'faces', a: { p: [0, 1.3, 11.2], l: [0, .9, 6], f: 40 }, focus: [0, 6, 6] });
// 4 : poses
S.shot(4, 8, { id: 'poses', a: { p: [0, 5.2, 9.5], l: [0, .5, 3.2], f: 36 }, focus: [0, 3, 8] });
S.shot(8, 12, { id: 'poses2', a: { p: [0, 3.0, 6.5], l: [0, .6, 1.6], f: 30 }, focus: [0, 3, 8] });
// 12 : mini-village de jour, de face
S.shot(12, 16, { id: 'mini', a: { p: [-7.4, .55, 8.4], l: [-7.5, .15, 5.6], f: 38 }, focus: [-7.4, 5.5, 5] });
S.shot(16, 20, { id: 'mini2', a: { p: [-6.6, .35, 7.0], l: [-7.5, .12, 5.6], f: 40 }, focus: [-7.4, 5.5, 5] });
// 20 : boutique + builder
S.shot(20, 24, { id: 'shop', a: { p: [.4, .9, -2.1], l: [.2, .84, -4], f: 28 }, focus: [0, -2, 5] });
S.shot(24, 28, { id: 'convoi', a: { p: [.5, .25, 12.2], l: [0, .12, 11], f: 40 }, focus: [0, 11, 4] });
S.shot(28, 32, { id: 'nuit-mini', a: { p: [-7.4, .5, 8.2], l: [-7.5, .15, 5.6], f: 38 }, focus: [-7.4, 5.5, 5] });
S.shot(32, 36, { id: 'pluie-mini', a: { p: [-7.4, .5, 8.2], l: [-7.5, .2, 5.6], f: 38 }, focus: [-7.4, 5.5, 5] });
S.shot(36, 40, { id: 'bulles', a: { p: [-.9, 1.1, -.2], l: [-.9, 1.0, -2.2], f: 36 }, focus: [0, -2, 6] });
export default S.ST;
