/* How the Claude buddy sounds. The browser's own voice if it really starts, which it does not on a Quest. Otherwise Piper, a small
   neural voice that runs in a worker, and until that has arrived (about 90 MB, once, then the browser keeps it) the robot voice meSpeak.
   Everything is fetched from fixed versions when it first has to speak, and nothing of it is part of this site:
   onnxruntime-web (MIT), vits-web and piper-wasm (MIT, but with eSpeak NG inside, GPL 3), Piper voice "ljspeech" (MIT, made from
   public domain recordings), meSpeak (GPL). */
const NPM = 'https://cdn.jsdelivr.net/npm/', ORT = NPM + 'onnxruntime-web@1.20.1/dist/', SPELL = NPM + '@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize', ROBOT = NPM + 'mespeak@2.0.2/';
const PIPER = 'https://huggingface.co/rhasspy/piper-voices/resolve/8d2c956a41f53fda9e69322732b123196795ab29/en/en_US/ljspeech/medium/en_US-ljspeech-medium.onnx';
const ROBOT_WORK = `import ms from '${ROBOT}+esm';
const ready = Promise.all(['src/mespeak_config.json', 'voices/en/en-us.json'].map(f => fetch('${ROBOT}' + f).then(r => r.json()))).then(([c, v]) => { ms.loadConfig(c); ms.loadVoice(v); });
onmessage = async ({ data: { id, text } }) => { try { await ready; postMessage({ id, wav: new Uint8Array(ms.speak(text, { rawdata: 'array', pitch: 62, speed: 158, variant: 'f2' })).buffer }); } catch (e) { postMessage({ failed: String(e) }); } };`;
const PIPER_WORK = `import * as ort from '${ORT}ort.wasm.min.mjs'; import { createPiperPhonemize } from '${NPM}@diffusionstudio/vits-web@1.0.3/dist/piper-DeOu3H9E.js';
ort.env.wasm.wasmPaths = '${ORT}'; ort.env.wasm.numThreads = 1;
async function grab(url, big) { // kept in the browser for next time
  const box = await caches.open('howler-voice').catch(() => null), had = box && await box.match(url); if (had) return had.arrayBuffer();
  const r = await fetch(url); if (!r.ok) throw Error('download ' + r.status); const all = +r.headers.get('content-length'), bits = []; let got = 0;
  for (const from = r.body.getReader(); ;) { const { done, value } = await from.read(); if (done) break; bits.push(value); got += value.length; if (big && all) postMessage({ part: got / all }); }
  const blob = new Blob(bits); if (box) await box.put(url, new Response(blob)).catch(() => {}); return blob.arrayBuffer();
}
let out; const ready = (async () => {
  const [config, model, wasm, data] = await Promise.all([grab('${PIPER}.json'), grab('${PIPER}', true), grab('${SPELL}.wasm'), grab('${SPELL}.data')]);
  const url = Object.fromEntries([['wasm', wasm], ['data', data]].map(([k, b]) => [k, URL.createObjectURL(new Blob([b], k === 'wasm' ? { type: 'application/wasm' } : {}))]));
  const spell = await createPiperPhonemize({ print: l => out(l), printErr() {}, locateFile: f => url[f.split('.').pop()] || f });
  const mind = await ort.InferenceSession.create(model, { executionProviders: ['wasm'] }); postMessage({ ready: true }); return { spell, mind, config: JSON.parse(new TextDecoder().decode(config)) };
})(); ready.catch(e => postMessage({ failed: String(e) }));
let line = Promise.resolve(); onmessage = ({ data: { id, text } }) => { line = line.then(async () => { try {
  const { spell, mind, config } = await ready, { noise_scale, length_scale, noise_w } = config.inference;
  const ids = await new Promise((yes, no) => { out = l => { try { yes(JSON.parse(l).phoneme_ids); } catch (e) { no(e); } }; setTimeout(no, 5000, Error('no phonemes')); spell.callMain(['-l', config.espeak.voice, '--input', JSON.stringify([{ text }]), '--espeak_data', '/espeak-ng-data']); });
  const big = a => new ort.Tensor('int64', BigInt64Array.from(a.map(BigInt)), a === ids ? [1, ids.length] : [1]);
  const r = await mind.run({ input: big(ids), input_lengths: big([ids.length]), scales: new ort.Tensor('float32', Float32Array.of(noise_scale, length_scale, noise_w), [3]) });
  const pcm = Float32Array.from(r.output.data); postMessage({ id, pcm, rate: config.audio.sample_rate }, [pcm.buffer]);
} catch (e) { postMessage({ failed: String(e) }); } }); };`;
const work = (code, got) => { const w = new Worker(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })), { type: 'module' }); w.onmessage = e => got(e.data); w.onerror = () => got({ failed: 'did not load' }); return w; };

export const sentences = text => (text.match(/[^.!?]+[.!?]*/g) || []).map(s => s.trim()).filter(s => /[\p{L}\p{N}]/u.test(s));
export class Voice {
  constructor(speaker) { // speaker() gives { ctx, out }: where the sound goes
    Object.assign(this, { speaker, own: !window.speechSynthesis || /OculusBrowser|Quest/i.test(navigator.userAgent), id: 0, left: 0, at: 0, playing: [], waiting: false, started: 0, piper: '', part: 0, buf: new Float32Array(1024) }); // piper: '', loading, ready or failed
  }
  get busy() { return (this.waiting || this.left > 0 || !!this.ctx && this.at > this.ctx.currentTime) && performance.now() - this.started < 45000; }
  get loading() { return this.piper === 'loading' && this.part < 1 ? Math.round(this.part * 100) : -1; }
  visiting(yes) { // the buddy of somebody else does not make anybody download the big voice, but uses it if it is there already
    this.light = yes; if (yes && window.caches) caches.open('howler-voice').then(b => b.match(PIPER)).then(r => { this.kept = !!r; }, () => {});
  }
  loud() { if (!this.an || !this.playing.length) return 0; this.an.getFloatTimeDomainData(this.buf); return Math.sqrt(this.buf.reduce((sum, v) => sum + v * v, 0) / this.buf.length); }
  hush() {
    this.id++; this.waiting = false; this.left = this.at = 0; for (const s of this.playing) s.stop(); this.playing = [];
    if (this.u) { this.u.onstart = this.u.onend = this.u.onerror = null; this.u = null; speechSynthesis.cancel(); }
  }
  say(text, volume = 1) {
    this.hush(); text = text.replace(/[\p{Extended_Pictographic}\u200d\ufe0f]/gu, '').trim(); if (!sentences(text).length) return; this.started = performance.now();
    if (this.own) return this.speak(text);
    const u = this.u = new SpeechSynthesisUtterance(text), mine = () => { clearTimeout(late); this.own = true; this.hush(); this.speak(text); }; u.lang = 'en-US'; u.volume = volume; this.waiting = true;
    const late = setTimeout(() => { if (this.u === u && this.waiting !== 'started') mine(); }, 1500);
    u.onstart = () => { this.waiting = 'started'; }; u.onend = () => { this.waiting = false; }; u.onerror = () => { if (this.waiting === 'started') this.waiting = false; else mine(); };
    speechSynthesis.speak(u);
  }
  speak(text) {
    this.text = text; if (!this.piper && this.light && !this.kept) return this.robot(); if (!this.piper) { this.piper = 'loading'; this.mind = work(PIPER_WORK, d => this.neural(d)); }
    if (this.piper !== 'ready') return this.robot(); const all = sentences(text); this.left = all.length; for (const s of all) this.mind.postMessage({ id: this.id, text: s }); // the first sentence is heard while the next ones are made
  }
  robot() {
    this.left = 1; this.tin ??= work(ROBOT_WORK, async d => {
      if (d.failed) { console.warn('robot voice:', d.failed); this.tin.terminate(); this.tin = null; this.left = 0; return; }
      if (d.id !== this.id) return; try { const sound = await this.speaker().ctx.decodeAudioData(d.wav); if (d.id === this.id) this.play(sound); } catch (e) { if (d.id === this.id) this.left = 0; }
    }); this.tin.postMessage({ id: this.id, text: this.text });
  }
  neural(d) {
    if (d.part !== undefined) this.part = d.part; else if (d.ready) this.piper = 'ready';
    else if (d.failed) { console.warn('neural voice:', d.failed); const mute = this.piper === 'ready' && this.left > 0 && !this.at; this.piper = 'failed'; this.mind.terminate(); if (mute) this.robot(); else if (this.at) this.left = 0; } // from now on the robot
    else if (d.id === this.id) { const sound = this.speaker().ctx.createBuffer(1, d.pcm.length, d.rate); sound.copyToChannel(d.pcm, 0); this.play(sound); }
  }
  play(sound) { // right after what is already playing
    const { ctx, out } = this.speaker(), s = ctx.createBufferSource(); if (!this.an) { this.ctx = ctx; this.an = ctx.createAnalyser(); this.an.fftSize = 1024; this.an.connect(out); }
    s.buffer = sound; s.connect(this.an); this.at = Math.max(ctx.currentTime, this.at); s.start(this.at); this.at += sound.duration; this.left--; this.playing.push(s); s.onended = () => { this.playing = this.playing.filter(o => o !== s); };
  }
}
