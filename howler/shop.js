/* The POSH SHOP as solid shapes, dug into one cliff of the forest. shop-look.js draws exactly these.
   Everything here is in the designer's own coordinates until solid() puts it in the world. */
import { Vector3, Quaternion, Euler } from '../cubes/three.module.min.js';
import { World, box } from './loco.js?v=4';
import { shapes, leanBack } from './forest.js?v=4';
import design from './shop-design.js?v=1';

const V = (x, y, z) => new Vector3(x, y, z), FACE = 6.7; // the cliff's front is at z = 6.7, the doorway is around x = 6.5
const cliff = shapes.filter(s => s.look === 'cliff')[18]; // ahead of the start and a little left, with nothing growing in front
export const TURN = cliff.q.clone().multiply(new Quaternion(0, 1, 0, 0));
export const PLACE = V(-6.5, 0, cliff.half.z - FACE).applyQuaternion(TURN).add(cliff.p).setY(0);
const toShop = p => p.clone().sub(PLACE).applyQuaternion(TURN.clone().invert());

// what the design needs to be a closed cave, in the same form as its pieces
const EXTRA = [
  ['floor', 6.125, 2.75, 3.5, 4.25, 0.5, 6, 0, 0, 0, 'stone'], ['floor', -0.125, 2.75, 0.125, 8.25, 0.5, 6.75, 0, 0, 0, 'stone'], ['floor', 2.125, 2.75, -7.875, 12.75, 0.5, 9.25, 0, 0, 0, 'stone'], // roof
  ['floor', 2.125, -0.52, -6, 12.75, 0.5, 13, 0, 0, 0, 'stone'], // under the gaps between the floors
  ['wall', -3.75, 0, -11.375, 1.75, 2.75, 0.5, 90, 0, 0, 'stone'], // the open end of the stairs
  ...[0, 1, 2, 3, 4, 5].map(i => ['wall', 5.08, 0.02 + i * 0.455, -11.125, 1.3, 0.38, 0.06, 90, 0, i % 2 ? 1 : -1, 'wood']), // the stairs are boarded up: take these away to open the 2nd floor
  ['wall', 5.15, 1.15, -11.125, 2.5, 0.22, 0.06, 90, 0, 62, 'wood'],
  ...[[-2.25, 90, [-2, -1, 0, 1]], [2.75, -90, [-2.5, -1.25, 0]]].flatMap(([x, turn, spots]) => spots.flatMap(z => [['head', x, 1, z, 0.34, 0.62, 0.34, turn, 0, 0], ['button', x + 0.465 * Math.sign(turn), 0.66, z, 0.62, 0.2, 0.1, turn, 0, 0]])), // one for each of HATS in hats.js
  ['button', 2.35, 0.95, -8.91, 0.62, 0.2, 0.1, 0, 0, 0], // for the mod menu on the first stump, low enough for short arms on the floor
  ...[-4.25, -5.25, -6.25, -7.25].map(z => ['button', -2.16, 0.42, z, 0.62, 0.2, 0.1, 90, 0, 0]), // one for each of MODS in hats.js, whose bars float above the stands. In front of the ledge, or hands would catch on it
  ...[-8.25].map(z => ['mod', -2.75, 0.75, z, 0.3, 0.3, 0.3, 0, 0, 0]), // placeholders for mods
];
export const pieces = [...design.pieces, ...EXTRA].map(([kind, x, y, z, w, h, d, turn, lean, side, skin]) => ({
  kind, skin, size: V(w, h, d), p: V(x, y + h / 2, z), q: new Quaternion().setFromEuler(new Euler(...[lean, turn, side].map(a => a * Math.PI / 180), 'YXZ')),
  porch: z > 0.5 && x > 0, // can be seen from the forest
}));
const solid = (p, half, q = new Quaternion()) => box(p.clone().applyQuaternion(TURN).add(PLACE), half, TURN.clone().multiply(q));
const solids = pieces.map(({ kind, size, p, q }) => solid(p, size.clone().multiplyScalar(0.5).multiply(kind === 'stump' || kind === 'head' ? V(0.9, 1, 0.9) : V(1, 1, 1)), q)); // 0.9: round ones
export const buttons = solids.filter((s, i) => pieces[i].kind === 'button'), shop = solids.filter(s => !buttons.includes(s)); // hands go through buttons, or a slap would throw you across the room

// the cliff with a doorway in it: left, right and above. Only its front stays, the wood room is right behind
const THIN = 1.45, wide = cliff.half.x, top = cliff.p.y + cliff.half.y, low = cliff.p.y - cliff.half.y, part = (x, X, y, Y) => Object.assign(solid(V((x + X) / 2, (y + Y) / 2, FACE - THIN), V((X - x) / 2, (Y - y) / 2, THIN)), { look: 'cliff' });
const DOOR = 5.2, next = shapes.filter(s => s.look === 'cliff')[19], front = [part(6.5 - wide, 5.05, low, DOOR), part(7.95, 6.5 + wide, low, DOOR), part(5.05, 7.95, 2.9, DOOR)]; // upright up to here, over the sign
// its neighbour reaches into that room too, so only its front stays there as well
const cut = (y, Y) => Object.assign(box(V(0, 0, THIN - next.half.z).applyQuaternion(next.q).add(next.p).setY((y + Y) / 2), V(next.half.x, (Y - y) / 2, THIN), next.q), { look: 'cliff' }), peak = next.p.y + next.half.y;
const leaning = [...shapes.filter(s => s.look === 'cliff' && s !== cliff && s !== next).flatMap(s => leanBack(s)), ...leanBack(part(6.5 - wide, 6.5 + wide, DOOR, top), DOOR, 1, 1), ...leanBack(cut(DOOR, peak), DOOR, -1, 1)];
shapes.splice(0, Infinity, ...shapes.filter(s => s.look !== 'cliff'), ...front, cut(low, DOOR), ...leaning);
export const HOLE = [[-4.25, 6.6], [8.25, 6.6], [8.25, -12.5], [-4.25, -12.5]].map(([x, z]) => V(x, 0, z).applyQuaternion(TURN).add(PLACE)); // no lawn here, it would show through the floors

/* Where somebody is. shop: far enough in that only the shop can be touched, and its rooms can come into view.
   forest: the way out can still come into view. Both are true at the corner, so neither ever pops in. */
export function where(p) {
  const { x, y, z } = toShop(p), inside = x > -4.25 && x < 8.5 && y > -1 && y < 3 && z > -12.5 && z < 5.6;
  return { shop: inside, forest: !inside || x > 4.2 && z > 0.5 };
}
export class Land extends World {
  constructor(pit) { super(shapes, pit); this.all = [...shapes, ...shop]; }
  focus(p, r) { this.shapes = where(p).shop ? shop : this.all; super.focus(p, r); }
}
