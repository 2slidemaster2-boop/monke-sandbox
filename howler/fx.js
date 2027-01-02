/* What the mods look like: wooden arms, plank wings, slimy hands and the little box of planks, how each of them comes and goes,
   and every platform in the room. Only looks: nothing here is solid. One draw call for each kind of thing, and none while it is not there. */
import * as T from '../cubes/three.module.min.js';
import { INK, ink, merge, PLUS } from './hats.js?v=6';
import { TUNE } from './loco.js?v=34';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Q = () => new T.Quaternion(), DOWN = V(0, -1, 0), UP = V(0, 1, 0), { clamp } = T.MathUtils;
const some = (a, b) => a + (b - a) * Math.random(), fling = k => V(some(-k, k), some(-k, k), some(-k, k)), spring = k => k >= 1 ? 1 : 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;
const m = new T.Matrix4(), A = V(), B = Q(), C = new T.Color(), S = V(), N = V(), E = V();
const many = (scene, geo, mat, n) => { const o = new T.InstancedMesh(geo, mat, n); o.setColorAt(0, C.set('#fff')); o.count = 0; o.visible = o.frustumCulled = false; scene.add(o); return o; };
const put = (o, p, q, s, colour) => { if (o.count === o.instanceMatrix.count) return; o.setMatrixAt(o.count, m.compose(p, q, s)); o.setColorAt(o.count++, colour); };
const done = o => { o.visible = o.count > 0; if (o.visible) o.instanceMatrix.needsUpdate = o.instanceColor.needsUpdate = true; };
const WHITE = new T.Color('#fff');

/* ---------- shapes, all low-poly and vertex coloured ---------- */
const WOOD = ['#a67c4c', '#8d673c', '#b0865a', '#96703f', '#a0774a', '#84602f', '#ab8152'], box = (w, h, d, x, y, z, c) => ink(new T.BoxGeometry(w, h, d).translate(x, y, z), c);
const LIMB = 0.45, SLEEVE = merge([box(0.05, LIMB, 0.05, 0, -LIMB / 2, 0, '#5d4327'), ...WOOD.slice(0, 6).map((c, i) => box(0.05, LIMB - 0.03 + i % 3 * 0.012, 0.016, 0, -LIMB / 2, 0.042, c).rotateX(0.02).rotateY(i / 6 * Math.PI * 2)), // a wooden forearm that hangs down from the wrist, as long as LIMB
  ...[[-0.03, 0.066, 0.04], [0.045, 0.062, 0.022], [-LIMB + 0.02, 0.056, 0.03]].map(([y, r, h]) => ink(new T.CylinderGeometry(r, r, h, 8).translate(0, y, 0), '#565b60')), // iron rings, and the jaws of the clamp that holds on to the arm
  ...[-1, 1].flatMap(s => [box(0.018, 0.13, 0.045, s * 0.066, 0.01, 0, '#6d7378'), box(0.012, 0.016, 0.016, s * 0.08, 0.045, 0, '#3b3f43'), box(0.012, 0.016, 0.016, s * 0.08, -0.03, 0, '#3b3f43')])]);
const STICK = merge([box(0.022, 0.33, 0.022, 0, -0.15, 0, '#7a5a3d'), box(0.012, 0.05, 0.012, 0.014, -0.11, 0.008, '#664a31').rotateZ(0.12)]);
const LATH = merge([box(0.014, 0.088, 0.27, 0, 0, 0.13, '#9a7a52'), box(0.013, 0.034, 0.34, 0, 0.022, 0.16, '#a88a62'), box(0.013, 0.02, 0.31, 0, -0.03, 0.15, '#84663f')]); // its end is splintered
const NAIL = merge([-0.022, 0.022].flatMap(y => [ink(new T.CylinderGeometry(0.009, 0.008, 0.006, 6).rotateZ(Math.PI / 2).translate(0.013, y, 0.02), '#6f6a66'), ink(new T.CylinderGeometry(0.003, 0.003, 0.03, 4).rotateZ(Math.PI / 2).translate(0, y, 0.02), '#8a5a3c')]));

/* ---------- flames, smoke, sparks and chips ---------- */
export class Bits {
  constructor(scene) { this.mesh = many(scene, new T.OctahedronGeometry(1), new T.MeshBasicMaterial(), 150); this.list = []; }
  add(p, v, life, size, from, to, fall) { if (this.list.length === 150) this.list.shift(); this.list.push({ p: p.clone(), v, life, t: 0, size, from: new T.Color(from), to: new T.Color(to), fall, q: Q().setFromEuler(new T.Euler(some(0, 6), some(0, 6), 0)) }); }
  flame(p, v, dt) { if (Math.random() < 40 * dt) Math.random() < 0.25 ? this.add(p, fling(0.2).add(V(0, 0.5, 0)), some(0.4, 0.7), 0.022, '#3a3633', '#77736e', -0.6) : this.add(p, fling(0.25).add(v), some(0.15, 0.35), some(0.025, 0.05), '#ffe070', '#d4380d', -2); }
  sparks(p, n) { for (let i = 0; i < n; i++) i % 2 ? this.add(p, fling(2), some(0.2, 0.4), 0.008, '#fff3b0', '#ff7a1a', 6) : this.add(p, fling(1.5), some(0.4, 0.7), some(0.008, 0.017), '#a67c4c', '#84602f', 9.8); }
  ash(p) { this.add(p, fling(0.3), some(0.4, 0.8), some(0.01, 0.025), '#1b1918', '#6b6763', some(-0.5, 1.5)); }
  update(dt) {
    this.mesh.count = 0; this.list = this.list.filter(o => (o.t += dt) < o.life);
    for (const o of this.list) { const k = o.t / o.life; o.v.y -= o.fall * dt; o.p.addScaledVector(o.v, dt); put(this.mesh, o.p, o.q, S.setScalar(o.size * (1 - k * k)), C.copy(o.from).lerp(o.to, k)); } done(this.mesh);
  }
}

/* ---------- pieces that fly to their place on the body, stay there, and burn or fall off ---------- */
export class Parts {
  constructor(scene, geo, n, bits, landed = () => {}) { this.mesh = many(scene, geo, INK, n); this.bits = bits; this.landed = landed; this.list = Array.from({ length: n }, () => ({ is: 'gone', t: 0, long: 0, hit: 0, p: V(), q: Q(), s: V(1, 1, 1), v: V(), w: V() })); }
  set(i, is, long = 0, wait = 0) { Object.assign(this.list[i], { is, long, t: -wait, hit: 0 }); }
  come(long, wait = () => 0) { this.list.forEach((o, i) => { if (o.is !== 'on' && o.is !== 'come') this.set(i, 'come', long, wait(i)); }); }
  burn(long) { this.list.forEach((o, i) => { if (o.is === 'on') this.set(i, 'burn', long); else if (o.is === 'come') o.t < 0 ? this.set(i, 'gone') : this.fall(i); }); }
  fall(i) { const o = this.list[i]; this.set(i, 'fall', 0.9); o.v.copy(fling(0.7)); o.w.copy(fling(7)); }
  update(dt, home, start) { // home(i, o) writes where a piece belongs into o, start(i, p, q) where it comes from
    this.mesh.count = 0;
    this.list.forEach((o, i) => {
      if (o.is === 'gone' || (o.t += dt) < 0) return; let k = o.long ? Math.min(1, o.t / o.long) : 1, grey = 1;
      if (o.is === 'fall') {
        o.v.y -= 7 * dt; o.p.addScaledVector(o.v, dt); o.q.premultiply(B.setFromAxisAngle(E.copy(o.w).normalize(), o.w.length() * dt)); if (o.black && Math.random() < 14 * dt) this.bits.ash(o.p);
        if (k === 1) { if (o.black) for (let n = 0; n < 2; n++) this.bits.ash(o.p); o.is = 'gone'; o.black = false; return; } grey = o.black ? 0.08 : 1; E.copy(o.s).multiplyScalar(1 - k ** 3);
      } else {
        home(i, o); E.copy(o.s);
        if (o.is === 'come') { start(i, A, B, o); const near = k ** 3; o.p.lerpVectors(A, o.p, near); o.q.copy(B.slerp(o.q, near)); E.multiplyScalar(Math.min(1, k * 4)); if (k === 1) { o.is = 'on'; o.hit = 1; this.landed(i, o); } }
        else if (o.is === 'on' && o.hit > 0) { o.hit = Math.max(0, o.hit - dt * 4); const j = 0.3 * o.hit * Math.cos(o.hit * 14); E.x *= 1 + j; E.z *= 1 + j; } // settles with a wobble
        else if (o.is === 'burn') { grey = 1 - 0.92 * k; A.copy(DOWN).applyQuaternion(o.q).multiplyScalar(some(0, 0.3)).add(o.p); this.bits.flame(A, UP, dt); if (k === 1) { o.black = true; this.fall(i); this.bits.sparks(o.p, 2); } }
      }
      put(this.mesh, o.p, o.q, E, C.setScalar(grey));
    });
    done(this.mesh);
  }
  get on() { return this.list.some(o => o.is === 'on' || o.is === 'burn'); }
}

/* ---------- platforms: mine and everybody's ---------- */
// what a friend says about theirs. Anything can arrive: at most two, all numbers, on the map and near them
export const readPlanks = (x, head) => (Array.isArray(x) ? x.slice(0, TUNE.slabMost) : []).filter(a => Array.isArray(a) && a.length === 5 && a.every(Number.isFinite) && Number.isInteger(a[0]) && a[0] >= 0 && V(a[1], a[2], a[3]).divideScalar(1000).distanceTo(head) < 12)
  .map(([n, x, y, z, turn]) => ({ n, p: V(x, y, z).divideScalar(1000), q: Q().setFromAxisAngle(UP, turn / 1000) }));
export const sayPlanks = slabs => slabs.map(s => [s.n, ...[s.p.x, s.p.y, s.p.z, 2 * Math.atan2(s.q.y, s.q.w)].map(v => Math.round(v * 1000))]);
export class Planks {
  constructor(scene, plank, wood, nails, thud) { this.wood = many(scene, plank, wood, 64); this.nails = many(scene, nails, INK, 64); this.thud = thud; this.list = []; }
  add(o) { const one = { age: 0, drop: 0, gone: false, mine: false, ...o }; if (this.list.length < 64) this.list.push(one); return one; } // from: the hand it bursts out of. gone: it falls
  hear(A, said) { // A: a friend. New ones appear, the ones they stop talking about fall. A few at a time, however fast they talk
    const known = A.planks || (A.planks = new Map()); for (const [n, o] of known) if (!said.some(s => s.n === n)) { o.gone = true; if (o.drop > 1) known.delete(n); }
    for (const s of said) if (!known.has(s.n) && known.size < 6) known.set(s.n, this.add({ ...s, from: A.at.hands.map(h => h.p).sort((a, b) => a.distanceToSquared(s.p) - b.distanceToSquared(s.p))[0].clone() }));
  }
  update(dt) {
    this.wood.count = this.nails.count = 0;
    for (const o of this.list) {
      o.age += dt; if (!o.mine && o.age > TUNE.slabLast * 1.5 + 0.5) o.gone = true; const grow = spring(Math.min(1, o.age / 0.3)), nail = clamp((o.age - 0.3) / 0.15, 0, 1);
      A.lerpVectors(o.from, o.p, Math.min(1, o.age / 0.15)); B.copy(o.q); S.setScalar(0.12 + 0.88 * grow);
      if (o.age < 0.3) B.multiply(Q().setFromAxisAngle(UP, (1 - grow) * 3));
      if (o.gone) { if (!o.drop && o.mine) this.thud(0.5); o.drop += dt; A.y -= 4.9 * o.drop ** 2; B.multiply(Q().setFromEuler(new T.Euler(o.drop * 0.9, 0, o.drop * 1.6))); }
      else if ((o.s ? o.s.last : TUNE.slabLast) - o.age < 0.5 && (o.mine || o.age < TUNE.slabLast)) { if (!o.creak) { o.creak = true; if (o.mine) this.thud(0.3); } A.y += Math.sin(o.age * 70) * 0.006; B.multiply(Q().setFromAxisAngle(V(0, 0, 1), Math.sin(o.age * 55) * 0.03)); } // it trembles before it gives way
      put(this.wood, A, B, S, WHITE); if (nail > 0) put(this.nails, A.addScaledVector(E.copy(UP).applyQuaternion(B), (1 - nail) * 0.12), B, S, WHITE);
    }
    this.list = this.list.filter(o => o.drop <= 1); done(this.wood); done(this.nails);
  }
}

/* ---------- the mods on one body: mine, or a friend's ---------- */
// what friends are told: how long the arms are in tenths, one more than the boards and the seconds of slime that are left, 0 for a mod that is off, and a number that changes with every flap
export const sayMods = (on, P, flaps) => { const left = k => on[k] ? 1 + Math.ceil(P.fuel[k] * TUNE.fuel[k] / P.full(k)) : 0; return [on['long-arms'] ? Math.round(P.reach * 10) : 0, left('fly'), left('sticky-walls'), flaps % 100]; };
const LONGEST = 1 + (TUNE.arms[2] - 1) * (1 + PLUS); // see armLength in loco.js
// and what one of them says. Anything can arrive
export const readMods = x => { const [long, fly, sticky, flaps] = Array.isArray(x) && x.length === 4 && x.every(Number.isInteger) ? x : [0, 0, 0, 0]; return { on: { 'long-arms': long > 0, fly: fly > 0, 'sticky-walls': sticky > 0 }, long: clamp(long / 10, 1, LONGEST), fuel: { fly: clamp(fly - 1, 0, TUNE.fuel.fly), 'sticky-walls': clamp(sticky - 1, 0, TUNE.fuel['sticky-walls']) }, flaps }; };
const LOSE = [4, 1, 3, 0, 5, 2], SIDES = [-1, 1]; // which board of a wing goes with how many flaps left. With more than one of a mod, each of these things stands for more
const CASE = V(0.13, 0.042, 0.085); // the glass box
export class ModLooks {
  constructor({ scene, me, P, hands, plank, wood, nails, thud, buzz }) {
    Object.assign(this, { me, P, hands, thud, buzz }); const both = (k, ms) => hands.forEach(h => buzz(h, k, ms));
    this.bits = new Bits(scene); this.planks = new Planks(scene, plank, wood, nails, thud); this.was = null; this.flaps = 0; this.shake = 0; this.t = 0; this.back = V(); this.fwd = V(); this.yaw = Q();
    this.sleeves = new Parts(scene, SLEEVE, 2, this.bits, (i, o) => { this.bits.sparks(o.p, 7); if (i !== 1 || !this.was) return; thud(1, 0.25, 260); both(1, 120); P.vel.addScaledVector(this.fwd, -1.4); if (P.grounded) P.vel.y += 0.6; }); // the slam
    this.sticks = new Parts(scene, STICK, 4, this.bits, i => { if (i === 3) { thud(0.8, 0.15, 350); both(0.8, 70); } });
    this.laths = new Parts(scene, LATH, 12, this.bits); this.nails = new Parts(scene, NAIL, 12, this.bits, i => { thud(0.22, 0.05, 1800); buzz(hands[i / 6 | 0], 0.35, 15); });
    // slime: a shiny skin over the hands, and drops that hang, fall and stay on walls
    this.soft = { value: 0 }; this.clock = { value: 0 }; const slime = this.goo = new T.MeshPhongMaterial({ color: me.handColour, specular: '#ffffff', shininess: 45 });
    slime.onBeforeCompile = s => { s.uniforms.soft = this.soft; s.uniforms.clock = this.clock; s.vertexShader = 'uniform float soft, clock;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += objectNormal * (mix(-0.008, 0.008, soft) + 0.005 * soft * sin(position.y * 70.0 + position.x * 90.0 + clock * 4.0));'); };
    this.skin = me.glove(slime); this.skin.visible = false; const drop = new T.SphereGeometry(1, 8, 6), p = drop.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > 0) p.setXYZ(i, p.getX(i) * (1 - y * 0.6), y * 2.2, p.getZ(i) * (1 - y * 0.6)); } drop.computeVertexNormals();
    this.drops = many(scene, drop, slime, 64); this.hang = Array.from({ length: 6 }, () => Math.random()); this.falling = []; this.smears = [];
    this.jelly = [0, 1].map(() => ({ p: V(), v: V(), last: V(), sway: V() }));
    // the glass box on each hand and what rattles in it
    this.out = 0; this.glass = many(scene, new T.BoxGeometry(1, 1, 1), new T.MeshPhongMaterial({ color: '#bfe6ee', specular: '#ffffff', shininess: 100, transparent: true, opacity: 0.32, depthWrite: false }), 2); this.small = many(scene, plank, wood, 10);
    this.boxes = [0, 1].map(() => ({ p: V(), q: Q(), kick: 0, last: V(), v: V(), push: V(), in: Array.from({ length: TUNE.fuel.platforms }, () => ({ p: fling(0.01), v: V(), turn: some(-0.4, 0.4) })) }));
  }
  get armed() { return this.sleeves.on; } // the long arms are on
  dispose() { const own = [this.bits.mesh, this.drops, this.glass]; for (const o of [...own, this.planks.wood, this.planks.nails, this.sleeves.mesh, this.sticks.mesh, this.laths.mesh, this.nails.mesh, this.small]) { o.removeFromParent(); o.dispose(); } for (const o of own) { o.geometry.dispose(); o.material.dispose(); } this.skin.removeFromParent(); } // the other shapes belong to everybody
  flap() { this.flaps++; this.shake = 1; this.thud(0.5, 0.25, 700); this.hands.forEach(h => this.buzz(h, 0.5, 50)); }
  plank(s, i) { const b = this.boxes[i]; b.kick = 1; this.bits.sparks(b.p, 5); this.planks.add({ s, p: s.p, q: s.q, from: b.p.clone(), mine: true }); }
  bone(i) { return this.me.limb(i >> 1)[i & 1]; } // 0 to 3: left upper arm, left forearm, and the right ones
  // along: how far down the bone. Boards hang off the back and underside of an arm
  rig(o, bone, along, off) { A.copy(DOWN).applyQuaternion(bone.quaternion); N.copy(this.back).addScaledVector(A, -this.back.dot(A)).normalize(); o.p.copy(bone.position).addScaledVector(A, along * bone.scale.y).addScaledVector(N, off); E.copy(A).negate(); o.q.setFromRotationMatrix(m.makeBasis(S.crossVectors(E, N), E, N)); }
  update(dt, on, head, look) {
    const { P, t } = this, fuel = P.fuel, first = !this.was, was = this.was || {}; this.t += dt; this.clock.value = this.t;
    this.fwd.set(0, 0, -1).applyQuaternion(look).setY(0); if (this.fwd.lengthSq() < 1e-3) this.fwd.set(0, 1, 0).applyQuaternion(look).setY(0); this.fwd.normalize(); this.yaw.setFromUnitVectors(V(0, 0, -1), this.fwd); this.back.copy(this.fwd).multiplyScalar(-0.8).setY(-0.6);
    for (const mod in on) if (on[mod] !== !!was[mod]) { // switched, or already on when the game starts
      const parts = { 'long-arms': [this.sleeves], fly: [this.sticks, this.laths, this.nails] }[mod] || [];
      if (!on[mod]) { parts.forEach(o => o.burn(0.35)); if (parts.length) this.thud(0.4, 0.4, 900); if (mod === 'sticky-walls') this.jelly.forEach(j => j.v.add(fling(1.5))); }
      else if (first) parts.forEach(o => o.list.forEach((_, i) => o.set(i, 'on')));
      else if (mod === 'long-arms') { this.sleeves.come(0.75); this.thud(0.5, 0.7, 1200); }
      else if (mod === 'fly') { this.sticks.come(0.55); this.laths.come(0.5, i => 0.02 * (i % 6)); this.nails.come(0.1, i => 0.6 + 0.06 * (i % 6)); this.thud(0.3, 0.5, 900); }
    }
    this.was = { ...on };
    // long arms
    this.sleeves.update(dt, (i, o) => { // from the end of the own arm to the hand. In the air it is full size, and it is squashed by the slam until the hand is out
      const end = this.me.arm(i)[1], far = A.subVectors(this.me.palm(i), end).length(); o.p.copy(end); if (far > 0.02) A.divideScalar(far); else A.subVectors(end, this.bone(i * 2 + 1).position).normalize();
      o.q.setFromUnitVectors(DOWN, A); o.s.set(1, o.is === 'come' ? 1 : Math.max(0.2, far / LIMB), 1); },
      (i, p, q) => { p.set(SIDES[i] * 0.3, -0.12, -1.3).applyQuaternion(this.yaw).add(head); q.setFromUnitVectors(DOWN, this.fwd); });
    this.sleeves.list.forEach(o => { if (o.is === 'come') for (let n = 0; n < 5; n++) this.bits.flame(A.copy(DOWN).applyQuaternion(o.q).multiplyScalar(LIMB + 0.02).add(o.p), E.copy(this.fwd).multiplyScalar(some(1, 3)), dt); }); // rockets at the far end
    // wings. Every flap costs one board on each side, and they come back with the fuel
    this.shake = Math.max(0, this.shake - dt * 3);
    if (on.fly) LOSE.forEach((j, lasts) => { for (const i of [j, j + 6]) for (const o of [this.laths, this.nails]) { const is = o.list[i].is; if (lasts >= fuel.fly * TUNE.fuel.fly / P.full('fly')) { if (is === 'on') { o.fall(i); this.bits.sparks(o.list[i].p, 2); } } else if (is === 'gone') o.set(i, 'come', o === this.nails ? 0.1 : 0.3, (o === this.nails ? 0.35 : 0) + lasts * 0.04); } });
    const from = (i, p, q, o) => { p.set(i * 1.7, 0.3, 0.3).applyQuaternion(this.yaw).add(head); q.copy(o.q).multiply(Q().setFromAxisAngle(UP, i * 2)); }, lath = (i, o) => {
      const j = i % 6, b = this.bone((i / 6 | 0) * 2 + (j > 2)); this.rig(o, b, 0.035 + j % 3 * 0.105, 0.095); o.q.multiply(Q().setFromEuler(new T.Euler(0.14 * Math.sin(j * 5), (j % 2 ? 0.12 : -0.08) + this.shake * 0.35 * Math.sin(t * 60 + j), 0))); o.s.set(1, 1, j === 5 ? 0.75 : 0.9 + j % 2 * 0.15); };
    this.sticks.update(dt, (i, o) => { const b = this.bone(i); this.rig(o, b, 0, 0.1); o.s.set(1, b.scale.y, 1); }, (i, p, q, o) => from(SIDES[i >> 1], p, q, o));
    this.laths.update(dt, lath, (i, p, q, o) => from(SIDES[i / 6 | 0], p, q, o)); this.nails.update(dt, lath, (i, p, q, o) => { q.copy(o.q); p.set(0.14, 0, 0).applyQuaternion(q).add(o.p); });
    this.slime(dt, on['sticky-walls'] && fuel['sticky-walls'] > 0, /* dry hands are ordinary hands again */ fuel['sticky-walls'] / P.full('sticky-walls')); this.cases(dt, on.platforms);
    for (const o of this.planks.list) if (o.mine && !P.slabs.includes(o.s)) o.gone = true;
    this.planks.update(dt); this.bits.update(dt);
  }
  slime(dt, on, left) {
    const k = this.soft.value = clamp(this.soft.value + (on ? dt : -dt * 1.6), 0, 1); this.drops.count = 0;
    this.hands.forEach((h, i) => { // what is soft trails behind the hand on a spring
      const j = this.jelly[i]; if (h.p.distanceToSquared(j.p) > 0.25) { j.p.copy(h.p); j.v.set(0, 0, 0); } const calm = dt / 4; for (let n = 0; n < 4; n++) { j.v.addScaledVector(A.subVectors(h.p, j.p), 260 * calm).multiplyScalar(Math.exp(-9 * calm)); j.p.addScaledVector(j.v, calm); }
      j.sway.subVectors(j.p, h.p).clampLength(0, 0.09).multiplyScalar(k * 11); if (on || k) h.sway = j.sway; else h.sway = null;
      if (on && this.P.touching[i] && h.p.distanceTo(j.last) > 0.05) { // smears
        const g = this.P.nearest(h.p); if (g) { j.last.copy(h.p); if (this.smears.length === 30) this.smears.shift(); this.smears.push({ t: 0, p: h.p.clone().addScaledVector(g.n, -TUNE.handR), q: Q().setFromUnitVectors(V(0, 0, 1), g.n), s: V(some(0.025, 0.045), some(0.02, 0.035), 0.004) }); } }
    });
    this.goo.color.set(this.me.handColour); this.skin.visible = k > 0; this.me.gloved(k > 0.5); /* slime comes through the fur, then replaces it */ if (k && this.skin.visible) for (let i = 0; i < 6; i++) {
      const tip = this.me.tip(i / 3 | 0, i % 3, A); this.hang[i] += dt * (0.25 + 1.1 * left) * (0.7 + 0.1 * i); // slower and slower as the fuel runs out
      const p = this.hang[i], l = Math.min(1, p) ** 2 * 0.022 * k; if (on && p > 1 && this.falling.length < 16) { this.falling.push({ p: tip.clone().addScaledVector(DOWN, 0.056), v: 0, t: 0 }); this.hang[i] = 0; }
      put(this.drops, E.copy(tip).addScaledVector(DOWN, (0.006 * k + l) * 2), B.identity(), S.set(0.011 * k + l * 0.12, 0.006 * k + l, 0.011 * k + l * 0.12), WHITE);
    }
    this.falling = this.falling.filter(o => { o.v += 7 * dt; o.p.y -= o.v * dt; put(this.drops, o.p, B.identity(), S.set(0.011, 0.014, 0.011), WHITE); return (o.t += dt) < 0.8; });
    this.smears = this.smears.filter(o => { o.p.y -= 0.01 * dt; put(this.drops, o.p, o.q, S.copy(o.s).multiplyScalar(Math.min(1, (4 - o.t) * 1.5)), WHITE); return (o.t += dt) < 3.9; }); done(this.drops);
  }
  cases(dt, on) {
    const k = this.out = clamp(this.out + (on ? dt / 0.6 : -dt / 0.4), 0, 1); this.glass.count = this.small.count = 0;
    if (k) this.hands.forEach((h, i) => {
      const b = this.boxes[i], size = spring(k); b.kick = Math.max(0, b.kick - dt * 5); b.q.copy(h.q).multiply(B.setFromAxisAngle(V(0, 0, 1), -SIDES[i] * 0.35));
      b.p.set(SIDES[i] * 0.02, 0.01 + 0.055 * size, 0.045).applyQuaternion(h.q).add(h.p); put(this.glass, b.p, b.q, S.copy(CASE).multiplyScalar(Math.max(0.05, size) * (1 + b.kick * 0.2)), WHITE);
      A.subVectors(h.p, b.last).divideScalar(dt); b.last.copy(h.p); b.push.subVectors(b.v, A).clampLength(0, 6); b.v.copy(A); E.set(0, -3 * dt, 0).addScaledVector(b.push, 0.25).applyQuaternion(B.copy(b.q).invert()); // gravity, and being left behind
      b.in.forEach((o, n) => {
        if (n >= this.P.fuel.platforms * TUNE.fuel.platforms / this.P.full('platforms')) return; o.v.add(E).addScaledVector(A.copy(o.p).setY(0), -dt * 2); o.p.addScaledVector(o.v, dt); o.turn += o.v.x * dt * 12;
        for (const [a, room] of [['x', 0.024], ['y', 0.013], ['z', 0.018]]) if (Math.abs(o.p[a]) > room) { o.p[a] = Math.sign(o.p[a]) * room; o.v[a] *= -0.45; }
        put(this.small, A.set(0, n * 0.0015, 0).add(o.p).multiplyScalar(size).applyQuaternion(b.q).add(b.p), Q().setFromAxisAngle(UP, clamp(o.turn, -0.5, 0.5)).premultiply(b.q), S.setScalar(0.12 * size), WHITE);
      });
    });
    done(this.glass); done(this.small);
  }
}
