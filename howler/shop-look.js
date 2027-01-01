/* Draws the shop: one mesh per texture, so the whole place costs a dozen draw calls. */
import * as T from '../cubes/three.module.min.js';
import { LOOKS, box } from './textures.js';
import { pieces, PLACE, TURN } from './shop.js?v=11';
import { HATS, GOODS, MODS, LINES, price, INK, ink, merge } from './hats.js?v=5';
import { TUNE } from './loco.js?v=9';
import { PLANKS, TALL, THICK } from './menu.js?v=9';
import { Mirror } from './mirror.js?v=1';
import { headShape } from './howler.js?v=12';

const at = (geo, [w, h, d], [x, y, z] = [0, 0, 0]) => geo.clone().scale(w, h, d).translate(x, y, z);
const CUBE = new T.BoxGeometry(1, 1, 1), ROUND = new T.CylinderGeometry(0.43, 0.5, 1, 10);
// pieces without a texture, built inside a 1 m cube like in designer.html: [geometry, colour, size, place, glows]
const PARTS = {
  stump: [[ROUND, '#7a5a3d', [1, 0.94, 1], [0, -0.03, 0]], [ROUND, '#a67c4c', [0.8, 0.04, 0.8], [0, 0.46, 0]], [ROUND, '#39ff14', [0.4, 0.02, 0.4], [0, 0.49, 0], 1]],
  mirror: [[CUBE, '#a67c4c', [1, 1, 0.8], [0, 0, -0.1]], [CUBE, '#a9d3dd', [0.86, 0.93, 0.2], [0, 0, 0.4]]],
  counter: [[CUBE, '#7a5a3d', [0.92, 0.88, 0.85], [0, -0.06, 0]], [CUBE, '#a67c4c', [1, 0.12, 1], [0, 0.44, 0]]],
  lantern: [[CUBE, '#2a2f31', [1, 0.12, 1], [0, -0.44, 0]], [CUBE, '#ffd36b', [0.7, 0.62, 0.7], [0, -0.07, 0], 1], [CUBE, '#2a2f31', [1, 0.12, 1], [0, 0.3, 0]], [CUBE, '#2a2f31', [0.2, 0.14, 0.2], [0, 0.43, 0]]],
  sign: [[CUBE, '#2a2f31', [1, 1, 0.9], [0, 0, -0.05]]],
  head: [[ROUND, '#3a4145', [0.8, 0.05, 0.8], [0, -0.475, 0]], [ROUND, '#3a4145', [0.24, 0.3, 0.24], [0, -0.32, 0]]],
  button: [[CUBE, '#2a2f31', [1.08, 1.24, 0.9], [0, 0, -0.35]]],
  mod: [[CUBE, '#2a2f31', [1, 1, 1]], [CUBE, 0, [1.04, 0.3, 1.04], [0, 0, 0], 1]],
};
const BRIGHT = ['#e8523f', '#3f8fe8', '#e8b13f', '#8a5fe0', '#3fb86a'];
const GLOW = new T.MeshBasicMaterial({ vertexColors: true });

// every word is a picture from signs/, all on one texture
const DARK = '#17201c', LIST = '#26332d', WORDS = { // name: [letters, behind them, picture if it is not the name]
  'posh-shop': ['#39ff14', DARK], 'howl-coins': ['#ffd36b', DARK], cosmetics: ['#f1ead9', DARK], mods: ['#f1ead9', DARK], 'mod-menus': ['#f1ead9', DARK], 'coming-soon': ['#b9c9b4', DARK],
  price: ['#ffffff', '#2c8a3d', 'digits'], 'are-you-sure': ['#ffffff', '#d42a22'], wear: ['#ffffff', '#2d6fb5'], 'take-off': ['#ffffff', '#59656b'], owned: ['#ffffff', '#59656b'],
  'menu-title': ['#ffd36b', '#2b1c10', 'basic-mod-menu'],  on: ['#ffffff', '#2c8a3d'], off: ['#ffffff', '#59656b'], ...Object.fromEntries(MODS.flatMap(m => [[m, ['#f1ead9', LIST]], ['bar-' + m, ['#ffffff', '#08090a', m]]])), 'needs-mod-menu': ['#ffffff', '#59656b'], empty: ['#a08c6c', '#2b1c10'], 'basic-mod-menu': ['#f1ead9', LIST],
  balance: ['#ff9a2e', DARK, 'digits'], plus: ['#4fe06a', LIST, 'digits'], minus: ['#ff5a4d', LIST, 'digits'], 'starting-coins': ['#f1ead9', LIST], ...Object.fromEntries(HATS.map(h => [h.name, ['#f1ead9', LIST]])),
};
async function words() {
  const c = document.createElement('canvas'), g = c.getContext('2d'), rows = Object.keys(WORDS), wide = {}, H = 35, ROW = 48, TOP = 6, CELL = 40; c.width = 512; c.height = rows.length * ROW; // letters are 35 tall, digits 40 apart
  await Promise.all(rows.map(async (name, i) => { const pic = new Image(); pic.src = `signs/${WORDS[name][2] || name}.png`; try { await pic.decode(); } catch (e) { return; } g.drawImage(pic, 4, i * ROW + TOP); wide[name] = pic.naturalWidth; }));
  for (const [mode, k] of [['source-atop', 0], ['destination-over', 1]]) { g.globalCompositeOperation = mode; rows.forEach((name, i) => { g.fillStyle = WORDS[name][k]; g.fillRect(0, i * ROW, 512, ROW); }); }
  const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
  const onto = (geo, name, x, y, w, h) => { const uv = geo.attributes.uv, top = rows.indexOf(name) * ROW + y; for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + uv.getX(i) * w) / 512, 1 - (top + h - uv.getY(i) * h) / c.height); return geo; };
  return {
    ink: new T.MeshBasicMaterial({ map }), plain: (geo, name) => onto(geo, name, 506, 24, 0, 0), // just the colour behind the letters
    write(name, tall, x = 0, y = 0, z = 0, turn = 0, from = 0) { // the board ends where the letters do, plus a small edge. from = 1: x is where it starts, not its middle
      const w = (wide[name] || CELL) + 8, h = H + 10, k = tall / H; return onto(new T.PlaneGeometry(w * k, h * k), name, 0, TOP - 5, w, h).translate(from * w * k / 2, 0, 0).rotateY(turn).translate(x, y, z); },
    number(name, n, tall, x = 0, y = 0, z = 0, to = 0) { // to = 1: x is where it ends, not its middle
      const k = tall / H, all = [...String(n)]; return all.map((d, i) => onto(new T.PlaneGeometry(CELL * k, tall), name, 4 + (d === '+' ? 10 : d === '-' ? 11 : +d) * CELL, TOP, CELL, H).translate(x + (i + 0.5 - all.length * (1 + to) / 2) * CELL * k, y, z)); },
  };
}

export async function drawShop(wallet) {
  const porch = new T.Group(), rooms = new T.Group(), lean = pieces.find(o => o.kind === 'sign').q, { ink: text, write, plain, number } = await words(), m = new T.Matrix4(), skull = ink(headShape(), '#c6cacc'); let sign, n = 0, hat = 0;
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
      if (o.kind === 'head') { m.compose(o.p, o.q, size.setScalar(1.18)); for (const geo of [skull, HATS[hat++].geo]) put(INK, geo.clone().applyMatrix4(m)); }
    });
    if (g === rooms) [['cosmetics', 0.2, -3.47, 2.5, -0.5, Math.PI / 2], ['cosmetics', 0.2, 3.47, 2.5, -1.1, -Math.PI / 2],
      ['mods', 0.3, -3.47, 2.1, -6.25, Math.PI / 2], ['coming-soon', 0.09, -3.47, 1.6, -8.25, Math.PI / 2], ['mod-menus', 0.16, 3.6, 2.625, -8.97]].forEach(w => put(text, write(...w)));
    if (g === rooms) put(INK, ink(at(CUBE, [5.3, 2.3, 0.06], [0, 1.45, 2.98]), '#2a2f31')); // the frame of the screen
    for (const [mat, list] of lots) g.add(new T.Mesh(merge(list), mat));
  }
  // the one that can be bought: a wooden board of six planks, with its name and five empty places for mods
  const wood = new T.Group(), plank = box(0.48, TALL, THICK, 'wood').geometry.scale(0.48, TALL - 0.003, THICK);
  const designs = Array.from({ length: PLANKS }, (_, i) => { const name = i ? 'empty' : 'menu-title'; return merge([plain(new T.BoxGeometry(i ? 0.4 : 0.44, i ? 0.066 : 0.078, 0.012), name), write(name, 0.031, 0, 0, 0.008)]); });
  const down = (geo, i, z = 0) => geo.clone().translate(0, ((PLANKS - 1) / 2 - i) * TALL, z), face = merge(designs.map((geo, i) => down(geo, i, THICK / 2)));
  wood.add(new T.Mesh(merge(designs.map((_, i) => down(plank, i))), LOOKS.wood), new T.Mesh(merge([face, face.clone().rotateY(Math.PI)]), text)); // on show: the same on both sides
  // and the player's own, where every plank hangs from the one above it, on the front and on the back in turn. See menu.js
  const mine = { board: new T.Group(), hinges: [], designs: [], straps: new T.Mesh(merge([-0.035, 0.035].map(y => ink(new T.CylinderGeometry(0.076, 0.076, 0.016, 12, 1, true).translate(0, y, 0), '#3a2616'))), INK) };
  designs.reduce((above, geo, i) => {
    const one = i ? new T.Group() : mine.board, design = new T.Mesh(geo, text); design.position.z = THICK / 2; one.add(new T.Mesh(plank, LOOKS.wood), design); mine.designs.push(design);
    if (i) { const z = (i % 2 ? 1 : -1) * THICK / 2, hinge = new T.Group(); hinge.position.set(0, -TALL / 2, z); one.position.set(0, -TALL / 2, -z); hinge.add(one); above.add(hinge); mine.hinges.push(hinge); }
    return one;
  }, null);
  const pane = pieces.find(o => o.kind === 'mirror'), mirror = new Mirror(pane.size.x * 0.86, pane.size.y * 0.93); mirror.glass.position.set(0, 0, pane.size.z / 2 + 0.006).applyQuaternion(pane.q).add(pane.p); mirror.glass.quaternion.copy(pane.q); rooms.add(mirror.glass);
  // the mods: black bars with their names, in the shop and in their places in the menu, there with their state
  const bars = MODS.map((mod, i) => { const o = new T.Mesh(merge([plain(new T.BoxGeometry(0.74, 0.11, 0.11), 'bar-' + mod), ...[0, Math.PI].map(a => write('bar-' + mod, 0.056, 0, 0, 0.057).rotateY(a))]), text); o.position.set(-2.75, 1.15, -4.25 - i); rooms.add(o); return o; });
  mine.empty = designs[1]; mine.places = MODS.map(mod => ['off', 'on'].map(state => merge([plain(new T.BoxGeometry(0.44, 0.08, 0.03), 'bar-' + mod), write('bar-' + mod, mod.length > 10 ? 0.026 : 0.034, -0.215, 0, 0.0165, 0, 1), plain(new T.BoxGeometry(0.11, 0.058, 0.012).translate(0.155, 0, 0.0165), state), write(state, 0.03, 0.155, 0, 0.024)])));
  // what is left of a mod, along the bottom of its bar: one piece for each second or platform, made of ten bits, so the menu can just draw fewer
  mine.gauges = MODS.map((mod, i) => { const units = TUNE.fuel[mod]; if (!units) return null; const wide = 0.3 / units, g = new T.Mesh(merge(Array.from({ length: units * 10 }, (_, k) => plain(new T.PlaneGeometry(wide * 0.09, 0.009).translate(-0.215 + wide * (Math.floor(k / 10) + 0.05 + (k % 10) * 0.09), -0.031, 0.0165), 'on'))), text); mine.designs[i + 1].add(g); return g; });
  // mod menus on show above the stumps: a board with a coloured edge and rows of buttons, the same on both sides
  const menus = pieces.filter(o => o.kind === 'stump').map((o, i) => {
    if (!i) { wood.position.copy(o.p).y += o.size.y / 2 + 0.36; rooms.add(wood); return wood; }
    const row = (y, w, c, h = 0.045) => ink(at(CUBE, [w, h, 0.05], [0, y, 0]), c), menu = new T.Mesh(merge([ink(at(CUBE, [0.44, 0.56, 0.03]), BRIGHT[i]), ink(at(CUBE, [0.4, 0.52, 0.04]), '#17201c'), row(0.2, 0.34, BRIGHT[i], 0.07), ...[0.09, 0.01, -0.07, -0.15].map((y, j) => row(y, 0.32, j === i ? '#39ff14' : '#5b6b66')), row(-0.22, 0.14, '#e8523f', 0.03)]), GLOW);
    menu.position.copy(o.p).y += o.size.y / 2 + 0.36; rooms.add(menu); return menu;
  });
  // the words that change, on the screen and the buttons, built again only when one of them does
  const live = new T.Mesh(new T.BufferGeometry(), text), spots = pieces.filter(o => o.kind === 'button'); let shown = ''; rooms.add(live);
  function refresh(t) {
    const says = GOODS.map(i => wallet.says(i, t)), now = wallet.coins + says.join(); if (now === shown) return; shown = now;
    const sheet = (w, h, y, z, name) => plain(new T.PlaneGeometry(w, h).translate(0, y, z), name);
    const screen = [sheet(5.1, 2.1, 0, 0, 'balance'), write('howl-coins', 0.15, -2.45, 0.88, 0.004, 0, 1), ...number('balance', wallet.coins, 0.11, 2.42, 0.88, 0.004, 1), sheet(4.9, 1.66, -0.12, 0.004, 'plus'),
      ...wallet.log.flatMap(([what, coins], i) => { const y = 0.71 - (i + 0.5) * 1.66 / LINES; return [write(what === 'start' ? 'starting-coins' : HATS[what] ? HATS[what].name : what, 0.1, -2.35, y, 0.008, 0, 1), ...number(coins < 0 ? 'minus' : 'plus', (coins < 0 ? '' : '+') + coins, 0.1, 2.35, y, 0.008, 1)]; })];
    for (const o of screen) o.rotateY(Math.PI).translate(0, 1.45, 2.945);
    live.geometry.dispose(); live.geometry = merge([...screen, ...spots.flatMap((o, i) => {
      const face = says[i] === 'price' ? number('price', price(GOODS[i]), 0.13) : [write(says[i], ({ 'are-you-sure': 0.042, 'needs-mod-menu': 0.04 })[says[i]] || 0.08)];
      return [plain(new T.BoxGeometry(...o.size), says[i]), ...face.map(g => g.translate(0, 0, o.size.z / 2 + 0.003))].map(g => g.applyMatrix4(m.compose(o.p, o.q, ONE)));
    })]);
  }
  return { porch, rooms, mirror, menu: mine, update(t) { sign.quaternion.copy(lean).multiply(SWAY.setFromAxisAngle(FRONT, Math.sin(t * 1.3) * 0.025)); if (rooms.visible) refresh(t), menus.forEach((o, i) => { o.rotation.y = t * 0.8 + i * 2; }), bars.forEach((o, i) => { o.rotation.y = t * 0.8 + i; o.position.y = 1.15 + Math.sin(t * 1.6 + i) * 0.04; }); } };
}
const ONE = new T.Vector3(1, 1, 1), SWAY = new T.Quaternion(), FRONT = new T.Vector3(0, 0, 1);
