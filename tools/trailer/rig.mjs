// Frame-exact capture of the live game for the trailer. The page runs on Playwright's fake
// clock: every output frame advances game time by exactly 1/30 s, and CSS/Web animations are
// pinned to the same clock, so the footage is smooth however slow the screenshots are.
import fs from 'node:fs';
import path from 'node:path';
import { launch, serve } from '../browser/lib.mjs';

export const FPS = 30;
export const W = 360, H = 640, DPR = 3; // 1080 x 1920

let browser, server;
export async function open() {
  server = await serve();
  browser = await launch();
  return server.url;
}
export async function close() { await browser.close(); server.srv.close(); }

// Sound effects are logged with their game-clock time so the soundtrack can be rebuilt later.
async function logSounds(page) {
  await page.route(/\/src\/sound\.js/, async (route) => {
    const r = await route.fetch();
    let body = await r.text();
    body = body.replace('export function play(name, e) {', 'export function play(name, e) {\n  if (typeof window !== "undefined" && window.__sfx) window.__sfx.push([name, e ? JSON.parse(JSON.stringify(e)) : null, performance.now()]);');
    await route.fulfill({ response: r, body, headers: { ...r.headers(), 'content-type': 'text/javascript' } });
  });
}

export async function shotPage(query, { storage = {} } = {}) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DPR, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.error('pageerror', String(e)));
  await logSounds(page);
  await page.addInitScript((st) => {
    window.__sfx = [];
    for (const [k, v] of Object.entries(st)) localStorage.setItem(k, JSON.stringify(v));
    // Pin every CSS / Web animation to the fake clock.
    const seen = new WeakMap();
    window.__syncAnims = () => {
      const now = performance.now();
      for (const a of document.getAnimations()) {
        if (!seen.has(a)) seen.set(a, now - (a.currentTime || 0));
        if (a.playState !== 'paused') a.pause();
        a.currentTime = now - seen.get(a);
      }
    };
  }, storage);
  await page.clock.install();
  await page.goto(`${server.url}${query}`);
  await page.clock.runFor(600);
  await page.evaluate(() => document.fonts.ready);
  await page.clock.runFor(300);
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 50);
  await page.clock.runFor(100);
  let frac = 0;
  const shot = {
    page,
    n: 0,
    dir: null,
    sfx0: 0,
    async start(dir) {
      this.dir = dir;
      fs.rmSync(dir, { recursive: true, force: true });
      fs.mkdirSync(dir, { recursive: true });
      this.n = 0;
      this.sfx0 = await page.evaluate(() => { window.__sfx = []; return performance.now(); });
    },
    async tick(ms) { // advance without recording
      await page.clock.runFor(ms);
      await page.evaluate(() => window.__syncAnims());
    },
    async rec(frames) {
      for (let i = 0; i < frames; i++) {
        frac += 1000 / FPS;
        const ms = Math.floor(frac);
        frac -= ms;
        await page.clock.runFor(ms);
        await page.evaluate(() => window.__syncAnims());
        await page.screenshot({ path: path.join(this.dir, `f${String(this.n++).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 92 });
      }
    },
    async recSec(s) { await this.rec(Math.round(s * FPS)); },
    async sounds() {
      const t0 = this.sfx0;
      const list = await page.evaluate(() => window.__sfx);
      return list.map(([name, e, t]) => ({ name, e, t: (t - t0) / 1000 }));
    },
    async done() {
      const s = await this.sounds();
      fs.writeFileSync(path.join(this.dir, 'sfx.json'), JSON.stringify(s));
      await ctx.close();
      return s;
    },
  };
  return shot;
}
