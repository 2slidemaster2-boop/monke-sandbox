/* The map as plain solid shapes. index.html draws exactly these, so what you see is what you can grab. */
import { Vector3, Quaternion, Euler, Matrix4 } from '../cubes/three.module.min.js';
import { ball, capsule, box, distance } from './loco.js?v=10';

const V = (x, y, z) => new Vector3(x, y, z);
let seed = 4242; const rnd = (a = 0, b = 1) => a + (b - a) * ((seed = seed * 16807 % 2147483647) / 2147483647);
export const EDGE = 44, SPAWN = V(0, 1.2, 5);
export const shapes = [], branches = [], leaves = [], tufts = [];   // leaves and grass are only for looks
const add = (look, s) => (shapes.push(Object.assign(s, { look })), s);

const hills = [[-22, 18, 1.8, 17], [20, 24, 2.4, 20], [27, -14, 1.5, 15], [-26, -16, 2.6, 21], [2, -30, 1.7, 18]]
  .map(([x, z, h, r]) => Object.assign(add('hill', ball(V(x, h - r, z), r)), { above: true })); // above: the hidden rest of the ball is not in the cave
export const ground = (x, z) => Math.max(0, ...hills.map(h => {
  const k = h.r ** 2 - (x - h.p.x) ** 2 - (z - h.p.z) ** 2; return k > 0 ? h.p.y + Math.sqrt(k) : 0; }));

const trees = [], buds = [];
const room = (x, z, r) => Math.hypot(x, z) > 9 + r && Math.hypot(x, z) < EDGE - 5 && trees.every(t => Math.hypot(x - t.x, z - t.z) > r + t.r + 2.2);
function tree(x, z, r, h, count) {
  const y = ground(x, z), base = V(x, y - 1, z), top = V(x + rnd(-0.07, 0.07) * h, y + h, z + rnd(-0.07, 0.07) * h), t = { x, z, y, r, h };
  t.at = k => V(x, y, z).lerp(top, k / h); trees.push(t); t.trunk = add('bark', capsule(base, top, r));
  for (let i = 0, a = rnd(0, 6); i < 4; i++, a += 1.57) // roots
    add('bark', capsule(V(x + Math.cos(a) * r * 0.5, y + r * 1.5, z + Math.sin(a) * r * 0.5), V(x + Math.cos(a) * r * 2.3, y - 0.05, z + Math.sin(a) * r * 2.3), r * 0.36));
  for (let i = 0, a = rnd(0, 6); i < count; i++, a += 2.1 + rnd(-0.4, 0.4)) {
    buds.push({ t, k: 1.5 + (h - 2) * i / count, a, size: r > 1 ? 1.6 : 1, leafy: i % 2 }); // they grow last, when everything they must avoid is there
  }
  const w = 1.5 + r * 2.2; // canopy
  leaves.push({ p: top.clone().add(V(0, w * 0.35, 0)), s: V(w, w * 0.75, w) });
  for (let i = 0, a = rnd(0, 6); i < 3; i++, a += 2.09) leaves.push({ p: top.clone().add(V(Math.cos(a) * w * 0.8, rnd(-0.6, 0.2), Math.sin(a) * w * 0.8)), s: V(w * 0.75, w * 0.5, w * 0.75) });
  return t;
}
// the branch drawn by the user in the branch editor: points are [along, up] in metres from the bark, the last one is the very tip
export const DESIGN = { points: [[0, 0], [0.849, 0.373], [1.616, 0.124], [2.1, 0.54], [2.694, 0.373], [3.496, 0.872]], radius: 0.2, spikeStart: 2, sharpness: 2.37, roundness: 0.31, swell: 0.09 };
const TAPER = 0.92, LIFT = 0.42; // same as the editor: each piece ends this much thinner, and the tip sits this many end radii above the middle line
const PIECES = DESIGN.points.slice(1).map(([x, y], i) => { const [a, b] = DESIGN.points[i]; return { long: Math.hypot(x - a, y - b), rise: Math.atan2(y - b, x - a) }; });
const LONG = PIECES.reduce((sum, p) => sum + p.long, 0), LEAN = Math.atan2(...DESIGN.points.at(-1).toReversed());
const CUTS = [0, 0.01, 0.04, 0.1, 0.2, 0.33, 0.41, 0.5, 0.6, 0.7, 0.85, 0.95], FEW = [0, 0.045, 0.21, 0.48, 0.79]; // where the spike gets a ring, closest where it narrows fastest; FEW is for thin forks
// turns a ring's Y along d and its Z as far up as it goes, so the bark lines up from piece to piece
const facing = d => { const z = V(0, 1, 0).projectOnPlane(d).normalize(); return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(V(0, 0, 0).crossVectors(d, z), d, z)); };
// The bark as rings { p, q, r, s: distance along }. index.html draws a skin over them and grow() makes them solid.
export function bark(path, wide, inside = 0, flare = 0, spots = CUTS) { // inside = how much of the first piece is hidden in the trunk, flare = extra thickness where it comes out
  const lens = path.slice(1).map((p, i) => p.distanceTo(path[i])), total = lens.reduce((a, b) => a + b), n = lens.length, rings = [];
  const end = wide * TAPER ** n, spike = DESIGN.spikeStart / LONG * (total - inside), swell = spike + 2.4 * end; let before = 0;
  const cuts = [swell, swell - end, ...spots.map(u => spike * (1 - u))].map(left => total - left).concat(flare ? [0, 0.15, 0.35, 0.6, 1].map(x => inside + 2.5 * wide * x) : []).sort((a, b) => a - b);
  lens.forEach((len, i) => {
    const d = path[i + 1].clone().sub(path[i]).divideScalar(len), q = facing(d), thin = i === n - 1 ? Math.max(len - 5 * end, len * 0.3) : len;
    const ring = (s, turn = q) => {
      const left = total - before - s, u = 1 - left / spike, shape = u > 0 ? Math.max(0, 1 - u ** (1 / DESIGN.sharpness)) ** (1 - DESIGN.roundness) : 1;
      const r = wide * TAPER ** i * (1 - (1 - TAPER) * Math.min(1, s / thin)) * (1 + DESIGN.swell * Math.min(1, Math.max(0, (swell - left) / end))) * shape * (1 + flare * Math.min(1, Math.max(0, 1 - (before + s - inside) / (2.5 * wide))) ** 2);
      rings.push({ p: path[i].clone().addScaledVector(d, s).add(V(0, LIFT * end * (1 - shape), 0)), q: turn, r, s: before + s });
    };
    if (i) ring(0, rings.at(-1).q.clone().slerp(q, 0.5)); // rounds the elbow
    [0, ...cuts.map(s => s - before).filter(s => s > 0.01 && s < len - 0.01), len].forEach(s => ring(s));
    before += len;
  });
  return rings;
}
// Every branch is its own mix: the last 2 to 5 pieces of the design, with other lengths and bends, ending up, straight or down
function sprout(from, a, r, size) {
  const count = 2 + rnd(0, 4) | 0, end = ['up', 'straight', 'down'][rnd(0, 3) | 0], flip = end === 'down' || end === 'straight' && rnd() < 0.5 ? -1 : 1;
  const lean = end === 'straight' ? 0 : rnd(0.08, 0.42), legs = [], path = [from];
  PIECES.slice(-count).forEach((piece, i) => {
    const rise = end === 'straight' && i === count - 1 ? rnd(-0.08, 0.08) : flip * (lean + (piece.rise - LEAN) * rnd(0.6, 1.1)), side = a + rnd(-0.22, 0.22);
    legs.push(V(Math.cos(side) * Math.cos(rise), Math.sin(rise), Math.sin(side) * Math.cos(rise)).multiplyScalar(piece.long * rnd(0.75, 1.25)));
  });
  const grown = size * rnd(3, 4.5) / legs.reduce((sum, l) => sum.add(l), V(0, 0, 0)).length(); // 3 to 4.5 m from bark to tip, however few pieces
  legs.forEach((l, i) => path.push(l.setLength(l.length() * grown + (i ? 0 : r)).add(path[i])));
  const wide = Math.min(r * 0.75, DESIGN.radius * size * rnd(0.9, 1.08));
  const rings = bark(path, wide, r, Math.min(0.35, r / wide * 0.95 - 1)), b = { path, end, wide, rings, forks: [] };
  if (rnd() < 0.7) { // a thinner fork leaves sideways before the spike, and bends once
    const whole = rings.at(-1).s, s = whole * rnd(0.35, 0.5), i = rings.findIndex(o => o.s > s), o = rings[i], was = rings[i - 1], long = grown * LONG * rnd(0.16, 0.22), root = was.p.clone().lerp(o.p, (s - was.s) / (o.s - was.s));
    const way = o.p.clone().sub(was.p), side = rnd() < 0.5 ? 1 : -1, yaw = Math.atan2(way.z, way.x), rise = rnd(-0.25, 0.4), leg = (turn, up, l) => V(Math.cos(yaw + side * turn) * Math.cos(up), Math.sin(up), Math.sin(yaw + side * turn) * Math.cos(up)).multiplyScalar(l);
    const bend = root.clone().add(leg(rnd(0.7, 1), rise, long + o.r)), fork = [root, bend, bend.clone().add(leg(rnd(0.3, 0.5), rise + rnd(0.3, 0.5) * (rise > 0 ? -1 : 1), long * 1.4))];
    b.forks.push({ path: fork, rings: bark(fork, o.r * 0.55, o.r, 0, FEW) });
  }
  return b;
}
// room for a branch: clear of the ground, decks, bridges, rocks and every other tree and branch
const _n = V(0, 0, 0);
const fits = (b, r, near) => [b, ...b.forks].every(({ rings }) => rings.every((o, i) => {
  const was = rings[Math.max(0, i - 1)], steps = Math.ceil(o.p.distanceTo(was.p) / 0.12) || 1;
  for (let k = 1; k <= steps; k++) {
    const p = was.p.clone().lerp(o.p, k / steps), wide = Math.max(o.r, was.r); if (p.distanceTo(b.path[0]) < r + 0.25) continue; // still at its own trunk
    if (p.y - wide - ground(p.x, p.z) < 0.4 || Math.hypot(p.x, p.z) > EDGE - 3 || near.some(s => distance(s, p, _n) < wide + 0.2)) return false;
  }
  return true;
}));
function grow({ t, k, a, size, leafy }) {
  const from = t.at(k), near = shapes.filter(s => s.look !== 'hill' && s !== t.trunk && s.p.distanceTo(from) < s.reach + 7 * size); let b, tries = 0;
  do { if (tries++ === 150) return; b = sprout(from, a + rnd(-0.5, 0.5) * (1 + tries / 25), t.r, size); } while (!fits(b, t.r, near)); // no room at all: no branch
  branches.push(b);
  for (const c of [b, ...b.forks]) c.solid = c.rings.slice(1).flatMap((o, i) => { const was = c.rings[i]; return o.s > was.s ? [add('twig', capsule(was.p, o.p, (was.r + o.r) / 2))] : []; });
  if (leafy && k > 4) leaves.push({ p: b.path.at(-2).clone().add(V(0, -0.2, 0)), s: V(1, 0.5, 1).multiplyScalar(rnd(0.4, 0.55)) }); // below the end, so it stays in view
}
const deck = (t, k, half = 1.7) => { const c = t.at(k), q = new Quaternion().setFromEuler(new Euler(0, rnd(0, 1.5), 0)); add('wood', box(c, V(half, 0.1, half), q)); return c; };

// the giant: branches wind up like a staircase to three decks
const giant = tree(15, -13, 1.5, 17, 11);
[4.6, 8.8, 13].forEach(k => deck(giant, k, 3));
// a ring of deck trees, joined by log bridges
const lodge = [[-11, -8, 3], [-14, 3, 4.2], [-9, 13, 3.4], [4, 15, 4.6], [14, 7, 3.8]].map(([x, z, k]) => ({ t: tree(x, z, 0.5, 9.5, 5), k }));
lodge.forEach(o => { o.c = deck(o.t, o.k); });
const link = (a, b, inA, inB) => { // from deck edge to deck edge
  const d = b.clone().sub(a).setY(0).normalize(); add('bark', capsule(a.clone().addScaledVector(d, inA).setY(a.y - 0.12), b.clone().addScaledVector(d, -inB).setY(b.y - 0.12), 0.2)); };
lodge.forEach((o, i) => i && link(lodge[i - 1].c, o.c, 1.4, 1.4));
link(lodge[4].c, giant.at(4.6), 1.4, 2.6);
add('bark', capsule(V(-5.5, 0.05, -4.2), lodge[0].c.clone().add(V(1.35, -0.12, 0.95)), 0.24)); // way up from the clearing

for (let i = 0; i < 4000 && trees.length < 64; i++) {
  const x = rnd(-EDGE, EDGE), z = rnd(-EDGE, EDGE), r = rnd(0.26, 0.52);
  if (room(x, z, r)) tree(x, z, r, rnd(7, 12), 3 + rnd(0, 4) | 0);
}
// the clearing: a rock pile in the middle, fallen logs around it
[[0, 0.1, 0, 1.1], [1.2, 0, 0.5, 0.8], [-0.9, 0, 0.9, 0.7], [0.3, 0.9, -0.3, 0.75], [-4.5, 0, 5, 0.7], [6.3, 0, 1.5, 0.9]].forEach(([x, y, z, r]) => add('rock', ball(V(x, y, z), r)));
[[-6, 1.5, -3.6, 4.4, 0.32], [3.2, 5.6, 6.2, 4, 0.28], [1.5, -6.5, 5.2, -5, 0.36]].forEach(([x, z, X, Z, r]) => add('bark', capsule(V(x, r * 0.8, z), V(X, r * 0.8, Z), r)));
for (let i = 0; i < 34; i++) { // boulders and logs among the trees
  const x = rnd(-EDGE + 4, EDGE - 4), z = rnd(-EDGE + 4, EDGE - 4), r = rnd(0.4, 1.5), y = ground(x, z);
  if (!room(x, z, r - 1)) continue;
  if (i % 4) add('rock', ball(V(x, y + r * 0.15, z), r));
  else { const a = rnd(0, 6), l = rnd(1, 2), X = x + Math.cos(a) * l, Z = z + Math.sin(a) * l; add('bark', capsule(V(x, y + 0.25, z), V(X, ground(X, Z) + 0.25, Z), 0.3)); }
}
for (let i = 0, n = 32; i < n; i++) { // cliffs all round
  const a = i / n * Math.PI * 2, h = rnd(7, 11);
  add('cliff', box(V(Math.sin(a) * (EDGE + 2), h - 2, Math.cos(a) * (EDGE + 2)), V(5.4, h, rnd(2.4, 3.4)), new Quaternion().setFromEuler(new Euler(0, a + rnd(-0.12, 0.12), 0))));
}
/* A cliff from height y up, as three bands on top of each other, with its front edge staying where it is at y: a large one leaning back a little,
   a blue upright one that hands slowly slide down, and a red one leaning inwards that they cannot hold at all. shop.js does this last of all, because the
   doorway is cut into upright cliffs. front: which way its front looks. What is above it is invisible and goes straight up, so nobody gets over it. */
export const BLUE = 8, RED = 12;
export function bands(s, y = 0, front = -1) {
  const { x, z } = s.half, crest = RED + 1.5 + (s.p.y + s.half.y - 12) / 4, edge = V(0, 0, front * z).applyQuaternion(s.q).add(s.p).setY(y); // 12 to 20 m tall cliffs end up 13.5 to 15.5
  const band = (to, lean, low, more) => { // from edge up to there. low: how much further down it goes, hidden behind the one below
    const q = s.q.clone().multiply(new Quaternion().setFromEuler(new Euler(-front * lean * Math.PI / 180, 0, 0))), tall = (to - edge.y) / Math.cos(lean * Math.PI / 180);
    const o = Object.assign(box(V(0, (tall - low) / 2, -front * z).applyQuaternion(q).add(edge), V(x, (tall + low) / 2, z), q), { look: 'cliff', ...more }); edge.add(V(0, tall, 0).applyQuaternion(q)); return o;
  };
  return [band(BLUE, 8, y ? 0 : 2), band(RED, 0, 1, { sag: 2.5, tint: [0.72, 0.95, 1.6] }), band(crest, -15, 1, { slick: true, tint: [1.55, 0.72, 0.66] }), band(crest + 40, 0, 1, { look: 'sky', slick: true })];
}
// the well in the clearing, and the flooded cave under it. A ring of boxes leaves exactly a many-sided hole in the middle
export const PIT = { x: -2.6, z: -5, r: 18.5, level: -0.3, hole: 0.95, wide: 16, roof: -3, floor: -14 };
function around(n, look, inner, outer, low, high, wide = outer * Math.tan(Math.PI / n)) {
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, mid = (inner + outer) / 2;
    add(look, box(V(PIT.x + Math.cos(a) * mid, (low + high) / 2, PIT.z + Math.sin(a) * mid), V((outer - inner) / 2, (high - low) / 2, wide), new Quaternion().setFromAxisAngle(V(0, 1, 0), -a))); }
}
around(4, 'stone', PIT.hole, 1.25, 0, 0.6, 0.52); around(8, 'stone', PIT.hole, 1.23, 0, 0.55);
around(8, 'earth', PIT.hole, 19, PIT.roof, 0, 19); // everything between the grass and the cave
around(12, 'earth', PIT.wide, 19, PIT.floor - 1, PIT.roof); add('earth', box(V(PIT.x, PIT.floor - 1, PIT.z), V(19, 1, 19)));
const timber = (x, y, z, X, Y, Z, tilt = 0) => add('timber', box(V(PIT.x + x, y, PIT.z + z), V(X, Y, Z), new Quaternion().setFromAxisAngle(V(1, 0, 0), tilt)));
[-1.36, 1.36].forEach(x => timber(x, 1.2, 0, 0.07, 1.2, 0.07)); timber(0, 2.2, 0, 1.36, 0.06, 0.06); [1, -1].forEach(k => timber(0, 2.42, k * 0.5, 1.65, 0.04, 0.62, k * 0.6));

buds.forEach(grow);
for (let i = 0; i < 420; i++) { const a = rnd(0, 6.283), r = Math.sqrt(rnd()) * (EDGE - 2), x = Math.cos(a) * r, z = Math.sin(a) * r; const t = { p: V(x, ground(x, z), z), s: rnd(0.25, 0.6), a: rnd(0, 3) }; if (Math.hypot(x - PIT.x, z - PIT.z) > 1.6) tufts.push(t); }
// inside the cave, last so the forest above keeps its random numbers: boulders resting on the floor, pillars, water weed
export const weeds = [];
const below = (a, r, y) => V(PIT.x + Math.cos(a) * r, y, PIT.z + Math.sin(a) * r);
for (let i = 0; i < 22; i++) add('caverock', ball(below(rnd(0, 6.28), rnd(3, 15), PIT.floor), rnd(0.5, 1.9)));
for (let i = 0; i < 4; i++) { const at = below(i * 1.57 + rnd(0, 0.8), rnd(7, 11), 0); add('pillar', capsule(at.clone().setY(PIT.floor - 1), at.clone().setY(PIT.roof + 1), rnd(0.6, 1.1))); }
for (let i = 0; i < 90; i++) weeds.push({ p: below(rnd(0, 6.28), Math.sqrt(rnd()) * 15, PIT.floor), s: rnd(0.8, 2.4), a: rnd(0, 3) });
