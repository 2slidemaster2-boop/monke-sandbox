/* "The Howler Games" ("catch" in the code) as the player sees it: the arena, what lies and flies around in it, and what the own hands do there. The rules are in match.js. */
import * as T from '../cubes/three.module.min.js';
import { TUNE, box as solid, distance } from './loco.js?v=33';
import { maps, spot, nextMap, ArenaWorld, CENTRE, LAVA } from './maps.js?v=33';
import { Match, readView, handicap, START, BOX, RULES, crateY, seg, LOOSE_MENU } from './match.js?v=33';
import { MENU, INK, ink, merge } from './hats.js?v=6';
import { LOOKS, box } from './textures.js';
import { Mode } from './mode.js?v=33';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Q = () => new T.Quaternion(), UP = V(0, 1, 0), A = V(), B = V(), M = V(), m4 = new T.Matrix4();
const clamp = T.MathUtils.clamp, TOLD = ['', 'you are a bigger target', 'the first crate is not for you', 'hard hits make you floppy', 'you cannot steal', 'no mods'];

export class Catch extends Mode {
  kind = 'catch';
  constructor(host) {
    super(host, START, Math.PI / 4, ['THE HOWLER', 'GAMES'], '#ffb52e'); Object.assign(this, { streaks: new Map(), crowns: new Map(), flop: 0, let: [0, 0], stun: 0, sunk: false, count: 0, pick: [0, 0], was: [false, false], v: [V(), V()], old: [V(), V()], oldHead: V(), shownAt: new Map(), jolts: new Map(), firm: new Set() }); // jolts: when a crate was last hit. firm: crates on the floor that have become solid
    this.worlds = maps.map((_, i) => new ArenaWorld(i)); this.map = -1; this.text = ''; this.build(); // map: the last one played here, so whoever is the host picks another
  }
  /* ---------- who is who ---------- */
  ghost(id) { const p = this.s && this.s.players.get(id); return this.on && !(p && p.alive); }
  get floating() { return this.on && (this.sunk || this.ghost(this.ME)); }
  hears(id) { return !this.on || this.ghost(id) === this.ghost(this.ME); } // the living and the ghosts cannot hear each other
  make(n) { return new Match([...this.bodies().keys()], n, Math.random, nextMap(this.map), this.streaks); }
  get streak() { const my = this.me(); return this.on && my && my.alive ? my.streak : 0; }
  get swift() { return 1 - handicap(this.streak).weak; }
  get gluey() { return this.on && this.gear.on.has('sticky-walls') && this.P.fuel['sticky-walls'] > 0; }
  get mercy() { const s = this.s; return this.on && s.phase === 'go' ? Math.max(0, Math.ceil(RULES.mercy - s.t - (performance.now() / 1000 - this.at))) : 0; }
  read(s) { return readView(s); }
  news(v) { return [v.ph, v.pl, v.it.map(o => o[5] ? [o[0], o[5], o[6]] : o), v.cr]; }
  /* ---------- a new state of things ---------- */
  apply(s) {
    const was = this.s && this.s.n === s.n ? this.s : null, old = was && was.players.get(this.ME); if (this.on && !was) this.leave(); this.s = s; this.at = performance.now() / 1000; const my = s.players.get(this.ME);
    this.streaks = new Map([...s.players].map(([id, p]) => [id, p.streak])); // everybody remembers, so the next host knows them too
    if (!this.on) this.enter(my);
    else if (old && my) {
      if (my.hits > old.hits && my.alive) { this.P.vel.copy(my.knock); this.P.soar = false; this.stun = 0.3; if (my.limp) { this.flop = RULES.limp; this.say('Floppy!'); } this.thud(1, 0.2, 300); this.hands.forEach(h => this.buzz(h, 1, 120)); this.looks.bits.sparks(A.copy(this.P.head).setY(this.P.head.y - 0.2), 8); }
      if (my.menu && !old.menu) { this.thud(0.8, 0.15, 500); this.hands.forEach(h => this.buzz(h, 1, 80)); this.say(this.VR.on ? 'It is yours. X opens it. Hit crates 3 times to find mods' : 'It is yours. X opens it. Hit crates 3 times to find mods, then press 1 to 5 to put one in'); }
      if (!my.alive && old.alive) this.die();
    }
    if (my && this.gear) { if (my.menu) this.gear.owned.add(MENU); else this.gear.owned.delete(MENU); for (const mod of this.carry(my.slots)) { this.thud(0.6); this.say(this.gear.on.has(mod) ? 'Another one makes it stronger!' : 'Slap it in your menu to switch it on'); } }
    if (was && was.phase !== s.phase) { if (s.phase === 'go') { this.say(`Go! Grab a menu and slap it on your other arm. No punching or stealing for ${RULES.mercy} seconds`); this.thud(1, 0.3, 800); } if (s.phase === 'end') this.say(s.winner === this.ME ? 'You win!' : s.winner ? `${this.nameOf(s.winner)} wins!` : s.solo ? 'Practice is over' : 'Nobody is left. A draw!'); }
    if (was) for (const [i, c] of was.crates) { const now = s.crates.get(i); if (!now || now.left < c.left) { this.jolts.set(i, this.at); this.crack(c.p, now ? now.left : 0); this.splinter(c.p, now ? 12 : 30); } }
  }
  splinter(p, n) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, out = V(Math.sin(a), Math.random() * 1.6 - 0.6, Math.cos(a)); this.looks.bits.add(A.copy(out).multiplyScalar(BOX * 1.15).add(p), out.multiplyScalar(1 + Math.random() * 1.5).add(M.set(0, 1.2, 0)), 0.5 + Math.random() * 0.4, 0.02 + Math.random() * 0.03, '#b0865a', '#5d4327', 9.8); } } // from the sides, or the crate would hide them
  enter(my) {
    const { P } = this; this.on = true; this.flop = 0; this.let = [0, 0]; this.sunk = false; this.stun = 0; this.count = 0; this.was = [false, false]; this.pick = [0, 0]; this.shownAt.clear(); this.jolts.clear(); this.map = this.s.map; this.scenes.forEach((g, i) => { g.visible = i === this.map; }); this.dome.material.map = this.skies[this.map]; this.sign.position.copy(CENTRE).y += maps[this.map].sign; this.mild = false;
    this.gear = this.bag();
    this.swap(this.worlds[this.map]); this.group.visible = true; if (my && my.alive) { const at = spot(this.map, my.spot); P.spawn(at.p, at.yaw); } else { this.haunt(); this.say('A match is on. You are a ghost until it ends'); }
  }
  leave() { if (!this.on) return; this.on = false; this.text = ''; this.post.rest = performance.now() / 1000; this.firm.clear(); this.s = this.gear = null; this.sunk = false; this.group.visible = this.sign.visible = false; this.swap(this.land); this.home(); [this.me_, ...[...this.peers.values()].map(a => a.body)].forEach(b => { b.ghost(false); b.roll = null; }); this.flop = 0; this.P.grab = [false, false]; this.speed(1); this.retune(); }
  haunt() { this.P.spawn(V(0, 5, 9).add(CENTRE), 0); this.retune(); }
  die() { for (let i = 0; i < 12; i++) this.looks.bits.flame(this.P.head, A.set(0, 2, 0), 1); this.sunk = false; this.haunt(); this.say(this.VR.on ? 'You are out. Fly with the left stick. Only ghosts can hear you' : 'You are out. Fly with WASD, Space and Shift. Only ghosts can hear you'); }
  fly(way, dt) { // a ghost goes where it looks and touches nothing. One that just fell in waits for the host to say so
    const { P } = this; if (!this.sunk) { P.pos.addScaledVector(way, 7 * dt); P.toWorld(P.headL, A).sub(CENTRE); const k = Math.min(1, 32 / Math.max(1, Math.hypot(A.x, A.z))); M.copy(A); A.set(A.x * k, clamp(A.y, LAVA + 1.5, 30), A.z * k); P.pos.add(A).sub(M); }
    P.vel.set(0, 0, 0); P.avg.set(0, 0, 0); P.toWorld(P.headL, P.head); P.lastHead.copy(P.head); P.lastPos.copy(P.pos); P.hands.forEach((h, i) => h.copy(P.hand(i))); P.touching = [false, false]; P.grounded = false;
  }
  /* ---------- the own hands ---------- */
  holding(i) { if (this.on) for (const [k, o] of this.s.items) if (o.by === this.ME && o.hand === i) return { i: k, ...o }; return null; }
  grip(shut, dt) { // shut: which hands are closed. Returns the ones that are free to do something else with that, like making a platform
    const { P } = this; P.grab = [false, false]; if (!this.on || this.floating || this.flop > 0 || this.s.phase !== 'go') return this.on ? [false, false] : shut;
    return shut.map((is, i) => {
      if (is && !this.was[i]) this.pick[i] = this.VR.on ? 0.3 : 9; else this.pick[i] -= dt; const opened = this.was[i] && !is; this.was[i] = is; const have = this.holding(i); if (!is) this.pick[i] = 0;
      if (have && !is && (opened || !this.gluey) && this.once('d' + i, 0.3)) { this.let[i] = performance.now() / 1000 + 1; const v = this.VR.on ? this.v[i].clone() : V(0, 0.15, -1).applyQuaternion(this.HQ).multiplyScalar(6).add(this.P.vel); this.ask({ e: 'drop', i: have.i, v: v.toArray().map(x => Math.round(x * 100) / 100) }); }
      if (have || !is) return false; const h = this.P.hands[i], far = this.VR.on ? 0.24 : 0.4; let best = null, d = far;
      for (const [k, o] of this.s.items) { if (o.by === this.ME && o.hand === i || o.by && o.by !== this.ME && (this.mercy || handicap(this.streak).honest || (this.s.players.get(o.by) || {}).stuck)) continue; const e = this.place(k, o).distanceTo(h); if (e < d) { d = e; best = k; } }
      if (best !== null) { if (this.pick[i] > 0 && this.once('g' + i, 0.12)) { this.ask({ e: 'grab', i: best, h: i }); this.buzz(this.hands[i], 0.5, 30); } return false; } if (P.holds(i)) { P.grab[i] = true; return false; } P.grab[i] = true; return this.pick[i] < 8; // on a desktop there are other keys for platforms
    });
  }
  touch(dt) { // everything hands do without closing
    const { P } = this; P.hands.forEach((h, i) => { A.subVectors(h, this.old[i]).divideScalar(dt); if (A.length() < 30) this.v[i].lerp(A, 1 - Math.exp(-25 * dt)); this.old[i].copy(h); }); const go = B.subVectors(P.head, this.oldHead).divideScalar(dt).clone(); this.oldHead.copy(P.head);
    if (this.floating || this.flop > 0 || this.s.phase !== 'go') return; const my = this.me(), slots = this.planks.slots();
    P.hands.forEach((h, i) => {
      const have = this.holding(i); if (!have && this.gluey && performance.now() / 1000 > this.let[i]) for (const [k, o] of this.s.items) if (!o.by && this.place(k, o).distanceTo(h) < 0.14 && this.once('g' + i, 0.12)) { this.ask({ e: 'grab', i: k, h: i }); this.buzz(this.hands[i], 0.5, 30); break; } // it sticks by itself
      if (have && this.VR.on) {
        if (have.kind === LOOSE_MENU && !my.menu && seg(h, ...this.me_.arm(1 - i)) < 0.15 && this.once('c', 0.3)) this.ask({ e: 'claim', i: have.i });
        if (have.kind !== LOOSE_MENU && i) { const at = slots.map((s, k) => my.slots[k] === -1 ? distance(s, h, M) : 9), k = at.indexOf(Math.min(...at)); if (at[k] < 0.06 && this.once('s', 0.3)) this.fill(have, k); }
      }
      const fast = A.subVectors(this.v[i], go); if (fast.length() < 1.8) return; const u = fast.clone().normalize();
      for (const [k, c] of this.s.crates) if (this.age(c) > 0 && crateY(this.age(c)) <= BOX && Math.max(Math.abs(h.x - c.p.x), Math.abs(h.y - c.p.y), Math.abs(h.z - c.p.z)) < BOX + 0.16 && this.once('h' + i, 0.3)) { if (k === this.s.first && handicap(my.streak).first) { if (this.once('first', 3)) this.say(`Win streak ${my.streak}: the first crate is not for you`); continue; } this.ask({ e: 'hit', i: k, h: i }); this.buzz(this.hands[i], 0.8, 50); }
      if (!this.mercy) for (const [id, a] of this.peers) { if (this.ghost(id)) continue; const q = a.at.head.p; if (seg(h, q, M.copy(q).setY(q.y - 0.45)) < 0.3 * handicap((this.s.players.get(id) || { streak: 0 }).streak).size && u.dot(M.subVectors(q, P.head).normalize()) > 0 && this.once('p' + i, RULES.every)) { this.ask({ e: 'punch', to: id, h: i }); this.thud(0.7, 0.12, 400); this.buzz(this.hands[i], 1, 70); this.looks.bits.sparks(h, 5); } }
    });
  }
  fill(have, k) { if (handicap(this.streak).bare) { if (this.once('bare', 3)) this.say(`Win streak ${this.streak}: no mods for you`); } else this.ask({ e: 'slot', i: have.i, s: k }); }
  key(code) { // the same without a headset. True if it was for the game
    if (!this.on || this.floating) return false; const my = this.me(), have = [0, 1].map(i => this.holding(i)).filter(Boolean), menu = have.find(o => o.kind === LOOSE_MENU), bar = have.find(o => o.kind !== LOOSE_MENU);
    if (code === 'KeyX' && menu && !my.menu) { this.ask({ e: 'claim', i: menu.i }); return true; }
    const k = /^Digit([1-5])$/.exec(code); if (k && bar) { if (!my.menu) this.say('You need a mod menu first'); else if (my.slots[k[1] - 1] === -1) this.fill(bar, k[1] - 1); else this.say('That slot is full'); return true; } return false;
  }
  /* ---------- every frame ---------- */
  age(c) { return this.s.clock + (performance.now() / 1000 - this.at) - c.born; }
  place(k, o) { // where an item is drawn: in the hand of whoever holds it
    const h = o.by && (o.by === this.ME ? this.hands : (this.peers.get(o.by) || { at: {} }).at.hands); let p = this.shownAt.get(k); if (!p) this.shownAt.set(k, p = o.p.clone()); if (h) p.copy(h[o.hand].p); return p;
  }
  update(dt, t, slaps) {
    const going = this.run(dt, slaps); this.crown(); if (!going) return; const now = performance.now() / 1000; const { P, s } = this, my = this.me(), age = now - this.at; this.touch(dt); this.stun = Math.max(0, this.stun - dt); this.flop = my && my.alive ? Math.max(0, this.flop - dt) : 0; this.speed(this.swift);
    if (my && my.alive && s.phase === 'go' && this.gluey !== my.stuck && this.once('stick', 0.3)) this.ask({ e: 'stick', on: this.gluey });
    for (const [id, p] of s.players) { const a = this.peers.get(id), body = id === this.ME ? this.me_ : a && a.body; if (!body) continue; body.limp = p.limp ? (body.limp || 0) + dt : 0; body.roll = p.limp ? Q().setFromAxisAngle(A.set(p.knock.z, 0, -p.knock.x).normalize(), Math.min(1, body.limp / RULES.limp) * Math.PI * 2) : null; } // head over heels, the way they fly
    // kept in place until GO, and out below the lava
    if (my && my.alive && s.phase === 'count') { const at = spot(s.map, my.spot).p, d = A.subVectors(P.head, at).setY(0), far = d.length(); if (far > 0.5) { d.multiplyScalar(0.5 / far - 1); for (const p of [P.pos, P.head, P.lastHead, P.lastPos, ...P.hands]) p.add(d); P.vel.x = P.vel.z = 0; } }
    if (my && my.alive && P.head.y < CENTRE.y + LAVA + 0.5) { if (s.phase === 'go') { if (!this.sunk) { this.sunk = true; this.thud(1, 0.5, 250); } } else { const at = spot(s.map, my.spot); P.spawn(at.p, at.yaw); } }
    const left = Math.ceil(s.t - age), mercy = this.mercy, name = maps[s.map].name, text = s.phase === 'count' ? `${name}   ${Math.max(1, left)}` : s.phase === 'end' ? s.winner ? `${s.winner === this.ME ? 'You win' : this.nameOf(s.winner) + ' wins'}` : 'Game over' : s.t + age < 2 ? 'GO!' : mercy ? `Mercy ${mercy}` : s.t + age < RULES.mercy + 3 ? 'FIGHT!' : `${[...s.players.values()].filter(p => p.alive).length} alive`;
    this.sign.visible = true; this.label(this.sign, text, 1.1); if (s.phase === 'count' && left !== this.count) { this.count = left; this.thud(0.5, 0.1, 900); this.say(`${name}   ${Math.max(1, left)}`); }
    this.text = mercy ? `Mercy ${mercy}` : s.phase === 'end' || !this.streak ? '' : s.phase === 'count' ? `Win streak ${this.streak}: ${this.streak > 5 && left % 6 === 0 ? `${Math.round(100 - 100 * this.swift)}% slower and weaker` : TOLD[1 + left % Math.min(5, this.streak)]}` : `Streak ${this.streak}`; if (this.mild && !mercy && s.phase === 'go') { this.say('Mercy is over. You can punch and steal now!'); this.thud(1, 0.4, 1100); this.hands.forEach(h => this.buzz(h, 1, 250)); } this.mild = mercy > 0;
    for (const [id, a] of this.peers) a.body.ghost(this.ghost(id)); this.me_.ghost(this.ghost(this.ME));
    this.draw(dt, t);
  }
  slack(i, t) { return A.set((i ? 1 : -1) * 0.2 + Math.sin(t * 9 + i * 2) * 0.15, Math.sin(t * 11 + i) * 0.25 - 0.1, Math.cos(t * 8 + i * 3) * 0.25); } // where a floppy arm hangs, seen from where the hand really is
  crown() { // over everybody who keeps winning, also between two matches
    for (const [id, o] of this.crowns) if (!this.peers.has(id) || !this.streaks.get(id)) { o.removeFromParent(); o.material.map.dispose(); o.material.dispose(); this.crowns.delete(id); }
    for (const [id, a] of this.peers) {
      const n = this.streaks.get(id); if (!n) continue; let o = this.crowns.get(id); if (!o) this.crowns.set(id, o = this.sprite());
      if (o.n !== n) { o.n = n; if (o.material.map) o.material.map.dispose(); const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 128; c.height = 100; g.beginPath(); [[8, 92], [2, 22], [34, 50], [64, 4], [94, 50], [126, 22], [120, 92]].forEach(p => g.lineTo(...p)); g.closePath(); g.fillStyle = '#ffc62e'; g.fill(); g.lineWidth = 5; g.strokeStyle = '#8a5a10'; g.stroke(); g.fillStyle = '#3c2616'; g.font = 'bold 46px system-ui,sans-serif'; g.textAlign = 'center'; g.fillText(n, 64, 84, 100); o.material.map = new T.CanvasTexture(c); o.material.map.colorSpace = T.SRGBColorSpace; o.material.needsUpdate = true; o.scale.set(0.2, 0.156, 1); }
      o.position.copy(a.at.head.p).y += 0.46;
    }
  }
  /* ---------- drawing ---------- */
  build() {
    const g = this.group = new T.Group(), model = this.shop.menu, many = (geo, mat, n) => { const o = new T.InstancedMesh(geo, mat, n); o.frustumCulled = false; o.count = 0; g.add(o); return o; }, sheet = (w, h, paint) => { const c = document.createElement('canvas'), t = new T.CanvasTexture(c); c.width = w; c.height = h; paint(c.getContext('2d')); t.colorSpace = T.SRGBColorSpace; t.magFilter = T.NearestFilter; return t; };
    g.visible = false; this.sc.add(g);
    this.scenes = maps.map(map => {
      const scene = new T.Group(), lots = {}; g.add(scene); for (const o of map.solids) if (o.look !== 'floor') (lots[o.look] ??= []).push(box(...o.half.clone().multiplyScalar(2), o.look).geometry.applyMatrix4(m4.compose(o.p, o.q, o.half.clone().multiplyScalar(2))));
      const corners = r => Array.from({ length: 8 }, (_, i) => new T.Vector2(Math.sin((i + 0.5) * Math.PI / 4), Math.cos((i + 0.5) * Math.PI / 4)).multiplyScalar(r / Math.cos(Math.PI / 8)));
      for (const f of map.floors) { const shape = new T.Shape(corners(f.r)); if (f.hole) shape.holes.push(new T.Path(corners(f.hole))); (lots[f.look] ??= []).push(new T.ExtrudeGeometry(shape, { depth: f.thick, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(f.x, f.y - f.thick, f.z).translate(...CENTRE.toArray())); }
      for (const [x, z] of map.legs) (lots.stone ??= []).push(box(1.6, 9, 1.6, 'stone').geometry.applyMatrix4(m4.compose(V(x, -5.3, z).add(CENTRE), Q(), V(1.6, 9, 1.6)))); // it stands on legs
      for (const [look, list] of Object.entries(lots)) { const mat = LOOKS[look].clone(); mat.fog = false; mat.color.set(map.tint); scene.add(new T.Mesh(merge(list), mat)); } return scene;
    });
    const lava = this.lava = sheet(64, 64, c => { c.fillStyle = '#d83a0a'; c.fillRect(0, 0, 64, 64); for (let i = 0; i < 260; i++) { c.fillStyle = ['#ff7a1a', '#ffb52e', '#a81f06', '#7a1404', '#ff5a10'][i % 5]; c.fillRect(Math.random() * 64 | 0, Math.random() * 64 | 0, 2 + Math.random() * 9 | 0, 1 + Math.random() * 3 | 0); } }); lava.wrapS = lava.wrapT = T.RepeatWrapping; lava.repeat.set(26, 26);
    const pool = new T.Mesh(new T.CircleGeometry(130, 24).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: lava, fog: false })); pool.position.copy(CENTRE).y += LAVA; g.add(pool);
    this.skies = maps.map(({ sky }) => sheet(1, 64, c => { const k = c.createLinearGradient(0, 0, 0, 64); k.addColorStop(0, sky[0]); k.addColorStop(0.36, sky[1]); k.addColorStop(0.5, sky[2]); k.addColorStop(1, sky[2]); c.fillStyle = k; c.fillRect(0, 0, 1, 64); }));
    const dome = this.dome = new T.Mesh(new T.SphereGeometry(132, 16, 10), new T.MeshBasicMaterial({ map: this.skies[0], side: T.BackSide, fog: false, depthWrite: false })); dome.position.copy(CENTRE); dome.renderOrder = -1; g.add(dome);
    const plank = (w, h, d, x, y, z, c) => ink(new T.BoxGeometry(w, h, d).translate(x, y, z), c), s = BOX * 2, e = BOX - 0.04;
    this.crates = many(merge([plank(s - 0.04, s - 0.04, s - 0.04, 0, 0, 0, '#8d673c'), ...[-1, 1].flatMap(a => [-1, 1].flatMap(b => [plank(s, 0.09, 0.09, 0, a * e, b * e, '#b0865a'), plank(0.09, s, 0.09, a * e, 0, b * e, '#a67c4c'), plank(0.09, 0.09, s, a * e, b * e, 0, '#b0865a')])), ...[-1, 1].map(a => plank(0.1, s * 1.15, 0.02, 0, 0, a * (BOX - 0.01), '#c9a24a').rotateZ(0.75))]), INK, RULES.crates);
    const strings = Array.from({ length: 6 }, (_, i) => { const a = i / 6 * Math.PI * 2, from = V(Math.sin(a) * 0.3, BOX, Math.cos(a) * 0.3), to = V(Math.sin(a) * 1.2, 1.9, Math.cos(a) * 1.2), d = to.clone().sub(from); return ink(new T.CylinderGeometry(0.008, 0.008, d.length(), 3).applyQuaternion(Q().setFromUnitVectors(UP, d.clone().normalize())).translate(...from.lerp(to, 0.5).toArray()), '#e9e4d4'); });
    const cloth = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: T.DoubleSide, fog: false }); this.chutes = many(merge([...Array.from({ length: 8 }, (_, i) => ink(new T.SphereGeometry(1.25, 1, 4, i * Math.PI / 4, Math.PI / 4, 0, Math.PI / 2).scale(1, 0.7, 1).translate(0, 1.88, 0), i % 2 ? '#f1ead9' : '#e8523f')), ...strings]), cloth, RULES.crates);
    this.loose = new Map([[LOOSE_MENU, [many(merge([-1, 0, 1].map(y => box(0.44, 0.13, 0.03, 'wood').geometry.scale(0.44, 0.13, 0.03).translate(0, y * 0.135, 0))), LOOKS.wood, 32), many(merge([0, Math.PI].map(a => model.title.clone().translate(0, 0.135, 0.016).rotateY(a))), model.ink, 32)]], ...model.bars.map((geo, i) => [i, [many(geo, model.ink, 32)]])]);
    this.sign = this.sprite(); this.sign.visible = false;
  }
  draw(dt, t) {
    const { s, P } = this, put = (o, p, q, k) => { if (o.count < o.instanceMatrix.count) o.setMatrixAt(o.count++, m4.compose(p, q, k)); }, q = Q(), all = [this.crates, this.chutes, ...[...this.loose.values()].flat()]; for (const o of all) o.count = 0;
    this.lava.offset.set(Math.sin(t * 0.11) * 0.4, t * 0.012); const solids = [];
    for (const [k, c] of s.crates) {
      const age = this.age(c), y = crateY(age), down = y <= BOX, late = age - (RULES.sky - BOX) / RULES.fall, p = c.p.clone().setY(CENTRE.y + y); const hit = performance.now() / 1000 - (this.jolts.get(k) ?? -9), jolt = Math.max(0, 1 - hit / 0.4) ** 2, squash = 0.3 * jolt * Math.cos(hit * 30), rock = 0.12 * jolt * Math.sin(hit * 45); q.setFromEuler(new T.Euler(down ? rock : Math.sin(age * 1.7) * 0.1, c.p.x, down ? rock : Math.cos(age * 1.3) * 0.1)); put(this.crates, A.copy(p).setY(p.y - BOX * squash), q, M.set(1 + squash / 2, 1 - squash, 1 + squash / 2)); // a hit squashes it, and it rocks
      if (late < 0.6) put(this.chutes, p, q, M.set(1, down ? 1 - late / 0.6 : 1, 1)); // the chute falls in
      if (down) { const o = Object.assign(solid(p, V(BOX, BOX, BOX), Q().setFromAxisAngle(UP, c.p.x)), { crate: true, age: 0 }); if (distance(o, P.head, M) > 0.2 && distance(o, A.copy(P.head).setY(P.head.y - TUNE.bodyDrop), M) > 0.2) this.firm.add(k); if (this.firm.has(k)) solids.push(o); } // never turns solid around somebody
    }
    P.world.extra = P.world.extra.filter(o => !o.crate).concat(solids);
    for (const [k, o] of s.items) { const p = this.place(k, o), held = !!o.by; if (!held) p.lerp(o.p, 1 - Math.exp(-15 * dt)); q.setFromAxisAngle(UP, held ? 0 : t * 1.2 + k); if (held) { const h = o.by === this.ME ? this.hands[o.hand] : (this.peers.get(o.by) || { at: { hands: this.hands } }).at.hands[o.hand]; q.copy(h.q); } A.copy(p); if (!held) A.y += 0.13 + Math.sin(t * 2 + k) * 0.03; else A.add(M.set(0, 0.05, -0.08).applyQuaternion(q)); for (const o2 of this.loose.get(o.kind)) put(o2, A, q, M.setScalar(held ? 0.5 : o.kind === LOOSE_MENU ? 0.75 : 0.7)); }
    for (const k of this.shownAt.keys()) if (!s.items.has(k)) this.shownAt.delete(k); for (const o of all) { o.visible = o.count > 0; o.instanceMatrix.needsUpdate = true; }
    if (Math.random() < 6 * dt) { const a = Math.random() * 6.28, r = 15 + Math.random() * 12; this.looks.bits.add(V(Math.sin(a) * r, LAVA, Math.cos(a) * r).add(CENTRE), V(0, 2 + Math.random() * 3, 0), 1.6, 0.12, '#ffd24a', '#a81f06', 3); } // sparks out of the lava
  }
}
