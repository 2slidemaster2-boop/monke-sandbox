/* What is behind the vent, as solid shapes: a crawl, the room with the televisions, and behind the jester's door a hall and a playhouse for giants. den-look.js draws
   exactly these. All of it is in the shop's own coordinates, but HIGH above everything, so it is in nobody's way. The first bend of the vent is there twice, here and in
   the shop, and somebody crawling through it is moved from one to the other without noticing. */
import { Vector3, Quaternion } from '../cubes/three.module.min.js';
import { World } from './loco.js?v=34';
import { Land, shop, grate, solid, toShop, PLACE, TURN } from './shop.js?v=34';

export const HIGH = 160, VENT = { x: -2.6, half: 0.45, tall: 0.95 };
const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z), UP = V(0, HIGH, 0), ID = new Quaternion();
const part = (area, x, X, y, Y, z, Z, colour, more) => ({ area, p: V((x + X) / 2, (y + Y) / 2, (z + Z) / 2), size: V(X - x, Y - y, Z - z), q: ID, colour, ...more }); // from, to on each axis. more: slick, look, hidden
const spin = (o, axis, degrees) => Object.assign(o, { q: new Quaternion().setFromAxisAngle(axis, degrees * Math.PI / 180) });
const PIPE = '#7d8a91', WALL = '#3b3a46', BEAM = '#2a2933';
// the vent: in from the shop, left along x, and on to the room
const vent = [
  part('vent', -3.3, 3.65, -0.3, 0, 3.5, 8.2, PIPE), part('vent', -3.3, 3.65, 0.95, 1.25, 3.5, 8.2, PIPE), part('vent', -3.3, -3.05, 0, 0.95, 3.5, 4.55, PIPE), part('vent', -2.15, 3.65, 0, 0.95, 3.4, 3.65, PIPE),
  part('vent', -3.3, 2.5, 0, 0.95, 4.55, 4.8, PIPE), part('vent', 2.25, 2.5, 0, 0.95, 4.8, 8.2, PIPE), part('vent', 3.4, 3.65, 0, 0.95, 3.65, 8.2, PIPE),
];
// the room with the televisions. Its door is on the right of whoever comes in
export const ROOM = { x: -2, X: 6, z: 8.2, Z: 14.2, tall: 3 }, DOOR = { x: -2, z: 11.2, half: 0.7, tall: 2.2 }, TVS = [1, 0].flatMap(row => [0, 1, 2].map(i => V(0.5 + i * 1.5, 0.72 + row * 1.02, 13.72)));
const R = ROOM, D = DOOR, room = [
  part('room', R.x - 0.3, R.X + 0.3, -0.3, 0, R.z, R.Z + 0.3, '#33313c'), part('room', R.x - 0.3, R.X + 0.3, R.tall, R.tall + 0.3, R.z - 0.3, R.Z + 0.3, BEAM), part('room', R.X, R.X + 0.3, 0, R.tall, R.z - 0.3, R.Z + 0.3, WALL), part('room', R.x - 0.3, R.X + 0.3, 0, R.tall, R.Z, R.Z + 0.3, WALL),
  part('room', R.x - 0.3, 2.5, 0, R.tall, R.z - 0.3, R.z, WALL), part('room', 3.4, R.X + 0.3, 0, R.tall, R.z - 0.3, R.z, WALL), part('room', 2.5, 3.4, 0.95, R.tall, R.z - 0.3, R.z, WALL),
  part('room', R.x - 0.3, R.x, 0, R.tall, R.z - 0.3, D.z - D.half, WALL), part('room', R.x - 0.3, R.x, 0, R.tall, D.z + D.half, R.Z + 0.3, WALL), part('room', R.x - 0.3, R.x, D.tall, R.tall, D.z - D.half, D.z + D.half, WALL),
  part('room', -0.4, 4.4, 0.14, 0.24, 13.3, 14.2, '#4a3527'), part('room', -0.4, 4.4, 1.17, 1.26, 13.3, 14.2, '#4a3527'), ...[-0.35, 1.25, 2.75, 4.35].map(x => part('room', x - 0.04, x + 0.04, 0, 1.17, 13.35, 14.15, '#39291e')), // shelves
  ...TVS.map(p => part('room', p.x - 0.52, p.x + 0.52, p.y - 0.42, p.y + 0.42, p.z - 0.4, p.z + 0.3, '#5b3a25', { hidden: true })), // a model of their own
  part('room', 4.9, 5.9, 0, 0.55, 11.6, 13.6, '#2f2d38'), part('room', 1.6, 2.4, 0, 0.3, 11.1, 11.9, '#5a2f33'), // a desk and a cushion
];
export const doorway = part('room', D.x - 0.25, D.x - 0.1, 0, D.tall, D.z - D.half, D.z + D.half, '#000', { hidden: true });
// the hall
export const HALL = { x: -12, X: -2.3, half: 0.95, tall: 2.6 }, h = HALL, hall = [
  part('hall', h.x, h.X, -0.3, 0, D.z - 1.2, D.z + 1.2, '#26232f'), part('hall', h.x, h.X, h.tall, h.tall + 0.3, D.z - 1.2, D.z + 1.2, '#26232f'), ...[-1, 1].map(s => part('hall', h.x, h.X, 0, h.tall, D.z + (s < 0 ? -1.25 : h.half), D.z + (s < 0 ? -h.half : 1.25), '#3a3550')),
];
// the playhouse: everything in it is for somebody 5 times as big
export const PLAY = { x: -38, X: -12.3, z: -1.8, Z: 24.2, tall: 11 }, k = PLAY, PITBALLS = { x: -35, X: -28, z: 0.5, Z: 7.5, tall: 0.75 }, B = PITBALLS;
export const STANDS = [V(-17.5, 0, 14.4), V(-17.5, 0, 11.2), V(-17.5, 0, 8)], BLOCKS = [[-21.5, 0, 20.5, 2.6, 12], [-24.4, 0, 21.2, 2.6, -8], [-22.9, 2.6, 20.9, 2.6, 25], [-27.6, 0, 22.5, 2.4, 12], [-15.6, 0, 2.2, 2.4, 20], [-18.6, 0, 1.2, 2.4, -15], [-36.3, 0, 22.7, 2.4, 5]];
const TOWER = { x: -36.5, X: -32.5, z: 17, Z: 21, y: 4.2 }, play = [
  part('play', k.x - 0.5, k.X + 0.3, -0.5, 0, k.z - 0.5, k.Z + 0.5, '#ffffff', { hidden: true }), part('play', k.x - 0.5, k.X + 0.3, k.tall, k.tall + 0.5, k.z - 0.5, k.Z + 0.5, '#fff3d6'),
  part('play', k.x - 0.5, k.x, 0, k.tall, k.z - 0.5, k.Z + 0.5, '#8fd0f0'), ...[[k.z - 0.5, k.z], [k.Z, k.Z + 0.5]].map(z => part('play', k.x, k.X, 0, k.tall, ...z, '#8fd0f0')),
  part('play', k.X, k.X + 0.3, 0, k.tall, k.z - 0.5, D.z - h.half, '#8fd0f0'), part('play', k.X, k.X + 0.3, 0, k.tall, D.z + h.half, k.Z + 0.5, '#8fd0f0'), part('play', k.X, k.X + 0.3, h.tall, k.tall, D.z - h.half, D.z + h.half, '#8fd0f0'),
  ...STANDS.map(p => part('play', p.x - 0.5, p.x + 0.5, 0, 0.6, p.z - 0.5, p.z + 0.5, '#000', { hidden: true })),
  ...BLOCKS.map(([x, y, z, s, turn]) => spin(part('play', x - s / 2, x + s / 2, y, y + s, z - s / 2, z + s / 2, '#000', { hidden: true }), V(0, 1, 0), turn)),
  ...[[B.x, B.X, B.z, B.z + 0.5], [B.x, B.X, B.Z - 0.5, B.Z], [B.x, B.x + 0.5, B.z + 0.5, B.Z - 0.5], [B.X - 0.5, B.X, B.z + 0.5, B.Z - 0.5]].map(([x, X, z, Z], i) => part('play', x, X, 0, B.tall, z, Z, i > 1 ? '#3f8fe8' : '#e8523f')), // the ball pit's soft edge
  part('play', TOWER.x, TOWER.X, 0, TOWER.y, TOWER.z, TOWER.Z, '#8a5fe0'), ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => { const a = 28 * Math.PI / 180, u = (i + 0.5) * 4.2 / 9; return spin(Object.assign(part('play', TOWER.x + 0.3, TOWER.X - 0.3, -0.15, 0.15, -0.5, 0.5, ['#ffcf33', '#ff6b5e', '#4aa3ff', '#63d07a'][i % 4]), { p: V((TOWER.x + TOWER.X) / 2, 4.2 - u - 0.15 * Math.cos(a), TOWER.z - u / Math.tan(a) + 0.15 * Math.sin(a)) }), V(1, 0, 0), -28); }), // a striped ramp up to the slide
  ...[[TOWER.x, TOWER.x + 0.25, TOWER.z, TOWER.Z], [TOWER.x + 0.25, TOWER.X, TOWER.Z - 0.25, TOWER.Z]].map(([x, X, z, Z]) => part('play', x, X, TOWER.y, TOWER.y + 1, z, Z, '#ffcf33')),
  ...[['#ffcf33', 0, 1.1, 0.15], ['#ff6b5e', -1.2, 0.12, 0.5], ['#ff6b5e', 1.2, 0.12, 0.5]].map(([c, side, half, thick]) => spin(Object.assign(part('play', -3.3, 3.3, -thick / 2, thick / 2, -half, half, c, { slick: !side }), { p: V(-29.95, 2.05 + (side ? 0.15 : 0), 19 + side) }), V(0, 0, 1), -40)), // the slide
  part('play', -25, -23.4, 0, 0.5, 4.4, 6, '#e8523f', { look: 'ring' }), part('play', -24.9, -23.5, 0.5, 1, 4.5, 5.9, '#ffcf33', { look: 'ring' }), part('play', -24.75, -23.65, 1, 1.5, 4.65, 5.75, '#63d07a', { look: 'ring' }), part('play', -24.6, -23.8, 1.5, 2, 4.8, 5.6, '#3f8fe8', { look: 'ring' }),
  ...[['#e8523f', -20.5, 5.6, 40], ['#3f8fe8', -30.5, 11.5, -20]].map(([c, x, z, turn]) => spin(part('play', x - 2, x + 2, 0.01, 0.55, z - 0.27, z + 0.27, c, { look: 'crayon' }), V(0, 1, 0), turn)),
];
export const parts = [...vent, ...room, ...hall, ...play], [cushion, desk] = [room.at(-1), room.at(-2)];
const real = (o, y = HIGH) => Object.assign(solid(o.p.clone().setY(o.p.y + y), o.size.clone().multiplyScalar(0.5), o.q), { slick: o.slick });
const lift = s => ({ ...s, p: s.p.clone().add(UP) }), walls = shop.filter(s => s !== grate), mouth = walls.filter(s => toShop(s.p).z < 3.5 && s.p.distanceTo(solid(V(VENT.x, 0.5, 3), V()).p) < s.reach + 4); // what can be touched from just inside
const den = [...parts.map(o => real(o)), ...mouth.map(lift)], open = [...walls, ...vent.map(o => real(o, 0)).filter(s => toShop(s.p).z < 6)]; export const door = real(doorway);

export const inDen = p => { if (p.y < HIGH - 2) return false; const { x, y, z } = toShop(p); return x > PLAY.x - 1 && x < ROOM.X + 1 && z > k.z - 1 && z < PLAY.Z + 1 && y > HIGH - 1 && y < HIGH + PLAY.tall + 1; };
export const area = p => { const { x, z } = toShop(p); return x < PLAY.X + 0.2 ? 'play' : z < ROOM.z ? 'vent' : x < ROOM.x ? 'hall' : 'room'; }; // inside the den
const inPipe = p => Math.abs(p.x - VENT.x) < 0.7 && p.z > 3.1 && p.z < 4.8 && p.y < 1.3;
export class Den extends Land { // the land as this player can touch it
  constructor(pit) { super(pit); this.open_ = false; this.jester = false; this.far = 6; } // open_: no grate. jester: no door either
  focus(p, r = this.far) {
    const at = toShop(p); this.shapes = p.y > HIGH - 2 ? this.jester ? den : [...den, door] : this.open_ && at.x < -1.2 && at.z > 1 && at.z < 4.8 && at.y < 2 ? open : null;
    if (this.shapes) World.prototype.focus.call(this, p, r); else super.focus(p, r);
  }
  // somebody in the first bend belongs to the other copy of it: how far up or down. Two places, or they would go back and forth
  hop(p) { const at = toShop(p), up = at.y > HIGH - 2; if (up) at.y -= HIGH; return !inPipe(at) ? 0 : up ? at.z < 3.6 ? -HIGH : 0 : this.open_ && at.z > 3.8 ? HIGH : 0; }
}
export const shift = (P, y) => { for (const v of [P.pos, P.head, P.lastHead, P.lastPos, ...P.hands]) v.y += y; P.ledge = [null, null]; };
export const inWorld = (x, y, z) => V(x, y, z).applyQuaternion(TURN).add(PLACE);
// the things to slap on the stands, hands go through them: [which, where it hangs]. They look at whoever comes out of the hall
export const SWITCHES = [['hat', 0, -0.27], ['rgb', 0, 0.27], ['panel', 1, 0], ['title', 2, 0]].map(([k_, i, dz]) => { const p = STANDS[i].clone().add(V(0.56, 0.4, -dz)), half = V(0.05, 0.11, i ? 0.4 : 0.24); return { k: k_, p, half, solid: solid(p.clone().setY(p.y + HIGH), half) }; });
