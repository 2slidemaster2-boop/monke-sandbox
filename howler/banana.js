/* The banana of the Banana Blaster: one skin over rings from the hand to its tip, so the banana itself stretches, with four pieces of peel that open when the tip sticks.
   Only looks: how it pulls is Player.pull() in loco.js. One of these for everybody who holds one. */
import * as T from '../cubes/three.module.min.js';
import { INK } from './hats.js?v=6';
import { TUNE } from './loco.js?v=33';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), { clamp } = T.MathUtils, RINGS = 15, SIDES = 7, PEEL = 4, LONG = 0.24, FAR = TUNE.banana.far * 1.5 + 1, A = V(), B = V(), C = V(), D = V(), E = V(), R = V(), U = V(), BACK = 0.22; // metres, and how many seconds it takes to snap back
// what somebody says about theirs: 0 none, 1 in the hand, [x, y, z, stuck] in millimetres where its tip is. Anything can arrive
export const readBanana = (x, hand) => x === 1 ? {} : Array.isArray(x) && x.length === 4 && x.every(Number.isFinite) && V(...x).divideScalar(1000).distanceTo(hand) < FAR + 3 ? { to: V(...x).divideScalar(1000), stuck: x[3] === 1 } : null;
export const sayBanana = (on, rope) => !on ? 0 : !rope ? 1 : [...rope.p.toArray().map(v => Math.round(v * 1000)), +rope.on];

export class Banana {
  constructor(scene, sound = () => {}) {
    const n = RINGS * SIDES + 1 + PEEL * 5, colour = [], index = [], c = new T.Color(), add = hex => { c.set(hex); colour.push(c.r, c.g, c.b); }; Object.assign(this, { sound, out: 0, age: 9, peel: 0, wob: 0, tip: V(), old: null });
    for (let i = 0; i < RINGS; i++) for (let k = 0; k < SIDES; k++) add(i < 2 ? '#5b4a1e' : i === 2 ? '#a9a03a' : i > RINGS - 5 ? '#fff3c4' : k % 3 ? '#ffd92e' : '#f2c21c'); add('#4a3b1a'); for (let k = 0; k < PEEL; k++) for (const h of ['#ffd92e', '#f2c21c', '#ffd92e', '#f2c21c', '#5b4a1e']) add(h);
    for (let i = 1; i < RINGS; i++) for (let k = 0; k < SIDES; k++) { const a = (i - 1) * SIDES + k, b = (i - 1) * SIDES + (k + 1) % SIDES; index.push(a, b, a + SIDES, b, b + SIDES, a + SIDES); } for (let k = 0; k < SIDES; k++) index.push((RINGS - 1) * SIDES + k, (RINGS - 1) * SIDES + (k + 1) % SIDES, RINGS * SIDES);
    for (let k = 0; k < PEEL; k++) { const a = RINGS * SIDES + 1 + k * 5; index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2, a + 2, a + 3, a + 4); }
    const geo = this.geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); geo.setAttribute('color', new T.Float32BufferAttribute(colour, 3)); geo.setIndex(index); const mat = this.mat = INK.clone(); mat.side = T.DoubleSide; mat.emissive.set('#5a4300'); this.mesh = new T.Mesh(geo, mat); this.mesh.frustumCulled = false; this.mesh.visible = false; scene.add(this.mesh);
  }
  dispose() { this.mesh.removeFromParent(); this.geo.dispose(); this.mat.dispose(); }
  // hand: { p, q }. say: null without a banana, or { to, stuck, slack }
  update(dt, hand, say) {
    this.mesh.visible = !!say; if (!say) { this.old = null; this.out = this.peel = 0; return; } const { to, stuck } = say;
    R.set(0, 0, -1).applyQuaternion(hand.q); B.copy(hand.p).addScaledVector(R, LONG); // the tip at rest
    if (to) { if (!this.old) { this.age = 0; this.sound('out'); } this.old = to; this.out = Math.min(1, this.out + dt * TUNE.banana.fast / Math.max(1, to.distanceTo(hand.p))); this.tip.copy(to); if (stuck && !this.hit) { this.wob = 1; this.sound('stick'); } this.hit = stuck; }
    else { if (this.old) { this.old = null; this.hit = false; this.sound('back'); this.wob = 1; } this.out = Math.max(0, this.out - dt / BACK); }
    this.peel += ((stuck && this.out === 1 ? 1 : 0) - this.peel) * (1 - Math.exp(-16 * dt)); this.wob *= Math.exp(-5 * dt); this.age += dt;
    const tip = C.lerpVectors(B, this.tip, this.out), from = A.copy(hand.p).addScaledVector(R, -0.06), way = D.subVectors(tip, from), L = Math.max(0.01, way.length()); way.divideScalar(L); U.set(0, 1, 0).applyQuaternion(hand.q).addScaledVector(way, -way.dot(U)); if (U.lengthSq() < 1e-4) U.set(1, 0, 0).applyQuaternion(hand.q).addScaledVector(way, -way.x); U.normalize(); E.crossVectors(way, U);
    const thick = 0.027 * Math.max(0.65, (0.3 / Math.max(0.3, L)) ** 0.25), bow = -0.035 + Math.sin(this.age * 42) * this.wob * Math.min(0.35, L * 0.06) - Math.min(1, say.slack || 0) * 0.3, pos = this.geo.attributes.position, mid = V(), put = (n, a, r) => pos.setXYZ(n, mid.x + (U.x * Math.cos(a) + E.x * Math.sin(a)) * r, mid.y + (U.y * Math.cos(a) + E.y * Math.sin(a)) * r, mid.z + (U.z * Math.cos(a) + E.z * Math.sin(a)) * r);
    const END = Math.min(0.5, 0.13 / L), at = i => i > RINGS - 6 ? 1 - END * (RINGS - 1 - i) / 5 : (1 - END) * i / (RINGS - 6), go = t => mid.copy(from).addScaledVector(way, L * t).addScaledVector(U, bow * 4 * t * (1 - t) + 0.02); // the last rings are always the tip, however long it gets
    for (let i = 0; i < RINGS; i++) { const t = at(i); go(t); const r = (i < 2 ? 0.34 : i === 2 ? 0.7 : i > RINGS - 5 ? 0.86 * Math.sqrt(Math.max(0.05, (RINGS - 1 - i) / 4.2)) : 1) * (i > RINGS - 6 ? Math.max(thick, 0.022) : thick); for (let k = 0; k < SIDES; k++) put(i * SIDES + k, k / SIDES * 6.28319, r); } go(1); pos.setXYZ(RINGS * SIDES, mid.x + way.x * 0.004, mid.y + way.y * 0.004, mid.z + way.z * 0.004);
    // the peel: closed it hugs the tip, open it hangs back like petals
    const fat = Math.max(thick, 0.022) * 1.06, o = this.peel; for (let k = 0; k < PEEL; k++) { const a = k / PEEL * 6.28319, n = RINGS * SIDES + 1 + k * 5, w = 0.8, bend = (x, y) => x + (y - x) * o; go(at(RINGS - 6)); put(n, a - w, fat); put(n + 1, a + w, fat); mid.addScaledVector(way, bend(0.075, 0.03)); put(n + 2, a - w * bend(0.9, 0.35), bend(fat, 0.085)); put(n + 3, a + w * bend(0.9, 0.35), bend(fat, 0.085)); mid.addScaledVector(way, bend(0.062, -0.07)); put(n + 4, a, bend(0.004, 0.125)); }
    pos.needsUpdate = true;
  }
}
