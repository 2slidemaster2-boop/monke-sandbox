// Self-check for the movement math: node howler/loco.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Vector3, Quaternion, Camera, Scene, BoxGeometry, MeshBasicMaterial } from '../cubes/three.module.min.js';
import { World, Player, Flaps, TUNE, ball, capsule, box, distance } from './loco.js?v=34';
import { shapes, branches, bark, ground, DESIGN, PIT, SPAWN, bands } from './forest.js?v=34';
import { Computer, isColour } from './computer.js?v=34';
import { Land, shop, where, buttons, keys, PLACE, TURN } from './shop.js?v=34'; // also cuts the doorway into the cliff
import { maps, nextMap, ArenaWorld, CENTRE, LAVA, spot } from './maps.js?v=34';
import { Match, readView, handicap, RULES, BOX, LOOSE_MENU } from './match.js?v=34';
import { Round, readRound, Runner, TAG, BOT } from './tag.js?v=34';
import { walls, Room, seat, targets } from './armory.js?v=34';
import { Mode } from './mode.js?v=34';
import { Parts, Bits, Planks, readPlanks, sayPlanks, readMods, sayMods } from './fx.js?v=34';
import { parse, Orders, Line, readClaim, owner, secret } from './buddy.js?v=34';
import { advance, MARKS, PLANKS } from './menu.js?v=34';
import { behind } from './mirror.js?v=3';
import { sentences } from './voice.js?v=2';
import { tidy } from './ears.js?v=1';
import { Den, inDen, inWorld, HIGH, shift, area } from './den.js?v=34';
import { Gate, make as newCode, unlock, sign, nonce } from './key.js?v=1';
import { ADMINS } from './admins.js?v=2';
import { readState, readEvent, counts as reaches_, knock, tall, free, Drive, painting, otherSide, HAMMA, CARR, BOO, TALL } from './jester-rules.js?v=34';
import { Wheel, mix, unmix } from './wheel.js?v=34';
import { toShop } from './shop.js?v=34';
import { spot as onPlate, SteamMenu } from './steam.js?v=34';
import { Throne, BUTTON } from './krillion.js?v=34';
import { Closet, pickTitle } from './closet.js?v=34';
import { readBanana, sayBanana } from './banana.js?v=34';
import { HATS, GOODS, MENU, STEAM, BUNDLE, SLOTS, PLUS, SIZES, MODS, price, LINES, Wallet, isEarly, isHat, slapped } from './hats.js?v=6';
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

// long arms: 1.8 times as far from the shoulder, and only free hands change length, so switching never moves the body
{ const far = (q, i) => q.hand(i).sub(q.head).add(V(0, TUNE.shoulder, 0)).length(); p = make(); p.handL.forEach((h, i) => h.set(i ? 0.4 : -0.4, 1, -0.4)); run(p, 30); const short = [far(p, 0), far(p, 1)], at = p.head.clone(); p.reach = 1.8; let fast = 0;
  run(p, 60, () => { fast = Math.max(fast, p.vel.length()); }); [0, 1].forEach(i => near(far(p, i), short[i] * 1.8, 1e-9, 'long arm')); near(p.head.distanceTo(at), 0, 1e-3, 'switching on in the air'); near(fast, 0, 0.2, 'no speed from it');
  p.handL[0].set(-9, 1, 0); near(p.hand(0).distanceTo(p.head), TUNE.maxArm * 1.8, 1e-9, 'long arm length'); p.handL[0].set(-0.4, 1, -0.4); p.reach = 1; run(p, 60); near(far(p, 0), short[0], 1e-9, 'short again'); near(p.head.distanceTo(at), 0, 1e-3, 'switching off'); }
for (const walls of [[], [box(V(0, 1, -0.7), V(2, 2, 0.1)), box(V(0, 1, 0.7), V(2, 2, 0.1)), box(V(0, 1.2, 0), V(2, 0.1, 2))]]) for (const z of [-0.3, 0.3]) for (const y of [0.85, 0.65, 0.5]) { // standing, touching the floor, leaning on it, and in a tight corridor
  p = make(walls); run(p, 20); run(p, 20, k => p.handL.forEach((h, i) => h.set(i ? 0.25 : -0.25, 0.85 + (y - 0.85) * k, z))); run(p, 60); const at = p.head.clone(); let moved = 0, fast = 0;
  for (const reach of [1.8, 1, 1.8]) { p.reach = reach; run(p, 60, () => { moved = Math.max(moved, p.head.distanceTo(at)); fast = Math.max(fast, p.vel.length()); }); } assert.ok(moved < 0.03 && fast < 0.3, `switching at ${y} ${z} moved ${moved} at ${fast}`);
}
p = make(); p.reach = 1.8; p.handL.forEach((h, i) => h.set(i ? 0.25 : -0.25, 1, -0.3)); run(p, 60); { run(p, 30, k => p.handL.forEach(h => h.setY(1 - 0.41 * k))); const from = p.head.z; run(p, 30, k => p.handL.forEach(h => h.setZ(-0.3 + 0.5 * k))); near(p.head.z, from - 0.9, 0.1, 'a pull goes 1.8 times as far'); }

// flapping: every flap lifts, a strong one more, sideways it stays slow, between them the body glides down, and landing ends it
{ const rise = strong => { p = make(); run(p, 20); p.winged = true; assert.ok(p.flap(strong, V(9, 0, 0)) && p.fuel.fly === 5); let top = 0; run(p, 60, () => { top = Math.max(top, p.head.y); }); return top; }, weak = rise(0), full = rise(1);
  assert.ok(weak > 0.9 && full > weak + 0.8 && full < 3, `flaps ${weak} ${full}`); assert.ok(Math.hypot(p.vel.x, p.vel.z) < 3.01, 'slow'); p = make([], V(0, 9, 0)); p.winged = true; p.flap(0.5); run(p, 200); near(p.vel.y, -TUNE.glide[0], 0.01, 'glides'); p.fuel.fly = 0; run(p, 60); near(p.vel.y, -TUNE.glide[1], 0.01, 'on bare sticks faster');
  p.winged = false; run(p, 20); assert.ok(p.vel.y < -4, 'and falls without'); run(p, 200); assert.ok(!p.soar && p.fuel.fly === 6); assert.ok(!p.flap(1), 'no wings'); }
// a flap is both arms swung down together, once until they come up again
{ const go = list => { const f = new Flaps(); return list.flatMap(([l, r, frames]) => Array.from({ length: frames }, () => f.update([V(0, l, 0), V(0, r, 0)], dt))).filter(k => k >= 0); };
  assert.equal(go([[-3, -3, 30], [3, 3, 20], [-3, -3, 30]]).length, 2); assert.deepEqual(go([[-3, 0.5, 60], [0.5, -3, 60], [-0.8, -0.8, 90], [0, 0, 60], [-4, -4, 2]]), [], 'one arm, slow or short'); assert.ok(go([[-5, -5, 20]])[0] > go([[-2, -2, 20]])[0], 'harder is stronger'); }

// what the mods use up. 6 flaps, and only real ground brings it back: not the air, not an own platform, not a wall
{ const full = TUNE.fuel; assert.deepEqual(full, { fly: 6, 'sticky-walls': 5, platforms: 5, 'banana-blaster': 2 }); p = make([], V(0, 9, 0)); p.winged = true; let flaps = 0, top = 0; for (let c = 0; c < 9; c++) { flaps += p.flap(1); run(p, 30, () => { top = Math.max(top, p.head.y); }); } assert.equal(flaps, 6, 'flaps'); assert.ok(top > 14 && top < 20, 'as high as ' + top);
  p = make([], V(0, 9, 0)); p.fuel = { fly: 0, 'sticky-walls': 0, platforms: 1, 'banana-blaster': 0 }; p.winged = true; assert.ok(!p.flap(1), 'empty');
  p.slab(p.head.clone().setY(p.head.y - 0.5)); run(p, 100); assert.ok(p.grounded && p.head.y > 8, 'stands on its platform'); assert.deepEqual(p.fuel, { fly: 0, 'sticky-walls': 0, platforms: 0, 'banana-blaster': 0 }, 'which fills nothing'); assert.ok(!p.slab(p.head), 'none left');
  run(p, 176); assert.equal(p.fuel.fly, 0, 'nor does falling'); run(p, 200); assert.deepEqual(p.fuel, full, 'the ground does'); let made = 0; p = make([], V(0, 9, 0)); for (let i = 0; i < 9; i++) made += !!p.slab(p.head); assert.equal(made, 5, 'platforms');
  p = make(); p.fuel.fly = 0; run(p, 20); assert.equal(p.fuel.fly, 6); p = make([], V(0, 1, 0)); p.handL.forEach((h, i) => h.set(i ? 0.3 : -0.3, 0.2, 0)); p.fuel.fly = 0; run(p, 40); assert.ok(!p.grounded && p.fuel.fly === 6, 'standing on the hands counts'); }

const reachOut = (i, y, z) => p.handL[i].set(i ? 0.2 : -0.2, y, z);
// the cliffs' three bands: an ordinary hand holds on the lowest, skates down the blue one and can only shove off it, and finds nothing at all on the red one
{ const cliff = bands(box(V(0, 7, 2), V(60, 9, 3))), lean = Math.tan(8 * Math.PI / 180), face = y => -1 + lean * Math.min(y, 8) - Math.max(0, y - 12) * Math.tan(15 * Math.PI / 180), at = (y, sticky) => { p = make(cliff, V(0, y, face(y) - 0.55)); p.sticky = sticky; p.spawn(p.head.clone(), Math.PI); };
  const hang = (y, sticky) => { at(y, sticky); run(p, 8, k => reachOut(1, 1.1, -0.65 * k)); run(p, 72); const from = p.head.y; run(p, 72); return from - p.head.y; };
  near(hang(5, false), 0, 0.01, 'the lowest holds'); assert.ok(p.head.y > 1, 'in the air'); at(11.5, false); run(p, 8, k => reachOut(1, 1.1, -0.58 * k)); run(p, 35); near(p.vel.y, -2.5, 0.2, 'blue slides'); at(11, false); run(p, 8, k => reachOut(1, 1.3, -0.58 * k)); p.vel.x = 2; run(p, 6); assert.ok(p.vel.x > 1.9 && p.vel.y < -1, 'no brake');
  const shove = y => { at(y, false); run(p, 6, k => reachOut(1, 1.3, -0.6 * k)); let up = -9; run(p, 10, k => { reachOut(1, 1.3 - 0.4 * k, -0.5); up = Math.max(up, p.vel.y); }); return up; }; near(shove(11), TUNE.stride.shove, 0.01, 'blue can be shoved'); assert.ok(shove(13.2) < 0, 'red cannot'); hang(13, false); assert.ok(p.head.y < 1, 'red drops'); hang(13, true); assert.ok(p.head.y < 1, 'sticky hands do not hold on what hangs over either');
  // sticky hands hold whatever bare ones do, for free, and nothing more: on the blue band they slide just the same
  near(hang(5, true), 0, 0.01, 'holds like a bare hand'); assert.ok(p.head.y > 4 && p.fuel['sticky-walls'] === 5, 'resting is free'); at(11.5, true); run(p, 8, k => reachOut(1, 1.1, -0.58 * k)); run(p, 35); near(p.vel.y, -2.5, 0.2, 'blue slides with them too');
  // climbing hand over hand: clearly higher than with bare hands on the lowest band, and nobody gets up the red one
  const climb = (y, sticky, n, deep) => { at(y, sticky); let top = y; run(p, 10, k => reachOut(1, 1.3, -deep * k)); for (let c = 0; c < n; c++) { const i = c % 2, o = 1 - i; run(p, 24, k => { reachOut(o, 1.3 - 0.6 * k, -deep); reachOut(i, 0.7 + 0.6 * k, -0.3); top = Math.max(top, p.head.y); }); run(p, 8, k => reachOut(i, 1.3, -0.3 - (deep - 0.3) * k)); } return top - y; };
  for (const deep of [0.55, 0.6, 0.68]) { const bare = climb(1.5, false, 5, deep), more = climb(1.5, true, 5, deep); assert.ok(more > bare * 1.25 && more > 1, `climbs ${bare} ${more}`); } assert.ok(climb(9, true, 30, 0.68) < 4.5, 'over the top');
  // one hand after the other runs along, nearly level and quick. A hand held against the wall, or dragged along once, does not keep the height, nor does stopping
  const start = (y, sticky) => { at(y, sticky); p.spawn(p.head.clone().setZ(face(y) - 0.4), -Math.PI / 2); p.vel.set(4, 1, 0); }, stroke = (i, k) => k < 0.5 ? p.handL[i].set(0.5, 1, 0.3 - 1.2 * k) : p.handL[i].set(0.15, 1, -0.3 + 1.2 * (k - 0.5)), swing = (i, k) => { stroke(i, k); p.handL[i].z *= -1; };
  const wallRun = (y, sticky, n = 7) => { start(y, sticky); for (let c = 0; c < n; c++) run(p, 36, k => { swing(0, k % 1); swing(1, (k + 0.5) % 1); }); return [p.head.x, p.head.y - y]; };
  for (const y of [4, 9]) { const [far, up] = wallRun(y, true), [bare, low] = wallRun(y, false); assert.ok(far > 7 && up > -0.5 && up < 4 && far > bare * 1.2 && up > low, `wall run ${y}: ${far} ${up} bare ${bare} ${low}`); }
  for (const pose of [() => p.handL[1].set(0.5, 1, 0), k => p.handL[1].set(0.5, 1, -0.35 + 0.7 * k)]) { start(5, true); run(p, 90, pose); assert.ok(p.head.x < 2.5, 'one hand on the wall surfs to ' + p.head.x); start(11, true); run(p, 90, pose); assert.ok(p.head.y < 9.5, 'one hand on the blue wall glides at ' + p.head.y); }
  wallRun(9, true, 3); const high = p.head.y; rest(p); run(p, 40); assert.ok(p.head.y < high - 1, 'stop and fall'); at(4, true); p.fuel['sticky-walls'] = 0; p.floor = false; run(p, 1); assert.equal(p.wall(V(0, 4, face(4) - 0.05), p.sticky && p.fuel['sticky-walls'] > 0), null, 'empty');
  // no band catches a hand that is dragged over the seams, up or down
  for (const [from, to] of [[6.5, 13.3], [13.3, 6.5]]) { at(from, false); let worst = 9; const u = Math.sign(to - from); for (let y = from; (to - y) * u > 0; y += u * 0.03) { p.world.focus(V(0, y, face(y))); const a = V(0.1, y, face(y) - 0.08), hit = p.slideCast(a, TUNE.handR, V(0, u * 0.03, 0), TUNE.precision, 1); worst = Math.min(worst, hit ? (hit.y - y) * u : 0.03); } assert.ok(worst > 0.02, 'snags ' + worst); }
  at(7, false); run(p, 6, k => p.handL.forEach((h, i) => h.set(i ? 0.2 : -0.2, 1, -0.4 * k))); run(p, 6, k => p.handL.forEach(h => h.setZ(-0.4 - 0.5 * k))); assert.ok(p.vel.z < -1, 'pushes off ' + p.vel.z); }

// platforms: never move the body by appearing, even through it, carry a hand and a body, and give way after 3 s, however many there are
p = make([], V(0, 3, 0)); run(p, 5, () => reachOut(0, 0.7, 0)); { const q = make([], V(0, 3, 0)); run(q, 5, () => q.handL[0].set(-0.2, 0.7, 0)); assert.ok(p.slab(p.hands[0]).soft);
  p.handL.forEach((h, i) => h.set(i ? 0.7 : -0.7, 1.2, 0)); q.handL.forEach((h, i) => h.copy(p.handL[i])); run(p, 20); run(q, 20); near(p.head.distanceTo(q.head), 0, 1e-6, 'falls through its own new platform'); }
p = make([], V(0, 3, 0)); run(p, 1); p.slab(p.head.clone().setY(p.head.y - 0.44)); const stood = p.head.y; run(p, 72); p.slab(V(9, 1, 0)); run(p, 141); near(p.head.y, stood, 0.01, 'stands on one for 3 s'); assert.ok(p.grounded && p.world.extra.length === 2); run(p, 5); assert.ok(p.head.y < stood && !p.grounded && p.slabs.length === 1 && p.world.extra.length === 1, 'then it gives way, and a later one does not yet'); run(p, 100); assert.ok(p.head.y < stood - 2 && !p.slabs.length && !p.world.extra.length, 'gone');
p = make([], V(0, 3, 0)); { const [a, b, c] = [5, 6, 7].map(x => p.slab(V(x, 1, 0))); assert.ok(p.slabs.length === 2 && !p.slabs.includes(a) && p.world.extra.length === 2 && p.world.extra.includes(b) && p.world.extra.includes(c) && !p.world.extra.includes(a) && p.fuel.platforms === 2, 'a third one drops the oldest'); }
p = make([], V(0, 3, 0)); run(p, 10, () => reachOut(0, 0.6, -0.4)); p.slab(p.hands[0]); { const y = p.slabs[0].p.y; run(p, 40, k => reachOut(0, 0.7 - 0.35 * k, -0.4)); assert.ok(p.touching[0] && p.hands[0].y > y && p.head.y > y + 0.5, 'a hand pushes off it'); }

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

// the design itself comes out as drawn in the branch editor: 2 m spike, this much thickness left along it, tip on the last point (plus the editor's small lift)
const own = bark(DESIGN.points.map(([x, y]) => V(x, y)), DESIGN.radius), whole = own.at(-1).s, half = own.find(o => Math.abs(whole - o.s - 1) < 1e-6);
near(own[0].r, 0.2, 1e-9, 'thickness'); near(own.at(-1).r, 0, 1e-9, 'sharp tip'); near(own.at(-1).p.distanceTo(V(3.496, 0.872)), 0.42 * 0.2 * 0.92 ** 5, 1e-6, 'tip place');
near(half.r / (0.2 * 0.92 ** 4 * 1.09), (1 - 0.5 ** (1 / 2.37)) ** 0.69, 0.03, 'half way down the spike'); assert.ok(own.some(o => Math.abs(whole - o.s - 2) < 1e-6), 'spike start');

// every branch: rooted in a trunk, 2 to 5 pieces with real bends, no two alike, ending up, straight or down, solid where it is drawn, through nothing else
const world = new Land(PIT), twigs = shapes.filter(s => s.look === 'twig'), trunks = shapes.filter(s => s.look === 'bark'), counts = {}, ends = {}, looks = new Set(); let gentlest = 180, sharpest = 0, bendHead = 1, bendHand = 1, shots = 0, drawnOff = 0, gap = 9; const reaches = [];
for (const { path, end, rings, solid, forks } of branches) {
  const legs = path.slice(1).map((q, i) => q.clone().sub(path[i])), rise = Math.asin(legs.at(-1).y / legs.at(-1).length()), root = trunks.find(s => s.b.y > 6 && distance(s, path[0], n) < 0); reaches.push(path.at(-1).distanceTo(path[0].clone().addScaledVector(legs[0].clone().normalize(), root.r))); counts[legs.length] = (counts[legs.length] || 0) + 1; ends[end] = (ends[end] || 0) + 1;
  looks.add(legs.map(l => l.length().toFixed(2) + (l.y / l.length()).toFixed(2)).join()); assert.ok(trunks.some(s => distance(s, path[0], n) < 0), 'loose branch');
  assert.ok(end === 'up' ? rise > 0.25 : end === 'down' ? rise < -0.25 : Math.abs(rise) < 0.1, `${end} ${rise}`);
  legs.forEach((l, i) => { if (i) { const turn = l.angleTo(legs[i - 1]) * 180 / Math.PI; gentlest = Math.min(gentlest, turn); sharpest = Math.max(sharpest, turn); } });
  for (const c of [{ rings, solid }, ...forks]) { const { rings, solid } = c, steps = rings.slice(1).map((o, i) => [rings[i], o]).filter(([a, b]) => b.s > a.s); solid.forEach((s, i) => { drawnOff = Math.max(drawnOff, ...steps[i].map(o => Math.abs(o.r - s.r))); }); // nor solid where nothing is drawn
  rings.forEach((o, i) => { if (i && o.s > rings[i - 1].s) for (const f of [0, 0.5, 1]) for (let k = 0; k < 6; k++) { // the drawn skin against the solid one
    const [a, b] = [rings[i - 1], o].map(({ p, q, r }) => V(Math.sin(k * 1.047) * r, 0, Math.cos(k * 1.047) * r).applyQuaternion(q).add(p)); a.lerp(b, f); const d = Math.min(...solid.map(s => distance(s, a, n)));
    if (d > 0 || rings[i - 1].r > 0) drawnOff = Math.max(drawnOff, d); } }); }
  for (const f of forks) assert.ok(solid.some(s => distance(s, f.path[0], n) < 0), 'loose fork');
  const whole = [solid, ...forks.map(f => f.solid)].flat(), mine = new Set(whole), trunk = trunks.filter(s => distance(s, path[0], n) < 0), others = shapes.filter(s => s.look !== 'hill' && !mine.has(s) && !trunk.includes(s) && s.p.distanceTo(path[0]) < s.reach + 9);
  for (const s of whole) for (let k = 0; k <= 8; k++) { const at = s.a.clone().lerp(s.b, k / 8); if (trunk.some(t => distance(t, at, n) < 0.3)) continue; gap = Math.min(gap, at.y - ground(at.x, at.z) - s.r, ...others.map(o => distance(o, at, n) - s.r)); }
}
const long = reaches.sort((a, b) => a - b); assert.ok(long[0] > 2.8, 'too short ' + long[0]);
console.log({ branches: branches.length, forks: branches.flatMap(b => b.forks).length, shortest: long[0], middle: long[long.length >> 1], longest: long.at(-1), counts, ends, gentlest, sharpest, drawnOff, gap });
assert.ok(Object.keys(counts).join() === '2,3,4,5' && Object.values(counts).every(c => c > branches.length * 0.1) && looks.size === branches.length, 'pieces');
assert.ok(['up', 'straight', 'down'].every(e => ends[e] > branches.length * 0.2) && branches.length > 250, 'ends');
assert.ok(gentlest > 10 && drawnOff < 0.02 && gap > 0.1, 'shape');
for (const s of shapes.filter(s => s.look === 'wood')) assert.ok(trunks.some(t => t.r >= 0.5 && distance(t, s.p, n) < 0), 'loose deck');

// fast hands and bodies thrown at every turn and tip from all sides stop outside the bark
for (const joint of branches.flatMap(b => [...b.path.slice(1, -1), ...b.forks.flatMap(f => [f.path[1], f.rings.at(-1).p]), b.rings.at(-1).p, b.rings.at(-5).p])) for (let k = 0; k < 6; k++) {
  const u = dir(), from = joint.clone().addScaledVector(u, rnd(0.5, 0.9)); if (from.y < 0.3 || shapes.some(s => distance(s, from, n) < 0.16)) continue;
  world.focus(from); assert.ok(world.cast(from, 0, u.clone().negate(), 1), 'gap at a turn'); shots++;
  p = new Player(world); p.headL.set(0, 1, 0); p.handL.forEach(h => h.copy(p.headL)); p.spawn(from); p.vel.copy(u).multiplyScalar(-15);
  for (let i = 0; i < 14; i++) {
    p.handL.forEach(h => h.copy(p.headL).addScaledVector(u, -rnd(0.3, 1.5)).add(dir().multiplyScalar(0.3))); const was = p.lastHead.clone(); p.step(dt);
    const hop = p.lastHead.clone().sub(was); assert.ok(!world.cast(was, 0, hop, hop.length()), 'head crossed a branch');
    for (const s of world.near) { bendHead = Math.min(bendHead, distance(s, p.lastHead, n)); p.hands.forEach(h => { bendHand = Math.min(bendHand, distance(s, h, n)); }); }
  }
}
assert.ok(shots > 1500 && bendHead > 0.05 && bendHand > 0, `turns ${shots} ${bendHead} ${bendHand}`);

// hanging: a hand hooked over any piece of a branch carries the body up when pulled down
let hung = 0, tried = 0;
for (const s of twigs) {
  const at = s.p.clone(); at.y -= 0.25; at.x += 0.35; if (at.y < 1 || shapes.some(o => distance(o, at, n) < 0.3) || distance(s, V(s.p.x, s.p.y + s.r + 0.1, s.p.z), n) < 0.08) continue;
  tried++; p = new Player(world); p.headL.set(0, 1, 0); p.handL.forEach(h => h.copy(p.headL)); p.spawn(at);
  const hook = V(s.p.x, s.p.y + s.r + 0.12, s.p.z).sub(at).add(p.headL), y = at.y;
  run(p, 1, () => p.handL.forEach(h => { h.y = hook.y; })); run(p, 1, () => p.handL.forEach(h => { h.x = hook.x; }));
  run(p, 14, k => p.handL.forEach(h => h.copy(hook).setY(hook.y - 0.5 * k))); if (p.head.y > y + 0.1) hung++;
}
assert.ok(tried > 150 && hung > tried * 0.8, `pulled up on ${hung} of ${tried} pieces`);

// slim trunks can be climbed (thick ones and deck trees are for branches and bridges): squeeze and pull, best of sixteen sides because branches and roots get in the way
const slim = trunks.filter(s => s.b.y > 6 && s.r < 0.5); let climbed = 0;
for (const s of slim) {
  const at = y => s.a.clone().lerp(s.b, (y - s.a.y) / (s.b.y - s.a.y)), g = s.a.y + 1; let best = 0;
  for (let k = 0; k < 16 && best < 3; k++) {
    const out = V(Math.cos(k * 0.393), 0, Math.sin(k * 0.393)), side = V(-out.z, 0, out.x), from = at(g + 0.7).addScaledVector(out, s.r + 0.35); if (shapes.some(o => distance(o, from, n) < 0.16)) continue;
    p = new Player(world); p.headL.set(0, 1, 0); p.handL.forEach(h => h.copy(p.headL)); p.spawn(from);
    const grab = (w, lift) => p.handL.forEach((h, i) => h.copy(at(p.head.y + lift)).addScaledVector(side, (i ? 1 : -1) * w).setY(p.head.y + lift).sub(p.head).add(p.headL));
    for (let c = 0; c < 14; c++) {
      run(p, 8, q => grab(s.r + 0.25, -0.1 + 0.5 * q)); run(p, 6, q => grab(s.r + 0.2 - 0.4 * q, 0.35)); const hold = p.handL.map(h => h.clone());
      run(p, 12, q => p.handL.forEach((h, i) => h.copy(hold[i]).setY(hold[i].y - 0.7 * q))); best = Math.max(best, p.head.y - g);
    }
  }
  if (best > 3) climbed++;
}
assert.ok(slim.length > 40 && climbed === slim.length, `climbed ${climbed} of ${slim.length} trunks`);

// nothing hangs in the air: every rock, log, root and pillar touches the ground, the cave floor or something else
for (const s of shapes.filter(s => ['rock', 'caverock', 'bark', 'pillar'].includes(s.look))) {
  const spots = s.a ? Array.from({ length: 21 }, (_, k) => s.a.clone().lerp(s.b, k / 20)) : [s.p];
  assert.ok(spots.some(at => at.y > PIT.roof && at.y - ground(at.x, at.z) < s.r || shapes.some(o => o !== s && !['twig', 'caverock'].includes(o.look) && distance(o, at, n) < s.r)), 'floating ' + s.look);
  if (s.look === 'caverock') assert.ok(Math.abs(s.p.y - PIT.floor) < s.r * 0.5, 'rock off the cave floor');
}

// all the other mods at once, switched on and off at random moments
function mess(round, i) { p.fuel = { ...TUNE.fuel, fly: p.fuel.fly }; // never empty, so wilder than anybody can. Only flaps run out, or it would fly over the invisible walls
  p.sticky = round % 3 === 1 && i % 150 > 40; p.winged = round % 4 === 2; if (i % 20 === 0) p.flap(1, dir().multiplyScalar(6)); if (!i) p.world.extra = [];
  if (round % 3 === 2 && i % 25 === 0) p.slab(p.hands[i / 25 % 2]);
}
// the well: float at the surface, paddle, dive, climb out
const swimmer = (x, y, z) => { p = new Player(world); p.headL.set(0, 1, 0); rest(p); p.spawn(V(PIT.x + x, y, PIT.z + z)); return p; }, arms = (x, y, z) => p.handL.forEach((h, i) => h.set((i ? 1 : -1) * x, 1 + y, z));
swimmer(0, 1.4, 0); run(p, 1500); const float = p.head.y - PIT.level; assert.ok(float > 0.05 && float < 0.3 && p.vel.length() < 0.1, 'floats with the eyes out ' + float);
const strokes = (n, from, to) => { for (let c = 0; c < n; c++) { run(p, 25, k => arms(0.25, ...to.map((b, j) => b + (from[j] - b) * k))); run(p, 25, k => arms(0.25, ...from.map((a, j) => a + (to[j] - a) * k))); } };
const swum = (from, to) => { swimmer(5, -8, 0); arms(0.25, ...to); p.spawn(p.head.clone()); const at = p.head.clone(); strokes(6, from, to); return p.head.clone().sub(at); };
const ahead = swum([-0.1, -0.75], [-0.1, -0.1]), back = swum([-0.1, 0.75], [-0.1, 0.1]), idle = swum([-0.3, -0.1], [-0.3, -0.1]);
assert.ok(ahead.z < -3 && back.z > 3 && Math.abs(idle.z) < 0.01 && idle.y > 0 && idle.y < 4, `paddling ${ahead.z} ${back.z} ${idle.y}`);
swimmer(0, PIT.level + 0.1, 0); strokes(14, [-0.75, 0], [-0.1, 0]); const dive = p.head.y; assert.ok(dive < -4, 'dives ' + dive); strokes(24, [0.75, 0], [0.05, 0]); run(p, 200, () => rest(p)); assert.ok(p.head.y > PIT.level, 'and comes up again ' + p.head.y);
let escaped = 0; for (let k = 0; k < 8; k++) { // hook the rim from the water, pull, and end up standing on it: at each of the eight sides
  swimmer(0, PIT.level + 0.15, 0); p.spawn(p.head.clone(), k * Math.PI / 4); run(p, 40); run(p, 8, q => arms(0.2, 0.95 * q, -0.2)); run(p, 10, q => arms(0.2, 0.95, -0.2 - 0.85 * q)); run(p, 6, q => arms(0.2, 0.95 - 0.25 * q, -1.05));
  run(p, 22, q => arms(0.2, 0.7 - q, -1.05 + 0.35 * q)); run(p, 10, q => arms(0.2, -0.3, -0.7 + 0.9 * q)); run(p, 100, () => rest(p)); if (Math.hypot(p.head.x - PIT.x, p.head.z - PIT.z) > PIT.hole && p.head.y > 0.45) escaped++;
}
// flailing in the cave at silly speed never leaves it through the rock
let deepCave = 1; const earth = shapes.filter(s => ['earth', 'caverock', 'pillar', 'stone'].includes(s.look));
for (let round = 0; round < 40; round++) {
  let a, r, y; do { a = rnd(0, 6.28); r = rnd(0, 14); y = rnd(-13, -4); } while (earth.some(s => distance(s, V(PIT.x + Math.cos(a) * r, y, PIT.z + Math.sin(a) * r), n) < 0.3)); swimmer(Math.cos(a) * r, y, Math.sin(a) * r); const to = [V(), V()];
  run(p, 500, (k, i) => {
    if (round % 8 > 3 && i % 90 === 0) p.reach = p.reach > 1 ? 1 : 1.8; // long arms too, switched in the middle of it
    mess(round, i);
    if (i % 9 === 0) to.forEach(t => t.copy(dir()).multiplyScalar(rnd(0.2, 1.6)).add(p.headL)); p.handL.forEach((h, j) => h.lerp(to[j], 0.3)); if (i % 40 === 0) p.vel.add(dir().multiplyScalar(25));
    for (const at of [p.lastHead, ...p.hands]) deepCave = Math.min(deepCave, ...earth.map(s => distance(s, at, n)));
    assert.ok(p.head.y > PIT.floor && (p.head.y > PIT.roof || Math.hypot(p.head.x - PIT.x, p.head.z - PIT.z) < PIT.wide * 1.04), 'left the cave');
  });
}
console.log({ float, ahead: ahead.z, back: back.z, idleRise: idle.y, dive, escaped, deepCave });
assert.ok(escaped >= 6, 'climbs out ' + escaped); assert.ok(deepCave > 0, 'tunnelled into the rock');

// wild flailing all over the real forest: nothing ever ends up inside ground, trunks, decks or cliffs
let deepHead = 1, deepHand = 1, far = 0, high = 0;
for (let round = 0; round < 60; round++) {
  p = new Player(world); p.headL.set(0, 1, 0); rest(p);
  let at = SPAWN; while (round && (at = V(rnd(-38, 38), rnd(1, 10), rnd(-38, 38))) && (Math.hypot(at.x, at.z) > 41 || shapes.some(s => distance(s, at, n) < 0.3))); p.spawn(at);
  const to = [V(), V()], lean = V();
  run(p, 700, (k, i) => {
    if (i % 9 === 0) { to.forEach(t => t.copy(dir()).multiplyScalar(rnd(0.2, 1.6)).add(p.headL)); lean.copy(dir()).multiplyScalar(rnd(0, 0.05)); }
    p.handL.forEach((h, j) => h.lerp(to[j], 0.3)); p.headL.add(lean); if (i % 200 === 199) p.turn(Math.PI / 4);
    if (i % 50 === 0) p.vel.add(dir().multiplyScalar(12)); if (round % 2 && i % 90 === 0) p.reach = p.reach > 1 ? 1 : 1.8; if (round) mess(round, i);
    if (i) { for (const s of [...world.near.filter(s => !world.extra.includes(s)), ...(world.open(p.lastHead) ? [] : [{ kind: 'ground' }])]) { deepHead = Math.min(deepHead, distance(s, p.lastHead, n)); p.hands.forEach(h => { deepHand = Math.min(deepHand, distance(s, h, n)); }); } }
    if (!where(p.head).shop) far = Math.max(far, Math.hypot(p.head.x, p.head.z)); high = Math.max(high, p.head.y); assert.ok(Number.isFinite(p.pos.length()));
  });
}
console.log({ slow, quick, climb: climb.at(-1), deepHead, deepHand, far, high, shapes: shapes.length, shots, bendHead, bendHand, hung: hung + ' of ' + tried, climbed: climbed + ' of ' + slim.length });
assert.ok(deepHead > 0.05, 'head tunnelled'); assert.ok(far < 51, 'left the map ' + far); assert.ok(deepHand > 0, 'hand tunnelled');
// the shop: every spot a head can get to, starting in the doorway. Loose grid, head ball only, so it finds more ways than a player has
const inShop = (x, y, z) => V(x, y, z).applyQuaternion(TURN).add(PLACE), local = p => p.clone().sub(PLACE).applyQuaternion(TURN.clone().invert()), STEP = 0.1, seen = new Set(), todo = [[65, 5, 66]], forest = shapes.filter(s => s.look !== 'hill' && s.p.distanceTo(PLACE) < s.reach + 20);
while (todo.length) {
  const [i, j, k] = todo.pop(), key = i + ',' + j + ',' + k; if (seen.has(key) || j < 1 || k > 66) continue; // 6.6: back in the doorway
  const at = inShop(i * STEP, j * STEP, k * STEP); if (shop.some(s => s.p.distanceToSquared(at) < (s.reach + 0.14) ** 2 && distance(s, at, n) < 0.14)) continue;
  seen.add(key); assert.ok(i > -40 ? i < 80 && j < 28 && k > -120 : i > -184 && j < 53 && k > -141 && k < 66 && (i > -132 || k > 4 && k < 50 && j < 28) && (k > -108 || i > -95 && i < -43 && j < 27), 'way out of the shop at ' + key); assert.ok(k > -104 || i > 50 || i < -40, 'past the boards at ' + key); if (k < 50 || i < 10) assert.ok(where(at).shop, 'not known as the shop ' + key); if (!(seen.size % 20)) assert.ok(forest.every(s => distance(s, at, n) > 0), 'forest pokes into the shop at ' + key);
  todo.push([i + 1, j, k], [i - 1, j, k], [i, j + 1, k], [i, j - 1, k], [i, j, k + 1], [i, j, k - 1]);
}
for (const [what, key] of Object.entries({ corridor: '65,5,40', corner: '60,5,20', 'wood room': '0,5,0', 'metal room': '10,5,-70', 'hidden nook': '60,5,-112', 'second corridor': '-30,5,56', 'trophy room': '-88,5,0', 'behind the counters': '-125,5,-50', 'button room': '-170,5,40', 'hidden room': '-60,5,-125' })) assert.ok(seen.has(key), 'cannot reach the ' + what);
// a whole player, pulled along by the hands: in through the doorway, round the corner, through every room, round the statue, and out again
const TOUR = [[6.5, 4], [6.4, 2.1], [3, 2], [0, 1], [0, -5], [5, -6.5], [0, -5], [0, 1], [-0.1, 2.8], [-0.1, 5.5], [-5.9, 5.6], [-6.3, 3.6], [-8.7, 2], [-8.7, -1], [-10.3, -4], [-8.7, -7.5]], start = inShop(6.5, 0.5, 9); p = new Player(world); p.headL.set(0, 1, 0); rest(p); p.spawn(start); run(p, 30);
for (const [x, z] of [...TOUR, ...TOUR.slice(0, -1).reverse(), [6.5, 9]]) {
  const goal = inShop(x, 0, z); let pulls = 0;
  for (; Math.hypot(goal.x - p.head.x, goal.z - p.head.z) > 0.4; pulls++) {
    assert.ok(pulls < 40, `stuck on the way to ${x}, ${z} at ${local(p.head).toArray()}`); p.setYaw(Math.atan2(p.head.x - goal.x, p.head.z - goal.z)); p.spawn(p.head.clone(), p.yaw);
    run(p, 10, q => p.handL.forEach((h, i) => h.set(i ? 0.2 : -0.2, 1 - 0.55 * q, -0.3))); run(p, 20, q => p.handL.forEach((h, i) => h.set(i ? 0.2 : -0.2, 0.45, -0.3 + 0.6 * q))); rest(p); run(p, 15);
  }
}
// buying a hat: ask, one second of nothing, buy, and the question goes away after five
let kept, w = new Wallet(null, s => { kept = s; }); const rich = 9999999, cost = HATS[1].price;
assert.ok(w.coins === rich && buttons.length === GOODS.length && w.says(1, 0) === 'price'); assert.deepEqual(w.log, [['start', rich]]);
w.press(1, 10); assert.equal(w.says(1, 10), 'are-you-sure'); w.press(1, 10.9); assert.equal(w.coins, rich, 'too early'); assert.equal(w.says(1, 14.9), 'are-you-sure'); assert.equal(w.says(1, 15), 'price', 'question ends');
w.press(1, 16); assert.equal(w.coins, rich, 'a late press only asks again'); w.press(1, 17.1); assert.equal(w.coins, rich - cost); assert.equal(w.says(1, 17.1), 'wear');
w.press(1, 18); assert.ok(w.worn === 1 && w.says(1, 18) === 'take-off'); w = new Wallet(kept); assert.ok(w.worn === 1 && w.coins === rich - cost && w.owned.has(1), 'kept'); w.press(1, 19); assert.ok(w.worn === -1 && w.coins === rich - cost, 'taking off is free');
assert.deepEqual(w.log, [[1, -cost], ['start', rich]], 'newest first'); assert.ok(GOODS.length < LINES, 'every hat and the start fit on the screen');
for (const junk of [undefined, '', '{', 'null', '5', '[]', '{"coins":-1,"owned":"abc","worn":3,"log":7}', '{"coins":1e99,"owned":[99,-1,1.5,"1",null],"worn":99,"log":[null,[99,5],["x",1],[0,1e99],[0,"5"]]}']) { w = new Wallet(junk); assert.ok(w.coins === rich && !w.owned.size && w.worn === -1 && w.log.length === 1, 'junk ' + junk); }
assert.equal(new Wallet(JSON.stringify({ log: Array(99).fill([0, -5]) })).log.length, LINES);
assert.ok(isHat(0) && ![-1, HATS.length, 0.5, '0', null, NaN, 'constructor'].some(isHat)); w = new Wallet('{"coins":3}'); w.press(0, 1); w.press(0, 3); assert.ok(w.coins === 3 && !w.owned.size && w.log.length === 1, 'too poor');
// the mod menu: same question, bought once, kept, never worn as a hat
w = new Wallet(null, s => { kept = s; }); w.press(MENU, 1); assert.equal(w.says(MENU, 1), 'are-you-sure'); w.press(MENU, 2.1); w.press(MENU, 3); w.press(MENU, 5); w = new Wallet(kept);
assert.ok(w.coins === rich - 500 && w.owned.has(MENU) && w.says(MENU, 9) === 'owned' && w.worn === -1); assert.deepEqual(w.log, [[MENU, -500], ['start', rich]]); assert.equal(new Wallet(kept.replace('"worn":-1', `"worn":"${MENU}"`)).worn, -1);
// its animation: on time at any frame rate, one clack per plank (and one on the arm), and turning round halfway goes back over the same ones
const play = (p, open, secs, step) => { const met = []; for (let t = 0; t < secs - 1e-9; t += step) { const [to, hits] = advance(p, open, step); p = to; met.push(...hits); } return [p, met]; }, all = MARKS.map((_, i) => i);
assert.equal(MARKS.length, PLANKS + 1);
for (const fps of [20, 72, 120]) { assert.deepEqual(play(0, true, 0.85, 1 / fps), [1, all.slice(1)]); assert.deepEqual(play(1, false, 0.55, 1 / fps), [0, [...all].reverse()]); assert.deepEqual(play(0, false, 1, 1 / fps), [0, []]); }
{ const [mid, up] = play(0, true, 0.45, 1 / 72), [home, down] = play(mid, false, 0.5, 1 / 72); assert.ok(mid > 0.5 && mid < 0.6 && home === 0); assert.deepEqual(down, [...up].reverse().concat(0)); }
// the mods: need the menu first, each kept, off until switched on
w = new Wallet(null, s => { kept = s; }); for (const m of MODS) { w.press(m, 1); w.press(m, 3); assert.ok(w.says(m, 3) === 'needs-mod-menu' && w.coins === rich && !w.flip(m)); } w.press(MENU, 4); w.press(MENU, 6);
MODS.forEach((m, i) => { const t = 10 * i + 10, before = w.coins; assert.equal(w.says(m, t), 'price'); w.press(m, t); w.press(m, t + 2); assert.equal(w.coins, before - price(m)); w = new Wallet(kept, s => { kept = s; }); assert.ok(w.says(m, t) === 'owned' && !w.on.has(m)); assert.ok(w.flip(m) && new Wallet(kept).on.has(m)); });
assert.deepEqual(MODS.map(price), [150, 500, 200, 300, 400]); assert.deepEqual([...new Wallet(kept).on], MODS); w.flip('fly'); assert.ok(!new Wallet(kept).on.has('fly')); assert.ok(!w.flip('x') && !w.flip(undefined)); for (const junk of ['{"on":["fly"]}', '{"arms":true}', '{"owned":["fly"],"on":["x",3]}', '{"on":5}']) assert.equal(new Wallet(junk).on.size, 0);
assert.ok(new Wallet('{"owned":["long-arms"],"arms":true}').on.has('long-arms'), 'as saved before there were more mods');
assert.equal(slapped([-1, -1], 1, [0.04, 0.01, 0.06]), 1, 'the nearest of two close buttons');
// with a real hand: resting on a button never buys, a second slap does. Every button can be reached from the floor
buttons.forEach((b, i) => {
  const what = GOODS[i], at = local(b.p), out = V(0, 0, 0.75).applyQuaternion(b.q); p = new Player(world); p.headL.set(0, 1, 0); rest(p); p.spawn(inShop(at.x, 0.5, at.z).add(out)); const to = b.p.clone().sub(p.head); p.spawn(p.head.clone(), Math.atan2(-to.x, -to.z)); w = new Wallet(null); let t = 0; if (MODS.includes(what)) w.owned.add(MENU); const had = w.owned.size;
  const go = (k, slap) => run(p, k, () => { p.handL[1].lerp(slap ? b.p.clone().sub(p.pos).applyQuaternion(p.q.clone().invert()) : V(0.25, 0.8, 0), 0.3); w.touch(1, buttons.map(o => distance(o, p.hands[1], n)), t += dt); });
  go(40); assert.equal(w.says(what, t), 'price'); go(200, true); assert.equal(w.says(what, t), 'are-you-sure', 'slap ' + i); assert.equal(w.owned.size, had, 'resting bought it'); go(30); go(30, true); assert.ok(w.owned.has(what) && w.owned.size === had + (what === BUNDLE ? 2 + MODS.length : 1) && w.worn === -1, 'second slap ' + i);
});
// the computer: nothing changes before ENTER, lengths are capped, and only real colours count
{ const is = { name: 'Howler 42', colour: '', room: 'lobby', status: '', mic: 'OFF' }, did = [], pc = new Computer({ now: () => is, set: (...a) => did.push(a) }), type = (...list) => list.forEach(k => pc.press(k, 0));
  type(...Array(20).fill('DEL'), ...'BOB', 'SPACE', ...'THEMONKEYKING'); assert.equal(did.length, 0); type('ENTER'); assert.deepEqual(did.pop(), ['NAME', 'BOB THEMONKEYK']);
  type('>', ...'AB', 'SPACE', ...'-7CDEFGHIJKLMN', 'ENTER'); assert.deepEqual(did.pop(), ['ROOM', 'AB-7CDEFGHIJ']); type('ENTER'); assert.deepEqual(did.pop(), ['ROOM', '']);
  type('>', '3', '7', 'ENTER'); assert.deepEqual(did.pop(), ['MIC', 'PUSH TO TALK']); type('>', 'A', 'B', 'C', 'SPACE', 'Q'); assert.equal(pc.page, 'CODE'); type('ENTER'); assert.deepEqual(did.pop(), ['CODE', 'ABC Q']); assert.equal(pc.draft, '', 'a code does not stay on the screen'); type('>'); assert.equal(pc.page, 'NAME'); type('<'); assert.equal(pc.page, 'CODE'); type('>');
  // a howler on the step reaches every key with a hand of its own, one smack is one letter, and a resting or sliding hand types nothing more
  p = new Player(world); p.headL.set(0, 1, 0); rest(p); let t = 0; const said = [], go = (k, i, to) => run(p, k, () => { p.handL[i].lerp(to ? to.clone().sub(p.pos).applyQuaternion(p.q.clone().invert()) : V(i ? 0.25 : -0.25, 1.1, 0), 0.35); said.push(pc.touch(i, keys.map(o => distance(o.solid, p.hands[i], n)), t += dt)); });
  for (const k of keys) { const at = local(k.solid.p), over = k.solid.p.clone().setY(k.solid.p.y + 0.25); p.handL.forEach((h, i) => h.set(i ? 0.25 : -0.25, 1.1, 0)); p.spawn(inShop(-0.5, 1.3, Math.min(-0.65, Math.max(-2.2, at.z))), Math.PI / 2 + 2 * Math.acos(TURN.w) * Math.sign(TURN.y)); const i = k.u > 0 ? 1 : 0; go(40, i); assert.ok(p.head.y > 1.1 && p.head.y < 1.35, 'not standing on the step'); said.length = 0; go(40, i, over); go(30, i, k.solid.p); go(30, i, over); assert.deepEqual(said.filter(Boolean), [k.key], 'key ' + k.key); }
}
for (const bad of [null, 5, '', 'red', '#fff', '#12345g', '#1234567', ['#123456'], '#123456\n']) assert.ok(!isColour(bad)); assert.ok(isColour('#12abEF'));
// the Claude buddy's orders come from outside: only known words get through, short and few
assert.deepEqual(parse(' Say  Hi <b>you</b>!\r\nCOME;wave ; eval alert(1)\n\nsay\nconstructor;stop'), [{ verb: 'say', text: 'Hi <b>you</b>!' }, { verb: 'come', text: '' }, { verb: 'wave', text: '' }, { verb: 'stop', text: '' }]);
for (const junk of [null, undefined, 5, {}, ['say x'], '', ';;;\n', '__proto__', 'say \u202e\u0007']) assert.deepEqual(parse(junk), []);
assert.equal(parse('say ' + 'x'.repeat(5000))[0].text.length, 220); assert.equal(parse('wave;'.repeat(300)).length, 20); assert.equal(parse('say a\u0000b')[0].text, 'a b');
const orders = new Orders(); assert.deepEqual(orders.add('wave;status;status;jump', 0), ['status']); assert.equal(orders.queue.length, 2); assert.deepEqual(orders.add('dance;stop;spin', 1), ['stop']); assert.deepEqual(orders.queue.map(o => o.verb), ['spin'], 'stop clears what came before');
for (let i = 0; i < 50; i++) orders.add('wave;wave;wave', 2); assert.equal(orders.queue.length, 20, 'queue limit'); assert.deepEqual(orders.add('status', 3), [], 'rate limit'); assert.deepEqual(orders.add('status', 13), ['status']);
// two relays: each message once, and an order sent through both runs once, but the same order twice is two orders
const came = [], line = new Line('ABC234', m => came.push(m)), post = (n, id, message, time = 100) => line.read(JSON.stringify({ event: 'message', id, message, time }), n); line.open = true;
post(0, 'a', 'wave'); post(0, 'a', 'wave'); post(1, 'b', 'wave', 103); assert.equal(came.length, 1, 'both relays'); post(0, 'c', 'wave', 110); assert.equal(came.length, 2, 'asked again'); post(1, 'd', 'wave', 500); post(1, 'e', 'jump'); assert.equal(came.length, 4);
for (const junk of ['', 'null', '[]', '{', '{"event":"message"}', '{"event":"message","id":"z","message":{}}']) line.read(junk, 0); assert.equal(came.length, 4); line.open = false; post(0, 'f', 'wave'); assert.equal(came.length, 4, 'deaf when off');
// what Whisper makes of noise never reaches the chat
for (const [said, left] of [[' Hi cloud, can you follow me?', 'Hi Claude, can you follow me?'], ['[BLANK_AUDIO]', ''], [' you', ''], ['(wind) ...', ''], ['come here come here come here come here', 'come here'], ['The clouds are nice.', 'The clouds are nice.'], ['No, no.', 'No, no.']]) assert.equal(tidy(said), left);
// spoken sentence by sentence, without bits that have no sound
assert.deepEqual(sentences('Hi! ... How are you? Fine'), ['Hi!', 'How are you?', 'Fine']); assert.deepEqual(sentences('?!'), []);
// the mirror: whatever is in the room shows up on the glass exactly where its reflection would be
for (let i = 0; i < 200; i++) {
  const eye = V(rnd(-3, 3), rnd(-1, 1), rnd(0.1, 9)), thing = V(rnd(-3, 3), rnd(-1, 1), rnd(0.1, 9)), cam = new Camera(), W = 4.9, H = 1.9; behind(cam, eye, W, H); cam.updateMatrixWorld();
  const spot = eye.clone().lerp(V(thing.x, thing.y, -thing.z), eye.z / (eye.z + thing.z)), seen = thing.clone().project(cam); near(-seen.x * W / 2, spot.x, 1e-6, 'mirrored'); near(seen.y * H / 2, spot.y, 1e-6, 'mirrored'); assert.ok(Math.abs(seen.z) < 1);
}
// the cliffs: closed all round up to where the wind begins, by looking at every spot a head can get to in flat slices
const cliffs = world.all.filter(s => s.look === 'cliff'), up = s => Math.asin(V(0, 1, 0).applyQuaternion(s.q).dot(V(s.p.x, 0, s.p.z).normalize())) * 180 / Math.PI, band = f => cliffs.filter(f); assert.equal(band(s => !s.tint && up(s) > 7.5 && up(s) < 8.5).length, 32); assert.equal(band(s => s.sag && Math.abs(up(s)) < 0.01).length, 32); assert.equal(band(s => s.slick && up(s) < -14 && up(s) > -16).length, 32, 'three bands each');
for (let y = 0.3; y < 13.5; y += y < 6 ? 0.5 : 1.5) {
  const around = cliffs.filter(s => Math.abs(s.p.y - y) < s.reach), N = 2900, seen = new Set(), todo = [0]; // a tenth of a metre each way
  while (todo.length) {
    const key = todo.pop(); if (seen.has(key)) continue; const a = (key % N) / N * Math.PI * 2, j = Math.floor(key / N), r = 42 + j * 0.1, at = V(Math.sin(a) * r, y, Math.cos(a) * r);
    if (where(at).shop || around.some(s => distance(s, at, n) < 0.14)) continue; assert.ok(r < 51, `gap in the cliffs at ${a} ${y}`); seen.add(key);
    todo.push((key % N + 1) % N + j * N, (key % N + N - 1) % N + j * N, key + N); if (j) todo.push(key - N);
  }
}
// and with all the mods at once, never empty, flying outwards and clawing at them: everywhere, from the foot to over the top
let out = 0, over = 0;
for (let k = 0; k < 96; k++) {
  const a = k / 96 * Math.PI * 2, u = V(Math.sin(a), 0, Math.cos(a)), h = 3 + k % 7 * 4; p = new Player(world); p.headL.set(0, 1, 0); rest(p); let r = 41.5, from; do from = u.clone().multiplyScalar(r).setY(h); while ((r -= 0.5) > 30 && shapes.some(s => distance(s, from, n) < 0.3)); p.spawn(from, a + Math.PI); const to = [V(), V()]; p.reach = k % 2 ? 1.8 : 1;
  run(p, 500, (_, i) => {
    p.fuel = { ...TUNE.fuel }; p.sticky = k % 3 > 0; p.winged = true; if (i % 12 === 0 && p.head.y < 42) p.flap(rnd(0, 1), u.clone().multiplyScalar(3).addScaledVector(V(u.z, 0, -u.x), rnd(-3, 3))); if (k % 4 === 3 && i % 25 === 0) p.slab(p.hands[i / 25 % 2]);
    if (i % 9 === 0) to.forEach(t => t.copy(dir()).multiplyScalar(rnd(0.2, 1.6)).add(p.headL)); p.handL.forEach((q, j) => q.lerp(to[j], 0.3)); if (i % 40 === 0) p.vel.addScaledVector(u, 12);
    if (!where(p.head).shop) out = Math.max(out, Math.hypot(p.head.x, p.head.z)); over = Math.max(over, p.head.y);
  }); world.extra = [];
}
console.log({ out, over }); assert.ok(out < 51 && over > 20, `left the map: ${out} ${over}`);
// the wind alone, without any hands: whoever is thrown over the top, stands on it, drops behind it or gets far too high is back on the map soon, and nobody else feels it
for (let k = 0; k < 180; k++) for (const [r, y, fast] of [[41.5, 16, 13], [45, 17, 0], [45, 9, 0], [46.5, 11, 0]]) {
  const a = k / 180 * Math.PI * 2, u = V(Math.sin(a), 0, Math.cos(a)), from = u.clone().multiplyScalar(r).setY(y); if (where(from).shop || world.all.some(s => distance(s, from, n) < 0.2)) continue;
  p = new Player(world); p.headL.set(0, 1, 0); rest(p); p.spawn(from, 0); p.vel.copy(u).multiplyScalar(fast); let blown = false, far = 0; run(p, 72 * 6, () => { blown ||= p.blown; far = Math.max(far, Math.hypot(p.head.x, p.head.z)); });
  assert.ok(blown && far < 49 && /* index.html respawns from there on */ Math.hypot(p.head.x, p.head.z) < 43.5 && !p.blown, `the wind lost somebody: ${[k, r, y, blown, far, p.head.toArray()]}`);
}
p = new Player(world); p.headL.set(0, 1, 0); rest(p); p.spawn(V(0, 75, 0)); p.vel.y = 20; let highest = 0; run(p, 72 * 3, () => { highest = Math.max(highest, p.head.y); }); assert.ok(highest < 80 && p.head.y < 70, 'blown down again ' + highest);
for (const at of [SPAWN, V(0, 20, 0), V(30, 14, 0), inWorld(6.5, 1, 3), inWorld(-8, 1, -3), inWorld(1, HIGH + 1, 11), inWorld(-25, HIGH + 2, 10)]) assert.ok(!world.blow(at, V(), dt), 'no wind at ' + at.toArray()); for (let k = 0; k < 360; k++) for (const y of [1, 6, 12]) { const at = V(Math.sin(k) * 42.6, y, Math.cos(k) * 42.6); world.focus(at); assert.ok(!world.blow(at, V(), dt), 'no wind in front of the cliffs'); } assert.ok(!new ArenaWorld(0).blow(V(60, 90, 0), V(), dt), 'nor in the arenas');
p = new Player(world); p.spawn(V(0, 16, 44)); p.step(dt); assert.ok(p.blown && !p.slab(p.head) && p.fuel.platforms === TUNE.fuel.platforms, 'no platforms in the wind');
// pieces of a mod fly in, stay, burn and are gone again, whenever they are switched
{ const sc = new Scene(), bits = new Bits(sc), geo = new BoxGeometry(), home = (i, o) => o.p.set(i, 5, 0), from = (i, a, q) => { a.set(i, 5, 9); q.identity(); }; let landed = 0; const o = new Parts(sc, geo, 3, bits, () => landed++), go = secs => { for (let t = 0; t < secs; t += dt) { o.update(dt, home, from); bits.update(dt); } };
  go(0.1); assert.ok(!o.mesh.visible && !o.on); o.come(0.5, i => i * 0.1); go(0.3); assert.ok(o.mesh.visible && !o.on && !landed); go(0.6); assert.ok(o.on && landed === 3); near(o.list[2].p.distanceTo(V(2, 5, 0)), 0, 1e-9, 'in place'); o.burn(0.3); go(0.2); assert.ok(o.on); go(0.2); assert.ok(!o.on && o.list[0].black); go(1); assert.ok(!o.mesh.visible); go(1); assert.ok(!bits.mesh.visible, 'nothing left to draw');
  o.come(0.5); go(0.2); o.burn(0.3); go(1.5); assert.ok(!o.mesh.visible); o.come(0.5); go(0.7); assert.ok(o.on); for (let i = 0; i < 999; i++) bits.add(V(), V(), 1, 1, '#fff', '#fff', 0); assert.equal(bits.list.length, 150);
  // friends' platforms: what I say comes out the same, junk does not, and nobody can fill the forest with them
  p = make([], V(3, 4, 5)); p.setYaw(1.2); const s = p.slab(p.head); s.n = 7; const said = sayPlanks([s]), [back] = readPlanks(JSON.parse(JSON.stringify(said)), p.head); assert.ok(back.n === 7 && back.p.distanceTo(s.p) < 0.002 && back.q.angleTo(s.q) < 0.002);
  for (const junk of [null, 5, 'x', {}, [1], [[1, 2, 3]], [['1', 0, 0, 0, 0]], [[1, NaN, 0, 0, 0]], [[1, 1e9, 0, 0, 0]], [[1, null, 0, 0, 0]], [[-1, 0, 0, 0, 0]], [[0.5, 0, 0, 0, 0]], [{ length: 5 }]]) assert.deepEqual(readPlanks(junk, V()), [], JSON.stringify(junk)); assert.equal(readPlanks(Array(99).fill(said[0]), p.head).length, 2);
  const all = new Planks(sc, geo, new MeshBasicMaterial(), geo.clone().setAttribute('color', geo.attributes.position), () => {}), friend = { at: { hands: [{ p: V() }, { p: V(3, 4, 5) }] } }, tick = secs => { for (let t = 0; t < secs; t += dt) all.update(dt); };
  all.hear(friend, [back]); all.hear(friend, [back]); assert.equal(all.list.length, 1); tick(1); assert.ok(all.wood.count === 1 && !all.list[0].gone); all.hear(friend, []); tick(0.1); assert.ok(all.list[0].gone); tick(1.1); assert.ok(!all.list.length && !all.wood.visible); all.hear(friend, [{ ...back, n: 8 }]); tick(5.1); assert.ok(all.list[0].gone, 'falls by itself if they never say so');
  for (let n = 0; n < 500; n++) all.hear(friend, [{ ...back, n: 100 + n }]); assert.ok(all.list.length <= 8, 'a few at a time ' + all.list.length); }
// The Howler Games: the rules, as the host keeps them
{ const body = (x = 0, y = 0.5, z = 9) => { const head = V(x, y, z).add(CENTRE); return { head, hands: [V(-0.2, -0.1, 0).add(head), V(0.2, -0.1, 0).add(head)] }; }, ids = k => Array.from({ length: k }, (_, i) => 'player' + i);
  const start = (k, rnd = () => 0.5) => { const m = new Match(ids(k), 1, rnd), b = new Map(ids(k).map((id, i) => { const s = spot(m.map, m.players.get(id).spot).p.sub(CENTRE); return [id, body(s.x, 0.5, s.z)]; })); return { m, b, go(secs) { for (let t = 0; t < secs; t += 0.05) m.tick(0.05, b); } }; }, hold = (b, id, h, p) => b.get(id).hands[h].copy(p);
  for (const k of [1, 2, 5, 9, 16]) { const g = start(k); assert.equal([...g.m.items.values()].filter(o => o.kind === LOOSE_MENU).length, k); g.go(3); assert.ok(g.m.phase === 'count' && !g.m.act('player0', { e: 'grab', i: 1, h: 0 }, g.b)); g.go(4); assert.ok(g.m.phase === 'go' && g.m.items.size === k && [...g.m.items.values()].every(o => o.still), 'menus lie still ' + k); assert.equal(new Set([...g.m.players.values()].map(p => p.spot)).size, k); assert.ok(readView(JSON.parse(JSON.stringify(g.m.view())))); }
  const { m, b, go } = start(3); go(6.5 + RULES.mercy); const act = (id, e) => m.act(id, e, b), [one, two, three] = ids(3), at = i => m.items.get(i).p;
  assert.ok(!act(one, { e: 'grab', i: 1, h: 0 }), 'too far'); hold(b, one, 0, at(1)); assert.ok(act(one, { e: 'grab', i: 1, h: 0 })); assert.ok(!act(one, { e: 'grab', i: 2, h: 0 }), 'one thing for each hand');
  b.set(two, body(...b.get(one).hands[0].clone().sub(CENTRE).toArray())); assert.ok(!act(two, { e: 'grab', i: 1, h: 0 }), 'not at once'); go(0.6); assert.ok(act(two, { e: 'grab', i: 1, h: 0 }), 'snatched'); assert.ok(!act(one, { e: 'claim', i: 1 })); assert.ok(act(two, { e: 'claim', i: 1 })); assert.ok(m.players.get(two).menu && !m.items.has(1), 'safe on the arm');
  go(0.1); hold(b, one, 0, at(2)); assert.ok(act(one, { e: 'grab', i: 2, h: 0 })); b.set(one, body(13, 0.5, 0)); go(0.1); assert.ok(act(one, { e: 'drop', i: 2, v: [1e9, 0, 0] })); near(m.items.get(2).v.length(), RULES.throwing, 1e-6, 'throws are capped'); go(4); assert.ok(!m.items.has(2), 'gone in the lava');
  // crates: on the floor first, three hits, and a bar goes into any empty place, once
  m.crates.clear(); m.crates.set(90, { x: 9, z: 0, born: m.clock, left: 3 }); b.set(two, body(9, 0.6, 0.5)); assert.ok(!act(two, { e: 'hit', i: 90, h: 0 }), 'still up there'); go(10); m.rnd = () => 0.3; for (let i = 0; i < 3; i++) { assert.ok(act(two, { e: 'hit', i: 90, h: 0 }), 'hit ' + i); assert.ok(!act(two, { e: 'hit', i: 90, h: 0 }), 'not twice at once'); go(0.3); } assert.ok(!m.crates.has(90));
  const [bar, { kind }] = [...m.items].pop(); assert.ok(kind >= 0); go(1); hold(b, two, 1, at(bar)); assert.ok(act(two, { e: 'grab', i: bar, h: 1 })); assert.ok(!act(two, { e: 'slot', i: bar, s: 9 }) && !act(two, { e: 'slot', i: bar, s: 'length' }) && act(two, { e: 'slot', i: bar, s: 4 })); assert.deepEqual(m.players.get(two).slots, [-1, -1, -1, -1, kind]);
  const more = m.item(kind, b.get(two).hands[1]); assert.ok(act(two, { e: 'grab', i: more, h: 1 }) && act(two, { e: 'slot', i: more, s: 0 }), 'the same mod twice'); m.players.get(two).slots[0] = -1; m.rnd = () => 0.01; m.crates.set(91, { x: 9, z: 0, born: -99, left: 1 }); go(0.3); assert.ok(act(two, { e: 'hit', i: 91, h: 0 })); assert.equal([...m.items.values()].pop().kind, LOOSE_MENU, 'a new menu'); m.rnd = () => 0.5;
  // punches: each one taken makes the next 1.1 times harder
  b.set(one, body(9, 0.5, 1)); const q = m.players.get(one), flat = () => Math.hypot(q.knock.x, q.knock.z); let last = 0; for (let i = 0; i < 20; i++) { assert.ok(act(two, { e: 'punch', to: one, h: 0 })); assert.ok(!act(two, { e: 'punch', to: one, h: 0 }), 'not twice at once'); if (i) near(flat(), Math.min(RULES.most, last * 1.1), 1e-6, 'harder'); last = flat(); go(0.4); } assert.ok(last === RULES.most && q.knock.z > 0 && m.players.get(two).hits === 0); assert.ok(!act(two, { e: 'punch', to: two, h: 0 }) && !act(two, { e: 'punch', to: three, h: 0 }) && !act(two, { e: 'punch', to: '__proto__', h: 0 }));
  // junk
  for (const e of [null, 5, 'grab', [], {}, { e: 'grab' }, { e: 'grab', i: '1' }, { e: 'grab', i: NaN }, { e: 'claim', i: 1e99 }, { e: 'hit' }, { e: 'punch' }, { e: 'constructor' }]) assert.ok(!act(two, e)); assert.ok(!act('nobody', { e: 'punch', to: one, h: 0 })); const v = JSON.stringify(m.view()); assert.ok(v.length < 4000);
  for (const bad of [null, 5, [], {}, ...[['ph', 'x'], ['t', null], ['w', '<b>'], ['pl', [[1]]], ['pl', {}], ['it', [[1, 9, 0, 0, 0, '', 0]]], ['it', Array(65).fill([1, 0, 0, 0, 0, '', 0])], ['cr', [[1, 1e9, 0, 0, 1]]], ['cr', Array(99).fill([1, 0, 0, 0, 1])]].map(([k, x]) => ({ ...JSON.parse(v), [k]: x }))]) assert.equal(readView(bad), null, JSON.stringify(bad)?.slice(0, 80));
  // late ones watch, the lava ends it, what they held falls, the last one wins
  b.set('later', body()); const fresh = m.item(0, b.get(two).hands[0]); go(0.1); assert.ok(!m.players.get('later').alive && !act('later', { e: 'punch', to: one, h: 0 })); b.delete(three); go(0.1); assert.ok(!m.players.has(three) && m.phase === 'go'); hold(b, one, 0, at(fresh)); assert.ok(act(one, { e: 'grab', i: fresh, h: 0 }));
  b.set(one, body(15, LAVA, 0)); go(0.1); assert.ok(!m.players.get(one).alive && m.items.get(fresh)?.by !== one && m.phase === 'end' && m.winner === two && !act(one, { e: 'grab', i: fresh, h: 0 })); go(7.5); assert.ok(m.over);
  let seed = 0; const solo = start(1, () => Math.abs(Math.sin(++seed * 77))); solo.go(60); assert.equal(solo.m.phase, 'go'); assert.ok(solo.m.crates.size > 2 && solo.m.crates.size <= RULES.crates); solo.b.set('player0', body(15, LAVA, 0)); solo.go(0.1); assert.ok(solo.m.phase === 'end' && !solo.m.winner);
  // mercy: for a while after GO the host lets nobody punch or take things out of hands, but picking up, claiming and throwing loose ones away work
  { const g = start(2), [x, y] = ids(2), ask = (id, e) => g.m.act(id, e, g.b), meet = () => { g.b.set(x, body(0, 2, 0)); g.b.set(y, body(0, 2, 0.5)); for (const id of [x, y]) for (const k of [0, 1]) hold(g.b, id, k, V(0, 1.9, 0.2).add(CENTRE)); }; g.go(6.1); assert.ok(g.m.mercy); meet();
    const i = g.m.item(0, V(0, 1.9, 0.2).add(CENTRE)), k = g.m.item(LOOSE_MENU, V(0, 1.9, 0.2).add(CENTRE)); assert.ok(ask(x, { e: 'grab', i, h: 0 }) && ask(x, { e: 'grab', i: k, h: 1 }) && ask(x, { e: 'claim', i: k })); let t = 0; for (; g.m.t < RULES.mercy - 0.06; t++) { assert.ok(!ask(y, { e: 'grab', i, h: 0 }) && !ask(y, { e: 'punch', to: x, h: 1 })); g.go(0.05); } assert.ok(t > 300);
    const loose = [...g.m.items].find(([, o]) => !o.by)[0]; hold(g.b, y, 0, g.m.items.get(loose).p); assert.ok(ask(y, { e: 'grab', i: loose, h: 0 }) && ask(y, { e: 'drop', i: loose, v: [9, 2, 0] })); g.go(0.1); assert.ok(!g.m.mercy); const gone = g.m.items.get(loose); gone.p.set(15, 1, 0).add(CENTRE); let back = 0; for (let t = 0; t < 4; t += 0.05) { g.go(0.05); back ||= gone.p.distanceTo(gone.home) < 0.5; } assert.ok(back && g.m.items.has(loose), 'thrown in the mercy, so it comes back, also when that is over by then');
    meet(); assert.ok(ask(y, { e: 'grab', i, h: 0 }) && ask(y, { e: 'punch', to: x, h: 1 })); assert.equal(RULES.mercy, 19); }
  { const g = start(2), [x] = ids(2), put = (i, h) => { hold(g.b, x, h, g.m.items.get(i).p); return g.m.act(x, { e: 'grab', i, h }, g.b); }; g.go(6.1); const bar = g.m.item(0, V(9, 0.5, 0).add(CENTRE)); assert.ok(put(1, 0) && put(bar, 1)); g.b.set(x, body(15, LAVA, 0)); g.go(3);
    assert.ok(!g.m.players.get(x).alive && [1, bar].every(i => { const o = g.m.items.get(i); return o && !o.by && o.p.distanceTo(o.home) < 0.6; }), 'and it is not lost with somebody who falls in'); }
  // win streaks: who wins again and again has it harder
  for (const [k, size, weak] of [[0, 1, 0], [1, 1.1, 0], [5, 1.1, 0], [6, 1.2, 0.1], [9, 1.5, 0.4], [10, 1.6, 0.5], [99, 1.6, 0.5]]) { near(handicap(k).size, size, 1e-9, 'size'); near(handicap(k).weak, weak, 1e-9, 'weak'); }
  { const with_ = (sx, sy) => { const [x, y] = ids(2), m = new Match([x, y, 'third'], 1, () => 0.5, 0, new Map([[x, sx], [y, sy]])), b = new Map([[x, body(9, 0.5, 0)], [y, body(9, 0.5, 0.6)], ['third', body(-9, 0.5, 0)]]), go = s => { for (let t = 0; t < s; t += 0.05) m.tick(0.05, b); }; go(6.5 + RULES.mercy); m.crates.clear(); return { m, b, go, x, y, ask: (id, e) => m.act(id, e, b), give: (id, kind) => { const i = m.item(kind, b.get(id).hands[0]); assert.ok(m.act(id, { e: 'grab', i, h: 0 }, b)); return i; } }; };
    { const reach = s => { const { b, y, ask, x } = with_(0, s), h = b.get(y).head; b.get(x).hands[0].set(h.x, h.y - 0.2, h.z - 1.37); return ask(x, { e: 'punch', to: y, h: 0 }); }; assert.ok(!reach(0) && reach(1), 'a bigger target'); }
    for (const s of [1, 2]) { const { m, go, x, ask } = with_(s, 0); m.first = 70; for (const i of [70, 71]) m.crates.set(i, { x: 9, z: 0.3, born: 0, left: 3 }); assert.equal(ask(x, { e: 'hit', i: 70, h: 0 }), s < 2); go(0.3); assert.ok(ask(x, { e: 'hit', i: 71, h: 0 })); }
    { const m = new Match(ids(2), 1, () => 0.5), b = new Map(ids(2).map((id, i) => [id, body(0, 0.5, 9 + i)])); for (let t = 0; t < 12; t += 0.05) m.tick(0.05, b); assert.ok(m.crates.has(m.first)); }
    for (const [s, hits, limp] of [[3, 9, true], [3, 0, false], [2, 9, false]]) { const { m, go, x, y, ask, give } = with_(0, s), i = give(y, 0); m.players.get(y).hits = hits; assert.ok(ask(x, { e: 'punch', to: y, h: 0 })); assert.equal(!m.items.get(i).by, limp); assert.equal(readView(JSON.parse(JSON.stringify(m.view()))).players.get(y).limp, limp); assert.equal(!ask(y, { e: 'punch', to: x, h: 0 }), limp, 'useless arms'); go(RULES.limp + 0.1); assert.ok(ask(y, { e: 'punch', to: x, h: 0 })); }
    for (const s of [3, 4]) { const { go, x, y, ask, give } = with_(s, 0), i = give(y, 0); go(0.6); assert.equal(ask(x, { e: 'grab', i, h: 0 }), s < 4, 'no stealing'); }
    for (const s of [4, 5]) { const { x, ask, give, m } = with_(s, 0); m.players.get(x).menu = true; const i = give(x, 0); assert.equal(ask(x, { e: 'slot', i, s: 0 }), s < 5, 'no mods'); }
    { const hit = s => { const { m, x, y, ask } = with_(s, 0); ask(x, { e: 'punch', to: y, h: 0 }); const k = m.players.get(y).knock; return Math.hypot(k.x, k.z); }; near(hit(7), hit(5) * 0.8, 1e-9, 'weaker'); }
    // counted in matches with others only, and one that is lost ends it
    { const { m, b, go, x, y } = with_(4, 2); b.set(y, body(15, LAVA, 0)); b.set('third', body(15, LAVA, 0)); go(0.1); const all = readView(JSON.parse(JSON.stringify(m.view()))).players; assert.deepEqual([x, y, 'third'].map(id => all.get(id).streak), [5, 0, 0]); } const alone = new Match(['player0'], 1, () => 0.5, 0, new Map([['player0', 7]])); assert.equal(alone.players.get('player0').streak, 0);
    // sticky hands: nobody takes anything out of them, but only with the mod in the menu
    { const { m, go, x, y, ask, give } = with_(0, 0), i = give(y, 0); assert.ok(!ask(y, { e: 'stick', on: true }) && !ask(y, { e: 'stick', on: 1 })); m.players.get(y).slots[2] = MODS.indexOf('sticky-walls'); assert.ok(ask(y, { e: 'stick', on: true })); go(0.6); assert.ok(!ask(x, { e: 'grab', i, h: 0 })); assert.ok(ask(y, { e: 'stick', on: false }) && ask(x, { e: 'grab', i, h: 0 })); } }
  // the maps: everybody gets the same one, and never the same one twice in a row
  for (const mp of [3, -1, 0.5, '1', null, undefined]) assert.equal(readView({ ...JSON.parse(v), mp }), null); for (const last of [-1, 0, 1, 2]) { const got = new Set(Array.from({ length: 99 }, (_, i) => nextMap(last, () => i / 99))); assert.ok(!got.has(last) && got.size === (last < 0 ? 3 : 2)); }
  // on each of them you can stand at every start, get to the menus from everywhere, fall off, and crates and menus come down on something solid
  const ways = [i => { const a = Math.round(spot(0, i).yaw / (Math.PI / 2)) * Math.PI / 2; return [[a, 8, 0], [a, 4.5, 0], [a, 2.9, 0.5], [a, 1.9, 1], [a, 0, 1.5]]; }, i => { const a = (i >> 2) * Math.PI / 2; return [[a, 12, 0], [a, 7.9, 0], [a, 6.6, 0], [a, 4.9, 0], [a, 0.5, 0]]; }, i => { const s = Math.round(spot(2, i).yaw / (Math.PI * 2 / 3)) * Math.PI * 2 / 3; return [[s + 0.1, 9.6, 0], ...Array.from({ length: 7 }, (_, k) => [s + (k + 1) * 0.26, 8 - (k + 1) * 0.6, (k + 1) * 0.6]), [s + 1.9, 0.9, 4.4]]; }];
  for (const [map, { solids, name, drop }] of maps.entries()) {
    const aw = new ArenaWorld(map), player = () => { const r = new Player(aw); r.headL.set(0, 1, 0); rest(r); return r; }, menus = new Match(ids(16), 1, Math.random, map); assert.equal(readView(JSON.parse(JSON.stringify(menus.view()))).map, map);
    { const b = new Map(ids(16).map((id, i) => [id, { head: spot(map, i).p, hands: [V(), V()] }])); for (let t = 0; t < 3; t += 0.05) menus.tick(0.05, b); assert.ok([...menus.items.values()].length === 16 && [...menus.items.values()].every(o => o.still && o.p.y > CENTRE.y - 0.1), 'menus ' + name); }
    for (let i = 0; i < 300; i++) { const [x, z] = drop(() => rnd(0, 1)); assert.ok(Math.max(Math.abs(x), Math.abs(z)) < 17); for (const dx of [-0.35, 0, 0.35]) for (const dz of [-0.35, 0, 0.35]) { const top = V(x + dx, 12, z + dz).add(CENTRE), hit = aw.cast(top, 0, V(0, -1, 0), 20); assert.ok(hit && Math.abs(hit.point.y - CENTRE.y) < 0.01, `crate ${name} ${x} ${z} ${hit && hit.point.y - 100}`); } }
    for (let i = 0; i < 16; i++) {
      const s = spot(map, i), r = player(); r.spawn(s.p, s.yaw); run(r, 200); assert.ok(r.grounded && Math.abs(r.head.y - CENTRE.y - 0.74) < 0.06, `start ${name} ${i} ${r.head.y}`);
      for (const [a, far, y] of ways[map](i)) { const to = V(Math.sin(a) * far, y, Math.cos(a) * far).add(CENTRE); let near_ = 9; for (let k = 0; k < 72 * 9 && near_ > 0.3; k++) { const d = to.clone().sub(r.head).setY(0); near_ = d.length() + (r.head.y - to.y < 0.3 ? 9 : 0); const gap = map === 1 && far === 4.9 && Math.hypot(r.head.x, r.head.z) < 6.55; d.normalize().multiplyScalar(k % 110 > 85 ? -2 : 3.5); /* now and then a step back, for hands that hold on to an edge */ r.vel.x = d.x; r.vel.z = d.z; if (r.grounded && (to.y > r.head.y - 0.3 || gap)) r.vel.y = 5; r.step(1 / 72); } assert.ok(near_ <= 0.3, `${name}: from ${i} to ${a.toFixed(1)} ${far} ${y}, at ${r.head.clone().sub(CENTRE).toArray()}`); }
    }
    { const r = player(); r.spawn(V(18, 1, 0).add(CENTRE), 0); run(r, 200); assert.ok(r.head.y < CENTRE.y + LAVA); }
    // flailing about never gets anybody into something, nor anywhere they cannot get out of again
    for (let k = 0; k < 24; k++) { const r = player(), s = spot(map, k % 16), to = [V(), V()]; if (k % 3) { const a = rnd(0, 6.28), far = rnd(0, 9), p = V(Math.sin(a) * far, k % 3 === 1 ? 0.6 : 5.5, Math.cos(a) * far).add(CENTRE); r.spawn(solids.some(o => distance(o, p, n) < 0.2) ? s.p : p); } else r.spawn(s.p); let inside = 1; if (k % 2) r.reach = 1.8;
      run(r, 300, (_, i) => { if (i % 9 === 0) to.forEach(t => t.copy(dir()).multiplyScalar(rnd(0.2, 1.6)).add(r.headL)); r.handL.forEach((q, j) => q.lerp(to[j], 0.3)); if (i % 60 === 0) r.vel.add(dir().multiplyScalar(9)); for (const o of solids) inside = Math.min(inside, distance(o, r.lastHead, n)); }); assert.ok(inside > 0.05, `inside something on ${name}: ${inside}`);
      rest(r); let most = 0; for (let d = 0; d < 8 && most < 1; d++) { const from = r.head.clone(); run(r, 90, () => { r.vel.x = Math.sin(d * 2.4) * 3.5; r.vel.z = Math.cos(d * 2.4) * 3.5; if (r.grounded) r.vel.y = 5; }); most = Math.max(most, r.head.distanceTo(from)); } assert.ok(most >= 1, `stuck on ${name} at ${r.head.toArray()}`); }
  } }
// one buddy for a whole room: junk from others is nothing, the longest one stays for everybody, and the code never goes out
{ const a = Array(28).fill(0), ok = { s: 5, a, n: 1, t: 'hi' }; assert.deepEqual(readClaim(ok), ok); for (const bad of [null, 5, [], {}, { ...ok, s: -1 }, { ...ok, s: 'x' }, { ...ok, a: [1] }, { ...ok, n: 1.5 }, { ...ok, t: 5 }]) assert.equal(readClaim(bad), null); assert.equal(readClaim({ ...ok, t: 'x\n'.repeat(5000) }).t.length, 220);
  const list = [['b', { s: 5 }], ['a', { s: 5 }], ['c', { s: 9 }]]; assert.equal(owner(list)[0], 'a'); assert.equal(owner(list.reverse())[0], 'a'); assert.equal(owner([]), undefined); for (const s of ['it is AB2C3D!', 'a, b, 2, c, 3, d', 'A B-2.C 3 D']) assert.ok(!/b\W*2/i.test(secret(s, 'AB2C3D')), s); assert.equal(secret('hello', 'AB2C3D'), 'hello'); }
// Infection: who is it, who can slap whom, and when it is over
{ const go = (m, b, secs) => { for (let t = 0; t < secs && !m.over; t += 0.05) m.tick(0.05, b); }, body = (x, z, y = 0.5) => { const head = V(x, y, z); return { head, hands: [head.clone(), head.clone()] }; };
  const start = (k, rnd = () => 0) => { const ids = Array.from({ length: k }, (_, i) => 'player' + i), b = new Map(ids.map((id, i) => [id, body(i * 3, 0)])); const m = new Round(ids, 1, rnd); ids.forEach(id => assert.ok(m.act(id, { e: 'in' }, b))); m.tick(0, b); return { m, b, ids, slap(x, y) { b.get(ids[x]).hands[0].copy(b.get(ids[y]).head); return this.m.act(ids[x], { e: 'tag', to: ids[y], h: 0 }, b); } }; };
  for (const k of [2, 3, 9, 16]) assert.equal(start(k, () => 0.7).m.left().length, k - 1);
  const g = start(4), red = i => g.m.players.get(g.ids[i]).red; assert.ok(red(0)); assert.ok(!g.slap(0, 1), 'a head start'); go(g.m, g.b, 8.1); assert.ok(!g.slap(1, 2), 'only the infected'); assert.ok(!g.m.act('player0', { e: 'tag', to: 'player2', h: 0 }, g.b), 'too far'); assert.ok(g.slap(0, 1) && red(1) && !g.slap(0, 1)); assert.ok(!g.slap(1, 2), 'frozen first'); go(g.m, g.b, 3.1);
  // the shop shelters everybody for a while, not for ever
  g.b.set('player2', { ...body(0, 0), head: inShop(0, 0.5, 0) }); assert.ok(where(g.b.get('player2').head).shop && !g.slap(1, 2)); go(g.m, g.b, 19); assert.ok(!g.slap(1, 2)); go(g.m, g.b, 1.2); assert.ok(g.slap(1, 2) && g.m.phase === 'go'); go(g.m, g.b, 0.1); assert.ok(g.m.phase === 'end' && g.m.win.join() === 'player3'); assert.ok(!g.slap(0, 3)); go(g.m, g.b, 6.1); assert.ok(g.m.over);
  // two players, and time
  const two = start(2); go(two.m, two.b, 9); assert.equal(two.m.phase, 'go'); assert.ok(two.slap(0, 1)); go(two.m, two.b, 0.1); assert.ok(two.m.phase === 'end' && !two.m.win.length); const slow = start(3); go(slow.m, slow.b, TAG.long + 0.2); assert.deepEqual(slow.m.win, ['player1', 'player2']);
  // coming and going: late ones are infected, if the only infected one goes somebody else is it, and the last one left has won
  const c = start(4); go(c.m, c.b, 1); c.b.set('later', body(5, 5)); c.b.delete('player0'); go(c.m, c.b, 0.1); assert.ok(c.m.players.get('later').red && c.m.left().length === 3); c.b.delete('later'); go(c.m, c.b, 0.1); assert.equal(c.m.left().length, 2); assert.equal(c.m.phase, 'go'); const it = [...c.m.players].find(([, p]) => p.red)[0]; c.b.delete(it); go(c.m, c.b, 0.1); assert.ok(c.m.phase === 'go' && c.m.left().length === 1); c.b.delete([...c.m.players].find(([, p]) => p.red)[0]); go(c.m, c.b, 0.1); assert.ok(c.m.phase === 'end' && c.m.win.length === 1);
  const solo = new Round(['player0', BOT], 1, () => 0), sb = new Map([['player0', body(0, 0)], [BOT, body(3, 0)]]); solo.act('player0', { e: 'in' }, sb); go(solo, sb, 1); assert.equal(solo.phase, 'go'); assert.ok(solo.solo && !solo.over); sb.set('player1', body(1, 1)); go(solo, sb, 0.1); assert.ok(solo.over, 'practice stops when somebody comes');
  // junk
  for (const e of [null, 5, 'tag', {}, { e: 'tag' }, { e: 'tag', to: 5 }, { e: 'tag', to: '__proto__' }, { e: 'tag', to: 'player0' }]) assert.ok(!two.m.act('player0', e, two.b)); assert.ok(!two.m.act('nobody', { e: 'tag', to: 'player1' }, two.b)); const v = JSON.stringify(start(16).m.view()); assert.ok(v.length < 4000 && readRound(JSON.parse(v)));
  for (const bad of [null, 5, [], {}, ...[['ph', 'x'], ['t', null], ['win', 'me'], ['win', ['<b>']], ['pl', {}], ['pl', [[1, 0, 0, 0]]], ['pl', [['player0', 2, 0, 0]]], ['pl', Array(17).fill(['player0', 0, 0, 0])]].map(([k, x]) => ({ ...JSON.parse(v), [k]: x }))]) assert.equal(readRound(bad), null);
  // the armory: three mods each, for free and also the same ones. It starts when everybody is in, or after 20 seconds, and nobody is it before
  { const ids = ['player0', 'player1', 'player2'], b = new Map(ids.map((id, i) => [id, body(i * 3, 0)])), m = new Round(ids, 1, () => 0), ask = (id, e) => m.act(id, e, b); for (const k of [-1, MODS.length, 0.5, '0', null]) assert.ok(!ask('player0', { e: 'pick', k })); for (const k of [1, 1, 3]) assert.ok(ask('player0', { e: 'pick', k })); assert.ok(!ask('player0', { e: 'pick', k: 0 }), 'three'); assert.ok(!ask('player0', { e: 'tag', to: 'player1', h: 0 }));
    assert.ok(ask('player0', { e: 'in' }) && !ask('player0', { e: 'in' }) && !ask('player0', { e: 'pick', k: 0 })); go(m, b, 5); assert.ok(m.phase === 'arm' && m.left().length === 3); ask('player1', { e: 'pick', k: 2 }); const seen = readRound(JSON.parse(JSON.stringify(m.view()))); assert.deepEqual(seen.players.get('player0').mods, [1, 1, 3]); assert.ok(seen.players.get('player0').in && !seen.players.get('player1').in);
    b.set('later', body(9, 9)); go(m, b, 0.1); assert.ok(!m.players.get('later').red && ask('later', { e: 'pick', k: 0 })); go(m, b, 14.6); assert.equal(m.phase, 'arm'); go(m, b, 0.5); assert.ok(m.phase === 'go' && m.t < 0.5 && m.left().length === 3 && m.players.get('player1').mods.length === 1); assert.ok(!ask('player1', { e: 'pick', k: 0 })); assert.ok(m.players.get('player0').red && m.players.get('player0').free - m.clock > TAG.lead - 0.5, 'the head start begins now');
    const bad = (i, x) => { const o = JSON.parse(JSON.stringify(m.view())); o.pl[0][i] = x; return readRound(o); }; assert.ok(bad(4, [0]) && !bad(4, [0, 0, 0, 0]) && !bad(4, [MODS.length]) && !bad(4, 'x') && !bad(4, [-1]) && !bad(5, 2)); const gone = new Round(['player0', 'player1'], 1); go(gone, new Map([['player0', body(0, 0)]]), 0.1); assert.ok(gone.over && !gone.win.length, 'nobody left is no win'); }
  // and the room: closed, with a place for 16 and everything in reach
  { const w = new Room(), at = new Set(); for (let i = 0; i < 16; i++) { const r = new Player(w), s = seat(i); r.headL.set(0, 1, 0); rest(r); r.spawn(s.p, s.yaw); run(r, 150); assert.ok(r.grounded && Math.abs(r.head.y - 100.49) < 0.06); at.add(r.head.toArray().map(x => x.toFixed(1)).join()); r.reach = 2.6; run(r, 400, (_, k) => { if (k % 9 === 0) r.handL.forEach(h => h.copy(dir()).multiplyScalar(rnd(0.2, 1.6)).add(r.headL)); if (k % 60 === 0) r.vel.add(dir().multiplyScalar(20)); }); assert.ok(Math.abs(r.head.x) < 5 && Math.abs(r.head.z) < 4 && r.head.y > 100 && r.head.y < 103.2, 'out of the armory'); }
    assert.equal(at.size, 16); for (const o of targets) assert.ok(Math.abs(o.solid.p.y - 100.5) < 0.5 && walls.every(s => distance(s, o.solid.p, n) > 0.05)); assert.deepEqual(targets.slice(0, 6).map(o => o.k), [0, 1, 2, 3, 4, 5]); }
  // the bot gets away from somebody who stands still, catches them if it is its turn, and never falls into the cave
  for (const chase of [false, true]) for (const [x, z] of [[0, 5], [-6, -6], [20, 8]]) { const r = new Runner(), foe = V(x, 0.5, z); let best = 99, low = 9; for (let i = 0; i < 72 * 20; i++) { r.step(1 / 72, foe, chase, false); best = Math.min(best, r.far); low = Math.min(low, r.P.head.y); } assert.ok(low > 0.2 && Math.hypot(r.P.head.x, r.P.head.z) < 42 && (chase ? best < 0.8 : r.far > 9), `bot ${chase} ${x} ${z}: ${best} ${r.far} ${low}`); } }
// three matches in a row, started and ended the way the game does, with a friend whose headset is asleep after the first: nobody wins against that, and nothing is left over
{ const was = globalThis.document; globalThis.document = { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => {}, set: () => true }) }) };
  const P = make([], V(0, 1, 5)), friend = { to: { head: { p: V() }, hands: [{ p: V() }, { p: V() }] } }, awake = new Map(), said = [], room = { connected: () => true, hosting: () => true, tell: s => said.push(s) }, scene = new Scene();
  class Test extends Mode { kind = 'test'; make(n) { return new Match([...this.bodies().keys()], n); } read(s) { return readView(s); } news(v) { return v; } apply(s) { this.s = s; this.on = true; } leave() { this.on = false; this.s = null; this.post.rest = performance.now() / 1000; } }
  const g = new Test({ awake, ME: 'mememe', P, peers: new Map([['friend', friend]]), net: () => room, forest: scene, hands: [], thud() {}, buzz() {}, say() {} }, V(), 0, ['A'], '#fff'); g.other = { busy: false };
  const put = (o, x, y, z) => { const p = V(x, y, z).add(CENTRE); o.copy(p); }, go = (secs, sleeps) => { for (let t = 0; t < secs; t += 0.05) { if (!sleeps) awake.set('friend', performance.now() / 1000); g.told = -9; g.run(0.05); } }, round = sleeps => { if (sleeps) awake.delete('friend'); else awake.set('friend', performance.now() / 1000); put(P.head, 0, 0.5, 9); put(friend.to.head.p, 3, 0.5, 9); g.post.rest = -99; g.begin(); go(7, sleeps); };
  round(false); const first = g.match; assert.equal(first.players.size, 2); go(20, false); assert.ok(g.s.phase === 'go'); put(friend.to.head.p, 15, LAVA, 0); first.players.get('mememe').hits = 9; go(0.2, false); assert.ok(g.s.phase === 'end' && g.s.winner === 'mememe'); go(7.2, false); assert.ok(!g.busy && said.at(-1) === null); g.begin(); assert.ok(!g.match, 'a moment of rest');
  for (const sleeps of [true, false]) { round(sleeps); const m = g.match; assert.ok(m && m !== first && m.players.size === (sleeps ? 1 : 2)); for (const p of m.players.values()) assert.ok(p.alive && !p.menu && !p.hits && p.slots.every(s => s === -1)); assert.equal(m.items.size, m.players.size); go(40, sleeps); assert.ok(g.s.phase === 'go' && !g.s.winner, 'never won by itself'); put(P.head, 15, LAVA, 0); go(0.2, sleeps); assert.ok(g.s.phase === 'end' && g.s.winner === (sleeps ? '' : 'friend')); go(7.2, sleeps); assert.ok(!g.busy); }
  globalThis.document = was; }
// sticky hands hold on to the edges of platforms, from half as far again, and hang there until the hand opens or the fuel is gone
{ const top = box(V(0, 9, 0), V(2, 0.1, 2)), hang = (gap, sticky = true, list = [top], fuel = 5) => { const p = make(list, V(2 + gap + 0.25, 8.75, 0)); p.sticky = sticky; p.grab = [true, false]; p.headL.set(0, 1, 0); p.handL[0].set(-0.25, 1.35, 0); p.handL[1].set(0.3, 0.9, 0); p.fuel['sticky-walls'] = fuel; p.hands[0].copy(p.hand(0)); return p; };
  for (const [gap, holds] of [[0.07, true], [0.14, true], [0.17, false]]) { const p = hang(gap); run(p, 72); assert.equal(p.head.y > 8.6, holds, `edge ${gap}: ${p.head.y}`); if (holds) { assert.ok(p.fuel['sticky-walls'] < 4.2); const y = p.head.y; for (let i = 0; i < 40; i++) { p.handL[0].y -= 0.01; p.step(dt); } near(p.head.y, y + 0.4, 0.03, 'climbs up'); p.grab[0] = false; run(p, 72); assert.ok(p.head.y < y - 1, 'lets go'); } }
  { const p = hang(0.1, false); run(p, 72); assert.ok(p.head.y < 7, 'only sticky ones'); } { const p = hang(0.1, true, [top], 1); run(p, 72 * 2); assert.ok(p.head.y < 7, 'until they are dry'); }
  { const p = make([top, box(V(3, 9, 0), V(1, 0.1, 2))]); p.world.focus(V(2, 9.1, 0)); assert.ok(!p.edge(V(2, 9.15, 0)), 'a seam is no edge'); assert.ok(p.edge(V(4, 9.15, 0))); }
  for (const [m, { solids }] of maps.entries()) { const w = new ArenaWorld(m), p = new Player(w); let n_ = 0; for (let k = 0; k < 60; k++) { const a = k / 60 * 6.283, from = V(Math.sin(a) * 25, 99.9, Math.cos(a) * 25); w.near = solids; const hit = w.cast(from, 0, V(-Math.sin(a), 0, -Math.cos(a)), 24); if (!hit) continue; if (p.edge(hit.point.addScaledVector(hit.normal, 0.06).setY(100.02))) n_++; } assert.ok(n_ > (m === 1 ? 10 : 50), 'edges of map ' + m + ': ' + n_); } }
// more than one of the same mod
{ const p = make(); p.many = { fly: 3, 'long-arms': 2, platforms: 1, 'sticky-walls': 0 }; run(p, 9); assert.deepEqual(p.fuel, { fly: 18, 'sticky-walls': 5, platforms: 5, 'banana-blaster': 2 }); near(p.armLength, 2.2, 1e-9, 'long'); p.many['long-arms'] = 5; assert.equal(p.armLength, 2.6); p.many = {}; p.spawn(V(0, 20, 0)); p.step(dt); assert.equal(p.fuel.fly, 6); assert.equal(p.armLength, 1.8); }
// flailing inside never goes through a wall
let shopHead = 1, shopHand = 1, visits = 0;
for (let round = 0; round < 42; round++) {
  p = new Player(world); p.headL.set(0, 1, 0); rest(p); p.spawn(inShop(...[[6.5, 1, 4], [0, 1.5, 0], [0, 1.5, -5], [6, 1, -11.1], [-8.7, 2, 0.5], [-3, 1, 5.6], [-12.4, 1, -5]][round % 7])); const to = [V(), V()];
  run(p, 500, (k, i) => {
    if (round % 8 > 3 && i % 90 === 0) p.reach = p.reach > 1 ? 1 : 1.8; // long arms too, switched in the middle of it
    mess(round, i);
    if (i % 9 === 0) to.forEach(t => t.copy(dir()).multiplyScalar(rnd(0.2, 1.6)).add(p.headL)); p.handL.forEach((h, j) => h.lerp(to[j], 0.3)); if (i % 40 === 0) p.vel.add(dir().multiplyScalar(25));
    if (!i || !where(p.lastHead).shop) return; visits++; for (const s of shop) { shopHead = Math.min(shopHead, distance(s, p.lastHead, n)); p.hands.forEach(h => { shopHand = Math.min(shopHand, distance(s, h, n)); }); }
  });
  const at = local(p.head); if (round % 7) assert.ok(where(p.head).shop || at.z > 5 && at.y < 20, 'left the shop ' + at.toArray());
}
console.log({ shopSpots: seen.size, visits, shopHead, shopHand }); assert.ok(shopHead > 0.05 && shopHand > 0, 'tunnelled in the shop');
// a WebXR orientation is not a three Quaternion: multiplying by it gives NaN, which hid the whole avatar in VR
assert.doesNotMatch(readFileSync(new URL('./index.html', import.meta.url), 'utf8'), /ultiply\([^()]*\.transform\.orientation/, 'copy the orientation into a Quaternion first');
/* ---------- the vent, the codes and the jester ---------- */
{ // the vent is shut without a code, the jester's door without his, and nobody gets out of there
  const w = new Den(PIT), walk = (open, jester) => { w.open_ = open; w.jester = jester; const P = new Player(w); P.headL.set(0, 1, 0); P.spawn(inWorld(-2.6, 0.6, 1.5), 0);
    for (const [x, z] of [[-2.6, 4.1], [2.95, 4.1], [2.95, 9], [1, 11.2], [-5, 11.2], [-16, 11.2], [-16, 16], [-24, 16], [-29, 8.3], [-34.5, 8.4], [-34.5, 19], [-31, 19], [-25, 19]]) { let t = 0; for (; t < 900; t++) { const at = toShop(P.head); if (Math.hypot(x - at.x, z - at.z) < 0.25) break; const g = inWorld(x, 0, z).sub(P.head).setY(0).normalize().multiplyScalar(3.5), k = 1 - Math.exp(-14 / 60); P.vel.x += (g.x - P.vel.x) * k; P.vel.z += (g.z - P.vel.z) * k; P.handL.forEach((h, i) => h.set(i ? 0.24 : -0.24, 0.7, -0.08)); if (P.grounded && t % 60 === 59) P.vel.y = 5; P.step(1 / 60); const y = w.hop(P.head); if (y) shift(P, y); } if (t === 900) break; } return inDen(P.head) ? area(P.head) : 'shop'; };
  assert.deepEqual([walk(false, false), walk(true, false), walk(true, true)], ['shop', 'room', 'play']);
  for (const reach of [1, 1.6, TALL]) { const P = new Player(w); P.reach = reach; w.far = 10; let most = 0; for (const [x, y, z] of [[-2.6, 0.6, 4.1], [2, 1, 11], [-7, 1, 11.2], [-24, 2, 15]]) { P.headL.set(0, 1, 0); P.spawn(inWorld(x, y + HIGH, z), 0); const aim = [V(), V()]; for (let i = 0; i < 4000; i++) { if (i % 20 === 0) aim.forEach(a => a.set(rnd(-0.8, 0.8), rnd(0.2, 1.6), rnd(-0.8, 0.8))); P.handL.forEach((h, j) => h.lerp(aim[j], 0.2)); P.step(1 / 60); const up = w.hop(P.head); if (up) break; assert.ok(inDen(P.head) && free(w, P.head.clone().setY(P.head.y + 0.1)) || w.near.length, 'in the den'); const at = toShop(P.head); most = Math.max(most, at.y); assert.ok(at.y > HIGH - 0.2 && at.y < HIGH + 11.1 && at.x > -38.1 && at.x < 6.1 && at.z > -1.9 && at.z < 24.3, 'fell out of the den at ' + at.toArray()); } } }
  // glong arms and the forest
  { const P = new Player(w); P.reach = TALL; P.headL.set(0, 1, 0); P.spawn(SPAWN.clone(), 0); const aim = [V(), V()]; for (let i = 0; i < 30000; i++) { if (i % 15 === 0) aim.forEach(a => a.set(rnd(-0.8, 0.8), rnd(0, 1.5), rnd(-0.8, 0.8))); P.handL.forEach((h, j) => h.lerp(aim[j], 0.25)); P.step(1 / 60); assert.ok(P.head.y > -30 && Math.hypot(P.head.x, P.head.z) < 60, 'glong arms left the map'); } }
  // the human car, driven by nobody who can drive
  let wall = 0; for (let n = 0; n < 24; n++) { const a = n * 2.4, r = 6 + n; let p = V(Math.sin(a) * r, 0.5, Math.cos(a) * r); w.focus(p, 4); const c = new Drive(p, V(0, 0, -1)), want = V(0, 0, -1); c.out(w); for (let i = 0; i < 2400; i++) { if (i % 90 === 0) want.copy(dir()).setY(0).normalize(); c.step(w, want, 1 / 60); if (where(c.p).shop || Math.hypot(c.p.x, c.p.z) > 53) break; /* there the game takes the car away, and sends him home from over the edge like everybody */ if (c.on && c.n.y < 0.3) wall++; const { x, y, z } = c.p; assert.ok(Number.isFinite(x + y + z + c.f.length()) && Math.hypot(x, z) < 56 && y < 40 && (y > 0.3 || w.open(c.p)), 'the car is at ' + [x, y, z]); } } console.log({ wall }); assert.ok(wall > 100, 'it drives up walls');
  // a painted tunnel comes out on the other side, with room to stand
  let many = 0; for (let i = 0; i < 40; i++) { const u = V(Math.sin(i / 40 * 6.283), 0, Math.cos(i / 40 * 6.283)), one = painting(w, u.clone().multiplyScalar(39).setY(1.2), u); if (!one) continue; const two = otherSide(w, one); assert.ok(two, 'no other side'); assert.ok(free(w, one.out) && free(w, two.out) && one.p.distanceTo(two.p) > 60); many++; } console.log({ many }); assert.ok(many > 10);
}
{ // codes: nothing but the right one opens anything, and a signature is good once, for one room, one friend and one sender
  assert.deepEqual(Object.keys(ADMINS).sort(), ['gamemaster', 'jester']); assert.ok(Object.values(ADMINS).every(a => a === '' || /^v1(\.[\w-]+)+$/.test(a)), 'only locked keys, never a code'); const code = 'only for this test ' + nonce(), blob = await newCode(code), other = await newCode(code + '!'); assert.ok(!blob.includes('test')); assert.equal(await unlock('wrong code here 123', blob), null); assert.equal(await unlock(code, ''), null); const mine = await unlock(code, blob), key = mine, far = await unlock(code + '!', other); assert.ok(key);
  const gate = new Gate({ jester: blob, gamemaster: '' }), body = (n, more) => JSON.stringify({ r: 'jester', id: 'him', c: 'room', n, w: { me: gate.nonce }, s: 1, e: [], ...more }), packet = async (n, more, k = key) => { const s = body(n, more); return [s, await sign(k, s)]; }, read = (j, from = 'him') => gate.read(from, j, 'me', 'room');
  const good = await packet(5); assert.ok(await read(good)); assert.equal(await read(good), null, 'replayed'); assert.equal(await read(await packet(4)), null, 'older'); assert.equal(await read(await packet(6), 'her'), null, 'somebody else sends it'); assert.equal(await read(await packet(7, { c: 'elsewhere' })), null); assert.equal(await read(await packet(8, { w: { me: 'old' } })), null); assert.equal(await read(await packet(9, {}, far)), null, 'another key'); assert.equal(await read(await packet(10, { r: 'gamemaster' })), null, 'another role');
  const bent = await packet(11); bent[0] = bent[0].replace('"s":1', '"s":2'); assert.equal(await read(bent), null, 'changed on the way'); for (const j of [null, 5, 'x', [], ['{', 'x'], [{}, []], ['null', 'AAAA'], [body(12), '!!'], [body(12), 5]]) assert.equal(await read(j), null); assert.ok(await read(await packet(13)));
}
{ // what the jester says is only believed if it makes sense, and only does something to somebody it can reach
  for (const s of [null, 5, {}, { l: 9, t: 0, f: 0, u: null }, { l: 0, t: 7, f: 0, u: null }, { l: 0, t: 1, f: 0, u: [[0, 0, 0, 0, 0, NaN], [0, 0, 0, 0, 0, 1]] }, { l: 0, t: 1, f: 0, u: [[0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 1]] }, { l: 0, t: 1, f: 0, u: 'x' }]) assert.equal(readState(s), null); assert.deepEqual(readState({ l: 5, t: 1, f: 0, u: null }), { tool: 1, flicker: false, tunnel: null, hat: true, rgb: false, title: true });
  for (const e of [null, {}, { i: 1, k: 'kick' }, { i: 1, k: 'slam', p: [1, 2] }, { i: 1, k: 'slam', p: [1, 2, 1e9] }, { i: 1, k: 'ram', to: 'me', v: [1, 'a', 2] }, { i: 0, k: 'boo', to: 'me' }, { i: 1, k: 'boo', to: 5 }]) assert.equal(readEvent(e), null);
  const him = V(0, 0.5, 2), me = V(0, 0.5, 0.5), slam = { k: 'slam', p: V(0, 0, 0.6) }, ok = { mine: 'me', busy: false, seated: false, waited: 99 }, st = tool => ({ tool }), ram = { k: 'ram', to: 'me' }, boo = { k: 'boo', to: 'me' };
  assert.ok(reaches_(slam, st(HAMMA), him, me, ok) && reaches_(ram, st(CARR), him, me, ok) && reaches_(boo, st(BOO), him, me, ok)); assert.ok(!reaches_(slam, st(0), him, me, ok) && !reaches_(slam, st(HAMMA), him, me, { ...ok, busy: true }) && !reaches_(slam, st(HAMMA), him, me, { ...ok, waited: 0.1 }) && !reaches_(slam, st(HAMMA), V(0, 0.5, 9), me, ok) && !reaches_(slam, st(HAMMA), him, V(3, 0.5, 2), ok) && !reaches_(ram, st(CARR), him, me, { ...ok, mine: 'her' }) && !reaches_(ram, st(CARR), him, me, { ...ok, seated: true }));
  const shopper = inWorld(0, 0.6 , 0).setY(0.6); assert.ok(where(shopper).shop && !reaches_({ k: 'boo', to: 'me' }, st(BOO), him, shopper, ok), 'nobody is bothered in the shop'); for (const v of [V(), V(1e2, 5, 0), V(0, 0, 3)]) { const k = knock(v); assert.ok(k.y === 6 && Math.hypot(k.x, k.z) >= 6.99 && Math.hypot(k.x, k.z) < 15.01); }
  assert.ok(tall(-1) === 1 && tall(0) === 1 && tall(0.5) < 0.15 && tall(4) < 0.5 && tall(6) > 0.5 && tall(10) === 1);
}
{ // the colour wheel
  for (const c of ['#123456', '#ff008e', '#b48f58', '#000000', '#ffffff']) assert.equal(mix(...unmix(c)), c); let now = '', kept = 0; const w = new Wheel({ colour: () => now, set: (c, done) => { now = c; kept += done; } }), at = (u, v) => inWorld(-3.3, 1.03 + v, 1.225 - u).setY(1.03 + v + PLACE.y);
  for (let i = 0; i < 300; i++) { const c = w.pick(rnd(-1.3, 1.3), rnd(-0.8, 0.8)); assert.ok(c === null || c === '' || isColour(c)); } assert.ok(w.touch(0, at(-0.1, -0.05)) && !w.touch(0, at(-0.12, -0.05)) && isColour(now) && !kept); w.touch(0, at(-0.1, 3)); assert.equal(kept, 1, 'kept when the hand leaves'); w.touch(1, at(0.9, -0.05)); assert.equal(now, '', 'the own fur again');
}
// the banana: it stretches, sticks, pulls tight and swings the body, twice until there is ground again
{ const F = 'banana-blaster', roof = box(V(0, 12, 0), V(40, 0.5, 40)), up = V(0, 1, -1); p = make([roof], V(0, 5, 0)); assert.ok(p.shoot(p.head, up) && !p.shoot(p.head, up), 'one at a time'); assert.equal(p.fuel[F], 2, 'only counts when it sticks'); let low = 99, fast = 0; const from = p.head.clone(), hook = p.rope.p.clone(); near(hook.y, 11.5, 1e-6, 'on the ceiling');
  run(p, 110, () => { low = Math.min(low, p.head.y); fast = Math.max(fast, p.vel.length()); }); assert.ok(p.rope.on && p.fuel[F] === 1 && low > 3.5 && p.head.z < from.z - 4 && fast < TUNE.banana.top + 0.5, `swings ${low} ${p.head.z} ${fast}`); near(p.rope.len, hook.distanceTo(from) * TUNE.banana.tight, 0.4, 'pulled tight'); assert.ok(p.head.distanceTo(hook) < p.rope.len + 1.5, 'holds');
  p.release(); run(p, 5); p.shoot(p.head, up); run(p, 40); assert.ok(p.rope.on && p.fuel[F] === 0); p.release(); assert.ok(!p.shoot(p.head, up), 'two swings'); run(p, 300); assert.equal(p.fuel[F], 2, 'the ground brings them back');
  p = make([roof]); run(p, 20); p.shoot(p.head, V(0, 1, -0.3)); run(p, 60); assert.ok(p.rope.on && !p.floor && p.fuel[F] === 1, 'the first one from the ground counts too'); p.many = { [F]: 2 }; p.spawn(V(0, 0.49, 0)); run(p, 20); assert.equal(p.fuel[F], 4, 'each copy brings two');
  p = make(); p.shoot(p.head, up); run(p, 60); assert.ok(p.rope && !p.rope.on && p.fuel[F] === 2 && p.vel.length() < 0.3, 'a miss costs nothing and pulls nothing'); p = make([Object.assign(box(V(0, 12, 0), V(40, 0.5, 40)), { slick: true })]); p.shoot(p.head, V(0, 1, 0)); run(p, 60); assert.ok(!p.rope.on, 'nor does smooth stone hold it');
  p = make([], V(0, 4, 0)); const s = p.slab(V(0, 8, 0)); p.shoot(p.head, V(0, 1, 0)); run(p, 30); assert.ok(p.rope.on); p.world.extra = p.world.extra.filter(o => o !== s); p.step(dt); assert.equal(p.rope, null, 'a platform that is gone lets go');
  p = make([roof]); p.plus = { [F]: 0.5 }; p.shoot(p.head, V(1, 0.01, 0)); near(p.rope.p.x, 18, 0.01, 'further with more strength');
  // pulled about in the shop and the trophy room it never ends up in a wall
  for (const [x, z] of [[2, -6], [6.5, 1], [-8.7, 1.5]]) { p = new Player(new Land(PIT)); p.headL.set(0, 1, 0); rest(p); p.spawn(inShop(x, 0.6, z)); run(p, 20); for (let i = 0; i < 1500; i++) { p.fuel[F] = 2; if (i % 50 === 0) { p.release(); p.shoot(p.head, dir()); } p.step(dt); assert.ok([p.head.x, p.head.y, p.head.z].every(Number.isFinite)); const a = local(p.head); if (i % 50 === 49 && x < 0) assert.ok(where(p.head).trophy || where(p.head).shop, `out at ${a.toArray()}`); assert.ok(!shop.some(o => distance(o, p.head, n) < TUNE.headR - 0.12), `in a wall at ${a.toArray()}`); } }
  for (let i = 0; i < 6; i++) { p = new Player(new Land(PIT)); p.headL.set(0, 1, 0); rest(p); p.spawn(SPAWN); for (let k = 0; k < 1500; k++) { p.fuel[F] = 2; if (k % 60 === 0) { p.release(); p.shoot(p.head, dir().add(V(0, 0.5, 0))); } p.step(dt); assert.ok(p.head.y > (p.world.open(p.head) ? PIT.floor : 0), 'under the ground'); } } }
// what friends say about theirs
// the mods friends see: what is said comes back, and nonsense is no mods or not too much of them
{ const q = make(); q.many = { fly: 2, 'long-arms': 1 }; q.reach = 1.8; q.fuel.fly = 7; q.fuel['sticky-walls'] = 0; const back = readMods(JSON.parse(JSON.stringify(sayMods({ fly: true, 'long-arms': true, 'sticky-walls': true, platforms: true }, q, 103))));
  assert.deepEqual(back, { on: { 'long-arms': true, fly: true, 'sticky-walls': true }, long: 1.8, fuel: { fly: 4, 'sticky-walls': 0 }, flaps: 3 }); const none = readMods(sayMods({}, q, 0)); assert.ok(!Object.values(none.on).some(Boolean) && none.long === 1);
  for (const junk of [undefined, null, 5, 'x', {}, [], [1, 2, 3], [1, 2, 3, '4'], [NaN, 1, 1, 1], [18.5, 1, 1, 1], [1, 1, 1, 1, 1], { length: 4 }]) assert.deepEqual(readMods(junk), none); const most = readMods([1e9, 1e9, 1e9, -1e9]); near(most.long, 3.4, 1e-9); assert.deepEqual(most.fuel, { fly: 6, 'sticky-walls': 5 }); }
{ const at = V(1, 2, 3), rope = { p: V(5, 6, 7), on: true }, a = readBanana(JSON.parse(JSON.stringify(sayBanana(true, rope))), at); assert.ok(a.stuck && a.to.distanceTo(rope.p) < 1e-9 && readBanana(sayBanana(true, null), at) && !readBanana(sayBanana(false, rope), at)); for (const junk of [undefined, null, 0, 2, true, 'x', {}, [], [1, 2, 3], [1, 2, '3', 1], [1e9, 0, 0, 1], [NaN, 0, 0, 1], [0, 0, 0, 1, 1]]) assert.equal(readBanana(junk, at), null); }
// the steam menu: empty at first, at most two of the same, and nothing in it is on by itself
{ let kept; const save = s => { kept = s; }, buy = (w, i, t) => { w.press(i, t); return w.press(i, t + 2); }, B = MODS.indexOf('banana-blaster'); let w = new Wallet(null, save); assert.ok(buy(w, STEAM, 0) && w.menu === STEAM && w.slots.length === SLOTS && w.slots.every(s => s === -1)); assert.ok(buy(w, 'fly', 9) && !w.flip('fly'), 'not in the menu yet'); assert.ok(w.put(1, 5) && !w.put(1) && !w.put(0) && !w.put(9) && w.flip('fly'));
  assert.ok(w.says('fly', 20) === 'price' && buy(w, 'fly', 20) && w.copies('fly') === 2 && w.says('fly', 30) === 'owned' && !w.press('fly', 30), 'room for a second one, not a third'); assert.ok(w.put(1) && w.slots[0] === 1 && !w.put(1)); assert.ok(w.move(0, 7) && w.slots[7] === 1 && w.slots[0] === -1 && !w.move(0, 1) && !w.move(5, 99) && !w.move(5, -1)); w.out(7); assert.ok(w.on.has('fly')); w = new Wallet(kept, save); assert.ok(w.slots[5] === 1 && w.on.has('fly') && w.menu === STEAM, 'kept'); w.out(5); assert.ok(!w.on.has('fly') && !new Wallet(kept).on.size, 'taken out it is off');
  w = new Wallet(null, save); buy(w, MENU, 0); buy(w, 'platforms', 9); w.flip('platforms'); assert.ok(w.says('platforms', 15) === 'owned' && buy(w, BUNDLE, 20)); assert.equal(w.coins, 9999999 - 500 - 300 - 3500); assert.ok(w.menu === STEAM && !w.on.size && w.copies('platforms') === 2 && MODS.every(m => w.copies(m) >= 1) && w.copies('fly') === 1); assert.ok(w.says(BUNDLE, 30) === 'owned' && w.says(MENU, 30) === 'use' && w.press(MENU, 31) && w.says(MENU, 32) === 'in-use' && w.slots.length === MODS.length && w.says(STEAM, 32) === 'use'); assert.ok(buy(w, 'fly', 40) && w.copies('fly') === 2 && w.says(STEAM, 50) === 'use' && w.press(STEAM, 50) && w.menu === STEAM);
  w = new Wallet(JSON.stringify({ owned: [STEAM, 'fly'], two: ['fly', 'platforms', 'x'], menu: MENU, on: ['fly', 'platforms'], steam: { slots: [1, 1, 1, 3, 'x', -5, 1e9, null, 1], size: 99, panel: 'red', plus: { fly: 9, platforms: -1, 'long-arms': '1' }, tint: { fly: '#12345g', platforms: '#00ff00' } } })); assert.deepEqual(w.slots, [1, 1, -1, -1, -1, -1, -1, -1]); assert.ok(w.menu === STEAM && w.copies('platforms') === 0 && w.steam.size === SIZES[1] && w.steam.panel === '' && w.steam.tint.fly === '' && w.steam.tint.platforms === '#00ff00'); assert.deepEqual(MODS.map(m => w.steam.plus[m]), [0, PLUS, 0, 0, 0], 'never stronger than half as much again');
  for (const junk of ['{"steam":5}', '{"steam":{"slots":7,"tint":3,"plus":"x"}}', '{"two":5,"menu":"steam-menu"}', '{"steam":[]}']) { w = new Wallet(junk); assert.ok(w.menu === MENU && w.steam.slots.every(s => s === -1) && w.steam.size === 1 && !w.two.size); }
  p = make(); p.many = { 'long-arms': 1 }; p.plus = { 'long-arms': PLUS, fly: PLUS, 'sticky-walls': PLUS, platforms: PLUS }; near(p.armLength, 2.2, 1e-9, 'half as much again'); assert.ok(p.full('sticky-walls') === 7.5 && p.full('fly') === 6 && p.slab(V(0, 1, 0)).last === TUNE.slabLast * 1.5);
  // what is where on its plate: nothing overlaps, and everything can be reached on both pages and in the settings
  const found = [[0, 0], [1, 0], [0, 1]].map(([page, leaf]) => { const all = new Set(); for (let u = -0.3; u < 0.3; u += 0.004) for (let v = -0.32; v < 0.25; v += 0.004) { const o = onPlate(u, v, page, leaf); if (o) all.add(['slot', 'shelf', 'pick'].includes(o[0]) ? o.join() : o[0]); } return [...all].sort().join(' '); });
  for (const leaf of [0, 1]) assert.equal(found[leaf * 2], ['gear', 'turn', ...MODS.map((_, i) => 'shelf,' + i), ...[0, 1, 2, 3].map(i => 'slot,' + (leaf * 4 + i))].sort().join(' ')); assert.equal(found[1], ['fade', 'gear', ...['', ...MODS].map((_, i) => 'pick,' + i), 'plain', 'round', 'slide'].sort().join(' ')); assert.ok(B === 4);
  // hands on it: pressing, moving, swapping, taking out
  w = new Wallet(JSON.stringify({ owned: [STEAM, ...MODS], two: ['fly'] })); const o = Object.assign(Object.create(SteamMenu.prototype), { wallet: w, p: 1, page: 0, leaf: 0, pick: 0, held: null, was: [false, false], on: '', last: null, sound() {}, say() {}, puff() {}, group: { quaternion: p.q, localToWorld: v => v }, flip: i => w.flip(MODS[w.slots[i]]) }), at = (kind, k) => { for (let u = -0.3; u < 0.3; u += 0.004) for (let v = -0.32; v < 0.25; v += 0.004) { const f = onPlate(u, v, o.page, o.leaf); if (f && f[0] === kind && (k === undefined || f[1] === k)) return V(u, v, 0); } }, tap = a => { o.input(a, true, false); o.input(a, true, false); o.input(null, false, false); }, drag = (a, b) => { o.input(a, false, true); o.input(b, false, true); o.input(b, false, false); o.input(null, false, false); };
  tap(at('shelf', 0)); assert.equal(w.slots[0], 0); tap(at('slot', 0)); assert.ok(w.on.has('long-arms')); tap(at('slot', 0)); assert.ok(!w.on.has('long-arms'), 'one press is one press'); drag(at('shelf', 1), at('slot', 3)); drag(at('shelf', 1), at('slot', 0)); assert.ok(w.slots[3] === 1 && w.slots[0] === 0, 'not on top of another'); drag(at('slot', 3), at('slot', 0)); assert.ok(w.slots[0] === 1 && w.slots[3] === 0, 'they swap'); drag(at('slot', 0), V(0.4, 0.4, 0)); assert.equal(w.slots[0], -1, 'pulled out'); o.input(at('slot', 3), false, true); o.input(null, false, false); assert.equal(w.slots[3], 0, 'lost from sight it stays');
  // the second page: its own four places, a mod can be carried over, and a full page sends the next one on
  const next = at('turn'); tap(next); assert.ok(o.leaf === 1 && !at('slot', 0)); tap(at('shelf', 2)); assert.equal(w.slots[4], 2, 'onto the page that is shown'); tap(at('turn')); assert.equal(o.leaf, 0); o.input(at('slot', 3), false, true); o.input(next, false, true); o.input(next, false, true); assert.ok(o.leaf === 1 && w.slots[3] === 0, 'turned once'); o.input(at('slot', 7), false, true); o.input(at('slot', 7), false, false); o.input(null, false, false); assert.ok(w.slots[7] === 0 && w.slots[3] === -1, 'carried over');
  tap(at('turn')); [1, 1, 3, 4].forEach((m, i) => { w.steam.slots[i] = -1; w.put(m, i); }); w.out(4); tap(at('shelf', 2)); assert.ok(o.leaf === 1 && w.slots[4] === 2, 'the first page was full');
  tap(at('gear')); tap(at('pick', 2)); o.input(V(0.5, 0, 0), true, false); o.input(at('slide'), true, false); assert.equal(w.steam.plus.fly, 0, 'not by sliding in'); o.input(null, false, false); for (let u = -0.05; u < 0.209; u += 0.01) o.input(V(u, -0.142, 0), true, false); o.input(null, false, false); assert.equal(w.steam.plus.fly, PLUS); tap(at('round')); assert.ok(isColour(w.steam.tint.fly) && w.steam.tint.fly); tap(at('plain')); assert.equal(w.steam.tint.fly, ''); }
// titles: who gets the early one, and which one is shown
assert.ok(isEarly(null, new Date(2027, 0, 31, 23, 59, 59)) && !isEarly(null, new Date(2027, 1, 1)) && isEarly('yes', new Date(2030, 5, 1)) && !isEarly('true', new Date(2030, 5, 1)), 'the early title');
{ const me = { early: true, jester: false, maker: false }; for (const junk of [null, undefined, '', 5, 'x', 'jester', 'maker', 'constructor']) assert.equal(pickTitle(junk, me), 'early', 'only their own'); assert.equal(pickTitle('none', me), 'none'); assert.equal(pickTitle(null, { early: true, maker: true }), 'maker'); assert.equal(pickTitle('early', { early: true, maker: true }), 'early'); assert.equal(pickTitle('early', {}), 'none');
  const did = [], c = new Closet({ lists: () => [[[-1, 'None', true], [3, 'Crown', false]], [['none', 'None', true]]], wear: (...a) => did.push(a) }), at = (u, v, z = 0.05) => inShop(6.7 - u, 0.98 + v, -3.506 - z); assert.ok(c.touch(0, at(-0.375, 0.25)) && !c.touch(0, at(-0.375, 0.36)) && !c.touch(1, at(-0.375, 0.14)) && !c.touch(1, at(0.3, 0.36, 0.3))); c.touch(0, at(0, 0, 0.5)); assert.ok(c.touch(0, at(0.375, 0.36))); assert.ok(c.click(at(-0.375, 0.25, 1), V(0, 0, 1).applyQuaternion(TURN)) && !c.click(at(-0.375, 0.25, 1), V(0, 0, -1).applyQuaternion(TURN))); assert.deepEqual(did, [[0, 3], [1, 'none'], [0, 3]]); }
{ let kept; const w = new Wallet('{"owned":[1,3],"worn":1}', s => { kept = s; }); w.wear(3); assert.equal(new Wallet(kept).worn, 3); w.wear(2); assert.equal(w.worn, 3, 'not theirs'); w.wear(-1); assert.equal(new Wallet(kept).worn, -1); }
// the title for one: the newest press has it, not too often, and whoever leaves gives it back
{ const t = new Throne(); assert.ok(t.press('a', 0) && t.press('b', 0.1) && !t.press('b', 0.9)); assert.equal(t.holder, 'b'); assert.ok(!t.press('a', 0.9)); assert.equal(t.holder, 'b'); assert.ok(t.press('a', 1.1)); t.keep(new Set(['a', 'b'])); assert.equal(t.holder, 'a'); t.keep(new Set(['b'])); assert.equal(t.holder, ''); assert.ok(!t.last.has('a')); assert.ok(shop.every(s => distance(s, inShop(...BUTTON), n) > 0), 'the button is free'); }
// an ordinary howler walks into both rooms
for (const way of [[[-12, 2.7], [-15.3, 2.7]], [[-4.85, -9.5], [-4.85, -12.4]]]) { const w = new Den(PIT), P = new Player(w); P.headL.set(0, 1, 0); P.spawn(inShop(way[0][0], 1, way[0][1]), 0); const [x, z] = way[1]; let t = 0; for (; t < 900; t++) { const at = local(P.head); if (Math.hypot(x - at.x, z - at.z) < 0.3) break; const g = inShop(x, 0, z).sub(P.head).setY(0).normalize().multiplyScalar(3); P.vel.x = g.x; P.vel.z = g.z; P.handL.forEach((h, i) => h.set(i ? 0.24 : -0.24, 0.7, -0.08)); P.step(1 / 60); } assert.ok(t < 900, 'cannot walk to ' + way[1] + ', is at ' + local(P.head).toArray()); }
console.log('movement ok');
