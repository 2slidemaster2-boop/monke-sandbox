/* Draws the shop: one mesh per texture, so the whole place costs a dozen draw calls. */
import * as T from '../cubes/three.module.min.js';
import { LOOKS, box } from './textures.js';
import { pieces, PLACE, TURN } from './shop.js?v=32';
import { HATS, GOODS, MODS, LINES, MENU, price, INK, ink, merge } from './hats.js?v=6';
import { TUNE } from './loco.js?v=32';
import { PLANKS, TALL, THICK } from './menu.js?v=32';
import { MODEL } from './steam.js?v=32';
import { Mirror } from './mirror.js?v=3';
import { Howler, headShape, dyes } from './howler.js?v=18';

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
  text: [[CUBE, '#2a2f31', [1, 1, 0.9], [0, 0, -0.05]]],
  mod: [[CUBE, '#2a2f31', [1, 1, 1]], [CUBE, 0, [1.04, 0.3, 1.04], [0, 0, 0], 1]],
};
const BRIGHT = ['#e8523f', '#3f8fe8', '#e8b13f', '#8a5fe0', '#3fb86a'];
const GLOW = new T.MeshBasicMaterial({ vertexColors: true });

/* ---------- colours on textures, like in designer.html ---------- */
const DYED = new Map(); // one material for each texture and colour
function dyed(from, name, colour, only = 'true', mean) { // keeps the light and dark pixels of a material but takes this colour. mean: its middle colour
  const key = name + colour; if (DYED.has(key)) return DYED.get(key); const look = from.clone(); DYED.set(key, look);
  if (!mean) { const { data } = from.map.image.getContext('2d').getImageData(0, 0, 32, 32), sum = [0, 0, 0], c = new T.Color(); let n = 0; for (let i = 0; i < data.length; i += 4) if (data[i + 3]) { c.setRGB(data[i] / 255, data[i + 1] / 255, data[i + 2] / 255, T.SRGBColorSpace).toArray().forEach((v, j) => { sum[j] += v; }); n++; } mean = new T.Color(...sum.map(v => v / n)); }
  return dyes(look, from, { value: new T.Color(colour) }, { value: mean }, only);
}
// the words of a text piece in chunky pixels, on one line: [material, width, height] on a board this wide and tall. An ordinary font
function letters(text, w, h) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), font = 'bold 14px system-ui,sans-serif'; g.font = font; c.width = Math.ceil(g.measureText(text).width) + 2; c.height = 17;
  g.font = font; g.fillStyle = '#f1ead9'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, c.width / 2, 9);
  const map = new T.CanvasTexture(c), k = Math.min(w / c.width, h / 17) * 0.9; map.colorSpace = T.SRGBColorSpace; map.magFilter = map.minFilter = T.NearestFilter; map.generateMipmaps = false; return [new T.MeshBasicMaterial({ map, alphaTest: 0.5 }), c.width * k, 17 * k];
}
// a statue of the howler, sitting and facing +z: [material, geometry] filling a 1 m cube, like in designer.html, but one arm is up with a trophy, and its face is plain triangles
// shortcut: every player piece is this statue, give them poses when a design has a second one
function statue(colour) {
  const turn = new T.Quaternion(0, 1, 0, 0), v = new T.Vector3(), down = s => ({ p: new T.Vector3(s * 0.3, 0.07, 0.2), q: turn.clone().multiply(new T.Quaternion().setFromAxisAngle(FRONT, -s * Math.PI / 2)), curl: [0, 0.1, 0.1] });
  const CUP = new T.Vector3(-0.3, 1.04, 0.14), frozen = hands => {
    const h = new Howler(new T.Group()); h.pose(new T.Vector3(0, 0.7, 0), turn, hands, 0, 0); h.g.updateMatrixWorld(true);
    const body = h.skin.geometry.clone(), p = body.attributes.position; for (let i = 0; i < p.count; i++) { h.skin.getVertexPosition(i, v); p.setXYZ(i, v.x, v.y, v.z); } for (const n of ['skinIndex', 'skinWeight']) body.deleteAttribute(n);
    const face = h.face.geometry.clone().applyMatrix4(h.face.matrixWorld); face.morphAttributes = {}; return { body, face, fur: h.skin.material, tan: new T.Color(h.handColour), box: new T.Box3().setFromBufferAttribute(p).union(new T.Box3().setFromBufferAttribute(face.attributes.position)) };
  };
  const { box } = frozen([down(1), down(-1)]), { body, face, fur, tan } = frozen([down(1), { p: CUP, q: turn, curl: [1, 1, 1] }]), size = box.getSize(new T.Vector3()), mid = box.getCenter(new T.Vector3()); // the design's size is for both hands on the floor
  const GOLD = '#f2b632', cup = [ink(new T.CylinderGeometry(0.055, 0.065, 0.035, 8).translate(0, -0.075, 0), '#3a2616'), ink(new T.CylinderGeometry(0.018, 0.045, 0.05, 8).translate(0, -0.035, 0), '#c98a1e'), ink(new T.CylinderGeometry(0.016, 0.016, 0.1, 6).translate(0, 0.03, 0), GOLD), ink(new T.CylinderGeometry(0.085, 0.025, 0.11, 8).translate(0, 0.125, 0), GOLD), ink(new T.CylinderGeometry(0.095, 0.095, 0.018, 8).translate(0, 0.185, 0), '#ffd76a'),
    ...[-1, 1].map(s => ink(new T.TorusGeometry(0.038, 0.011, 4, 7).translate(s * 0.088, 0.14, 0), '#c98a1e')), ink(new T.OctahedronGeometry(0.03).scale(1, 1, 0.5).translate(0, 0.13, 0.07), '#fff3b0')].map(g => g.translate(...CUP));
  const all = [[dyed(fur, 'fur', colour, 'vTile < 4.5', tan), body], [INK, ink(face, '#c6cacc')], ...cup.map(g => [INK, g])]; for (const [, g] of all) { g.translate(-mid.x, -mid.y, -mid.z).scale(1 / size.x, 1 / size.y, 1 / size.z); g.computeVertexNormals(); } return all;
}
// outer space round the trophy room, really there, in metres of the shop. It is drawn first; then PANE fills the windows with nothing but depth, so whatever of the forest is out there stays hidden
const PANE = new T.MeshBasicMaterial({ colorWrite: false }), MID = new T.Vector3(-8.7, 2.5, -2.85);
function space() {
  const rnd = (a, b) => a + (b - a) * Math.random(), g = new T.Group(), solid = INK.clone(), c = new T.Color(); solid.fog = false; solid.side = T.DoubleSide; g.renderOrder = -1;
  const facets = (geo, colour) => { // one colour for each triangle, from its middle
    geo = geo.index ? geo.toNonIndexed() : geo; const p = geo.attributes.position, out = [], v = new T.Vector3(), w = new T.Vector3(); for (let i = 0; i < p.count; i += 3) { v.set(0, 0, 0); for (let j = 0; j < 3; j++) v.add(w.fromBufferAttribute(p, i + j)); c.set(colour(v.divideScalar(3))).multiplyScalar(rnd(0.85, 1.1)); for (let j = 0; j < 3; j++) out.push(c.r, c.g, c.b); }
    geo.setAttribute('color', new T.Float32BufferAttribute(out, 3)); geo.deleteAttribute('uv'); geo.computeVertexNormals(); return geo;
  };
  const sky = new T.Mesh(new T.IcosahedronGeometry(150, 3), new T.MeshBasicMaterial({ color: '#05060f', fog: false, side: T.BackSide })); sky.position.copy(MID); g.add(sky);
  const spots = [], tints = [], v = new T.Vector3(); while (spots.length < 5400) { v.randomDirection().multiplyScalar(rnd(28, 140)); v.add(MID).toArray(spots, spots.length); c.set(['#ffffff', '#cfe0ff', '#ffe9c4', '#8f9ab8'][spots.length / 3 % 4]).toArray(tints, tints.length); }
  const stars = new T.BufferGeometry(); stars.setAttribute('position', new T.Float32BufferAttribute(spots, 3)); stars.setAttribute('color', new T.Float32BufferAttribute(tints, 3)); g.add(new T.Points(stars, new T.PointsMaterial({ size: 0.22, vertexColors: true, fog: false })));
  // to the west one with a ring, to the north a blue one, to the south a moon: [radius, place, tilt, turn per second, colours]
  const balls = [[6, [-46, 12, -6], [0.35, -0.3], 0.06, p => ['#ffd9a0', '#d98a4a', '#f0b878', '#b8683a'][Math.floor((p.y + 6) * 0.9) % 4]], [5, [-13, 12, -46], [0.2, 0.3], 0.05, p => Math.sin(p.x * 0.9) + Math.sin(p.y * 1.3 + 1) + Math.sin(p.z * 1.1) > 0.7 ? '#58b06a' : Math.abs(p.y) > 4.3 ? '#f4fbff' : '#2f7fe0'], [2.4, [-13, 8, 27], [0, 0.2], 0.08, () => ['#c9ccd2', '#a9adb5', '#8d919b'][Math.random() * 3 | 0]]].map(([r, at, [x, z], speed, colour], i) => {
    const geo = [facets(new T.IcosahedronGeometry(r, 3), colour)]; if (!i) for (const [from, to, tint] of [[1.4, 1.62, '#e8c48a'], [1.66, 1.95, '#b98f5e'], [2.02, 2.15, '#f3dcae']]) geo.push(facets(new T.RingGeometry(r * from, r * to, 36).rotateX(-Math.PI / 2), () => tint));
    const o = new T.Mesh(merge(geo), solid); o.position.fromArray(at); o.rotation.set(x, 0, z, 'XZY'); g.add(o); return [o, speed]; // XZY: turns round its own tilted axis
  });
  // rocks close by, which show best that it is not a picture
  const rocks = Array.from({ length: 36 }, (_, i) => ({ p: [[-rnd(20.5, 34), rnd(-3, 9), rnd(-22, 14)], [-rnd(3, 24), rnd(-3, 9), -rnd(16, 30)], [-rnd(10, 24), rnd(-3, 9), rnd(10, 20)]][i % 3], size: rnd(0.12, 0.55), way: new T.Vector3().randomDirection(), at: rnd(0, 9) })), o = new T.Object3D();
  const many = new T.InstancedMesh(facets(new T.IcosahedronGeometry(1, 0).scale(1, 0.7, 0.85), () => '#8b7f78'), solid, rocks.length); many.frustumCulled = false; g.add(many); // or it would be judged by where the rocks were at first
  g.turn = t => { for (const [b, speed] of balls) b.rotation.y = t * speed; rocks.forEach((k, i) => { o.position.fromArray(k.p).addScaledVector(k.way, Math.sin(t * 0.12 + k.at) * 1.5); o.quaternion.setFromAxisAngle(k.way, t * 0.25 + k.at); o.scale.setScalar(k.size); o.updateMatrix(); many.setMatrixAt(i, o.matrix); }); many.instanceMatrix.needsUpdate = true; };
  return g;
}

// every word is a picture from signs/, all on one texture
// and the newer ones are written in an ordinary font, as the letters of the pictures must not be here
const plainWord = (m, always) => m === 'banana-blaster' ? ['banana blaster', 1] : always ? [m] : [];
const DARK = '#17201c', LIST = '#26332d', WORDS = { // name: [letters, behind them, picture if it is not the name, or words if there is a 1 after it]
  'posh-shop': ['#39ff14', DARK], 'howl-coins': ['#ffd36b', DARK], cosmetics: ['#f1ead9', DARK], mods: ['#f1ead9', DARK], 'mod-menus': ['#f1ead9', DARK], 'steam-menu': ['#ffd9a0', DARK, 'steam menu', 1], 'steam-bundle': ['#ffd9a0', DARK, 'steam bundle', 1], use: ['#ffffff', '#2d6fb5', 'use', 1], 'in-use': ['#ffffff', '#59656b', 'in use', 1],
  price: ['#ffffff', '#2c8a3d', 'digits'], 'are-you-sure': ['#ffffff', '#d42a22'], wear: ['#ffffff', '#2d6fb5'], 'take-off': ['#ffffff', '#59656b'], owned: ['#ffffff', '#59656b'],
  'menu-title': ['#ffd36b', '#2b1c10', 'basic-mod-menu'],  on: ['#ffffff', '#2c8a3d'], off: ['#ffffff', '#59656b'], ...Object.fromEntries(MODS.flatMap(m => [[m, ['#f1ead9', LIST, ...plainWord(m)]], ['bar-' + m, ['#ffffff', '#08090a', ...plainWord(m, true)]]])), 'needs-mod-menu': ['#ffffff', '#59656b'], empty: ['#a08c6c', '#2b1c10'], 'basic-mod-menu': ['#f1ead9', LIST],
  balance: ['#ff9a2e', DARK, 'digits'], plus: ['#4fe06a', LIST, 'digits'], minus: ['#ff5a4d', LIST, 'digits'], 'starting-coins': ['#f1ead9', LIST], ...Object.fromEntries(HATS.map(h => [h.name, ['#f1ead9', LIST]])),
};
async function words() {
  const c = document.createElement('canvas'), g = c.getContext('2d'), rows = Object.keys(WORDS), wide = {}, H = 35, ROW = 48, TOP = 6, CELL = 40; c.width = 512; c.height = rows.length * ROW; // letters are 35 tall, digits 40 apart
  await Promise.all(rows.map(async (name, i) => { const [,, says, plain] = WORDS[name]; if (plain) { g.font = '900 38px system-ui,sans-serif'; g.textBaseline = 'middle'; const big = says.toUpperCase(), w = Math.min(490, g.measureText(big).width); g.fillText(big, 4, i * ROW + TOP + H / 2, 490); wide[name] = Math.ceil(w); return; } const pic = new Image(); pic.src = `signs/${WORDS[name][2] || name}.png`; try { await pic.decode(); } catch (e) { return; } g.drawImage(pic, 4, i * ROW + TOP); wide[name] = pic.naturalWidth; }));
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
  const porch = new T.Group(), rooms = new T.Group(), behind = new T.Group(), lean = pieces.find(o => o.kind === 'sign').q, { ink: text, write, plain, number } = await words(), m = new T.Matrix4(), skull = ink(headShape(), '#c6cacc'), outside = space(); let sign, n = 0, hat = 0;
  for (const g of [porch, rooms, behind]) { // behind: where the vent runs (den.js), so not there for somebody who is in it
    if (g === behind) rooms.add(g); else { g.position.copy(PLACE).y += 0.005; g.quaternion.copy(TURN); } // a hair above the grass
    const lots = new Map(), put = (mat, geo) => { lots.has(mat) || lots.set(mat, []); lots.get(mat).push(geo); };
    pieces.forEach((o, i) => {
      if (g !== (o.porch ? porch : o.skin && o.p.z - o.size.z / 2 >= 3.5 ? behind : rooms)) return;
      const size = o.size.clone().addScalar(i * 2e-4); m.compose(o.p, o.q, size); // each piece a hair bigger than the one before, or overlapping ones flicker
      if (o.skin === 'plain') return put(INK, ink(CUBE.clone(), o.more || '#ffffff').applyMatrix4(m));
      if (o.skin) return put(o.more ? dyed(LOOKS[o.skin], o.skin, o.more) : LOOKS[o.skin], box(...o.size, o.skin).geometry.applyMatrix4(m));
      if (o.kind === 'space') return put(PANE, new T.PlaneGeometry(1, 1).applyMatrix4(m));
      if (o.kind === 'player') return statue(o.more || '#b48f58').forEach(([mat, geo]) => put(mat, geo.applyMatrix4(m)));
      if (o.kind === 'text') { const [mat, w, h] = letters(o.more, o.size.x, o.size.y); put(mat, new T.PlaneGeometry(w, h).translate(0, 0, size.z / 2 + 0.003).applyMatrix4(new T.Matrix4().compose(o.p, o.q, ONE))); }
      const colour = BRIGHT[n++ % 5], geos = PARTS[o.kind].map(([geo, c, s, p, glows]) => [glows ? GLOW : INK, ink(at(geo, s, p), c || colour)]);
      if (o.kind === 'sign') { // hangs from its left end
        const hook = new T.Vector3(-1.05, 0.2, 0); sign = new T.Group(); sign.position.copy(hook).applyQuaternion(o.q).add(o.p); sign.quaternion.copy(o.q); g.add(sign);
        const face = new T.Mesh(write('posh-shop', 0.32, 0, 0, size.z / 2 + 0.002), text), back = new T.Mesh(geos[0][1].scale(...size), INK); for (const x of [face, back]) { x.position.sub(hook); sign.add(x); }
      } else for (const [mat, geo] of geos) put(mat, geo.applyMatrix4(m));
      if (o.kind === 'head') { m.compose(o.p, o.q, size.setScalar(1.18)); for (const geo of [skull, HATS[hat++].geo]) put(INK, geo.clone().applyMatrix4(m)); }
    });
    if (g === rooms) [['cosmetics', 0.13, -0.075, 2.65, 2.98, Math.PI], ['cosmetics', 0.45, -8.7, 4.78, -10.62],
      ['mods', 0.3, -3.47, 2.1, -6.25, Math.PI / 2], ['steam-bundle', 0.1, -7.45, 1.93, -9.25], ['mod-menus', 0.16, 3.6, 2.625, -8.97]].forEach(w => put(text, write(...w)));
    for (const [mat, list] of lots) { const o = new T.Mesh(merge(list), mat); if (mat === PANE) o.renderOrder = -1; g.add(o); }
  }
  rooms.add(outside);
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
  // only the mirror of the room somebody is in gets new pictures, and only that one keeps any
  const mirrors = pieces.filter(o => o.kind === 'mirror').map(o => { const k = new Mirror(o.size.x * 0.86, o.size.y * 0.93); k.glass.position.set(0, 0, o.size.z / 2 + 0.02).applyQuaternion(o.q).add(o.p); k.glass.quaternion.copy(o.q); rooms.add(k.glass); return k; });
  const mirror = { draw(trophy, ...how) { const k = mirrors[+trophy], other = mirrors[+!trophy]; if (this.live !== k) { this.live = k; other.pics.forEach(p => p.dispose()); } return k.draw(...how); } };
  // the mods: black bars with their names, in the shop and in their places in the menu, there with their state
  const bars = MODS.map((mod, i) => { const o = new T.Mesh(merge([plain(new T.BoxGeometry(0.74, 0.11, 0.11), 'bar-' + mod), ...[0, Math.PI].map(a => write('bar-' + mod, 0.056, 0, 0, 0.057).rotateY(a))]), text); o.position.set(-2.75, 1.15, -4.25 - i); rooms.add(o); return o; });
  mine.title = designs[0]; mine.ink = text; mine.bars = bars.map(o => o.geometry); // for the arena
  mine.empty = designs[1]; mine.places = MODS.map(mod => ['off', 'on'].map(state => merge([plain(new T.BoxGeometry(0.44, 0.08, 0.03), 'bar-' + mod), write('bar-' + mod, mod.length > 10 ? 0.026 : 0.034, -0.215, 0, 0.0165, 0, 1), plain(new T.BoxGeometry(0.11, 0.058, 0.012).translate(0.155, 0, 0.0165), state), write(state, 0.03, 0.155, 0, 0.024)])));
  // what is left of a mod, along the bottom of its bar: one piece for each second or platform, made of ten bits, so the menu can just draw fewer
  mine.gauges = MODS.map((mod, i) => { const units = TUNE.fuel[mod]; if (!units) return null; const wide = 0.3 / units, g = new T.Mesh(merge(Array.from({ length: units * 10 }, (_, k) => plain(new T.PlaneGeometry(wide * 0.09, 0.009).translate(-0.215 + wide * (Math.floor(k / 10) + 0.05 + (k % 10) * 0.09), -0.031, 0.0165), 'on'))), text); mine.designs[i + 1].add(g); return g; });
  const titles = () => [new T.Mesh(write('steam-menu', 0.04, -0.02, 0.16, 0.009), text)];
  // mod menus on show above the stumps: a board with a coloured edge and rows of buttons, the same on both sides
  const menus = pieces.filter(o => o.kind === 'stump' && o.p.y > 1).map((o, i) => {
    if (!i) { wood.position.copy(o.p).y += o.size.y / 2 + 0.36; rooms.add(wood); return wood; }
    if (i === 1) { const s = new T.Group(); s.add(new T.Mesh(MODEL, INK), ...titles()); s.position.copy(o.p).y += o.size.y / 2 + 0.4; rooms.add(s); return s; }
    const row = (y, w, c, h = 0.045) => ink(at(CUBE, [w, h, 0.05], [0, y, 0]), c), menu = new T.Mesh(merge([ink(at(CUBE, [0.44, 0.56, 0.03]), BRIGHT[i]), ink(at(CUBE, [0.4, 0.52, 0.04]), '#17201c'), row(0.2, 0.34, BRIGHT[i], 0.07), ...[0.09, 0.01, -0.07, -0.15].map((y, j) => row(y, 0.32, j === i ? '#39ff14' : '#5b6b66')), row(-0.22, 0.14, '#e8523f', 0.03)]), GLOW);
    menu.position.copy(o.p).y += o.size.y / 2 + 0.36; rooms.add(menu); return menu;
  });
  // the bundle on the far table: a small steam menu under its own lamp, with the mods going round it
  const deal = new T.Group(), tiny = new T.Group(); deal.position.set(-7.45, 1.5, -9.25); tiny.scale.setScalar(0.75); tiny.add(new T.Mesh(MODEL, INK), ...titles()); const round = bars.map(o => { const b = new T.Mesh(o.geometry, text); b.scale.setScalar(0.36); return b; });
  const lamp = new T.Mesh(merge([ink(new T.CylinderGeometry(0.008, 0.008, 2.9, 5).translate(0, 2.32, 0), '#2a2f31'), ink(new T.CylinderGeometry(0.03, 0.15, 0.12, 12, 1, true).translate(0, 0.87, 0), '#a98245')]), INK.clone()); lamp.material.side = T.DoubleSide; const bulb = new T.Mesh(ink(new T.IcosahedronGeometry(0.06, 1).translate(0, 0.83, 0), '#ffe9a8'), GLOW);
  const fade = new T.CylinderGeometry(0.1, 0.5, 1.32, 20, 1, true).translate(0, 0.17, 0), glow = []; for (let i = 0, p = fade.attributes.position; i < p.count; i++) { const k = p.getY(i) > 0.2 ? 0.34 : 0; glow.push(k, k * 0.85, k * 0.5); } fade.setAttribute('color', new T.Float32BufferAttribute(glow, 3)); // a cone of light, not a real one: that would make every wall here slower to draw
  deal.add(tiny, ...round, lamp, bulb, new T.Mesh(fade, new T.MeshBasicMaterial({ vertexColors: true, blending: T.AdditiveBlending, transparent: true, depthWrite: false, side: T.DoubleSide }))); rooms.add(deal);
  // the words that change, on the screen and the buttons, built again only when one of them does
  const live = new T.Mesh(new T.BufferGeometry(), text), spots = pieces.filter(o => o.kind === 'button'); let shown = ''; rooms.add(live);
  function refresh(t) {
    const says = GOODS.map(i => wallet.says(i, t)), now = wallet.coins + says.join(); if (now === shown) return; shown = now;
    const sheet = (w, h, y, z, name) => plain(new T.PlaneGeometry(w, h).translate(0, y, z), name);
    const screen = [sheet(3.1, 1.8, 0, 0, 'balance'), write('howl-coins', 0.13, -1.47, 0.76, 0.004, 0, 1), ...number('balance', wallet.coins, 0.11, 1.46, 0.76, 0.004, 1), sheet(2.98, 1.46, -0.13, 0.004, 'plus'),
      ...wallet.log.flatMap(([what, coins], i) => { const y = 0.6 - (i + 0.5) * 1.46 / LINES; return [write(what === 'start' ? 'starting-coins' : HATS[what] ? HATS[what].name : what, 0.075, -1.42, y, 0.008, 0, 1), ...number(coins < 0 ? 'minus' : 'plus', (coins < 0 ? '' : '+') + coins, 0.075, 1.42, y, 0.008, 1)]; })];
    for (const o of screen) o.rotateY(-Math.PI / 2).translate(3.38, 1.4, -1); // the black television of the design
    live.geometry.dispose(); live.geometry = merge([...screen, ...spots.flatMap((o, i) => {
      const face = says[i] === 'price' ? number('price', price(GOODS[i]), 0.12) : [write(says[i], ({ 'are-you-sure': 0.042, 'needs-mod-menu': 0.04 })[says[i]] || 0.08)];
      return [plain(new T.BoxGeometry(...o.size), says[i]), ...face.map(g => g.translate(0, 0, o.size.z / 2 + 0.003))].map(g => g.applyMatrix4(m.compose(o.p, o.q, ONE)));
    })]);
  }
  return { porch, rooms, behind, mirror, menu: mine, update(t, trophy) { if (outside.visible = trophy) outside.turn(t); // no other room can see it
    sign.quaternion.copy(lean).multiply(SWAY.setFromAxisAngle(FRONT, Math.sin(t * 1.3) * 0.025)); if (rooms.visible) refresh(t), tiny.rotation.y = Math.sin(t * 0.7) * 0.5, tiny.position.y = Math.sin(t * 1.3) * 0.02, round.forEach((o, i) => { const a = t * 0.7 + i / round.length * 6.28319; o.position.set(Math.sin(a) * 0.42, Math.sin(t * 1.5 + i * 2) * 0.05, Math.cos(a) * 0.3); o.rotation.y = a; }), menus.forEach((o, i) => { o.rotation.y = t * 0.8 + i * 2; }), bars.forEach((o, i) => { o.rotation.y = t * 0.8 + i; o.position.y = 1.15 + Math.sin(t * 1.6 + i) * 0.04; }); } };
}
const ONE = new T.Vector3(1, 1, 1), SWAY = new T.Quaternion(), FRONT = new T.Vector3(0, 0, 1);
