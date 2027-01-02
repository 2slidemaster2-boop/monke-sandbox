/* What the Trickster may do and what it does, without any pictures: checking what he says, the car, and where a tunnel can be painted. */
import { Vector3, Quaternion, Matrix4, MathUtils } from '../cubes/three.module.min.js';
import { TUNE, distance } from './loco.js?v=10';
import { where } from './shop.js?v=15';

const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z), Q = () => new Quaternion(), UP = V(0, 1, 0), A = V(), B = V(), M = V(), { clamp } = MathUtils, near = (dt, k) => 1 - Math.exp(-k * dt), SLAM = 1.6, TOP = 11; // how wide a slam is, and how fast the car
export const CAR = 0.42; // the ball the car is for the physics
export const HAMMA = 1, CARR = 2, INSTANT = 3, GLONG = 4, TUNNEL = 5, BOO = 6, TALL = 5; // TALL: how many times as long the glong arms are
export const WAIT = { slam: 0.9, ram: 3, jump: 5, boo: 8 }, LAST = 10; // seconds between two of each, and how long it takes to grow back
export const WEARS = ['hat', 'rgb', 'title'];
export const tall = t => t < 0 || t >= LAST ? 1 : t < 0.1 ? 1 - 8.6 * t : t < 1 ? 0.14 : 0.14 + 0.86 * (t - 1) / (LAST - 1); // how tall somebody is, this long after the hammer

/* ---------- what he says, checked ---------- */
const int = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi, nums = (a, n, most) => Array.isArray(a) && a.length === n && a.every(x => Number.isFinite(x) && Math.abs(x) <= most);
export const NOTHING = { tool: 0, hat: false, rgb: false, title: false, flicker: false, tunnel: null };
export function readState(s) {
  if (!s || !int(s.l, 0, 7) || !int(s.t, 0, 6) || !int(s.f, 0, 1)) return null; let tunnel = null;
  if (s.u !== null) { if (!Array.isArray(s.u) || s.u.length !== 2 || !s.u.every(a => nums(a, 6, 100))) return null; tunnel = s.u.map(a => ({ p: V(...a.slice(0, 3)), n: V(...a.slice(3)) })); if (tunnel.some(o => o.n.length() < 0.5)) return null; tunnel.forEach(o => o.n.normalize()); }
  return { tool: s.t, flicker: !!s.f, tunnel, ...Object.fromEntries(WEARS.map((k, i) => [k, !!(s.l >> i & 1)])) };
}
export const readEvent = e => !e || !int(e.i, 1, 1e9) ? null : e.k === 'slam' && nums(e.p, 3, 200) ? { ...e, p: V(...e.p) } : e.k === 'ram' && typeof e.to === 'string' && nums(e.v, 3, 100) ? { ...e, v: V(...e.v) } : e.k === 'boo' && typeof e.to === 'string' ? e : null;
// does this hit me? him and me: heads. busy: a mode is on
export function counts(e, state, him, me, { mine, busy, seated, waited }) {
  if (busy || where(me).shop || where(him).shop || !(waited >= WAIT[e.k] * 0.7)) return false; // a little early is fine, messages bunch up
  if (e.k === 'slam') return state.tool === HAMMA && e.p.distanceTo(him) < 5 && Math.hypot(e.p.x - me.x, e.p.z - me.z) < SLAM && Math.abs(me.y - 0.3 - e.p.y) < 1.6;
  if (e.to !== mine) return false; return e.k === 'ram' ? state.tool === CARR && !seated && him.distanceTo(me) < 4 : state.tool === BOO && him.distanceTo(me) < 70;
}
export const knock = v => { const u = V(v.x, 0, v.z), k = clamp(u.length() * 1.5, 7, 15); if (u.lengthSq() < 1e-6) u.set(0, 0, 1); return u.setLength(k).setY(6); };
// room for a howler with its eyes here: nothing in its head or body, and not under the ground
export function free(W, p) { W.focus(p, 2); return [0, 0.17, 0.34].every(d => { M.copy(p).y -= d; return (M.y > 0.155 || W.open(M)) && W.near.every(s => s.soft || distance(s, M, B) > 0.16); }); }

/* ---------- the human car: a ball that sticks to what it drives on ---------- */
const road = (s, n) => !s.slick && n.y > -0.3 && (s.kind !== 'capsule' || s.r > 0.24);
export class Drive {
  constructor(p, f) { Object.assign(this, { p: p.clone(), f: f.clone().setY(0).normalize(), n: UP.clone(), v: 0, vel: V(), on: false, q: Q() }); }
  turn(n) { const q = Q().setFromUnitVectors(this.n, n); this.n.copy(n); this.f.applyQuaternion(q).projectOnPlane(n).normalize(); }
  out(W) { let deep = 0; for (let i = 0; i < 4; i++) { deep = 0; if (!W.open(this.p) && this.p.y < CAR) this.p.y = CAR; for (const s of W.near) { const d = distance(s, this.p, B); if (d < CAR - 1e-4) { this.p.addScaledVector(B, CAR - d); deep = Math.max(deep, CAR - d); } } if (!deep) break; } return deep; } // pushed out of whatever it is in
  step(W, want, dt) { // want: where the stick points, flat, 0 to 1 long
    W.focus(this.p, 4); const { p, n, f, vel } = this, push = Math.min(1, want.length());
    if (this.on) {
      if (push > 0.1) { const to = A.copy(want).normalize().applyQuaternion(Q().setFromUnitVectors(UP, n)).projectOnPlane(n).normalize().clone(), a = Math.atan2(B.crossVectors(f, to).dot(n), f.dot(to)); f.applyAxisAngle(n, clamp(a, -3.4 * dt, 3.4 * dt)); this.v += (TOP * push * Math.max(0.15, f.dot(to)) - this.v) * near(dt, 0.9); } else this.v *= Math.exp(-1.6 * dt);
      if (n.y < 0.5) { this.v -= 2.5 * f.y * dt; if (this.v < 1.2) { this.on = false; p.addScaledVector(n, 0.03); vel.copy(n).multiplyScalar(1.5); } } if (this.on) vel.copy(f).multiplyScalar(this.v); // too slow on a wall: it falls off
    }
    if (!this.on) { vel.y -= TUNE.gravity * dt; vel.clampLength(0, 20); if (n.y < 0.999) this.turn(A.copy(n).lerp(UP, near(dt, 4)).normalize().clone()); }
    for (let i = 0, d = vel.clone().multiplyScalar(dt); i < 3 && d.length() > 1e-5; i++) {
      const hit = W.cast(p, CAR - 0.01, d, d.length()); if (!hit) { p.add(d); break; } const u = d.clone().normalize(), left = d.length() - hit.distance; p.addScaledVector(u, Math.max(0, hit.distance - 0.002));
      if (road(hit.shape, hit.normal) && (this.on || hit.normal.y > 0.5 || vel.length() > 3)) { if (!this.on) this.v = Math.max(0, vel.dot(f)); this.turn(hit.normal.clone()); this.on = true; d = f.clone().multiplyScalar(left); vel.copy(f).multiplyScalar(this.v); }
      else { d = u.multiplyScalar(left).projectOnPlane(hit.normal); vel.projectOnPlane(hit.normal); this.v = this.on ? Math.max(0, vel.dot(f)) : this.v; }
    }
    if (this.on) { const hit = W.cast(p, CAR * 0.9, A.copy(n).negate(), 0.3); if (hit && road(hit.shape, hit.normal) && hit.normal.dot(n) > 0.3) { p.addScaledVector(n, CAR * 0.1 - hit.distance); if (hit.normal.dot(n) < 0.9999) this.turn(hit.normal.clone()); } else { this.on = false; } }
    this.out(W); this.q.slerp(Q().setFromRotationMatrix(new Matrix4().makeBasis(A.crossVectors(f, n), n, B.copy(f).negate())), near(dt, 12));
  }
}

/* ---------- painting a tunnel ---------- */
const flatWall = (W, p, n) => { const side = V().crossVectors(UP, n).normalize(), up = V().crossVectors(n, side), inside = (at, d) => { M.copy(at).addScaledVector(n, d); return W.near.some(s => distance(s, M, B) < 0); }; return Array.from({ length: 10 }, (_, i) => i / 10 * 6.283).every(a => { const at = p.clone().addScaledVector(side, Math.cos(a) * 0.9).addScaledVector(up, Math.sin(a) * 0.85); return !inside(at, 0.16) && inside(at, -0.14); }); }; // all round it there is wall, and nothing in front of it
export function painting(W, from, way) { // where a tunnel fits on the wall somebody points at, or null. n: out of the wall, out: where somebody comes out
  W.focus(from, 9); const hit = W.cast(from, 0, way, 6); if (!hit || hit.shape.kind !== 'box' || hit.shape.slick || hit.shape.soft || Math.abs(hit.normal.y) > 0.4 || hit.shape.look !== 'cliff') return null;
  const n = hit.normal.clone(), p = hit.point.clone(), low = clamp(p.y, 1.05, 6.5); if (Math.abs(low - p.y) > 1e-6) { const again = W.cast(M.copy(p).setY(low).addScaledVector(n, 1).clone(), 0, n.clone().negate(), 2); if (!again || again.shape !== hit.shape) return null; p.copy(again.point); }
  if (!flatWall(W, p, n)) return null; const flat = n.clone().setY(0).normalize(), out = p.clone().addScaledVector(flat, 0.95); if (out.y > 1.3) out.y -= 0.3; return !where(out).shop && free(W, out) ? { p, n, out, flat } : null;
}
export function otherSide(W, one) { // straight across the map, or as near to that as there is a good wall
  const a = Math.atan2(-one.p.x, -one.p.z); for (let i = 0; i < 60; i++) { const b = a + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.035, u = V(Math.sin(b), 0, Math.cos(b)), two = painting(W, u.clone().multiplyScalar(39).setY(1.5), u); if (two) return two; } return null;
}
