/* The settings board in the shop: a colour wheel to put a hand on. Round it goes the colour, towards the middle it gets paler, and the strip next to it makes it darker. */
import * as T from '../cubes/three.module.min.js';
import { toShop } from './shop.js?v=16';

const AT = { x: -3.35, y: 1.03, z: 1.225 }, W = 2.5, H = 1.4, WHEEL = { u: -0.5, v: -0.05, r: 0.52 }, STRIP = { u: 0.37, v: -0.05, w: 0.13, h: 0.5 }, OWN = { u: 0.9, v: -0.05, w: 0.24, h: 0.24 }, DARK = 0.15, TAN = '#b48f58'; // the board looks along +x: u goes right and v up from its middle, w and h are half sizes
export const mix = (h, s, v) => '#' + [5, 3, 1].map(n => { const k = (n + h * 6) % 6; return Math.round(255 * v * (1 - s * Math.max(0, Math.min(k, 4 - k, 1)))).toString(16).padStart(2, '0'); }).join('');
export const unmix = c => { const [r, g, b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255), v = Math.max(r, g, b), d = v - Math.min(r, g, b), h = !d ? 0 : v === r ? ((g - b) / d + 6) % 6 : v === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h / 6, v ? d / v : 0, v]; };
export function disc(R) { // a picture of all colours at their brightest, R pixels from its middle to its edge
  const c = document.createElement('canvas'); c.width = c.height = R * 2; const d = c.getContext('2d'), pic = d.createImageData(R * 2, R * 2); for (let y = 0; y < R * 2; y++) for (let x = 0; x < R * 2; x++) { const far = Math.hypot(x - R, y - R) / R; if (far > 1) continue; const hex = mix((Math.atan2(R - y, x - R) / 6.28319 + 1) % 1, Math.min(1, far / 0.94), 1); pic.data.set([1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).concat(255), (y * R * 2 + x) * 4); } d.putImageData(pic, 0, 0); return c;
}
const inside = (o, u, v) => Math.abs(u - o.u) <= o.w && Math.abs(v - o.v) <= o.h;
export class Wheel {
  constructor(host) { Object.assign(this, { host, shown: null, down: [false, false] }); } // host: colour() is the one now, or '' for the own fur. set(colour, done)
  pick(u, v) { // what a hand at this place means: a colour, '' or null
    const was = this.host.colour(), [h, s, k] = unmix(was || TAN), x = u - WHEEL.u, y = v - WHEEL.v, far = Math.hypot(x, y);
    if (far <= WHEEL.r + 0.03) return mix((Math.atan2(y, x) / 6.28319 + 1) % 1, Math.min(1, far / (WHEEL.r - 0.03)), was ? Math.max(DARK, k) : 1); if (inside(STRIP, u, v)) return mix(h, s, DARK + (1 - DARK) * Math.min(1, Math.max(0, (v - STRIP.v + STRIP.h - 0.03) / (2 * STRIP.h - 0.06)))); return inside(OWN, u, v) ? '' : null;
  }
  touch(i, p) { // a hand, in the world. True when it just came down on something
    const { x, y, z } = toShop(p), c = Math.abs(x - AT.x - 0.05) < 0.06 ? this.pick(AT.z - z, y - AT.y) : null, was = this.down[i]; this.down[i] = c !== null; if (c !== null && c !== this.host.colour()) this.host.set(c, false); if (c === null && was) this.host.set(this.host.colour(), true); return c !== null && !was;
  }
  click(from, way) { const o = toShop(from), to = toShop(from.clone().add(way)).sub(o), k = (AT.x - o.x) / to.x; if (!(k > 0 && k < 2.5)) return false; const c = this.pick(AT.z - o.z - to.z * k, o.y + to.y * k - AT.y); if (c === null) return false; this.host.set(c, true); return true; }
  build() {
    const c = document.createElement('canvas'), map = this.map = new T.CanvasTexture(c); c.width = 1000; c.height = 560; map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4; const o = new T.Mesh(new T.PlaneGeometry(W, H), new T.MeshBasicMaterial({ map })); o.position.set(AT.x + 0.004, AT.y, AT.z); o.rotation.y = Math.PI / 2; this.disc = null; return o;
  }
  update() {
    const now = this.host.colour(); if (now === this.shown) return; this.shown = now; const g = this.map.image.getContext('2d'), K = 400, X = u => 500 + u * K, Y = v => 280 - v * K, [h, s, v] = unmix(now || TAN), cx = X(WHEEL.u), cy = Y(WHEEL.v), R = WHEEL.r * K;
    g.fillStyle = '#17201c'; g.fillRect(0, 0, 1000, 560); g.fillStyle = '#0b100e'; g.beginPath(); g.arc(cx, cy, R + 10, 0, 7); g.fill();
    g.drawImage(this.disc ||= disc(R), cx - R, cy - R);
    const ring = (x, y, r) => { g.lineWidth = 7; g.strokeStyle = '#000000'; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.lineWidth = 3; g.strokeStyle = '#ffffff'; g.stroke(); }; if (now) ring(cx + Math.cos(h * 6.28319) * s * R * 0.94, cy - Math.sin(h * 6.28319) * s * R * 0.94, 14);
    const sx = X(STRIP.u - STRIP.w), sh = STRIP.h * 2 * K, sy = Y(STRIP.v + STRIP.h), fade = g.createLinearGradient(0, sy, 0, sy + sh); fade.addColorStop(0, mix(h, s, 1)); fade.addColorStop(1, mix(h, s, DARK)); g.fillStyle = fade; g.fillRect(sx, sy, STRIP.w * 2 * K, sh); if (now) { g.strokeStyle = '#ffffff'; g.lineWidth = 5; g.strokeRect(sx - 4, sy + sh * (1 - Math.max(0, v - DARK) / (1 - DARK)) - 6, STRIP.w * 2 * K + 8, 12); }
    const word = (t, u, y, size = 30) => { g.font = `bold ${size}px system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f1ead9'; g.fillText(t, X(u), y); }; g.fillStyle = TAN; g.fillRect(X(OWN.u - OWN.w), Y(OWN.v + OWN.h), OWN.w * 2 * K, OWN.h * 2 * K); if (!now) { g.strokeStyle = '#ffffff'; g.lineWidth = 6; g.strokeRect(X(OWN.u - OWN.w), Y(OWN.v + OWN.h), OWN.w * 2 * K, OWN.h * 2 * K); } word('Own fur', OWN.u, Y(OWN.v - OWN.h) + 30); word('Fur colour', WHEEL.u, 26, 36); word('Darker', STRIP.u, Y(STRIP.v - STRIP.h) + 24, 26); this.map.needsUpdate = true;
  }
}
