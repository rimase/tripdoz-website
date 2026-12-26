// The landscape behind the phone: one journey across Egypt, from the pyramids before dawn to the desert at night.
// Everything is drawn by code, so there are no photos to load.
import * as THREE from './vendor/three.module.min.js';
import {mix, ramp} from './anim.js';

const hex = (h) => new THREE.Vector3(...[1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255));
/* Colours through the day. sun: direction x, height, depth. stars and dark (1 = white text). */
const DAY = [
  // time, sky top, sky at the horizon, sand in light, sand in shade, sun colour, sun position, stars
  [0, '#0b1528', '#3b4560', '#7d6a62', '#1a2640', '#dfe6f7', [-0.17, 0.33, -1], 1],
  [3, '#1e2d4a', '#c98f68', '#c98d5f', '#33374c', '#ffe2b8', [-0.55, 0.02, -1], 0.35],
  [5, '#a9bccf', '#fbdcb6', '#efbe8a', '#a2744f', '#fff3dc', [-0.6, 0.16, -1], 0],
  [13, '#bcd0dd', '#fbe9d6', '#f6d5b0', '#c08e62', '#ffffff', [-0.7, 0.42, -0.8], 0],
  [30, '#c3d3dc', '#fbe9d6', '#f4cfa4', '#bb875b', '#ffffff', [0.2, 0.5, -1], 0],
  [36, '#d3cfc4', '#fadcb4', '#eebb87', '#a3714a', '#fff0cf', [0.55, 0.28, -1], 0],
  [40, '#2f4468', '#f0b27a', '#cf9063', '#4a4353', '#ffd9a0', [-0.42, 0.075, -1], 0],
  [48.5, '#223454', '#dc9663', '#b57a55', '#33364a', '#ffcf94', [-0.42, 0.03, -1], 0.25],
  [52, '#152139', '#7d6068', '#7f6259', '#1c2740', '#f3d5b4', [-0.5, -0.1, -1], 0.7],
  [57, '#0a1222', '#33415e', '#75655f', '#18243d', '#e6ecfa', [-0.2, 0.33, -1], 1],
].map(([t, top, low, lit, shade, sun, dir, stars]) => ({t, top: hex(top), low: hex(low), lit: hex(lit), shade: hex(shade), sun: hex(sun), dir: new THREE.Vector3(...dir).normalize(), stars}));

const NOISE = `
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
`;
const LAND = `
float path(float z){return 3.6*sin(z*.045)+2.4*sin(z*.021+1.);}
// How much water there is at this depth of the journey: the Nile.
float river(float z){return smoothstep(-338.,-352.,z)*smoothstep(-448.,-434.,z);}
float dune(vec2 p,float size){
 float u=(p.x*.5+p.y*.87+noise(p*.9/size)*size*1.1)/size;
 float s=fract(u);
 float up=s<.74?pow(s/.74,1.7):1.-smoothstep(0.,1.,(s-.74)/.26);
 return up*(.35+.9*noise(p*.7/size+7.));
}
float land(vec2 p){
 float side=abs(p.x-path(p.y));
 float far=smoothstep(4.,42.,side);
 float h=dune(p,30.)*7.5*far+dune(p+40.,11.)*1.05*smoothstep(1.5,9.,side)+noise(p*.02)*5.*far;
 return h-river(p.y)*(1.2+h*mix(1.,.55,smoothstep(38.,75.,side)));
}
`;
const HAZE = `
uniform vec3 uTop,uLow,uLit,uShade,uSun,uDir;uniform float uTime,uFar;
vec3 haze(vec3 c,vec3 w){float d=length(w-cameraPosition);float f=1.-exp(-pow(d/uFar,1.6));
 vec3 v=normalize(w-cameraPosition);float g=pow(max(dot(v,uDir),0.),7.);
 return mix(c,mix(uLow,uSun,g*.35),f);}
`;
const pathAt = (z) => 3.6 * Math.sin(z * 0.045) + 2.4 * Math.sin(z * 0.021 + 1);

export const createWorld = () => {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(46, 1, 0.3, 600);
  const u = {
    uTop: {value: new THREE.Vector3()}, uLow: {value: new THREE.Vector3()}, uLit: {value: new THREE.Vector3()}, uShade: {value: new THREE.Vector3()},
    uSun: {value: new THREE.Vector3()}, uDir: {value: new THREE.Vector3()}, uStars: {value: 0}, uTime: {value: 0}, uFar: {value: 150}, uWalk: {value: 0},
  };
  const shader = (vertexShader, fragmentShader, extra = {}) => new THREE.ShaderMaterial({uniforms: u, vertexShader, fragmentShader, ...extra});

  // Sky, sun or moon, and stars.
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(400, 32, 20),
    shader(
      `varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      `${NOISE}${HAZE}uniform float uStars;varying vec3 v;
      void main(){vec3 d=normalize(v);float h=max(d.y,0.);
       vec3 c=mix(uLow,uTop,pow(smoothstep(0.,.62,h),.62));
       float s=max(dot(d,uDir),0.);
       c+=uSun*(pow(s,9.)*.16+pow(s,90.)*.22)*(1.-uStars*.55);
       c=mix(c,uSun,smoothstep(.99925,.9994,s));
       if(uStars>0.){vec2 q=vec2(atan(d.x,-d.z),d.y)*vec2(95.,120.);vec2 g=floor(q);float r=hash(g);
        vec2 o=vec2(hash(g+3.),hash(g+9.))*.7+.15;float b=smoothstep(.12*r,0.,length(fract(q)-o));
        c+=vec3(1.,.95,.86)*b*step(.86,r)*uStars*smoothstep(.02,.25,h)*(.65+.35*sin(uTime*1.3+r*80.));}
       c+=(hash(gl_FragCoord.xy)-.5)/200.;
       gl_FragColor=vec4(c,1.);}`,
      {side: THREE.BackSide, depthWrite: false},
    ),
  );
  scene.add(sky);

  // Sand. The grid follows the traveller; its shape comes from the position on the map.
  const grid = new THREE.PlaneGeometry(1, 1, 190, 170).rotateX(-Math.PI / 2);
  const gp = grid.attributes.position;
  for (let i = 0; i < gp.count; i++) {
    const a = gp.getX(i) * 2;
    const b = 0.5 - gp.getZ(i);
    gp.setXYZ(i, Math.sign(a) * Math.abs(a) ** 1.7 * 190, 0, 12 - b ** 1.9 * 330);
  }
  const ground = new THREE.Mesh(
    grid,
    shader(
      `${NOISE}${LAND}varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;w.y=land(w.xz);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
      `${NOISE}${LAND}${HAZE}uniform float uWalk;varying vec3 w;
      void main(){
       float d=length(w-cameraPosition);float e=.12+d*.012;
       float h=land(w.xz);
       vec3 n=normalize(vec3(h-land(w.xz+vec2(e,0.)),e,h-land(w.xz+vec2(0.,e))));
       float near=smoothstep(34.,4.,d);
       float rip=sin((w.x*.5+w.z*1.9+noise(w.xz*.7)*3.)*5.);
       n=normalize(n+vec3(.05,0.,.13)*rip*near);
       vec3 l=normalize(vec3(uDir.x*1.5,max(uDir.y,.16)+.12,uDir.z*.55));
       float lit=smoothstep(-.08,.72,dot(n,l));
       vec3 c=mix(uShade,uLit,lit);
       c*=.95+.1*noise(w.xz*.35)+(hash(floor(w.xz*42.))-.5)*.07*near;
       c+=uSun*pow(max(dot(reflect(normalize(w-cameraPosition),n),l),0.),24.)*.1*lit;
       // The route: the dotted line of a trip, lit up as you walk it.
       float px=w.x-path(w.z);float cell=fract(w.z/1.5)-.5;
       float dot_=smoothstep(.2,.13,length(vec2(px,cell*1.5)*vec2(1.,.62)));
       float on=smoothstep(58.,20.,d)*(1.-river(w.z));
       c=mix(c,mix(vec3(.66,.4,.165),vec3(.96,.72,.48),smoothstep(.75,.35,uLow.g*.6+uTop.g*.4)),dot_*on*.95);
       gl_FragColor=vec4(haze(c,w),1.);}`,
    ),
  );
  ground.frustumCulled = false;
  scene.add(ground);

  // The Nile.
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(420, 104, 1, 1).rotateX(-Math.PI / 2),
    shader(
      `varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
      `${NOISE}${HAZE}varying vec3 w;
      void main(){vec3 v=normalize(w-cameraPosition);float d=length(w-cameraPosition);
       float a=noise(w.xz*vec2(.5,1.6)+uTime*vec2(.2,.35))-.5,b=noise(w.xz*vec2(1.3,3.9)-uTime*vec2(.3,.5))-.5;
       vec3 n=normalize(vec3((a*.5+b*.35)*.22,1.,(a+b)*.3));
       vec3 r=reflect(v,n);
       vec3 c=mix(uLow,uTop,pow(smoothstep(0.,.55,max(r.y,0.)),.6));
       c=mix(uShade*.75,c,.45+.5*pow(1.-max(-v.y,0.),4.));
       c+=uSun*pow(max(dot(r,uDir),0.),70.)*.9;
       gl_FragColor=vec4(haze(c,w),1.);}`,
    ),
  );
  water.position.set(0, -0.35, -392);
  scene.add(water);

  // Stone, wood, leaves and sails share one simple light.
  const solid = (tint, amount = 1) =>
    new THREE.ShaderMaterial({
      uniforms: {...u, uTint: {value: hex(tint)}, uAmount: {value: amount}},
      side: THREE.DoubleSide,
      vertexShader: `varying vec3 w;varying vec3 l0;void main(){vec4 p=vec4(position,1.);
       #ifdef USE_INSTANCING
       p=instanceMatrix*p;
       #endif
       l0=position;w=(modelMatrix*p).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
      fragmentShader: `${NOISE}${HAZE}uniform vec3 uTint;uniform float uAmount;varying vec3 w;varying vec3 l0;
      void main(){vec3 n=normalize(cross(dFdx(w),dFdy(w)));
       float s=smoothstep(-.35,.75,dot(n,normalize(vec3(uDir.x*1.6,max(uDir.y,.1)+.25,.35))));
       vec3 c=mix(uShade,uLit,s);c=mix(c,uTint*(.35+.75*s)*(.35+.75*dot(uLit,vec3(.33))),uAmount);
       float d=length(w-cameraPosition);c*=.96+.035*smoothstep(.2,.8,abs(fract(w.y*.8)*2.-1.))*smoothstep(150.,50.,d)+.07*noise(w.xy*vec2(1.2,3.));
       gl_FragColor=vec4(haze(c,w),1.);}`,
    });
  const stone = solid('#d9a874', 0.25);
  const add = (g, m, x, y, z, s = 1, ry = 0) => {
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    o.scale.setScalar(s);
    o.rotation.y = ry;
    scene.add(o);
    return o;
  };

  // Giza.
  const pyramid = new THREE.ConeGeometry(0.92, 1, 4, 1).rotateY(Math.PI / 4).translate(0, 0.5, 0);
  for (const [x, z, s] of [[-40, -98, 27], [-88, -150, 38], [62, -172, 32], [-8, -84, 5], [-14, -80, 4.2]]) add(pyramid, stone, x, -1, z, s);

  // Old Cairo: houses, domes and minarets on both sides of the road.
  const house = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const dome = new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2);
  const tower = new THREE.LatheGeometry([[0.5, 0], [0.5, 4.2], [0.72, 4.35], [0.72, 4.6], [0.4, 4.6], [0.38, 6.6], [0.56, 6.72], [0.56, 6.9], [0.28, 6.9], [0.26, 8], [0.42, 8.35], [0.2, 8.9], [0, 9.6]].map(([x, y]) => new THREE.Vector2(x, y)), 32);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const houses = new THREE.InstancedMesh(house, stone, 64);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < 64; i++) {
    const side = i % 2 ? 1 : -1;
    const z = -232 - rnd() * 74;
    m4.compose(new THREE.Vector3(pathAt(z) + side * (17 + rnd() * 36), -1, z), new THREE.Quaternion(), new THREE.Vector3(4 + rnd() * 6, 4 + rnd() * 7, 4 + rnd() * 6));
    houses.setMatrixAt(i, m4);
  }
  houses.frustumCulled = false;
  scene.add(houses);
  for (const [x, z, s] of [[-19, -262, 1], [25, -286, 1.25], [-34, -302, 1.3]]) {
    add(house, stone, x, -1, z, 1).scale.set(13 * s, 7 * s, 12 * s);
    add(dome, stone, x, 7 * s - 1, z, 4.4 * s);
    add(house, stone, x, 6 * s, z, 1).scale.set(8 * s, 1.6 * s, 8 * s);
    for (const dx of [-7.4, 7.4]) add(tower, stone, x + dx * s, -1, z + 4 * s, 1.9 * s);
  }

  // Palms along the Nile and at the oasis.
  const trunk = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, -1, 0], [0.12, 1.5, 0], [0.4, 3.4, 0], [0.9, 5.2, 0]].map((v) => new THREE.Vector3(...v))), 10, 0.13, 6);
  const leafs = [];
  for (let k = 0; k < 13; k++) {
    const a = (k / 13) * Math.PI * 2 + (k % 2) * 0.2;
    const droop = 0.5 + (k % 3) * 0.28;
    const at = (q, w) => {
      const r = q * 2.5;
      const y = 5.2 + Math.sin(q * 2.2) * 0.75 - droop * q * q * 1.7;
      return [0.9 + Math.cos(a) * r - Math.sin(a) * w, y - Math.abs(w) * 0.5, Math.sin(a) * r + Math.cos(a) * w];
    };
    for (let j = 0; j < 6; j++) {
      const [q0, q1] = [j / 6, (j + 1) / 6];
      const [w0, w1] = [q0, q1].map((q) => 0.34 * Math.sin(Math.PI * Math.min(1, q * 0.85 + 0.12)));
      for (const s of [-1, 1]) leafs.push(...at(q0, 0), ...at(q0, s * w0), ...at(q1, 0), ...at(q1, 0), ...at(q0, s * w0), ...at(q1, s * w1));
    }
  }
  const crown = new THREE.BufferGeometry();
  crown.setAttribute('position', new THREE.Float32BufferAttribute(leafs, 3));
  const COUNT = 74;
  const trunks = new THREE.InstancedMesh(trunk, solid('#7a5a40', 0.7), COUNT);
  const crowns = new THREE.InstancedMesh(crown, solid('#4d6a48', 0.8), COUNT);
  for (let i = 0; i < COUNT; i++) {
    const far = i < 44; // the first group stands on the banks, the rest around the road before the river
    const side = i % 2 ? 1 : -1;
    const z = far ? (i % 4 < 2 ? -436 - rnd() * 16 : -322 - rnd() * 18) : -160 - rnd() * 48;
    const x = pathAt(z) + side * (far ? (side < 0 ? 30 : 14) + rnd() * 50 : 21 + rnd() * 26);
    const s = 1 + rnd() * 0.75;
    m4.compose(new THREE.Vector3(x, far ? 0.2 : 0.8, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * 6.3), new THREE.Vector3(s, s, s));
    trunks.setMatrixAt(i, m4);
    crowns.setMatrixAt(i, m4);
  }
  trunks.frustumCulled = crowns.frustumCulled = false;
  scene.add(trunks, crowns);

  // Feluccas.
  const sailShape = new THREE.Shape();
  sailShape.moveTo(-1.7, 0.7);
  sailShape.quadraticCurveTo(0.2, 3.4, 1.5, 7.4);
  sailShape.quadraticCurveTo(2.5, 3.6, 2.2, 0.9);
  sailShape.quadraticCurveTo(0.3, 0.3, -1.7, 0.7);
  const sail = new THREE.ShapeGeometry(sailShape, 14);
  const hull = new THREE.SphereGeometry(1, 20, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(3.3, 0.75, 0.8);
  const mast = new THREE.CylinderGeometry(0.05, 0.07, 5, 6).translate(0.2, 2.5, 0);
  const boats = [[-13, -388, 1.25, 0.2], [12, -404, 1.1, 0.35], [-34, -412, 1.4, -0.2], [30, -376, 1.2, 0.1]].map(([x, z, s, ry], i) => {
    const b = new THREE.Group();
    b.add(new THREE.Mesh(sail, solid('#fff4e2', 0.85)), new THREE.Mesh(hull, solid('#6b4a36', 0.8)), new THREE.Mesh(mast, solid('#6b4a36', 0.8)));
    b.position.set(x, 0.1, z);
    b.scale.setScalar(s);
    b.rotation.y = ry;
    b.userData = {x, drift: i % 2 ? -1 : 1};
    scene.add(b);
    return b;
  });

  // Fine dust in the air.
  const dust = new Float32Array(90 * 3).map(() => Math.random());
  const dustGeometry = new THREE.BufferGeometry();
  dustGeometry.setAttribute('position', new THREE.BufferAttribute(dust, 3));
  const motes = new THREE.Points(
    dustGeometry,
    shader(
      `uniform float uTime;varying float a;void main(){vec3 p=position;p.y=fract(p.y+uTime*.012*(.4+position.x));p.x=fract(p.x+uTime*.006);
       vec3 q=(p-.5)*vec3(22.,11.,14.)+vec3(0.,3.,-10.);a=sin(p.y*3.14)*(.5+.5*sin(uTime+position.z*40.));
       vec4 m=viewMatrix*vec4(q+vec3(cameraPosition.x,0.,cameraPosition.z),1.);gl_Position=projectionMatrix*m;gl_PointSize=(8.+22.*position.z*position.z)/-m.z*4.;}`,
      `uniform vec3 uSun;varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(uSun,smoothstep(.5,.0,d)*a*.55);}`,
      {transparent: true, depthWrite: false},
    ),
  );
  motes.frustumCulled = false;
  scene.add(motes);

  /* Where the traveller is at each beat of the story: [time, depth]. */
  const WALK = [[0, 0], [3, -16], [12, -52], [21.5, -140], [31, -222], [38.5, -330], [49.5, -404], [57, -470], [60, -486]];
  const walk = (t) => {
    let i = 1;
    while (i < WALK.length - 1 && WALK[i][0] < t) i++;
    const [[t0, z0], [t1, z1]] = [WALK[i - 1], WALK[i]];
    return mix(z0, z1, Math.min(1, Math.max(0, (t - t0) / (t1 - t0))));
  };

  return {
    scene,
    camera,
    update(t, now, view) {
      let i = 1;
      while (i < DAY.length - 1 && DAY[i].t < t) i++;
      const [a, b] = [DAY[i - 1], DAY[i]];
      const q = ramp(t, a.t, b.t, (x) => x);
      u.uTop.value.lerpVectors(a.top, b.top, q);
      u.uLow.value.lerpVectors(a.low, b.low, q);
      u.uLit.value.lerpVectors(a.lit, b.lit, q);
      u.uShade.value.lerpVectors(a.shade, b.shade, q);
      u.uSun.value.lerpVectors(a.sun, b.sun, q);
      u.uDir.value.lerpVectors(a.dir, b.dir, q).normalize();
      u.uStars.value = mix(a.stars, b.stars, q);
      u.uTime.value = now % 1000;
      const z = walk(t);
      const river = ramp(z, -335, -355, (x) => x) * (1 - ramp(z, -432, -450, (x) => x));
      camera.position.set(pathAt(z) * 0.85 + view.px * 0.6, 2.7 + river * 0.5 + Math.sin(now * 0.5) * 0.05 - view.py * 0.25, z);
      camera.lookAt(mix(pathAt(z - 26), pathAt(z), 0.35) + view.px * 1.6, 7.6 - view.py * 0.5, z - 26);
      ground.position.z = Math.round(z);
      ground.position.x = 0;
      sky.position.copy(camera.position);
      for (const boat of boats) {
        boat.position.x = boat.userData.x + Math.sin(now * 0.05 + boat.userData.x) * 3 * boat.userData.drift;
        boat.rotation.z = Math.sin(now * 0.8 + boat.userData.x) * 0.025;
      }
    },
  };
};
