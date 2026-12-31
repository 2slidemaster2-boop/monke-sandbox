/* The map as plain solid shapes. index.html draws exactly these, so what you see is what you can grab. */
import { Vector3, Quaternion, Euler } from '../cubes/three.module.min.js';
import { ball, capsule, box } from './loco.js';

const V = (x, y, z) => new Vector3(x, y, z);
let seed = 4242; const rnd = (a = 0, b = 1) => a + (b - a) * ((seed = seed * 16807 % 2147483647) / 2147483647);
export const EDGE = 44, SPAWN = V(0, 1.2, 5);
export const shapes = [], branches = [], leaves = [], tufts = [];   // leaves and grass are only for looks
const add = (look, s) => (shapes.push(Object.assign(s, { look })), s);

const hills = [[-22, 18, 1.8, 17], [20, 24, 2.4, 20], [27, -14, 1.5, 15], [-26, -16, 2.6, 21], [2, -30, 1.7, 18]]
  .map(([x, z, h, r]) => add('hill', ball(V(x, h - r, z), r)));
export const ground = (x, z) => Math.max(0, ...hills.map(h => {
  const k = h.r ** 2 - (x - h.p.x) ** 2 - (z - h.p.z) ** 2; return k > 0 ? h.p.y + Math.sqrt(k) : 0; }));

const trees = [];
const room = (x, z, r) => Math.hypot(x, z) > 9 + r && Math.hypot(x, z) < EDGE - 5 && trees.every(t => Math.hypot(x - t.x, z - t.z) > r + t.r + 2.2);
function tree(x, z, r, h, count) {
  const y = ground(x, z), base = V(x, y - 1, z), top = V(x + rnd(-0.07, 0.07) * h, y + h, z + rnd(-0.07, 0.07) * h), t = { x, z, y, r, h };
  t.at = k => V(x, y, z).lerp(top, k / h); trees.push(t); add('bark', capsule(base, top, r));
  for (let i = 0, a = rnd(0, 6); i < 4; i++, a += 1.57) // roots
    add('bark', capsule(V(x + Math.cos(a) * r * 0.5, y + r * 1.5, z + Math.sin(a) * r * 0.5), V(x + Math.cos(a) * r * 2.3, y - 0.05, z + Math.sin(a) * r * 2.3), r * 0.36));
  for (let i = 0, a = rnd(0, 6); i < count; i++, a += 2.1 + rnd(-0.4, 0.4)) {
    const k = 1.5 + (h - 2) * i / count, size = r > 1 ? 1.6 : 1, thick = rnd(0.11, 0.15) * size;
    branch(t.at(k), V(Math.cos(a), rnd(0.15, 0.45), Math.sin(a)).normalize(), r, size, thick, k > 3);
  }
  const w = 1.5 + r * 2.2; // canopy
  leaves.push({ p: top.clone().add(V(0, w * 0.35, 0)), s: V(w, w * 0.75, w) });
  for (let i = 0, a = rnd(0, 6); i < 3; i++, a += 2.09) leaves.push({ p: top.clone().add(V(Math.cos(a) * w * 0.8, rnd(-0.6, 0.2), Math.sin(a) * w * 0.8)), s: V(w * 0.75, w * 0.5, w * 0.75) });
  return t;
}
// 2 to 4 sharp turns, zigzagging, each turn sharper and each piece shorter and thinner than the one before
function branch(from, d, r, size, thick, leafy) {
  const turns = 2 + rnd(0, 3) | 0, path = [from], axis = V(rnd(-1, 1), rnd(0.3, 1), rnd(-1, 1)).projectOnPlane(d).normalize();
  for (let i = 0, turn = rnd(0.35, 0.5), side = rnd() < 0.5 ? 1 : -1; i <= turns; i++) {
    if (i) { d.applyAxisAngle(axis, side * turn); side = -side; turn += rnd(0.25, 0.33); }
    const a = path[i], b = a.clone().addScaledVector(d, (0.85 - i * 0.1) * size + (i ? 0 : r)); path.push(b);
    add('bark', capsule(a, b, thick * 0.84 ** i)).twig = true;
  }
  branches.push(path);
  if (leafy) leaves.push({ p: path.at(-1).clone().addScaledVector(d, 0.2), s: V(1, 0.6, 1).multiplyScalar(rnd(0.4, 0.65)) });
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
for (let i = 0; i < 420; i++) { const a = rnd(0, 6.283), r = Math.sqrt(rnd()) * (EDGE - 2), x = Math.cos(a) * r, z = Math.sin(a) * r; tufts.push({ p: V(x, ground(x, z), z), s: rnd(0.25, 0.6), a: rnd(0, 3) }); }
