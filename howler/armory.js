/* The little room before a round of Infection: every mod hangs on two of its walls, for free, and a big button leads into the forest. */
import * as T from '../cubes/three.module.min.js';
import { World, box, distance } from './loco.js?v=11';
import { MODS, merge, slapped } from './hats.js?v=6';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), AT = V(0, 100, 0), W = 5, D = 4, H = 3.2, M = V(); // half as wide, half as deep, and how high
const wall = (x, y, z, w, h, d, look) => Object.assign(box(V(x, y, z).add(AT), V(w, h, d)), { look });
export const walls = [wall(0, -0.25, 0, W, 0.25, D, 'stone'), wall(0, H + 0.25, 0, W, 0.25, D, 'wood'), ...[-1, 1].flatMap(s => [wall(s * (W + 0.25), H / 2, 0, 0.25, H / 2 + 0.5, D + 0.5, 'stone'), wall(0, H / 2, s * (D + 0.25), W, H / 2 + 0.5, 0.25, 'wood')])];
export class Room extends World { constructor() { super(walls); } open() { return true; } depth() { return 0; } } // no ground under it, and no water
export const seat = i => { const z = [-0.5, 0.5, -1.5, 1.5][i >> 2 & 3]; return { p: V([-1.2, 1.2, -3.6, 3.6][i & 3], 0.8, z).add(AT), yaw: z < 0 ? 0 : Math.PI }; }; // each row looks at the nearer wall
// what can be slapped, the same on both walls: first one of each mod, then the way out. Hands go through these
const X = [-3.9, -2.6, -1.3, 1.6, 3.3], sides = f => [-1, 1].flatMap(f);
export const targets = sides(s => [...X.map((x, k) => ({ k, solid: box(V(x, 0.7, s * (D - 0.35)).add(AT), V(0.39, 0.1, 0.1)) })), { k: MODS.length, solid: box(V(0, 0.7, s * (D - 0.2)).add(AT), V(0.55, 0.22, 0.05)) }]);

export class Armory {
  constructor({ sc, shop, looks3d: { LOOKS, box: block } }) {
    const g = this.group = new T.Group(), lots = {}, ink = shop.menu.ink, at = (geo, p, s) => geo.clone().rotateY(s < 0 ? 0 : Math.PI).translate(p.x, p.y, p.z); this.bars = shop.menu.bars; this.held = [-1, -1]; g.visible = false; sc.add(g);
    for (const o of walls) { const s = o.half.clone().multiplyScalar(2); (lots[o.look] ??= []).push(block(...s, o.look).geometry.scale(...s).translate(...o.p)); } for (const [look, list] of Object.entries(lots)) g.add(new T.Mesh(merge(list), LOOKS[look]));
    g.add(new T.Mesh(merge(targets.filter(o => o.k < MODS.length).map(o => at(this.bars[o.k], o.solid.p, o.solid.p.z))), ink));
    const sheet = (w, h) => { const c = document.createElement('canvas'), map = new T.CanvasTexture(c); c.width = w; c.height = h; map.colorSpace = T.SRGBColorSpace; return { g: c.getContext('2d'), map, mat: new T.MeshBasicMaterial({ map }) }; }, face = (w, h, y, z, mat) => sides(s => { const o = new T.Mesh(at(new T.PlaneGeometry(w, h), V(0, y, s * z).add(AT), s), mat); g.add(o); return [o]; });
    const go = sheet(440, 176); this.write(go, '#2c8a3d', 'TELEPORT IN', 60); face(1.1, 0.44, 0.7, D - 0.14, go.mat); this.board = sheet(1024, 160); face(3.2, 0.5, 1.95, D - 0.02, this.board.mat); // ordinary font: these change, or are only here
    this.mine = sides(s => [0, 1, 2].map(i => { const o = new T.Mesh(this.bars[0], ink); o.position.set(-s * (i - 1) * 0.95, 1.35, s * (D - 0.12)).add(AT); o.rotation.y = s < 0 ? 0 : Math.PI; o.n = i; g.add(o); return o; }));
  }
  write({ g, map }, back, text, size) { const { width: w, height: h } = g.canvas; g.fillStyle = back; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.font = `bold ${size}px system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2, w - 40); map.needsUpdate = true; }
  update(text, mods) { if (text !== this.text) this.write(this.board, '#17201c', this.text = text, 80); for (const o of this.mine) { o.visible = o.n < mods.length; if (o.visible) o.geometry = this.bars[mods[o.n]]; } }
  slap(hands) { return hands.map((p, i) => slapped(this.held, i, targets.map(o => distance(o.solid, p, M)))).filter(i => i >= 0).map(i => targets[i].k); } // which ones were just slapped
  aim(from, way) { const hit = new World(targets.map(o => o.solid)).cast(from, 0, way, 9), o = hit && targets.find(t => distance(t.solid, hit.point, M) < 0.01); return o ? o.k : -1; }
}
