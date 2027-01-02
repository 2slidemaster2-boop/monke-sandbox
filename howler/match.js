/* "Catch the Mods": the place and the rules. No drawing here, so it can be tested. One Match runs, on the host of the room; the others only ask for things
   with act(), and everybody draws what view() says. Nothing anybody sends is trusted: what they ask for is checked against where the host sees them. */
import { Vector3, Quaternion } from '../cubes/three.module.min.js';
import { World, box, capsule, distance } from './loco.js?v=9';
import { shapes as forest } from './forest.js?v=9';
import { MODS } from './hats.js?v=5';

const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z), UP = V(0, 1, 0), n = V(), A = V();
// the start button, across from the Claude buddy
export const START = V(-1.6, 0.74, 3.4); forest.push(Object.assign(capsule(V(-1.6, 0, 3.4), V(-1.6, 0.5, 3.4), 0.05), { look: 'post' }));

/* ---------- the arena: all in metres from CENTRE, the floor is at 0 ---------- */
export const CENTRE = V(0, 100, 0), R = 14, LAVA = -8, SPOTS = 16, SPOT_R = 11.5, TIERS = [[3.4, 0.5], [2.4, 1], [1.3, 1.5]], WALL = { at: 5, tall: 3.5, gap: 1.3, thick: 0.25 }; // TIERS: half as wide, how high
const turned = a => new Quaternion().setFromAxisAngle(UP, a), put = (x, y, z, w, h, d, a = 0, look = 'stone') => Object.assign(box(V(x, y, z).applyAxisAngle(UP, a).add(CENTRE), V(w, h, d), turned(a)), { look });
const side = (WALL.at + WALL.thick - WALL.gap) / 2;
export const arena = [
  ...[0, 1, 2, 3].map(i => put(0, -0.6, 0, R * Math.tan(Math.PI / 8), 0.6, R, i * Math.PI / 4, 'floor')), // together an octagon
  ...TIERS.map(([w, h]) => put(0, h / 2, 0, w, h / 2, w)), // the pyramid
  ...[0, 1, 2, 3].flatMap(i => [-1, 1].map(s => put(s * (WALL.gap + side), WALL.tall / 2, WALL.at, side, WALL.tall / 2, WALL.thick, i * Math.PI / 2, 'wood'))), // tall walls round it, with a way in on each side
  ...Array.from({ length: SPOTS }, (_, i) => put(0, 0.125, SPOT_R, 0.5, 0.125, 0.5, i / SPOTS * Math.PI * 2, 'metal')),
];
export class ArenaWorld extends World { constructor() { super(arena); } open() { return true; } depth() { return 0; } } // no ground under it, and no water
export const spot = i => { const a = i / SPOTS * Math.PI * 2; return { p: V(Math.sin(a) * SPOT_R, 0.8, Math.cos(a) * SPOT_R).add(CENTRE), yaw: a }; };

/* ---------- the rules ---------- */
export const RULES = { count: 6, end: 7, reach: 1.1, punch: 4.5, harder: 1.1, most: 16, hurt: 0.3, every: 0.35, snatch: 0.5, crates: 5, items: 30, throwing: 9, sky: 32, fall: 3.5, slots: 5 };
export const BOX = 0.35; // half a crate
export const crateY = age => Math.max(BOX, RULES.sky - RULES.fall * age); // where a crate is this long after it appeared
export const blow = hits => Math.min(RULES.most, RULES.punch * RULES.harder ** hits); // how fast a hit throws somebody who took this many before
const MENU_ = -1, finite = (...a) => a.every(Number.isFinite), cm = x => Math.round(x * 100);
export class Match {
  constructor(ids, id = 1, rnd = Math.random) {
    Object.assign(this, { id, rnd, phase: 'count', t: RULES.count, clock: 0, wait: 2, next: 1, winner: '', over: false, players: new Map(), items: new Map(), crates: new Map(), world: new ArenaWorld() });
    ids = ids.slice(0, SPOTS); this.solo = ids.length === 1; ids.forEach((p, i) => this.join(p, true, Math.floor(i * SPOTS / ids.length)));
    ids.forEach((_, i) => { const a = (i < 5 ? i / 5 : (i - 5) / 11) * Math.PI * 2, r = i < 5 ? 0.8 : 1.85; this.item(MENU_, V(Math.sin(a) * r, (i < 5 ? 1.5 : 1) + 0.12, Math.cos(a) * r).add(CENTRE)); }); // one menu for everybody
  }
  join(id, alive, at = 0) { this.players.set(id, { alive, menu: false, slots: Array(RULES.slots).fill(-1), hits: 0, knock: V(), spot: at, punched: -9, hurt: -9, tapped: -9 }); }
  item(kind, p, v = V()) { const i = this.next++; this.items.set(i, { kind, p: p.clone(), v, still: false, by: '', hand: 0, since: -9 }); return i; } // kind: a menu, or the place of a mod in MODS
  alive() { return [...this.players].filter(([, p]) => p.alive).map(([id]) => id); }
  out(id) { const p = this.players.get(id); if (!p || !p.alive) return; Object.assign(p, { alive: false, menu: false, slots: p.slots.map(() => -1) }); this.letGo(id); }
  letGo(id) { for (const o of this.items.values()) if (o.by === id) Object.assign(o, { by: '', still: false, v: V() }); }
  tick(dt, bodies) { // bodies: id -> { head, hands }, where the host sees everybody in the room
    this.clock += dt; for (const id of bodies.keys()) if (!this.players.has(id) && this.players.size < SPOTS) this.join(id, false); // too late, so they watch
    for (const id of this.players.keys()) if (!bodies.has(id)) { this.letGo(id); this.players.delete(id); }
    this.t += this.phase === 'go' ? dt : -dt; if (this.phase === 'count' && this.t <= 0) { this.phase = 'go'; this.t = 0; } if (this.phase === 'end' && this.t <= 0) this.over = true;
    for (const o of this.items.values()) if (o.by) o.p.copy(bodies.get(o.by).hands[o.hand]); else if (!o.still) this.fly(o, dt);
    for (const [i, o] of this.items) if (o.p.y < CENTRE.y + LAVA) this.items.delete(i);
    if (this.phase !== 'go') return;
    for (const [id, p] of this.players) if (p.alive) { const h = A.copy(bodies.get(id).head).sub(CENTRE); if (h.y < LAVA + 0.6 || Math.hypot(h.x, h.z) > 60 || h.y > 90) this.out(id); }
    if ((this.wait -= dt) <= 0) { this.wait = 5 + this.rnd() * 4 - Math.min(3, this.alive().length * 0.4); this.drop(); }
    const left = this.alive(); if (left.length > (this.solo ? 0 : 1)) return; this.phase = 'end'; this.t = RULES.end; this.winner = left[0] || '';
  }
  fly(o, dt) {
    o.v.y -= 9.8 * dt; const d = o.v.clone().multiplyScalar(dt), hit = this.world.cast(o.p, 0.05, d, d.length()); if (!hit) return void o.p.add(d);
    o.p.copy(hit.point).addScaledVector(hit.normal, 0.055); if (hit.normal.y > 0.6 && Math.abs(o.v.y) < 2.5) { o.still = true; o.v.set(0, 0, 0); } else o.v.addScaledVector(hit.normal, -1.35 * o.v.dot(hit.normal)).multiplyScalar(0.7);
  }
  drop() { // a crate on its way down, outside the walls and clear of the others
    if (this.crates.size >= RULES.crates || this.items.size >= RULES.items) return;
    for (let k = 0; k < 9; k++) { const a = this.rnd() * Math.PI * 2, r = 8 + this.rnd() * 2.3, x = Math.sin(a) * r, z = Math.cos(a) * r; if ([...this.crates.values()].every(c => Math.hypot(c.x - x, c.z - z) > 1.5)) { this.crates.set(this.next++, { x, z, born: this.clock, left: 3 }); return; } }
  }
  near(id, hand, p, bodies, far = RULES.reach) { const b = bodies.get(id); return !!b && b.hands[hand].distanceTo(p) < far; }
  act(id, m, bodies) { // somebody asks for something. True if it happened
    const p = this.players.get(id); if (!p || !m || typeof m !== 'object') return false;
    if (this.phase !== 'go' || !p.alive) return false; const h = m.h === 1 ? 1 : 0, o = Number.isInteger(m.i) ? this.items.get(m.i) : null, holds = k => [...this.items.values()].find(x => x.by === id && x.hand === k);
    switch (m.e) {
      case 'grab': // off the floor, out of the air, or out of somebody's hand
        if (!o || holds(h) || o.by && this.clock - o.since < RULES.snatch && o.by !== id || !this.near(id, h, o.p, bodies)) return false; Object.assign(o, { by: id, hand: h, since: this.clock, still: false }); return true;
      case 'drop': {
        if (!o || o.by !== id) return false; const v = Array.isArray(m.v) && m.v.length === 3 && finite(...m.v) ? V(...m.v).clampLength(0, RULES.throwing) : V(); Object.assign(o, { by: '', v, still: false }); return true; }
      case 'claim': // a held menu slapped on the other arm
        if (!o || o.by !== id || o.kind !== MENU_ || p.menu || !this.near(id, 1 - o.hand, o.p, bodies)) return false; p.menu = true; this.items.delete(m.i); return true;
      case 'slot':
        if (!o || o.by !== id || !MODS[o.kind] || !p.menu || p.slots[m.s] !== -1 || p.slots.includes(o.kind)) return false; p.slots[m.s] = o.kind; this.items.delete(m.i); return true;
      case 'hit': {
        const c = this.crates.get(m.i); if (!c || this.clock - p.tapped < 0.25 || crateY(this.clock - c.born) > BOX || !this.near(id, h, A.set(c.x, BOX, c.z).add(CENTRE), bodies, RULES.reach + BOX)) return false;
        p.tapped = this.clock; if (--c.left) return true; this.crates.delete(m.i); const lacking = [...this.players.values()].some(q => q.alive && !q.menu);
        this.item(this.rnd() < (lacking ? 0.25 : 0.05) ? MENU_ : Math.min(MODS.length - 1, Math.floor(this.rnd() * MODS.length)), V(c.x, 0.5, c.z).add(CENTRE), V(0, 2, 0)); return true; }
      case 'punch': {
        const q = this.players.get(m.to), b = bodies.get(m.to), mine = bodies.get(id); if (!q || !b || m.to === id || !q.alive || this.clock - p.punched < RULES.every || this.clock - q.hurt < RULES.hurt) return false;
        if (!this.near(id, h, A.copy(b.head).setY(b.head.y - 0.2), bodies, RULES.reach + 0.2)) return false;
        p.punched = q.hurt = this.clock; const far = A.subVectors(b.head, mine.head).setY(0), s = blow(q.hits++); if (far.lengthSq() < 1e-6) far.set(0, 0, 1); q.knock.copy(far.normalize()).multiplyScalar(s).setY(Math.min(5, s * 0.45)); return true; }
    }
    return false;
  }
  view() { // what everybody is told, in whole centimetres
    return { n: this.id, ph: this.phase, t: cm(this.t), ck: cm(this.clock), w: this.winner, solo: +this.solo, pl: [...this.players].map(([id, p]) => [id, +p.alive, +p.menu, p.slots, p.hits, ...p.knock.toArray().map(cm), p.spot]),
      it: [...this.items].map(([i, o]) => [i, o.kind, ...A.copy(o.p).sub(CENTRE).toArray().map(cm), o.by, o.hand]), cr: [...this.crates].map(([i, c]) => [i, cm(c.x), cm(c.z), cm(c.born), c.left]) };
  }
}
// what the host said, or null if any of it makes no sense
export const int = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi, isId = x => typeof x === 'string' && /^[a-z0-9]{4,12}$/.test(x), rows = (a, most, ok) => Array.isArray(a) && a.length <= most && a.every(r => Array.isArray(r) && ok(r));
export function readView(m) {
  if (!m || typeof m !== 'object' || !int(m.n, 0, 1e9) || !['count', 'go', 'end'].includes(m.ph) || !int(m.t, -1e3, 1e8) || !int(m.ck, 0, 1e8) || !(m.w === '' || isId(m.w))) return null;
  if (!rows(m.pl, SPOTS, r => r.length === 9 && isId(r[0]) && int(r[1], 0, 1) && int(r[2], 0, 1) && Array.isArray(r[3]) && r[3].length === RULES.slots && r[3].every(s => int(s, -1, MODS.length - 1)) && int(r[4], 0, 1e6) && r.slice(5, 8).every(k => int(k, -2000, 2000)) && int(r[8], 0, SPOTS - 1))) return null;
  if (!rows(m.it, 64, r => r.length === 7 && int(r[0], 1, 1e9) && int(r[1], -1, MODS.length - 1) && r.slice(2, 5).every(k => int(k, -2e4, 2e4)) && (r[5] === '' || isId(r[5])) && int(r[6], 0, 1))) return null;
  if (!rows(m.cr, RULES.crates, r => r.length === 5 && int(r[0], 1, 1e9) && int(r[1], -1400, 1400) && int(r[2], -1400, 1400) && int(r[3], 0, 1e8) && int(r[4], 1, 3))) return null;
  return { n: m.n, phase: m.ph, t: m.t / 100, clock: m.ck / 100, winner: m.w, solo: m.solo === 1,
    players: new Map(m.pl.map(r => [r[0], { alive: !!r[1], menu: !!r[2], slots: r[3], hits: r[4], knock: V(...r.slice(5, 8)).divideScalar(100), spot: r[8] }])),
    items: new Map(m.it.map(r => [r[0], { kind: r[1], p: V(r[2], r[3], r[4]).divideScalar(100).add(CENTRE), by: r[5], hand: r[6] }])),
    crates: new Map(m.cr.map(r => [r[0], { p: V(r[1] / 100, BOX, r[2] / 100).add(CENTRE), born: r[3] / 100, left: r[4] }])) };
}
const along = V(), spot_ = V();
export const seg = (p, a, b) => { along.subVectors(b, a); const k = Math.min(1, Math.max(0, spot_.subVectors(p, a).dot(along) / Math.max(1e-9, along.lengthSq()))); return spot_.copy(a).addScaledVector(along, k).distanceTo(p); }; // how far a point is from a line between two others
export { MENU_ as LOOSE_MENU, distance };
