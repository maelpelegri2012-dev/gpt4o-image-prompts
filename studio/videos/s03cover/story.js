// couverture sans texte ni sous-titres : plan resserré sur Efraim (plan ajouté après la fin du film)
import ST from '../s03/story.js';
ST.voice = false; ST.texts = []; ST.bubbles = []; ST.hud = []; ST.fades = []; ST.fx = []; ST.flashes = []; ST.total = 200;
ST.shots.push({ t0: 100, t1: 200, id: 'cover', a: { p: [39.9, 1.5, 1.0], l: [39.9, 1.0, -2.1], f: 31 }, shake: 0, focus: [40, -1.5, 8] });
ST.env.push({ t: 99.9, e: 'noirsoft', bl: .01 });
const mv = (n, x, z, ry, y = 0) => { const a = ST.actors[n]; a.move.push({ t: 99.99, p: a.move[a.move.length - 1].p, ry: a.move[a.move.length - 1].ry, walk: false }, { t: 100, p: [x, y, z], ry, walk: false }); };
mv('efraim', 39.7, -2.1, 0, .05); ST.actors.efraim.vis.push({ t: 100, v: true }); ST.actors.efraim.pose.push({ t: 100, n: 'sitType', bl: 0 }); ST.actors.efraim.face.push({ t: 100, f: 'smirk' }); ST.actors.efraim.hold.push({ t: 100, h: null });
for (const n of ['david', 'judge', 'buyer', 'dealer', 's1', 's2', 's3', 'w1', 'w2', 'w3']) ST.actors[n].vis.push({ t: 99.99, v: false });
for (const k of Object.keys(ST.things)) ST.things[k].vis.push({ t: 99.99, v: false });
export default ST;
