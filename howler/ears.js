/* Push to talk for the Claude buddy. The recording is turned into words by Whisper on this device (transformers.js in a worker)
   and never leaves it. The browser's own speech-to-text is not used on purpose: Chrome and Edge send the sound to their makers.
   Library and model (about 45 MB) come from fixed versions, only when somebody first talks, and the browser keeps them. */
const LIB = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.5/dist/transformers.min.js', MODEL = 'onnx-community/whisper-tiny.en', VERSION = '794207fec2761281fe63a23a94b7e9f53a4efbc1', LONGEST = 25000;
const WORK = `import { pipeline, env } from '${LIB}'; env.allowLocalModels = false; let ears;
onmessage = async e => { try {
  ears ??= pipeline('automatic-speech-recognition', '${MODEL}', { revision: '${VERSION}', dtype: 'q8', device: 'wasm', progress_callback: p => { if (p.status === 'progress' && /decoder/.test(p.file) && p.total) postMessage({ part: p.loaded / p.total }); } });
  const r = await (await ears)(e.data, { no_repeat_ngram_size: 4, max_new_tokens: 120 }); postMessage({ text: String(r.text) });
} catch (e) { ears = null; postMessage({ failed: String(e) }); } };`;

// Whisper notes noises in brackets, repeats itself when unsure, calls silence "you", and does not know its own name
export function tidy(text) {
  const t = text.replace(/\[[^\]]*\]|\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim().replace(/\b(\w.{0,40}?)(?:[\s,.!?]+\1\b){2,}/gi, '$1')
    .replace(/\b(clod|clawed|claud|clawd|klaud)\b/gi, 'Claude').replace(/^((?:hi|hey|hello|ok|okay)[, ]+)?cloud\b/i, '$1Claude');
  return /[a-z0-9]/i.test(t) && !/^(you|thank you|thanks for watching)[.!]?$/i.test(t) ? t.slice(0, 300) : '';
}
export class Ears {
  constructor({ mic, changed, heard, trouble }) { Object.assign(this, { mic, changed, heard, trouble, state: 'idle', part: 0 }); } // state: idle, asking, recording or thinking
  set(state) { this.state = state; this.changed(state); }
  press() { if (this.state === 'idle') this.start(); else if (this.state === 'recording') this.rec.stop(); }
  async start() {
    const turn = this.turn = {}; this.set('asking'); let stream;
    try {
      stream = await this.mic(); if (turn !== this.turn) return stream.getTracks().forEach(t => t.stop());
      const rec = this.rec = new MediaRecorder(stream), bits = []; rec.ondataavailable = e => bits.push(e.data);
      rec.onstop = () => { clearTimeout(this.timer); stream.getTracks().forEach(t => t.stop()); if (turn === this.turn) this.think(new Blob(bits), turn); };
      rec.start(); this.timer = setTimeout(() => this.press(), LONGEST); this.set('recording');
    } catch (e) { if (stream) stream.getTracks().forEach(t => t.stop()); if (turn === this.turn) this.fail('I could not use the microphone.'); }
  }
  async think(blob, turn) {
    this.set('thinking');
    try {
      const sound = (await new OfflineAudioContext(1, 1, 16000).decodeAudioData(await blob.arrayBuffer())).getChannelData(0).slice(); if (turn !== this.turn) return; // decoding also brings it to Whisper's 16 kHz
      let loud = 0; for (let i = 0; i + 320 <= sound.length; i += 320) { let sum = 0; for (let k = i; k < i + 320; k++) sum += sound[k] ** 2; loud = Math.max(loud, Math.sqrt(sum / 320)); }
      if (loud < 0.004) return this.fail('I did not hear anything.');
      const gain = Math.min(8, Math.max(1, 0.2 / loud)); if (gain > 1) for (let i = 0; i < sound.length; i++) sound[i] = Math.max(-1, Math.min(1, sound[i] * gain));
      this.work().postMessage(sound, [sound.buffer]);
    } catch (e) { if (turn === this.turn) this.fail('I could not listen to that.'); }
  }
  work() {
    if (this.worker) return this.worker; const url = URL.createObjectURL(new Blob([WORK], { type: 'text/javascript' })), w = this.worker = new Worker(url, { type: 'module' });
    const broken = () => { w.terminate(); this.worker = null; if (this.state === 'thinking') this.fail('My ears did not load. Try the buttons.'); };
    w.onerror = broken; w.onmessage = ({ data }) => {
      if (data.failed) return broken(); if (this.state !== 'thinking') return; if (data.part !== undefined) { this.part = data.part; return this.changed('thinking'); }
      const text = tidy(data.text); if (!text) return this.fail('I did not catch that.'); this.set('idle'); this.heard(text);
    };
    return w;
  }
  fail(why) { this.set('idle'); this.trouble(why); }
  stop() { // forget what is being said. A worker that is busy with it goes too, or its answer would turn up later
    this.turn = null; if (this.state === 'recording') this.rec.stop(); else if (this.state === 'thinking' && this.worker) { this.worker.terminate(); this.worker = null; } this.set('idle');
  }
}
