/* The steam menu: bits of metal float together into a plate that is a little crooked, each time another way. It starts empty: the player takes mods from the shelf under it and puts them where they want.
   Everything about the opening comes from one number p, 0 away and 1 open, like in menu.js. The rules (how many, how strong) are in the Wallet in hats.js. */
import * as T from '../cubes/three.module.min.js';
import { INK, ink, merge, MODS, SLOTS, PLUS, SIZES } from './hats.js?v=6';
import { mix, unmix, disc } from './wheel.js?v=34';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Q = () => new T.Quaternion(), Z = V(0, 0, 1), LEAN = Q().setFromAxisAngle(V(1, 0, 0), -0.3), { clamp } = T.MathUtils, some = (a, b) => a + (b - a) * Math.random(), part = (p, from, to) => clamp((p - from) / (to - from), 0, 1), spring = k => k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;
const OPEN = 1.5, CLOSE = 0.7, W = 0.5, H = 0.4, COLS = 11, ROWS = 9, STEEL = '#9aa5ab', BAR = '#2b3238', WARM = '#ffd9a0', A = V(), B = V(); // seconds and metres
export const NAMES = { 'long-arms': 'LONG ARMS', fly: 'FLY', 'sticky-walls': 'STICKY HANDS', platforms: 'PLATFORMS', 'banana-blaster': 'BANANA BLASTER' };
// where things are on the plate, from its middle: [x, y, half wide, half tall]
const EACH = SLOTS / 2, SLOT = Array.from({ length: SLOTS }, (_, i) => [i % 2 ? 0.115 : -0.115, 0.05 - (i % EACH >> 1) * 0.085, 0.105, 0.029]), TURN = [[0.115, -0.125, 0.07, 0.024], [-0.115, -0.125, 0.07, 0.024]] /* next on the first leaf, back on the second */, SHELF = MODS.map((_, i) => [(i - (MODS.length - 1) / 2) * 0.1, -0.262, 0.046, 0.026]), GEAR = [0.212, 0.161, 0.027, 0.027];
const PICK = ['', ...MODS].map((_, i) => [-0.165, 0.096 - i * 0.047, 0.073, 0.02]), ROUND = { x: 0.025, y: 0.022, r: 0.092 }, FADE = [0.155, 0.022, 0.016, 0.092], PLAIN = [0.203, 0.022, 0.026, 0.026], SLIDE = [0.075, -0.142, 0.135, 0.015], DARK = 0.15;
const on = ([x, y, w, h], u, v) => Math.abs(u - x) <= w && Math.abs(v - y) <= h;
export function spot(u, v, page, leaf = 0) { // page: 1 for the settings. leaf: which half of the places is shown, 0 or 1. What is at this place: [what, which one or how much], or null
  if (on(GEAR, u, v)) return ['gear'];
  if (!page) { if (on(TURN[leaf], u, v)) return ['turn']; const i = SLOT.findIndex((o, n) => (n / EACH | 0) === leaf && on(o, u, v)), k = SHELF.findIndex(o => on(o, u, v)); return i >= 0 ? ['slot', i] : k >= 0 ? ['shelf', k] : null; }
  const i = PICK.findIndex(o => on(o, u, v)); if (i >= 0) return ['pick', i]; const x = u - ROUND.x, y = v - ROUND.y, far = Math.hypot(x, y), part_ = (a, half) => clamp((a + half * 0.94) / (half * 1.88), 0, 1);
  return far < ROUND.r + 0.008 ? ['round', [(Math.atan2(y, x) / 6.28319 + 1) % 1, Math.min(1, far / (ROUND.r * 0.94))]] : on(FADE, u, v) ? ['fade', DARK + (1 - DARK) * part_(v - FADE[1], FADE[3])] : on(PLAIN, u, v) ? ['plain'] : on([SLIDE[0], SLIDE[1], SLIDE[2], SLIDE[3] + 0.01], u, v) ? ['slide', part_(u - SLIDE[0], SLIDE[2])] : null;
}

// for a hand, which is not as exact as a pointer: the nearest one within 22 mm
export function close(u, v, page, leaf) { let best = spot(u, v, page, leaf); for (let d = 0.0055; !best && d < 0.023; d += 0.0055) for (let a = 0; a < 12 && !best; a++) best = spot(u + Math.cos(a * 0.5236) * d, v + Math.sin(a * 0.5236) * d, page, leaf); return best; }

/* ---------- its parts, all low-poly ---------- */
const block = (w, h, d, x, y, z, c) => ink(new T.BoxGeometry(w, h, d).translate(x, y, z), c), tube = (r, R, l, n = 10) => new T.CylinderGeometry(R, r, l, n);
const cog = (r, teeth) => merge([ink(tube(r, r, 0.014, teeth * 2).rotateX(Math.PI / 2), '#a98245'), ink(tube(r * 0.72, r * 0.72, 0.017, 14).rotateX(Math.PI / 2), '#7f6030'), ...Array.from({ length: teeth }, (_, i) => block(r * 3.4 / teeth, r * 0.24, 0.014, 0, r * 1.08, 0, '#a98245').rotateZ(i / teeth * 6.28319)), ...[0, 1, 2, 3].map(i => block(r * 0.2, r * 1.3, 0.02, 0, 0, 0, '#c29a58').rotateZ(i * 0.7854)), ink(tube(r * 0.22, r * 0.22, 0.03, 8).rotateX(Math.PI / 2), '#565f65')]);
const COGS = [[0.082, 14, -0.235, -0.1], [0.055, 9, -0.262, 0.045], [0.07, 12, 0.16, -0.19]].map(([r, n, x, y]) => ({ geo: cog(r, n), n, x, y })); // behind the plate, sticking out at its edges
const TINTS = ['#ff4b3a', '#36d06b', '#39a7ff'], INJECTORS = merge(TINTS.flatMap((c, i) => { const y = 0.075 - i * 0.075, along = g => g.rotateZ(-Math.PI / 2); // on the right side, needles in the plate. Just for show
  return [ink(along(tube(0.0035, 0.0035, 0.035, 5)).translate(0.255, y, 0), '#dfe6ea'), ink(along(tube(0.01, 0.018, 0.02)).translate(0.277, y, 0), '#565f65'), ink(along(tube(0.019, 0.019, 0.07)).translate(0.32, y, 0), c), ...[0.298, 0.32, 0.342].map(x => ink(along(tube(0.0205, 0.0205, 0.004)).translate(x, y, 0), '#dfe6ea')), ink(along(tube(0.023, 0.023, 0.01)).translate(0.359, y, 0), '#565f65')]; }));
const PLUNGERS = [0, 1, 2].map(i => { const y = 0.075 - i * 0.075, along = g => g.rotateZ(-Math.PI / 2); return merge([ink(along(tube(0.006, 0.006, 0.05, 6)).translate(0.385, y, 0), '#dfe6ea'), ink(along(tube(0.018, 0.018, 0.008)).translate(0.41, y, 0), TINTS[i])]); });
const MOUTH = V(-0.15, 0.315, -0.005), CHUTE = merge([ink(tube(0.026, 0.026, 0.09).translate(-0.15, 0.235, -0.005), '#6a747a'), ...[0.205, 0.245].map(y => ink(tube(0.032, 0.032, 0.012).translate(-0.15, y, -0.005), '#a98245')), ink(tube(0.026, 0.04, 0.03).translate(-0.15, 0.294, -0.005), '#565f65'), ink(tube(0.034, 0.034, 0.004).translate(-0.15, 0.308, -0.005), '#15191c')]);
const RACK = merge([block(0.52, 0.066, 0.01, 0, -0.262, -0.006, '#3a4348'), block(0.52, 0.008, 0.03, 0, -0.295, 0.004, '#6a747a'), ...[-1, 1].map(s => block(0.012, 0.05, 0.012, s * 0.2, -0.215, -0.006, '#6a747a'))]);
const frame = ([a, b, c, d]) => merge([[a, b], [b, c], [c, d], [d, a]].flatMap(([p, q]) => { const dx = q.x - p.x, dy = q.y - p.y, turn = Math.atan2(dy, dx), l = Math.hypot(dx, dy), at = (g, k, z) => g.rotateZ(turn).translate(p.x + dx * k, p.y + dy * k, z);
  return [at(block(l + 0.016, 0.016, 0.022, 0, 0, 0, '#c9d2d7'), 0.5, 0), ...[0.02, 0.27, 0.5, 0.73].map(k => at(ink(tube(0.006, 0.005, 0.006, 6).rotateX(Math.PI / 2), '#eef3f5'), k, 0.013))]; }));
const crooked = () => [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([x, y]) => V(x * W / 2 + some(-0.014, 0.014), y * H / 2 + some(-0.013, 0.013), 0));
// a small one for the shop: always the same
export const MODEL = merge([block(W, H, 0.014, 0, 0, -0.004, '#8b969c'), frame([V(-0.26, 0.19), V(0.245, 0.207), V(0.257, -0.195), V(-0.243, -0.207)]), ...SLOT.slice(0, EACH).flatMap(([x, y, w, h]) => [block(w * 2, h * 2, 0.008, x, y, 0.004, '#3a4348')]), INJECTORS, ...PLUNGERS, CHUTE, ...COGS.map(o => o.geo.clone().translate(o.x, o.y, -0.02)), block(0.03, 0.03, 0.01, GEAR[0], GEAR[1], 0.006, '#a98245')]);

const sheet = (w, h) => { const c = document.createElement('canvas'), map = new T.CanvasTexture(c); c.width = w; c.height = h; map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4; map.g = c.getContext('2d'); return map; };
const CELL = [...SLOT.map((_, i) => [i % 2 * 352, (i >> 1) * 96, 352, 96]), ...SHELF.map((_, i) => [i * 140, 384, 140, 80])]; // where the picture of each bar is
export class SteamMenu {
  constructor(scene, wallet, { flip, puff, sound, say }) { // flip(i): a place was pressed. puff(from, way): steam
    Object.assign(this, { wallet, flip, puff, sound, say, p: 0, open: false, page: 0, leaf: 0, pick: 0, held: null, was: [false, false], on: '', shown: '', painted: '', press_: 0, last: null, spun: 0 }); const g = this.group = new T.Group(); g.visible = false; scene.add(g);
    const geo = this.geo = new T.BufferGeometry(), n = COLS * ROWS; geo.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 18), 3)); geo.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 18), 3)); this.metal = INK.clone(); this.metal.side = T.DoubleSide; this.edge = INK.clone(); // painted in the player's colour
    this.plate = new T.Mesh(geo, this.metal); this.plate.frustumCulled = false; this.rim = new T.Mesh(new T.BufferGeometry(), this.edge); this.cogs = COGS.map(o => { const m = new T.Mesh(o.geo, INK); m.position.set(o.x, o.y, -0.02); return m; }); this.plungers = PLUNGERS.map(o => new T.Mesh(o, INK));
    this.side = new T.Mesh(INJECTORS, INK); this.chute = new T.Mesh(CHUTE, INK); this.rack = new T.Mesh(RACK, INK); g.add(this.plate, this.rim, ...this.cogs, this.side, ...this.plungers, this.chute, this.rack);
    this.map = sheet(1000, 800); this.face = new T.Mesh(new T.PlaneGeometry(W, H), new T.MeshBasicMaterial({ map: this.map, transparent: true, depthWrite: false })); this.face.position.z = 0.0125; g.add(this.face);
    this.pics = sheet(704, 464); const skin = new T.MeshBasicMaterial({ map: this.pics }); this.bars = [...SLOT, ...SHELF].map(([x, y, w, h], i) => { const b = new T.BoxGeometry(w * 2, h * 2, 0.02), uv = b.attributes.uv, [cx, cy, cw, ch] = CELL[i]; for (let k = 0; k < uv.count; k++) { const front = k >= 16 && k < 20; uv.setXY(k, (cx + (front ? uv.getX(k) * cw : 3)) / 704, 1 - (cy + (front ? (1 - uv.getY(k)) * ch : ch / 2)) / 464); } const o = new T.Mesh(b, skin); o.home = V(x, y, 0.014); o.position.copy(o.home); g.add(o); return o; });
  }
  build() { // another crooked plate, and where its bits come from
    const four = crooked(), [a, b, c, d] = four, at = (i, j) => A.lerpVectors(a, b, i / COLS).lerp(B.lerpVectors(d, c, i / COLS), j / ROWS).clone().setZ(i % COLS && j % ROWS ? some(-0.002, 0.002) : 0), grid = Array.from({ length: (ROWS + 1) * (COLS + 1) }, (_, n) => at(n % (COLS + 1), n / (COLS + 1) | 0)), col = this.geo.attributes.color, tint = new T.Color();
    this.cells = Array.from({ length: COLS * ROWS }, (_, n) => { const i = (n / COLS | 0) * (COLS + 1) + n % COLS, all = [grid[i], grid[i + COLS + 1], grid[i + COLS + 2], grid[i + 1]], mid = all.reduce((s, o) => s.add(o), V()).divideScalar(4), shade = some(0.78, 1); tint.setScalar(shade); for (let k = 0; k < 6; k++) col.setXYZ(n * 6 + k, tint.r, tint.g, tint.b); return { all: all.map(o => o.clone().sub(mid)), mid, from: V(some(-0.55, 0.55), some(-0.5, 0.45), some(-0.1, 0.4)), axis: V().randomDirection(), turn: some(4, 11), late: some(0, 0.3), drift: some(0, 6.3) }; });
    col.needsUpdate = true; this.rim.geometry.dispose(); this.rim.geometry = frame(four);
  }
  get slots() { return this.wallet.steam.slots; }
  // where a point is on the plate, and how far in front of it
  local(p) { if (this.p < 1) return null; this.group.updateWorldMatrix(true, false); return this.group.worldToLocal(p.clone()); }
  aim(from, way) { const o = this.local(from); if (!o) return null; const w = this.local(from.clone().add(way)).sub(o), k = (0.02 - o.z) / w.z; return k > 0 && w.length() * k < 3 ? o.addScaledVector(w, k) : null; }
  over(at) { return !!spot(at.x, at.y, this.page, this.leaf) || Math.abs(at.x) < W / 2 && Math.abs(at.y) < H / 2; }
  // at: where the hand or the eye is on the plate, or null. down: it presses, grab: it holds. True while it is busy here
  input(at, down, grab, find = spot) {
    const [wasDown, wasGrab] = this.was; this.was = [down, grab]; if (this.p < 1) { this.held = null; return false; } const w = at && find(at.x, at.y, this.page, this.leaf);
    if (this.held) { if (at) this.held.at.set(at.x, at.y, 0.045); if (!grab) this.drop(w, at); else if (w && w[0] === 'turn') this.press(w); /* a mod can be carried to the other leaf */ return true; }
    if (grab && !wasGrab && !this.page && w && (w[0] === 'slot' && this.slots[w[1]] >= 0 || w[0] === 'shelf' && this.wallet.left(w[1]) > 0)) {
      if (w[0] === 'slot' && this.last && this.last.i === w[1] && performance.now() - this.last.t < 600) this.flip(w[1], true); this.last = null; // taking hold of it pressed it first
      this.held = { bar: w[0] === 'slot' ? w[1] : SLOTS + w[1], from: w[0] === 'slot' ? w[1] : -1, mod: w[0] === 'slot' ? this.slots[w[1]] : w[1], at: V(at.x, at.y, 0.045) }; this.sound('lift'); return true; }
    if (down && !wasDown) { this.on = w ? w[0] : ''; if (w) this.press(w); } else if (down && w && w[0] === this.on && ['round', 'fade', 'slide'].includes(w[0])) this.press(w); else if (!down && wasDown && ['round', 'fade', 'slide'].includes(this.on)) { this.on = ''; this.wallet.save(); }
    return !!w && down;
  }
  drop(w, at) {
    const { from, mod } = this.held, put = w && w[0] === 'slot' ? w[1] : -1; this.held = null; if (!at) return; // lost sight of it: it goes back
    if (from < 0 ? put >= 0 && this.slots[put] < 0 && this.wallet.put(mod, put) : put >= 0 ? this.wallet.move(from, put) : this.wallet.out(from)) this.sound('lock'); else if (from < 0 && put >= 0) this.say('That place is taken');
  }
  press([what, k]) {
    const { wallet } = this, s = wallet.steam, mod = MODS[this.pick - 1], paint = f => { const now = mod ? s.tint[mod] : s.panel, c = f(unmix(now || (mod ? BAR : STEEL)), now); if (mod) s.tint[mod] = c; else s.panel = c; };
    if (what === 'slot') { if (this.slots[k] >= 0 && this.flip(k)) { this.last = { i: k, t: performance.now() }; this.press_ = 1; const out = Q().copy(this.group.quaternion); this.puff(this.group.localToWorld(MOUTH.clone()), V(0, 1, 0).applyQuaternion(out)); } return; }
    if (what === 'shelf') { const here = s.slots.indexOf(-1, this.leaf * EACH), to = here < 0 ? s.slots.indexOf(-1) : here; if (wallet.put(k, to)) { this.leaf = to / EACH | 0; this.sound('lock'); } else this.say(!wallet.owned.has(MODS[k]) ? 'You do not have that mod yet' : wallet.left(k) ? 'The steam menu is full' : 'That one is in already'); return; }
    if (what === 'turn') { this.leaf = 1 - this.leaf; return this.sound('lift'); } if (what === 'gear') { this.page = 1 - this.page; return this.sound('lift'); } if (what === 'pick') { this.pick = k; return this.sound('lift'); }
    if (what === 'round') paint(([, , v], now) => mix(...k, now ? Math.max(DARK, v) : 1)); if (what === 'fade') paint(([h, t]) => mix(h, t, k)); if (what === 'plain') { paint(() => ''); wallet.save(); this.sound('lift'); }
    if (what === 'slide') { if (mod) s.plus[mod] = Math.round(k * 20) / 20 * PLUS; else s.size = SIZES[0] + Math.round(k * 14) / 14 * (SIZES[1] - SIZES[0]); }
  }
  update(dt, t, show, hand, long, fuel) { // hand: the left one. long: as in menu.js. fuel: how much of each mod is left, from 0 to 1
    const was = this.p; if (!show) this.open = false; this.p = clamp(was + (this.open ? dt / OPEN : -dt / CLOSE), 0, 1); const p = this.p, g = this.group, { steam } = this.wallet; g.visible = p > 0; if (!p) { this.page = this.leaf = 0; this.held = null; return; }
    if (!was) this.build(); if (this.open !== this.went) { this.went = this.open; this.sound(this.open ? 'open' : 'shut'); } if (was < 0.88 && p >= 0.88) this.sound('lock');
    if (!(this.on === 'slide' && this.was[0])) this.scale = steam.size; /* when it is let go, or the slider would run away from the hand */ const s = (this.scale || 1) * long; g.quaternion.copy(hand.q).multiply(LEAN); g.scale.setScalar(s); g.position.set(0.04 * long + W / 2 * s, 0.05 * long + H * 0.55 * s, 0).applyQuaternion(g.quaternion).add(hand.p);
    this.metal.color.set(steam.panel || STEEL); this.edge.color.copy(this.metal.color).lerp(A_WHITE, 0.25);
    if (p < 1 || was < 1) { const a = this.geo.attributes.position.array; let n = 0; for (const c of this.cells) {
      const k = part(p, c.late * 0.9, 0.5 + c.late), far = (1 - k) ** 2, size = 0.3 + 0.7 * k; A.copy(c.mid).addScaledVector(c.from, far); A.y += Math.sin(t * 2 + c.drift) * 0.05 * far; A.x += Math.cos(t * 1.7 + c.drift) * 0.05 * far; const at = c.all.map(o => o.clone().multiplyScalar(size * Math.min(1, p * 9)).applyAxisAngle(c.axis, c.turn * far).add(A));
      for (const i of [0, 1, 2, 0, 2, 3]) { a[n++] = at[i].x; a[n++] = at[i].y; a[n++] = at[i].z; } } this.geo.attributes.position.needsUpdate = true; }
    const come = (o, from, to) => { const k = spring(part(p, from, to)); o.visible = k > 0; o.scale.setScalar(Math.max(0.01, k)); }; come(this.rim, 0.78, 0.9); come(this.side, 0.84, 0.97); come(this.chute, 0.82, 0.95); come(this.rack, 0.86, 0.98); this.rack.visible &&= !this.page; this.press_ = Math.max(0, this.press_ - dt * 3);
    this.spun += dt * (0.7 + this.press_ * 5); this.cogs.forEach((o, i) => { come(o, 0.8 + i * 0.03, 0.92 + i * 0.03); o.rotation.z = (i % 2 ? -1 : 1) * this.spun * 9 / COGS[i].n; }); this.plungers.forEach((o, i) => { come(o, 0.86, 1); o.position.x = -0.02 * (0.5 + 0.5 * Math.sin(t * 1.3 + i * 2.1)) - 0.012 * this.press_; });
    this.face.visible = p > 0.86; this.face.material.opacity = part(p, 0.86, 1); if (this.face.visible) this.write();
    this.bars.forEach((o, i) => { const mine = this.held && this.held.bar === i, full = i < SLOTS ? this.slots[i] >= 0 : true; come(o, 0.84 + i * 0.008, 0.9 + i * 0.008); o.visible &&= full && !this.page && (mine || i >= SLOTS || (i / EACH | 0) === this.leaf); if (mine) o.position.lerp(this.held.at, 1 - Math.exp(-25 * dt)); else o.position.lerp(o.home, 1 - Math.exp(-14 * dt)); }); if (this.face.visible && !this.page) this.paint(fuel);
  }
  line(g, text, x, y, size, c, align = 'center', wide = 9999) { g.font = `900 ${size}px system-ui,sans-serif`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(text, x, y, wide); }
  paint(fuel) { // the bars with the mods
    const { wallet } = this, { tint } = wallet.steam, cells = [...this.slots.map(m => m < 0 ? null : [m, wallet.on.has(MODS[m]), MODS[m] in fuel ? Math.ceil(fuel[MODS[m]] * 20) : -1]), ...MODS.map((m, i) => [i, wallet.owned.has(m), wallet.left(i)])], now = JSON.stringify([cells, tint]); if (now === this.painted) return; this.painted = now; const { g } = this.pics;
    cells.forEach((cell, i) => { if (!cell) return; const [m, a, b] = cell, [x, y, w, h] = CELL[i], back = tint[MODS[m]] || BAR, [, , light] = unmix(back), dark = light > 0.75 && unmix(back)[1] < 0.6 || light > 0.9 && unmix(back)[1] < 0.95, ink_ = dark ? '#15191c' : '#ffffff'; g.fillStyle = back; g.fillRect(x, y, w, h); g.fillStyle = '#ffffff30'; g.fillRect(x, y, w, 6); g.fillStyle = '#00000050'; g.fillRect(x, y + h - 6, w, 6);
      if (i < SLOTS) { this.line(g, NAMES[MODS[m]], x + 16, y + h / 2 - 3, 36, ink_, 'left', 226); g.fillStyle = a ? '#2c8a3d' : '#59656b'; g.fillRect(x + 256, y + 20, 82, 50); this.line(g, a ? 'ON' : 'OFF', x + 297, y + 46, 32, '#ffffff'); if (a && b >= 0) { g.fillStyle = '#00000080'; g.fillRect(x + 16, y + 74, 224, 9); g.fillStyle = '#5dff86'; g.fillRect(x + 16, y + 74, 224 * Math.min(20, b) / 20, 9); } }
      else { const words = NAMES[MODS[m]].split(' '); words.forEach((t, k) => this.line(g, t, x + 70, y + (words.length > 1 ? 20 + k * 24 : 32), 23, ink_, 'center', 128)); this.line(g, !a ? 'in the shop' : b ? 'x' + b : 'in', x + 70, y + 66, 18, ink_); if (!a || !b) { g.fillStyle = '#15191caa'; g.fillRect(x, y, w, h); } } }); this.pics.needsUpdate = true;
  }
  write() { // what is on the plate itself
    const { steam } = this.wallet, now = JSON.stringify([this.page, this.leaf, this.pick, steam.panel, steam.tint, steam.plus, steam.size, this.slots]); if (now === this.shown) return; this.shown = now; const { g } = this.map, K = 2000, X = u => 500 + u * K, Y = v => 400 - v * K, rect = ([x, y, w, h], c, r = 12) => { g.fillStyle = c; g.beginPath(); g.roundRect(X(x - w), Y(y + h), w * 2 * K, h * 2 * K, r); g.fill(); }, line = (...a) => this.line(g, ...a);
    g.clearRect(0, 0, 1000, 800); const c = steam.panel || STEEL; g.fillStyle = '#1b2125e0'; g.beginPath(); g.roundRect(28, 28, 828, 100, 14); g.fill(); line(this.page ? 'SETTINGS' : `STEAM MENU ${this.leaf + 1}/2`, 440, 80, 74, WARM);
    rect(GEAR, this.page ? '#2c8a3d' : '#1b2125e0'); g.save(); g.translate(X(GEAR[0]), Y(GEAR[1])); g.fillStyle = WARM; for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.fillRect(-8, -42, 16, 20); } g.beginPath(); g.arc(0, 0, 30, 0, 7); g.arc(0, 0, 12, 0, 7, true); g.fill(); g.restore();
    if (!this.page) { SLOT.forEach((o, i) => { if ((i / EACH | 0) !== this.leaf) return; rect(o, '#1b2125c0'); g.strokeStyle = '#00000070'; g.lineWidth = 4; g.stroke(); if (this.slots[i] < 0) line('empty', X(o[0]), Y(o[1]), 34, '#8c989f'); }); const [x, y, w, h] = TURN[this.leaf]; rect([x, y, w, h], '#5c4522'); rect([x, y + 0.002, w - 0.002, h - 0.004], '#a98245'); g.fillStyle = '#e8d2a0'; for (const a of [-1, 1]) for (const b of [-1, 1]) { g.beginPath(); g.arc(X(x + a * (w - 0.009)), Y(y + 0.002 + b * (h - 0.011)), 6, 0, 7); g.fill(); } line(this.leaf ? '◀ BACK' : 'NEXT ▶', X(x), Y(y), 44, '#15191c');
      if (this.slots.every(s => s < 0)) line('Take a mod from the shelf', 500, 733, 28, '#15191c'); this.map.needsUpdate = true; return; }
    const mod = MODS[this.pick - 1], tint = mod ? steam.tint[mod] : steam.panel, [h, s, v] = unmix(tint || (mod ? BAR : STEEL)), cx = X(ROUND.x), cy = Y(ROUND.y), R = ROUND.r * K;
    PICK.forEach((o, i) => { rect(o, i === this.pick ? '#2c8a3d' : '#1b2125e0'); g.fillStyle = (i ? steam.tint[MODS[i - 1]] || BAR : c); g.fillRect(X(o[0] - o[2]) + 10, Y(o[1]) - 22, 44, 44); g.strokeStyle = '#ffffff90'; g.lineWidth = 3; g.strokeRect(X(o[0] - o[2]) + 10, Y(o[1]) - 22, 44, 44); line(i ? NAMES[MODS[i - 1]] : 'PANEL', X(o[0] - o[2]) + 66, Y(o[1]), 34, '#ffffff', 'left', 214); });
    g.fillStyle = '#1b2125'; g.beginPath(); g.arc(cx, cy, R + 8, 0, 7); g.fill(); g.drawImage(this.round ||= disc(R), cx - R, cy - R); const ring = (x, y) => { g.lineWidth = 8; g.strokeStyle = '#000000'; g.beginPath(); g.arc(x, y, 14, 0, 7); g.stroke(); g.lineWidth = 4; g.strokeStyle = '#ffffff'; g.stroke(); }; if (tint) ring(cx + Math.cos(h * 6.28319) * s * R * 0.94, cy - Math.sin(h * 6.28319) * s * R * 0.94);
    const [fx, fy, fw, fh] = FADE, top = Y(fy + fh), tall = fh * 2 * K, shade = g.createLinearGradient(0, top, 0, top + tall); shade.addColorStop(0, mix(h, s, 1)); shade.addColorStop(1, mix(h, s, DARK)); g.fillStyle = shade; g.fillRect(X(fx - fw), top, fw * 2 * K, tall); g.strokeStyle = '#ffffff'; g.lineWidth = 5; if (tint) g.strokeRect(X(fx - fw) - 4, top + tall * (1 - Math.max(0, v - DARK) / (1 - DARK)) - 6, fw * 2 * K + 8, 12);
    rect(PLAIN, mod ? BAR : STEEL); line('reset', X(PLAIN[0]), Y(PLAIN[1]), 34, mod ? '#ffffff' : '#15191c'); const k = mod ? steam.plus[mod] / PLUS : (steam.size - SIZES[0]) / (SIZES[1] - SIZES[0]), x0 = X(SLIDE[0] - SLIDE[2]), wide = SLIDE[2] * 2 * K;
    rect([SLIDE[0], SLIDE[1] + 0.006, SLIDE[2] + 0.012, SLIDE[3] + 0.021], '#1b2125e0'); line(mod ? `Strength +${Math.round(steam.plus[mod] * 100)}% (not in matches)` : `Size ${Math.round(steam.size * 100)}%`, X(SLIDE[0]), Y(SLIDE[1] + 0.027) - 8, 34, WARM); rect([SLIDE[0], SLIDE[1], SLIDE[2], 0.006], '#59656b', 8); g.fillStyle = '#ff9a2e'; g.fillRect(x0, Y(SLIDE[1]) - 12, wide * (0.03 + 0.94 * k), 24); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x0 + wide * (0.03 + 0.94 * k), Y(SLIDE[1]), 24, 0, 7); g.fill();
    this.map.needsUpdate = true;
  }
}
const A_WHITE = new T.Color('#ffffff');
