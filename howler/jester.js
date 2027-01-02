/* The Trickster's powers. He can only ask: every game checks his signature (key.js) and then, for itself, whether what he did could have happened to its own player.
   Nothing works during a game mode or on somebody in the shop, and everybody gets their normal self back when it is over, when he leaves or when a mode starts. */
import * as T from '../cubes/three.module.min.js';
import { distance } from './loco.js?v=32';
import { where } from './shop.js?v=32';
import { inDen, area } from './den.js?v=32';
import { MODS, slapped } from './hats.js?v=6';
import { Gate, unlock, sign } from './key.js?v=1';
import { HAMMA, CARR, INSTANT, GLONG, TUNNEL, BOO, WAIT, LAST, WEARS, NOTHING, readState, readEvent, counts, knock, tall, free, Drive, painting, otherSide } from './jester-rules.js?v=32';
import { Costume, flickers, spring, part, EYE, SEATS, MORPH, THREE_COLOURS } from './jester-look.js?v=2';
import { JesterMenu } from './jester-menu.js?v=32';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Q = () => new T.Quaternion(), UP = V(0, 1, 0), A = V(), B = V(), M = V(), { clamp } = T.MathUtils, near = (dt, k) => 1 - Math.exp(-k * dt), clock = () => performance.now() / 1000;

const FAST = 5, FLICKER = 0.9, STALE = 7; // from what speed the car knocks somebody away, how long he flickers, and after how many silent seconds he is not believed any more
/* ---------- him, and what he does to others ---------- */
export class Jester {
  constructor(host, admins) { // host: see index.html
    Object.assign(this, host, { admins, gate: new Gate(admins), role: '', key: null, status: '', tool: 0, freed: new Set(), known: new Map(), events: [], n: Date.now(), count: 0, packet: null, signed: -9, said: '', cool: {}, flat: -1, seat: null, car: null, tunnel: null, leap: null, boo: null, stun: 0, swing: -1, held: [0, -1], text: '', speed: V(), tip: V(), inside: 0 });
    let saved; try { saved = JSON.parse(this.store('howler-jester')); } catch (e) { } this.has = new Set(Array.isArray(saved) ? saved.filter(k => [...WEARS, 'panel'].includes(k)) : []);
    this.menu = new JesterMenu(this.sc, kind => this.jingle(kind)); this.suit = new Costume(this.sc, this.looks.bits); this.mark = this.sprite(true); this.mark.visible = false; this.label(this.mark, '\u25bc', 0.14);
  }
  /* ---------- the code ---------- */
  get jester() { return this.role === 'jester'; }
  get blocked() { return this.busy(); }
  wears(k) { return this.jester && this.has.has(k); }
  async enter(code) { // from the shop's computer
    if (this.trying) return; this.trying = true; this.status = 'CHECKING'; const roles = Object.keys(this.admins).filter(r => this.admins[r]); let role = '';
    for (const r of roles) { const key = await unlock(code, this.admins[r]); if (key) { this.stop(); role = this.role = r; this.key = key; break; } }
    this.trying = false; this.status = role ? 'IT IS OPEN' : roles.length ? 'WRONG CODE' : 'NO CODES YET'; if (!role) return; const W = this.den; W.open_ = true; W.jester = this.jester; this.signed = -9; this.say('Something creaks next to the settings'); this.thud(0.9, 0.5, 500);
  }
  /* ---------- telling the others ---------- */
  state() { const on = !this.blocked; return { l: this.jester ? WEARS.reduce((s, k, i) => s | (this.has.has(k) ? 1 << i : 0), 0) : 0, t: on ? this.tool : 0, f: +(on && !!this.leap), u: on && this.tunnel ? this.tunnel.map(o => [...o.p, ...o.n].map(x => Math.round(x * 1000) / 1000)) : null }; }
  tell(k, more) { this.events.push({ i: ++this.count, k, at: clock(), ...more }); this.signed = -9; }
  pack(peers) { // what goes to everybody, signed again when something changes and every 2 seconds
    const room = this.room(); if (!this.key || !room) return null; const t = clock(); this.events = this.events.filter(e => t - e.at < 1.5).slice(-4);
    const w = Object.fromEntries(peers.filter(o => !o.sameTab && typeof o.presence.q === 'string' && /^[\w-]{12}$/.test(o.presence.q)).map(o => [o.peer, o.presence.q])), body = { r: this.role, id: this.ME, c: room, w, s: this.state(), e: this.events.map(({ at, ...e }) => e) }, now = JSON.stringify(body);
    if (!this.signing && (now !== this.said || t - this.signed > 2)) { this.signing = true; this.said = now; this.signed = t; const text = JSON.stringify({ ...body, n: ++this.n }); sign(this.key, text).then(mark => { this.packet = [text, mark]; }).catch(() => {}).finally(() => { this.signing = false; }); } return this.packet;
  }
  hear(id, j) { // from a friend
    let k = this.known.get(id); if (!j) return this.forget(id); if (!k) this.known.set(id, k = { role: '', s: NOTHING, t: 0, last: 0, cool: {}, suit: null }); if (k.raw === j || k.checking) return; k.raw = j; k.checking = true;
    this.gate.read(id, j, this.ME, this.room()).then(b => {
      k.checking = false; if (!b || this.known.get(id) !== k) return; const s = b.r === 'jester' ? readState(b.s) : NOTHING; if (!s) return; const first = !k.role; k.role = b.r; k.s = s; k.t = clock(); if (b.r !== 'jester') return;
      for (const e of (Array.isArray(b.e) ? b.e.slice(0, 4) : []).map(readEvent)) { if (!e || e.i <= k.last) continue; k.last = e.i; if (!first) this.feel(id, k, e); }
    });
  }
  feel(id, k, e) { // something he did: to me?
    const a = this.peers.get(id), t = clock(); if (!a || this.blocked) return; const me = this.P.head, him = a.to.head.p, yes = counts(e, k.s, him, me, { mine: this.ME, busy: this.blocked, seated: !!this.seat, waited: t - (k.cool[e.k] ?? -99) });
    if (e.k === 'slam' && e.p.distanceTo(him) < 5 && k.s.tool === HAMMA && e.p.distanceTo(me) < 40) this.boom(e.p); if (!yes) return; k.cool[e.k] = t;
    if (e.k === 'slam') { this.getOut(); this.flat = 0; this.say('Flattened! Your mods work again when you are half as tall as before'); this.hands.forEach(h => this.buzz(h, 1, 250)); }
    if (e.k === 'ram') { this.P.vel.copy(knock(e.v)); this.P.soar = false; this.stun = 0.5; this.thud(1, 0.35, 260); this.hands.forEach(h => this.buzz(h, 1, 200)); this.looks.bits.sparks(A.copy(me).setY(me.y - 0.2), 12); }
    if (e.k === 'boo') { this.boo = { id, t: 0 }; this.horn(); this.hands.forEach(h => this.buzz(h, 1, 300)); }
  }
  forget(id) { const k = this.known.get(id); if (!k) return; this.known.delete(id); if (k.suit) k.suit.dispose(); if (k.role !== 'jester') return; if (this.boo && this.boo.id === id) this.boo = null; if (this.seat && this.seat.id === id) this.getOut(); this.flat = -1; } // he is gone: everybody is normal again
  gold(id) { const k = this.known.get(id); return !!k && k.role === 'gamemaster'; }
  worn(id) { const k = this.known.get(id); return k ? k.s : NOTHING; }
  /* ---------- his menu ---------- */
  key_() { if (!this.wears('panel') || this.blocked) return false; this.menu.open = !this.menu.open; return true; } // X
  mod(m) { return this.jester && !this.blocked && this.freed.has(m); }
  rows() { const c = k => Math.ceil((this.cool[k] ?? -99) + WAIT[k] - clock()), on = is => [is, is ? 'ON' : 'OFF']; return this.menu.page ? [...MODS.slice(0, 4).map(m => on(this.freed.has(m))), this.tool === BOO && c('boo') > 0 ? [true, c('boo') + 's'] : on(this.tool === BOO)] : [1, 2, 3, 4, 5].map(i => i === INSTANT && this.tool === i && c('jump') > 0 ? [true, c('jump') + 's'] : on(this.tool === i)); }
  press(i) {
    if (clock() < (this.flip || 0) || i < 0) return; this.flip = clock() + 0.45; this.thud(0.5); this.buzz(this.hands[1], 1, 60); if (i > 4) { this.menu.page = 1 - this.menu.page; return; } if (!this.menu.page) return this.pick(i + 1); if (i === 4) return this.pick(BOO); const m = MODS[i]; if (!this.freed.delete(m)) this.freed.add(m);
  }
  put_on(k, on) { if (on) this.has.add(k); else this.has.delete(k); this.store('howler-jester', JSON.stringify([...this.has])); } // here and at the screen next to the mirror
  take(k) { // from a stand in the playhouse
    if (!this.jester || clock() < (this.flip || 0)) return; this.flip = clock() + 0.4; this.put_on(k, !this.has.has(k)); this.thud(0.7, 0.15, 900); if (k === 'panel') { if (this.has.has(k)) { this.say('The jester menu is yours. X opens it'); this.jingle('up'); } else this.stop(); }
  }
  zone() { const p = this.P.head; return inDen(p) ? area(p) === 'play' ? 'play' : 'vent' : where(p).shop ? 'shop' : 'forest'; }
  can(tool) { const z = this.zone(); return !this.blocked && this.jester && this.flat < 0 && (z === 'forest' || z === 'play' && (tool === HAMMA || tool === GLONG)); }
  pick(tool) { // one of them at a time. Again: off
    const was = this.tool; this.off(); if (was === tool) { if (tool === TUNNEL) this.tunnel = null; return; } if (!this.can(tool)) return this.say(this.zone() === 'forest' ? 'Not now' : 'That one only works in the forest');
    if (tool === CARR) { const W = this.den, c = new Drive(A.copy(this.P.head).setY(this.P.head.y - 0.07), V(0, 0, -1).applyQuaternion(this.P.q)); W.focus(c.p, 4); if (W.depth(c.p) || c.out(W) > 0.02) return this.say('There is no room for a car here'); this.car = c; c.t = 0; }
    this.tool = tool; if (tool === BOO) this.me_.ghost(true); const how = this.VR.on ? ['', 'Swing it down on somebody', 'Left stick drives, also up walls', 'Aim at somebody and pull the trigger', 'Walk tall', 'Aim at a cliff and pull the trigger', 'Nobody sees you. Aim at somebody and pull the trigger'] : ['', 'Click to slam', 'WASD drives, also up walls', 'Look at somebody and click', 'Hold a mouse button to reach', 'Look at a cliff and click', 'Nobody sees you. Look at somebody and click']; this.say(how[tool]);
  }
  off() { const was = this.tool; this.tool = 0; this.leap = null; this.swing = -1; if (was === BOO) this.me_.ghost(false); if (this.car) { const c = this.car; this.car = null; this.put(c.p); } }
  stop() { this.off(); this.tunnel = null; this.freed.clear(); this.menu.open = false; } // everything he switched on
  put(p, facing) { // somewhere else, looking that way if it matters
    const f = V(0, 0, -1).applyQuaternion(this.HQ), yaw = facing ? this.P.yaw + Math.atan2(-facing.x, -facing.z) - Math.atan2(-f.x, -f.z) : this.P.yaw; this.P.spawn(p, yaw); this.P.soar = false;
  }
  hold(p) { const { P } = this; P.spawn(p, P.yaw); P.hands.forEach((h, i) => h.copy(P.hand(i))); P.grounded = false; } // carried: nothing else moves the body
  /* ---------- using them ---------- */
  ray() { const h = this.hands[1]; return this.VR.on ? [h.p, V(0, 0, -1).applyQuaternion(h.q)] : [this.P.head, V(0, 0, -1).applyQuaternion(this.HQ)]; }
  aim() { // who he points at
    const [from, way] = this.ray(); let best = null, most = Math.cos(0.16); for (const [id, a] of this.peers) { const p = a.at.head.p; if (where(p).shop || inDen(p) || p.distanceTo(from) > 60) continue; const k = A.copy(p).setY(p.y - 0.15).sub(from).normalize().dot(way); if (k > most) { most = k; best = id; } } return best;
  }
  ready(k) { const t = clock(); if (t - (this.cool[k] ?? -99) < WAIT[k]) return false; this.cool[k] = t; return true; }
  fire() { // the trigger, or a click. True if that did something
    if (!this.can(this.tool)) return false; const { tool } = this;
    if (tool === HAMMA) { if (!this.VR.on && this.swing < 0) this.swing = 0; return true; }
    if (tool === TUNNEL) {
      const one = painting(this.den, ...this.ray()); if (!one) { this.say('Aim at the bottom of a cliff, where it is flat'); return true; } const two = otherSide(this.den, one); if (!two) { this.say('There is no wall on the other side'); return true; }
      this.tunnel = [one, two]; this.inside = 0.5; this.thud(0.8, 0.4, 700); this.say('Walk right in'); return true;
    }
    if (tool !== INSTANT && tool !== BOO) return false; const id = this.aim(); if (!id) return true;
    if (tool === INSTANT) { if (!this.leap && this.ready('jump')) { this.leap = { id, t: 0 }; this.thud(0.4, FLICKER, 1500); } } else if (this.ready('boo')) { this.tell('boo', { to: id }); this.say(`Boo, ${this.nameOf(id)}!`); this.thud(0.5); } return true;
  }
  land() { // behind somebody, or beside them if there is a wall
    const a = this.peers.get(this.leap.id); this.leap = null; if (!a) return; const at = a.at.head.p, W = this.den, f = V(0, 0, -1).applyQuaternion(a.at.head.q).setY(0); if (f.lengthSq() < 1e-4) f.set(0, 0, 1); f.normalize(); if (where(at).shop || inDen(at)) return;
    for (const far of [1, 0.7]) for (const turn of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.4, -2.4, 3.14]) { const back = f.clone().negate().applyAxisAngle(UP, turn); for (const up of [0, 0.35]) { const p = at.clone().addScaledVector(back, far); p.y += up; if (!free(W, p) || where(p).shop || W.cast(at, 0, A.subVectors(p, at).clone(), p.distanceTo(at))) continue; this.put(p, V().subVectors(at, p)); this.thud(0.9, 0.2, 900); return; } }
    this.say('There is no room behind them');
  }
  boom(p) { const b = this.looks.bits; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; b.add(A.copy(p).setY(p.y + 0.06), V(Math.cos(a) * 4.5, 0.7, Math.sin(a) * 4.5), 0.4, 0.05, THREE_COLOURS[i % 3], '#ffffff', 1); } b.sparks(p, 10); this.thud(clamp(1.3 - p.distanceTo(this.P.head) / 25, 0.15, 1), 0.45, 200); }
  slam(from) { // from: near the head of the hammer
    if (!this.ready('slam')) return; const W = this.den; W.focus(from); const hit = W.cast(A.copy(from).setY(from.y + 0.8).clone(), 0.05, V(0, -1, 0), 2.6), p = hit ? hit.point : from.clone(); this.boom(p); this.hands.forEach(h => this.buzz(h, 1, 120)); this.tell('slam', { p: p.toArray().map(x => Math.round(x * 100) / 100) });
  }
  pose(h, to) { // without a headset the right hand carries the hammer and swings it by itself
    if (this.tool !== HAMMA) return false; const s = this.swing, up = s < 0 ? 0 : part(s, 0, 0.25) - part(s, 0.25, 0.42) * 2.1 + part(s, 0.6, 0.9) * 1.1; to.set(0.3, -0.28 + up * 0.22, -0.42); h.rq.setFromAxisAngle(V(1, 0, 0), 0.5 + up * 0.95); return true;
  }
  tipped(dt) { // the head of the hammer in a real hand
    const h = this.hands[1], at = V(0, 1.3, 0).applyAxisAngle(V(1, 0, 0), -0.87).applyQuaternion(h.q).add(h.p).sub(this.P.head), v = A.subVectors(at, this.tip).divideScalar(dt); this.speed.lerp(v, near(dt, 30)); this.tip.copy(at); return at.add(this.P.head);
  }
  /* ---------- driving and riding ---------- */
  wire() { const c = this.car; if (!c) return null; const side = V(1, 0, 0).applyQuaternion(c.q), p = c.p.clone().addScaledVector(V(0, 1, 0).applyQuaternion(c.q), EYE); return { p, q: c.q, hands: [-1, 1].map((s, i) => ({ p: c.p.clone().addScaledVector(side, s * 0.6).addScaledVector(c.f, 0.6), q: c.q, curl: this.hands[i].curl })) }; } // what friends are told instead of where the eyes are
  get moving() { return this.car || this.seat; }
  move(dt, way) { if (this.car) this.drive(dt, way); else this.ride(); }
  drive(dt, way) {
    const c = this.car, W = this.den; c.t += dt; if (c.t < MORPH) way = V(); way.setY(0); if (way.length() > 0.1 && !this.VR.on) way.normalize(); c.step(W, way, dt);
    if (where(c.p).shop || W.depth(c.p) > 0 || Math.hypot(c.p.x, c.p.z) > 53 || !Number.isFinite(c.p.length())) { this.say(W.depth(c.p) ? 'Cars cannot swim' : 'No cars in here'); return this.off(); } this.hold(A.copy(c.p).addScaledVector(c.n, 0.4).setY(Math.max(c.p.y, A.y)).clone());
    const v = c.vel.length(); if (v > FAST) for (const [id, a] of this.peers) { const p = a.at.head.p; B.copy(p).setY(p.y - 0.2); if (B.distanceTo(c.p) > 1.35 || where(p).shop || SEATS.some(s => this.place(c.p, c.q, s).distanceTo(p) < 0.45) || clock() - (this.cool['ram' + id] ?? -9) < WAIT.ram) continue; this.cool['ram' + id] = clock(); this.tell('ram', { to: id, v: c.vel.toArray().map(x => Math.round(x * 100) / 100) }); this.thud(1, 0.3, 300); this.looks.bits.sparks(B, 12); this.hands.forEach(h => this.buzz(h, 1, 150)); }
  }
  place(p, q, seat) { return V().copy(seat).applyQuaternion(q).add(p); }
  seatAt(id, i) { const a = this.peers.get(id), q = a.at.head.q; return this.place(V(0, -EYE, 0).applyQuaternion(q).add(a.at.head.p), q, SEATS[i]); }
  sit(from, way) { // way: pointing at one from some distance, without it: with a hand on it. True if that was about a seat
    if (this.seat) { this.getOut(); return true; } if (this.blocked || this.car || this.flat >= 0) return false;
    for (const [id, k] of this.known) { if (k.s.tool !== CARR || !k.suit || k.suit.car < 1 || !this.peers.has(id)) continue; let best = -1, d = way ? 0.45 : 0.4; SEATS.forEach((_, i) => { const p = this.seatAt(id, i); if ([...this.peers].some(([o, a]) => o !== id && a.at.head.p.distanceTo(p) < 0.35)) return; A.subVectors(p, from); const along = way ? A.dot(way) : 0, e = !way ? A.length() : along < 0 || along > 3.5 ? 9 : Math.sqrt(Math.max(0, A.lengthSq() - along ** 2)); if (e < d) { d = e; best = i; } });
      if (best >= 0) { this.seat = { id, i: best }; this.say(this.VR.on ? 'Squeeze to get out' : 'Click or press Space to get out'); this.thud(0.5); return true; } } return false;
  }
  ride() { this.hold(this.seatAt(this.seat.id, this.seat.i)); }
  getOut() { // next to the car, wherever there is room
    if (!this.seat) return; const { id, i } = this.seat, a = this.peers.get(id), here = this.P.head.clone(), W = this.den; this.seat = null; const q = a ? a.at.head.q : Q(), mid = a ? V(0, -EYE, 0).applyQuaternion(q).add(a.at.head.p) : here;
    for (const o of [V(i % 2 ? 1.2 : -1.2, 0.3, 0.2), V(i % 2 ? -1.2 : 1.2, 0.3, 0.2), V(0, 0.4, 1.9), V(0, 1.2, 0), V(0, 0.1, 0)]) { const p = o.applyQuaternion(q).add(mid); if (free(W, p) && !where(p).shop) return this.P.spawn(p, this.P.yaw); } this.P.spawn(mid, this.P.yaw);
  }
  /* ---------- every frame, after everybody has moved ---------- */
  get weak() { return this.flat >= 0 && tall(this.flat) < 0.5; }
  get size() { return tall(this.flat); }
  update(dt, t, slap) { // slap: the right hand, in a headset
    const { P, VR } = this, me = P.head, stopped = this.blocked; this.stun = Math.max(0, this.stun - dt); if (this.flat >= 0 && (this.flat += dt) >= LAST) this.flat = -1;
    if (stopped) { if (!this.was) this.stop(); this.getOut(); this.flat = -1; this.boo = null; if (inDen(me)) this.home(); } this.was = stopped; if (this.tool && !this.can(this.tool)) { this.off(); if (!stopped && this.flat < 0) this.say('That one only works in the forest'); } if (this.tunnel && !this.jester) this.tunnel = null;
    for (const [id, k] of [...this.known]) if (k.role && clock() - k.t > STALE) this.forget(id);
    if (this.seat) { const k = this.known.get(this.seat.id), a = this.peers.get(this.seat.id); if (!k || k.s.tool !== CARR || !a || where(a.at.head.p).shop) this.getOut(); }
    // the others
    for (const [id, a] of this.peers) {
      const k = this.known.get(id), s = !k || stopped ? { ...k && k.s, tool: 0, flicker: false, tunnel: null } : k.s, hidden = s.tool === BOO; let c = 0; if (k && k.role) c = (k.suit ??= new Costume(this.sc, this.looks.bits)).update(dt, t, a.body, a.at, this.holder() === id ? { ...s, title: false } : this.gold(id) && a.title === 'maker' ? { ...s, maker: true } : s); /* the role was proven with a signature, see hear() */ this.dress(a.body, a.at.head.p, c, stopped ? 1 : a.tall ??= 1, !hidden && !(s.flicker && flickers(t)));
      a.tag.visible = !hidden; if (this.boo && this.boo.id === id) { this.boo.t += dt; if (this.boo.t > 0.5) this.boo = null; else { const f = V(0, 0, -1).applyQuaternion(this.HQ), u = Q().setFromRotationMatrix(new T.Matrix4().lookAt(f, V(), UP)), eye = f.clone().multiplyScalar(0.62 - 0.14 * spring(this.boo.t / 0.1)).add(me); a.body.g.visible = true; a.body.warp(1, 1, eye); a.body.pose(eye, u, [-1, 1].map(x => ({ p: V(x * 0.3, 0.05, 0.02).applyQuaternion(u).add(eye), q: u.clone().multiply(Q().setFromAxisAngle(V(1, 0, 0), 1.3)), curl: [0, 0.2, 0.2] })), 1, 1); } }
    }
    // me
    const mine = this.state(), c = this.suit.update(dt, t, this.me_, { head: { p: me, q: this.HQ }, hands: this.hands }, { tool: mine.t, flicker: !!mine.f, tunnel: this.tunnel && !stopped ? this.tunnel : null }, this.car ? { p: this.car.p, q: this.car.q } : {}); this.dress(this.me_, me, c, this.size, !(this.leap && flickers(t)));
    for (const m of this.freed) P.fuel[m] = P.full(m); this.den.far = this.tool === GLONG || P.long.some(l => l > 3) ? 10 : 6; this.mark.visible = false; this.text = '';
    this.menu.update(dt, t, this.hands[0], VR.on ? P.long[0] : 1, this.rows()); if (!this.jester) return;
    if (slap) { const i = slapped(this.held, 1, this.menu.slots().map(s => distance(s, slap, M))); if (i >= 0) this.press(i); }
    if (this.tool === HAMMA) { if (VR.on) { const at = this.tipped(dt); if (this.speed.y < -3.2 && this.can(HAMMA)) { this.den.focus(at); const hit = this.den.cast(at, 0, V(0, -1, 0), 0.5); if (hit || [...this.peers.values()].some(a => a.at.head.p.distanceTo(at) < 0.8)) this.slam(at); } } else if (this.swing >= 0) { const was = this.swing; this.swing += dt; if (was < 0.4 && this.swing >= 0.4) this.slam(V(0, 0, -1.6).applyQuaternion(P.q).add(me).setY(me.y - 0.3)); if (this.swing > 0.9) this.swing = -1; } }
    if (this.tool === INSTANT || this.tool === BOO) { const id = this.leap ? this.leap.id : this.aim(); if (id) { this.mark.visible = true; this.mark.position.copy(this.peers.get(id).at.head.p).y += 0.5 + Math.sin(t * 6) * 0.03; } const k = this.tool === BOO ? 'boo' : 'jump', wait = Math.ceil((this.cool[k] ?? -99) + WAIT[k] - clock()); if (wait > 0) this.text = `Ready in ${wait}s`; }
    if (this.leap && (this.leap.t += dt) > FLICKER) this.land();
    if (this.tunnel && !stopped) { this.inside -= dt; const at = this.car ? this.car.p : me, reach = this.car ? 0.6 : 0.45; this.tunnel.forEach((o, i) => { A.subVectors(at, o.p); const d = A.dot(o.n); if (this.inside > 0 || d > reach || d < -0.4 || A.addScaledVector(o.n, -d).length() > 1) return; this.inside = 0.6; const to = this.tunnel[1 - i]; this.thud(0.6, 0.3, 500); if (this.car) { const c_ = this.car; c_.p.copy(to.out); c_.n.copy(UP); c_.f.copy(to.flat); c_.vel.copy(to.flat).multiplyScalar(c_.v); c_.on = false; this.hold(c_.p.clone()); } this.put(to.out.clone(), to.flat); if (!this.car) P.vel.copy(to.flat).multiplyScalar(2.5); }); }
  }
  dress(body, head, car, size, seen) { const s = 1 - part(car, 0.1, 0.6); body.g.visible = seen && s > 0.02; if (s < 1) body.warp(Math.max(0.02, s), Math.max(0.02, s), head); else body.warp(1 + (1 - size) * 0.7, size, A.copy(head).setY(head.y - 0.49)); }
}
