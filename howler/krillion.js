/* The title only one player of the room has at a time, and the button for it. The host of the room keeps whose it is, everybody else asks him, like in a game mode. */
import * as T from '../cubes/three.module.min.js';
import { toShop } from './shop.js?v=33';

export const BUTTON = new T.Vector3(-16.2, 0.76, 2.7); // on its post in shop.js
export class Throne { // whose it is. id: always from the connection, never from what somebody says
  constructor() { this.holder = ''; this.last = new Map(); }
  press(id, now) { if (now - (this.last.get(id) ?? -9) < 1) return false; this.last.set(id, now); this.holder = id; return true; }
  keep(ids) { if (!ids.has(this.holder)) this.holder = ''; for (const id of this.last.keys()) if (!ids.has(id)) this.last.delete(id); } // ids: who is still here
}
export class Krillion {
  constructor(reel, host) { Object.assign(this, { reel, host, throne: new Throne(), down: [false, false], told: 0, said: '', mine: false, pushed: 0 }); } // host: room(), ME, peers, got(mine)
  get holder() { return this.throne.holder; }
  get master() { const r = this.host.room(); return !r || !r.connected() || r.hosting(); } // alone, or the host of the room
  hear(id) { if (this.master) this.throne.press(id, performance.now() / 1000); }
  listen(s) { const h = s.h; if (!this.master) this.throne.holder = typeof h === 'string' && h.length < 13 ? h : ''; }
  press() { this.pushed = performance.now(); if (this.master) this.hear(this.host.ME); else this.host.room().ask({ g: 'krillion', e: 'press' }); }
  touch(i, p) { const d = toShop(p).distanceTo(BUTTON), was = this.down[i]; this.down[i] = d < (was ? 0.3 : 0.2); if (this.down[i] && !was) this.press(); return this.down[i] && !was; } // a hand, in the world
  click(from, way) { const o = toShop(from), to = toShop(from.clone().add(way)).sub(o), far = BUTTON.clone().sub(o).dot(to); if (!(far > 0 && far < 2.5) || o.addScaledVector(to, far).distanceTo(BUTTON) > 0.22) return false; this.press(); return true; }
  build() {
    const g = new T.Group(), knob = this.knob = new T.Mesh(new T.CylinderGeometry(0.19, 0.21, 0.12, 24), new T.MeshBasicMaterial({ color: '#e0322b' })), show = new T.Mesh(new T.PlaneGeometry(2.6, 1.3), new T.MeshBasicMaterial({ map: this.reel.map, transparent: true }));
    knob.position.copy(BUTTON); show.position.set(-18.27, 1.75, 2.7); show.rotation.y = Math.PI / 2; g.add(knob, show); return g; }
  update(near) {
    const { ME, peers, got } = this.host, now = performance.now(); if (this.master) { this.throne.keep(new Set([ME, ...peers.keys()])); const r = this.host.room(); if (r && r.hosting() && (this.holder !== this.said || now - this.told > 1000)) { this.said = this.holder; this.told = now; r.tell({ g: 'krillion', h: this.holder }); } } // again every second, for whoever just came
    if (this.mine !== (this.holder === ME)) got(this.mine = !this.mine); if (near) { this.reel.step(); this.knob.position.y = BUTTON.y - (now - this.pushed < 200 ? 0.05 : 0); } }
}
