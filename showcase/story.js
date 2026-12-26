// The story: when each app screen shows, how the phone moves and what lifts off it.
// One chapter per feature. Times are "beats"; scrolling plays them forwards and backwards.
import {ease, mix, ramp, track} from './anim.js';

const BG = '#F8F9FF';
const pop = (img, src, at, o) => ({img, src, at, ...o});

/* Every chapter has its own clock that starts at 0.
   phone:  [time, [x, y, z, turnX, turnY, turnZ]]  (degrees)
   camera: [time, [x, y, distance]]
   rests:  times where a scroll lingers, because everything is in place there */

const intro = {
  id: 'home', length: 3, screens: 1.0, rests: [0],
  phone: [[0, [0, -1.55, 0, 6, -26, 4]], [1.6, [0, -1.55, 0, 3, -8, 0]]],
  camera: [[0, [0, 0, 24]]],
  shows: [{at: 0, draw: (p) => p.page('home')}],
};

// The categories circle the phone, one is chosen and its places open.
const ORDER = [0, 1, 5, 3, 4, 2];
const turn = (t) => track(t, [[0.9, [-0.7]], [2.0, [0], ease.inOut], [2.5, [0.06]], [3.2, [1], ease.inOut], [3.6, [1.06]], [4.3, [2], ease.inOut]])[0];
const explore = {
  id: 'explore', length: 9, screens: 2.4, rests: [2.2, 4.5, 7.6],
  phone: [[1.2, [0, -1.55, 0, 4, 6, 0]], [4.6, [0, -1.55, 0, 2, 0, 0]], [5.6, [0, -1.55, 0, 3, 364, 0], ease.inOut], [8.2, [0, -1.55, 0, 2, 350, 1]]],
  camera: [[1.4, [0, 0, 25.5]], [4.6, [0, 0, 24.5]], [6, [0, 0, 24.5]]],
  shows: [{at: 5.08, draw: (p, t) => p.page('cat-beaches-tall', {scroll: 351.8 * ramp(t, 5.9, 6.5, ease.inOut), chrome: 'cat-beaches'})}],
  pops: [
    ...ORDER.map((c, i) => {
      const chosen = c === 5;
      const at = [22 + c * 100, 262, 88, 124];
      return pop('cats', [at[0], 12, 88, 124], at, {
        radius: 20, shadow: false, hole: at[0] < 390 ? BG : undefined, fadeOut: true,
        in: [0.2 + i * 0.05, 1.3 + i * 0.05], out: chosen ? [4.95, 5.2] : [4.55, 4.85],
        to: (t) => {
          const a = ((i - turn(t)) * Math.PI) / 3;
          const front = Math.max(0, Math.cos(a)) ** 5;
          const press = chosen ? 1 + 0.4 * ramp(t, 4.75, 5.15) : 1;
          return {x: Math.sin(a) * 2.75, y: 0.35 - front * 0.5, z: Math.cos(a) * 3, s: mix(1.15, 2.2, front) * press, ry: Math.sin(a) * 26};
        },
      });
    }),
    pop('cat-beaches-tall', [20, 646.8, 350, 335.8], [20, 295, 350, 335.8], {radius: 20, hole: BG, in: [6.5, 7.3], out: [8.1, 8.6], to: {x: 0, y: 0.35, z: 2.3, s: 1.18, ry: 13, rz: -2}}),
  ],
};

// The phone lies like a table map, pins rise out of it, then four taps fly down to Karnak.
const TAPS = [4.1, 4.95, 5.8, 6.7];
const CARD = [12, 527, 366, 203];
const pin = (img, x, y, tx, ty, z, i) =>
  pop(`pin-${img}`, undefined, [x - 16, y - 23, 32, 46], {
    in: [1.0 + i * 0.09, 1.9 + i * 0.09], out: [3.5, 3.95], shadow: false,
    to: {x: tx, y: ty, z, s: 3.7, rx: 46, rz: (i % 2 ? 1 : -1) * 5},
  });
const mapScreen = (p, t) => {
  const z = TAPS.map((a) => ramp(t, a + 0.05, a + 0.7));
  p.page('lux0');
  if (z[3] > 0) p.mapZoom('lux3-bare', 'lux4-bare', [277, 331.5], z[3], 54, 706, {factor: 1.37, to: [195, 290]});
  else if (z[2] > 0) p.mapZoom('lux2-bare', 'lux3-bare', [204, 324], z[2], 54, 706);
  else if (z[1] > 0) p.mapZoom('lux1-bare', 'lux2-bare', [216, 380], z[1], 54, 706);
  else p.mapZoom('lux0-bare', 'lux1-bare', [258, 380], z[0], 54, 706);
  // Search bar, filters and buttons stay in place while the map moves.
  const keep = (r, radius) => p.part('lux0', r, r, {radius});
  keep([12, 61, 366, 49], 24);
  for (const [x, w] of [[24, 34], [70, 97], [179, 117], [308, 82]]) keep([x, 118, w, 38], 19);
  keep([350.5, 188.5, 29, 87], 4);
  keep([336, 279.5, 43, 43], 6);
  keep([42, 728, 338, 24], 12);
  const c = ramp(t, 7.2, 7.55, ease.out);
  if (c > 0) p.part('lux4', CARD, [12, 527 + 60 * (1 - c), 366, 203], {radius: 20, alpha: c});
};
const map = {
  id: 'map', length: 9.5, screens: 2.6, rests: [2.6, 8.7],
  phone: [[0.9, [0, -1.0, 0, -48, 370, -8], ease.inOut], [3.4, [0, -1.0, 0, -44, 354, 4]], [6.6, [0, -1.2, 0, -20, 356, 0]], [7.7, [0, -1.55, 0, 2, 347, 1], ease.inOut], [9, [0, -1.55, 0, 3, 352, 0]]],
  camera: [[0.9, [0, 0, 23]], [3.4, [0, -0.1, 21.5]], [6.6, [0, 0.2, 20.5]], [7.7, [0, 0, 24], ease.inOut]],
  shows: [{at: 0.15, push: true, draw: mapScreen}],
  taps: [[258, 434], [216, 434], [204, 378], [277, 385]].map(([x, y], i) => ({t: TAPS[i], x, y})),
  pops: [
    pin('history', 316, 400, 1.75, 0.2, 1.5, 0), pin('garden', 45, 470, -1.85, -0.9, 1.4, 1), pin('museums', 217, 290, -0.35, 1, 1.9, 2),
    pin('beaches', 318, 330, 1.35, 2.1, 1, 3), pin('sacred', 189, 240, -1.7, 1.75, 1.1, 4), pin('natural', 232, 530, 0.55, -1.7, 2.1, 5),
    pop('lux4', CARD, CARD, {radius: 20, in: [7.6, 8.3], out: [9.1, 9.4], to: {x: 0.05, y: -0.5, z: 2.5, s: 1.16, ry: 9, rz: -2}}),
  ],
};

// Fees, hours, how long, best time and what to bring.
const S = 150;
const BRING = 1180;
const details = {
  id: 'details', length: 9.5, screens: 2.6, rests: [2.5, 4.9, 7.9],
  phone: [[0.9, [0, -1.55, 0, 3, 708, 0], ease.inOut], [2.6, [0, -1.55, 0, 3, 714, 0]], [5.2, [0, -1.55, 0, 2, 728, -1]], [6.4, [0, -1.55, 0, 3, 716, 0]], [8.8, [0, -1.55, 0, 2, 708, 0]]],
  camera: [[1.0, [0, 0, 24.5]], [4.2, [0, 0, 22.6]], [5.5, [0, 0, 24.5]]],
  shows: [
    {at: 0.45, draw: (p, t) => {
      p.page('place-tall', {scroll: S * ramp(t, 0.8, 1.3), chrome: 'place', top: 0, bottom: 100});
      p.sheet('place-fees', 312.6, ramp(t, 3.75, 4.1, ease.out) * (1 - ramp(t, 5.4, 5.7)));
    }},
    {at: 6.0, push: true, draw: (p) => p.page('place-tall', {scroll: BRING, chrome: 'place', bottom: 100})},
  ],
  taps: [{t: 3.65, x: 105, y: 470}],
  pops: [
    ...[[20, 563, -1.42, 1.35, 1.9, -3], [201, 563, 1.42, 0.75, 2.2, 3], [20, 688, -1.42, -0.85, 2, 2], [201, 688, 1.42, -1.45, 1.8, -3]].map(([x, y, tx, ty, z, rz], i) =>
      pop('place-tall', [x, y, 169, 113], [x, y - S, 169, 113], {radius: 16, hole: BG, in: [1.4 + i * 0.09, 2.2 + i * 0.09], out: [2.95, 3.4], to: {x: tx, y: ty, z, s: 1.3, ry: tx > 0 ? -14 : 14, rz}})),
    ...[408, 450].map((y, i) => pop('place-fees', [20, y, 350, 38], [20, y, 350, 38], {radius: 12, hole: '#FFFFFF', in: [4.1 + i * 0.12, 4.7 + i * 0.12], out: [5.1, 5.4], to: {x: 0, y: 0.35 - i * 0.62, z: 2 - i * 0.4, s: 1.14, ry: -8, rz: 1.5}})),
    pop('place-tall', [20, 1527.8, 128, 144], [20, 347.8, 128, 144], {radius: 16, hole: BG, in: [6.6, 7.4], out: [8.5, 8.9], to: {x: -1.35, y: 1.5, z: 2, s: 1.45, ry: 14, rz: -3}}),
    pop('place-tall', [160, 1527.8, 128, 144], [160, 347.8, 128, 144], {radius: 16, hole: BG, in: [6.75, 7.55], out: [8.5, 8.9], to: {x: 1.25, y: 0.4, z: 2.2, s: 1.45, ry: -12, rz: 3}}),
  ],
};

// The closest places step forward one by one.
const place = (at, t0, x, y, side) =>
  pop('near-tall', at, at, {
    radius: 16, hole: BG, in: [t0, t0 + 0.75], out: [6.3, 6.8],
    to: (t) => { const q = ramp(t, t0 + 0.6, t0 + 1.2); return {x: x * q, y: 0.35 + (y - 0.35) * q, z: 3 - 0.9 * q, s: 1.8 - 0.42 * q, ry: side * 13 * q, rz: side * -2.5}; },
  });
const near = {
  id: 'near', length: 7.5, screens: 2.1, rests: [2.1, 5.6],
  phone: [[0.9, [0, -1.55, 0, 3, 1066, 0], ease.inOut], [3, [0, -1.55, 0, 3, 1088, 0]], [5.6, [0, -1.55, 0, 3, 1073, 0]], [7, [0, -1.55, 0, 3, 1084, 0]]],
  camera: [[1, [0, 0, 24.5]], [6, [0, 0, 24.5]]],
  shows: [{at: 0.45, draw: (p) => p.page('near-tall')}],
  pops: [place([202, 203, 168, 196], 1.0, 1.35, 1.75, -1), place([20, 619, 168, 196], 2.3, -1.4, 0.35, 1), place([20, 411, 168, 196], 3.6, 1.3, -1.35, -1)],
};

// A plan is typed and filled, then friends open the same trip.
const P = 244;
const STOPS = [645.5, 765.5, 885.5];
const land = (i) => 4.6 + i * 0.26;
const FACES = [566, 614, 662];
const joined = (i) => 9.0 + i * 0.16;
const typed = (p, t, y, x0, w, a, b, n) => {
  const q = Math.floor(ramp(t, a, b, ease.linear) * n) / n;
  if (q <= 0) return;
  p.cover([x0, y, 200, 34], '#FFFFFF');
  p.part('plan-new-filled', [x0, y, w * q, 34], [x0, y, w * q, 34]);
  if (t < b + 0.1) p.cover([x0 + w * q + 1, y + 8, 1.6, 18], '#1E2D4A');
};
const trips = {
  id: 'trips', length: 11, screens: 3, rests: [2.9, 5.6, 9.7],
  phone: [[0.9, [0, -1.55, 0, 3, 1448, 0], ease.inOut], [3.2, [0, -1.55, 0, 3, 1432, 0]], [5.6, [0, -1.55, 0, 3, 1448, -1]], [7.4, [0, -1.55, 0, 3, 1438, 0]], [8.6, [0, -1.9, 0.6, 3, 1440, 0]], [10.3, [0, -1.9, 0.6, 3, 1438, 0]]],
  camera: [[1, [0, 0, 24.5]], [2.8, [0, 0, 23]], [4.6, [0, 0, 24.5]], [7.4, [0, 0, 24.3]], [8.7, [0, 0, 27]], [10.4, [0, 0, 27]]],
  shows: [
    {at: 0.45, draw: (p) => p.page('trips-empty')},
    {at: 1.45, push: true, draw: (p, t) => {
      p.page('plan-new');
      typed(p, t, 255, 34, 109, 1.9, 2.5, 18);
      typed(p, t, 346, 62, 36, 2.55, 2.75, 5);
    }},
    {at: 3.4, push: true, draw: (p, t) => {
      p.page('plan3-tall', {scroll: P, chrome: 'plan3'});
      STOPS.forEach((y, i) => t < land(i) && p.cover([8, y - P - 6, 374, 126]));
      p.sheet('plan-invite', 536.5, ramp(t, 6.4, 6.75, ease.out));
    }},
    {at: 7.4, draw: (p, t) => {
      p.page('plan3-friends-tall', {scroll: P, chrome: 'plan3'});
      FACES.forEach((y, i) => t < joined(i) && p.cover([12, y - P - 4, 370, 46]));
      p.sheet('plan-invite', 536.5, 1 - ramp(t, 7.4, 7.75));
    }},
  ],
  taps: [{t: 1.35, x: 195, y: 505}, {t: 3.3, x: 195, y: 709}, {t: 6.3, x: 329, y: 238}, {t: 7.3, x: 195, y: 774}],
  pops: [
    ...STOPS.map((y, i) => {
      const side = i % 2 ? 1 : -1;
      return pop('plan3-tall', [20, y, 350, 106], [20, y - P, 350, 106], {radius: 14, flyIn: true, in: [3.75 + i * 0.16, 3.95 + i * 0.16], out: [land(i) - 0.65, land(i)], to: {x: side * 3.6, y: 1.4 - i * 1.7, z: 3.2, s: 1.25, ry: side * -34, rz: side * 9}});
    }),
    ...[{x: -2.4, y: 2.6, z: 1.2, s: 3.4, rz: -8}, {x: 0.1, y: 3, z: 2.4, s: 3.7}, {x: 2.4, y: 2.4, z: 1.2, s: 3.4, rz: 8}].map((to, i) =>
      pop('plan3-friends-tall', [20, FACES[i], 36, 36], [20, FACES[i] - P, 36, 36], {radius: 18, flyIn: true, in: [7.85 + i * 0.12, 8.15 + i * 0.12], out: [joined(i) - 0.65, joined(i)], to})),
  ],
  clones: [-1, 1].map((s) => ({in: [7.5, 8.6], out: [10.2, 10.9], from: [0, -1.55, -1.2, 3, 0, 0], to: [s * 2.75, -0.7, -4.5, 3, s * -24, s * -5]})),
};

// Photos step out of the feed like prints.
const print = (img, at, t0, side) =>
  pop(img, undefined, at, {
    radius: 14, hole: BG, in: [t0, t0 + 0.75], out: [6.3, 6.8],
    to: (t) => {
      const q = ramp(t, t0 + 0.75, t0 + 1.35);
      return {x: side.x * q, y: mix(0.25, side.y, q), z: mix(3.2, side.z, q), s: mix(2, side.s, q), ry: (side.ry ?? 0) * q, rz: mix(-side.rz, side.rz, q)};
    },
  });
const moments = {
  id: 'moments', length: 7.5, screens: 2.1, rests: [2, 5.6],
  phone: [[0.9, [0, -1.55, 0, 3, 1790, 0], ease.inOut], [3.4, [0, -1.55, 0, 3, 1808, 0]], [5.8, [0, -1.55, 0, 3, 1793, 0]]],
  camera: [[1, [0, 0, 24.5]], [6, [0, 0, 24.8]]],
  shows: [{at: 0.45, draw: (p) => p.page('moments')}],
  pops: [
    print('street', [200, 357.7, 168, 236.1], 0.95, {x: -1.5, y: 1.35, z: 1.8, s: 1.2, ry: 14, rz: 5}),
    print('desert', [22, 459.6, 168, 146.2], 2.4, {x: 1.35, y: 1.75, z: 2, s: 1.35, ry: -13, rz: -4}),
    print('felucca', [22, 175, 168, 221.6], 3.9, {x: 0.55, y: -0.9, z: 3, s: 1.5, rz: 3}),
  ],
};

// The back of the phone turns to face you and shows the Tripdoz mark.
const end = {
  id: 'download', length: 3, screens: 1, rests: [3],
  phone: [[2.2, [0, -1.55, 0, -3, 1960, 2], ease.inOut], [3, [0, -1.55, 0, -3, 1966, 3]]],
  camera: [[2, [0, 0, 24]]],
};

/* ── Joins the chapters into one timeline ── */
export const chapters = [];
export const story = {screens: [], taps: [], pops: [], clones: [], phone: [], camera: []};
let base = 0;
for (const c of [intro, explore, map, details, near, trips, moments, end]) {
  const b = base;
  const at = (span) => span.map((v) => v + b);
  chapters.push({id: c.id, start: b, length: c.length, screens: c.screens, rests: c.rests});
  // A full turn starts and ends inside its chapter, so the screen can change while the back is showing.
  const before = story.phone.at(-1)?.[1];
  if (before && Math.abs(c.phone[0][1][4] - before[4]) > 200) story.phone.push([b, before]);
  story.phone.push(...c.phone.map(([t, v, e]) => [t + b, v, e]));
  story.camera.push(...c.camera.map(([t, v, e]) => [t + b, v, e]));
  for (const s of c.shows ?? []) story.screens.push({at: s.at + b, push: s.push, draw: (p, t) => s.draw(p, t - b)});
  for (const a of c.taps ?? []) story.taps.push({...a, t: a.t + b});
  for (const p of c.pops ?? []) story.pops.push({...p, in: at(p.in), out: at(p.out), to: typeof p.to === 'function' ? (t) => p.to(t - b) : p.to});
  for (const k of c.clones ?? []) story.clones.push({...k, in: at(k.in), out: at(k.out)});
  base += c.length;
}
export const LENGTH = base;
export const imageKeys = [...new Set(['mark', 'home', 'cat-beaches', 'cat-beaches-tall', 'lux0', 'lux0-bare', 'lux1-bare', 'lux2-bare', 'lux3-bare', 'lux4-bare', 'place', 'place-tall', 'trips-empty', 'plan-new', 'plan-new-filled', 'plan3', 'plan3-tall', 'plan-invite', 'moments', ...story.pops.map((p) => p.img)])];
