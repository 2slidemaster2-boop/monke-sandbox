/* The little screen next to the big mirror: which hat and which title to wear, out of what somebody has. Touched or clicked like the colour wheel. */
import * as T from '../cubes/three.module.min.js';
import { toShop } from './shop.js?v=16';

const AT = { x: 6.7, y: 0.98, z: -3.506 }, W = 1.5, H = 1.3, ROW = 0.112, TOP = 0.36; // it looks along -z, so to the left is +x
export const TITLES = ['none', 'early', 'found', 'streaker', 'jester', 'maker'], TITLE_NAMES = { none: 'None', early: 'EARLY!', found: 'FOUND IT!', streaker: 'STREAKER', jester: 'The Jester', maker: 'The Game Maker' };
// the title somebody shows. choice: what was saved, anything at all. has: which of them are theirs right now. Without a choice an admin's goes first
export const pickTitle = (choice, has) => choice === 'none' || TITLES.includes(choice) && has[choice] ? choice : TITLES.slice(1).reverse().find(t => has[t]) || 'none';
const place = (col, i) => [col ? 0.375 : -0.375, TOP - i * ROW, 0.345, ROW * 0.44]; // the middle and half sizes of a row
export class Closet {
  constructor(host) { Object.assign(this, { host, shown: '', down: [false, false] }); } // host: lists() gives hats and titles, each [what, its name, is it worn]. wear(column, what)
  at(u, v) { const lists = this.host.lists(); for (const col of [0, 1]) for (let i = 0; i < lists[col].length; i++) { const [x, y, w, h] = place(col, i); if (Math.abs(u - x) <= w && Math.abs(v - y) <= h) return [col, lists[col][i][0]]; } return null; }
  touch(i, p) { // a hand, in the world. It has to leave the screen before it can press again. True when it pressed
    const o = toShop(p), on = Math.abs(o.z - AT.z + 0.05) < (this.down[i] ? 0.09 : 0.06) && Math.abs(o.x - AT.x) < W / 2 && Math.abs(o.y - AT.y) < H / 2, was = this.down[i]; this.down[i] = on; const k = on && !was && this.at(AT.x - o.x, o.y - AT.y); if (k) this.host.wear(...k); return !!k; }
  click(from, way) { const o = toShop(from), to = toShop(from.clone().add(way)).sub(o), far = (AT.z - o.z) / to.z; if (!(to.z > 0 && far > 0 && far < 2.5)) return false; const k = this.at(AT.x - o.x - to.x * far, o.y + to.y * far - AT.y); if (k) this.host.wear(...k); return !!k; }
  build() {
    const c = document.createElement('canvas'), map = this.map = new T.CanvasTexture(c); c.width = 900; c.height = 780; map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4; const o = new T.Mesh(new T.PlaneGeometry(W, H), new T.MeshBasicMaterial({ map })); o.position.set(AT.x, AT.y, AT.z - 0.004); o.rotation.y = Math.PI; return o; }
  update() {
    const lists = this.host.lists(), now = JSON.stringify(lists); if (now === this.shown) return; this.shown = now; const g = this.map.image.getContext('2d'), K = 600, X = u => 450 + u * K, Y = v => 390 - v * K;
    const word = (t, x, y, size, c, align, wide) => { g.font = `bold ${size}px system-ui,sans-serif`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(t, x, y, wide); }; g.fillStyle = '#17201c'; g.fillRect(0, 0, 900, 780);
    ['Your hats', 'Your titles'].forEach((t, col) => word(t, X(place(col, 0)[0]), Y(0.52), 50, '#ffd36b', 'center', 400));
    lists.forEach((list, col) => list.forEach(([, name, on], i) => { const [x, y, w, h] = place(col, i); g.fillStyle = on ? '#2c8a3d' : '#33463e'; g.beginPath(); g.roundRect(X(x - w), Y(y + h), w * 2 * K, h * 2 * K, 12); g.fill(); word(name, X(x - w) + 20, Y(y), 34, '#ffffff', 'left', 270); if (on) word('ON', X(x + w) - 20, Y(y), 30, '#d8ffdf', 'right'); })); this.map.needsUpdate = true;
  }
}
