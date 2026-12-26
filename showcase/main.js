// Turns scrolling into the story: works out where the reader is, then moves the landscape, the phone and the text.
import * as THREE from './vendor/three.module.min.js';
import {mix, ramp} from './anim.js';
import {chapters, imageKeys, LENGTH, story} from './story.js';
import {loadImages} from './screen.js';
import {createStage} from './phone.js';
import {createWorld} from './world.js';

const root = document.documentElement;
const stageEl = document.querySelector('.stage');
const canvas = stageEl.querySelector('canvas');
const sections = chapters.map((c) => ({...c, el: document.querySelector(`[data-chapter="${c.id}"]`)}));
const dots = [...document.querySelectorAll('.dots a')];

/* ── Scroll position ⇄ story time ── */
const LINGER = 0.72; // 0 = even speed, 1 = stops completely at every rest
const stops = [...new Set([0, ...chapters.flatMap((c) => c.rests.map((r) => c.start + r)), LENGTH])];
const linger = (x) => {
  let i = 1;
  while (i < stops.length - 1 && stops[i] < x) i++;
  const [a, b] = [stops[i - 1], stops[i]];
  const q = (x - a) / (b - a);
  return mix(x, a + (b - a) * (q * q * (3 - 2 * q)), LINGER);
};
let tops = [];
let screenH = 1;
const measure = () => {
  screenH = stageEl.clientHeight;
  sections.forEach((s) => (s.el.style.height = `${(s.screens + (s === sections.at(-1) ? 1 : 0)) * screenH}px`));
  tops = sections.map((s) => s.el.offsetTop);
  sections.forEach((s) => {
    const anchor = s.el.querySelector('.anchor');
    if (anchor) anchor.style.top = `${((s.rests[0] ?? 0) / s.length) * s.screens * screenH}px`;
  });
};
const storyTime = (y) => {
  let i = sections.length - 1;
  while (i > 0 && tops[i] > y) i--;
  const s = sections[i];
  return linger(s.start + s.length * Math.min(1, Math.max(0, (y - tops[i]) / (s.screens * screenH))));
};

/* ── Headlines: each word gets its place in line ── */
for (const h of document.querySelectorAll('.copy h1, .copy h2')) {
  let n = 0;
  const wrap = (node) => {
    for (const child of [...node.childNodes]) {
      if (child.nodeType === 3) {
        const parts = child.textContent.split(/(\s+)/).map((w) => {
          if (!w.trim()) return w;
          const s = document.createElement('span');
          s.className = 'word';
          s.style.setProperty('--n', n++);
          s.textContent = w;
          return s;
        });
        child.replaceWith(...parts);
      } else wrap(child);
    }
  };
  wrap(h);
}

/* ── Which chapter is on, and is the sky dark behind it ── */
const LIGHT_FROM = 4;
const LIGHT_TO = 38.6;
let current = null;
const showChapter = (t) => {
  let i = sections.length - 1;
  while (i > 0 && sections[i].start > t + 0.02) i--;
  const s = sections[i];
  const last = i === sections.length - 1;
  // Text leaves a little before the next feature arrives.
  const on = last ? t > s.start + 1 : t < s.start + s.length - 0.35 && (i === 0 || t > s.start + 0.35);
  const key = on ? i : -1;
  if (key !== current) {
    current = key;
    sections.forEach((x, k) => x.el.classList.toggle('on', k === key));
  }
  dots.forEach((d, k) => (k === i ? d.setAttribute('aria-current', 'step') : d.removeAttribute('aria-current')));
  dots.forEach((d, k) => d.classList.toggle('done', k < i));
  root.classList.toggle('day', t > LIGHT_FROM && t < LIGHT_TO);
  root.classList.toggle('finale', last);
  root.classList.toggle('on-map', s.id === 'map');
};

const start = async () => {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance'});
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.autoClear = false;
  const world = createWorld();

  const view = {px: 0, py: 0, spinX: 0, spinY: 0, rise: 0, lookY: 0, distance: 1, spread: 1};
  let ratio = Math.min(devicePixelRatio, 1.75);
  let stage = null;
  const resize = () => {
    measure();
    const [w, h] = [stageEl.clientWidth, stageEl.clientHeight];
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    const aspect = w / h;
    const wide = w >= 900 && aspect > 1.05;
    world.camera.aspect = aspect;
    // On wide screens the text stands on the left, so the route and the phone move right.
    if (wide) world.camera.setViewOffset(w, h, -w * 0.12, 0, w, h);
    else world.camera.clearViewOffset();
    world.camera.fov = wide ? 46 : 58;
    world.camera.updateProjectionMatrix();
    view.lookY = wide ? -1.35 : 0.75;
    view.wide = wide;
    view.distance = wide ? 0.97 : Math.max(1.06, 0.6 / aspect);
    view.spread = wide ? 1.12 : 1;
    if (stage) {
      stage.camera.aspect = aspect;
      if (wide) stage.camera.setViewOffset(w, h, -w * 0.2, 0, w, h);
      else stage.camera.clearViewOffset();
      stage.camera.updateProjectionMatrix();
    }
  };
  resize();
  addEventListener('resize', resize);

  /* ── Pointer: look around, and drag the phone to spin it ── */
  const pointer = {x: 0, y: 0};
  let drag = null;
  let spin = 0;
  let spinSpeed = 0;
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') {
      pointer.x = (e.clientX / innerWidth) * 2 - 1;
      pointer.y = (e.clientY / innerHeight) * 2 - 1;
    }
    if (drag !== null) {
      spinSpeed = (e.clientX - drag) * 0.45;
      spin += spinSpeed;
      drag = e.clientX;
    }
  });
  addEventListener('pointerdown', (e) => {
    if (e.button || e.target.closest('a, button, .menu, .site-footer, .topbar')) return;
    drag = e.clientX;
    root.classList.add('grabbing');
  });
  const release = () => {
    drag = null;
    root.classList.remove('grabbing');
  };
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);

  /* ── Every frame ── */
  let t = storyTime(scrollY);
  let last = performance.now();
  let arrived = 0; // seconds since the phone was ready, for its entrance
  let slow = 0;
  const step = (dt, now) => {
    const goal = storyTime(scrollY);
    t += (goal - t) * (1 - Math.exp(-dt * 5.5));
    if (Math.abs(goal - t) < 0.0005) t = goal;
    if (drag === null) {
      spin += spinSpeed;
      spinSpeed *= Math.exp(-dt * 4);
      const home = Math.round(spin / 360) * 360; // settles facing the reader again
      spin += (home - spin) * (1 - Math.exp(-dt * 2.4));
    }
    view.px += (pointer.x - view.px) * (1 - Math.exp(-dt * 3));
    view.py += (pointer.y - view.py) * (1 - Math.exp(-dt * 3));
    render(now);
  };
  const render = (now) => {
    showChapter(t);
    // The footer pushes the last picture up instead of covering it.
    const over = Math.max(0, scrollY - (tops.at(-1) + sections.at(-1).screens * screenH));
    stageEl.style.transform = over ? `translateY(${-over}px)` : '';
    root.style.setProperty('--over', `${-over}px`);
    world.update(t, now, view);
    renderer.clear();
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.render(world.scene, world.camera);
    if (stage) {
      const q = ramp(arrived, 0, 1.6, (x) => 1 - (1 - x) ** 4);
      // On phones the last scene makes room for the store badges.
      view.rise = (1 - q) * -9 - (view.wide ? 0 : 1.5 * ramp(t, LENGTH - 2.4, LENGTH - 0.8));
      view.spinX = view.py * 4;
      view.spinY = spin + view.px * 7 + (1 - q) * 150;
      stage.update(t, now, view);
      renderer.clearDepth();
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.render(stage.scene, stage.camera);
    }
  };
  const loop = (ms) => {
    requestAnimationFrame(loop);
    const dt = Math.min(0.1, (ms - last) / 1000);
    last = ms;
    if (document.hidden || root.classList.contains('menu-open')) return;
    if (stage) arrived += dt;
    // Older phones: fewer pixels, same picture.
    slow = dt > 0.03 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 40 && ratio > 1) {
      ratio = Math.max(1, ratio - 0.35);
      slow = 0;
      resize();
    }
    step(dt, ms / 1000);
  };

  root.classList.add('live');
  measure();
  t = storyTime(scrollY);
  requestAnimationFrame(loop);
  if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView();

  await Promise.all([loadImages(imageKeys), document.fonts.load('600 16px "Plus Jakarta Sans"').catch(() => {})]);
  stage = createStage(renderer, story);
  resize();
  root.classList.add('ready');

  // For checking single moments while designing: tripdozStory.show(24.5)
  window.tripdozStory = {
    length: LENGTH, chapters,
    show(at, seconds = 3) { arrived = 9; t = at; render(seconds); },
  };
};

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (calm) root.classList.add('still');
else start().catch((error) => {
  console.error(error);
  root.classList.remove('live');
  root.classList.add('still');
});
