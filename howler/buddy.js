/* The Claude buddy: a howler that a chat can steer. Its orders come from a topic on ntfy.sh or ntfy.envs.net that anybody who knows the
   code can write to, so they are never trusted: only the words in VERBS do anything, and text is only ever painted on a canvas.
   Nothing is sent or received until the player slaps the orange orb near the start.
   There is one for the whole room. The client of whoever switched it on, the owner, runs it and is the only one that talks to the topic. The
   others just get told where it is and what it says (claim()), and never the code. */
import * as T from '../cubes/three.module.min.js';
import { Player, ball, box, capsule, distance } from './loco.js?v=10';
import { shapes, PIT } from './forest.js?v=10';
import { Land, where } from './shop.js?v=14';
import { slapped } from './hats.js?v=5';
import { Ears } from './ears.js?v=1';
import { Voice } from './voice.js?v=2';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V(0, 1, 0), M = V(), near = (dt, k) => 1 - Math.exp(-k * dt);
const POST = V(1.6, 0, 3.4), ORB = ball(V(1.6, 0.68, 3.4), 0.1); shapes.push(Object.assign(capsule(POST, V(1.6, 0.52, 3.4), 0.05), { look: 'post' }));

/* ---------- orders ---------- */
const VERBS = ['say', 'come', 'follow', 'stay', 'wave', 'jump', 'dance', 'spin', 'stop', 'status'], LONG = 220, LINE = 20;
export function parse(text) { // lines or ; between orders, anything unknown is dropped
  if (typeof text !== 'string') return [];
  return text.slice(0, 2000).split(/[\n;]/).slice(0, LINE).flatMap(line => {
    const [verb, ...rest] = line.replace(/\p{C}/gu, ' ').trim().split(/\s+/), name = verb.toLowerCase(), words = name === 'say' ? [...rest.join(' ')].slice(0, LONG).join('') : '';
    return VERBS.includes(name) && (words || name !== 'say') ? [{ verb: name, text: words }] : [];
  });
}
export class Orders {
  constructor() { this.queue = []; this.times = []; }
  add(text, t) { // returns what cannot wait: stop and status. At most 10 messages in 10 seconds
    this.times = this.times.filter(x => t - x < 10); if (this.times.length >= 10) return []; this.times.push(t);
    const now = []; for (const o of parse(text)) { if (o.verb === 'stop') this.queue = []; if (o.verb === 'stop' || o.verb === 'status') now.push(o.verb); else if (this.queue.length < LINE) this.queue.push(o); }
    return [...new Set(now)];
  }
}

/* ---------- one for the whole room ---------- */
export function readClaim(c) { // what another player says about their buddy, or null. a: its pose, like that of a player
  return c && typeof c === 'object' && Number.isSafeInteger(c.s) && c.s > 0 && Array.isArray(c.a) && c.a.length === 28 && Number.isInteger(c.n) && typeof c.t === 'string' ? { s: c.s, a: c.a, n: c.n, t: [...c.t.slice(0, LONG * 2).replace(/\p{C}/gu, ' ')].slice(0, LONG).join('') } : null;
}
// shortcut: whoever has had theirs for longest in this room keeps it, by their own clock. Somebody with a changed game can lie about that; then the host has to decide
export const owner = claims => claims.sort(([a, c], [b, d]) => c.s - d.s || (a < b ? -1 : 1))[0];
export const secret = (text, code) => text.replace(new RegExp([...code].join('[^a-z0-9]*'), 'gi'), '******'); // also when it is spelled out

/* ---------- the line to the chat ---------- */
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 32 of them, without I, O, 0 and 1
const newCode = () => [...crypto.getRandomValues(new Uint8Array(6))].map(n => LETTERS[n % 32]).join('');
const RELAYS = ['https://ntfy.sh/', 'https://ntfy.envs.net/']; // the second one helps out when the first is busy or refuses; orders may come from either
export class Line {
  constructor(code, got) { this.topic = 'howler-claude-' + code.toLowerCase(); this.got = got; this.seen = new Set(); this.once = []; this.sent = {}; this.since = RELAYS.map(() => Date.now() / 1000 | 0); this.good = 0; this.open = false; }
  start() {
    this.open = true; this.streams = RELAYS.map((relay, n) => {
      const es = new EventSource(`${relay}${this.topic}/sse`), read = e => { if (typeof e.data === 'string') this.read(e.data, n); }; es.addEventListener('open', read); es.onmessage = read; return es;
    });
    this.timer = setInterval(() => document.hidden || RELAYS.forEach(async (relay, n) => { // a stream can go silent on a headset, so now and then ask what was missed
      try { const r = await fetch(`${relay}${this.topic}/json?poll=1&since=${this.since[n]}`, { referrerPolicy: 'no-referrer' }); if (r.ok) for (const l of (await r.text()).split('\n')) this.read(l, n); } catch (e) { }
    }), 20000);
  }
  get ok() { return this.open && this.streams.some(es => es.readyState === 1); }
  read(line, n) {
    let d; try { d = JSON.parse(line); } catch (e) { return; } if (!this.open || !d || typeof d !== 'object') return; if (Number.isInteger(d.time)) this.since[n] = Math.max(this.since[n], d.time);
    if (d.event !== 'message' || typeof d.id !== 'string' || typeof d.message !== 'string' || this.seen.has(n + d.id)) return;
    this.seen.add(n + d.id); if (this.seen.size > 200) this.seen.delete(this.seen.values().next().value);
    const twin = this.once.findIndex(o => o.n !== n && o.text === d.message && Math.abs(o.time - d.time) < 30); if (twin >= 0) return this.once.splice(twin, 1); // the same order sent through both relays runs once
    this.once.push({ n, text: d.message, time: d.time }); if (this.once.length > 50) this.once.shift(); this.got(d.message);
  }
  async send(o, lost = () => { }) { // starts with the relay that worked last time
    const now = performance.now(), kind = o.ev + o.how; if (!this.open || now - this.sent[kind] < 1500) return; this.sent[kind] = now;
    for (const n of [this.good, 1 - this.good]) try { if ((await fetch(`${RELAYS[n]}${this.topic}-out`, { method: 'POST', body: JSON.stringify(o), referrerPolicy: 'no-referrer' })).ok) { this.good = n; return; } } catch (e) { }
    lost();
  }
  close() { this.open = false; this.streams.forEach(es => es.close()); clearInterval(this.timer); }
}

/* ---------- the howler ---------- */
const REPLIES = ['Hi Claude!', 'Follow me!', 'Yes', 'No'], ROW = 0.13, WIDE = 0.48, LASTS = { wave: 2, jump: 0.9, dance: 4, spin: 1.1 }, ROWS = [['#c9622c', 0], ['#2d6fb5', 1], ['#2c8a3d', 2], ['#b5342b', 3]], TALK = { idle: ['#7a4fc4', 4], asking: ['#a8791c', 6], recording: ['#e0231a', 5], thinking: ['#a8791c', 6] }; // colour, and which line of signs/quick-replies.png
export class Buddy {
  constructor({ Howler, scene, forest, sprite, label, store, feel, mic, speaker, openness, note }) {
    Object.assign(this, { Howler, scene, sprite, label, store, feel, openness, note, voice: new Voice(speaker), on: false, guest: null, said: { n: 0, t: '' }, since: 0, held: [-1, -1], last: [], orders: new Orders(), hands: [0, 1].map(() => ({ p: V(), q: new T.Quaternion(), curl: [0.4, 0.5, 0.5] })) });
    this.ears = new Ears({ mic, trouble: why => this.talk(why, false), heard: text => { this.talk('You: ' + text, false); this.tell(text, 'voice'); },
      changed: state => { if (!this.on) return; this.draw(); if (state === 'recording') this.talk('I am listening. Press again when you are done.', false); else if (state === 'thinking') this.talk(this.ears.part && this.ears.part < 1 ? `Getting my ears, ${Math.round(this.ears.part * 100)}%. Only the first time.` : 'Thinking about what you said...', false); } });
    const post = new T.Mesh(new T.CylinderGeometry(0.05, 0.065, 0.58, 8), new T.MeshLambertMaterial({ color: '#7a5a3d', flatShading: true })); post.position.copy(POST).setY(0.29);
    this.orb = new T.Mesh(new T.IcosahedronGeometry(0.1, 2), new T.MeshBasicMaterial({ color: '#ff8a2b' })); this.orb.position.copy(ORB.p);
    const name = sprite(); label(name, 'Claude buddy', 0.08); name.position.copy(ORB.p).y += 0.22; forest.add(post, this.orb, name);
  }
  build() {
    this.body = new this.Howler(this.scene); const fur = this.body.skin.material, own = this.body.skin.material = fur.clone(); own.onBeforeCompile = fur.onBeforeCompile; own.color.set('#ff8a4a'); // the same fur, in orange
    this.tag = this.sprite(); this.bubble = this.sprite(); this.P = new Player(new Land(PIT)); this.P.headL.set(0, 1, 0); this.P.handL.forEach(h => h.copy(this.P.headL)); // its real hands stay home, pose() only draws some
    const c = document.createElement('canvas'), g = c.getContext('2d'), pic = new Image(), map = new T.CanvasTexture(c); c.width = 480; c.height = 320; map.colorSpace = T.SRGBColorSpace;
    this.draw = () => { [TALK[this.ears.state], ...ROWS].forEach(([colour, line], i) => { g.fillStyle = '#17201c'; g.fillRect(0, i * 64, 480, 64); g.fillStyle = colour; g.fillRect(5, i * 64 + 4, 470, 56); if (pic.naturalWidth) g.drawImage(pic, 0, line * 64, 480, 64, 0, i * 64, 480, 64); }); map.needsUpdate = true; };
    pic.onload = this.draw; pic.src = 'signs/quick-replies.png';
    this.board = new T.Mesh(new T.PlaneGeometry(WIDE, ROW * 5), new T.MeshBasicMaterial({ map, side: T.DoubleSide })); this.scene.add(this.board);
  }
  get listening() { return ['asking', 'recording'].includes(this.ears.state); }
  claim(pack) { const p = this.on && this.looks; return p ? { s: this.since, a: pack(p.p, p.q, this.hands, p.mouth), ...this.said } : null; }
  spread(t) { this.said = { n: this.said.n + 1, t: secret(t, this.code) }; }
  visit(guest, name) { // somebody else's buddy is here, or gone. guest: { at, n, t }, kept up to date from outside
    this.guest = guest; if (!this.body) this.build(); for (const o of [this.body.g, this.tag]) o.visible = !!guest; this.board.visible = false; this.hush(); this.orb.material.color.set(guest ? '#59656b' : '#ff8a2b'); this.voice.visiting(!!guest);
    if (guest) { this.label(this.tag, 'CLAUDE', 0.09); guest.done = guest.n; guest.name = name; }
  }
  toggle(at) {
    if (this.guest) return this.note(`Claude is here with ${this.guest.name}. Only they can talk to it`);
    this.on = !this.on; this.looks = null; this.since = Date.now(); this.said = { n: 0, t: '' }; this.orb.material.color.set(this.on ? '#5fd94a' : '#ff8a2b'); if (!this.body) this.build();
    for (const o of [this.body.g, this.tag]) o.visible = this.on; this.board.visible = false; this.hush();
    if (!this.on) { this.ears.stop(); return this.line.close(); }
    const saved = this.store('howler-claude-code'); this.code = /^[A-HJ-NP-Z2-9]{6}$/.test(saved) ? saved : newCode(); this.store('howler-claude-code', this.code);
    this.orders = new Orders(); this.now = null; this.follow = false; this.beside(at); this.label(this.tag, 'CLAUDE  ' + this.code, 0.09);
    this.line = new Line(this.code, text => { for (const verb of this.orders.add(text, performance.now() / 1000)) if (verb === 'status') this.status(); else { this.now = null; this.follow = false; this.hush(); this.spread(''); } });
    this.draw(); this.line.start(); this.line.send({ ev: 'hello' }); this.talk(`Hi! Tell the chat my code: ${this.code}`, `Hi! Tell the chat my code: ${[...this.code].join(', ')}.`);
  }
  get state() { return this.on ? `Claude code ${this.code}${this.line.ok ? '' : ', connecting'}${this.voice.loading < 0 ? '' : `, getting my voice ${this.voice.loading}%`}` : ''; }
  status() {
    const at = p => ({ x: +p.x.toFixed(1), y: +p.y.toFixed(1), z: +p.z.toFixed(1) });
    this.line.send({ ev: 'status', area: where(this.you).shop ? 'shop' : this.you.y < -0.5 ? 'cave' : 'forest', player: at(this.you), claude: { ...at(this.P.head), doing: this.now ? this.now.verb : this.follow ? 'follow' : 'idle', queue: this.orders.queue.length } });
  }
  tell(text, how) { this.line.send({ ev: 'heard', text, how }, () => this.on && this.talk('Sorry, that did not reach the chat.', false)); }
  hush() { this.bubble.visible = false; this.reading = 0; this.voice.hush(); }
  talk(text, aloud = text) { // shown long enough to read at 138 words a minute. aloud: what is said, or false
    const time = Math.max(2.5, 1.2 + Math.max(text.split(' ').length, text.length / 6) / 2.3), c = document.createElement('canvas'), g = c.getContext('2d'), font = '600 32px system-ui,sans-serif', lines = ['']; g.font = font;
    for (let word of text.split(' ')) for (let i = 0; word; i++) {
      let n = word.length; while (n > 1 && g.measureText(word.slice(0, n)).width > 540) n--; const bit = word.slice(0, n), line = lines.at(-1); word = word.slice(n);
      if (line && g.measureText(line + ' ' + bit).width > 540) lines.push(bit); else lines[lines.length - 1] = line ? line + ' ' + bit : bit;
    }
    c.width = Math.ceil(Math.max(...lines.map(l => g.measureText(l).width))) + 40; c.height = lines.length * 40 + 28; g.fillStyle = '#f7f1e3'; g.fillRect(0, 0, c.width, c.height); g.font = font; g.fillStyle = '#1a2521'; g.textBaseline = 'middle'; lines.forEach((l, i) => g.fillText(l, 20, 34 + i * 40));
    const m = this.bubble.material; if (m.map) m.map.dispose(); m.map = new T.CanvasTexture(c); m.map.colorSpace = T.SRGBColorSpace; m.needsUpdate = true;
    this.size = [c.width / 600, c.height / 600]; this.bubble.visible = true; this.reading = time;
    this.voice.hush(); if (aloud) this.voice.say(aloud, Math.max(0.1, 1 / (1 + this.you.distanceToSquared(this.P.head) * 0.02)));
    return time;
  }
  beside(at) { // a free spot next to the player, or else the player's own
    const W = this.P.world, n = V(), face = Math.atan2(at.x - this.P.head.x, at.z - this.P.head.z); W.focus(at); let spot = at.clone();
    for (const k of [0, 1, -1, 2, -2, 3, -3, 4]) { const way = V(0, 0, -1.3).applyAxisAngle(UP, face + k * Math.PI / 4), p = at.clone().add(way); if (!W.cast(at, 0.16, way, 1.5) && W.near.every(s => distance(s, p, n) > 0.2)) { spot = p; break; } }
    this.P.spawn(spot, this.P.yaw); this.stall = 0; this.best = 1e9;
  }
  targets() { // things to slap: the orb, the four answers, the buddy itself, and the one to talk
    const b = this.board, off = ball(V(0, -999, 0), 0), rows = [1, 0, -1, -2, 2].map(y => !this.on || !b.visible ? off : box(V(0, y * ROW, 0).applyQuaternion(b.quaternion).add(b.position), V(WIDE / 2, ROW / 2 - 0.01, 0.02), b.quaternion));
    return [where(this.you).forest ? ORB : off, ...rows.slice(0, 4), this.on ? ball(this.P.head, 0.13) : off, rows[4]];
  }
  press(i) {
    if (i < 0) return; const t = performance.now(); if (t - this.last[i] < 800) return; this.last[i] = t; this.feel();
    if (i === 0) return this.toggle(this.you);
    if (i === 5) { this.line.send({ ev: 'poke' }); if (!this.now) this.now = { verb: 'jump' }; return; }
    if (i === 6) { this.hush(); return this.ears.press(); } // quiet, or it would hear itself
    this.talk('You: ' + REPLIES[i - 1], false); this.tell(REPLIES[i - 1], 'button');
  }
  click(from, way) { // without a headset: what the dot in the middle of the screen is on
    const all = this.targets(); for (let d = 0; d < 3; d += 0.03) { M.copy(from).addScaledVector(way, d); const p = M.clone(), i = all.findIndex(s => distance(s, p, M) < 0.03); if (i >= 0) return this.press(i); }
  }
  float(dt, eye, far) { // its name and what it says, over its head
    this.tag.position.copy(eye).y += 0.34; if ((this.reading -= dt) <= 0) this.bubble.visible = false; if (!this.size) return;
    const big = Math.max(1, Math.min(3, far / 2.2)), [w, h] = this.size; this.bubble.scale.set(w * big, h * big, 1); this.bubble.position.copy(eye).y += 0.42 + h * big / 2; // still readable from further away
  }
  update(dt, t, you, slaps) { // you: the player's head. slaps: their hands, in a headset
    this.you = you; if (slaps) { const all = this.targets(); slaps.forEach((p, i) => this.press(slapped(this.held, i, all.map(s => distance(s, p, M))))); }
    if (this.guest) { // it goes where its owner's game says, and says what it says there, but not faster than anybody can talk
      const g = this.guest, eye = this.P.head.copy(g.at.head.p); if (g.n !== g.done && t - (g.when || -9) > 1.5) { g.done = g.n; g.when = t; if (g.t) this.talk(g.t); else this.hush(); }
      if (this.voice.busy && this.reading > 0) this.reading = Math.max(this.reading, 0.5); return this.float(dt, eye, Math.hypot(you.x - eye.x, you.z - eye.z));
    }
    if (!this.on) return; const P = this.P;
    // the next order
    const hears = this.listening, wait = hears && this.orders.queue.length && this.orders.queue[0].verb === 'say'; // never talks into a recording
    if (!this.now && !wait && (this.now = this.orders.queue.shift() || null)) { const { verb, text } = this.now; if (verb === 'say') { this.now.left = this.talk(text); this.spread(text); } else if (verb === 'follow' || verb === 'stay') { this.follow = verb === 'follow'; this.now = null; } }
    const now = this.now, doing = now ? now.verb : '';
    if (now && now.left === undefined) { now.left = LASTS[doing] || 12; if (doing === 'jump') P.vel.y = 4.5; }
    // walking
    const to = V().subVectors(you, P.head).setY(0), far = to.length(), go = (this.follow || doing === 'come') && far > (this.walks ? 1.3 : 1.9); to.normalize();
    if (go) {
      if (!this.walks || far < this.best - 0.15) { this.best = far; this.stall = 0; } this.stall += dt;
      if (far > 14 || this.stall > 2.5) this.beside(you); else if (this.stall > 1.2 && P.grounded) P.vel.y = 4;
    } else if (doing === 'come') now.left = 0;
    this.walks = go; if (!Number.isFinite(P.head.length()) || P.head.y < PIT.floor - 1) this.beside(you);
    const pace = go ? Math.min(5, 2.2 + far * 0.3) : 0, k = near(dt, P.grounded ? 12 : 2); P.vel.x += (to.x * pace - P.vel.x) * k; P.vel.z += (to.z * pace - P.vel.z) * k; P.step(dt);
    const talks = this.voice.busy; if (talks && this.reading > 0) this.reading = Math.max(this.reading, 0.5); if (now && (now.left -= dt) <= 0 && !(doing === 'say' && talks)) this.now = null; // finishes what it is saying
    // looks: turned to where it goes, or to the player
    const turn = Math.atan2(-to.x, -to.z) - P.yaw; if (far > 0.3) P.setYaw(P.yaw + Math.atan2(Math.sin(turn), Math.cos(turn)) * near(dt, 8)); this.beat = (this.beat || 0) + Math.hypot(P.vel.x, P.vel.z) * dt * 5;
    const dance = doing === 'dance', yaw = new T.Quaternion().setFromAxisAngle(UP, P.yaw + (doing === 'spin' ? Math.PI * 2 * Math.min(1, Math.max(0, now ? now.left / LASTS.spin : 0)) : 0)), up = go ? 0 : Math.max(-0.7, Math.min(0.7, Math.atan2(you.y - P.head.y, far)));
    const eye = P.head.clone(); if (dance) eye.y += Math.abs(Math.sin(t * 7)) * 0.07;
    this.hands.forEach((h, i) => {
      const s = i ? 1 : -1, step = this.beat + i * Math.PI, high = dance || doing === 'wave' && i;
      if (high) M.set(s * 0.36 + Math.sin(t * 11) * 0.09, dance ? 0.12 + Math.sin(t * 7 + i * Math.PI) * 0.2 : 0.3, -0.16); else if (!P.grounded) M.set(s * 0.36, -0.15, -0.2); else M.set(s * 0.25, -0.43 + (go ? Math.max(0, Math.cos(step)) * 0.12 : 0), -0.14 - (go ? Math.sin(step) * 0.26 : 0));
      h.p.lerp(M.applyQuaternion(yaw).add(eye), h.p.distanceTo(eye) > 2 ? 1 : near(dt, 25)); h.q.copy(yaw).multiply(new T.Quaternion().setFromAxisAngle(V(1, 0, 0), high ? 1.3 : -0.9));
    });
    const mouth = this.voice.waiting === 'started' ? 0.25 + 0.25 * Math.sin(t * 17) : this.openness(this.voice.loud()), q = yaw.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(up, 0, dance ? Math.sin(t * 7) * 0.25 : 0))); this.body.pose(eye, q, this.hands, mouth, dt); this.looks = { p: eye, q, mouth };
    this.float(dt, eye, far);
    // the answers stand still next to it until somebody walks away
    const b = this.board; if (go || far > 3.5) b.visible = false; else if (far > 0.5 && (!b.visible || b.anchor.distanceTo(P.head) > 0.6)) {
      b.visible = true; b.anchor = P.head.clone(); b.position.copy(P.head).addScaledVector(to, 0.3).add(V(-to.z, 0, to.x).multiplyScalar(-0.62)).y = P.head.y + 0.1; b.rotation.y = Math.atan2(you.x - b.position.x, you.z - b.position.z);
    }
  }
}
