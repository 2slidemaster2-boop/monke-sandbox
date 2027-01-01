/* Draws the shop: one mesh per texture, so the whole place costs a dozen draw calls. */
import * as T from '../cubes/three.module.min.js';
import { LOOKS, box } from './textures.js';
import { pieces, PLACE, TURN } from './shop.js?v=1';

const at = (geo, [w, h, d], [x, y, z] = [0, 0, 0]) => geo.clone().scale(w, h, d).translate(x, y, z);
const CUBE = new T.BoxGeometry(1, 1, 1), ROUND = new T.CylinderGeometry(0.43, 0.5, 1, 10);
const ink = (geo, colour) => { const c = new T.Color(colour), n = geo.attributes.position.count; return geo.setAttribute('color', new T.Float32BufferAttribute(Array.from({ length: n }, () => c.toArray()).flat(), 3)); };
// pieces without a texture, built inside a 1 m cube like in designer.html: [geometry, colour, size, place, glows]
const PARTS = {
  stump: [[ROUND, '#7a5a3d', [1, 0.94, 1], [0, -0.03, 0]], [ROUND, '#a67c4c', [0.8, 0.04, 0.8], [0, 0.46, 0]], [ROUND, '#39ff14', [0.4, 0.02, 0.4], [0, 0.49, 0], 1]],
  mirror: [[CUBE, '#a67c4c', [1, 1, 0.8], [0, 0, -0.1]], [CUBE, '#a9d3dd', [0.86, 0.93, 0.2], [0, 0, 0.4]]],
  counter: [[CUBE, '#7a5a3d', [0.92, 0.88, 0.85], [0, -0.06, 0]], [CUBE, '#a67c4c', [1, 0.12, 1], [0, 0.44, 0]]],
  lantern: [[CUBE, '#2a2f31', [1, 0.12, 1], [0, -0.44, 0]], [CUBE, '#ffd36b', [0.7, 0.62, 0.7], [0, -0.07, 0], 1], [CUBE, '#2a2f31', [1, 0.12, 1], [0, 0.3, 0]], [CUBE, '#2a2f31', [0.2, 0.14, 0.2], [0, 0.43, 0]]],
  sign: [[CUBE, '#2a2f31', [1, 1, 0.9], [0, 0, -0.05]]],
  hat: [[ROUND, 0, [1, 0.12, 1], [0, -0.44, 0]], [ROUND, 0, [0.6, 0.86, 0.6], [0, 0.07, 0]], [ROUND, '#2a2f31', [0.66, 0.2, 0.66], [0, -0.28, 0]]],
  mod: [[CUBE, '#2a2f31', [1, 1, 1]], [CUBE, 0, [1.04, 0.3, 1.04], [0, 0, 0], 1]],
};
const BRIGHT = ['#e8523f', '#3f8fe8', '#e8b13f', '#8a5fe0', '#3fb86a'];
function merge(list) {
  const all = list.map(g => g.index ? g.toNonIndexed() : g), out = new T.BufferGeometry();
  for (const name in all[0].attributes) {
    const from = all.map(g => g.attributes[name]), a = new Float32Array(from.reduce((n, f) => n + f.array.length, 0)); let i = 0;
    for (const f of from) { a.set(f.array, i); i += f.array.length; }
    out.setAttribute(name, new T.BufferAttribute(a, from[0].itemSize));
  }
  return out;
}
const INK = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }), GLOW = new T.MeshBasicMaterial({ vertexColors: true });

// every word is a picture from signs/, all on one texture
const WORDS = { 'posh-shop': '#39ff14', 'howl-coins': '#ffd36b', 0: '#ffd36b', cosmetics: '#f1ead9', mods: '#f1ead9', 'mod-menus': '#f1ead9', 'coming-soon': '#b9c9b4' };
async function words() {
  const c = document.createElement('canvas'), g = c.getContext('2d'), spots = {}; c.width = c.height = 512;
  await Promise.all(Object.keys(WORDS).map(async (name, i) => { const pic = new Image(); pic.src = `signs/${name}.png`; try { await pic.decode(); } catch (e) { return; } g.drawImage(pic, 4, i * 64 + 11); spots[name] = [pic.naturalWidth, pic.naturalHeight, i * 64 + 11]; }));
  g.globalCompositeOperation = 'source-atop'; Object.values(WORDS).forEach((colour, i) => { g.fillStyle = colour; g.fillRect(0, i * 64, 512, 64); });
  g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#17201c'; g.fillRect(0, 0, 512, 512);
  const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
  return { ink: new T.MeshBasicMaterial({ map }), write(name, tall, x, y, z, turn = 0) { // the board ends where the letters do, plus a small edge
    const [w, h, top] = spots[name] || [40, 42, 459], k = tall / h, geo = new T.PlaneGeometry((w + 8) * k, (h + 16) * k), uv = geo.attributes.uv;
    for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) * (w + 8) / 512, 1 - (top + h + 8 - uv.getY(i) * (h + 16)) / 512);
    return geo.rotateY(turn).translate(x, y, z);
  } };
}

export async function drawShop() {
  const porch = new T.Group(), rooms = new T.Group(), lean = pieces.find(o => o.kind === 'sign').q, { ink: text, write } = await words(), m = new T.Matrix4(); let sign, n = 0;
  for (const g of [porch, rooms]) {
    g.position.copy(PLACE).y += 0.005; g.quaternion.copy(TURN); // a hair above the grass
    const lots = new Map(), put = (mat, geo) => { lots.has(mat) || lots.set(mat, []); lots.get(mat).push(geo); };
    pieces.forEach((o, i) => {
      if (o.porch !== (g === porch)) return;
      const size = o.size.clone().addScalar(i * 3e-4); m.compose(o.p, o.q, size); // each piece a hair bigger than the one before, or overlapping ones flicker
      if (o.skin) return put(LOOKS[o.skin], box(...o.size, o.skin).geometry.applyMatrix4(m));
      const colour = BRIGHT[n++ % 5], geos = PARTS[o.kind].map(([geo, c, s, p, glows]) => [glows ? GLOW : INK, ink(at(geo, s, p), c || colour)]);
      if (o.kind === 'sign') { // hangs from its left end
        const hook = new T.Vector3(-1.05, 0.2, 0); sign = new T.Group(); sign.position.copy(hook).applyQuaternion(o.q).add(o.p); sign.quaternion.copy(o.q); g.add(sign);
        const face = new T.Mesh(write('posh-shop', 0.32, 0, 0, size.z / 2 + 0.002), text), back = new T.Mesh(geos[0][1].scale(...size), INK); for (const x of [face, back]) { x.position.sub(hook); sign.add(x); }
      } else for (const [mat, geo] of geos) put(mat, geo.applyMatrix4(m));
    });
    if (g === rooms) [['howl-coins', 0.3, 0.25, 1.85, 2.97, Math.PI], ['0', 0.5, 0.25, 1.2, 2.97, Math.PI], ['cosmetics', 0.22, -3.47, 2.1, 0, Math.PI / 2], ['coming-soon', 0.13, -3.47, 1.8, 0, Math.PI / 2], ['cosmetics', 0.22, 3.47, 2.1, -1.1, -Math.PI / 2], ['coming-soon', 0.13, 3.47, 1.8, -1.1, -Math.PI / 2],
      ['mods', 0.3, -3.47, 2.1, -6.25, Math.PI / 2], ['coming-soon', 0.15, -3.47, 1.72, -6.25, Math.PI / 2], ['mod-menus', 0.16, 3.6, 2.625, -8.97]].forEach(w => put(text, write(...w)));
    for (const [mat, list] of lots) g.add(new T.Mesh(merge(list), mat));
  }
  // mod menus on show above the stumps: a board with a coloured edge and rows of buttons, the same on both sides
  const menus = pieces.filter(o => o.kind === 'stump').map((o, i) => {
    const row = (y, w, c, h = 0.045) => ink(at(CUBE, [w, h, 0.05], [0, y, 0]), c), menu = new T.Mesh(merge([ink(at(CUBE, [0.44, 0.56, 0.03]), BRIGHT[i]), ink(at(CUBE, [0.4, 0.52, 0.04]), '#17201c'), row(0.2, 0.34, BRIGHT[i], 0.07), ...[0.09, 0.01, -0.07, -0.15].map((y, j) => row(y, 0.32, j === i ? '#39ff14' : '#5b6b66')), row(-0.22, 0.14, '#e8523f', 0.03)]), GLOW);
    menu.position.copy(o.p).y += o.size.y / 2 + 0.36; rooms.add(menu); return menu;
  });
  return { porch, rooms, update(t) { sign.quaternion.copy(lean).multiply(SWAY.setFromAxisAngle(FRONT, Math.sin(t * 1.3) * 0.025)); if (rooms.visible) menus.forEach((o, i) => { o.rotation.y = t * 0.8 + i * 2; }); } };
}
const SWAY = new T.Quaternion(), FRONT = new T.Vector3(0, 0, 1);
