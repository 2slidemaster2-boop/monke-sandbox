/* "Catch the Mods" as the player sees it: the arena, what lies and flies around in it, and what the own hands do there. The rules are in match.js. */
import * as T from '../cubes/three.module.min.js';
import { TUNE, World, box as solid, distance } from './loco.js?v=9';
import { Match, ArenaWorld, readView, arena, spot, START, CENTRE, R, LAVA, WALL, BOX, RULES, crateY, LOOSE_MENU } from './match.js?v=1';
import { MENU, MODS, INK, ink, merge, slapped } from './hats.js?v=5';
import { LOOKS, box } from './textures.js';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Q = () => new T.Quaternion(), UP = V(0, 1, 0), A = V(), B = V(), M = V(), ONE = V(1, 1, 1), m4 = new T.Matrix4();
const clamp = T.MathUtils.clamp, TELL = 0.1, ALIVE = 1, LOST = 6, REST = 10; // seconds: between two snapshots, between two signs of life, without news before a match is given up, and between two matches
const seg = (p, a, b) => { A.subVectors(b, a); const k = clamp(B.subVectors(p, a).dot(A) / Math.max(1e-9, A.lengthSq()), 0, 1); return B.copy(a).addScaledVector(A, k).distanceTo(p); };

export class Catch {
  constructor(host) { // host: what it needs of the game, see index.html
    Object.assign(this, host, { on: false, match: null, s: null, room: null, gear: null, heard: 0, told: 0, last: '', rest: -99, stun: 0, sunk: false, count: 0, held: [-1, -1], asked: -9, pick: [0, 0], was: [false, false], sent: [], v: [V(), V()], old: [V(), V()], oldHead: V(), shownAt: new Map(), firm: new Set() }); // firm: crates on the floor that have become solid
    this.land = this.P.world; this.world = new ArenaWorld(); this.build();
  }
  /* ---------- who is who ---------- */
  me() { return this.s && this.s.players.get(this.ME); }
  ghost(id) { const p = this.s && this.s.players.get(id); return this.on && !(p && p.alive); }
  get floating() { return this.on && (this.sunk || this.ghost(this.ME)); }
  hears(id) { return !this.on || this.ghost(id) === this.ghost(this.ME); } // the living and the ghosts cannot hear each other
  get master() { const r = this.net(); return !r || !r.connected() || r.hosting(); } // alone, or the host of the room
  bodies() { const all = new Map([[this.ME, { head: this.P.head, hands: this.P.hands }]]); for (const [id, a] of this.peers) all.set(id, { head: a.to.head.p, hands: a.to.hands.map(h => h.p) }); return all; }
  /* ---------- talking to the host, or being it ---------- */
  ask(e) { if (this.match) this.match.act(this.ME, e, this.bodies()); else if (this.room) this.room.ask(e); }
  hook(room) { room.onAsk = (id, e) => { if (e && e.e === 'start') this.begin(); else if (this.match) this.match.act(id, e, this.bodies()); }; room.onTold = s => this.listen(s); }
  begin() { const now = performance.now() / 1000; if (this.match || this.on || !this.master || now - this.rest < REST) return; this.match = new Match([...this.bodies().keys()], Math.floor(Math.random() * 1e9)); this.matchRoom = this.net(); this.last = ''; }
  listen(s) { if (this.match) return; this.heard = performance.now() / 1000; if (s === null) { if (this.on) this.leave(); return; } const v = readView(s); if (v) this.apply(v); }
  /* ---------- a new state of things ---------- */
  apply(s) {
    const was = this.s && this.s.n === s.n ? this.s : null, old = was && was.players.get(this.ME); if (this.on && !was) this.leave(); this.s = s; this.at = performance.now() / 1000; const my = s.players.get(this.ME);
    if (!this.on) this.enter(my);
    else if (old && my) {
      if (my.hits > old.hits && my.alive) { this.P.vel.copy(my.knock); this.P.soar = false; this.stun = 0.3; this.thud(1, 0.2, 300); this.hands.forEach(h => this.buzz(h, 1, 120)); this.looks.bits.sparks(A.copy(this.P.head).setY(this.P.head.y - 0.2), 8); }
      if (my.menu && !old.menu) { this.thud(0.8, 0.15, 500); this.hands.forEach(h => this.buzz(h, 1, 80)); this.say(this.VR.on ? 'It is yours. X opens it. Hit crates 3 times to find mods' : 'It is yours. X opens it. Hit crates 3 times to find mods, then press 1 to 5 to put one in'); }
      if (!my.alive && old.alive) this.die();
    }
    if (my && this.gear) { if (my.menu) this.gear.owned.add(MENU); else this.gear.owned.delete(MENU); this.gear.slots = my.slots; for (const [i, mod] of MODS.entries()) if (my.slots.includes(i)) { if (!this.gear.owned.has(mod)) { this.gear.owned.add(mod); this.thud(0.6); this.say('Slap it in your menu to switch it on'); } } else { this.gear.owned.delete(mod); this.gear.on.delete(mod); } }
    if (was && was.phase !== s.phase) { if (s.phase === 'go') { this.say('Go! Grab a menu and slap it on your other arm'); this.thud(1, 0.3, 800); } if (s.phase === 'end') this.say(s.winner === this.ME ? 'You win!' : s.winner ? `${this.nameOf(s.winner)} wins!` : s.solo ? 'Practice is over' : 'Nobody is left. A draw!'); }
    if (was) for (const [i, c] of was.crates) { const now = s.crates.get(i); if (!now || now.left < c.left) { this.looks.bits.sparks(c.p, now ? 8 : 20); this.thud(now ? 0.4 : 0.8, now ? 0.08 : 0.2, 700); } }
  }
  enter(my) {
    const { P } = this, owned = new Set(), on = new Set(); this.on = true; this.sunk = false; this.stun = 0; this.count = 0; this.was = [false, false]; this.pick = [0, 0]; this.shownAt.clear();
    this.gear = { owned, on, slots: Array(RULES.slots).fill(-1), flip: mod => { if (!owned.has(mod)) return false; if (!on.delete(mod)) on.add(mod); return true; } }; // like a Wallet, but only for this match
    this.swap(this.world); this.group.visible = true; if (my && my.alive) { const at = spot(my.spot); P.spawn(at.p, at.yaw); } else { this.haunt(); this.say('A match is on. You are a ghost until it ends'); }
  }
  leave() { if (!this.on) return; this.on = false; this.rest = performance.now() / 1000; this.firm.clear(); this.s = this.gear = null; this.sunk = false; this.group.visible = this.sign.visible = false; this.swap(this.land); this.home(); this.peers.forEach(a => a.body.ghost(false)); this.me_.ghost(false); this.retune(); }
  swap(world) { const { P, planks } = this; P.world.extra = []; P.slabs = []; P.world = world; world.extra = []; P.fuel = { ...TUNE.fuel }; planks.open = false; planks.p = 0; this.retune(); }
  haunt() { this.P.spawn(V(0, 5, 9).add(CENTRE), 0); this.retune(); }
  die() { for (let i = 0; i < 12; i++) this.looks.bits.flame(this.P.head, A.set(0, 2, 0), 1); this.sunk = false; this.haunt(); this.say(this.VR.on ? 'You are out. Fly with the left stick. Only ghosts can hear you' : 'You are out. Fly with WASD, Space and Shift. Only ghosts can hear you'); }
  fly(way, dt) { // a ghost goes where it looks and touches nothing. One that just fell in waits for the host to say so
    const { P } = this; if (!this.sunk) { P.pos.addScaledVector(way, 7 * dt); P.toWorld(P.headL, A).sub(CENTRE); const k = Math.min(1, 32 / Math.max(1, Math.hypot(A.x, A.z))); M.copy(A); A.set(A.x * k, clamp(A.y, LAVA + 1.5, 30), A.z * k); P.pos.add(A).sub(M); }
    P.vel.set(0, 0, 0); P.avg.set(0, 0, 0); P.toWorld(P.headL, P.head); P.lastHead.copy(P.head); P.lastPos.copy(P.pos); P.hands.forEach((h, i) => h.copy(P.hand(i))); P.touching = [false, false]; P.grounded = false;
  }
  /* ---------- the own hands ---------- */
  holding(i) { if (this.on) for (const [k, o] of this.s.items) if (o.by === this.ME && o.hand === i) return { i: k, ...o }; return null; }
  once(key, gap) { const t = performance.now() / 1000; if (t - (this.sent[key] ?? -9) < gap) return false; this.sent[key] = t; return true; }
  grip(shut, dt) { // shut: which hands are closed. Returns the ones that are free to do something else with that, like making a platform
    if (!this.on || this.floating || this.s.phase !== 'go') return this.on ? [false, false] : shut;
    return shut.map((is, i) => {
      if (is && !this.was[i]) this.pick[i] = this.VR.on ? 0.3 : 9; else this.pick[i] -= dt; this.was[i] = is; const have = this.holding(i); if (!is) this.pick[i] = 0;
      if (have && !is && this.once('d' + i, 0.3)) { const v = this.VR.on ? this.v[i].clone() : V(0, 0.15, -1).applyQuaternion(this.HQ).multiplyScalar(6).add(this.P.vel); this.ask({ e: 'drop', i: have.i, v: v.toArray().map(x => Math.round(x * 100) / 100) }); }
      if (have || !is) return false; const h = this.P.hands[i], far = this.VR.on ? 0.24 : 0.4; let best = null, d = far;
      for (const [k, o] of this.s.items) { if (o.by === this.ME && o.hand === i) continue; const e = this.place(k, o).distanceTo(h); if (e < d) { d = e; best = k; } }
      if (best !== null) { if (this.pick[i] > 0 && this.once('g' + i, 0.12)) { this.ask({ e: 'grab', i: best, h: i }); this.buzz(this.hands[i], 0.5, 30); } return false; } return this.pick[i] < 8; // on a desktop there are other keys for platforms
    });
  }
  touch(dt) { // everything hands do without closing
    const { P } = this; P.hands.forEach((h, i) => { A.subVectors(h, this.old[i]).divideScalar(dt); if (A.length() < 30) this.v[i].lerp(A, 1 - Math.exp(-25 * dt)); this.old[i].copy(h); }); const go = B.subVectors(P.head, this.oldHead).divideScalar(dt).clone(); this.oldHead.copy(P.head);
    if (this.floating || this.s.phase !== 'go') return; const my = this.me(), slots = this.planks.slots();
    P.hands.forEach((h, i) => {
      const have = this.holding(i); if (have && this.VR.on) {
        if (have.kind === LOOSE_MENU && !my.menu && seg(h, ...this.me_.arm(1 - i)) < 0.15 && this.once('c', 0.3)) this.ask({ e: 'claim', i: have.i });
        if (have.kind !== LOOSE_MENU && i) { const at = slots.map((s, k) => my.slots[k] === -1 ? distance(s, h, M) : 9), k = at.indexOf(Math.min(...at)); if (at[k] < 0.06 && this.once('s', 0.3)) this.fill(have, k); }
      }
      const fast = A.subVectors(this.v[i], go); if (fast.length() < 1.8) return; const u = fast.clone().normalize();
      for (const [k, c] of this.s.crates) if (this.age(c) > 0 && crateY(this.age(c)) <= BOX && Math.max(Math.abs(h.x - c.p.x), Math.abs(h.y - c.p.y), Math.abs(h.z - c.p.z)) < BOX + 0.16 && this.once('h' + i, 0.3)) { this.ask({ e: 'hit', i: k, h: i }); this.buzz(this.hands[i], 0.8, 50); }
      for (const [id, a] of this.peers) { if (this.ghost(id)) continue; const q = a.at.head.p; if (seg(h, q, M.copy(q).setY(q.y - 0.45)) < 0.3 && u.dot(M.subVectors(q, P.head).normalize()) > 0 && this.once('p' + i, RULES.every)) { this.ask({ e: 'punch', to: id, h: i }); this.thud(0.7, 0.12, 400); this.buzz(this.hands[i], 1, 70); this.looks.bits.sparks(h, 5); } }
    });
  }
  fill(have, k) { const my = this.me(); if (my.slots.includes(have.kind)) { if (this.once('twice', 3)) this.say('You have that one already'); } else this.ask({ e: 'slot', i: have.i, s: k }); }
  key(code) { // the same without a headset. True if it was for the game
    if (!this.on || this.floating) return false; const my = this.me(), have = [0, 1].map(i => this.holding(i)).filter(Boolean), menu = have.find(o => o.kind === LOOSE_MENU), bar = have.find(o => o.kind !== LOOSE_MENU);
    if (code === 'KeyX' && menu && !my.menu) { this.ask({ e: 'claim', i: menu.i }); return true; }
    const k = /^Digit([1-5])$/.exec(code); if (k && bar) { if (!my.menu) this.say('You need a mod menu first'); else if (my.slots[k[1] - 1] === -1) this.fill(bar, k[1] - 1); else this.say('That slot is full'); return true; } return false;
  }
  /* ---------- the button in the forest ---------- */
  press() {
    const t = performance.now() / 1000; if (this.on || this.match) return; this.thud(0.5); this.hands.forEach(h => this.buzz(h, 0.6, 50)); const ready = t - this.rest >= REST; if (!ready) return;
    if (t - this.asked > 5) { this.asked = t; return; } if (t - this.asked < 1) return; this.asked = -9; if (this.master) this.begin(); else this.room.ask({ e: 'start' });
  }
  click(from, way) { const hit = !this.on && new World([this.button]).cast(from, 0, way, 2.5); if (!hit || distance(this.button, hit.point, M) > 0.01) return false; this.press(); return true; }
  /* ---------- every frame ---------- */
  age(c) { return this.s.clock + (performance.now() / 1000 - this.at) - c.born; }
  place(k, o) { // where an item is drawn: in the hand of whoever holds it
    const h = o.by && (o.by === this.ME ? this.hands : (this.peers.get(o.by) || { at: {} }).at.hands); let p = this.shownAt.get(k); if (!p) this.shownAt.set(k, p = o.p.clone()); if (h) p.copy(h[o.hand].p); return p;
  }
  update(dt, t, slaps) {
    const now = performance.now() / 1000, room = this.net(); if (room !== this.room) { if (this.on && !this.match) this.leave(); this.room = room; if (room) this.hook(room); }
    if (slaps && !this.on) slaps.forEach((p, i) => { if (slapped(this.held, i, [distance(this.button, p, M)]) === 0) this.press(); }); this.paintButton(now);
    if (this.match) {
      if (!this.master || this.matchRoom !== room) { this.match = null; this.leave(); return; } // somebody else is the host now
      if (this.on && this.once('alive', ALIVE)) this.ask({ e: 'here' }); this.match.tick(dt, this.bodies());
      if (this.match.over) { this.match = null; this.rest = now; if (room) room.tell(null); this.leave(); return; }
      if (now - this.told > TELL) { const v = this.match.view(), key = JSON.stringify([v.ph, v.pl, v.it.map(o => o[5] ? [o[0], o[5], o[6]] : o), v.cr]); if (key !== this.last || now - this.told > 1) { this.last = key; this.told = now; if (room) room.tell(v); this.apply(readView(v)); } }
    } else if (this.on) { if (!room || !room.connected() || now - this.heard > LOST) { this.leave(); this.say('The host left, so the match is over'); return; } if (this.once('alive', ALIVE)) this.ask({ e: 'here' }); }
    if (!this.on) return; const { P, s } = this, my = this.me(), age = now - this.at; this.touch(dt); this.stun = Math.max(0, this.stun - dt);
    // kept in place until GO, and out below the lava
    if (my && my.alive && s.phase === 'count') { const at = spot(my.spot).p, d = A.subVectors(P.head, at).setY(0), far = d.length(); if (far > 0.5) { d.multiplyScalar(0.5 / far - 1); for (const p of [P.pos, P.head, P.lastHead, P.lastPos, ...P.hands]) p.add(d); P.vel.x = P.vel.z = 0; } }
    if (my && my.alive && P.head.y < CENTRE.y + LAVA + 0.5) { if (s.phase === 'go') { if (!this.sunk) { this.sunk = true; this.thud(1, 0.5, 250); } } else { const at = spot(my.spot); P.spawn(at.p, at.yaw); } }
    const left = Math.ceil(s.t - age), text = s.phase === 'count' ? String(Math.max(1, left)) : s.phase === 'end' ? s.winner ? `${s.winner === this.ME ? 'You win' : this.nameOf(s.winner) + ' wins'}` : 'Game over' : s.t + age < 2 ? 'GO!' : `${[...s.players.values()].filter(p => p.alive).length} alive`;
    this.sign.visible = true; this.label(this.sign, text, 1.1); if (s.phase === 'count' && left !== this.count) { this.count = left; this.thud(0.5, 0.1, 900); this.say(`${Math.max(1, left)}`); }
    for (const [id, a] of this.peers) a.body.ghost(this.ghost(id)); this.me_.ghost(this.ghost(this.ME));
    this.draw(dt, t);
  }
  /* ---------- drawing ---------- */
  build() {
    const g = this.group = new T.Group(), model = this.shop.menu, many = (geo, mat, n) => { const o = new T.InstancedMesh(geo, mat, n); o.frustumCulled = false; o.count = 0; g.add(o); return o; }, sheet = (w, h, paint) => { const c = document.createElement('canvas'), t = new T.CanvasTexture(c); c.width = w; c.height = h; paint(c.getContext('2d')); t.colorSpace = T.SRGBColorSpace; t.magFilter = T.NearestFilter; return t; };
    g.visible = false; this.sc.add(g); const lots = {}; for (const o of arena) if (o.look !== 'floor') (lots[o.look] ??= []).push(box(...o.half.clone().multiplyScalar(2), o.look).geometry.applyMatrix4(m4.compose(o.p, o.q, o.half.clone().multiplyScalar(2))));
    const top = new T.CylinderGeometry(R / Math.cos(Math.PI / 8), R / Math.cos(Math.PI / 8) - 2, 1.2, 8, 1).rotateY(Math.PI / 8).toNonIndexed().translate(0, -0.6, 0), p = top.attributes.position, uv = top.attributes.uv, nor = top.attributes.normal; for (let i = 0; i < p.count; i++) if (Math.abs(nor.getY(i)) > 0.9) uv.setXY(i, p.getX(i), p.getZ(i)); else uv.setXY(i, uv.getX(i) * 90, uv.getY(i) * 1.2);
    (lots.stone ??= []).push(top.translate(...CENTRE.toArray()), ...[...'1234'].map((_, i) => box(1.6, 9, 1.6, 'stone').geometry.applyMatrix4(m4.compose(V(Math.sin(i * 1.571 + 0.785) * 7, -5.4, Math.cos(i * 1.571 + 0.785) * 7).add(CENTRE), Q(), V(1.6, 9, 1.6))))); // it stands on four legs
    for (const [look, list] of Object.entries(lots)) { const mat = LOOKS[look].clone(); mat.fog = false; g.add(new T.Mesh(merge(list), mat)); }
    const lava = this.lava = sheet(64, 64, c => { c.fillStyle = '#d83a0a'; c.fillRect(0, 0, 64, 64); for (let i = 0; i < 260; i++) { c.fillStyle = ['#ff7a1a', '#ffb52e', '#a81f06', '#7a1404', '#ff5a10'][i % 5]; c.fillRect(Math.random() * 64 | 0, Math.random() * 64 | 0, 2 + Math.random() * 9 | 0, 1 + Math.random() * 3 | 0); } }); lava.wrapS = lava.wrapT = T.RepeatWrapping; lava.repeat.set(26, 26);
    const pool = new T.Mesh(new T.CircleGeometry(130, 24).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: lava, fog: false })); pool.position.copy(CENTRE).y += LAVA; g.add(pool);
    const night = sheet(1, 64, c => { const k = c.createLinearGradient(0, 0, 0, 64); k.addColorStop(0, '#1a1230'); k.addColorStop(0.36, '#5a2338'); k.addColorStop(0.5, '#f0742a'); k.addColorStop(1, '#f0742a'); c.fillStyle = k; c.fillRect(0, 0, 1, 64); }), dome = new T.Mesh(new T.SphereGeometry(132, 16, 10), new T.MeshBasicMaterial({ map: night, side: T.BackSide, fog: false, depthWrite: false })); dome.position.copy(CENTRE); dome.renderOrder = -1; g.add(dome);
    const plank = (w, h, d, x, y, z, c) => ink(new T.BoxGeometry(w, h, d).translate(x, y, z), c), s = BOX * 2, e = BOX - 0.04;
    this.crates = many(merge([plank(s - 0.04, s - 0.04, s - 0.04, 0, 0, 0, '#8d673c'), ...[-1, 1].flatMap(a => [-1, 1].flatMap(b => [plank(s, 0.09, 0.09, 0, a * e, b * e, '#b0865a'), plank(0.09, s, 0.09, a * e, 0, b * e, '#a67c4c'), plank(0.09, 0.09, s, a * e, b * e, 0, '#b0865a')])), ...[-1, 1].map(a => plank(0.1, s * 1.15, 0.02, 0, 0, a * (BOX - 0.01), '#c9a24a').rotateZ(0.75))]), INK, RULES.crates);
    const strings = Array.from({ length: 6 }, (_, i) => { const a = i / 6 * Math.PI * 2, from = V(Math.sin(a) * 0.3, BOX, Math.cos(a) * 0.3), to = V(Math.sin(a) * 1.2, 1.9, Math.cos(a) * 1.2), d = to.clone().sub(from); return ink(new T.CylinderGeometry(0.008, 0.008, d.length(), 3).applyQuaternion(Q().setFromUnitVectors(UP, d.clone().normalize())).translate(...from.lerp(to, 0.5).toArray()), '#e9e4d4'); });
    const cloth = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: T.DoubleSide, fog: false }); this.chutes = many(merge([...Array.from({ length: 8 }, (_, i) => ink(new T.SphereGeometry(1.25, 1, 4, i * Math.PI / 4, Math.PI / 4, 0, Math.PI / 2).scale(1, 0.7, 1).translate(0, 1.88, 0), i % 2 ? '#f1ead9' : '#e8523f')), ...strings]), cloth, RULES.crates);
    this.loose = new Map([[LOOSE_MENU, [many(merge([-1, 0, 1].map(y => box(0.44, 0.13, 0.03, 'wood').geometry.scale(0.44, 0.13, 0.03).translate(0, y * 0.135, 0))), LOOKS.wood, 32), many(merge([0, Math.PI].map(a => model.title.clone().translate(0, 0.135, 0.016).rotateY(a))), model.ink, 32)]], ...model.bars.map((geo, i) => [i, [many(geo, model.ink, 32)]])]);
    this.sign = this.sprite(); this.sign.visible = false; this.sign.position.copy(CENTRE).y += WALL.tall + 1.6;
    // the post in the forest
    const face = this.face = document.createElement('canvas'); face.width = 416; face.height = 240; this.faceMap = new T.CanvasTexture(face); this.faceMap.colorSpace = T.SRGBColorSpace; const q = Q().setFromAxisAngle(UP, Math.PI / 4).multiply(Q().setFromAxisAngle(V(1, 0, 0), -0.25)), post = new T.Group(), board = new T.Mesh(new T.PlaneGeometry(0.52, 0.3).translate(0, 0, 0.026), new T.MeshBasicMaterial({ map: this.faceMap }));
    post.add(new T.Mesh(merge([ink(new T.BoxGeometry(0.56, 0.34, 0.05), '#2a2f31')]), INK), board); post.position.copy(START); post.quaternion.copy(q); const pole = new T.Mesh(ink(new T.CylinderGeometry(0.045, 0.06, 0.62, 8), '#7a5a3d'), INK); pole.position.copy(START).setY(0.31); this.forest.add(post, pole); this.button = solid(START.clone(), V(0.28, 0.17, 0.03), q);
  }
  paintButton(now) {
    if (this.on) return; const wait = Math.ceil(REST - (now - this.rest)), says = wait > 0 ? `WAIT ${wait}` : now - this.asked < 5 ? 'EVERYONE GOES! SURE?' : 'SLAP TO START'; if (says === this.says) return; this.says = says;
    const g = this.face.getContext('2d'), line = (t, y, size, c) => { g.font = `bold ${size}px system-ui,sans-serif`; g.fillStyle = c; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 208, y, 396); }; g.fillStyle = '#17201c'; g.fillRect(0, 0, 416, 240); line('CATCH', 48, 56, '#ffb52e'); line('THE MODS', 104, 56, '#ffb52e'); g.fillStyle = says[0] === 'E' ? '#d42a22' : says[0] === 'W' ? '#59656b' : '#2c8a3d'; g.fillRect(16, 146, 384, 78); line(says, 187, 38, '#ffffff'); this.faceMap.needsUpdate = true;
  }
  draw(dt, t) {
    const { s, P } = this, put = (o, p, q, k) => { if (o.count < o.instanceMatrix.count) o.setMatrixAt(o.count++, m4.compose(p, q, k)); }, q = Q(), all = [this.crates, this.chutes, ...[...this.loose.values()].flat()]; for (const o of all) o.count = 0;
    this.lava.offset.set(Math.sin(t * 0.11) * 0.4, t * 0.012); const solids = [];
    for (const [k, c] of s.crates) {
      const age = this.age(c), y = crateY(age), down = y <= BOX, late = age - (RULES.sky - BOX) / RULES.fall, p = c.p.clone().setY(CENTRE.y + y); q.setFromEuler(new T.Euler(down ? 0 : Math.sin(age * 1.7) * 0.1, c.p.x, down ? 0 : Math.cos(age * 1.3) * 0.1)); put(this.crates, p, q, ONE); if (late < 0.6) put(this.chutes, p, q, M.set(1, down ? 1 - late / 0.6 : 1, 1)); // the chute falls in
      if (down) { const o = Object.assign(solid(p, V(BOX, BOX, BOX), Q().setFromAxisAngle(UP, c.p.x)), { crate: true, age: 0 }); if (distance(o, P.head, M) > 0.2 && distance(o, A.copy(P.head).setY(P.head.y - TUNE.bodyDrop), M) > 0.2) this.firm.add(k); if (this.firm.has(k)) solids.push(o); } // never turns solid around somebody
    }
    P.world.extra = P.world.extra.filter(o => !o.crate).concat(solids);
    for (const [k, o] of s.items) { const p = this.place(k, o), held = !!o.by; if (!held) p.lerp(o.p, 1 - Math.exp(-15 * dt)); q.setFromAxisAngle(UP, held ? 0 : t * 1.2 + k); if (held) { const h = o.by === this.ME ? this.hands[o.hand] : (this.peers.get(o.by) || { at: { hands: this.hands } }).at.hands[o.hand]; q.copy(h.q); } A.copy(p); if (!held) A.y += 0.13 + Math.sin(t * 2 + k) * 0.03; else A.add(M.set(0, 0.05, -0.08).applyQuaternion(q)); for (const o2 of this.loose.get(o.kind)) put(o2, A, q, M.setScalar(held ? 0.5 : o.kind === LOOSE_MENU ? 0.75 : 0.7)); }
    for (const k of this.shownAt.keys()) if (!s.items.has(k)) this.shownAt.delete(k); for (const o of all) { o.visible = o.count > 0; o.instanceMatrix.needsUpdate = true; }
    if (Math.random() < 6 * dt) { const a = Math.random() * 6.28, r = 15 + Math.random() * 12; this.looks.bits.add(V(Math.sin(a) * r, LAVA, Math.cos(a) * r).add(CENTRE), V(0, 2 + Math.random() * 3, 0), 1.6, 0.12, '#ffd24a', '#a81f06', 3); } // sparks out of the lava
  }
}
