import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/* ------------------------------------------------------------------ *
 *  Renderer
 * ------------------------------------------------------------------ */
const canvas = document.querySelector('#scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xe9eaec);
scene.fog = new THREE.Fog(0xdfe1e5, 17, 34);

const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80);
camera.position.set(0, 2.35, 8.7);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 1.5, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.enablePan = false;
controls.minDistance = 5.2;
controls.maxDistance = 13;
controls.minPolarAngle = 0.55;
controls.maxPolarAngle = 1.62;
controls.rotateSpeed = 0.75;
controls.zoomSpeed = 0.7;
controls.autoRotate = true;
controls.autoRotateSpeed = 0.35;
controls.update();

/* ------------------------------------------------------------------ *
 *  Responsive framing: the whole figure stays in view on any screen
 * ------------------------------------------------------------------ */
const SUBJECT = { width: 2.9, height: 3.2 };
let userAdjusted = false;
let viewportMode = '';

controls.addEventListener('start', () => {
  controls.autoRotate = false;
  userAdjusted = true;
});

function frame() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const aspect = w / h;

  renderer.setSize(w, h, false);
  camera.aspect = aspect;

  const short = aspect > 1 && h <= 540;
  const portrait = aspect < 1;
  const mode = short ? 'short' : portrait ? 'portrait' : 'desktop';

  const settings = { fov: short ? 34 : portrait ? 38 : 30, fillW: 0.8, fillH: 0.66 };

  camera.fov = settings.fov;
  camera.updateProjectionMatrix();

  const vTan = Math.tan(THREE.MathUtils.degToRad(settings.fov) / 2);
  const hTan = vTan * aspect;
  let dist;
  let targetY = 1.5;

  if (mode === 'desktop') {
    dist = Math.max(
      SUBJECT.height / 2 / vTan / settings.fillH,
      SUBJECT.width / 2 / hTan / settings.fillW
    );
  } else {
    /* Centre the figure in the real gap between the title and the buttons */
    const hud = document.querySelector('.hud').getBoundingClientRect();
    const nav = document.querySelector('.controls').getBoundingClientRect();
    const top = (Math.max(hud.bottom, 0) + 16) / h;
    const bottom = (Math.min(nav.top, h) - 16) / h;
    const band = Math.max(bottom - top, 0.28);
    const center = (top + bottom) / 2;

    dist = Math.max(
      SUBJECT.height / (band * 0.93) / (2 * vTan),
      SUBJECT.width / 0.92 / (2 * hTan)
    );
    dist = Math.min(Math.max(dist, 5.5), 16);

    targetY = 1.5 + (0.5 - center) * 2 * dist * vTan;
  }

  controls.minDistance = dist * 0.45;
  controls.maxDistance = dist * 2;

  const modeChanged = mode !== viewportMode;
  viewportMode = mode;

  if (!userAdjusted || modeChanged) {
    const elevation = 0.1;
    controls.target.set(0, targetY, 0);
    camera.position.set(
      0,
      targetY + Math.sin(elevation) * dist,
      Math.cos(elevation) * dist
    );
    userAdjusted = false;
    controls.update();
  }
}

let frameQueued = false;
function scheduleFrame() {
  if (frameQueued) return;
  frameQueued = true;
  requestAnimationFrame(() => {
    frameQueued = false;
    frame();
  });
}

window.addEventListener('resize', scheduleFrame);
window.addEventListener('orientationchange', () => setTimeout(frame, 150));
if (window.visualViewport) window.visualViewport.addEventListener('resize', scheduleFrame);

/* ------------------------------------------------------------------ *
 *  Studio room (soft grey box with visible corners)
 * ------------------------------------------------------------------ */
const room = new THREE.Mesh(
  new THREE.BoxGeometry(17, 11, 17),
  new THREE.MeshStandardMaterial({ color: 0xe6e7ea, roughness: 0.96, metalness: 0, side: THREE.BackSide })
);
room.position.y = 5.5;
room.receiveShadow = true;
scene.add(room);

/* ------------------------------------------------------------------ *
 *  Lights
 * ------------------------------------------------------------------ */
scene.add(new THREE.HemisphereLight(0xffffff, 0xc9ccd2, 1.25));

const keyLight = new THREE.DirectionalLight(0xffffff, 2.1);
keyLight.position.set(3.4, 8.2, 4.6);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.left = -5;
keyLight.shadow.camera.right = 5;
keyLight.shadow.camera.top = 7;
keyLight.shadow.camera.bottom = -2;
keyLight.shadow.camera.near = 1;
keyLight.shadow.camera.far = 22;
keyLight.shadow.bias = -0.0006;
keyLight.shadow.normalBias = 0.02;
scene.add(keyLight);

const fillLight = new THREE.DirectionalLight(0xdfe7f4, 0.55);
fillLight.position.set(-6, 3.4, -3.5);
scene.add(fillLight);

const rimLight = new THREE.DirectionalLight(0xffffff, 0.35);
rimLight.position.set(0, 2, -7);
scene.add(rimLight);

/* Soft blob shadow for that even, bounced-light studio look */
function blobTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(96, 100, 110, 0.62)');
  g.addColorStop(0.45, 'rgba(96, 100, 110, 0.28)');
  g.addColorStop(1, 'rgba(96, 100, 110, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const blob = new THREE.Mesh(
  new THREE.PlaneGeometry(2.9, 2.0),
  new THREE.MeshBasicMaterial({ map: blobTexture(), transparent: true, depthWrite: false })
);
blob.rotation.x = -Math.PI / 2;
blob.position.set(0, 0.006, 0.06);
scene.add(blob);

/* ------------------------------------------------------------------ *
 *  Character construction
 * ------------------------------------------------------------------ */
const skin = new THREE.MeshStandardMaterial({
  color: 0xf5f5f6,
  roughness: 0.83,
  metalness: 0,
});

/** Revolve a soft profile around the Y axis. Points go bottom -> top. */
function lathe(points, segments = 72, radial = 64) {
  const curve = new THREE.CatmullRomCurve3(
    points.map(([r, y]) => new THREE.Vector3(r, y, 0)),
    false,
    'catmullrom',
    0.5
  );
  const profile = curve
    .getPoints(segments)
    .map((v) => new THREE.Vector2(Math.max(v.x, 0.0008), v.y));
  return new THREE.LatheGeometry(profile, radial);
}

function mesh(geometry, opts = {}) {
  const m = new THREE.Mesh(geometry, skin);
  m.castShadow = true;
  m.receiveShadow = true;
  if (opts.scale) m.scale.set(opts.scale[0], opts.scale[1], opts.scale[2]);
  if (opts.position) m.position.set(opts.position[0], opts.position[1], opts.position[2]);
  return m;
}

const character = new THREE.Group();
scene.add(character);

/* Root at floor level; the body group pivots at the hips. */
const root = new THREE.Group();
character.add(root);

const body = new THREE.Group();
body.position.y = 0.98;
root.add(body);

/* Torso: soft pear, narrow at the hips, a little wider at the chest. */
const torso = mesh(
  lathe([
    [0.003, 0.0],
    [0.145, 0.02],
    [0.245, 0.09],
    [0.295, 0.24],
    [0.325, 0.48],
    [0.335, 0.68],
    [0.315, 0.84],
    [0.245, 0.95],
    [0.12, 1.015],
    [0.004, 1.05],
  ]),
  { scale: [1, 1, 0.86] }
);
body.add(torso);

/* Head: big smooth sphere, slightly wider than tall. */
const headPivot = new THREE.Group();
headPivot.position.y = 1.47;
body.add(headPivot);

const head = mesh(new THREE.SphereGeometry(0.545, 72, 54), {
  scale: [1, 0.985, 0.96],
  position: [0, 0, 0],
});
headPivot.add(head);

/* Arms: tapered tubes with a rounded mitt at the end. */
const armProfile = [
  [0.004, 0.045],
  [0.098, 0.015],
  [0.112, -0.06],
  [0.117, -0.28],
  [0.111, -0.52],
  [0.102, -0.7],
  [0.113, -0.83],
  [0.1, -0.9],
  [0.055, -0.945],
  [0.004, -0.955],
];

const armL = new THREE.Group();
armL.position.set(-0.305, 0.82, 0);
body.add(armL);
armL.add(mesh(lathe(armProfile), { scale: [1, 1, 0.94] }));

const armR = new THREE.Group();
armR.position.set(0.305, 0.82, 0);
body.add(armR);
armR.add(mesh(lathe(armProfile), { scale: [1, 1, 0.94] }));

/* Legs: thick rounded columns that meet under the hips. */
const legProfile = [
  [0.004, -1.0],
  [0.105, -0.965],
  [0.143, -0.885],
  [0.152, -0.62],
  [0.156, -0.3],
  [0.163, -0.06],
  [0.145, 0.05],
  [0.004, 0.09],
];

const legL = new THREE.Group();
legL.position.set(-0.168, 0.98, 0);
root.add(legL);
legL.add(mesh(lathe(legProfile), { scale: [1, 1, 0.92] }));

const legR = new THREE.Group();
legR.position.set(0.168, 0.98, 0);
root.add(legR);
legR.add(mesh(lathe(legProfile), { scale: [1, 1, 0.92] }));

/* ------------------------------------------------------------------ *
 *  Poses / animations
 * ------------------------------------------------------------------ */
const BASE_POSE = {
  bodyY: 0,
  bodyX: 0,
  bodyTurn: 0,
  bodyZ: 0,
  headX: 0,
  headY: 0,
  headZ: 0,
  armLX: 0,
  armLZ: -0.15,
  armRX: 0,
  armRZ: 0.15,
  legLX: 0,
  legRX: 0,
  breath: 1,
};

const animations = {
  idle(t) {
    const b = Math.sin(t * 1.5);
    return {
      bodyY: b * 0.012,
      bodyZ: Math.sin(t * 0.5) * 0.016,
      headX: Math.sin(t * 1.1 + 0.5) * 0.045,
      headY: Math.sin(t * 0.62) * 0.11,
      headZ: Math.sin(t * 0.8) * 0.035,
      armLX: Math.sin(t * 1.25) * 0.055,
      armRX: Math.sin(t * 1.25 + 0.7) * 0.055,
      armLZ: -0.17 - Math.abs(Math.sin(t * 1.25)) * 0.02,
      armRZ: 0.17 + Math.abs(Math.sin(t * 1.25)) * 0.02,
      breath: 1 + b * 0.013,
    };
  },

  wave(t) {
    const swing = Math.sin(t * 8.5);
    return {
      bodyY: Math.sin(t * 3) * 0.008,
      bodyZ: -0.035 + Math.sin(t * 2) * 0.012,
      headZ: 0.075 + Math.sin(t * 2) * 0.02,
      headY: -0.12,
      headX: -0.03,
      armRZ: 2.28 + swing * 0.1,
      armRX: swing * 0.26,
      armLZ: -0.2,
      armLX: Math.sin(t * 2.2) * 0.06,
      breath: 1 + Math.sin(t * 3) * 0.008,
    };
  },

  dance(t) {
    const beat = Math.sin(t * 7.5);
    const bounce = Math.abs(Math.sin(t * 7.5));
    return {
      bodyY: -0.02 + bounce * 0.075,
      bodyTurn: Math.sin(t * 3.75) * 0.13,
      bodyZ: Math.sin(t * 3.75) * 0.085,
      headZ: Math.sin(t * 3.75 + 0.4) * 0.14,
      headY: Math.sin(t * 7.5) * 0.16,
      headX: Math.sin(t * 3.75) * 0.05,
      armLZ: -1.55 + beat * 0.4,
      armLX: Math.sin(t * 7.5 + 1.2) * 0.3,
      armRZ: 1.55 + beat * 0.4,
      armRX: -Math.sin(t * 7.5 + 1.2) * 0.3,
      legLX: beat * 0.13,
      legRX: -beat * 0.13,
      breath: 1 + Math.sin(t * 15) * 0.006,
    };
  },

  walk(t) {
    const s = Math.sin(t * 6.5);
    const c = Math.cos(t * 6.5);
    return {
      bodyY: -0.075 + Math.abs(c) * 0.03,
      bodyTurn: s * 0.07,
      bodyZ: s * 0.028,
      headY: -s * 0.06,
      headX: Math.sin(t * 13) * 0.02,
      armLX: -s * 0.5,
      armRX: s * 0.5,
      armLZ: -0.13,
      armRZ: 0.13,
      legLX: s * 0.44,
      legRX: -s * 0.44,
      breath: 1 + Math.abs(s) * 0.007,
    };
  },
};

const pose = { ...BASE_POSE };
let current = 'idle';
let animTime = 0;

function applyPose(p) {
  root.position.y = p.bodyY;
  body.rotation.set(p.bodyX, p.bodyTurn, p.bodyZ);
  headPivot.rotation.set(p.headX, p.headY, p.headZ);
  armL.rotation.set(p.armLX, 0, p.armLZ);
  armR.rotation.set(p.armRX, 0, p.armRZ);
  legL.rotation.x = p.legLX;
  legR.rotation.x = p.legRX;
  torso.scale.y = p.breath;
}

/* ------------------------------------------------------------------ *
 *  UI
 * ------------------------------------------------------------------ */
const chips = [...document.querySelectorAll('.chip')];
chips.forEach((chip) => {
  chip.addEventListener('click', () => {
    const next = chip.dataset.anim;
    if (!animations[next] || next === current) return;
    current = next;
    animTime = 0;
    chips.forEach((c) => c.classList.toggle('is-active', c === chip));
  });
});

/* ------------------------------------------------------------------ *
 *  Loop
 * ------------------------------------------------------------------ */
const clock = new THREE.Clock();

frame();

function tick() {
  const dt = Math.min(clock.getDelta(), 0.05);
  animTime += dt;

  const target = { ...BASE_POSE, ...animations[current](animTime) };
  const k = 1 - Math.exp(-dt * 9);
  for (const key in pose) pose[key] += (target[key] - pose[key]) * k;

  applyPose(pose);
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}

tick();
