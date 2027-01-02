/* The POSH SHOP as solid shapes, dug into one cliff of the forest. shop-look.js draws exactly these.
   Everything here is in the designer's own coordinates until solid() puts it in the world. */
import { Vector3, Quaternion, Euler, Matrix4 } from '../cubes/three.module.min.js';
import { World, box } from './loco.js?v=33';
import { shapes, bands, EDGE, RED } from './forest.js?v=33';
import design from './shop-design.js?v=2';

const V = (x, y, z) => new Vector3(x, y, z), FACE = 6.7; // the cliff's front is at z = 6.7, the doorway is around x = 6.5
const cliff = shapes.filter(s => s.look === 'cliff')[18]; // ahead of the start and a little left, with nothing growing in front
export const TURN = cliff.q.clone().multiply(new Quaternion(0, 1, 0, 0));
export const PLACE = V(-6.5, 0, cliff.half.z - FACE).applyQuaternion(TURN).add(cliff.p).setY(0);
export const toShop = p => p.clone().sub(PLACE).applyQuaternion(TURN.clone().invert());

// the user's notes to the builder, written in the design. What they ask for is built below and in shop-look.js, so the notes themselves are not
const NOTES = ['too lazy to do the walls,but what i want', 'is like windows showing outer-space', 'Hand reaching up with trophy', 'with the low-poly face'];

// a wall of the trophy room seen from inside, its middle at x, z: n openings, each with a pane that shows space. TOP: this room is higher than the others, for the statue
const TOP = 5.25, SILL = 0.8, HEAD = 4.3, glazed = (x, z, long, turn, n, wide) => {
  const a = turn * Math.PI / 180, put = (kind, u, y, w, h, d, skin) => [kind, x + Math.cos(a) * u, y, z - Math.sin(a) * u, w, h, d, turn, 0, 0, skin], post = (long - n * wide) / (n + 1), step = post + wide;
  return [put('wall', 0, 0, long, SILL, 0.4, 'wood'), put('wall', 0, HEAD, long, TOP - HEAD, 0.4, 'wood'), ...Array.from({ length: n + 1 }, (_, i) => put('wall', -long / 2 + post / 2 + i * step, SILL, post, HEAD - SILL, 0.4, 'wood')),
    ...Array.from({ length: n }, (_, i) => -long / 2 + post + wide / 2 + i * step).flatMap(u => [put('space', u, SILL, wide, HEAD - SILL, 0.06), put('beam', u, SILL, 0.1, HEAD - SILL, 0.16, 'wood')])];
};
const [low1, high1, ...north] = glazed(-8.7, -10.85, 8.6, 0, 2, 3), END = north[2]; low1[1] -= 0.433; low1[4] -= 0.867; END[2] = 2; END[5] = HEAD - 2; // the last post stops above a way through
// what the design needs to be a closed cave, in the same form as its pieces
const isBed = p => p[10] === 'wood' && p[11] === '#969492'; // the computer's keyboard: drawn flat on the desk, higher than a howler's eyes
const isVented = p => p[0] === 'wall' && (p[3] === 3.25 && p[1] === -2.5 || p[3] === 4.375); // the wall left of the settings gets a hole for the vent, and the one behind it gets thinner to make room. See den.js
const EXTRA = [
  ['wall', -3.525, 0, 3.25, 0.95, 2.75, 0.5, 0, 0, 0, 'wood'], ['wall', -1.575, 0, 3.25, 1.15, 2.75, 0.5, 0, 0, 0, 'wood'], ['wall', -2.6, 0.95, 3.25, 0.9, 1.8, 0.5, 0, 0, 0, 'wood'], ['wall', -2.95, 0, 4.675, 2.9, 2.75, 0.15, 0, 0, 0, 'wood'],
  ['floor', -1.158, 0.993, -1.42, 0.7, 0.1, 1.9, 0, 0, -25, 'wood', '#969492'], ['floor', -1.35, 1, -1.42, 0.2, 0.1, 1.8, 0, 0, 0, 'plain', '#2a2f31'], ['floor', -1.59, 0.95, -0.975, 0.34, 0.07, 0.1, 0, 0, 0, 'plain', '#000000'], // so it leans towards a step to stand on, with a lower one next to it. And what holds it up, and a bit more cable
  ['floor', -0.7, 0, -1.42, 0.7, 0.7, 2, 0, 0, 0, 'wood'], ['floor', -0.7, 0, -0.22, 0.7, 0.35, 0.4, 0, 0, 0, 'wood'],
  ['floor', 6.125, 2.75, 3.5, 4.25, 0.5, 6, 0, 0, 0, 'stone'], ['floor', -0.125, 2.75, 0.125, 8.25, 0.5, 6.75, 0, 0, 0, 'stone'], ['floor', 2.125, 2.75, -7.875, 12.75, 0.5, 9.25, 0, 0, 0, 'stone'], // roof
  ['floor', 2.125, -0.52, -6, 12.75, 0.5, 13, 0, 0, 0, 'stone'], // under the gaps between the floors
  ['wall', -3.75, 0, -11.375, 1.75, 2.75, 0.5, 90, 0, 0, 'stone'], // the open end of the stairs
  ...[0, 1, 2, 3, 4, 5].map(i => ['wall', 5.08, 0.02 + i * 0.455, -11.125, 1.3, 0.38, 0.06, 90, 0, i % 2 ? 1 : -1, 'wood']), // the stairs are boarded up: take these away to open the 2nd floor
  ['wall', 5.15, 1.15, -11.125, 2.5, 0.22, 0.06, 90, 0, 62, 'wood'],
  // the trophy room and the corridor to it: roofs, ground under the floors, walls with windows, a plain wall towards the other rooms, and what is above the way in
  ['floor', -8.7, TOP, -2.85, 9.4, 0.5, 16, 0, 0, 0, 'wood'], ['floor', -1.55, 2.75, 5.25, 5.7, 0.5, 3.5, 0, 0, 0, 'wood'], ['floor', -6.15, 2.75, 5.95, 3.5, 0.5, 2.1, 0, 0, 0, 'wood'],
  ['floor', -8.7, -0.52, -2.85, 9.4, 0.5, 16, 0, 0, 0, 'stone'], ['floor', -3.3, -0.52, 5.25, 9.2, 0.5, 3.5, 0, 0, 0, 'stone'],
  ...glazed(-13.2, -4.75, 12.2, 90, 3, 3), low1, high1, ...north, ...glazed(-10.2, 4.95, 5.6, 180, 1, 3.6),
  ['wall', -4.2, 0, -3.05, 15.6, TOP, 0.4, 90, 0, 0, 'wood'], ['wall', -5.9, 2.75, 4.95, 3, TOP - 2.75, 0.4, 0, 0, 0, 'wood'], ['wall', -4.65, 0, 2.125, 2.55, 2.75, 0.5, 90, 0, 0, 'wood'], // the last one holds the mirror
  ...[-10.35, -7.95].map(x => ['beam', x, 1.8, 1.4, 0.03, TOP - 1.8, 0.03, 0, 0, 0, 'plain', '#2a2f31']), // the lanterns hang
  ...[[-11.45, 90, [-6.9, -4.8, -2.7]], [-8.75, 0, [-9.25]], [-5.85, -90, [-6.9, -4.8, -2.7]]].flatMap(([x, turn, spots]) => spots.flatMap(z => { // one for each of HATS in hats.js, on the ring of counters, all looking at the statue
    const a = turn * Math.PI / 180; return [['head', x, 1, z, 0.34, 0.62, 0.34, turn, 0, 0], ['button', x + Math.sin(a) * 0.465, 0.66, z + Math.cos(a) * 0.465, 0.62, 0.2, 0.1, turn, 0, 0]]; })),
  ['button', 2.35, 0.95, -8.91, 0.62, 0.2, 0.1, 0, 0, 0], // for the mod menu on the first stump, low enough for short arms on the floor
  ...[-4.25, -5.25, -6.25, -7.25, -8.25].map(z => ['button', -2.16, 0.42, z, 0.62, 0.2, 0.1, 90, 0, 0]), // one for each of MODS in hats.js, whose bars float above the stands. In front of the ledge, or hands would catch on it
  ['button', 3.5, 0.95, -8.91, 0.62, 0.2, 0.1, 0, 0, 0], ['button', -7.45, 0.66, -8.785, 0.62, 0.2, 0.1, 0, 0, 0], // the steam menu on the second stump, and its bundle next to the crown on the far table
  // the room with the button, behind a doorway in the trophy room's west wall. See krillion.js
  ['wall', -13.2, 0, 1.675, 0.65, TOP, 0.4, 90, 0, 0, 'wood'], ['wall', -13.2, 0, 4.275, 1.75, TOP, 0.4, 90, 0, 0, 'wood'], ['wall', -13.2, 2.3, 2.7, 1.4, TOP - 2.3, 0.4, 90, 0, 0, 'wood'],
  ['floor', -15.83, -0.25, 2.9, 5.54, 0.25, 4.5, 0, 0, 0, 'plain', '#b9b4a8'], ['floor', -15.9, 2.75, 2.9, 5.4, 0.3, 4.5, 0, 0, 0, 'plain', '#d8d4c8'], ['wall', -18.45, 0, 2.7, 4.9, 2.75, 0.3, 90, 0, 0, 'plain', '#e9e5da'],
  ...[0.8, 5.05].map(z => ['wall', -15.9, 0, z, 5.4, 2.75, 0.3, 0, 0, 0, 'plain', '#dedacd']), ['floor', -16.2, 0, 2.7, 0.5, 0.7, 0.5, 0, 0, 0, 'plain', '#3a4145'],
  // and one that nobody is told about
  ['veil', -4.833, 0, -10.85, 0.867, 2, 0.4, 0, 0, 0, 'wood'], ['floor', -4.833, 0, -10.63, 0.8, 0.012, 0.03, 0, 0, 0, 'plain', '#ffd36b'],
  ['floor', -6.95, -0.25, -12.5, 5.4, 0.25, 3.66, 0, 0, 0, 'plain', '#2b2150'], ['floor', -6.95, 2.6, -12.55, 5.4, 0.3, 3.5, 0, 0, 0, 'plain', '#1d1638'], ['wall', -6.95, 0, -14.15, 5.4, 2.6, 0.2, 0, 0, 0, 'plain', '#3a2c6e'],
  ...[-9.5, -4.35].map(x => ['wall', x, 0, -12.5, 3.3, 2.6, 0.2, 90, 0, 0, 'plain', '#33265f']), ['wall', -7.35, 0, -11, 4.17, 2.6, 0.1, 0, 0, 0, 'plain', '#33265f'],
  ...Array.from({ length: 20 }, (_, i) => ['floor', -8.9 + i % 5, 0, -13.6 + Math.floor(i / 5) * 0.75, 0.9, 0.015, 0.65, 0, 0, 0, 'plain', ['#e8523f', '#3f8fe8', '#e8b13f', '#3fb86a'][(i + Math.floor(i / 5)) % 4]]),
  ['stump', -7.9, 0, -13.2, 0.9, 0.8, 0.9, 0, 0, 0], ['player', -7.9, 0, -13.2, 1, 0.93, 0.74, 0, 0, 0, '', '#ffc62e'], ['lantern', -9.1, 0, -13.75, 0.3, 0.45, 0.3, 0, 0, 0], ['lantern', -4.75, 0, -13.75, 0.3, 0.45, 0.3, 0, 0, 0], ['text', -5.9, 0.75, -14.04, 1.6, 0.3, 0.05, 0, 0, 0, '', 'shhh, tell nobody'],
];
export const pieces = [...design.pieces.filter(p => !isBed(p) && !isVented(p) && !(p[0] === 'text' && NOTES.includes(p[11]))), ...EXTRA].map(([kind, x, y, z, w, h, d, turn, lean, side, skin, more]) => ({
  kind, skin, more, // more: a block's or a statue's colour, or the words of a text
  size: V(w, h, d), p: V(x, (kind === 'player' ? 0.8 : y) + h / 2, z), // the statue was drawn floating above its stump
  q: new Quaternion().setFromEuler(new Euler(...[lean, turn, side].map(a => a * Math.PI / 180), 'YXZ')),
  porch: z > 0.5 && x > 2, // can be seen from the forest
}));
export const solid = (p, half, q = new Quaternion()) => box(p.clone().applyQuaternion(TURN).add(PLACE), half, TURN.clone().multiply(q));
const solids = pieces.map(({ kind, size, p, q }) => solid(p, size.clone().multiplyScalar(0.5).multiply(kind === 'stump' || kind === 'head' ? V(0.9, 1, 0.9) : kind === 'player' ? V(0.45, 0.95, 0.55) : V(1, 1, 1)), q)); // 0.9: round ones, and a statue is mostly air
export const grate = solid(V(-2.6, 0.475, 3.05), V(0.45, 0.475, 0.05)); // shut for everybody without an admin code
export const buttons = solids.filter((s, i) => pieces[i].kind === 'button'), shop = [...solids.filter((s, i) => !buttons.includes(s) && pieces[i].kind !== 'veil'), grate]; // hands go through buttons, or a slap would throw you across the room

// the computer's keys, on the leaning keyboard: [what they type, columns, rows] in rows of 15 cm. u goes right, v goes up, seen by somebody in front of it. Hands go through these too
const LEAN = 25 * Math.PI / 180, flat = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(V(0, 0, -1), V(-Math.cos(LEAN), Math.sin(LEAN), 0), V(Math.sin(LEAN), Math.cos(LEAN), 0))), middle = V(-1.137, 1.088, -1.42);
const key = (key, u, v, w = 0.13, h = 0.13) => { const p = V(u, v, 0.02).applyQuaternion(flat).add(middle); return { key, u, v, w, h, p, q: flat, solid: solid(p, V(w / 2, h / 2, 0.02), flat) }; };
export const keys = [...['1234567890', 'QWERTYUIOP', 'ASDFGHJKL-', 'ZXCVBNM'].flatMap((row, j) => [...row].map((c, i) => key(c, -0.845 + i * 0.15, 0.225 - j * 0.15))), key('SPACE', 0.355, -0.225, 0.43), key('<', 0.695, 0.225), key('>', 0.845, 0.225), key('DEL', 0.77, 0.075, 0.28), key('ENTER', 0.77, -0.15, 0.28, 0.28)];

// the cliff with a doorway in it: left, right and above. Only its front stays, the wood room is right behind
const THIN = 1.45, wide = cliff.half.x, top = cliff.p.y + cliff.half.y, low = cliff.p.y - cliff.half.y, part = (x, X, y, Y) => Object.assign(solid(V((x + X) / 2, (y + Y) / 2, FACE - THIN), V((X - x) / 2, (Y - y) / 2, THIN)), { look: 'cliff' });
const DOOR = 5.2, [next, far] = shapes.filter(s => s.look === 'cliff').slice(19, 21), front = [part(6.5 - wide, 5.05, low, DOOR), part(7.95, 6.5 + wide, low, DOOR), part(5.05, 7.95, 2.9, DOOR)]; // upright up to here, over the sign
// the next two reach into the rooms too, so only their fronts stay as well: behind the first one there is just the corridor's wall
const slice = (c, y, Y, thin) => Object.assign(box(V(0, 0, thin - c.half.z).applyQuaternion(c.q).add(c.p).setY((y + Y) / 2), V(c.half.x, (Y - y) / 2, thin), c.q), { look: 'cliff' }), top2 = c => c.p.y + c.half.y, base = c => c.p.y - c.half.y;
const walls = [...shapes.filter(s => s.look === 'cliff' && ![cliff, next, far].includes(s)).flatMap(s => bands(s)), ...bands(part(6.5 - wide, 6.5 + wide, DOOR, top), DOOR, 1), ...bands(slice(next, DOOR, top2(next), THIN), DOOR), ...bands(slice(far, base(far), top2(far), 0.3))];
shapes.splice(0, Infinity, ...shapes.filter(s => s.look !== 'cliff'), ...front, slice(next, low, DOOR, 0.3), ...walls);
export const HOLE = [[-7.65, 6.7], [1, 6.7], [1, 6.6], [8.25, 6.6], [8.25, -12.5], [-4.25, -14.3], [-9.6, -14.3], [-9.6, -10.9], [-13.3, -10.9], [-13.3, 0.2], [-18.7, 0.2], [-18.7, 5.05], [-7.65, 5.05]].map(([x, z]) => V(x, 0, z).applyQuaternion(TURN).add(PLACE)); // no lawn here, it would show through the floors

/* Where somebody is. trophy: in the trophy room or the corridor to it. shop: far enough in that only the shop can be touched, and its rooms can come into view.
   forest: the way out can still come into view. Both are true at the corner, so neither ever pops in. */
export const secret = p => { const { x, y, z } = toShop(p); return x > -9.6 && x < -4.25 && y > -1 && y < 2.9 && z > -14.3 && z < -10.85; };
export function where(p) {
  const { x, y, z } = toShop(p), trophy = y > -1 && (secret(p) || x > -18.7 && x < -13.2 && y < 3.1 && z > 0.2 && z < 5.2 || x > -13.3 && x < -4.3 && y < 5.5 && z > -10.9 && z < 5 || x > -7.7 && x < 1.1 && y < 3 && z > 3.3 && z < 6.8), inside = trophy || x > -4.25 && x < 8.5 && y > -1 && y < 3 && z > -12.5 && z < 5.6;
  return { trophy, shop: inside, forest: !inside || x > 4.2 && z > 0.5 };
}
export class Land extends World {
  constructor(pit) { super(shapes, pit); this.all = [...shapes, ...shop]; }
  // The wind over the cliffs, and very high up: it turns the speed v of somebody at p back towards the map. Behind the cliffs it lifts them over first. True if it blows
  blow(p, v, dt) {
    const r = Math.hypot(p.x, p.z), deep = r - EDGE + 2, high = p.y > 55; if (p.y > 80 /* what is up there is indoors */ || !(high || deep > 0) || where(p).shop) return false;
    const hit = deep > 0 && this.cast(p, 0, V(-p.x, 0, -p.z), 5), wall = !!hit && hit.shape.look === 'cliff'; if (!high && !wall && p.y < RED + 1.5) return false;
    if (wall) v.y = Math.max(v.y, 5); else if (deep > 0) { const add = Math.max(0, Math.min((30 + 40 * deep) * dt, 7 + (v.x * p.x + v.z * p.z) / r)) / r; v.x -= p.x * add; v.z -= p.z * add; }
    if (high) v.y -= Math.max(0, Math.min(30 * dt, v.y + 6)); return true;
  }
  focus(p, r) { this.shapes = where(p).shop ? shop : this.all; super.focus(p, r); }
}
