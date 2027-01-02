/* Arm-only locomotion, ported to JavaScript from GorillaLocomotion (Player.cs and the numbers in its Gorilla Rig prefab)
   https://github.com/Another-Axiom/GorillaLocomotion

MIT License

Copyright (c) 2021 Another-Axiom

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE. */
import { Vector3, Quaternion } from '../cubes/three.module.min.js';

export const TUNE = {
  history: 8, maxArm: 1.5, unstick: 1, velocityLimit: 0.4, maxJump: 6.5, jumpMul: 1.1,
  handR: 0.05, slide: 0.03, precision: 0.995,  // all of the above are the prefab's values
  headR: 0.15, bodyR: 0.15, bodyDrop: 0.34,    // body capsule bottom sits 0.49 m under the eyes, as in the prefab
  gravity: 9.8, friction: 0.6,                 // Unity's defaults
  shoulder: 0.3, grow: 5,                    // long arms, not part of the original: they stretch away from this far under the eyes, by this much a second
  slab: [0.3, 0.02, 0.21], slabLast: 3, slabMost: 2,       // and platforms (half sizes, seconds, how many at once)
  stride: { least: 0.8, last: 0.2, gap: 0.25, top: 6, lift: 0.8, shove: 1.5, leap: 2, cling: 0.5, more: 0.5, rise: 0.4 }, // a push along a wall: slowest hand, seconds it works, seconds between two, fastest run, speed up, up off the blue band, off the wall for sticky hands to leave it, how fast a push pulls them back to it, how much further they get than bare ones, and how much of a run goes up
  flap: [2.4, 4.2], soar: 0.5, glide: [1.2, 2.6],          // wings: how fast a weak and a strong flap go up, how much gravity is left, and how fast they come down with boards and without
  fuel: { fly: 6, 'sticky-walls': 5, platforms: 5, 'banana-blaster': 2 }, // flaps, seconds on a wall, how many platforms and how many swings, until the next time on real ground
  arms: [1.8, 0.4, 2.6], ledge: 0.15,         // how many times as long arms are with one pair, what every other pair adds, and the most. And how near an edge sticky hands hold it: half as far again as the 10 cm a hand is wide
  banana: { far: 12, fast: 45, tight: 0.7, least: 1.2, pull: 14, most: 26, damp: 1.5, top: 13 }, // how far it stretches, how fast, how much of that is left when it has pulled tight and at least, how hard it pulls for each metre and at most, what slows that down, and how fast it may make anybody
  lift: 1.1, waterDrag: 0.9, paddle: 0.8, slice: 0.15, // swimming, not part of the original: see swim()
};
const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z), UP = V(0, 1, 0), ID = new Quaternion();

/* ---------- the solid world: ground at y = 0 plus spheres, capsules and boxes ----------
   Stands in for PhysX. Like Unity's casts, a shape the sphere already touches at the start is ignored. */
export const ball = (p, r) => ({ kind: 'ball', p, r, reach: r });
export const capsule = (a, b, r) => ({ kind: 'capsule', a, b, r, p: a.clone().lerp(b, 0.5), reach: a.distanceTo(b) / 2 + r });
export const box = (p, half, q = ID) => ({ kind: 'box', p, half, q, inv: q.clone().invert(), reach: half.length() });
const GROUND = { kind: 'ground' };

function segPoint(p, a, b, out) {
  out.subVectors(b, a);
  const t = ((p.x - a.x) * out.x + (p.y - a.y) * out.y + (p.z - a.z) * out.z) / out.lengthSq();
  return out.multiplyScalar(Math.min(1, Math.max(0, t))).add(a);
}
// signed distance from p to a shape, n becomes the way out
const _s = V(), _l = V();
export function distance(s, p, n) {
  if (s.kind === 'ground') { n.copy(UP); return p.y; }
  if (s.kind === 'box') {
    _l.copy(p).sub(s.p).applyQuaternion(s.inv);
    const h = s.half; n.set(Math.min(h.x, Math.max(-h.x, _l.x)), Math.min(h.y, Math.max(-h.y, _l.y)), Math.min(h.z, Math.max(-h.z, _l.z)));
    let d = n.distanceTo(_l);
    if (d > 1e-9) n.subVectors(_l, n).divideScalar(d);
    else {
      const k = ['x', 'y', 'z'].reduce((m, i) => h[i] - Math.abs(_l[i]) < h[m] - Math.abs(_l[m]) ? i : m, 'x');
      d = Math.abs(_l[k]) - h[k]; n.set(0, 0, 0)[k] = Math.sign(_l[k]) || 1;
    }
    n.applyQuaternion(s.q); return d;
  }
  n.subVectors(p, s.kind === 'ball' ? s.p : segPoint(p, s.a, s.b, _s));
  const d = n.length();
  if (d > 1e-9) n.divideScalar(d); else n.copy(UP);
  return d - s.r;
}

// how far along the unit ray (o, u) each shape grown by r is met, Infinity for a miss
function hitBall(o, u, c, r) {
  const x = o.x - c.x, y = o.y - c.y, z = o.z - c.z, b = x * u.x + y * u.y + z * u.z, h = b * b - (x * x + y * y + z * z - r * r);
  if (h < 0) return Infinity;
  const t = -b - Math.sqrt(h); return t >= 0 ? t : Infinity;
}
function hitCapsule(o, u, a, b, r) {
  const bx = b.x - a.x, by = b.y - a.y, bz = b.z - a.z, ox = o.x - a.x, oy = o.y - a.y, oz = o.z - a.z;
  const bb = bx * bx + by * by + bz * bz, bu = bx * u.x + by * u.y + bz * u.z, bo = bx * ox + by * oy + bz * oz;
  const uo = u.x * ox + u.y * oy + u.z * oz, A = bb - bu * bu;
  if (A > 1e-9 * bb) {
    const B = bb * uo - bo * bu, h = B * B - A * (bb * (ox * ox + oy * oy + oz * oz) - bo * bo - r * r * bb);
    if (h < 0) return Infinity;
    const t = (-B - Math.sqrt(h)) / A, y = bo + t * bu;
    if (y > 0 && y < bb) return t >= 0 ? t : Infinity;
  }
  return Math.min(hitBall(o, u, a, r), hitBall(o, u, b, r));
}
function hitSlab(o, u, x, y, z) {
  let lo = 0, hi = Infinity;
  for (const [p, d, h] of [[o.x, u.x, x], [o.y, u.y, y], [o.z, u.z, z]]) {
    if (Math.abs(d) < 1e-12) { if (Math.abs(p) > h) return Infinity; continue; }
    const m = -p / d, k = h / Math.abs(d); lo = Math.max(lo, m - k); hi = Math.min(hi, m + k);
  }
  return lo <= hi ? lo : Infinity;
}
const _o = V(), _u = V(), _e = V(), _f = V();
function hitBox(o, u, s, r) {
  _o.copy(o).sub(s.p).applyQuaternion(s.inv); _u.copy(u).applyQuaternion(s.inv);
  const { x, y, z } = s.half;
  if (hitSlab(_o, _u, x + r, y + r, z + r) === Infinity) return Infinity;
  let t = Math.min(hitSlab(_o, _u, x + r, y, z), hitSlab(_o, _u, x, y + r, z), hitSlab(_o, _u, x, y, z + r));
  if (r) for (const i of [1, -1]) for (const j of [1, -1]) {
    t = Math.min(t, hitCapsule(_o, _u, _e.set(-x, i * y, j * z), _f.set(x, i * y, j * z), r),
      hitCapsule(_o, _u, _e.set(i * x, -y, j * z), _f.set(i * x, y, j * z), r),
      hitCapsule(_o, _u, _e.set(i * x, j * y, -z), _f.set(i * x, j * y, z), r));
  }
  return t;
}

export class World {
  // pit = { x, z, r, level }: a round patch without the flat ground, where shapes make the floor instead and water stands up to level
  constructor(shapes, pit = null) { this.shapes = shapes; this.near = shapes; this.pit = pit; this.extra = []; } // extra: platforms, solid wherever you are
  open(p) { const w = this.pit; return !!w && Math.hypot(p.x - w.x, p.z - w.z) < w.r; }
  depth(p) { return this.open(p) ? Math.max(0, this.pit.level - p.y) : 0; }
  blow() { return false; } // wind that changes the speed of somebody in it, see shop.js
  // one pass per frame, so the many casts only look at what is within reach
  focus(p, r = 6) { this.near = this.shapes.filter(s => (p.y > -1 || !s.above) && s.p.distanceToSquared(p) < (s.reach + r) ** 2).concat(this.extra); }
  // Unity's Physics.SphereCast (r = 0 is Physics.Raycast). Returns { distance, point, normal } or null.
  cast(o, r, dir, max) {
    const len = dir.length(); if (!(len > 0)) return null;
    const u = V().copy(dir).divideScalar(len), n = V(); let best = max, who = null;
    if (u.y < 0 && o.y > r && (o.y - r) / -u.y <= best && !this.open(V().copy(o).addScaledVector(u, (o.y - r) / -u.y))) { best = (o.y - r) / -u.y; who = GROUND; }
    for (const s of this.near) {
      const x = s.p.x - o.x, y = s.p.y - o.y, z = s.p.z - o.z, R = s.reach + r, along = x * u.x + y * u.y + z * u.z;
      if (along < -R || along > best + R || x * x + y * y + z * z - along * along > R * R || distance(s, o, n) <= r) continue;
      const t = s.kind === 'ball' ? hitBall(o, u, s.p, r + s.r) : s.kind === 'capsule' ? hitCapsule(o, u, s.a, s.b, r + s.r) : hitBox(o, u, s, r);
      if (t <= best) { best = t; who = s; }
    }
    if (!who) return null;
    const c = V().copy(o).addScaledVector(u, best), d = distance(who, c, n);
    return { distance: best, point: c.addScaledVector(n, -d), normal: n, shape: who };
  }
}

// both arms swung down: update() gets the speed of each hand seen from the head, and returns how strong a flap it was, or -1. The arms have to come up again before the next
export class Flaps {
  constructor() { this.down = [0, 0]; this.up = true; }
  update(speeds, dt) {
    speeds.forEach((v, i) => { this.down[i] = v.y < -0.6 ? this.down[i] - v.y * dt : v.y > 0.2 ? 0 : this.down[i] * Math.exp(-8 * dt); /* a frame without news of the hand does not end a swing */ }); if (speeds.every(v => v.y > 0.2)) this.up = true;
    const fast = -(speeds[0].y + speeds[1].y) / 2; if (!this.up || Math.min(...this.down) < 0.18 || fast < 1.2) return -1;
    this.up = false; return Math.min(1, (fast - 1.2) / 2.3);
  }
}

/* ---------- the player ---------- */
export class Player {
  constructor(world) {
    this.world = world;
    this.pos = V(); this.yaw = 0; this.q = new Quaternion();       // the rig (play space)
    this.headL = V(); this.handL = [V(), V()];                     // tracked positions inside the rig, [left, right]
    this.vel = V(); this.head = V(); this.lastHead = V(); this.hands = [V(), V()];
    this.touching = [false, false]; this.grounded = false; this.wet = 0; this.arms = [V(), V()];
    this.reach = 1; this.long = [1, 1]; // how long the arms should be, and how long each is by now
    this.winged = false; this.soar = false; // wings are on, and carrying the body since the last flap
    this.sticky = false; this.slabs = []; // the platforms that have not fallen yet
    this.stride = [0, 1].map(() => ({ arm: V(), t: 0, free: true })); this.pace = 0; this.near = 0; // pushes along walls: each hand's own, seconds until the next one counts, and how long sticky hands still count as running
    this.plus = {}; this.rope = null; /* how much stronger a mod was made, 0 to 0.5. And where the banana goes: see shoot() */ this.many = {}; this.grab = [false, false]; this.ledge = [null, null]; // how many of each mod, which hands are closed to hold an edge, and what they hold: { s, p }
    this.fuel = { ...TUNE.fuel }; this.floor = false; this.blown = false; // what is left for the mods, whether the body is on something other than its own platforms, and whether it is in the wind
    this.past = Array.from({ length: TUNE.history }, () => V()); this.at = 0; this.avg = V(); this.lastPos = V();
  }
  toWorld(l, out = V()) { return out.copy(l).applyQuaternion(this.q).add(this.pos); }
  setYaw(a) { this.yaw = a; this.q.setFromAxisAngle(UP, a); }
  // hands restart at the head, so their next sweep can never begin inside something
  resetHands() { this.hands.forEach(h => h.copy(this.lastHead)); this.touching = [false, false]; this.ledge = [null, null]; }
  more(mod) { return 1 + (this.plus[mod] || 0); }
  full(mod) { return TUNE.fuel[mod] * Math.max(1, this.many[mod] || 1) * (mod === 'sticky-walls' ? this.more(mod) : 1); } // every one of the same mod brings its own fuel
  get armLength() { const [one, more, most] = TUNE.arms; return 1 + (Math.min(most, one + more * Math.max(0, (this.many['long-arms'] || 1) - 1)) - 1) * this.more('long-arms'); }
  spawn(p, yaw = 0) {
    this.setYaw(yaw); this.pos.set(0, 0, 0); this.pos.subVectors(p, this.toWorld(this.headL));
    this.rope = null; this.head.copy(p); this.lastHead.copy(p); this.lastPos.copy(this.pos); this.vel.set(0, 0, 0);
    this.arms.forEach((a, i) => a.copy(this.arm(i))); this.avg.set(0, 0, 0); this.past.forEach(v => v.set(0, 0, 0)); this.resetHands();
  }
  // Player.Turn, but for snap turns: the rig swinging round the head is not counted as speed, and hands let go
  turn(a) {
    this.toWorld(this.headL, this.head); const q = new Quaternion().setFromAxisAngle(UP, a), before = this.pos.clone();
    this.pos.sub(this.head).applyQuaternion(q).add(this.head); this.lastPos.add(this.pos).sub(before); this.setYaw(this.yaw + a);
    for (const v of [this.vel, this.avg, ...this.past]) v.applyQuaternion(q);
    this.resetHands();
  }
  // from the head to the hand inside the rig. The shoulder is one point under the head, so looking around never moves a planted hand
  arm(i) { const a = this.handL[i].clone().sub(this.headL), k = this.long[i]; if (k !== 1) { a.y += TUNE.shoulder; a.multiplyScalar(k).y -= TUNE.shoulder; } return a; }
  // CurrentLeftHandPosition / CurrentRightHandPosition
  hand(i) { return this.arm(i).applyQuaternion(this.q).clampLength(0, TUNE.maxArm * this.long[i]).add(this.head); }
  // an arm only changes length while its hand is free and nothing is in the way, so that never pushes the body
  stretch(dt) {
    for (const i of [0, 1]) {
      const was = this.long[i], k = TUNE.grow * dt; if (was === this.reach || this.touching[i]) continue;
      const arm = this.arm(i); this.long[i] += Math.min(k, Math.max(-k, this.reach - was)); const d = this.hand(i).sub(this.hands[i]), far = d.length() + 0.02;
      if (this.world.cast(this.hands[i], TUNE.handR, d, far) || this.world.cast(this.hands[i], 0, d, far + TUNE.handR)) this.long[i] = was; else this.arms[i].add(this.arm(i)).sub(arm); // nor does it count as a stroke under water
    }
  }

  // a new platform under this point, if there is one left. It is soft at first: the body ignores it until it is clear of it, so it can never shove or trap anybody
  slab(at) {
    const W = this.world, [x, y, z] = TUNE.slab; if (this.blown || !(this.fuel.platforms > 0)) return null; this.fuel.platforms--;
    const s = Object.assign(box(V(at.x, at.y - TUNE.handR - 0.005 - y, at.z), V(x, y, z), this.q.clone()), { soft: true, age: 0, last: TUNE.slabLast * this.more('platforms') }); W.extra.push(s); this.slabs.push(s);
    if (this.slabs.length > TUNE.slabMost) { const old = this.slabs.shift(); W.extra = W.extra.filter(o => o !== old); }
    return s;
  }
  rot(dt) { // old platforms give way
    const W = this.world; for (const s of this.slabs) s.age += dt;
    this.slabs = this.slabs.filter(s => s.age < s.last); W.extra = W.extra.filter(s => s.crate || s.age < s.last);
  }
  harden() {
    for (const s of this.slabs) if (s.soft) s.soft = [0, 1, 2, 3, 4].some(k => distance(s, V().copy(this.head).setY(this.head.y - TUNE.bodyDrop * k / 4), V()) < TUNE.bodyR + 0.002);
  }
  body(f) { // do something as the body, which does not feel soft platforms
    const W = this.world, all = W.near; W.near = all.filter(s => !s.soft); f(); W.near = all;
  }

  step(dt) {
    this.rot(dt); this.world.focus(this.toWorld(this.headL, this.head)); this.harden(); this.cling(); this.stretch(dt); this.pull(dt); this.blown = this.world.blow(this.head, this.vel, dt); this.body(() => this.physics(dt)); this.update(dt); this.run(dt); this.burn(dt);
    if (!this.winged || this.grounded || this.touching.some(t => t)) this.soar = false;
  }
  // one flap of the wings, from 0 weak to 1 strong, and the way it pushes sideways. False when there is no board left to flap
  flap(strong, push = V()) {
    const v = this.vel, [lo, hi] = TUNE.flap.map(x => x * Math.sqrt(this.more('fly')) /* so high, not so fast */), was = Math.hypot(v.x, v.z); if (!this.winged || this.wet > 0.4 || !(this.fuel.fly > 0)) return false; this.fuel.fly--;
    v.x += push.x; v.z += push.z; const fast = Math.hypot(v.x, v.z), most = Math.max(was, 3); if (fast > most) { v.x *= most / fast; v.z *= most / fast; }
    v.y = Math.max(v.y, Math.min(hi, Math.max(0, v.y) + lo + (hi - lo) * strong)); this.soar = true; return true;
  }
  /* The banana: it stretches to what it points at, sticks there, pulls tight and the body swings on it until release(). One swing each time it sticks.
     shortcut: it goes straight through whatever gets in between later, bend it round corners if that ever looks odd */
  shoot(from, way) {
    if (this.rope || !(this.fuel['banana-blaster'] > 0)) return false; const T = TUNE.banana, W = this.world, far = T.far * this.more('banana-blaster'), near = W.near, u = way.clone().normalize();
    World.prototype.focus.call(W, from.clone().addScaledVector(u, far / 2), far / 2 + 0.5); const hit = W.cast(from, 0, u, far); W.near = near; // further than what is usually looked at, in the same place
    this.rope = { p: hit ? hit.point : from.clone().addScaledVector(u, far), hit: !!hit && !hit.shape.slick, loose: !!hit && W.extra.includes(hit.shape), t: 0, wait: (hit ? hit.distance : far) / T.fast, on: false, len: 0 }; return true;
  }
  release() { this.rope = null; }
  pull(dt) {
    const r = this.rope, T = TUNE.banana; if (!r) return; const d = V().subVectors(r.p, this.head), far = d.length(); if ((r.t += dt) < r.wait) return;
    if (!r.on) { if (!r.hit || !(this.fuel['banana-blaster'] > 0)) return; r.on = true; this.fuel['banana-blaster']--; r.len = Math.max(T.least, far * T.tight); } // one that missed hangs there until the trigger opens
    if (r.loose && !this.world.extra.some(s => distance(s, r.p, V()) < 0.1)) return this.release(); // the platform or crate is gone
    const over = far - r.len; if (over <= 0) return; d.divideScalar(far); const v = this.vel, was = Math.max(T.top, v.length()); v.addScaledVector(d, (Math.min(T.most, T.pull * over) + T.damp * Math.max(0, -v.dot(d))) * dt).clampLength(0, was); this.soar = false;
  }
  /* Pushes along the blue band, where no hand holds. Every hand can shove upwards, sticky ones more, and those also run: swung back along the wall they drive
     the body forward and a little up. All of it only for a moment: a hand has to leave the wall before it can push again, and both share one pace. One that only rests slides down */
  run(dt) {
    const T = TUNE.stride, sticky = this.sticky && this.fuel['sticky-walls'] > 0, v = this.vel; this.pace -= dt; this.near = sticky && !this.grounded ? this.near - dt : 0;
    this.stride.forEach((o, i) => {
      const arm = this.arm(i), u = arm.clone().sub(o.arm).divideScalar(-dt).applyQuaternion(this.q); o.arm.copy(arm); // the way this hand pushes the body
      const g = !this.grounded && !this.ledge[i] && this.wall(this.hands[i]); if (!g) { o.free = true; o.t = 0; return; }
      if (v.y < -g.s.sag) { const over = -g.s.sag - v.y; v.y += Math.min(over, (over * 5 + TUNE.gravity) * dt); } // rubbing down it is no faster than this
      const up = u.projectOnPlane(g.n).y; u.setY(0); const fast = u.length(), along = sticky && fast >= T.least && u.dot(v) > -0.5 * fast; if (up < T.least && !along) { o.t = 0; return; } // the other way is a hand reaching forward
      if (o.free && this.pace <= 0) { o.free = false; o.t = T.last; this.pace = T.gap; } if (o.t <= 0) return; o.t -= dt; if (sticky) this.near = 0.3;
      if (up >= T.least) v.y = Math.max(v.y, Math.min(T.shove, up) * (sticky ? 1 + T.more : 1)); if (!along) return;
      const off = v.dot(g.n); if (off < T.leap) v.addScaledVector(g.n, -Math.max(0, off + T.cling)); u.divideScalar(fast); v.addScaledVector(u, Math.max(0, Math.min(T.top, fast * (1 + T.more)) - v.dot(u))); v.y = Math.max(v.y, T.lift * Math.min(1, v.dot(u) / 2.5));
    });
  }
  // running along a wall uses up fuel. Standing on real ground, on the feet or the hands, brings all of it back
  burn(dt) {
    const F = this.fuel, stuck = this.near > 0 || this.ledge.some(Boolean) && !this.floor, real = i => { const g = this.touching[i] && this.nearest(this.hands[i]); return g && g.n.y > 0.7 && !this.slabs.includes(g.s); };
    if (stuck) F['sticky-walls'] = Math.max(0, F['sticky-walls'] - dt);
    const full = k => F[k] === this.full(k); if (!Object.keys(F).every(full)) for (const k in F) if (!(this.rope && k === 'banana-blaster')) /* or the first swing off the ground would be free */ F[k] = !stuck && (this.floor || real(0) || real(1)) ? this.full(k) : Math.min(F[k], this.full(k));
  }

  /* What Unity's rigidbody does between updates: gravity, then head ball and body capsule against the world */
  physics(dt) {
    this.vel.y -= TUNE.gravity * (this.soar && this.vel.y < TUNE.flap[1] * Math.sqrt(this.more('fly')) ? TUNE.soar : 1) * dt; /* wings carry a flap, not a fling */ this.grounded = this.floor = false; this.swim(dt); if (this.soar) this.vel.y = Math.max(this.vel.y, -TUNE.glide[this.fuel.fly > 0 ? 0 : 1]);
    const n = Math.max(1, Math.ceil(this.vel.length() * dt / 0.05));
    for (let i = 0; i < n; i++) { this.sweep(this.vel.clone().multiplyScalar(dt / n)); this.bump(); this.bump(); }
  }
  /* Water: carries a body that is just over half under, so the eyes float above the surface, and only slightly more when deeper.
     A hand dragged through it pushes the body the other way. Reaching out along the arm slices through, so strokes need no special recovery. */
  swim(dt) {
    const T = TUNE, tall = T.headR + T.bodyDrop + T.bodyR; this.wet = Math.min(1, this.world.depth(V().copy(this.head).setY(this.head.y - T.bodyDrop - T.bodyR)) / tall);
    for (const i of [0, 1]) {
      const arm = this.arm(i), u = arm.clone().sub(this.arms[i]).divideScalar(dt); this.arms[i].copy(arm);
      if (!this.wet || this.touching[i] || !this.world.depth(this.hands[i])) continue;
      const out = arm.normalize(), reach = u.dot(out); if (reach > 0) u.addScaledVector(out, (T.slice - 1) * reach);
      u.clampLength(0, 4); this.vel.addScaledVector(u.applyQuaternion(this.q), -T.paddle * u.length() * dt);
    }
    if (!this.wet) return;
    this.vel.y += T.gravity * T.lift * Math.min(1, this.wet / 0.55) * dt; this.vel.multiplyScalar(Math.exp(-T.waterDrag * this.wet * dt));
  }
  // the tracked head may lean into a wall, so moves are swept from it and shapes it overlaps are pushed out in bump()
  sweep(d, bounce = true) {
    for (let i = 0; i < 2; i++) {
      const len = d.length(); if (len < 1e-7) return;
      let hit = this.world.cast(this.head, TUNE.headR, d, len);
      if (!hit) hit = this.world.cast(this.head, 0, d, len + 0.05);
      const go = hit ? Math.min(len, Math.max(0, hit.distance - 0.001)) : len, step = d.clone().multiplyScalar(go / len);
      this.head.add(step); this.pos.add(step); if (!hit) return;
      if (bounce) this.land(hit.normal, hit.shape);
      d.sub(step); d.addScaledVector(hit.normal, -Math.min(0, d.dot(hit.normal)));
    }
  }
  bump() {
    const n = V(), all = this.world.open(this.head) ? this.world.near : [GROUND, ...this.world.near];
    for (const s of all) { const d = distance(s, this.head, n); if (d < TUNE.headR - 1e-4) { this.sweep(n.clone().multiplyScalar(TUNE.headR - d), false); this.land(n, s); } }
    // the capsule hangs from the head: whatever blocks the way down lifts it, so it can never be pushed out underneath
    const hit = this.world.cast(this.head, TUNE.bodyR - 0.002, V(0, -1, 0), TUNE.bodyDrop);
    if (hit) { this.sweep(hit.normal.clone().multiplyScalar((TUNE.bodyDrop - hit.distance) * Math.max(0, hit.normal.y)), false); this.land(hit.normal, hit.shape); }
  }
  land(n, s) {
    if (n.y > 0.5) { this.grounded = true; if (!this.slabs.includes(s)) this.floor = true; }
    const into = this.vel.dot(n); if (into >= 0) return;
    this.vel.addScaledVector(n, -into); const v = this.vel.length();
    if (v > 0) this.vel.multiplyScalar(Math.max(0, 1 + TUNE.friction * into / v));
  }

  // the way off a surface too smooth to hold: the top of the cliffs
  smooth(p) { const g = this.nearest(p); return g && g.s.slick ? g.n : null; }
  // the wall at this point that hands skate over and push along: the blue band, or with sticky every big flat one. Never one that hangs over, a floor or an edge
  wall(p, sticky) { const g = this.nearest(p); return g && Math.abs(g.n.y - 0.3) < 0.35 && !g.s.slick && (g.s.sag || sticky && g.s.half && g.s.half.y > 0.5) ? g : null; }
  // the nearest upper edge of a box that a sticky hand here could hold: nothing else may cover it, or it is only a seam between two of them
  edge(p) {
    const W = this.world, u = V(), l = V(), c = V(), out = V(), t = V(), n = V(); let best = TUNE.ledge, to = null; const clear = (...o) => { t.copy(c); o.forEach(([d, k]) => t.addScaledVector(d, k)); return !W.near.some(s => distance(s, t, n) < 0.005) && (t.y > 0 || W.open(t)); };
    for (const s of W.near) {
      if (s.kind !== 'box' || s.soft || s.crate || s.slick || s.sag || distance(s, p, n) > TUNE.ledge) continue; u.copy(UP).applyQuaternion(s.inv); const k = ['x', 'y', 'z'].find(a => Math.abs(u[a]) > 0.9); if (!k) continue; l.copy(p).sub(s.p).applyQuaternion(s.inv);
      for (const a of ['x', 'y', 'z']) if (a !== k) for (const side of [-1, 1]) {
        for (const b of ['x', 'y', 'z']) c[b] = Math.min(s.half[b], Math.max(-s.half[b], l[b])); c[k] = Math.sign(u[k]) * s.half[k]; c[a] = side * s.half[a]; const d = c.distanceTo(l); if (d > best) continue;
        c.applyQuaternion(s.q).add(s.p); out.set(0, 0, 0)[a] = side; out.applyQuaternion(s.q); if (clear([out, 0.08], [UP, -0.01]) && clear([UP, 0.08], [out, -0.02])) { best = d; to = s; }
      }
    }
    return to;
  }
  holds(i) { return !!this.ledge[i] || this.sticky && this.fuel['sticky-walls'] > 0 && !!this.edge(this.hands[i]); }
  cling() { // hands close on an edge where they are, so that never pulls the body
    for (const i of [0, 1]) {
      const o = this.ledge[i]; if (o && !(this.grab[i] && this.sticky && this.fuel['sticky-walls'] > 0 && this.world.near.includes(o.s))) this.ledge[i] = null;
      if (!this.ledge[i] && this.grab[i] && this.holds(i)) this.ledge[i] = { s: this.edge(this.hands[i]), p: this.hands[i].clone() };
    }
  }
  /* Player.Update */
  update(dt) {
    const T = TUNE, W = this.world, now = [false, false], first = [V(), V()], was = this.touching, slip = [null, null], move = V(), sticky = this.sticky && this.fuel['sticky-walls'] > 0;
    this.toWorld(this.headL, this.head);
    for (const i of [0, 1]) {
      const cur = this.hand(i); if (this.ledge[i]) { first[i].copy(this.ledge[i].p).sub(cur); this.vel.set(0, 0, 0); now[i] = true; continue; }
      const d = cur.clone().sub(this.hands[i]); d.y -= 2 * 9.8 * dt * dt;
      const end = this.slideCast(this.hands[i], T.handR, d, T.precision, 0.001); slip[i] = end && (this.smooth(end) || (this.wall(end) || {}).n);
      if (slip[i]) { first[i].copy(slip[i]).multiplyScalar(Math.max(0, end.sub(cur).dot(slip[i]))); this.vel.addScaledVector(slip[i], -Math.min(0, this.vel.dot(slip[i]))); now[i] = true; } // it only pushes
      else if (end) { // the touched spot is this hand's zero point for as long as it keeps touching
        if (sticky && was[i]) this.boost(i, dt);
        first[i].copy(was[i] ? this.hands[i] : end).sub(cur);
        this.vel.set(0, 0, 0); now[i] = true;
      }
    }
    move.addVectors(first[0], first[1]);
    if ((now[0] || was[0]) && (now[1] || was[1])) move.divideScalar(2);

    // is the head allowed to go there?
    this.body(() => {
    const path = this.head.clone().add(move).sub(this.lastHead), end = this.slideCast(this.lastHead, T.headR, path, T.precision, T.slide);
    if (end) {
      move.subVectors(end, this.head); // the original subtracts lastHead, which lets a fast head overshoot into thin branches
      path.copy(this.head).sub(this.lastHead).add(move);
      if (W.cast(this.lastHead, 0, path, path.length() + T.headR * T.precision * 0.999)) move.subVectors(this.lastHead, this.head);
    }
    });
    this.pos.add(move); this.head.add(move); this.lastHead.copy(this.head);

    for (const i of [0, 1]) {
      if (this.ledge[i]) { this.hands[i].copy(this.ledge[i].p); now[i] = true; continue; }
      const cur = this.hand(i), both = (now[0] || was[0]) && (now[1] || was[1]);
      const end = this.slideCast(this.hands[i], T.handR, cur.clone().sub(this.hands[i]), T.precision, slip[i] ? 1 : both ? T.slide : 0.001);
      if (end) { if (!slip[i] || !W.near.some(s => distance(s, end, first[i]) < 0.01)) this.hands[i].copy(end); /* never slid into a seam */ now[i] = true; slip[i] = slip[i] || (this.wall(end) || {}).n; } else { this.hands[i].copy(cur); }
    }

    // StoreVelocities: running average over the last frames
    this.at = (this.at + 1) % T.history; const old = this.past[this.at], v = V().subVectors(this.pos, this.lastPos).divideScalar(dt);
    this.avg.addScaledVector(v, 1 / T.history).addScaledVector(old, -1 / T.history); old.copy(v); this.lastPos.copy(this.pos);
    for (const n of slip) if (n && this.avg.dot(n) > (sticky && n.y > -0.05 ? T.stride.leap : T.velocityLimit)) /* red leans over */ this.vel.addScaledVector(n, Math.max(0, Math.min(T.maxJump, this.avg.dot(n) * T.jumpMul) - this.vel.dot(n)));
    if ([0, 1].some(i => now[i] && !slip[i]) && this.avg.length() > T.velocityLimit) this.vel.copy(this.avg).multiplyScalar(T.jumpMul).clampLength(0, T.maxJump);
    if (sticky && !this.grounded) for (const i of [0, 1]) { const g = now[i] && !slip[i] && !this.ledge[i] && this.wall(this.hands[i], true), off = g ? this.vel.dot(g.n) : 9, to = this.near === 0.3 ? -T.stride.cling : 0; if (off > to && off < T.stride.leap) this.vel.addScaledVector(g.n, to - off); } // sticky hands do not throw the body off a wall by accident, only by a real push, and a stroke leans it in so that the next hand gets there

    for (const i of [0, 1]) { // let go of a hand that was left too far behind, if nothing is in its way
      const cur = this.hand(i), d = cur.clone().sub(this.head);
      if (now[i] && cur.distanceTo(this.hands[i]) > T.unstick && !W.cast(this.head, T.handR * T.precision, d, d.length() - T.handR)) { this.hands[i].copy(cur); now[i] = false; this.ledge[i] = null; }
    }
    this.touching = now;
  }
  // sticky hands on a wall that bare hands hold too: everything stays as it was, but the spot they hold moves on with every push along or up, so it carries the body further
  boost(i, dt) {
    const T = TUNE.stride, g = !this.grounded && this.wall(this.hands[i], true); if (!g) return;
    const u = this.arm(i).sub(this.stride[i].arm).multiplyScalar(-1).applyQuaternion(this.q).projectOnPlane(g.n); if (u.length() < T.least * dt) return;
    const flat = V(u.x, 0, u.z); if (flat.dot(this.avg) < 0) flat.set(0, 0, 0); // never brakes, nor pulls down
    const go = flat.clone().setY(Math.max(0, u.y) + T.rise * flat.length()).multiplyScalar(T.more); if (!go.lengthSq()) return; this.near = 0.3;
    const end = this.slideCast(this.hands[i], TUNE.handR, go, TUNE.precision, 1) || this.hands[i].clone().add(go), n = V(); if (!this.world.near.some(s => distance(s, end, n) < 0.01)) this.hands[i].copy(end);
  }
  nearest(p) { // the shape a hand is on, the way off it, and how deep the hand was pushed in so far
    let best = TUNE.handR + 0.03, to = null; const n = V();
    for (const s of this.world.open(p) ? this.world.near : [GROUND, ...this.world.near]) { const d = distance(s, p, n); if (d < best) { best = d; to = { s, n: n.clone(), deep: Infinity }; } }
    return to;
  }
  // IterativeCollisionSphereCast: where the sphere ends up, or null if nothing is in the way
  slideCast(start, r, d, p, slip) { // slip: how much of the rest of the way it goes along the surface
    const hit = this.sphereCast(start, r * p, d, p);
    if (hit) {
      const target = start.clone().add(d);
      const along = target.clone().sub(hit.end).projectOnPlane(hit.normal).multiplyScalar(slip), side = this.sphereCast(hit.end, r, along, p * p);
      if (side) return side.end;
      along.add(hit.end); const back = this.sphereCast(along, r, target.sub(along), p * p * p);
      return back ? back.end : hit.end;
    }
    // already resting on something, so the cast above did not see it
    const len = d.length();
    return len && this.sphereCast(start, r * p * 0.66, d.clone().multiplyScalar((len + r * p * 0.34) / len), p * 0.66) ? start.clone() : null;
  }
  // CollisionsSphereCast: a cast that ends a full radius off the surface
  sphereCast(start, r, d, p) {
    const W = this.world, len = d.length(), hit = W.cast(start, r * p, d, len + r * (1 - p));
    if (hit) {
      const end = hit.point.clone().addScaledVector(hit.normal, r), way = end.clone().sub(start), w = way.length();
      const inner = W.cast(start, r * p * p, way, w + r * (1 - p * p));
      if (inner) return { end: start.clone().addScaledVector(way, w ? Math.max(0, hit.distance - r * (1 - p * p)) / w : 0), normal: inner.normal };
      const ray = W.cast(start, 0, way, w + r * p * p * 0.999);
      return ray ? { end: start.clone(), normal: ray.normal } : { end, normal: hit.normal };
    }
    const ray = W.cast(start, 0, d, len + r * p * 0.999);
    return ray && { end: start.clone(), normal: ray.normal };
  }
}
