// Self-check for the movement math: node howler/loco.test.mjs
import assert from 'node:assert/strict';
import { Vector3 } from '../cubes/three.module.min.js';
import { World, Player, TUNE, ball, capsule, box, distance } from './loco.js';
import { shapes, SPAWN, EDGE } from './forest.js';
const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z), dt = 1 / 72, n = V();
let seed = 5; const rnd = (a, b) => a + (b - a) * ((seed = seed * 16807 % 2147483647) / 2147483647), dir = () => V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize();
const near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= e, `${m}: ${a} should be ${b}`);
const make = (list = [], at = V(0, 0.49, 0)) => { const p = new Player(new World(list)); p.headL.set(0, 1, 0); rest(p); p.spawn(at); return p; };
const rest = p => { p.handL[0].set(-0.25, 0.8, 0); p.handL[1].set(0.25, 0.8, 0); };
const run = (p, k, f = () => {}) => { for (let i = 0; i < k; i++) { f(i / k, i); p.step(dt); } };

// casts agree with brute-force marching along the ray
const q = { ball: () => ball(dir(), rnd(0.2, 1)), capsule: () => capsule(dir(), dir().multiplyScalar(2), rnd(0.1, 0.6)),
  box: () => { const b = box(dir(), V(rnd(0.1, 1), rnd(0.1, 1), rnd(0.1, 1))); b.q = b.q.clone().setFromAxisAngle(dir(), rnd(0, 3)); b.inv = b.q.clone().invert(); return b; } };
let hits = 0;
for (let i = 0; i < 6000; i++) {
  const s = q[['ball', 'capsule', 'box'][i % 3]](), o = V(5, rnd(6, 9), rnd(-3, 3)), r = i % 4 ? rnd(0.01, 0.4) : 0; s.p.y += 7; if (s.a) { s.a.y += 7; s.b.y += 7; }
  const u = s.p.clone().add(dir()).sub(o).normalize(), w = new World([s]), h = w.cast(o, r, u, 20); let t = 0;
  while (t < 20) { const d = Math.min(distance(s, o.clone().addScaledVector(u, t), n), o.y + u.y * t) - r; if (d < 1e-6) break; t += d; }
  if (h) hits++; if (t < 20 && !h) assert.ok(Math.min(distance(s, o.clone().addScaledVector(u, t), n)) - r > -1e-5, 'missed ' + s.kind);
  if (h) near(h.distance, t, 2e-3, 'cast ' + s.kind);
}
assert.ok(hits > 3000);

let p = make([], V(2, 3, 1)); near(p.toWorld(p.headL).distanceTo(V(2, 3, 1)), 0, 1e-9, 'spawns where asked'); run(p, 150); near(p.head.y, 0.49, 0.01, 'body lands on the ground'); near(p.vel.length(), 0, 0.2, 'and rests');
// long arms are cut to maxArmLength
p.handL[0].set(-9, 1, 0); near(p.hand(0).distanceTo(p.head), TUNE.maxArm, 1e-9, 'arm length');

// a planted hand stays put and the body goes the other way
p = make(); run(p, 20); const reach = (z, y = 0.45) => p.handL.forEach((h, i) => h.set(i ? 0.25 : -0.25, y, z));
run(p, 60, k => reach(-0.4, 0.8 - 0.35 * k)); run(p, 20); assert.ok(p.touching[0] && p.touching[1]);
let z0 = p.head.z, h0 = p.hands[0].clone(); run(p, 36, k => reach(-0.4 + 0.6 * k)); near(p.hands[0].z, h0.z, 0.06, 'hand sticks'); near(p.head.z, z0 - 0.59, 0.05, 'body pulled forward');
// one hand still, one pulling: both planted, so the body gets half
p = make(); run(p, 20); run(p, 60, k => reach(-0.4, 0.8 - 0.35 * k)); run(p, 20); z0 = p.head.z; run(p, 1, () => { p.handL[0].z += 0.02; }); near(p.head.z, z0 - 0.01, 0.004, 'two hands average');

// jump: faster push, higher jump, never above maxJump
const jump = frames => { p = make(); run(p, 20); run(p, 10, k => reach(0, 0.8 - 0.3 * k)); run(p, frames, k => reach(0, 0.5 - 0.45 * k)); rest(p); let top = 0, fast = 0; run(p, 140, () => { top = Math.max(top, p.head.y); fast = Math.max(fast, p.vel.length()); }); return [top, fast]; };
const slow = jump(40), quick = jump(8); assert.ok(quick[0] > slow[0] + 0.4 && quick[0] > 1.3, `jump ${slow} ${quick}`); assert.ok(jump(2)[1] <= TUNE.maxJump + 0.2, 'speed cap');

// a hand left more than unStickDistance behind lets go
p = make([box(V(0, 2, -0.6), V(2, 2, 0.1))], V(0, 0.49, 0)); run(p, 20); run(p, 20, k => p.handL[0].set(-0.2, 1, -0.6 * k)); assert.ok(p.touching[0]);
p.hands[0].set(-0.2, 0.05, 1.4); p.touching[0] = true; run(p, 2, () => p.handL[0].set(-0.2, 1, -0.2)); assert.ok(p.hands[0].distanceTo(p.hand(0)) < 0.1, 'unstick');

// climbing: squeeze a trunk with both hands and pull down, again and again
p = make([capsule(V(0, -1, -0.45), V(0, 12, -0.45), 0.25)]); run(p, 20); const climb = [];
for (let c = 0; c < 8; c++) {
  run(p, 12, k => p.handL.forEach((h, i) => h.set((i ? 1 : -1) * (0.45 - 0.05 * k), 1.0 + 0.35 * k, -0.45)));
  run(p, 6, k => p.handL.forEach((h, i) => h.set((i ? 1 : -1) * (0.4 - 0.25 * k), 1.35, -0.45)));
  run(p, 14, k => p.handL.forEach((h, i) => h.set((i ? 1 : -1) * 0.15, 1.35 - 0.75 * k, -0.45))); climb.push(p.head.y);
}
assert.ok(climb.at(-1) > 3, 'climbs a trunk ' + climb.map(v => v.toFixed(2)));

// wild flailing all over the real forest: nothing ever ends up inside ground, trunks, decks or cliffs
const world = new World(shapes); let deepHead = 1, deepHand = 1, far = 0, high = 0;
for (let round = 0; round < 60; round++) {
  p = new Player(world); p.headL.set(0, 1, 0); rest(p);
  let at = SPAWN; while (round && (at = V(rnd(-38, 38), rnd(1, 10), rnd(-38, 38))) && shapes.some(s => distance(s, at, n) < 0.3)); p.spawn(at);
  const to = [V(), V()], lean = V();
  run(p, 700, (k, i) => {
    if (i % 9 === 0) { to.forEach(t => t.copy(dir()).multiplyScalar(rnd(0.2, 1.6)).add(p.headL)); lean.copy(dir()).multiplyScalar(rnd(0, 0.05)); }
    p.handL.forEach((h, j) => h.lerp(to[j], 0.3)); p.headL.add(lean); if (i % 200 === 199) p.turn(Math.PI / 4);
    if (i % 50 === 0) p.vel.add(dir().multiplyScalar(12));
    if (i) { for (const s of [...world.near, { kind: 'ground' }]) { deepHead = Math.min(deepHead, distance(s, p.lastHead, n)); p.hands.forEach(h => { deepHand = Math.min(deepHand, distance(s, h, n)); }); } }
    far = Math.max(far, Math.hypot(p.head.x, p.head.z)); high = Math.max(high, p.head.y); assert.ok(Number.isFinite(p.pos.length()));
  });
}
console.log({ slow, quick, climb: climb.at(-1), deepHead, deepHand, far, high, shapes: shapes.length });
assert.ok(deepHead > 0.05, 'head tunnelled'); assert.ok(deepHand > 0, 'hand tunnelled');
console.log('movement ok');
