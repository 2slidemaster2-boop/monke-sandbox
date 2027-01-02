/* The howler: one skinned mesh plus the photo face, so each player costs two draw calls.
   Face texture made from "Howler Monkey" by Terry Kearney, CC0, Wikimedia Commons */
import * as THREE from '../cubes/three.module.min.js';
import { HATS, INK } from './hats.js?v=6';

// SWAP THE FACE HERE: any 64x64 front-on PNG with transparent edges.
// Line it up like this one: eyes 28% down and 18% either side of centre, nostrils 61% down, mouth 77% down.
const FACE = 'data:image/png;base64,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';

// ---------- retro textures ----------
const tiles = [];
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const TILE = 0.2; // metres covered by one 32px tile

function retro(map) {
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = map.minFilter = THREE.NearestFilter;
  map.generateMipmaps = false;
  return map;
}
function material(hex, fur = false) {
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const g = c.getContext('2d');
  const base = new THREE.Color(hex), white = new THREE.Color('#fff'), black = new THREE.Color('#000');
  g.fillStyle = hex; g.fillRect(0, 0, 32, 32);
  const px = (x, y, k) => {
    g.fillStyle = '#' + base.clone().lerp(k < 0 ? black : white, Math.abs(k)).getHexString();
    g.fillRect(x & 31, y & 31, 1, 1);
  };
  if (fur) for (let i = 0; i < 150; i++) {
    const x = rnd() * 32 | 0, y = rnd() * 32 | 0, k = [-0.36, -0.18, 0.1, 0.2][rnd() * 4 | 0];
    for (let j = 0, n = 3 + rnd() * 4; j < n; j++) px(x + (j > 3), y + j, k);
  }
  else for (let i = 0; i < 170; i++) px(rnd() * 32 | 0, rnd() * 32 | 0, [-0.13, -0.07, 0.05][rnd() * 3 | 0]);
  return tiles.push(c) - 1; // meshes only remember which tile they use, they are joined below
}

// ---------- rounded low-poly shapes ----------
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const wraps = r => Math.max(1, Math.round(2 * Math.PI * r / TILE));

function mesh(parent, mat, pos, uv, idx) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat); parent.add(m); return m;
}
// rings: [{p, a, b}], a and b being the two half-axis vectors
function skinRings(parent, mat, rings, seg) {
  const pos = [], uv = [], idx = [];
  const around = wraps(Math.max(...rings.map(r => r.a.length())));
  let run = 0;
  rings.forEach((r, i) => {
    if (i) run += r.p.distanceTo(rings[i - 1].p);
    for (let j = 0; j <= seg; j++) {
      const t = j / seg * Math.PI * 2;
      const v = r.p.clone().addScaledVector(r.a, Math.cos(t)).addScaledVector(r.b, Math.sin(t));
      pos.push(v.x, v.y, v.z); uv.push(j / seg * around, 1 - run / TILE);
      if (i && j) {
        const d = i * (seg + 1) + j, c = d - 1, b = d - seg - 1, a = b - 1;
        idx.push(a, b, c, b, d, c);
      }
    }
  });
  return mesh(parent, mat, pos, uv, idx);
}
// vertical shape, rows from top to bottom: [y, rx, rz]
const loft = (parent, mat, rows, seg = 9) =>
  skinRings(parent, mat, rows.map(([y, rx, rz = rx]) => ({ p: V(0, y, 0), a: V(rx, 0, 0), b: V(0, 0, rz) })), seg);
// tapered tube along a curve
function tube(parent, mat, pts, radii, seg = 7, steps = pts.length * 3) {
  const curve = new THREE.CatmullRomCurve3(pts.map(p => V(...p)));
  const f = curve.computeFrenetFrames(steps);
  const rings = Array.from({ length: steps + 1 }, (_, i) => {
    const q = i / steps * (radii.length - 1), k = Math.min(q | 0, radii.length - 2);
    const r = THREE.MathUtils.lerp(radii[k], radii[k + 1], q - k);
    return { p: curve.getPointAt(i / steps), a: f.normals[i].clone().multiplyScalar(r), b: f.binormals[i].clone().multiplyScalar(r) };
  });
  return skinRings(parent, mat, rings, seg);
}
function ball(parent, mat, [rx, ry, rz], [x, y, z], w = 10, h = 7) {
  const geo = new THREE.SphereGeometry(1, w, h), uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * wraps(Math.max(rx, rz)), uv.getY(i) * Math.max(0.5, Math.PI * ry / TILE));
  const m = new THREE.Mesh(geo, mat);
  m.scale.set(rx, ry, rz); m.position.set(x, y, z); parent.add(m); return m;
}
const tuft = (parent, mat, from, to, r) => {
  const mid = from.map((v, i) => (v + to[i]) / 2 + (i === 1 ? 0.012 : 0));
  return tube(parent, mat, [from, mid, to], [r * 0.6, r, r * 0.75, 0], 5, 5);
};
const group = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Bone(); g.position.set(x, y, z); parent.add(g); return g; };
const both = fn => [1, -1].forEach(fn);

// fur colours sampled from the photo, lifted a little because the lighting darkens them
const m = {
  fur: material('#b48f58', true), cream: material('#dcc794', true), crown: material('#c27c22', true),
  cheek: material('#b98a55', true), beard: material('#c99b45', true),
  skin: material('#3d3a3c'),
};

// ---------- hand: exactly 3 digits, 2 joints each ----------
// Hand space: fingers point -Y, palm faces -Z. side = +1 is the monkey's left, thumbs point inwards.
function buildHand(parent, side) {
  const hand = group(parent, 0, -0.32, 0);
  loft(hand, m.fur, [[0.03, 0], [0.02, 0.028, 0.022], [-0.02, 0.04, 0.026], [-0.06, 0.053, 0.029], [-0.095, 0.053, 0.027], [-0.117, 0.036, 0.018], [-0.12, 0]], 10);
  const digit = (x, y, z, len, r) => {
    const base = group(hand, x, y, z), tip = group(base, 0, -len, 0), l2 = len * 0.88;
    loft(base, m.fur, [[r * 0.9, 0], [r * 0.6, r * 0.75], [0, r], [-len * 0.55, r * 0.9], [-len, r * 0.98], [-len - r * 0.6, r * 0.7], [-len - r * 0.9, 0]], 8);
    loft(tip, m.fur, [[r * 0.85, 0], [r * 0.5, r * 0.75], [0, r * 0.95], [-l2 * 0.6, r * 0.93], [-l2, r * 0.72], [-l2 - r * 0.45, 0]], 8);
    return [base, tip];
  };
  const digits = [
    digit(-side * 0.04, -0.035, -0.006, 0.052, 0.02),   // thumb
    digit(-side * 0.028, -0.1, 0, 0.066, 0.0225),       // index
    digit(side * 0.028, -0.1, 0, 0.066, 0.0225),        // middle
  ];
  console.assert(digits.length === 3 && digits.every(d => d.length === 2), 'hand must have 3 digits with 2 joints');
  return { hand, digits };
}
function setCurl(digits, side, [t, i, mid]) {
  digits[0][0].rotation.set(0.15 + t * 0.75, 0, -side * (0.95 - t * 0.45));
  digits[0][1].rotation.set(0.12 + t * 0.6, 0, side * (0.15 + t * 0.95));
  [[1, i, -1], [2, mid, 1]].forEach(([n, c, dir]) => {
    digits[n][0].rotation.set(0.1 + c * 1.6, 0, dir * side * 0.09 * (1 - c));
    digits[n][1].rotation.set(0.14 + c * 1.75, 0, 0); // all three: slimy fingers are bent every way, and would stay so
  });
}

// ---------- head: photo face on a sculpted front, sunk into the fur at its edges ----------
// Paints a howling mouth onto the 64x64 face, k = 0 (closed photo) to 1 (full howl).
// The photo's own lips are pushed apart around the hole, so any swapped-in face works too.
function howlFrame(img, k) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, 64, 64);
  if (k) {
    const NOSE = 42, LIPS = 49, CHIN = 62; // texture rows; only NOSE..CHIN is repainted
    const src = g.getImageData(0, 0, 64, 64), out = g.getImageData(0, 0, 64, 64);
    const w = 3 + 4.5 * k, up = 5 * k, down = 7 * k;
    for (let y = NOSE; y < CHIN; y++) for (let x = 0; x < 64; x++) {
      const o = (y * 64 + x) * 4, dx = x - 31.5, side = Math.abs(dx), bow = Math.sqrt(Math.max(0, 1 - (dx / w) ** 2));
      const top = LIPS - up * bow, low = LIPS + down * bow, dy = y + 0.5 - LIPS;
      const e = Math.hypot(dx / w, dy / (dy < 0 ? up : down)); // 1 = edge of the hole
      const paint = (rgb, mix = 1) => rgb.forEach((v, i) => out.data[o + i] += (v - out.data[o + i]) * mix);
      if (e < 1) {
        paint(e > 0.8 ? [40, 18, 20] : [17, 8, 10]);
        if (dy > down * 0.3 && Math.hypot(dx / (w * 0.62), (dy - down * 0.85) / (down * 0.5)) < 1) paint(dy > down * 0.6 ? [150, 72, 74] : [120, 54, 58]);
        const t = y + 0.5 - top; // upper teeth: short front ones, longer canines
        if (k > 0.6 && t > 0.6 && t < (side > 2.6 ? 3.2 : 1.9) && side < 4) paint(side > 2.6 ? [196, 184, 152] : [158, 148, 124]);
        continue;
      }
      const from = Math.floor(y < LIPS ? NOSE + (y - NOSE) * (LIPS - NOSE) / (top - NOSE) : CHIN - (CHIN - y) * (CHIN - LIPS) / (CHIN - low));
      const f = (Math.min(CHIN, from) * 64 + x) * 4;
      if (src.data[f + 3]) paint([...src.data.slice(f, f + 3)]);
      const gap = (e - 1) * Math.min(w, dy < 0 ? up : down);
      if (gap < 1.3) paint([28, 25, 29], 0.75);                       // dark lip rim
      else if (gap < 2.5) paint([104, 101, 108], dy < 0 ? 0.4 : 0.28); // light catching the lip
    }
    g.putImageData(out, 0, 0);
  }
  return retro(new THREE.CanvasTexture(c));
}
const faceImg = new Image(); faceImg.src = FACE; await faceImg.decode();
const howl = [0, 0.25, 0.5, 0.75, 1].map(k => howlFrame(faceImg, k));

function buildFace(head) {
  const W = 0.189, H = 0.2065, TOP = 0.085, nx = 14, ny = 16, pos = [], open = [], uv = [], idx = [];
  const bump = (x, y, cx, cy, sx, sy) => Math.exp(-(((x - cx) / sx) ** 2) - ((y - cy) / sy) ** 2);
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const u = i / nx, v = j / ny, x = (u - 0.5) * W, y = TOP - v * H, ax = Math.abs(x);
    const edge = Math.hypot(u * 2 - 1, v * 2 - 1);
    const z = 0.115 * Math.sqrt(Math.max(0, 1 - (x / 0.125) ** 2 - (y / (y > 0 ? 0.122 : 0.17)) ** 2)) + 0.006
      + 0.05 * Math.exp(-(((x / 0.046) ** 2 + ((y + 0.07) / 0.04) ** 2) ** 1.4))   // muzzle
      + 0.012 * bump(x, y, 0, -0.036, 0.018, 0.016)                                  // nose
      + 0.009 * bump(x, y, 0, 0.005, 0.013, 0.028)                                   // bridge
      + 0.009 * bump(ax, y, 0.03, 0.053, 0.026, 0.012)                               // brow
      - 0.007 * bump(ax, y, 0.034, 0.027, 0.013, 0.011)                              // eye sockets
      - 0.035 * THREE.MathUtils.smoothstep(edge, 0.86, 1.15);
    pos.push(x, y, z); uv.push(u, 1 - v);
    // howl shape: chin drops, lips push forward, middle of the mouth sinks in
    open.push(x, y - 0.02 * THREE.MathUtils.smoothstep(v, 0.72, 0.93),
      z + 0.014 * bump(x, y, 0, -0.077, 0.032, 0.03) - 0.026 * bump(x, y, 0, -0.078, 0.014, 0.014));
    if (i && j) { const d = j * (nx + 1) + i, c = d - 1, b = d - nx - 1, a = b - 1; idx.push(a, c, b, b, c, d); }
  }
  const face = mesh(head, new THREE.MeshLambertMaterial({ color: new THREE.Color(1.35, 1.35, 1.35), map: howl[0], alphaTest: 0.5, flatShading: true }), pos, uv, idx);
  face.geometry.morphAttributes.position = [new THREE.Float32BufferAttribute(open, 3)];
  face.updateMorphTargets();
  return face;
}
function buildHead(avatar) {
  const head = group(avatar, 0, 0.49, 0.03); head.scale.setScalar(1.18);
  ball(head, m.cheek, [0.125, 0.122, 0.115], [0, 0, 0], 12, 9);
  ball(head, m.cheek, [0.088, 0.07, 0.085], [0, -0.065, 0.028], 11, 7); // jaw behind the face
  const chin = ball(head, m.skin, [0.05, 0.036, 0.04], [0, -0.068, 0.092]); // backs the dithered chin edge
  both(s => ball(head, m.crown, [0.078, 0.07, 0.098], [s * 0.042, 0.078, 0.008]));   // domed crown with a parting
  both(s => {
    // long cheek locks framing the face
    tube(head, m.cheek, [[s * 0.088, 0.075, 0.045], [s * 0.108, -0.01, 0.05], [s * 0.1, -0.1, 0.055], [s * 0.085, -0.185, 0.07]], [0.012, 0.03, 0.035, 0.032, 0], 6);
    tube(head, m.cheek, [[s * 0.1, 0.06, 0], [s * 0.118, -0.03, 0.005], [s * 0.115, -0.11, 0.01], [s * 0.125, -0.175, 0.02]], [0.012, 0.034, 0.04, 0.034, 0], 6);
    ball(head, m.skin, [0.016, 0.034, 0.028], [s * 0.127, 0.052, -0.025], 8, 6);
    ball(head, m.cheek, [0.02, 0.03, 0.02], [s * 0.122, 0.04, -0.05], 7, 5);
  });
  for (let i = 0; i < 16; i++) { // ragged crown edge, kept short above the eyes
    const a = (i + 0.5) / 16 * Math.PI * 2, c = Math.cos(a), f = Math.sin(a);
    tuft(head, m.crown, [c * 0.1, 0.085, f * 0.088 + 0.004], [c * 0.128, f > 0.4 ? 0.054 : 0.005, f * (f > 0.4 ? 0.106 : 0.117) + 0.004], f > 0.4 ? 0.019 : 0.028);
  }
  const beard = group(head);
  const throat = ball(beard, m.beard, [0.092, 0.072, 0.078], [0, -0.135, 0.03], 11, 7); // the howler's big throat
  for (let i = -2; i <= 2; i++) tuft(beard, m.beard, [i * 0.034, -0.115, 0.075 - Math.abs(i) * 0.012], [i * 0.04, -0.235 + Math.abs(i) * 0.022, 0.085 - Math.abs(i) * 0.014], 0.034);
  return { head, throat, beard, chin, face: buildFace(head) };
}


// ---------- one skeleton, one mesh ----------
const root = new THREE.Group(), body = group(root);
loft(body, m.fur, [[0.4, 0], [0.39, 0.06], [0.35, 0.105, 0.085], [0.3, 0.155, 0.11], [0.2, 0.172, 0.13], [0.08, 0.158, 0.13], [-0.03, 0.14, 0.12], [-0.12, 0.118, 0.103], [-0.17, 0.07, 0.065], [-0.185, 0]], 12);
ball(body, m.cream, [0.12, 0.185, 0.095], [0, 0.14, 0.055], 10, 8);
const { head, beard, chin, face } = buildHead(root);
const jaw = group(head); jaw.add(chin);
const arms = [1, -1].map(s => { // left, right; every piece hangs off the root so arms can stretch without shearing
  const upper = group(root), fore = group(root);
  loft(upper, m.cream, [[0.068, 0], [0.052, 0.042], [0.02, 0.068], [-0.03, 0.072], [-0.12, 0.074], [-0.22, 0.052], [-0.29, 0.048], [-0.325, 0.034], [-0.335, 0]], 9);
  loft(fore, m.fur, [[0.045, 0], [0.032, 0.035], [0, 0.052], [-0.08, 0.072], [-0.2, 0.048], [-0.27, 0.038], [-0.305, 0.039], [-0.325, 0.028], [-0.33, 0]], 9);
  return { upper, fore, ...buildHand(root, s) };
});
head.remove(face); root.updateMatrixWorld(true);
const bones = []; root.traverse(o => o.isBone && bones.push(o));
const id = b => bones.indexOf(b), UPPER = 0.295, FORE = 0.32;
const at = { body: id(body), head: id(head), beard: id(beard), jaw: id(jaw), arms: arms.map(a => ({ upper: id(a.upper), fore: id(a.fore), hand: id(a.hand), digits: a.digits.map(d => d.map(id)) })) };
const inverses = bones.map(b => b.matrixWorld.clone().invert()), meshes = [];
root.traverse(o => o.isMesh && meshes.push(o));
const geo = new THREE.BufferGeometry();
{
  const pos = [], uv = [], tile = [], si = [], sw = [], idx = [], p = V();
  for (const o of meshes) {
    const g = o.geometry, start = pos.length / 3, b = id(o.parent);
    for (let i = 0; i < g.attributes.position.count; i++) {
      p.fromBufferAttribute(g.attributes.position, i).applyMatrix4(o.matrixWorld);
      pos.push(p.x, p.y, p.z); uv.push(g.attributes.uv.getX(i), g.attributes.uv.getY(i)); tile.push(o.material); si.push(b, 0, 0, 0); sw.push(1, 0, 0, 0);
    }
    for (const i of g.index.array) idx.push(i + start);
  }
  const put = (n, a, k, T = THREE.Float32BufferAttribute) => geo.setAttribute(n, new T(a, k));
  put('position', pos, 3); put('uv', uv, 2); put('tile', tile, 1); put('skinWeight', sw, 4); put('skinIndex', si, 4, THREE.Uint16BufferAttribute);
  geo.setIndex(idx); geo.computeVertexNormals(); meshes.forEach(o => o.removeFromParent());
}
const strip = document.createElement('canvas'); strip.width = 32 * tiles.length; strip.height = 32;
tiles.forEach((t, i) => strip.getContext('2d').drawImage(t, i * 32, 0));
const fur = new THREE.MeshLambertMaterial({ map: retro(new THREE.CanvasTexture(strip)), flatShading: true });
fur.onBeforeCompile = s => { // each tile repeats inside its own slot of the strip
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float tile; varying float vTile;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvTile = tile;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vTile;')
    .replace('#include <map_fragment>', `diffuseColor *= texture2D(map, vec2((floor(vTile + 0.5) + clamp(fract(vMapUv.x), 0.01, 0.99)) / ${tiles.length.toFixed(1)}, fract(vMapUv.y)));`);
};

// keeps the light and dark pixels of a texture but takes another colour. from: the material look was made of, dye: the colour, mean: the texture's middle colour, both { value }, only: which pixels
export function dyes(look, from, dye, mean, only = 'true') {
  const grey = 'vec3(0.2126, 0.7152, 0.0722)';
  look.onBeforeCompile = s => { from.onBeforeCompile(s); s.uniforms.dye = dye; s.uniforms.mean = mean;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 dye, mean;').replace('#include <color_fragment>', `#include <color_fragment>
      if (${only}) { float k = dot(diffuseColor.rgb, ${grey}) / dot(mean, ${grey}); diffuseColor.rgb = dye * k + max(k - 1.0, 0.0) * 0.06; }`); };
  look.customProgramCacheKey = () => 'dyed ' + only; return look; // or fur and blocks would share one shader
}
const MIST = new THREE.MeshLambertMaterial({ color: '#cfeaff', emissive: '#4a6a80', transparent: true, opacity: 0.32, flatShading: true, fog: false });
const LAVA = Object.assign(fur.clone(), { onBeforeCompile: s => { fur.onBeforeCompile(s); // infected: dark red fur with glowing cracks, which stay in place on the body
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSkin;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSkin = position;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSkin;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    diffuseColor.rgb = dot(diffuseColor.rgb, vec3(0.4, 0.5, 0.1)) * vec3(1.9, 0.16, 0.07); vec3 p = floor(vSkin * 160.0) / 160.0; float crack = abs(sin(p.x * 34.0 + sin(p.y * 29.0) * 1.8) + sin(p.y * 31.0 + sin(p.z * 27.0) * 2.0) + sin(p.z * 33.0 + sin(p.x * 25.0) * 1.6));
    totalEmissiveRadiance += mix(vec3(0.12, 0.0, 0.0), vec3(1.0, 0.5, 0.06), 1.0 - smoothstep(0.1, 0.34, crack));`); } });
LAVA.customProgramCacheKey = () => 'lava';
const TAN = '#b48f58', MEAN = { value: new THREE.Color(TAN) }; // m.fur

// the bare head as plain triangles, for the shop's stands: in the head's own space, like the hats
export function headShape() {
  const pos = [], p = geo.attributes.position, bone = geo.attributes.skinIndex, out = new THREE.BufferGeometry();
  for (const i of geo.index.array) if ([at.head, at.beard, at.jaw].includes(bone.getX(i))) pos.push(p.getX(i) / 1.18, (p.getY(i) - 0.49) / 1.18, (p.getZ(i) - 0.03) / 1.18);
  for (const i of face.geometry.index.array) pos.push(...V(0, 0, 0).fromBufferAttribute(face.geometry.attributes.position, i));
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.computeVertexNormals(); return out;
}

// loudness (RMS, 0..1) to mouth openness (0..1): ignores room noise, fully open at a raised voice
export const openness = rms => THREE.MathUtils.clamp((rms - 0.015) / 0.125, 0, 1);
console.assert(openness(0) === 0 && openness(0.01) === 0 && openness(0.05) > 0 && openness(0.05) < openness(0.1) && openness(1) === 1, 'openness is wrong');

const SIZE = 1, ARM = 1.6, HAND = 1.05, FLIP = new THREE.Quaternion(0, 1, 0, 0), DOWN = V(0, -1, 0);
// the model's fingers point down with the palm back; controllers point forward, thumb up, palm in
const GRIP = [1, -1].map(s => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, -s, 0), V(0, 0, 1), V(-s, 0, 0))));
const a = V(), b = V(), c = V(), d = V(), e = V(), bend = new THREE.Quaternion(), back = new THREE.Quaternion();

{ const pose = [0, 1, 2].map(() => [new THREE.Object3D(), new THREE.Object3D()]), flat = () => { setCurl(pose, 1, [0, 0, 0]); return pose.flat().flatMap(o => o.quaternion.toArray()).join(); }, was = flat(); pose.flat().forEach(o => o.quaternion.set(0.5, 0.5, 0.5, 0.5)); console.assert(flat() === was, 'bent fingers do not come back'); }
const mitts = at.arms.flatMap(a => [a.hand, ...a.digits.flat()]), glove = new THREE.BufferGeometry(); // only the hands, for a second skin over them
for (const n of ['position', 'normal', 'skinIndex', 'skinWeight']) glove.setAttribute(n, geo.attributes[n]);
const isMitt = (_, i, all) => mitts.includes(geo.attributes.skinIndex.getX(all[i - i % 3])), bare = new THREE.BufferGeometry(); // and everything but the hands
for (const n in geo.attributes) bare.setAttribute(n, geo.attributes[n]);
glove.setIndex([...geo.index.array].filter(isMitt)); bare.setIndex([...geo.index.array].filter((...a) => !isMitt(...a)));

export const faceMesh = () => new THREE.Mesh(face.geometry, face.material.clone());
export class Howler {
  constructor(scene) {
    this.g = root.clone(true); this.mouth = 0; this.yaw = null; this.b = []; this.wrists = [V(), V()];
    this.g.traverse(o => o.isBone && this.b.push(o));
    this.skin = new THREE.SkinnedMesh(geo, fur); this.skin.frustumCulled = false; this.g.add(this.skin); this.skin.bind(new THREE.Skeleton(this.b, inverses), new THREE.Matrix4());
    this.face = new THREE.Mesh(face.geometry, face.material.clone()); this.face.frustumCulled = false; this.b[at.head].add(this.face);
    this.b[at.body].scale.setScalar(SIZE); at.arms.forEach(m => this.b[m.hand].scale.setScalar(HAND)); this.firstPerson(false); scene.add(this.g);
  }
  wear(i) { // a place in HATS, or -1, or a shape of its own
    if (i === this.worn) return; this.worn = i; if (this.hat) this.hat.removeFromParent();
    const shape = i && i.isBufferGeometry ? i : HATS[i] && HATS[i].geo; this.hat = shape ? new THREE.Mesh(shape, this.spirit ? MIST : INK) : null; if (this.hat) this.b[at.head].add(this.hat);
  }
  get handColour() { return this.colour || TAN; }
  tint(colour) { // the fur in another colour, or '' for its own. The sixth tile, bare skin, stays as it is
    if (colour === this.colour) return; if (colour && this.colour) { this.colour = colour; this.dye.value.set(colour); return; } this.colour = colour; if (colour) { this.dye ??= { value: new THREE.Color() }; this.dye.value.set(colour); this.own ??= dyes(fur.clone(), fur, this.dye, MEAN, 'vTile < 4.5'); } this.paint();
  }
  ghost(on) { if (on !== !!this.spirit) { this.spirit = on; this.paint(); } } // see-through, for who is out of the game
  infect(on) { if (on !== !!this.sick) { this.sick = on; this.paint(); } }
  paint() { const s = !!this.spirit, f = this.face.material; this.skin.material = s ? MIST : this.sick ? LAVA : this.colour ? this.own : fur; f.color.set(this.sick ? '#ff6a4a' : '#ffffff'); f.transparent = s; f.opacity = s ? 0.4 : 1; f.alphaTest = s ? 0.2 : 0.5; f.needsUpdate = true; if (this.hat) this.hat.material = s ? MIST : INK; }
  warp(wide, tall, at) { this.g.scale.set(wide, tall, wide); this.g.position.set(at.x * (1 - wide), at.y * (1 - tall), at.z * (1 - wide)); } // squashed or shrunk towards this point
  gloved(on) { this.skin.geometry = on ? bare : geo; }
  glove(material) { const o = new THREE.SkinnedMesh(glove, material); o.frustumCulled = false; this.g.add(o); o.bind(this.skin.skeleton, new THREE.Matrix4()); return o; }
  limb(i) { return [at.arms[i].upper, at.arms[i].fore].map(n => this.b[n]); }
  tip(i, n, to) { const o = this.b[at.arms[i].digits[n][1]]; o.updateWorldMatrix(true, false); return to.set(0, -0.06, 0).applyMatrix4(o.matrixWorld); } // the end of a finger
  arm(i) { return [this.b[at.arms[i].fore].position, this.wrists[i]]; } // elbow and the end of its own arm
  palm(i) { return this.b[at.arms[i].hand].position; }
  firstPerson(on) { this.face.visible = !on; this.b[at.head].scale.setScalar(on ? 1e-4 : 1.18 * SIZE); }
  // eye position, head turn, hands [{ p, q, curl: [thumb, index, middle], sway: how soft fingers bend, if they are, long: how many times too far away for its own arm, which then ends early }] left then right, mouth 0..1
  pose(eye, look, hands, mouth, dt) {
    const B = this.b, H = B[at.head], O = B[at.body];
    H.position.copy(a.set(0, -0.02, 0.09).multiplyScalar(SIZE).applyQuaternion(look)).add(eye); H.quaternion.copy(look).multiply(FLIP); if (this.roll) H.quaternion.premultiply(this.roll); // roll: tumbling, see catch.js
    a.set(0, 0, -1).applyQuaternion(look); b.set(0, 1, 0).applyQuaternion(look).multiplyScalar(-a.y).add(a); // still right when looking straight down
    const to = Math.atan2(b.x, b.z); if (this.yaw === null) this.yaw = to;
    this.yaw += Math.atan2(Math.sin(to - this.yaw), Math.cos(to - this.yaw)) * (1 - Math.exp(-10 * dt));
    O.quaternion.setFromAxisAngle(b.set(0, 1, 0), this.yaw); if (this.roll) O.quaternion.premultiply(this.roll); O.position.copy(H.position).add(a.set(0, -0.49, -0.03).multiplyScalar(SIZE).applyQuaternion(O.quaternion));
    [1, -1].forEach((s, i) => {
      const m = at.arms[i], h = hands[i], S = a.set(s * 0.16, 0.29, 0).multiplyScalar(SIZE).applyQuaternion(O.quaternion).add(O.position);
      B[m.hand].quaternion.copy(h.q).multiply(GRIP[i]);
      const W = b.set(0, 0.075 * HAND, 0).applyQuaternion(B[m.hand].quaternion).add(h.p); B[m.hand].position.copy(W); if (h.long > 1) W.lerp(S, 1 - 1 / h.long); this.wrists[i].copy(W); // h.p is the palm
      const line = c.subVectors(W, S), far = Math.max(1e-3, line.length()), k = Math.max(1, far / ((UPPER + FORE) * ARM * 0.99)), u = UPPER * ARM * k, f = FORE * ARM * k; // ARM: longer than a person's reach, so elbows stay bent
      line.divideScalar(far); const along = THREE.MathUtils.clamp((u * u - f * f + far * far) / (2 * far), -u, u), out = Math.sqrt(Math.max(0, u * u - along * along));
      d.set(s * 0.7, -0.35, -0.6).applyQuaternion(O.quaternion).projectOnPlane(line).normalize(); // elbows out, down and back
      const E = d.multiplyScalar(out).addScaledVector(line, along).add(S);
      for (const [bone, from, end, len] of [[B[m.upper], S, E, u / UPPER], [B[m.fore], E, W, f / FORE]]) {
        bone.position.copy(from); bone.quaternion.setFromUnitVectors(DOWN, e.subVectors(end, from).normalize()); bone.scale.set(1.3, len, 1.3);
      }
      setCurl(m.digits.map(d => d.map(n => B[n])), s, h.curl);
      if (h.sway) { bend.setFromUnitVectors(DOWN, e.copy(h.sway).applyQuaternion(back.copy(B[m.hand].quaternion).invert()).add(DOWN).normalize()); for (const d of m.digits) for (const n of d) B[n].quaternion.premultiply(bend); }
    });
    this.mouth = THREE.MathUtils.damp(this.mouth, mouth, mouth > this.mouth ? 30 : 14, dt);
    this.face.material.map = howl[Math.round(this.mouth * (howl.length - 1))]; this.face.morphTargetInfluences[0] = this.mouth;
    B[at.beard].position.y = -this.mouth * 0.02; B[at.jaw].position.y = -this.mouth * 0.022;
  }
  dispose() { this.g.removeFromParent(); this.skin.skeleton.dispose(); this.face.material.dispose(); if (this.own) this.own.dispose(); }
}
