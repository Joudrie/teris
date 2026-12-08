// Cuts the recorded shots into the 30 s trailer: frames (with a white flash on each cut),
// a soundtrack rendered offline from the game's own music and sound effects, then H.264.
//   node tools/trailer/make.mjs <framesDir> <out.mp4>
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { launch, serve } from '../browser/lib.mjs';

const SRC = process.argv[2];
const OUT = process.argv[3] || 'trailer.mp4';
const FPS = 30, TOTAL = 30;
const WORK = path.join(SRC, '_cut');

// [shot, from s, to s, flash on entry]
const EDIT = [
  ['combo', 0.0, 2.33, false],
  ['blaze', 0.15, 2.1, true],
  ['glass', 0.15, 1.9, true],
  ['hammer', 0.15, 1.9, true],
  ['melt', 0.15, 1.87, true],
  ['freeze', 0.15, 1.8, true],
  ['burn', 0.15, 2.07, true],
  ['win', 0.1, 1.3, true],
  ['win', 2.45, 4.8, true],
  ['map', 0.0, 3.2, true],
  ['sand', 0.1, 4.33, true],
  ['end', 0.1, 4.4, true],
];

// 1. Frame list.
const frames = [];
const sfx = [];
for (const [shot, a, b, flash] of EDIT) {
  const dir = path.join(SRC, shot);
  const all = fs.readdirSync(dir).filter((f) => f.endsWith('.jpg')).sort();
  const i0 = Math.round(a * FPS), i1 = Math.min(all.length, Math.round(b * FPS));
  const start = frames.length / FPS;
  for (let i = i0; i < i1; i++) frames.push({ file: path.join(dir, all[i]), flash: flash ? Math.max(0, 1 - (i - i0) / 4) : 0 });
  for (const e of JSON.parse(fs.readFileSync(path.join(dir, 'sfx.json'), 'utf8'))) {
    if (e.t >= a && e.t < b) sfx.push({ ...e, t: start + e.t - a });
  }
}
const hold = TOTAL * FPS - frames.length;
const last = frames[frames.length - 1];
for (let i = 0; i < hold; i++) frames.push({ file: last.file, flash: 0 });
const cuts = [];
{ let t = 0; for (const [shot, a, b] of EDIT) { cuts.push([shot, t.toFixed(2)]); t += (Math.min(b, 99) - a); } }
console.log(`${frames.length} frames, hold ${hold} on the end card, ${sfx.length} sounds`);

fs.rmSync(WORK, { recursive: true, force: true });
fs.mkdirSync(WORK, { recursive: true });
const list = frames.map((f, i) => ({ src: f.file, dst: path.join(WORK, `c${String(i).padStart(4, '0')}.jpg`), flash: f.flash }));
fs.writeFileSync(path.join(WORK, 'list.json'), JSON.stringify(list));
execFileSync('python3', ['-c', `
import json, sys
from PIL import Image
for f in json.load(open(sys.argv[1])):
    im = Image.open(f['src']).convert('RGB')
    if f['flash'] > 0: im = Image.blend(im, Image.new('RGB', im.size, (255, 250, 235)), f['flash'] * 0.85)
    im.save(f['dst'], quality=95)
`, path.join(WORK, 'list.json')], { stdio: 'inherit' });

// 2. Soundtrack: the real sound.js on an OfflineAudioContext whose clock is the fake clock.
const server = await serve();
const browser = await launch();
const page = await (await browser.newContext()).newPage();
page.on('pageerror', (e) => console.error('pageerror', String(e)));
await page.route('**/__audio.html', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>audio</title>' }));
await page.clock.install();
await page.goto(`${server.url}__audio.html`);
await page.evaluate(([total]) => {
  const t0 = performance.now();
  window.AudioContext = function () {
    const ac = new OfflineAudioContext(2, Math.ceil(48000 * total), 48000);
    Object.defineProperty(ac, 'currentTime', { get: () => (performance.now() - t0) / 1000 });
    window.__oac = ac;
    return ac;
  };
}, [TOTAL + 0.5]);
await page.evaluate(async ([events, total]) => {
  const snd = await import('./src/sound.js');
  window.__snd = snd;
  snd.initSound(false, { music: true });
  snd.unlock();
  snd.setMusicMood('play');
  snd.setIntensity(0.45);
  for (const e of events) setTimeout(() => snd.play(e.name, e.e || undefined), Math.max(0, e.t * 1000));
  // Music builds through the montage, opens up for the win, and settles on the end card.
  setTimeout(() => snd.setIntensity(0.8), 6000);
  setTimeout(() => snd.setIntensity(1), 11000);
  setTimeout(() => snd.setMusicMood('map'), total * 1000 - 4600);
  setTimeout(() => snd.play('unlock'), total * 1000 - 4300);
  setTimeout(() => snd.play('star', { n: 3 }), total * 1000 - 3900);
}, [sfx, TOTAL]);
await page.clock.runFor(TOTAL * 1000 + 300);
const wav = await page.evaluate(async () => {
  const buf = await window.__oac.startRendering();
  const n = buf.length, ch = [buf.getChannelData(0), buf.getChannelData(1)];
  let peak = 0;
  for (const c of ch) for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(c[i]));
  const g = peak > 0 ? Math.min(4, 0.89 / peak) : 1;
  const out = new DataView(new ArrayBuffer(44 + n * 4));
  const str = (o, s) => { for (let i = 0; i < s.length; i++) out.setUint8(o + i, s.charCodeAt(i)); };
  str(0, 'RIFF'); out.setUint32(4, 36 + n * 4, true); str(8, 'WAVEfmt '); out.setUint32(16, 16, true);
  out.setUint16(20, 1, true); out.setUint16(22, 2, true); out.setUint32(24, 48000, true); out.setUint32(28, 192000, true);
  out.setUint16(32, 4, true); out.setUint16(34, 16, true); str(36, 'data'); out.setUint32(40, n * 4, true);
  for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) out.setInt16(44 + i * 4 + k * 2, Math.max(-1, Math.min(1, ch[k][i] * g)) * 32767, true);
  let s = '';
  const u = new Uint8Array(out.buffer);
  for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768));
  return { b64: btoa(s), peak, gain: g };
});
console.log(`audio peak ${wav.peak.toFixed(3)}, gain ${wav.gain.toFixed(2)}`);
fs.writeFileSync(path.join(WORK, 'audio.wav'), Buffer.from(wav.b64, 'base64'));
await browser.close();
server.srv.close();

// 3. Encode.
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(WORK, 'c%04d.jpg'), '-i', path.join(WORK, 'audio.wav'),
  '-af', `afade=t=out:st=${TOTAL - 0.8}:d=0.8`, '-c:v', 'libx264', '-preset', 'slow', '-crf', '19', '-pix_fmt', 'yuv420p', '-profile:v', 'high',
  '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-t', String(TOTAL), OUT], { stdio: 'inherit' });
console.log('cuts', JSON.stringify(cuts));
console.log(`wrote ${OUT}`);
