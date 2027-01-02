/* The mod menu's way from a plank strapped to the left forearm to a board in the left hand. Everything is worked out from one number p,
   0 on the arm and 1 open, so closing is opening backwards and turning round halfway just works. shop-look.js makes the planks. */
import * as T from '../cubes/three.module.min.js';
import { box } from './loco.js?v=34';
import { MODS } from './hats.js?v=6';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Q = () => new T.Quaternion(), X = V(1, 0, 0), Z = V(0, 0, 1);
const OPEN = 0.8, CLOSE = 0.5, HELD = 0.2, FULL = 0.38, EACH = 0.1; // seconds, then p: in the hand, full size, and how long each plank takes to unfold
export const PLANKS = 6, TALL = 0.56 / PLANKS, THICK = 0.025; // the title and five places for mods
export const MARKS = [0, ...Array.from({ length: PLANKS }, (_, i) => FULL + i * EACH)]; // where wood meets wood: the arm, then each plank
export function advance(p, open, dt) { // the next p, and which marks it met on the way
  const to = open ? Math.min(1, p + dt / OPEN) : Math.max(0, p - dt / CLOSE);
  return [to, MARKS.flatMap((m, i) => (open ? p < m && m <= to : to <= m && m < p) ? [i] : [])];
}
const part = (p, from, long) => T.MathUtils.clamp((p - from) / long, 0, 1), smooth = k => k * k * (3 - 2 * k), spring = k => k ? 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2 : 0; // spring: a little too far, then back
const LEAN = Q().setFromAxisAngle(X, -0.3), SIZE = 0.6, SMALL = V(0.3, 0.5, 0.14); // scale in the hand and on the arm
const along = V(), out = V(), side = V(), grip = V(), q = Q(), spin = Q(), m = new T.Matrix4();

export class ModMenu {
  constructor(model, clack) { Object.assign(this, model, { clack, p: 0, open: false }); } // model: see shop-look.js. hinges: one between every two planks, from the top
  // the places for mods, as things to touch: only when the menu is open
  slots() { return this.p < 1 || !this.board.visible ? [] : this.designs.slice(1).map(d => { d.updateWorldMatrix(true, false); return box(d.getWorldPosition(V()), V(0.22, 0.04, 0.02).multiply(d.getWorldScale(V())), d.getWorldQuaternion(Q())); }); }
  update(dt, owned, elbow, wrist, hand, mods, long, fuel) { // fuel: how much is left of each mod that has any, see gauges in shop-look.js
    // mods: for each place [which of MODS, state], state 0 there is none, 1 off, 2 on. long: with long arms the hands are further away, so it gets as much bigger and looks the same
    this.designs.forEach((d, i) => { if (i) { const [m, state] = mods[i - 1] || [0, 0]; d.geometry = state ? this.places[m][state - 1] : this.empty; } });
    this.gauges.forEach((g, m) => { if (!g) return; const i = mods.findIndex(o => o[0] === m && o[1] === 2); g.visible = i >= 0; if (i < 0) return; if (g.parent !== this.designs[i + 1]) this.designs[i + 1].add(g); g.geometry.setDrawRange(0, Math.ceil(fuel[MODS[m]] * 10 - 1e-6) * 6); });
    const { board, straps } = this; board.visible = straps.visible = owned; if (!owned) return;
    const [p, met] = advance(this.p, this.open, dt), slide = smooth(part(p, 0, HELD)), grow = spring(part(p, HELD, FULL - HELD)); this.p = p; met.forEach(i => this.clack(i));
    // on the arm, near the wrist, on the side the player sees
    along.subVectors(wrist, elbow).normalize(); out.set(-0.2, 1, 0).applyQuaternion(hand.q).projectOnPlane(along); if (out.lengthSq() < 1e-3) out.set(1, 0, 0).applyQuaternion(hand.q).projectOnPlane(along); out.normalize();
    board.position.lerpVectors(elbow, wrist, 0.72); straps.position.copy(board.position).addScaledVector(out, 0.014 * (1 - slide)); board.position.addScaledVector(out, 0.062);
    straps.quaternion.setFromRotationMatrix(m.makeBasis(side.crossVectors(along, out), along, out)); straps.scale.set(1 - slide * 0.15, 1, 1 - slide * 0.15); // they tighten when it leaves
    board.quaternion.setFromRotationMatrix(m.makeBasis(along, side.crossVectors(out, along), out));
    // in the hand: its left edge in the palm, so the hand covers nothing. It hops over, twirls once and grows
    board.scale.copy(SMALL).lerp(grip.setScalar(SIZE * long), grow); q.copy(hand.q).multiply(LEAN); grip.set(0.02 + 0.24 * board.scale.x, 0.04 + smooth(part(p, FULL, 1 - FULL)) * 0.22 * long, 0).applyQuaternion(q).add(hand.p);
    board.position.lerp(grip, slide).addScaledVector(out, Math.sin(slide * Math.PI) * 0.06);
    board.quaternion.slerp(q, slide).multiply(spin.setFromAxisAngle(Z, smooth(part(p, 0.05, FULL - 0.05)) * Math.PI * 2));
    board.quaternion.multiply(spin.setFromAxisAngle(X, 0.1 * MARKS.reduce((sum, mark, i) => sum + (i ? Math.sin(part(p, mark, 0.09) * Math.PI) : 0), 0))); // every plank that lands shakes it
    this.hinges.forEach((h, i) => { h.rotation.x = (i % 2 ? 1 : -1) * Math.PI * (1 - part(p, MARKS[i + 1], EACH) ** 2); }); // folded like a map, and each one falls faster and faster
    this.designs.forEach((d, i) => { const k = spring(part(p, MARKS[i + 1], 0.12)); d.visible = k > 0; d.scale.setScalar(k); });
  }
}
