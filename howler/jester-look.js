/* What the jester wears and uses, and everything about it that others can see. Only looks: the rules are in jester.js. */
import * as T from '../cubes/three.module.min.js';
import { INK, ink, merge } from './hats.js?v=6';
import { headShape, faceMesh } from './howler.js?v=18';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Q = () => new T.Quaternion(), UP = V(0, 1, 0), X = V(1, 0, 0), Y = UP, Z = V(0, 0, 1), { clamp } = T.MathUtils, A = V(), B = V(), q = Q(), m = new T.Matrix4();
export const RED = '#e8322e', BLUE = '#2b6fe8', YELLOW = '#ffc928', THREE_COLOURS = [YELLOW, BLUE, RED], spring = k => k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2, part = (p, from, to) => clamp((p - from) / (to - from), 0, 1);
const box = (w, h, d, x, y, z, c) => ink(new T.BoxGeometry(w, h, d).translate(x, y, z), c), ball = (r, x, y, z, c, n = 1) => ink(new T.IcosahedronGeometry(r, n).translate(x, y, z), c);
const rod = (a, b, r, R, c, n = 8) => ink(new T.CylinderGeometry(R, r, a.distanceTo(b), n).applyQuaternion(Q().setFromUnitVectors(UP, A.subVectors(b, a).normalize())).translate(...a.clone().lerp(b, 0.5)), c), disc = (r, w, x, y, z, c, n = 16) => ink(new T.CylinderGeometry(r, r, w, n).rotateZ(Math.PI / 2).translate(x, y, z), c); // disc: a wheel's way round
export const sheet = (w, h, paint) => { const c = document.createElement('canvas'), map = new T.CanvasTexture(c); c.width = w; c.height = h; map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4; map.g = c.getContext('2d'); if (paint) paint(map.g, w, h); return map; };
const words = (g, text, x, y, size) => { // every letter in the next colour
  g.font = `900 ${size}px system-ui,sans-serif`; g.textBaseline = 'middle'; g.textAlign = 'left'; g.lineJoin = 'round'; x -= g.measureText(text).width / 2; let n = 0;
  for (const c of text) { g.lineWidth = size / 5; g.strokeStyle = '#1b1426'; g.strokeText(c, x, y); g.fillStyle = THREE_COLOURS[n % 3]; if (c !== ' ') n++; g.fillText(c, x, y); x += g.measureText(c).width; } };
export const colourful = words;
export const rainbow = t => new T.Color().setHSL(t * 0.12 % 1, 1, 0.5); // once round in 8 seconds

// three horns with a bell on each, on a striped band. In the head's own space, like the hats of the shop
export const HAT = merge([ink(new T.CylinderGeometry(0.142, 0.142, 0.045, 14).translate(0, 0.088, 0), '#1b1426'), ...Array.from({ length: 12 }, (_, i) => { const a = i / 12 * 6.283; return ball(0.016, Math.sin(a) * 0.145, 0.088, Math.cos(a) * 0.145, THREE_COLOURS[i % 3], 0); }),
  ...[[-1, 0, RED], [1, 0, BLUE], [0, -1, YELLOW]].flatMap(([x, z, c]) => { const way = [[0.045, 0.1, 0.1], [0.1, 0.2, 0.082], [0.18, 0.26, 0.06], [0.265, 0.235, 0.04], [0.31, 0.16, 0.02]].map(([o, y, r]) => [V(x * o, y, z * o), r]);
    return [...way.slice(1).map(([p, r], i) => rod(way[i][0], p, way[i][1], r, c)), ...way.slice(1, 4).map(([p, r]) => ball(r, p.x, p.y, p.z, c)), ball(0.03, x * 0.312, 0.14, z * 0.312, '#ffe48a')]; }), ink(new T.SphereGeometry(0.135, 12, 5, 0, 6.283, 0, 1.57).translate(0, 0.1, 0), YELLOW)]);

const HAMMER = merge([ // the handle goes up from the hand, 1.3 m to the middle of its head
  ...Array.from({ length: 9 }, (_, i) => ink(new T.CylinderGeometry(0.036, 0.036, 0.15, 8).translate(0, -0.1 + i * 0.15, 0), i % 2 ? '#f4efe2' : BLUE)), ball(0.06, 0, -0.2, 0, YELLOW),
  disc(0.27, 0.62, 0, 1.3, 0, RED), ...[-1, 1].flatMap(s => [disc(0.31, 0.1, s * 0.34, 1.3, 0, YELLOW), disc(0.25, 0.03, s * 0.4, 1.3, 0, '#f4efe2'), disc(0.285, 0.03, s * 0.2, 1.3, 0, '#1b1426')]), ink(new T.CylinderGeometry(0.06, 0.06, 0.1, 8).translate(0, 1.6, 0), YELLOW),
  ...[0, 1].map(s => ink(new T.CylinderGeometry(0.13, 0.13, 0.02, 5).rotateX(Math.PI / 2).rotateZ(s * Math.PI).translate(0, 1.3, s ? -0.27 : 0.27), YELLOW))]);
const BUCKET = merge([ink(new T.CylinderGeometry(0.1, 0.075, 0.17, 12, 1, true).translate(0, -0.16, 0), '#3b3f46'), ink(new T.CylinderGeometry(0.073, 0.073, 0.005, 12).translate(0, -0.245, 0), '#3b3f46'), ink(new T.CylinderGeometry(0.094, 0.094, 0.01, 12).translate(0, -0.09, 0), '#050507'), ink(new T.TorusGeometry(0.1, 0.008, 4, 12).rotateX(Math.PI / 2).translate(0, -0.075, 0), '#8b9096'), ink(new T.TorusGeometry(0.1, 0.006, 4, 10, Math.PI).translate(0, -0.08, 0), '#8b9096'), ...[0.05, 0.085, -0.06].map((x, i) => box(0.02, 0.05 + i * 0.03, 0.01, x, -0.11 - i * 0.015, Math.sqrt(0.0098 - x * x), '#050507'))]);
const TUBS = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: T.DoubleSide });

/* ---------- the human car: it looks along -z, its middle is a ball with a radius of CAR above the road ---------- */
export const SEATS = [V(-0.27, 0.5, -0.02), V(0.27, 0.5, -0.02), V(-0.27, 0.5, 0.62), V(0.27, 0.5, 0.62)], EYE = 0.75, MORPH = 4; // where the eyes of passengers are, how high those of the driver, and how many seconds it takes to become one
const FUR = ['#ffffff', '#e2e2e2', '#c9c9c9'], BODY = merge([box(0.98, 0.14, 1.9, 0, -0.2, 0.12, FUR[0]), ...[-1, 1].flatMap(s => [box(0.1, 0.3, 1.5, s * 0.5, -0.02, 0.3, FUR[1]), box(0.15, 0.1, 1.3, s * 0.52, 0.14, 0.32, FUR[0]), ...[0, 1, 2, 3, 4].map(i => box(0.05, 0.1, 0.07, s * 0.57, -0.13 + i % 2 * 0.05, -0.1 + i * 0.26, FUR[2])), rod(V(s * 0.4, 0.05, -0.55), V(s * 0.62, -0.1, -0.62), 0.11, 0.08, FUR[1]), rod(V(s * 0.4, -0.05, 0.85), V(s * 0.62, -0.1, 0.88), 0.11, 0.08, FUR[1])]),
  box(1, 0.34, 0.12, 0, 0, 1.06, FUR[1]), box(0.9, 0.3, 0.5, 0, -0.02, -0.62, FUR[0]), ...[0, 1, 2, 3, 4, 5].map(i => ball(0.07 - i * 0.004, 0, 0.1 + i * 0.1, 1.15 + Math.sin(i * 0.7) * 0.14, FUR[i % 3], 0))]); // and a tail
const SEAT = merge([box(0.4, 0.1, 0.38, 0, -0.14, 0.02, RED), box(0.4, 0.44, 0.09, 0, 0.1, 0.22, RED), box(0.22, 0.13, 0.08, 0, 0.38, 0.22, YELLOW), ...[-1, 1].map(s => box(0.03, 0.4, 0.1, s * 0.19, 0.1, 0.22, '#f4efe2'))]);
const TRIM = merge([box(0.34, 0.12, 0.02, 0, -0.02, 1.13, '#f4efe2'), ...THREE_COLOURS.map((c, i) => box(0.08, 0.07, 0.02, (i - 1) * 0.1, -0.02, 1.14, c)), ...[-1, 1].flatMap(s => [box(0.12, 0.08, 0.02, s * 0.38, 0.06, 1.13, RED), rod(V(s * 0.3, -0.24, 1.05), V(s * 0.3, -0.24, 1.24), 0.045, 0.055, '#8b9096')])]);
const WHEEL = merge([disc(0.3, 0.2, 0, 0, 0, '#2b2729', 14), ...Array.from({ length: 10 }, (_, i) => box(0.22, 0.05, 0.08, 0, 0.29, 0, '#3d383b').rotateX(i / 10 * 6.283))]), HUB = merge([-1, 1].flatMap(s => [ball(0.11, s * 0.08, 0, 0, '#ffffff'), ...[0, 1, 2].flatMap(i => [rod(V(s * 0.12, 0, 0), V(s * 0.14, 0.16, 0), 0.045, 0.045, '#e2e2e2', 6), ball(0.045, s * 0.13, 0.17, 0, '#c9c9c9', 0), rod(V(s * 0.13, 0.17, 0), V(s * 0.1, 0.27, 0), 0.042, 0.03, '#e2e2e2', 6)].map(g => g.rotateX(i * 2.094))) ])); // a hand holds the tyre with its three fingers
class Car {
  constructor() {
    this.fur = INK.clone(); const g = this.g = new T.Group(), add = (geo, mat, into = g) => { const o = new T.Mesh(geo, mat); into.add(o); return o; };
    this.body = add(BODY, this.fur); this.trim = add(TRIM, INK, this.body); this.front = new T.Group(); this.front.rotation.y = Math.PI; g.add(this.front); add(ink(headShape(), '#ffffff'), this.fur, this.front); this.front.add(this.face = faceMesh());
    this.wheels = [[-1, -0.62], [1, -0.62], [-1, 0.88], [1, 0.88]].map(([s, z]) => { const o = add(WHEEL, INK); o.at = V(s * 0.68, -0.12, z); add(HUB, this.fur, o); return o; }); this.seats = SEATS.map(p => { const o = add(SEAT, INK); o.at = p.clone().add(V(0, -0.4, 0.08)); return o; }); this.roll = 0; this.old = V();
  }
  update(k, p, look, colour, dt) { // k from 0, a howler, to 1, a car: first the face, then the hands, then the rest of it, and then the seats
    this.g.position.copy(p); this.g.quaternion.copy(look); this.fur.color.set(colour); const way = A.subVectors(p, this.old), far = way.dot(B.set(0, 0, -1).applyQuaternion(look)); this.old.copy(p); if (Math.abs(far) < 2) this.roll -= far / 0.3;
    const f = spring(part(k, 0, 0.35)); this.front.position.set(0, 0.08 + 0.3 * (1 - f), -0.78 * f); this.front.scale.setScalar(0.3 + 2.5 * f);
    const b = spring(part(k, 0.55, 0.85)); this.body.visible = b > 0; this.body.scale.set(Math.max(0.01, b), Math.max(0.01, Math.min(1, b * 1.5)), Math.max(0.01, b));
    this.wheels.forEach((o, i) => { const w = spring(part(k, 0.28 + i * 0.05, 0.5 + i * 0.05)); o.visible = w > 0; o.position.copy(o.at).multiplyScalar(0.3 + 0.7 * w); o.scale.setScalar(Math.max(0.01, w)); o.rotation.x = this.roll + (1 - w) * 9; });
    this.seats.forEach((o, i) => { const s = spring(part(k, 0.82 + i * 0.03, 0.91 + i * 0.03)); o.visible = s > 0; o.position.copy(o.at).y -= (1 - s) * 0.3; o.scale.setScalar(Math.max(0.01, s)); });
  }
}

/* ---------- the painted tunnel ---------- */
const PAINT = () => sheet(256, 256, g => { // a road that goes on and on into the dark
  g.fillStyle = '#050507'; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; g.beginPath(); g.ellipse(128 + Math.cos(a) * 108, 120 + Math.sin(a) * 104, 15 + i * 7 % 9, 12 + i * 5 % 9, a, 0, 7); g.fill(); } for (const [x, l] of [[44, 30], [90, 18], [150, 26], [206, 34]]) { g.fillRect(x, 200, 9, 20 + l); g.beginPath(); g.arc(x + 4.5, 220 + l, 6, 0, 7); g.fill(); }
  const arch = (w, h, y, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(128 - w, y); g.lineTo(128 - w, y - h + w); g.arc(128, y - h + w, w, Math.PI, 0); g.lineTo(128 + w, y); g.fill(); }; g.beginPath(); g.ellipse(128, 120, 112, 108, 0, 0, 7); g.fill();
  arch(88, 190, 218, '#8b8578'); g.strokeStyle = '#4d483f'; g.lineWidth = 3; for (let i = 0; i <= 10; i++) { const a = Math.PI + i / 10 * Math.PI; g.beginPath(); g.moveTo(128 + Math.cos(a) * 70, 116 + Math.sin(a) * 70); g.lineTo(128 + Math.cos(a) * 88, 116 + Math.sin(a) * 88); g.stroke(); } for (let y = 130; y < 214; y += 20) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(128 + s * 70, y); g.lineTo(128 + s * 88, y); g.stroke(); }
  arch(70, 172, 218, '#2c2a33'); arch(50, 124, 190, '#17161c'); arch(30, 78, 164, '#08080b'); arch(13, 36, 140, '#000'); g.fillStyle = '#55525c'; g.beginPath(); g.moveTo(58, 218); g.lineTo(121, 132); g.lineTo(135, 132); g.lineTo(198, 218); g.fill(); g.fillStyle = YELLOW; for (const [y, h, w] of [[196, 18, 9], [168, 13, 6], [148, 8, 4]]) g.fillRect(128 - w / 2, y, w, h);
});
class Tunnel {
  constructor(scene) { this.mat = new T.MeshBasicMaterial({ map: PAINT(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }); this.ends = [0, 1].map(() => { const o = new T.Mesh(new T.PlaneGeometry(2.3, 2.3), this.mat); o.visible = false; scene.add(o); return o; }); this.key = ''; }
  show(ends, t) { const key = ends ? ends.map(e => e.p.toArray().join()).join() : ''; if (key !== this.key) { this.key = key; this.t = t; } this.ends.forEach((o, i) => { o.visible = !!ends; if (!ends) return; o.position.copy(ends[i].p).addScaledVector(ends[i].n, 0.03); o.quaternion.setFromUnitVectors(Z, A.copy(ends[i].n).setY(0).normalize()); o.quaternion.premultiply(q.setFromUnitVectors(A, ends[i].n)); o.scale.setScalar(Math.max(0.01, spring(part(t - this.t, 0, 0.5)))); }); } // it splats on
  dispose() { this.ends.forEach(o => { o.removeFromParent(); o.geometry.dispose(); }); this.mat.map.dispose(); this.mat.dispose(); }
}

// the animated titles: many pictures in one, from the top left, which everybody's shares. Only fetched when somebody is near one
class Reel {
  constructor(file, cols, rows, ms) { Object.assign(this, { file, cols, rows, ms }); const m = this.map = new T.Texture(); m.colorSpace = T.SRGBColorSpace; m.magFilter = m.minFilter = T.NearestFilter; m.generateMipmaps = false; m.repeat.set(1 / cols, 1 / rows); }
  step() { const { map, cols, rows } = this; if (!map.image) { const pic = map.image = new Image(); pic.onload = () => { map.needsUpdate = true; }; pic.src = 'signs/' + this.file; } const n = Math.floor(performance.now() / this.ms) % (cols * rows); map.offset.set(n % cols / cols, 1 - (Math.floor(n / cols) + 1) / rows); return map; }
  get skin() { return this.mat ??= new T.SpriteMaterial({ map: this.map, transparent: true, fog: false }); }
}
export const TITLE = new Reel('jester-title.png', 12, 12, 90), MAKER = new Reel('maker-title.png', 9, 10, 80), EARLY = new Reel('early-title.png', 6, 8, 80), FOUND = new Reel('found-title.png', 6, 8, 80), STREAKER = new Reel('streaker-title.png', 6, 8, 70), KRILLION = new Reel('krillion-title.png', 6, 8, 80);
const LINES = merge(Array.from({ length: 11 }, (_, i) => box(0.012 + i % 3 * 0.01, 0.55 + i * 7 % 5 * 0.13, 0.012, Math.sin(i * 2.4) * 0.1 * (1 + i % 4), 0.05 * (i % 5) - 0.1, Math.cos(i * 2.4) * 0.1 * (1 + i % 4), '#000000'))), BLACK = new T.MeshBasicMaterial({ color: '#000000', fog: false });

// all of this for one howler. state: what the jester said, see readState in jester.js
export class Costume {
  constructor(scene, bits) { Object.assign(this, { scene, bits, hammer: 0, car: 0, things: {} }); }
  thing(name, make) { return this.things[name] ??= (o => { this.scene.add(o); return o; })(make()); }
  hide(name) { if (this.things[name]) this.things[name].visible = false; }
  // at: { head: { p, q }, hands }, mine: it is the player's own body. Returns how much of a car it is
  update(dt, t, body, at, state, mine) {
    const { tool, title, maker, flicker, tunnel } = state, head = at.head.p; this.hammer = clamp(this.hammer + (tool === 1 ? dt / 0.8 : -dt / 0.25), 0, 1); this.car = clamp(this.car + (tool === 2 ? dt / MORPH : -dt / 0.8), 0, 1);
    if (this.hammer) {
      const o = this.thing('hammer', () => new T.Mesh(HAMMER, INK)), k = this.hammer, h = at.hands[1]; o.visible = true; o.position.copy(h.p); o.quaternion.copy(h.q).multiply(q.setFromAxisAngle(X, -0.87)).multiply(q.setFromAxisAngle(Y, (1 - k) ** 2 * 14)); o.scale.setScalar(Math.max(0.01, spring(k)));
      if (k < 1 && tool === 1) for (let i = 0; i < 2; i++) { const a = t * 11 + i * 3.1, r = 0.75 * (1 - k); this.bits.add(A.set(Math.cos(a) * r, 0.2 + k * 1.3, Math.sin(a) * r).applyQuaternion(o.quaternion).add(h.p), V(0, 0.6, 0), 0.5, 0.03, THREE_COLOURS[Math.random() * 3 | 0], '#ffffff', 0); } // a ring of confetti climbs up the handle
    } else this.hide('hammer');
    if (this.car) { this.auto ??= new Car(); if (!this.auto.g.parent) { this.scene.add(this.auto.g); this.auto.old.copy(head); } this.auto.g.visible = true; this.auto.update(this.car, mine && mine.p || A.copy(head).addScaledVector(B.set(0, 1, 0).applyQuaternion(at.head.q), -EYE).clone(), mine && mine.q || at.head.q, body.handColour, dt); } else if (this.auto) this.auto.g.visible = false;
    if (tool === 5) { const o = this.thing('bucket', () => new T.Mesh(BUCKET, TUBS)); o.visible = true; o.position.copy(at.hands[1].p); o.quaternion.identity(); } else this.hide('bucket');
    if (flicker) { const o = this.thing('lines', () => new T.Mesh(LINES, BLACK)), on = flickers(t); o.visible = on; o.position.copy(head).y -= 0.2; o.rotation.y = Math.floor(t * 6) * 1.3; } else this.hide('lines');
    for (const [name, reel, wide, on] of [['title', TITLE, 0.95, title && !mine && tool !== 6], ['maker', MAKER, 1.056, maker && !mine]]) { if (!on) { this.hide(name); continue; } const o = this.thing(name, () => new T.Sprite(reel.skin)); o.visible = true; reel.step(); o.scale.set(wide, 0.507, 1); o.position.copy(head).y += 0.6 + Math.sin(t * 2) * 0.01; }
    if (tunnel || this.hole) { this.hole ??= new Tunnel(this.scene); this.hole.show(tunnel, t); }
    return this.car;
  }
  dispose() { for (const o of Object.values(this.things)) o.removeFromParent(); if (this.auto) { this.auto.g.removeFromParent(); this.auto.fur.dispose(); this.auto.face.material.dispose(); } if (this.hole) this.hole.dispose(); }
}
export const flickers = t => t * 3 % 1 < 0.5; // never more than 3 times a second
