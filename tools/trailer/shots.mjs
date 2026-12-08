// The trailer's shots. Each records a folder of frames (30 fps) plus the sounds it played.
//   node tools/trailer/shots.mjs [outDir] [shot ...]
import path from 'node:path';
import { open, close, shotPage, FPS } from './rig.mjs';
import { STAGE } from './stage.js';
import { sandBoard } from './sandboard.js';

const OUT = process.argv[2] || 'trailer-frames';
const only = process.argv.slice(3);

// A pixel caption on a wood plank, dropped in over the top of the screen.
const CAPTION = ([text, sub, top]) => {
  document.getElementById('tcap')?.remove();
  if (!text) return;
  if (!document.getElementById('tcapcss')) {
    const st = document.createElement('style');
    st.id = 'tcapcss';
    st.textContent = `
#tcap{position:fixed;left:0;right:0;z-index:99;display:flex;flex-direction:column;align-items:center;pointer-events:none}
#tcap b{font-family:'Jersey 10',monospace;font-weight:400;font-size:46px;line-height:.82;padding:9px 22px 5px;color:#2e1803;text-shadow:0 2px 0 rgba(255,236,205,.55);
 background:linear-gradient(#d39a5c,#b9773c) padding-box,var(--tex-wood) 0 0/24px 24px border-box;border:5px solid transparent;image-rendering:pixelated;
 box-shadow:0 8px 0 rgba(0,0,0,.35),0 14px 30px rgba(0,0,0,.35);clip-path:var(--chamfer);animation:tcapdrop 520ms cubic-bezier(.55,0,1,.45) both;white-space:nowrap;min-width:336px;text-align:center}
#tcap small{margin-top:8px;font-family:Silkscreen,monospace;font-size:12px;letter-spacing:1px;text-transform:uppercase;color:#fff3d6;background:#16171c;padding:5px 10px 3px;
 box-shadow:0 4px 0 rgba(0,0,0,.35);animation:tcaprise 420ms 260ms cubic-bezier(.2,.8,.3,1) both}
@keyframes tcapdrop{0%{transform:translateY(-140px);opacity:0}55%{transform:none;opacity:1}70%{transform:scale(1.06,.88)}86%{transform:translateY(-3px) scale(.99,1.02)}100%{transform:none}}
@keyframes tcaprise{from{transform:translateY(18px);opacity:0}}`;
    document.head.appendChild(st);
  }
  const d = document.createElement('div');
  d.id = 'tcap';
  d.style.top = `${top ?? 14}px`;
  d.innerHTML = `<b>${text}</b>${sub ? `<small>${sub}</small>` : ''}`;
  document.body.appendChild(d);
};

const key = (s, k) => s.page.keyboard.press(k);
const cap = (s, text, sub, top) => s.page.evaluate(CAPTION, [text, sub, top]);
const stage = (s, o) => s.page.evaluate(STAGE, o);

const SHOTS = {
  // Night sky at the top of the tower: water onto a field of fire, combo words climbing.
  async combo(s) {
    await stage(s, { level: 1, board: [{ m: 'fire', x: 0, y: 16, w: 12, h: 4 }], piece: { mats: ['water'], x: 4, shape: 0, y: 3 }, next: ['water'] });
    await s.tick(200);
    await cap(s, 'Fire meets water');
    await s.recSec(0.35); await key(s, ' ');
    await s.recSec(0.45); await key(s, 'ArrowLeft'); await key(s, 'ArrowLeft'); await key(s, ' ');
    await s.recSec(1.5);
  },
  async blaze(s) {
    await stage(s, { level: 10, meter: 1, keepStart: true, piece: { mats: ['fire'], x: 4, y: 2 } });
    await s.tick(300);
    await cap(s, 'Unleash powers');
    await s.recSec(0.3); await key(s, 'f');
    await s.recSec(1.8);
  },
  async glass(s) {
    await stage(s, { level: 5, keepStart: true, piece: { mats: ['stone'], x: 4, y: 2 } });
    await s.tick(300);
    await cap(s, 'Shatter glass');
    await s.recSec(0.3); await key(s, ' ');
    await s.recSec(1.6);
  },
  async melt(s) {
    await stage(s, { level: 30, board: [{ m: 'ice', x: 0, y: 15, w: 12, h: 5 }], piece: { mats: ['fire'], shape: 0, x: 4, y: 4 }, next: ['fire'] });
    await s.tick(300);
    await cap(s, 'Melt the ice');
    await s.recSec(0.25); await key(s, ' ');
    await s.recSec(0.5); await key(s, 'ArrowUp'); await key(s, 'ArrowRight'); await key(s, 'ArrowRight'); await key(s, 'ArrowRight'); await key(s, ' ');
    await s.recSec(1.1);
  },
  async hammer(s) {
    await stage(s, { level: 15, meter: 1, board: [{ m: 'glass', x: 1, y: 15, w: 10, h: 1 }, { m: 'stone', x: 0, y: 16, w: 3, h: 4 }, { m: 'brick', x: 3, y: 17, w: 6, h: 3 }, { m: 'stone', x: 9, y: 16, w: 3, h: 4 }, { m: 'wood', x: 3, y: 16, w: 6, h: 1 }], piece: { mats: ['stone'], x: 4, y: 2 } });
    await s.tick(300);
    await cap(s, 'Smash it all');
    await s.recSec(0.3); await key(s, 'f');
    await s.recSec(1.6);
  },
  async freeze(s) {
    await stage(s, { level: 75, meter: 1, board: [{ m: 'water', x: 0, y: 13, w: 12, h: 7 }, { m: 'ice', x: 2, y: 11, w: 8, h: 2 }], piece: { mats: ['fire'], x: 4, y: 2 } });
    await s.tick(500);
    await cap(s, 'Deep freeze');
    await s.recSec(0.3); await key(s, 'f');
    await s.recSec(1.5);
  },
  async burn(s) {
    await stage(s, { level: 92, board: [{ m: 'wood', x: 0, y: 12, w: 12, h: 8 }], piece: { mats: ['fire'], shape: 0, x: 4, y: 3 }, next: ['fire'] });
    await s.tick(300);
    await cap(s, 'Burn it down');
    await s.recSec(0.25); await key(s, ' ');
    await s.recSec(0.4); await key(s, 'ArrowLeft'); await key(s, 'ArrowLeft'); await key(s, 'ArrowLeft'); await key(s, 'ArrowLeft'); await key(s, ' ');
    await s.recSec(1.4);
  },
  async win(s) {
    await stage(s, { level: 99, board: [{ m: 'fire', x: 0, y: 17, w: 12, h: 3 }], piece: { mats: ['water'], x: 4, shape: 0, y: 6 }, drained: 'near' });
    await s.tick(300);
    await s.recSec(0.2); await key(s, ' ');
    await s.recSec(4.6);
  },
  async map(s) {
    await s.page.evaluate(async () => {
      const session = await import('./src/session.js');
      const sess = window.mb.sess;
      sess.level = 15;
      sess.store.set('mb_level', 15);
      sess.store.set('mb_best', 15);
      session.openHome(sess);
    });
    await s.tick(50);
    await cap(s, '100 floors to fall', 'From the stars to the street', 64);
    await s.recSec(3.2);
  },
  async sand(s) {
    await s.page.evaluate(`window.sandBoard = ${sandBoard.toString()}`);
    await s.page.evaluate(() => {
      document.getElementById('home').hidden = false;
      window.mb.sess.home = true;
      window.mb.sand.show();
      const st = window.mb.sand.state;
      sandBoard(st);
      st.piece = { shape: [[0, 0], [1, 0], [2, 0], [3, 0]], color: 0, x: 30, y: 6 };
      st.next = { shape: [[0, 0], [1, 0], [2, 0], [1, 1]], color: 2 };
    });
    await s.tick(400);
    await cap(s, 'New: Sand mode', 'Link one color wall to wall', 92);
    await s.recSec(0.45); await key(s, 'ArrowLeft');
    await s.recSec(0.2); await key(s, 'ArrowLeft');
    await s.recSec(0.35); await key(s, ' ');
    await s.recSec(3.3);
  },
  async end(s) {
    await s.page.evaluate(async () => {
      const session = await import('./src/session.js');
      const sess = window.mb.sess;
      session.openHome(sess);
    });
    await s.tick(200);
    await s.page.evaluate(() => {
      document.getElementById('mapScroll').scrollTop = 0;
      const d = document.createElement('div');
      d.id = 'tend';
      d.innerHTML = `<style>
#home .map-side,#home .map-hud,#home .map-dock{opacity:0;transition:none}
#home .map-logo{opacity:0}
#tend .map-logo{position:absolute;top:190px;animation:tlogo 700ms cubic-bezier(.2,.8,.3,1) both}
#tend .map-logo b{font-size:70px}
#tend .map-logo small{font-family:Silkscreen,monospace;font-size:12px;padding:4px 10px 2px}
@keyframes tlogo{0%{transform:translateY(-260px);opacity:0}55%{transform:none;opacity:1}70%{transform:scale(1.05,.9)}86%{transform:translateY(-4px)}100%{transform:none}}
#home .node,#home .map-path{opacity:.35}
#tend{position:fixed;inset:0;z-index:98;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding-bottom:70px;gap:14px;
 background:linear-gradient(rgba(10,12,24,.2),rgba(10,12,24,.45) 40%,rgba(10,12,24,.85) 75%);animation:tfade 500ms ease-out both}
#tend .play{font-family:'Jersey 10',monospace;font-size:52px;line-height:.8;color:#fff;padding:14px 34px 8px;border:5px solid transparent;
 background:linear-gradient(#f2701f,#c2410c) padding-box,var(--tex-fire) 0 0/24px 24px border-box;text-shadow:0 3px 0 rgba(110,30,0,.8);
 clip-path:var(--chamfer);animation:tdrop 560ms 250ms cubic-bezier(.55,0,1,.45) both}
#tend .url{font-family:Silkscreen,monospace;font-size:15px;color:#fff3d6;background:#16171c;padding:7px 12px 5px;letter-spacing:.5px;animation:trise 420ms 650ms cubic-bezier(.2,.8,.3,1) both}
#tend .sub{font-family:'Space Grotesk',sans-serif;font-weight:700;font-size:15px;color:#fff3d6;text-shadow:0 2px 0 rgba(0,0,0,.6);animation:trise 420ms 500ms cubic-bezier(.2,.8,.3,1) both}
@keyframes tfade{from{opacity:0}} @keyframes trise{from{transform:translateY(20px);opacity:0}}
@keyframes tdrop{0%{transform:translateY(-200px);opacity:0}55%{transform:none;opacity:1}70%{transform:scale(1.08,.86)}86%{transform:translateY(-4px)}100%{transform:none}}
</style><div class="map-logo"><b>TUMBLEDOWN</b><small>Sky tower · 100 floors</small></div><div class="sub">Free in your browser · no download</div><div class="play">Play now</div><div class="url">joudrie.github.io/teris</div>`;
      document.body.appendChild(d);
    });
    await s.recSec(4.4);
  },
};

// Per-shot page options: the map shot boots on floor 14 so it can tumble down to 15.
const PAGE = {
  map: { storage: { mb_level: 14, mb_best: 14, mb_stars: [0, 3, 3, 2, 3, 3, 3, 2, 3, 3, 3, 3, 2, 3, 3] } },
  end: { storage: { mb_level: 15, mb_best: 15, mb_stars: [0, 3, 3, 2, 3, 3, 3, 2, 3, 3, 3, 3, 2, 3, 3] } },
};

await open();
for (const [name, fn] of Object.entries(SHOTS)) {
  if (only.length && !only.includes(name)) continue;
  const s = await shotPage('?debug', { storage: { mb_seen_power: true, ...(PAGE[name]?.storage || {}) } });
  await s.start(path.join(OUT, name));
  const t = Date.now();
  await fn(s);
  const sfx = await s.done();
  console.log(`${name}: ${s.n} frames (${(s.n / FPS).toFixed(2)} s), ${sfx.length} sounds, ${((Date.now() - t) / 1000).toFixed(0)} s`);
}
await close();
