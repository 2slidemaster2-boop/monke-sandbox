/* The three places for "Catch the Mods", as plain solid shapes: catch.js draws exactly these. All in metres from CENTRE, the ground is at 0 and the lava far below. */
import { Vector3, Quaternion } from '../cubes/three.module.min.js';
import { World, box } from './loco.js?v=11';

const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z), UP = V(0, 1, 0), ring = (n, f) => Array.from({ length: n }, (_, i) => f(i, i / n * Math.PI * 2)), T8 = Math.tan(Math.PI / 8);
export const CENTRE = V(0, 100, 0), LAVA = -8, SPOTS = 16;
// x y z: the middle, w h d: half the size, a: turned round the middle of the map
const put = (x, y, z, w, h, d, a = 0, look = 'stone') => Object.assign(box(V(x, y, z).applyAxisAngle(UP, a).add(CENTRE), V(w, h, d), new Quaternion().setFromAxisAngle(UP, a)), { look });
// a floor with eight sides: top at y, r from its middle to a side, with a hole of that kind or not. Solid as boxes that overlap, so it is drawn as one piece instead
const floor = (x, y, z, r, thick, look = 'stone', hole = 0) => ({ x, y, z, r, thick, look, hole });
const solids = f => ring(hole8(f), (i, a) => { a = i * Math.PI / 4; const d = (f.r - f.hole) / 2, q = new Quaternion().setFromAxisAngle(UP, a); return Object.assign(box(V(0, 0, f.hole ? f.r - d : 0).applyAxisAngle(UP, a).add(V(f.x, f.y - f.thick / 2, f.z)).add(CENTRE), V(f.r * T8, f.thick / 2, f.hole ? d : f.r), q), { look: 'floor' }); }), hole8 = f => f.hole ? 8 : 4;
const pad = (x, z, a) => ({ x, z, a }), circle = r => ring(SPOTS, (i, a) => pad(Math.sin(a) * r, Math.cos(a) * r, a)); // where somebody starts, looking at the middle
const around = (near, far) => rnd => { const a = rnd() * Math.PI * 2, r = near + rnd() * (far - near); return [Math.sin(a) * r, Math.cos(a) * r]; };

/* cover: a pyramid behind tall walls with a way in on each side */
const TIERS = [[3.4, 0.5], [2.4, 1], [1.3, 1.5]], WALL = { at: 5, tall: 3.5, gap: 1.3, thick: 0.25 }, side = (WALL.at + WALL.thick - WALL.gap) / 2; // TIERS: half as wide, how high
const pyramid = { name: 'PYRAMID', sky: ['#1a1230', '#5a2338', '#f0742a'], tint: '#ffffff', sign: 5.1, menus: [1.5, 1], floors: [floor(0, 0, 0, 14, 1.2)], legs: ring(4, (i, a) => [Math.sin(a + 0.785) * 7, Math.cos(a + 0.785) * 7]), spots: circle(11.5), drop: around(8, 10.3),
  parts: [...TIERS.map(([w, h]) => put(0, h / 2, 0, w, h / 2, w)), ...ring(4, (i, a) => [-1, 1].map(s => put(s * (WALL.gap + side), WALL.tall / 2, WALL.at, side, WALL.tall / 2, WALL.thick, a, 'wood'))).flat()] };

/* gaps: four islands, with a broken bridge from each to the middle and stepping stones from one to the next */
const FAR = 12, HALF = 0.7, isle = a => V(Math.sin(a) * FAR, 0, Math.cos(a) * FAR);
const bridges = { name: 'BROKEN BRIDGES', sky: ['#04141f', '#0b3f4c', '#2f9a8a'], tint: '#bcd8e6', sign: 4.5, menus: [0, 0], legs: [[0, 0], ...ring(4, (i, a) => [isle(a).x, isle(a).z])],
  floors: [floor(0, 0, 0, 3.6, 0.8), ...ring(4, (i, a) => floor(isle(a).x, 0, isle(a).z, 4, 0.8, 'metal')), ...ring(4, (i, a) => { const from = isle(a), way = isle(a + Math.PI / 2).sub(from), long = way.length(), gap = (long - 8 - 4.4) / 3; return [0, 1].map(k => way.clone().multiplyScalar((4 + gap + 1.1 + k * (gap + 2.2)) / long).add(from)).map(p => floor(p.x, 0.3, p.z, 1.1, 0.5)); }).flat()],
  parts: ring(4, (i, a) => [4.3, 7.3].map(z => put(0, -0.1, z, HALF, 0.1, 0.9, a, 'wood'))).flat(), // 1.2 m is missing in the middle of each bridge
  spots: ring(SPOTS, i => { const a = (i >> 2) * Math.PI / 2, p = V([-2.4, -0.8, 0.8, 2.4][i & 3], 0, FAR + 2).applyAxisAngle(UP, a); return pad(p.x, p.z, a); }),
  drop: rnd => { const a = Math.floor(rnd() * 4) * Math.PI / 2, p = V((rnd() - 0.5) * 4, 0, FAR - 1.8 + rnd() * 2).applyAxisAngle(UP, a); return [p.x, p.z]; } };

/* height: the menus are on top of a tower in the middle of a ring, with three winding stairs over the lava */
const TOP = 4.4, STAIRS = 3, STEPS = 7, step = (s, k) => { const a = s / STAIRS * Math.PI * 2 + k * 0.26, h = k * 0.6, r = 8 - k * 0.6, half = k < 3 ? h / 2 : 0.28; return put(0, h - half, r, 0.8, half, 0.75, a, 'wood'); }; // thick, so a hand does not slip under the next one and hold on, and the lowest two go down to the ground, so nobody gets caught under them
const tower = { name: 'SKY TOWER', sky: ['#05040f', '#2a1550', '#c04a8a'], tint: '#cdb8ee', sign: TOP + 2.6, menus: [TOP, TOP], legs: ring(8, (i, a) => [Math.sin(a) * 9.5, Math.cos(a) * 9.5]), floors: [floor(0, 0, 0, 13, 1, 'stone', 5.5), floor(0, TOP, 0, 3.2, 0.3, 'metal')], spots: circle(11.5), drop: around(9.1, 10.3),
  parts: [put(0, (TOP - 0.3 - 10) / 2, 0, 0.9, (TOP - 0.3 + 10) / 2, 0.9), ...ring(STAIRS, s => ring(STEPS, k => step(s, k + 1))).flat()] };

export const maps = [pyramid, bridges, tower];
for (const m of maps) m.solids = [...m.floors.flatMap(solids), ...m.parts, ...m.spots.map(p => Object.assign(put(p.x, 0.125, p.z, 0.5, 0.125, 0.5), { look: 'metal', q: new Quaternion().setFromAxisAngle(UP, p.a) }))];
export const spot = (map, i) => { const p = maps[map].spots[i]; return { p: V(p.x, 0.8, p.z).add(CENTRE), yaw: p.a }; };
export const menuAt = (map, i) => { const a = (i < 5 ? i / 5 : (i - 5) / 11) * Math.PI * 2, r = i < 5 ? 0.8 : 1.85; return V(Math.sin(a) * r, maps[map].menus[+(i >= 5)] + 0.12, Math.cos(a) * r).add(CENTRE); };
export const nextMap = (last, rnd = Math.random) => { const all = [0, 1, 2].filter(i => i !== last); return all[Math.floor(rnd() * all.length)]; }; // never the same one twice in a row
export class ArenaWorld extends World { constructor(map) { super(maps[map].solids); } open() { return true; } depth() { return 0; } } // no ground under it, and no water
