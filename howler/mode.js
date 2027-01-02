/* What the game modes share: the sign that starts them, and one host that decides while everybody else asks and listens. See catch.js and tag.js. */
import * as T from '../cubes/three.module.min.js';
import { TUNE, World, box as solid, distance } from './loco.js?v=34';
import { INK, ink, merge, slapped, MODS } from './hats.js?v=6';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), M = V(), clock = () => performance.now() / 1000;
const TELL = 0.1, LOST = 6, REST = 10, ASLEEP = 6; // seconds: between two snapshots, without news before a match is given up, between two matches, and without a sign of life before somebody is not playing

class Sign { // a board on a post that has to be slapped twice
  constructor({ forest, thud, buzz, hands }, at, turn, title, colour, busy, go) {
    Object.assign(this, { thud, buzz, hands, title, colour, busy, go, held: [-1, -1], asked: -9, rest: -99 });
    const face = this.face = document.createElement('canvas'); face.width = 416; face.height = 240; this.map = new T.CanvasTexture(face); this.map.colorSpace = T.SRGBColorSpace;
    const q = new T.Quaternion().setFromAxisAngle(V(0, 1, 0), turn).multiply(new T.Quaternion().setFromAxisAngle(V(1, 0, 0), -0.25)), post = new T.Group(), pole = new T.Mesh(ink(new T.CylinderGeometry(0.045, 0.06, 0.62, 8), '#7a5a3d'), INK);
    post.add(new T.Mesh(merge([ink(new T.BoxGeometry(0.56, 0.34, 0.05), '#2a2f31')]), INK), new T.Mesh(new T.PlaneGeometry(0.52, 0.3).translate(0, 0, 0.026), new T.MeshBasicMaterial({ map: this.map })));
    post.position.copy(at); post.quaternion.copy(q); pole.position.copy(at).setY(0.31); forest.add(post, pole); this.button = solid(at.clone(), V(0.28, 0.17, 0.03), q);
  }
  press() {
    const t = clock(); if (this.busy()) return; this.thud(0.5); this.hands.forEach(h => this.buzz(h, 0.6, 50)); if (t - this.rest < REST) return;
    if (t - this.asked > 5) { this.asked = t; return; } if (t - this.asked < 1) return; this.asked = -9; this.go();
  }
  click(from, way) { const hit = !this.busy() && new World([this.button]).cast(from, 0, way, 2.5); if (!hit || distance(this.button, hit.point, M) > 0.01) return false; this.press(); return true; }
  update(now, slaps) {
    if (this.busy()) return; if (slaps) slaps.forEach((p, i) => { if (slapped(this.held, i, [distance(this.button, p, M)]) === 0) this.press(); });
    const wait = Math.ceil(REST - (now - this.rest)), says = wait > 0 ? `WAIT ${wait}` : now - this.asked < 5 ? 'EVERYONE PLAYS! SURE?' : 'SLAP TO START'; if (says === this.says) return; this.says = says;
    const g = this.face.getContext('2d'), line = (t, y, size, c) => { g.font = `bold ${size}px system-ui,sans-serif`; g.fillStyle = c; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 208, y, 380); }; g.fillStyle = '#17201c'; g.fillRect(0, 0, 416, 240); this.title.forEach((t, i) => line(t, 48 + i * 56, 56, this.colour)); g.fillStyle = says[0] === 'E' ? '#d42a22' : says[0] === 'W' ? '#59656b' : '#2c8a3d'; g.fillRect(16, 146, 384, 78); line(says, 187, 38, '#ffffff'); this.map.needsUpdate = true;
  }
}

// A mode has: kind, make() the rules for a new match, read() what the host said, apply() it, leave(), and news() the part of it that has to be told at once
export class Mode {
  constructor(host, at, turn, title, colour) { // host: what it needs of the game, see index.html
    Object.assign(this, host, { on: false, match: null, s: null, room: null, gear: null, heard: 0, told: 0, last: '', sent: {} });
    this.land = this.P.world; this.jump = [TUNE.jumpMul, TUNE.maxJump];
    this.post = new Sign(host, at, turn, title, colour, () => this.busy || this.other.busy, () => { if (this.master) this.begin(); else { this.room.ask({ g: this.kind, e: 'start' }); this.hoping = clock() + 3; } });
  }
  // mods that are only for this match, like a Wallet: their own things wait
  bag() { const owned = new Set(), on = new Set(); return { owned, on, slots: Array(5).fill(-1), flip: mod => { if (!owned.has(mod)) return false; if (!on.delete(mod)) on.add(mod); return true; } }; }
  carry(slots) { // what is in the places of the menu now. Returns the mods there are more of than before
    const { gear } = this, many = (list, i) => list.filter(s => s === i).length, got = MODS.filter((_, i) => many(slots, i) > many(gear.slots, i)); gear.slots = slots;
    MODS.forEach((mod, i) => { if (slots.includes(i)) gear.owned.add(mod); else { gear.owned.delete(mod); gear.on.delete(mod); } }); return got;
  }
  swap(world) { const { P, planks } = this; P.world.extra = []; P.slabs = []; P.world = world; world.extra = []; P.fuel = { ...TUNE.fuel }; planks.open = false; planks.p = 0; this.retune(); }
  speed(k) { TUNE.jumpMul = this.jump[0] * k; TUNE.maxJump = this.jump[1] * k; } // how far a push throws the body
  get busy() { return this.on || !!this.match; }
  me() { return this.s && this.s.players.get(this.ME); }
  get master() { const r = this.net(); return !r || !r.connected() || r.hosting(); } // alone, or the host of the room
  // a headset on a table, a hidden tab or a lost connection stays in the room for a while, but is nobody to play with: a match against only those was won at once
  bodies() { const all = new Map([[this.ME, { head: this.P.head, hands: this.P.hands }]]), t = clock(); for (const [id, a] of this.peers) if (t - (this.awake.get(id) ?? -99) < ASLEEP) all.set(id, { head: a.to.head.p, hands: a.to.hands.map(h => h.p) }); return all; }
  once(key, gap) { const t = clock(); if (t - (this.sent[key] ?? -9) < gap) return false; this.sent[key] = t; return true; }
  ask(e) { if (this.match) this.match.act(this.ME, e, this.bodies()); else if (this.room) this.room.ask({ g: this.kind, ...e }); }
  hear(id, e) { if (e.e === 'start') this.begin(); else if (this.match) this.match.act(id, e, this.bodies()); }
  begin() { if (this.busy || this.other.busy || !this.master || clock() - this.post.rest < REST) return; this.match = this.make(Math.floor(Math.random() * 1e9)); this.matchRoom = this.net(); this.last = ''; }
  listen(s) { if (this.match) return; this.heard = clock(); if (s === null) { if (this.on) this.leave(); return; } const v = this.read(s); if (v) this.apply(v); }
  run(dt, slaps) { // false if there is nothing going on
    const now = clock(), room = this.net(); if (room !== this.room) { if (this.on && !this.match) this.leave(); this.room = room; } this.post.update(now, slaps);
    if (this.busy) this.hoping = 0; else if (this.hoping && now > this.hoping) { this.hoping = 0; this.say('The host of this room is asleep or not ready. Try again, or another room'); }
    if (this.match) {
      if (!this.master || this.matchRoom !== room) { this.match = null; this.leave(); return false; } // somebody else is the host now
      this.match.tick(dt, this.bodies());
      if (this.match.over) { this.match = null; if (room) room.tell(null); this.leave(); return false; }
      if (now - this.told > TELL) { const v = this.match.view(), news = JSON.stringify(this.news(v)); if (news !== this.last || now - this.told > 1) { this.last = news; this.told = now; if (room) room.tell(v); this.apply(this.read(v)); } }
    } else if (this.on) { if (!room || !room.connected() || now - this.heard > LOST) { this.leave(); this.say('The host left, so the match is over'); return false; } }
    return this.on;
  }
}
