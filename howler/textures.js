/* The four shop looks, drawn in code, and boxes that repeat them by real size. Used by designer.html, ready for the game to use too. */
import * as T from '../cubes/three.module.min.js';

let seed = 41; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, px = () => rnd() * 32 | 0;
function draw(paint, min = T.NearestMipmapLinearFilter) {
  const c = document.createElement('canvas'); c.width = c.height = 32; paint(c.getContext('2d'));
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.NearestFilter; t.minFilter = min; return t;
}
const dot = (g, colour, x, y, w = 1, h = 1) => { g.fillStyle = colour; g.fillRect(x, y, w, h); };
const look = (map, more) => new T.MeshLambertMaterial({ map, flatShading: true, ...more });

// stone and wood follow the recipes in index.html
export const LOOKS = {
  stone: look(draw(g => { dot(g, '#8b8d86', 0, 0, 32, 32); for (let i = 0; i < 200; i++) dot(g, ['#7b7d77', '#989a92', '#74766f', '#a2a49b'][rnd() * 4 | 0], px(), px()); })),
  wood: look(draw(g => { for (let i = 0; i < 4; i++) {
    dot(g, ['#a67c4c', '#9b7245', '#b0865a', '#a0774a'][i], 0, i * 8, 32, 8); dot(g, '#6e4f2e', 0, i * 8, 32); dot(g, '#6e4f2e', px(), i * 8, 1, 8);
    for (let j = 0; j < 4; j++) dot(g, '#8d673c', rnd() * 28 | 0, i * 8 + 2 + rnd() * 5 | 0, 4);
  } })),
  wire: look(draw(g => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if ((x + y) % 16 < 2) dot(g, '#c3cbcd', x, y); else if ((x - y + 32) % 16 < 2) dot(g, '#8f999c', x, y); }, T.NearestFilter), { alphaTest: 0.5, side: T.DoubleSide }),
  metal: look(draw(g => {
    dot(g, '#7d888e', 0, 0, 32, 32); for (let i = 0; i < 60; i++) dot(g, ['#748086', '#87939a', '#6d787e'][rnd() * 3 | 0], rnd() * 24 | 0, px(), 3 + rnd() * 6 | 0);
    dot(g, '#4d565b', 0, 0, 32); dot(g, '#4d565b', 0, 0, 1, 32); dot(g, '#a3afb5', 1, 1, 31); dot(g, '#a3afb5', 1, 1, 1, 31);
    for (const x of [4, 27]) for (const y of [4, 27]) { dot(g, '#4d565b', x, y, 2, 2); dot(g, '#c2ccd0', x, y); }
  })),
};
const TILES = { stone: 1, wood: 1, wire: 2, metal: 1 }; // per metre

// a 1 m cube to be scaled to w, h, d: its picture is already repeated for that size. Planks run along the longer side
export function box(w, h, d, name) {
  const g = new T.BoxGeometry(1, 1, 1), uv = g.attributes.uv, k = TILES[name];
  for (let i = 0; i < uv.count; i++) {
    const [a, b] = i < 8 ? [d, h] : i < 16 ? [w, d] : [w, h], u = uv.getX(i) * a * k, v = uv.getY(i) * b * k;
    if (name === 'wood' && b > a) uv.setXY(i, v, u); else uv.setXY(i, u, v);
  }
  return new T.Mesh(g, LOOKS[name]);
}
