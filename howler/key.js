/* Who is an admin. admin-code.html turns a secret code into a blob for admins.js: a public key, and its private key locked with the code. Typing the code on the
   shop's computer unlocks the private key on this device only. What an admin does is signed with it, and everybody else checks that with the public key.
   Every signed text names who sent it, the room, a number that only goes up, and a number each receiver made up for this visit, so an old one is never any use. */
const subtle = () => globalThis.crypto.subtle, bytes = new TextEncoder(), EC = { name: 'ECDSA', namedCurve: 'P-256' }, SIGN = { name: 'ECDSA', hash: 'SHA-256' }, TURNS = 600000;
const pack = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), unpack = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
export const LEAST = 14, MOST = 40; // letters in a code: the blob is public, so a short one could be guessed
export const tidy = s => String(s).toUpperCase().replace(/[^A-Z0-9 -]/g, '').replace(/ +/g, ' ').trim(); // only what the shop's computer can type
export const weak = s => { const t = tidy(s); return t.length < LEAST ? `At least ${LEAST} letters and numbers` : t.length > MOST ? `At most ${MOST}` : new Set(t).size < 7 ? 'Use more different letters' : ''; };
export const nonce = () => pack(crypto.getRandomValues(new Uint8Array(9)));
async function lock(code, salt) { return subtle().deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: TURNS }, await subtle().importKey('raw', bytes.encode(tidy(code)), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); }
export async function make(code) { // the blob: version.public.salt.iv.locked private key
  if (weak(code)) throw Error(weak(code)); const pair = await subtle().generateKey(EC, true, ['sign', 'verify']), salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  return ['v1', ...[await subtle().exportKey('raw', pair.publicKey), salt, iv, await subtle().encrypt({ name: 'AES-GCM', iv }, await lock(code, salt), await subtle().exportKey('pkcs8', pair.privateKey))].map(pack)].join('.');
}
const parts = blob => { const a = String(blob || '').trim().split('.'); return a.length === 5 && a[0] === 'v1' ? a.slice(1).map(unpack) : null; };
export async function unlock(code, blob) { // the private key, which can sign but never be read, or null for a wrong code
  try { const [, salt, iv, shut] = parts(blob); return await subtle().importKey('pkcs8', await subtle().decrypt({ name: 'AES-GCM', iv }, await lock(code, salt), shut), EC, false, ['sign']); } catch (e) { return null; }
}
const known = new Map(), publicKey = blob => { if (!known.has(blob)) known.set(blob, (async () => subtle().importKey('raw', parts(blob)[0], EC, false, ['verify']))().catch(() => null)); return known.get(blob); };
const text = s => bytes.encode('howler-admin-1 ' + s);
export const sign = async (key, s) => pack(await subtle().sign(SIGN, key, text(s)));
export const check = async (blob, s, mark) => { try { const key = await publicKey(blob); return !!key && await subtle().verify(SIGN, key, unpack(mark), text(s)); } catch (e) { return false; } };

// reads what friends sign. admins: as in admins.js. last: the highest number so far of everybody who ever proved to be one
export class Gate {
  constructor(admins, mine = nonce()) { Object.assign(this, { admins, nonce: mine, last: new Map() }); }
  async read(from, j, me, room) { // the checked body { r: role, s: state, e: events }, or null
    if (!Array.isArray(j) || j.length !== 2 || j.some(x => typeof x !== 'string') || j[0].length > 3000 || j[1].length > 120) return null;
    let b; try { b = JSON.parse(j[0]); } catch (e) { return null; } if (!b || typeof b !== 'object' || !Object.hasOwn(this.admins, b.r) || !this.admins[b.r]) return null;
    if (b.id !== from || b.c !== room || !Number.isSafeInteger(b.n) || !b.w || b.w[me] !== this.nonce || !(b.n > (this.last.get(from) ?? -1))) return null;
    if (!await check(this.admins[b.r], ...j) || !(b.n > (this.last.get(from) ?? -1))) return null; this.last.set(from, b.n); return b;
  }
}
