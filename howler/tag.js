/* Infection: one howler is infected, and whoever gets slapped by one is infected too. Round has the rules and runs on the host of the room, which checks
   everything against where it sees people. Tag is what the player sees of it, in the normal forest. */
import * as T from '../cubes/three.module.min.js';
import { Player, capsule } from './loco.js?v=32';
import { shapes, PIT, SPAWN } from './forest.js?v=32';
import { Land, where } from './shop.js?v=32';
import { Mode } from './mode.js?v=32';
import { isId, int, rows, seg, SPOTS } from './match.js?v=32';
import { MENU, MODS } from './hats.js?v=6';
import { Armory, Room, seat } from './armory.js?v=32';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V(0, 1, 0), A = V(), B = V(), near = (dt, k) => 1 - Math.exp(-k * dt);
const AT = V(-0.2, 0.74, 2.5); shapes.push(Object.assign(capsule(V(-0.2, 0, 2.5), V(-0.2, 0.5, 2.5), 0.05), { look: 'post' }));

/* ---------- the rules ---------- */
export const TAG = { arm: 20, mods: 3, long: 180, lead: 8, frozen: 3, shelter: 20, end: 6, reach: 1.3, swift: 1.2 }, BOT = 'practicebot'; // seconds (arm: to choose mods), how many mods, metres, and how much faster the infected are
export class Round {
  constructor(ids, id = 1, rnd = Math.random) {
    Object.assign(this, { id, rnd, phase: 'arm', t: TAG.arm, clock: 0, over: false, win: [], players: new Map(), solo: ids.includes(BOT) });
    for (const p of ids.slice(0, SPOTS)) this.join(p, false);
  }
  join(id, red) { this.players.set(id, { mods: [], in: red || id === BOT, red, free: red ? this.clock + TAG.frozen : 0, shelter: TAG.shelter }); }
  left() { return [...this.players].filter(([, p]) => !p.red).map(([id]) => id); }
  pick(wait) { // somebody has to be it
    const all = [...this.players.values()].filter(p => !p.red); if (!all.length) return; Object.assign(all[Math.floor(this.rnd() * all.length)], { red: true, free: this.clock + wait });
    this.goal = this.left().length > 1 ? 1 : 0; // the last one wins, but with two players that would be at once: then it is about not being caught at all
  }
  finish(win) { this.phase = 'end'; this.t = TAG.end; this.win = win; }
  tick(dt, bodies) { // bodies: id -> { head, hands }, where the host sees everybody in the room
    this.clock += dt; if (this.phase === 'end') { this.over = (this.t -= dt) <= 0; return; } const arming = this.phase === 'arm'; this.t += arming ? -dt : dt;
    for (const id of bodies.keys()) if (!this.players.has(id) && this.players.size < SPOTS) { if (this.solo) { this.over = true; return; } this.join(id, !arming); } // who comes late is infected and has no mods, so leaving and coming back never helps. Practice just stops
    for (const id of this.players.keys()) if (!bodies.has(id)) this.players.delete(id);
    if (arming) { // everybody is in the armory, or already out there and waiting. It starts when all of them are in
      const all = [...this.players.values()]; if (all.length < 2) { this.over = true; return; } if (this.t > 0 && !all.every(p => p.in)) return;
      all.forEach(p => { p.in = true; }); this.phase = 'go'; this.t = 0; return this.pick(TAG.lead);
    }
    for (const [id, p] of this.players) if (!p.red && where(bodies.get(id).head).shop) p.shelter = Math.max(0, p.shelter - dt);
    const left = this.left(); if (left.length <= this.goal || this.t >= TAG.long) return this.finish(left);
    if ([...this.players.values()].some(p => p.red)) return; if (left.length === 1) this.finish(left); else this.pick(TAG.frozen); // the only infected one is gone
  }
  act(id, m, bodies) { // somebody says they slapped somebody. True if that counts
    const p = this.players.get(id); if (!p || !m || typeof m !== 'object') return false;
    if (this.phase === 'arm') { if (p.in) return false; if (m.e === 'in') return p.in = true; if (m.e !== 'pick' || !int(m.k, 0, MODS.length - 1) || p.mods.length >= TAG.mods) return false; p.mods.push(m.k); return true; }
    if (this.phase !== 'go' || m.e !== 'tag') return false;
    const q = this.players.get(m.to), b = bodies.get(m.to), mine = bodies.get(id); if (!p.red || this.clock < p.free || !q || q.red || !b || !mine || q.shelter > 0 && where(b.head).shop) return false;
    if (mine.hands[m.h === 1 ? 1 : 0].distanceTo(A.copy(b.head).setY(b.head.y - 0.2)) > TAG.reach) return false; q.red = true; q.free = this.clock + TAG.frozen; return true;
  }
  view() { const c = x => Math.round(x * 100); return { g: 'tag', n: this.id, ph: this.phase, t: c(this.t), ck: c(this.clock), win: this.win, solo: +this.solo, pl: [...this.players].map(([id, p]) => [id, +p.red, c(p.free), Math.ceil(p.shelter), p.mods, +p.in]) }; }
}
export function readRound(m) { // what the host said, or null if any of it makes no sense
  if (!m || typeof m !== 'object' || !int(m.n, 0, 1e9) || !['arm', 'go', 'end'].includes(m.ph) || !int(m.t, -1e3, 1e6) || !int(m.ck, 0, 1e6) || !Array.isArray(m.win) || m.win.length > SPOTS || !m.win.every(isId)) return null;
  if (!rows(m.pl, SPOTS, r => r.length === 6 && rows([r[4]], 1, k => k.length <= TAG.mods && k.every(i => int(i, 0, MODS.length - 1))) && int(r[5], 0, 1) && isId(r[0]) && int(r[1], 0, 1) && int(r[2], 0, 1e6) && int(r[3], 0, TAG.shelter))) return null;
  return { n: m.n, phase: m.ph, t: m.t / 100, clock: m.ck / 100, win: m.win, solo: m.solo === 1, players: new Map(m.pl.map(([id, red, free, shelter, mods, in_]) => [id, { mods, in: !!in_, red: !!red, free: free / 100, shelter }])) };
}

/* ---------- what the practice bot does: away from or towards somebody, round whatever is in the way ---------- */
export class Runner {
  constructor() { this.P = new Player(new Land(PIT)); this.P.headL.set(0, 1, 0); this.P.handL.forEach(h => h.copy(this.P.headL)); this.P.spawn(V(-3, 1.2, -3), 0); this.way = V(); this.think = this.stuck = 0; }
  step(dt, foe, chase, still) {
    const P = this.P, to = B.subVectors(foe, P.head).setY(0), far = to.length(); to.normalize(); if ((this.think -= dt) <= 0) {
      this.think = 0.2; let best = -99; const was = this.way.clone();
      for (let k = 0; k < 16; k++) { const d = V(0, 0, 1).applyAxisAngle(UP, k * Math.PI / 8), hit = P.world.cast(P.head, 0.16, d, 3), end = P.head.clone().addScaledVector(d, 3), out = Math.hypot(end.x, end.z), bad = P.world.open(end) || P.world.open(A.copy(P.head).addScaledVector(d, 1.5)) || where(end).shop, score = (hit ? hit.distance / 3 : 1) * 1.5 + d.dot(to) * (chase ? 1.5 : -1.2) + d.dot(was) * 0.3 - Math.max(0, out - 32) * 0.5 - (bad ? 4 : 0); if (score > best) { best = score; this.way.copy(d); } }
    }
    const pace = still || (chase ? far < 0.5 : far > 14) ? 0 : 3.1, k = near(dt, P.grounded ? 12 : 2); P.vel.x += (this.way.x * pace - P.vel.x) * k; P.vel.z += (this.way.z * pace - P.vel.z) * k; const x = P.head.x, z = P.head.z; P.step(dt);
    this.stuck = pace && Math.hypot(P.head.x - x, P.head.z - z) < pace * dt * 0.4 ? this.stuck + dt : 0; if (this.stuck > 0.3 && P.grounded) P.vel.y = 4.5; if (!Number.isFinite(P.head.length()) || P.head.y < -1) P.spawn(SPAWN, 0);
    this.pace = pace; this.far = far; return P.head;
  }
}

/* ---------- what the player sees ---------- */
export class Tag extends Mode {
  kind = 'tag';
  constructor(host) { super(host, AT, 0, ['INFECTION', 'TAG'], '#ff5a3c'); this.bot = null; this.text = ''; this.away = false; this.from = V(); this.cabin = new Room(); this.armory = new Armory(host); } // away: in the armory
  make(n) { if (!this.peers.size) this.hire(); return new Round([...this.bodies().keys()], n); }
  read(s) { return readRound(s); }
  news(v) { return [v.ph, v.pl]; }
  bodies() { const all = super.bodies(); if (this.bot) { const { head, hands } = this.bot.at; all.set(BOT, { head: head.p, hands: hands.map(h => h.p) }); } return all; }
  others() { return this.bot ? [...this.peers, [BOT, this.bot]] : [...this.peers]; }
  name(id) { return id === BOT ? 'The bot' : this.nameOf(id); }
  red(id) { const p = this.on && this.s.players.get(id); return !!p && p.red; }
  clock() { return this.s.clock + performance.now() / 1000 - this.at; }
  get swift() { return this.red(this.ME) ? TAG.swift : 1; }
  get frozen() { const p = this.on && this.s.phase === 'go' && this.me(); return !!p && p.red && this.clock() < p.free; }
  apply(s) {
    const was = this.s && this.s.n === s.n ? this.s : null; if (this.on && !was) this.leave(); this.s = s; this.at = performance.now() / 1000; const my = s.players.get(this.ME);
    if (!this.on) {
      this.on = true; this.gear = this.bag(); this.gear.owned.add(MENU); this.planks.open = false; // only what is chosen in the armory, and everybody's own things wait
      if (my && s.phase === 'arm' && !my.in) { const at = seat([...s.players.keys()].indexOf(this.ME)); this.away = true; this.from.copy(this.P.head); this.swap(this.cabin); this.P.spawn(at.p, at.yaw); this.armory.group.visible = true; this.say(`Pick ${TAG.mods} mods, they are free. Then slap the green button`); this.thud(0.8, 0.3, 700); }
    }
    if (my) for (const mod of this.carry([...my.mods, ...Array(5 - my.mods.length).fill(-1)])) { this.gear.on.add(mod); this.thud(0.6); }
    if (this.away && !(my && s.phase === 'arm' && !my.in)) { this.back(); if (s.phase === 'arm') this.say('You are in. It starts when everybody is'); }
    if (s.phase !== 'arm' && (!was || was.phase === 'arm')) {
      const it = [...s.players].find(([, p]) => p.red); if (s.phase === 'go') this.say(my && my.red ? `You are infected! Slap somebody in ${Math.max(1, Math.ceil(my.free - s.clock))} seconds` : it ? `Run! ${this.name(it[0])} is infected` : 'Run!'); this.thud(1, 0.3, 300);
    } else if (was && s.phase !== 'arm') for (const [id, p] of s.players) {
      const old = was.players.get(id); if (!p.red || old && old.red) continue; const at = id === this.ME ? this.P.head : (this.others().find(([k]) => k === id) || [0, { at: { head: { p: this.P.head } } }])[1].at.head.p; for (let i = 0; i < 10; i++) this.looks.bits.flame(at, A.set(0, 1.5, 0), 1);
      if (id === this.ME) { this.say('You are infected! Frozen for 3 seconds, then slap the others'); this.thud(1, 0.3, 250); this.hands.forEach(h => this.buzz(h, 1, 200)); } else { this.say(`${this.name(id)} is infected`); this.thud(0.5, 0.15, 350); }
    }
    if (s.phase === 'end' && (!was || was.phase !== 'end')) { const mine = s.win.includes(this.ME), names = s.win.map(id => this.name(id)); this.say(mine ? names.length > 1 ? 'Time is up. You got away!' : 'You win!' : !names.length ? 'Everybody is infected!' : names.length > 2 ? `Time is up. ${names.length} got away` : `${names.join(' and ')} ${names.length > 1 ? 'win' : 'wins'}!`); this.thud(0.8, 0.3, 700); }
  }
  leave() {
    if (!this.on && !this.bot) return; if (this.away) { this.back(); this.say('Nobody is left to play with'); } this.on = false; this.post.rest = performance.now() / 1000; this.s = this.gear = null; this.text = ''; if (this.bot) { this.bot.body.dispose(); this.bot.tag.removeFromParent(); this.bot = null; }
    this.peers.forEach(a => a.body.infect(false)); this.me_.infect(false); this.speed(1);
  }
  back() { this.away = false; this.armory.group.visible = false; this.swap(this.land); this.P.spawn(this.from, this.P.yaw); } // to where they were when it began
  press(k) { const my = this.me(); if (!this.away || !my) return; this.thud(0.6, 0.1, 900); this.hands.forEach(h => this.buzz(h, 0.6, 50)); if (k === MODS.length) this.ask({ e: 'in' }); else if (my.mods.length < TAG.mods) this.ask({ e: 'pick', k }); else this.say('That was your last one. Slap the green button'); }
  click(from, way) { const k = this.away ? this.armory.aim(from, way) : -1; if (k >= 0) this.press(k); return k >= 0; }
  hire() { const hand = () => ({ p: V(), q: new T.Quaternion(), curl: [0.4, 0.5, 0.5] }); this.bot = { run: new Runner(), body: new this.Howler(this.sc), tag: this.sprite(), at: { head: { p: V(-3, 1.2, -3) }, hands: [hand(), hand()] }, beat: 0 }; this.label(this.bot.tag, 'Bot', 0.09); }
  drive(dt) { // the bot, on this computer only: there is nobody else to see it
    const b = this.bot, foe = this.P.head, it = this.match.players.get(BOT), chase = it.red, r = b.run, eye = r.step(dt, foe, chase, this.match.phase !== 'go' || chase && this.match.clock < it.free), yaw = new T.Quaternion().setFromAxisAngle(UP, Math.atan2(-r.way.x, -r.way.z));
    b.at.head.p.copy(eye); b.beat += r.pace * dt * 5; const reach = chase && r.far < 1.2;
    b.at.hands.forEach((h, i) => { const s = i ? 1 : -1, step = b.beat + i * Math.PI; if (reach) A.subVectors(foe, eye).clampLength(0, 0.6).add(eye).y -= 0.1; else A.set(s * 0.25, -0.43 + Math.max(0, Math.cos(step)) * 0.12, -0.14 - Math.sin(step) * 0.26).applyQuaternion(yaw).add(eye); h.p.lerp(A, h.p.distanceTo(eye) > 2 ? 1 : near(dt, 20)); h.q.copy(yaw).multiply(new T.Quaternion().setFromAxisAngle(V(1, 0, 0), -0.9)); });
    b.body.pose(eye, yaw, b.at.hands, 0, dt); b.tag.position.copy(eye).y += 0.34; if (chase && eye.distanceTo(foe) < 0.8) this.match.act(BOT, { e: 'tag', to: this.ME, h: 0 }, this.bodies());
  }
  freeze(dt) { // the hands hold nothing and the feet stand still
    const { P } = this, arms = P.handL.map(h => h.clone()); P.resetHands(); P.handL.forEach((h, i) => h.copy(P.headL).add(A.set(i ? 0.15 : -0.15, -0.1, -0.1))); P.vel.set(0, Math.min(0, P.vel.y), 0); P.step(dt);
    P.handL.forEach((h, i) => h.copy(arms[i])); P.resetHands();
  }
  update(dt, slaps) {
    if (!this.run(dt, slaps)) return; const { P, s } = this, my = this.me(), red = this.red(this.ME); if (this.bot && this.match) this.drive(dt);
    for (const [id, a] of this.others()) a.body.infect(this.red(id)); this.me_.infect(red); this.speed(this.swift);
    if (s.phase === 'arm') {
      const left = Math.max(0, Math.ceil(s.t - performance.now() / 1000 + this.at)); this.text = !my ? '' : this.away ? `${my.mods.length} of ${TAG.mods} mods   ${left}s` : `Waiting for the others   ${left}s`;
      if (this.away) { this.armory.update(`PICK ${TAG.mods} MODS    ${my.mods.length}/${TAG.mods}    ${left}`, my.mods); if (slaps) this.armory.slap(slaps).forEach(k => this.press(k)); } return;
    }
    if (red && s.phase === 'go' && !this.frozen) for (const [id, a] of this.others()) {
      const q = s.players.get(id), at = a.at.head.p; if (!q || q.red) continue; const foot = B.copy(at).setY(at.y - 0.45), hand = P.hands.findIndex(h => seg(h, at, foot) < 0.28 || seg(A.copy(h).lerp(P.head, 0.45), at, foot) < 0.2); /* a forearm counts too, when somebody is closer than an arm's length */ if (hand < 0) continue;
      if (q.shelter > 0 && where(at).shop) { if (this.once('safe', 3)) this.say(`Safe in the shop for ${q.shelter} more seconds`); } else if (this.once('tag', 0.15)) { this.ask({ e: 'tag', to: id, h: hand }); this.thud(0.7, 0.12, 400); this.buzz(this.hands[hand], 1, 70); }
    }
    const gone = performance.now() / 1000 - this.at, left = Math.max(0, Math.ceil(TAG.long - s.t - gone)), safe = [...s.players.values()].filter(p => !p.red).length;
    this.text = s.phase === 'end' || !my ? '' : `${this.frozen ? `Frozen ${Math.ceil(my.free - this.clock())}` : red ? 'Infected' : where(P.head).shop ? my.shelter ? `Safe ${my.shelter}s` : 'Not safe here' : 'Run'}   ${safe} left   ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  }
}
