/* The hats: how they look, what a slap on the shop's buttons does, and the Howl Coins everything costs. */
import * as T from '../cubes/three.module.min.js';

// vertex-coloured shapes joined into one mesh, used for the shop too
export const INK = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true });
export const ink = (geo, colour) => { const c = new T.Color(colour).toArray(), n = geo.attributes.position.count; geo.deleteAttribute('uv'); return geo.setAttribute('color', new T.Float32BufferAttribute(Array.from({ length: n }, () => c).flat(), 3)); };
export function merge(list) {
  const all = list.map(g => g.index ? g.toNonIndexed() : g), out = new T.BufferGeometry();
  for (const name in all[0].attributes) {
    const from = all.map(g => g.attributes[name]), a = new Float32Array(from.reduce((n, f) => n + f.array.length, 0)); let i = 0;
    for (const f of from) { a.set(f.array, i); i += f.array.length; }
    out.setAttribute(name, new T.BufferAttribute(a, from[0].itemSize));
  }
  return out;
}

// built around the howler's head: +z is the face, the skull is 0.12 wide at y = 0.1 and ends at y = 0.15
const drum = (c, low, high, y, tall, seg = 14) => ink(new T.CylinderGeometry(high, low, tall, seg).translate(0, y + tall / 2, 0), c);
const dome = (c, r, y, tall) => ink(new T.SphereGeometry(1, 14, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(r, tall, r).translate(0, y, 0), c);
const bead = (c, r, x, y, z) => ink(new T.IcosahedronGeometry(r, 1).translate(x, y, z), c);
const round = (n, f) => Array.from({ length: n }, (_, i) => f(Math.sin(i / n * Math.PI * 2), Math.cos(i / n * Math.PI * 2), i));
const curl = (geo, k) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + k * p.getX(i) ** 2); geo.computeVertexNormals(); return geo; };
// friends are told the place in this list, and it is what gets saved: only ever add hats at the end
export const HATS = [
  { name: 'top-hat', price: 250, parts: [drum('#23262b', 0.205, 0.205, 0.095, 0.014, 18), drum('#2d3138', 0.128, 0.142, 0.105, 0.21), drum('#c8372d', 0.131, 0.134, 0.108, 0.04)] },
  { name: 'cap', price: 100, parts: [dome('#2f72c9', 0.142, 0.075, 0.125), drum('#24589c', 0.143, 0.143, 0.07, 0.02), ink(new T.CylinderGeometry(0.125, 0.125, 0.014, 12, 1, false, -Math.PI / 2, Math.PI).scale(1, 1, 1.15).rotateX(0.16).translate(0, 0.082, 0.1), '#e9ecef'), bead('#e9ecef', 0.016, 0, 0.2, 0)] },
  { name: 'party-hat', price: 50, parts: [...['#e84f9a', '#ffe066', '#3fb8e8', '#ffe066', '#e84f9a'].map((c, i) => drum(c, 0.122 * (1 - i / 5), 0.122 * (0.8 - i / 5), 0.1 + i * 0.056, 0.056)), bead('#f4f6f7', 0.032, 0, 0.385, 0)] },
  { name: 'crown', price: 500, parts: [drum('#b3262f', 0.118, 0.118, 0.09, 0.055), drum('#f0b429', 0.137, 0.142, 0.085, 0.05), ...round(8, (x, z) => ink(new T.ConeGeometry(0.036, 0.085, 4).translate(x * 0.124, 0.17, z * 0.124), '#f0b429')), ...round(8, (x, z) => bead('#ffe08a', 0.012, x * 0.124, 0.218, z * 0.124)), ...round(8, (x, z, i) => bead(['#e23b4e', '#3c7be0'][i % 2], 0.014, x * 0.137, 0.11, z * 0.137))] },
  { name: 'beanie', price: 75, parts: [dome('#3c9a6a', 0.138, 0.1, 0.14), drum('#e9e4d4', 0.139, 0.131, 0.15, 0.022), drum('#2c7550', 0.146, 0.146, 0.07, 0.05), bead('#e9e4d4', 0.045, 0, 0.255, 0)] },
  { name: 'cowboy-hat', price: 200, parts: [ink(curl(new T.CylinderGeometry(0.24, 0.235, 0.014, 20).scale(1, 1, 0.88), 1.5).translate(0, 0.095, 0), '#8a5a2f'), drum('#9c6836', 0.132, 0.108, 0.1, 0.13), drum('#3c2616', 0.1335, 0.129, 0.108, 0.03), ...[1, -1].map(s => ink(new T.SphereGeometry(1, 8, 5).scale(0.05, 0.03, 0.1).translate(s * 0.055, 0.226, 0), '#9c6836')), bead('#f0b429', 0.014, 0, 0.123, 0.132)] },
  { name: 'viking-helmet', price: 400, parts: [dome('#98a2a9', 0.14, 0.09, 0.14), drum('#c79a3a', 0.146, 0.146, 0.072, 0.034), ink(new T.BoxGeometry(0.026, 0.14, 0.29).translate(0, 0.155, 0), '#c79a3a'), ...[1, -1].flatMap(s => [ink(new T.CylinderGeometry(0.028, 0.038, 0.09, 8).rotateZ(-s * 1.25).translate(s * 0.165, 0.145, 0), '#e9dfc6'), ink(new T.ConeGeometry(0.03, 0.13, 8).rotateZ(-s * 0.3).translate(s * 0.218, 0.215, 0), '#e9dfc6')])] },
].map(({ name, price, parts }) => ({ name, price, geo: merge(parts) }));
export const isHat = i => Number.isInteger(i) && i >= 0 && i < HATS.length;
export const MENU = 'basic-mod-menu', PRICES = { 'long-arms': 150, fly: 500, 'sticky-walls': 200, platforms: 300 }, MODS = Object.keys(PRICES), GOODS = [...HATS.keys(), MENU, ...MODS]; // what is for sale, in the order of the buttons in shop.js
const sold = i => i === MENU || MODS.includes(i) || isHat(i); export const price = i => isHat(i) ? HATS[i].price : i === MENU ? 500 : PRICES[i];

// which button this hand just slapped, or -1. gaps: how far it is from every button. It has to leave one before it can press it again
export function slapped(held, hand, gaps) {
  if (gaps[held[hand]] < 0.12) return -1;
  const i = gaps.indexOf(Math.min(...gaps)); return held[hand] = gaps[i] < 0.05 ? i : -1;
}

const RICH = 9999999, LOCK = 1, FADE = 5, whole = n => Number.isInteger(n) && Math.abs(n) <= RICH; // everyone is rich until coins can be earned; LOCK and FADE in seconds
export const LINES = 13; // what fits on the screen
export class Wallet {
  constructor(text, save = () => {}) { // text: what save() was given last time, or anything at all
    let o; try { o = JSON.parse(text); } catch (e) { } o = o && typeof o === 'object' ? o : {};
    this.coins = whole(o.coins) && o.coins >= 0 ? o.coins : RICH;
    this.owned = new Set(Array.isArray(o.owned) ? o.owned.filter(sold) : []); this.worn = isHat(o.worn) && this.owned.has(o.worn) ? o.worn : -1; this.on = new Set((Array.isArray(o.on) ? o.on : o.arms === true ? ['long-arms'] : []).filter(m => MODS.includes(m) && this.owned.has(m))); // mods switched on. arms: how it was saved when there was one mod
    this.log = Array.isArray(o.log) ? o.log.filter(l => Array.isArray(l) && (sold(l[0]) || l[0] === 'start') && whole(l[1])).slice(0, LINES) : []; // [what, coins], newest first
    if (!this.log.length) this.log.push(['start', this.coins]);
    this.save = () => save(JSON.stringify({ coins: this.coins, owned: [...this.owned], worn: this.worn, on: [...this.on], log: this.log })); this.asked = {}; this.held = [-1, -1];
  }
  sure(i, t) { return t - this.asked[i] < FADE; }
  says(i, t) { return this.owned.has(i) ? !isHat(i) ? 'owned' : this.worn === i ? 'take-off' : 'wear' : MODS.includes(i) && !this.owned.has(MENU) ? 'needs-mod-menu' : this.sure(i, t) ? 'are-you-sure' : 'price'; }
  press(i, t) { // true when something changed for good
    if (['owned', 'needs-mod-menu'].includes(this.says(i, t))) return false;
    if (this.owned.has(i)) this.worn = this.worn === i ? -1 : i;
    else if (!this.sure(i, t)) { this.asked[i] = t; return false; }
    else if (t - this.asked[i] < LOCK) return false;
    else {
      delete this.asked[i]; if (this.coins < price(i)) return false;
      this.coins -= price(i); this.owned.add(i); this.log.unshift([i, -price(i)]); this.log.length = Math.min(this.log.length, LINES);
    }
    this.save(); return true;
  }
  flip(mod) { if (!MODS.includes(mod) || !this.owned.has(mod)) return false; if (!this.on.delete(mod)) this.on.add(mod); this.save(); return true; } // from the mod menu
  touch(hand, gaps, t) {
    const i = slapped(this.held, hand, gaps); return i >= 0 && this.press(GOODS[i], t);
  }
}
