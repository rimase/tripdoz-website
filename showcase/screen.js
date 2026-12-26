// Draws the phone screen: real app captures on a 390 x 844 canvas, plus taps and the shadows of lifted cards.
import {ease, mix, ramp} from './anim.js';

export const SW = 390;
export const SH = 844;
const K = 2;
const BG = '#F8F9FF';
const PUSH = 0.5;

export const images = {};
const scaleOf = (key) => (key === 'cats' ? 4 : 2); // image pixels per app pixel
export const loadImages = (keys, done) =>
  Promise.all(
    keys.map(async (key) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = new URL(`ui/${key}.webp`, import.meta.url).href;
      await img.decode();
      images[key] = img;
      done?.();
    }),
  );

/** Canvas with part of a capture, used as the texture of a lifted card. */
export const crop = (key, src) => {
  const img = images[key];
  const s = scaleOf(key);
  const [x, y, w, h] = src ? src.map((v) => v * s) : [0, 0, img.naturalWidth, img.naturalHeight];
  const c = document.createElement('canvas');
  c.width = Math.round(w);
  c.height = Math.round(h);
  c.getContext('2d').drawImage(img, x, y, w, h, 0, 0, c.width, c.height);
  return c;
};

export const createScreen = () => {
  const c = document.createElement('canvas');
  c.width = SW * K;
  c.height = SH * K;
  return c;
};

const painter = (ctx) => {
  const part = (key, s, a, {radius, alpha = 1} = {}) => {
    const k = scaleOf(key);
    ctx.save();
    ctx.globalAlpha *= alpha;
    if (radius) {
      ctx.beginPath();
      ctx.roundRect(...a, radius);
      ctx.clip();
    }
    ctx.drawImage(images[key], s[0] * k, s[1] * k, s[2] * k, s[3] * k, ...a);
    ctx.restore();
  };
  return {
    ctx,
    part,
    cover(r, colour = BG) {
      ctx.fillStyle = colour;
      ctx.fillRect(...r);
    },
    /** A page. `chrome` is the capture whose bottom bar stays fixed while the page scrolls. */
    page(key, {scroll = 0, chrome, top = 54, bottom = 84} = {}) {
      const h = Math.min(SH, images[key].naturalHeight / 2 - scroll);
      ctx.fillStyle = BG;
      ctx.fillRect(0, 0, SW, SH);
      part(key, [0, scroll, SW, h], [0, 0, SW, h]);
      if (scroll && top) ctx.fillRect(0, 0, SW, top);
      if (chrome && bottom) part(chrome, [0, SH - bottom, SW, bottom], [0, SH - bottom, SW, bottom]);
    },
    /** A bottom sheet that slides up over the page. p: 0 hidden, 1 open. */
    sheet(key, sheetTop, p) {
      if (p <= 0) return;
      ctx.fillStyle = `rgba(11,28,48,${0.4 * p})`;
      ctx.fillRect(0, 0, SW, SH);
      const h = SH - sheetTop;
      const y = mix(SH, sheetTop, p);
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(0, y, SW, h + 60, 28);
      ctx.clip();
      part(key, [0, sheetTop, SW, h], [0, y, SW, h]);
      ctx.restore();
    },
    /** Zooms from one map capture into the next. */
    mapZoom(a, b, [cx, cy], p, y, h, {factor = 4, to: [tx, ty] = [SW / 2, h / 2]} = {}) {
      const z = factor ** p;
      const mx = mix(cx, tx, p);
      const my = mix(cy, ty, p);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, y, SW, h);
      ctx.clip();
      ctx.fillStyle = '#F2E8D5';
      ctx.fillRect(0, y, SW, h);
      part(a, [0, 0, SW, h], [mx - cx * z, y + my - cy * z, SW * z, h * z]);
      const zb = z / factor;
      part(b, [0, 0, SW, h], [mx - tx * zb, y + my - ty * zb, SW * zb, h * zb], {alpha: ramp(p, 0.35, 0.8, ease.linear)});
      ctx.restore();
    },
  };
};

const statusBar = (ctx) => {
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.roundRect(SW / 2 - 60, 11, 120, 35, 18);
  ctx.fill();
  ctx.fillStyle = ctx.strokeStyle = '#071834';
  ctx.font = '600 16px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('9:41', 66, 34);
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.roundRect(300 + i * 5, 34 - (4 + i * 2.6), 3.4, 4 + i * 2.6, 1);
    ctx.fill();
  }
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(327, 22.5, 24, 11.5, 3.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(329, 24.5, 20, 7.5, 2);
  ctx.roundRect(352.5, 26, 1.6, 4.6, 0.8);
  ctx.fill();
};

/** How far a card is lifted: 0 on the screen, 1 floating. */
export const lift = (p, t) => {
  if (p.flyIn) return 1 - ramp(t, ...p.out, ease.soft);
  const up = ramp(t, ...p.in, ease.spring);
  return p.fadeOut ? up : up * (1 - ramp(t, ...p.out, ease.soft));
};
export const visible = (p, t) => t >= p.in[0] && t < p.out[1];
export const target = (p, t) => (typeof p.to === 'function' ? p.to(t) : p.to);

const cardShadow = (ctx, p, t) => {
  const l = Math.min(1, lift(p, t));
  if (l <= 0.01 || p.shadow === false) return;
  const [x, y, w, h] = p.at;
  const to = target(p, t);
  const cx = mix(x + w / 2, SW / 2 + to.x * 92, l);
  const cy = mix(y + h / 2, SH / 2 - to.y * 92 + 26, l);
  const s = mix(1, to.s ?? 1, l);
  const OFF = 3000; // the caster stays outside the canvas, only its shadow is drawn
  ctx.save();
  ctx.shadowColor = `rgba(11,24,52,${0.2 * Math.min(1, l * 1.6) * (p.flyIn ? ramp(t, ...p.in, ease.linear) : 1)})`;
  ctx.shadowBlur = (8 + 26 * l) * K;
  ctx.shadowOffsetX = OFF * K;
  ctx.beginPath();
  ctx.roundRect(cx - (w * s) / 2 - OFF, cy - (h * s) / 2, w * s, h * s, p.radius ?? 0);
  ctx.fill();
  ctx.restore();
};

const drawTap = (ctx, dt, x, y) => {
  if (dt < -0.22 || dt > 0.5) return;
  const press = ramp(dt, -0.22, 0);
  const go = ramp(dt, 0, 0.36, ease.out);
  ctx.fillStyle = `rgba(237,178,120,${0.75 * press * (1 - ramp(dt, 0.04, 0.22))})`;
  ctx.beginPath();
  ctx.arc(x, y, mix(30, 19, press), 0, 7);
  ctx.fill();
  if (dt > 0) {
    ctx.strokeStyle = `rgba(237,178,120,${0.9 * (1 - go)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, mix(19, 62, go), 0, 7);
    ctx.stroke();
  }
};

export const paint = (canvas, story, t) => {
  const ctx = canvas.getContext('2d');
  ctx.setTransform(K, 0, 0, K, 0, 0);
  ctx.globalAlpha = 1;
  ctx.imageSmoothingQuality = 'high';
  const p = painter(ctx);
  let i = story.screens.length - 1;
  while (i > 0 && story.screens[i].at > t) i--;
  const now = story.screens[i];
  const q = now.push ? ramp(t, now.at, now.at + PUSH, ease.out) : 1;
  if (q < 1) {
    ctx.save();
    ctx.translate(-0.3 * SW * q, 0);
    story.screens[i - 1].draw(p, t);
    ctx.restore();
    ctx.fillStyle = `rgba(7,24,52,${0.18 * q})`;
    ctx.fillRect(0, 0, SW, SH);
    ctx.save();
    ctx.translate(SW * (1 - q), 0);
    now.draw(p, t);
    ctx.restore();
  } else now.draw(p, t);
  const up = story.pops.filter((c) => visible(c, t));
  for (const c of up) {
    if (!c.hole || lift(c, t) <= 0.01) continue;
    const [x, y, w, h] = c.at;
    ctx.fillStyle = c.hole;
    ctx.fillRect(x - 6, y - 4, w + 12, h + 10);
  }
  for (const c of up) cardShadow(ctx, c, t);
  for (const a of story.taps) drawTap(ctx, t - a.t, a.x, a.y);
  statusBar(ctx);
};
