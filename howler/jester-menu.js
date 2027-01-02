/* The jester menu: three balls are juggled over the left hand, and burst into a crooked board of pieces that never keep still. All of it comes from one number p,
   0 away and 1 open, so closing is opening backwards, like the planks in menu.js. */
import * as T from '../cubes/three.module.min.js';
import { box } from './loco.js?v=32';
import { sheet, colourful, spring, part, RED, BLUE, YELLOW, THREE_COLOURS } from './jester-look.js?v=2';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Q = () => new T.Quaternion(), LEAN = Q().setFromAxisAngle(V(1, 0, 0), -0.3), A = V(), B = V(), C = new T.Color(), some = (a, b) => a + (b - a) * Math.random();
const OPEN = 1.7, CLOSE = 0.9, BURST = 0.55, W = 0.36, H = 0.46, COLS = 6, ROWS = 8, ROW = 0.062, TOP = 0.118; // seconds, the p at which the balls burst, and metres
export const ITEMS = [['HAMMA', 'HUMAN CAR', 'INSTANT TRANSMISSION', 'GLONG ARMS', 'TUNNEL'], ['LONG ARMS', 'FLY', 'STICKY HANDS', 'PLATFORMS', 'JUMPSCARE']], ARROWS = [5, 6]; // what slots() gives after the five rows
const AT = [...ITEMS[0].map((_, i) => [0, TOP - i * ROW, W * 0.45, ROW * 0.42]), ...[-1, 1].map(s => [s * 0.11, -0.195, 0.05, 0.028])]; // x, y, and half sizes
export class JesterMenu {
  constructor(scene, sound) {
    Object.assign(this, { sound, p: 0, open: false, page: 0, shown: '' }); const g = this.group = new T.Group(); g.visible = false; scene.add(g);
    const grid = Array.from({ length: (COLS + 1) * (ROWS + 1) }, (_, n) => { const i = n % (COLS + 1), j = n / (COLS + 1) | 0, rim = !i || !j || i === COLS || j === ROWS; return { x: (i / COLS - 0.5) * W * 1.06 + some(-1, 1) * (rim ? 0.02 : 0.016), y: (0.5 - j / ROWS) * H * 1.06 + some(-1, 1) * (rim ? 0.018 : 0.014), a: some(0, 6.3), s: some(0.7, 1.9) }; });
    this.cells = []; for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) { const n = j * (COLS + 1) + i, all = [grid[n], grid[n + COLS + 1], grid[n + COLS + 2], grid[n + 1]]; this.cells.push({ all, x: all.reduce((s, o) => s + o.x, 0) / 4, y: all.reduce((s, o) => s + o.y, 0) / 4, ball: (i * 2 + j) % 3, late: some(0, 0.12), out: some(0.05, 0.2), turn: some(-5, 5) }); }
    const geo = this.geo = new T.BufferGeometry(), colours = []; for (const c of this.cells) { C.set([RED, BLUE, YELLOW][c.ball]).multiplyScalar(some(0.5, 1)); for (let i = 0; i < 6; i++) colours.push(C.r, C.g, C.b); } geo.setAttribute('position', new T.BufferAttribute(new Float32Array(this.cells.length * 18), 3)); geo.setAttribute('color', new T.Float32BufferAttribute(colours, 3));
    this.pieces = new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: false })); this.pieces.frustumCulled = false; g.add(this.pieces);
    this.balls = [RED, BLUE, YELLOW].map(c => { const o = new T.Mesh(new T.IcosahedronGeometry(0.032, 2), new T.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: 0.25, fog: false })); g.add(o); return o; });
    this.map = sheet(576, 736); this.face = new T.Mesh(new T.PlaneGeometry(W, H), new T.MeshBasicMaterial({ map: this.map, transparent: true, fog: false })); this.face.position.z = 0.014; g.add(this.face);
  }
  slots() { if (this.p < 1) return []; this.group.updateWorldMatrix(true, false); const s = this.group.scale.x, q = this.group.quaternion.clone(); return AT.map(([x, y, w, h]) => box(this.group.localToWorld(V(x, y, 0.01)), V(w, h, 0.02).multiplyScalar(s), q)); }
  // on: for each row of this page [is it on, what it says about it]. long: as in menu.js
  update(dt, t, hand, long, on) {
    const was = this.p; this.p = T.MathUtils.clamp(was + (this.open ? dt / OPEN : -dt / CLOSE), 0, 1); const p = this.p, g = this.group; g.visible = p > 0; if (!p) return;
    if (this.open !== this.went) { this.went = this.open; this.sound(this.open ? 'up' : 'down'); } if ((was < BURST) !== (p < BURST)) this.sound('burst'); if (p < BURST && Math.floor(was * 11) !== Math.floor(p * 11)) this.sound('catch');
    g.quaternion.copy(hand.q).multiply(LEAN); g.scale.setScalar(long); g.position.set(0.03 + W / 2, 0.06 + H * 0.45, 0).multiplyScalar(long).applyQuaternion(g.quaternion).add(hand.p);
    const together = part(p, BURST - 0.1, BURST), gone = part(p, BURST, BURST + 0.03); // the three meet in the middle, and are gone
    this.balls.forEach((o, i) => { const k = (t * 1.1 + i / 3) % 1, s = i % 2 ? 1 : -1; o.visible = gone < 1; A.set(s * (0.09 - 0.18 * k), -0.2 + 1.35 * k * (1 - k), 0.03); o.position.copy(A.lerp(B.set(0, 0, 0.02), together ** 2)); o.scale.setScalar(Math.max(0.01, spring(part(p, 0, 0.1)) * (1 + together * 0.5) * (1 - gone))); });
    const pos = this.geo.attributes.position, a = pos.array; let n = 0; this.pieces.visible = p > BURST; if (this.pieces.visible) { for (const c of this.cells) {
      const k = part(p, BURST + c.late, BURST + 0.28 + c.late), e = spring(k), fly = Math.sin(k * Math.PI), cos = Math.cos(c.turn * (1 - k)), sin = Math.sin(c.turn * (1 - k)), size = 0.25 + 0.75 * k;
      const at = c.all.map(o => { const wob = k * 0.0055, x = o.x + Math.sin(t * o.s + o.a) * wob - c.x, y = o.y + Math.cos(t * o.s * 1.2 + o.a) * wob - c.y; return [c.x * (e + fly * 0.5) + (x * cos - y * sin) * size, c.y * (e + fly * 0.5) + (x * sin + y * cos) * size, fly * c.out + Math.sin(t * c.all[0].s + c.all[0].a) * 0.004 * k]; });
      for (const i of [0, 1, 2, 0, 2, 3]) { a[n++] = at[i][0]; a[n++] = at[i][1]; a[n++] = at[i][2]; } } pos.needsUpdate = true; }
    this.face.visible = p > 0.9; this.face.material.opacity = part(p, 0.9, 1); if (this.face.visible) this.write(on);
  }
  write(on) {
    const now = JSON.stringify([this.page, on]); if (now === this.shown) return; this.shown = now; const { g } = this.map, K = 1600, X = x => 288 + x * K, Y_ = y => 368 - y * K; g.clearRect(0, 0, 576, 736); colourful(g, 'JESTER MENU', 288, Y_(0.187), 68);
    const line = (text, x, y, size, c, align, wide) => { g.font = `900 ${size}px system-ui,sans-serif`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(text, x, y, wide); };
    ITEMS[this.page].forEach((name, i) => { const [x, y, w, h] = AT[i], [lit, says] = on[i]; g.fillStyle = lit ? '#1c7a33f0' : '#1b1426dd'; g.beginPath(); g.roundRect(X(x - w), Y_(y + h), w * 2 * K, h * 2 * K, 18); g.fill(); line(name, X(x - w) + 18, Y_(y), 40, '#ffffff', 'left', 380); line(says, X(x + w) - 16, Y_(y), 32, lit ? '#d8ffdf' : '#b9b2cc', 'right', 96); });
    ARROWS.forEach((n, i) => { const [x, y, w, h] = AT[n]; g.fillStyle = THREE_COLOURS[1 + i]; g.beginPath(); g.roundRect(X(x - w), Y_(y + h), w * 2 * K, h * 2 * K, 18); g.fill(); line(i ? '\u25ba' : '\u25c4', X(x), Y_(y), 50, '#ffffff', 'center'); }); line(`${this.page + 1} / 2`, 288, Y_(-0.195), 40, '#ffffff', 'center'); this.map.needsUpdate = true;
  }
}
