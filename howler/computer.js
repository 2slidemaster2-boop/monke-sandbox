/* The shop's computer: pages for the player's name, fur colour, room and microphone. Its keys are in shop.js. Nothing changes before ENTER. */
import * as T from '../cubes/three.module.min.js';
import { keys } from './shop.js?v=13';
import { slapped, INK, ink, merge } from './hats.js?v=5';

export const PAGES = ['NAME', 'COLOR', 'ROOM', 'MIC'], MICS = ['ON', 'OFF', 'PUSH TO TALK'];
const LONG = { NAME: 14, ROOM: 12 }, hex = n => Math.round(n * 255 / 9).toString(16).padStart(2, '0');
export const mix = digits => digits && '#' + digits.map(hex).join(''); // three numbers from 0 to 9, or null for the fur's own colour
export const isColour = c => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);
export class Computer {
  constructor(host) { Object.assign(this, { host, page: 'NAME', held: [-1, -1], last: [-9, -9], channel: 0, said: '', saidT: 0 }); this.load(); } // host: now() tells { name, colour, room, status, mic }, set(page, value) applies one
  load() { // what is on the page before anything is typed
    const is = this.host.now(); this.channel = 0;
    this.draft = { NAME: is.name, COLOR: is.colour ? [1, 3, 5].map(i => Math.round(parseInt(is.colour.slice(i, i + 2), 16) * 9 / 255)) : null, ROOM: '', MIC: Math.max(0, MICS.indexOf(is.mic)) }[this.page];
  }
  press(key, t) {
    const p = this.page; this.said = '';
    if (key === '<' || key === '>') { this.page = PAGES[(PAGES.indexOf(p) + (key === '<' ? 3 : 1)) % 4]; return this.load(); }
    if (key === 'ENTER') { this.host.set(p, p === 'COLOR' ? mix(this.draft) || '' : p === 'MIC' ? MICS[this.draft] : this.draft.trim()); this.said = p === 'ROOM' ? 'JOINING' : 'DONE'; this.saidT = t; if (p !== 'MIC') this.load(); return; } // the microphone may take a moment
    if (p === 'MIC') { if ('123'.includes(key)) this.draft = key - 1; }
    else if (p === 'COLOR') {
      if (key === 'DEL') this.draft = null; else if ('RGB'.includes(key)) this.channel = 'RGB'.indexOf(key);
      else if (/^[0-9]$/.test(key)) { this.draft ??= [6, 5, 3]; this.draft[this.channel] = +key; this.channel = (this.channel + 1) % 3; } // near the fur's own colour
    } else if (key === 'DEL') this.draft = this.draft.slice(0, -1);
    else if (this.draft.length < LONG[p] && !(p === 'ROOM' && key === 'SPACE')) this.draft += key === 'SPACE' ? ' ' : key;
  }
  touch(hand, gaps, t) { // the key this hand just smacked, or ''. Scaled so that a hand has to lift 10 cm between two keys: sliding over them types nothing
    const i = slapped(this.held, hand, gaps.map(g => g * 1.25)); if (i < 0 || t - this.last[hand] < 0.12) return ''; this.last[hand] = t; this.press(keys[i].key, t); return keys[i].key;
  }
  build() { // in metres of the shop
    const page = (w, h) => { const c = document.createElement('canvas'), map = new T.CanvasTexture(c); c.width = w; c.height = h; map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4; return { g: c.getContext('2d'), map }; }, { g, map } = page(1104, 360), m = new T.Matrix4(), ONE = new T.Vector3(1, 1, 1);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const sides = [], tops = []; for (const { key, u, v, w, h, p, q } of keys) {
      const x = (u + 0.92) * 600, y = (0.3 - v) * 600, W = w * 600, H = h * 600, wide = key.length > 1; g.fillStyle = { ENTER: '#2c8a3d', DEL: '#b5342b', '<': '#2d6fb5', '>': '#2d6fb5' }[key] || '#e9e4d4'; g.fillRect(x - W / 2, y - H / 2, W, H); g.fillStyle = g.fillStyle === '#e9e4d4' ? '#1a2521' : '#ffffff'; g.font = `bold ${wide ? 40 : 54}px system-ui,sans-serif`; g.fillText({ '<': '\u25c4', '>': '\u25ba' }[key] || key, x, y + 3);
      const top = new T.PlaneGeometry(w, h).translate(0, 0, 0.0205), uv = top.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, (x + (uv.getX(i) - 0.5) * W) / 1104, 1 - (y + (0.5 - uv.getY(i)) * H) / 360); m.compose(p, q, ONE); tops.push(top.applyMatrix4(m)); sides.push(ink(new T.BoxGeometry(w, h, 0.04), '#8f8a7c').applyMatrix4(m));
    }
    const all = new T.Group(), screen = page(560, 400), glass = new T.Mesh(new T.PlaneGeometry(0.7, 0.5), new T.MeshBasicMaterial({ map: screen.map })); glass.position.set(-2.03, 1.55, -1.85); glass.rotation.y = Math.PI / 2; // in the monitor of the design
    all.add(new T.Mesh(merge(sides), INK), new T.Mesh(merge(tops), new T.MeshLambertMaterial({ map })), glass); this.pic = screen; this.shown = ''; return all;
  }
  update(t) { // painted again only when something on it changes
    if (this.said && t - this.saidT > 3) this.said = ''; const is = this.host.now(), { page, draft, said, channel } = this, now = JSON.stringify([page, draft, said, channel, is]); if (now === this.shown) return; this.shown = now;
    const { g, map } = this.pic, write = (text, y, size, colour = '#5cf26b', x = 280, align = 'center') => { g.font = `bold ${size}px ui-monospace,Consolas,monospace`; g.fillStyle = colour; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(text, x, y, 530); };
    g.fillStyle = '#07130b'; g.fillRect(0, 0, 560, 400); PAGES.forEach((p, i) => { if (p === page) { g.fillStyle = '#5cf26b'; g.fillRect(i * 140 + 4, 6, 132, 50); } write(p, 32, 34, p === page ? '#07130b' : '#2f8a3b', i * 140 + 70); });
    const typed = draft + '_', dim = '#9fd8a6';
    if (page === 'NAME') { write('YOUR NAME', 110, 34, dim); write(typed, 190, 60); write('SHOWN OVER YOUR HEAD', 275, 30, dim); }
    if (page === 'ROOM') { write('NOW IN: ' + is.room, 100, 34, dim); write(is.status, 142, 28, dim); write(typed, 210, 60); write('SAME CODE = SAME ROOM', 275, 30, dim); write('EMPTY = PUBLIC LOBBY', 312, 30, dim); }
    if (page === 'MIC') { MICS.forEach((m, i) => write(`${i === draft ? '>' : ' '} ${i + 1} ${m}`, 120 + i * 62, 46, i === draft ? '#5cf26b' : '#2f8a3b', 60, 'left')); write('NOW: ' + is.mic, 312, 32, dim); }
    if (page === 'COLOR') {
      g.fillStyle = mix(draft) || '#b48f58'; g.fillRect(40, 90, 150, 150); if (draft) draft.forEach((n, i) => write(`${i === channel ? '>' : ' '} ${'RGB'[i]} ${n}`, 110 + i * 55, 50, ['#ff6b5e', '#5cf26b', '#7aa8ff'][i], 250, 'left')); else write('OWN FUR', 165, 50, '#f1ead9', 370);
      write('R G B, THEN 0 TO 9', 275, 30, dim); write('DEL = YOUR OWN FUR', 312, 30, dim);
    }
    write(said || 'ENTER TO APPLY', 364, 36, said ? '#ffd36b' : '#5cf26b'); map.needsUpdate = true;
  }
}
