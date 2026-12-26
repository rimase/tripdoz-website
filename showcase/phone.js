// The 3D phone and the cards that lift off its screen.
import * as THREE from './vendor/three.module.min.js';
import {ease, mix, ramp, track} from './anim.js';
import {createScreen, crop, images, lift, paint, SH, SW, target, visible} from './screen.js';

const W = 4.16;
const H = 8.7;
const D = 0.46;
const rad = (d) => (d * Math.PI) / 180;

const roundedShape = (w, h, r) => {
  const s = new THREE.Shape();
  const [x, y, q] = [-w / 2, -h / 2, Math.max(0.0001, Math.min(r, w / 2, h / 2))];
  s.moveTo(x + q, y);
  s.lineTo(x + w - q, y);
  s.absarc(x + w - q, y + q, q, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - q);
  s.absarc(x + w - q, y + h - q, q, 0, Math.PI / 2, false);
  s.lineTo(x + q, y + h);
  s.absarc(x + q, y + h - q, q, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + q);
  s.absarc(x + q, y + q, q, Math.PI, Math.PI * 1.5, false);
  return s;
};
const plane = (w, h, r) => {
  const g = new THREE.ShapeGeometry(roundedShape(w, h, r), 16);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) g.attributes.uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  return g;
};
const slab = (w, h, r, depth, bevel) =>
  new THREE.ExtrudeGeometry(roundedShape(w - bevel * 2, h - bevel * 2, r - bevel), {
    depth: depth - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 5, curveSegments: 24,
  }).translate(0, 0, -(depth - bevel * 2) / 2);

const texture = (source) => {
  const t = new THREE.CanvasTexture(source);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
const mesh = (geometry, material, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  return m;
};

/** Soft studio lights, only visible as reflections on the metal and glass. */
const studio = (renderer) => {
  const room = new THREE.Scene();
  room.background = new THREE.Color('#0b1222');
  for (const [colour, power, pos, w, h] of [
    ['#ffffff', 9, [-7, 5, 6], 3, 9], ['#ffd9b0', 8, [8, 1, 3], 2.4, 11], ['#ffffff', 5, [0, 9, 1], 9, 3], ['#8fb0ff', 3, [-5, -4, -7], 6, 5], ['#edb278', 5, [5, -2, -7], 4, 8],
  ]) {
    const m = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({color: new THREE.Color(colour).multiplyScalar(power), side: THREE.DoubleSide}), ...pos);
    m.lookAt(0, 0, 0);
    room.add(m);
  }
  return new THREE.PMREMGenerator(renderer).fromScene(room, 0.03).texture;
};

const buildPhone = (screenTexture) => {
  const metal = new THREE.MeshStandardMaterial({color: '#e3b88b', metalness: 1, roughness: 0.24, envMapIntensity: 1.25});
  const lensEye = new THREE.MeshPhysicalMaterial({color: '#04060c', roughness: 0.05, metalness: 0.5, clearcoat: 1});
  const mark = texture(images.mark);
  const z = D / 2;
  const phone = new THREE.Group();
  const keySmall = slab(0.1, 0.55, 0.05, 0.17, 0.03);
  phone.add(
    mesh(slab(W, H, 0.72, D, 0.1), metal),
    mesh(slab(0.1, 0.95, 0.05, 0.17, 0.03), metal, W / 2 + 0.01, 1.3),
    mesh(keySmall, metal, -W / 2 - 0.01, 1.9),
    mesh(keySmall, metal, -W / 2 - 0.01, 1.2),
    mesh(plane(W - 0.09, H - 0.09, 0.68), new THREE.MeshStandardMaterial({color: '#05070d', roughness: 0.12, metalness: 0.4}), 0, 0, z + 0.002),
    mesh(plane(3.9, 8.44, 0.56), new THREE.MeshBasicMaterial({map: screenTexture, toneMapped: false}), 0, 0, z + 0.008),
  );
  const back = new THREE.Group();
  back.rotation.y = Math.PI;
  back.position.z = -z - 0.002;
  const bump = new THREE.Group();
  bump.position.set(-1.02, 3.2, 0.06);
  bump.add(mesh(slab(1.75, 1.75, 0.48, 0.16, 0.05), new THREE.MeshPhysicalMaterial({color: '#263858', roughness: 0.3, metalness: 0.3, clearcoat: 1})));
  const lens = new THREE.CylinderGeometry(0.33, 0.33, 0.12, 40).rotateX(Math.PI / 2);
  for (const [x, y] of [[-0.4, 0.4], [-0.4, -0.4], [0.4, 0]]) bump.add(mesh(lens, metal, x, y, 0.1), mesh(new THREE.CircleGeometry(0.24, 40), lensEye, x, y, 0.162));
  back.add(
    mesh(plane(W - 0.12, H - 0.12, 0.66), new THREE.MeshPhysicalMaterial({color: '#1E2D4A', roughness: 0.32, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 0.9})),
    mesh(plane(1.7, (1.7 * 481) / 555, 0), new THREE.MeshStandardMaterial({map: mark, color: '#EDB278', transparent: true, metalness: 0.6, roughness: 0.35, emissive: '#EDB278', emissiveMap: mark, emissiveIntensity: 0.25}), 0, 0, 0.01),
    bump,
  );
  phone.add(back);
  return phone;
};

export const createStage = (renderer, story) => {
  const scene = new THREE.Scene();
  scene.environment = studio(renderer);
  const key = new THREE.DirectionalLight('#ffffff', 1.6);
  key.position.set(-5, 7, 9);
  const rim = new THREE.DirectionalLight('#edb278', 2.4);
  rim.position.set(7, 1, -4);
  scene.add(key, rim);
  const camera = new THREE.PerspectiveCamera(28, 1, 0.5, 80);

  const canvas = createScreen();
  const screenTexture = texture(canvas);
  const phone = buildPhone(screenTexture);
  const holder = new THREE.Group();
  holder.add(phone);
  scene.add(holder);
  const clones = story.clones.map((c) => {
    const m = phone.clone();
    m.visible = false;
    scene.add(m);
    return {c, m};
  });
  const cards = story.pops.map((p) => ({p, m: null}));
  const cardMesh = (p) => {
    const m = mesh(
      plane(p.at[2] / 100, p.at[3] / 100, (p.radius ?? 0) / 100),
      new THREE.MeshBasicMaterial({map: texture(crop(p.img, p.src)), transparent: true, toneMapped: false, side: THREE.DoubleSide, alphaTest: 0.02}),
    );
    holder.add(m);
    return m;
  };
  let painted = -1;

  return {
    scene,
    camera,
    /** t: story time. now: seconds, for the idle floating. view: {spinX, spinY, wide, aspect}. */
    update(t, now, view) {
      const [x, y, z, rx, ry, rz] = track(t, story.phone);
      const fy = Math.sin(now * 1.25) * 0.07;
      holder.position.set(x, y + fy + view.rise, z);
      holder.rotation.set(
        rad(rx + Math.sin(now * 0.9) * 1.1 + view.spinX),
        rad(ry + Math.sin(now * 0.7 + 1) * 1.6 + view.spinY),
        rad(rz + Math.sin(now * 0.6) * 0.5),
      );
      if (Math.abs(t - painted) > 0.002) {
        painted = t;
        paint(canvas, story, t);
        screenTexture.needsUpdate = true;
      }
      for (const card of cards) {
        const {p} = card;
        const on = visible(p, t);
        if (card.m) card.m.visible = on;
        if (!on) continue;
        card.m ??= cardMesh(p);
        const l = lift(p, t);
        const to = target(p, t);
        const cx = (p.at[0] + p.at[2] / 2 - SW / 2) / 100;
        const cy = (SH / 2 - p.at[1] - p.at[3] / 2) / 100;
        const arc = Math.sin(Math.PI * Math.min(1, Math.max(0, l))) * 0.5;
        const bob = Math.sin(now * 1.5 + p.at[0] * 0.05 + p.at[1] * 0.02) * 0.05 * l;
        card.m.position.set(mix(cx, to.x * view.spread, l), mix(cy, to.y, l) + bob, 0.27 + to.z * l + arc);
        card.m.rotation.set(rad((to.rx ?? 0) * l), rad((to.ry ?? 0) * l), rad((to.rz ?? 0) * l));
        card.m.scale.setScalar(mix(1, to.s ?? 1, l));
        card.m.renderOrder = 10 + Math.round(to.z * 10);
        card.m.material.opacity = (p.flyIn ? ramp(t, ...p.in, ease.linear) : 1) * (p.fadeOut ? 1 - ramp(t, ...p.out, ease.linear) : 1);
      }
      clones.forEach(({c, m}, i) => {
        const q = ramp(t, ...c.in, ease.out) * (1 - ramp(t, ...c.out, ease.inOut));
        m.visible = q > 0.001;
        if (!m.visible) return;
        const v = c.from.map((a, k) => mix(a, c.to[k], q));
        m.position.set(v[0], v[1] + Math.sin(now * 1.1 + i * 2) * 0.08, v[2]);
        m.rotation.set(rad(v[3]), rad(v[4]), rad(v[5]));
      });
      const [cx, cy, dist] = track(t, story.camera);
      const lookY = cy + view.lookY;
      camera.position.set(cx, lookY, dist * view.distance);
      camera.lookAt(cx, lookY, 0);
    },
  };
};
