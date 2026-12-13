// Realm of the Deep: game state, hybrid camera, fishing loop and UI wiring.
import * as THREE from 'three';
import { REGIONS, SPECIES, BAITS, GEAR, TIMES, WEATHERS, EVENTS, RARITY_COLOR } from './data.js';
import { buildSky, buildWater, buildRegion, buildCharacter, buildFish, mat, groundTexture } from './world.js';
import { AudioEngine } from './audio.js';
import { fishArtSVG } from './fishart.js';

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');

// ---------- persistent state ----------
const SAVE_KEY = 'realm-of-the-deep-save-v1';
function freshSave() {
  return { coins: 120, xp: 0, level: 1, caught: 0, day: 1, region: 'emerald',
    unlocked: ['emerald'], gear: { rod: 0, reel: 0, line: 0 }, baits: ['earthworm'],
    bait: 'earthworm', journal: {}, quest: 0, questDone: 0, streak: 0, bestStreak: 0 };
}
function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return freshSave();
    const s = { ...freshSave(), ...JSON.parse(raw) };
    if (!REGIONS.some(r => r.id === s.region)) s.region = 'emerald';
    s.coins = Math.max(0, +s.coins || 0); s.caught = Math.max(0, +s.caught || 0);
    return s;
  } catch { return freshSave(); }
}
let save = loadSave();
const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch {} };

// ---------- renderer / scene ----------
const canvas = $('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.24;
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xbfe3e2, 55, 320);
const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 900);
function resize() {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

const sun = new THREE.DirectionalLight(0xfff2d0, 2.6);
sun.position.set(45, 62, -55); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -48; sun.shadow.camera.right = 48;
sun.shadow.camera.top = 48; sun.shadow.camera.bottom = -48;
sun.shadow.camera.near = 5; sun.shadow.camera.far = 220;
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 4;
scene.add(sun);
scene.add(new THREE.HemisphereLight(0xbfe8ff, 0x3a5a44, 0.95));
const fill = new THREE.DirectionalLight(0x9ad8e8, 0.5); fill.position.set(-40, 25, 50); scene.add(fill);
// warm rim from the low sun side, separates character and trees from the backdrop
const rim = new THREE.DirectionalLight(0xffb878, 1.05); rim.position.set(-55, 18, -70); scene.add(rim);
// dock lantern pools of warm light
for (const lz of [6, -3, -12]) {
  const lampLight = new THREE.PointLight(0xffb84d, 14, 17, 1.9);
  lampLight.position.set(0, 3.6, lz); scene.add(lampLight);
}

const sky = buildSky(scene);
let region = REGIONS.find(r => r.id === save.region) || REGIONS[0];
let waterKit = buildWater(region); scene.add(waterKit.water);
let regionGroup = buildRegion(region); scene.add(regionGroup);

// underwater floor with plants so the shallows read as depth, not a plane
const floorTex = groundTexture('#7d8f68', ['#5c7050', '#97a87c', '#6b7f5e', '#a8b48a'], 2024);
floorTex.repeat.set(30, 30);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(420, 420),
  new THREE.MeshStandardMaterial({ map: floorTex, roughness: 1 }));
floor.rotation.x = -Math.PI / 2; floor.position.set(0, -3.4, -70); scene.add(floor);
const weedGroup = new THREE.Group(); scene.add(weedGroup);
for (let i = 0; i < 55; i++) {
  const weed = new THREE.Mesh(new THREE.ConeGeometry(0.16, rand(1.6, 3.2), 5),
    mat([0x2c7a52, 0x3a9a6b, 0x267e6b][i % 3], 0.9));
  weed.position.set(rand(-85, 85), -2.2, rand(-95, 2)); weedGroup.add(weed);
}
// drifting surface sparkles / spora
const motes = (() => {
  const n = 260, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { pos[i*3] = rand(-70, 70); pos[i*3+1] = rand(0.4, 9); pos[i*3+2] = rand(-90, 16); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xfff2c8, size: 0.14, transparent: true, opacity: 0.75 }));
  scene.add(pts); return pts;
})();
// rain
const rain = (() => {
  const n = 900, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { pos[i*3] = rand(-45, 45); pos[i*3+1] = rand(0, 34); pos[i*3+2] = rand(-70, 24); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xbfe0f2, size: 0.16, transparent: true, opacity: 0.65 }));
  pts.visible = false; scene.add(pts); return pts;
})();

// ---------- character, rod, line, bobber ----------
const player = buildCharacter();
player.position.set(0.6, 1.2, -4.5); player.rotation.y = 0; player.scale.setScalar(1.14); scene.add(player);
const P = player.userData.parts;
// soft contact shadow so the character sits on the dock, not floats
const contactShadow = new THREE.Mesh(new THREE.CircleGeometry(0.85, 24),
  new THREE.MeshBasicMaterial({ color: 0x0c1a20, transparent: true, opacity: 0.34, depthWrite: false }));
contactShadow.rotation.x = -Math.PI / 2; scene.add(contactShadow);
// layered mist bands drifting over the far shore (atmospheric depth)
const mistBands = [];
for (let i = 0; i < 4; i++) {
  const band = new THREE.Mesh(new THREE.PlaneGeometry(340, 9 + i * 5),
    new THREE.MeshBasicMaterial({ color: 0xeef4f0, transparent: true, opacity: 0.13,
      depthWrite: false, side: THREE.DoubleSide }));
  band.position.set(0, 5 + i * 6.5, -86 - i * 26);
  scene.add(band); mistBands.push(band);
}
const rodGroup = new THREE.Group(); scene.add(rodGroup);
const rodSegments = [];
for (let i = 0; i < 7; i++) {
  const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.035 - i * 0.0035, 0.042 - i * 0.0035, 0.62, 7),
    mat(i < 2 ? 0x5a4030 : 0x2e4a5a, 0.5));
  seg.castShadow = true; rodGroup.add(seg); rodSegments.push(seg);
}
const reelMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.12, 14), mat(0xc8a44a, 0.35));
reelMesh.rotation.x = Math.PI / 2; rodGroup.add(reelMesh);
const reelSpool = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.16, 14), mat(0x8a6a34, 0.4));
reelSpool.rotation.x = Math.PI / 2; rodGroup.add(reelSpool);
// spinning-reel body, stem and the crank arm + knob the left hand turns
const reelBody = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), mat(0x2e3a44, 0.4));
reelBody.scale.set(0.8, 1.15, 1.25); rodGroup.add(reelBody);
const reelStem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.3, 8), mat(0x2e3a44, 0.4));
rodGroup.add(reelStem);
const crankArm = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.3, 8), mat(0xc8a44a, 0.35));
rodGroup.add(crankArm);
const crankKnob = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.13, 4, 10), mat(0x3a2e22, 0.7));
rodGroup.add(crankKnob);
const rodGuides = [];
for (let i = 0; i < 5; i++) {
  const guide = new THREE.Mesh(new THREE.TorusGeometry(0.075 - i * 0.011, 0.013, 6, 14), mat(0xd8c48a, 0.35));
  rodGroup.add(guide); rodGuides.push(guide);
}
const rodHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.07, 0.85, 10), mat(0xc8a878, 0.85));
rodGroup.add(rodHandle);
const lineGeo = new THREE.BufferGeometry().setFromPoints(new Array(24).fill(0).map(() => new THREE.Vector3()));
const lineMesh = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0xf4f8ff, transparent: true, opacity: 0.95 }));
lineMesh.frustumCulled = false; scene.add(lineMesh);
const bobber = new THREE.Group();
const bobTop = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), mat(0xe8544a, 0.45)); bobTop.position.y = 0.06;
const bobBot = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), mat(0xf4f0e2, 0.45)); bobBot.position.y = -0.1;
bobber.add(bobTop, bobBot); bobber.visible = false; scene.add(bobber);
// splash rings
const rings = [];
for (let i = 0; i < 8; i++) {
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.55, 28),
    new THREE.MeshBasicMaterial({ color: 0xeafcff, transparent: true, opacity: 0, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.16; scene.add(ring);
  rings.push({ mesh: ring, t: 99 });
}
// droplet burst particles for splashes and leaping fish
const droplets = (() => {
  const n = 420, pos = new Float32Array(n * 3), vel = new Float32Array(n * 3), life = new Float32Array(n);
  for (let i = 0; i < n; i++) pos[i * 3 + 1] = -50;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xeafcff, size: 0.17,
    transparent: true, opacity: 0.92, depthWrite: false }));
  pts.frustumCulled = false; scene.add(pts);
  return { pts, pos, vel, life, cursor: 0, n };
})();
function burstDroplets(pos, count, power) {
  for (let k = 0; k < count; k++) {
    const i = droplets.cursor; droplets.cursor = (droplets.cursor + 1) % droplets.n;
    droplets.pos[i * 3] = pos.x + rand(-0.25, 0.25);
    droplets.pos[i * 3 + 1] = 0.25;
    droplets.pos[i * 3 + 2] = pos.z + rand(-0.25, 0.25);
    const a = rand(0, Math.PI * 2), sp = rand(0.4, 1.7) * power;
    droplets.vel[i * 3] = Math.cos(a) * sp;
    droplets.vel[i * 3 + 1] = rand(2.2, 4.6) * power;
    droplets.vel[i * 3 + 2] = Math.sin(a) * sp;
    droplets.life[i] = rand(0.45, 0.85);
  }
}
function splashAt(pos, big = false) {
  const r = rings.find(r => r.t > 1) || rings[0];
  r.t = 0; r.big = big; r.mesh.position.set(pos.x, 0.16, pos.z);
  burstDroplets(pos, big ? 64 : 26, big ? 1.25 : 0.8);
  audio.splash(big);
}

// ---------- catch / break effects, tiered by fish class ----------
const FX = { shake: 0, slowmo: 0, recoil: 0, snapT: 99, snapFrom: new THREE.Vector3(), escapeTrail: [] };
const sparkles = (() => {
  const n = 700, pos = new Float32Array(n * 3), vel = new Float32Array(n * 3);
  const col = new Float32Array(n * 3), life = new Float32Array(n);
  for (let i = 0; i < n; i++) pos[i * 3 + 1] = -60;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.13, vertexColors: true,
    transparent: true, opacity: 0.96, blending: THREE.AdditiveBlending, depthWrite: false }));
  pts.frustumCulled = false; scene.add(pts);
  return { pts, pos, vel, col, life, cursor: 0, n };
})();
function burstSparkles(pos, count, colors, power = 1, up = 3.2) {
  const c = new THREE.Color();
  for (let k = 0; k < count; k++) {
    const i = sparkles.cursor; sparkles.cursor = (sparkles.cursor + 1) % sparkles.n;
    sparkles.pos[i * 3] = pos.x + rand(-0.4, 0.4);
    sparkles.pos[i * 3 + 1] = Math.max(0.3, pos.y) + rand(-0.2, 0.5);
    sparkles.pos[i * 3 + 2] = pos.z + rand(-0.4, 0.4);
    const a = rand(0, Math.PI * 2), sp = rand(0.6, 3.4) * power;
    sparkles.vel[i * 3] = Math.cos(a) * sp;
    sparkles.vel[i * 3 + 1] = rand(1.4, up) * power;
    sparkles.vel[i * 3 + 2] = Math.sin(a) * sp;
    c.set(colors[k % colors.length]);
    sparkles.col[i * 3] = c.r; sparkles.col[i * 3 + 1] = c.g; sparkles.col[i * 3 + 2] = c.b;
    sparkles.life[i] = rand(0.7, 1.7);
  }
  sparkles.pts.geometry.attributes.color.needsUpdate = true;
}
const lightRings = [];
for (let i = 0; i < 5; i++) {
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 44),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0,
      side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.22; scene.add(ring);
  lightRings.push({ mesh: ring, t: 99, max: 8 });
}
function lightRingAt(pos, color, max = 8) {
  const r = lightRings.find(r => r.t > 1.6) || lightRings[0];
  r.t = 0; r.max = max; r.mesh.material.color.set(color);
  r.mesh.position.set(pos.x, 0.22, pos.z);
}
// god-ray cone shown over legendary catches
const godRays = new THREE.Group();
for (let i = 0; i < 7; i++) {
  const ray = new THREE.Mesh(new THREE.ConeGeometry(0.34 + (i % 3) * 0.18, 13, 8, 1, true),
    new THREE.MeshBasicMaterial({ color: i % 2 ? 0x9874c7 : 0xffd76a, transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  const a = i / 7 * Math.PI * 2;
  ray.position.set(Math.cos(a) * 1.7, 7.5, Math.sin(a) * 1.7);
  ray.rotation.z = Math.cos(a) * 0.24; ray.rotation.x = -Math.sin(a) * 0.24;
  godRays.add(ray);
}
godRays.visible = false; scene.add(godRays);
let godRaysT = 99;
const CATCH_FX = {
  Common:    { splash: false, sparkles: 0,   colors: [0xeafcff], ring: 0,        shake: 0,    slowmo: 0,    rays: false, frame: '' },
  Uncommon:  { splash: false, sparkles: 26,  colors: [0x7ee2a0, 0xeafcff], ring: 0x7ee2a0, shake: 0, slowmo: 0, rays: false, frame: '' },
  Rare:      { splash: true,  sparkles: 90,  colors: [0x69c8ff, 0xbfe8ff, 0xffffff], ring: 0x69c8ff, shake: 0.12, slowmo: 0, rays: false, frame: 'rare' },
  Epic:      { splash: true,  sparkles: 190, colors: [0xc89aff, 0x9874c7, 0xffe8ff], ring: 0xc89aff, shake: 0.22, slowmo: 0.85, rays: false, frame: 'epic' },
  Legendary: { splash: true,  sparkles: 380, colors: [0xffd76a, 0x9874c7, 0xffffff, 0xff9ad5], ring: 0xffd76a, shake: 0.4, slowmo: 1.15, rays: true, frame: 'legendary' },
  Mythic:    { splash: true,  sparkles: 520, colors: [0xffd76a, 0xff9ad5, 0x9874c7, 0xffffff], ring: 0xff9ad5, shake: 0.55, slowmo: 1.35, rays: true, frame: 'legendary' },
};
function catchEffects(sp, pos) {
  const fx = CATCH_FX[sp.rarity] || CATCH_FX.Common;
  if (fx.splash) splashAt(pos, true); else burstDroplets(pos, 22, 0.85);
  if (fx.sparkles) burstSparkles(pos, fx.sparkles, fx.colors, sp.legend ? 1.5 : 1.05, sp.legend ? 5.2 : 3.6);
  if (fx.ring) { lightRingAt(pos, fx.ring, sp.legend ? 15 : 9); if (sp.legend) lightRingAt(pos, 0x9874c7, 10); }
  FX.shake = Math.max(FX.shake, fx.shake);
  FX.slowmo = Math.max(FX.slowmo, fx.slowmo);
  if (fx.rays) {
    godRays.position.set(pos.x, 0, pos.z);
    godRays.visible = true; godRaysT = 0;
  }
  return fx;
}
// ambient fish shadows cruising under the surface
const cruisers = [];
for (let i = 0; i < 18; i++) {
  const sp = SPECIES[(i * 2) % SPECIES.length];
  const band = i % 3; // shallow / mid / deep cruising bands under the surface
  const f = buildFish(sp, rand(0.8, 1.5));
  f.position.set(rand(-42, 42), [-0.55, -1.35, -2.3][band], rand(-58, -12));
  scene.add(f);
  cruisers.push({ mesh: f, angle: rand(0, 6.28), speed: rand(0.25, 0.6), cx: f.position.x, cz: f.position.z, r: rand(6, 15) });
}
let catchFish = null; // presentation / fight fish mesh

// ---------- game state ----------
const audio = new AudioEngine();
const G = {
  mode: 'menu', // menu | explore | fishing | casting | waiting | bite | fight | catch
  timeIdx: 0, weather: 'Clear', yaw: 0.32, pitch: 0.34, camDist: 13,
  playerYaw: 0, walkPhase: 0, moving: false,
  castPower: 0, charging: false, castAnim: 9, hookAnim: 9, landAnim: 9, reelAngle: 0.6,
  castFrom: new THREE.Vector3(), bobberPos: new THREE.Vector3(),
  bobberVel: new THREE.Vector3(), flying: false,
  waitT: 0, biteAt: 0, biteWindow: 0, nibbles: 0, hooked: null,
  tension: 0, stamina: 100, staminaMax: 100, distance: 0, fishDir: 0, fishPhase: 0,
  surgeT: 0, surge: 0, lastCatch: null, resolved: false, bannerT: 0, toastT: 0,
  event: null, streakFlash: 0, keys: {}, camPos: new THREE.Vector3(10, 7, 16), camLook: new THREE.Vector3(0, 2, -8),
};
const gearOf = kind => GEAR[kind][save.gear[kind]];
const baitOf = () => BAITS.find(b => b.id === save.bait) || BAITS[0];

const QUESTS = [
  { text: 'Catch 5 fish in Emerald Valley', goal: 5, reward: 150 },
  { text: 'Land a Rare or better fish', goal: 1, reward: 250 },
  { text: 'Catch 15 fish across the realm', goal: 15, reward: 400 },
  { text: 'Discover 8 species for the journal', goal: 8, reward: 600 },
  { text: 'Land an Epic or better fish', goal: 1, reward: 900 },
  { text: 'Face a Legend of the Deep', goal: 1, reward: 2000 },
  { text: 'Discover 18 species for the journal', goal: 18, reward: 1400 },
  { text: 'Build a catch streak of 5', goal: 5, reward: 900 },
  { text: 'Catch 40 fish across eight waters', goal: 40, reward: 1800 },
  { text: 'Discover 30 species - master of the realm', goal: 30, reward: 4000 },
];

// ---------- environment: time, weather, region ----------
function applyEnvironment() {
  const time = TIMES[G.timeIdx];
  const palettes = {
    Morning:   { top: 0x7fc4e8, bot: 0xdff3f2, sun: 0xfff2d0, sunI: 2.6, hemi: 0.95, fog: 0xbfe3e2, sunPos: [45, 62, -55] },
    Afternoon: { top: 0x4aa8e0, bot: 0xcfeef2, sun: 0xffffff, sunI: 2.9, hemi: 1.0, fog: 0xaedce4, sunPos: [18, 85, -30] },
    Sunset:    { top: 0x46589e, bot: 0xffa95e, sun: 0xff8f42, sunI: 2.35, hemi: 0.58, fog: 0xdfa878, sunPos: [-46, 20, -95] },
    Night:     { top: 0x0a1c38, bot: 0x274a6b, sun: 0xbfe0ff, sunI: 0.85, hemi: 0.38, fog: 0x16324e, sunPos: [-35, 55, -60] },
  };
  let p = { ...palettes[time] };
  if (region.id === 'abyss') { p.top = 0x081a33; p.bot = 0x1c4468; p.fog = 0x102a44; p.hemi = 0.78; p.sunI = Math.max(p.sunI, 1.25); }
  if (G.weather === 'Fog') { p.fog = 0xaebfb2; }
  if (G.weather === 'Rain') { p.sunI *= 0.62; p.hemi *= 0.8; }
  if (G.weather === 'Storm') { p.sunI *= 0.45; p.hemi *= 0.66; p.fog = 0x7e93a8; }
  sky.uniforms.top.value.set(p.top); sky.uniforms.bottom.value.set(p.bot);
  sky.uniforms.sunDir.value.set(...p.sunPos).normalize();
  waterKit.uniforms.sunDir.value.copy(sky.uniforms.sunDir.value);
  sun.color.set(p.sun); sun.intensity = p.sunI; sun.position.set(...p.sunPos);
  scene.children.forEach(o => { if (o.isHemisphereLight) o.intensity = p.hemi; });
  scene.fog.color.set(p.fog);
  scene.fog.near = G.weather === 'Fog' ? 26 : 95;
  scene.fog.far = G.weather === 'Fog' ? 170 : 540;
  rain.visible = G.weather === 'Rain' || G.weather === 'Storm';
  const mistBase = G.weather === 'Fog' ? 0.34 : time === 'Morning' ? 0.16 : time === 'Night' ? 0.07 : 0.1;
  mistBands.forEach((band, i) => {
    band.material.opacity = mistBase * (1 - i * 0.16);
    band.material.color.set(p.fog).lerp(new THREE.Color(0xffffff), 0.35);
  });
  renderer.toneMappingExposure = time === 'Sunset' ? 1.24 : time === 'Night' ? 1.05 : 1.16;
  sky.clouds.visible = time !== 'Night';
  const activity = fishActivity();
  $('envLine').textContent = `${time === 'Night' ? '🌙' : time === 'Sunset' ? '🌇' : '☀'} ${time} · ${G.weather}${G.event ? ' · ✦ ' + G.event.name : ''} · ${activity > 1.12 ? 'feeding hard' : activity > 0.95 ? 'fish rising' : 'fish wary'}${save.streak > 1 ? ' · 🔥 streak x' + save.streak : ''}`;
  $('statClock').textContent = time;
}
function fishActivity() {
  const t = TIMES[G.timeIdx];
  let a = t === 'Morning' || t === 'Sunset' ? 1.22 : t === 'Night' ? 1.02 : 0.92;
  if (G.weather === 'Rain') a *= 1.14;
  if (G.weather === 'Fog') a *= 1.06;
  if (G.weather === 'Storm') a *= 1.28;
  if (G.event) a *= G.event.bite;
  return a;
}
function setRegion(id, announce = true) {
  region = REGIONS.find(r => r.id === id) || REGIONS[0];
  save.region = region.id; persist();
  scene.remove(regionGroup); regionGroup = buildRegion(region); scene.add(regionGroup);
  scene.remove(waterKit.water); waterKit = buildWater(region); scene.add(waterKit.water);
  G.weather = region.weatherBias;
  player.position.set(0.6, 1.2, -4.5);
  $('regionName').textContent = region.name;
  $('regionSub').textContent = region.sub;
  applyEnvironment(); refreshHud();
  if (announce) showBanner(region.name, region.sub);
}
function rollEvent(announce = true) {
  const time = TIMES[G.timeIdx];
  const pool = EVENTS.filter(ev =>
    ev.id === 'aurora' ? time === 'Night' :
    ev.id === 'surge' ? (G.weather === 'Storm' || G.weather === 'Rain') :
    ev.id === 'golden' ? (time === 'Sunset' || time === 'Morning') : true);
  G.event = Math.random() < 0.55 && pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
  if (G.event && announce) showBanner('✦ ' + G.event.name + ' ✦', G.event.note);
  return G.event;
}
function advanceTime() {
  G.timeIdx = (G.timeIdx + 1) % 4;
  if (G.timeIdx === 0) { save.day++; persist(); }
  if (Math.random() < 0.45) G.weather = WEATHERS[Math.floor(Math.random() * WEATHERS.length)];
  rollEvent(false);
  applyEnvironment(); refreshHud(); audio.ui();
  if (G.event) showBanner('✦ ' + G.event.name + ' ✦', G.event.note); else toast(`${TIMES[G.timeIdx]} · ${G.weather} — the water changes`);
}

// ---------- HUD ----------
function showBanner(title, sub, cls = '') {
  $('bannerTitle').textContent = title; $('bannerSub').textContent = sub || '';
  $('banner').className = cls;
  $('banner').style.opacity = 1; G.bannerT = 3.2;
}
function toast(text) {
  $('toast').textContent = text; $('toast').style.display = 'block'; G.toastT = 3;
}
function questProgress() {
  const q = QUESTS[Math.min(save.quest, QUESTS.length - 1)];
  const discovered = Object.keys(save.journal).length;
  const vals = [Math.min(save.caught, 5), save.questDone > 0 ? 1 : 0, Math.min(save.caught, 15),
    Math.min(discovered, 8), save.questDone > 4 ? 1 : 0, save.questDone > 5 ? 1 : 0,
    Math.min(discovered, 18), Math.min(save.bestStreak || 0, 5), Math.min(save.caught, 40),
    Math.min(discovered, 30)];
  return { q, value: vals[Math.min(save.quest, QUESTS.length - 1)] ?? 0 };
}
function refreshHud() {
  $('statLevel').textContent = 'Lv ' + save.level;
  $('statCoins').textContent = '🪙 ' + save.coins.toLocaleString();
  $('statCaught').textContent = '🎣 ' + save.caught;
  $('statDay').textContent = 'Day ' + save.day;
  $('gearRod').textContent = gearOf('rod').name;
  $('gearReel').textContent = gearOf('reel').name;
  $('gearLine').textContent = gearOf('line').name;
  const { q, value } = questProgress();
  $('questText').textContent = save.quest >= QUESTS.length ? 'All quests complete — hunt the legends' : `${q.text} (${value}/${q.goal})`;
  $('questBar').style.width = clamp(value / q.goal * 100, 0, 100) + '%';
  const row = $('baitRow'); row.innerHTML = '';
  BAITS.forEach((b, i) => {
    const btn = document.createElement('button');
    const owned = save.baits.includes(b.id);
    btn.textContent = `${b.icon} ${b.name}${owned ? '' : ' 🪙' + b.cost}`;
    btn.title = b.note + ` (key ${i + 1})`;
    btn.className = save.bait === b.id ? 'sel' : 'ghost';
    btn.onclick = () => selectBait(b.id);
    row.appendChild(btn);
  });
  const prompts = {
    menu: '', explore: '<b>WASD</b> walk · drag to look · <b>F</b> fish here · <b>T</b> time',
    fishing: 'Hold <b>SPACE</b> to charge · release to cast · <b>1–8</b> bait · <b>F</b> step back',
    casting: 'Casting…', waiting: 'Watch the bobber… <b>SPACE</b> the instant it dips',
    bite: '<b>SPACE!</b> Hook it now!', fight: 'Hold <b>SPACE</b> reel · release to ease · <b>A/D</b> counter the run',
    catch: 'A catch worth counting',
  };
  $('prompt').innerHTML = prompts[G.mode] || '';
  $('prompt').style.display = G.mode === 'menu' ? 'none' : 'block';
}
function selectBait(id) {
  const bait = BAITS.find(b => b.id === id);
  if (!save.baits.includes(id)) {
    if (save.coins < bait.cost) { toast(`Need 🪙${bait.cost} for ${bait.name}`); return; }
    save.coins -= bait.cost; save.baits.push(id); audio.coin();
    toast(`${bait.icon} ${bait.name} added to your tackle`);
  }
  save.bait = id; persist(); refreshHud(); audio.ui();
}

// ---------- panels: shop, journal, map ----------
function openPanel(title, sub, cards) {
  $('panelTitle').textContent = title; $('panelSub').textContent = sub;
  const grid = $('panelGrid'); grid.innerHTML = '';
  cards.forEach(c => {
    const div = document.createElement('div'); div.className = 'card';
    div.innerHTML = c.html;
    if (c.button) {
      const btn = document.createElement('button');
      btn.textContent = c.button; btn.disabled = !!c.disabled;
      btn.className = c.gold ? 'gold' : '';
      btn.onclick = c.onClick; div.appendChild(btn);
    }
    grid.appendChild(div);
  });
  $('panelOverlay').classList.add('open'); audio.ui();
}
const closePanel = () => $('panelOverlay').classList.remove('open');
function openShop() {
  const cards = [];
  for (const kind of ['rod', 'reel', 'line']) {
    GEAR[kind].forEach((item, i) => {
      const owned = save.gear[kind] >= i, equipped = save.gear[kind] === i;
      const stat = kind === 'rod' ? `Cast ×${item.cast} · power ×${item.power}`
        : kind === 'reel' ? `Reel speed ×${item.speed}` : `Tension limit ×${item.tension}`;
      cards.push({
        html: `<h4>${kind === 'rod' ? '🎣' : kind === 'reel' ? '🌀' : '🧵'} ${item.name}</h4>
          <p>${stat}<br>${equipped ? '<b style="color:#7ee2a0">Equipped</b>' : owned ? 'Owned' : `<span class="price">🪙 ${item.cost}</span>`}</p>`,
        button: equipped ? 'Equipped' : owned ? 'Equip' : 'Buy',
        disabled: equipped, gold: !owned,
        onClick: () => {
          if (!owned) {
            if (save.coins < item.cost) { toast('Not enough coins — sell more fish'); return; }
            save.coins -= item.cost; audio.coin();
          }
          save.gear[kind] = i; persist(); refreshHud(); openShop();
          toast(`${item.name} equipped`);
        },
      });
    });
  }
  BAITS.forEach(b => {
    const owned = save.baits.includes(b.id);
    const hunters = SPECIES.filter(sp => sp.bait.includes(b.id)).slice(0, 3);
    const hunterArt = `<div class="baitFishRow">${hunters.map(sp =>
      `<div class="fishArtWrap" title="${save.journal[sp.id] ? sp.name : 'Undiscovered'}">${fishArtSVG(sp, !!save.journal[sp.id], 'shop')}</div>`).join('')}</div>`;
    cards.push({
      html: `<h4>${b.icon} ${b.name}</h4><p><span class="flavour">${b.note}</span><br>Attraction ×${b.attract} · rare +${Math.round(b.rare * 100)}%<br>${owned ? '<b style="color:#7ee2a0">In tackle box</b>' : `<span class="price">🪙 ${b.cost}</span>`}</p>${hunterArt}`,
      button: save.bait === b.id ? 'Selected' : owned ? 'Select' : 'Buy',
      disabled: save.bait === b.id, gold: !owned,
      onClick: () => { selectBait(b.id); openShop(); },
    });
  });
  openPanel('Tackle Shop', `Gear changes the cast, the fight and the fish. You have 🪙 ${save.coins.toLocaleString()}.`, cards);
}
function openJournal() {
  const discovered = Object.keys(save.journal).length;
  const cards = SPECIES.map(sp => {
    const rec = save.journal[sp.id];
    return { html: `<div class="fishRow">
      <div class="fishArtWrap">${fishArtSVG(sp, !!rec, 'journal')}</div>
      <div><div class="fishName">${rec ? sp.name : 'Undiscovered'}</div>
      <p><span class="rarityLine" style="color:${RARITY_COLOR[sp.rarity]}">${sp.rarity}</span> · ${REGIONS.find(r => r.id === sp.region).name}<br>
      ${rec ? `Caught ×${rec.count} · best ${rec.kg} kg / ${rec.cm} cm` : sp.legend ? `<span class="flavour">${sp.condition}</span>` : '<span class="flavour">Not yet discovered</span>'}</p></div></div>` };
  });
  openPanel('Collection Journal', `${discovered} of ${SPECIES.length} species discovered · ${save.caught} fish landed · Day ${save.day}`, cards);
}
function openMap() {
  const cards = REGIONS.map(r => {
    const unlocked = save.unlocked.includes(r.id);
    const species = SPECIES.filter(s => s.region === r.id).map(s => s.name).join(', ');
    return {
      html: `<h4>${({emerald:'🏔',coral:'🪸',marsh:'🌫',abyss:'💎',glacier:'🧊',canyon:'🏜',lagoon:'🌸',storm:'⛈'})[r.id] || '🎣'} ${r.name}</h4>
        <p>${r.sub}<br><span style="color:#a8d8d2">${species}</span><br>
        ${region.id === r.id ? '<b style="color:#7ee2a0">You are here</b>' : unlocked ? 'Unlocked' : `<span class="price">Unlock 🪙 ${r.unlock}</span>`}</p>`,
      button: region.id === r.id ? 'Current' : unlocked ? 'Travel' : 'Unlock & Travel',
      disabled: region.id === r.id, gold: !unlocked,
      onClick: () => {
        if (!unlocked) {
          if (save.coins < r.unlock) { toast(`Need 🪙${r.unlock} to reach ${r.name}`); return; }
          save.coins -= r.unlock; save.unlocked.push(r.id); audio.coin();
        }
        closePanel(); setRegion(r.id); G.mode = 'explore'; refreshHud();
      },
    };
  });
  openPanel('Realm Map', 'Spot matters: each water holds its own species, and legends keep conditions.', cards);
}

// ---------- fishing logic ----------
function eligibleSpecies(castDist) {
  const bait = baitOf(), time = TIMES[G.timeIdx];
  return SPECIES.filter(sp => {
    if (sp.region !== region.id) return false;
    if (!sp.legend) return true;
    if (sp.id === 'koi') return time === 'Night' && bait.id === 'mystic';
    if (sp.id === 'eel') return G.weather === 'Fog' && bait.id === 'mystic';
    if (sp.id === 'angler') return castDist > 26 && (bait.id === 'mystic' || bait.id === 'deep');
    if (sp.id === 'leviathan') return time === 'Night' && bait.id === 'mystic' && castDist > 30;
    if (sp.id === 'deepjaw') return castDist > 28 && (bait.id === 'deep' || bait.id === 'mystic');
    if (sp.id === 'aurora') return time === 'Night' && (bait.id === 'glowfly' || bait.id === 'mystic');
    if (sp.id === 'phoenix') return time === 'Sunset' && (bait.id === 'stormbait' || bait.id === 'mystic');
    if (sp.id === 'tempest') return (G.weather === 'Rain' || G.weather === 'Storm') && (bait.id === 'stormbait' || bait.id === 'mystic');
    return false;
  }).map(sp => {
    let w = sp.rarity === 'Common' ? 34 : sp.rarity === 'Uncommon' ? 24 : sp.rarity === 'Rare' ? 13
      : sp.rarity === 'Epic' ? 6 : sp.rarity === 'Legendary' ? 2.6 : 1.4;
    if (sp.bait.includes(bait.id)) w *= 2.6; else w *= 0.32;
    w *= 1 + (bait.rare + (G.event ? G.event.rare : 0)) * (sp.rarity === 'Common' ? -0.4 : 2.2);
    if (castDist > 30 && (sp.rarity === 'Rare' || sp.rarity === 'Epic' || sp.legend)) w *= 1.7;
    if (castDist < 16 && sp.strength > 1.6) w *= 0.35;
    return { sp, w: Math.max(0.05, w) };
  });
}
function pickSpecies(castDist) {
  const pool = eligibleSpecies(castDist);
  let total = pool.reduce((s, p) => s + p.w, 0), roll = Math.random() * total;
  for (const p of pool) { roll -= p.w; if (roll <= 0) return p.sp; }
  return pool[0].sp;
}
function startFishing() {
  if (G.mode === 'explore') { G.mode = 'fishing'; audio.start(); toast('Fishing mode — hold SPACE to cast'); }
  else if (['fishing', 'waiting'].includes(G.mode)) { G.mode = 'explore'; bobber.visible = false; }
  refreshHud();
}
function beginCharge() {
  if (G.mode !== 'fishing') return;
  G.charging = true; G.castPower = 0; $('castMeter').style.display = 'block';
}
function releaseCast() {
  if (!G.charging) return;
  G.charging = false; $('castMeter').style.display = 'none';
  const power = clamp(G.castPower, 0.08, 1);
  const dist = (10 + power * 30) * gearOf('rod').cast;
  const dir = new THREE.Vector3(Math.sin(G.playerYaw + Math.PI), 0, Math.cos(G.playerYaw + Math.PI));
  // cast toward open water (-z) with a little aim from camera yaw
  const aim = new THREE.Vector3(Math.sin(G.yaw) * 0.35, 0, -1).normalize();
  // bobber leaves from the rod tip at the top of the forward whip
  G.bobberPos.copy(player.position).add(new THREE.Vector3(0.65, 3.55, -1.5));
  G.bobberVel.copy(aim).multiplyScalar(dist * 0.62); G.bobberVel.y = 5.5 + power * 4.5;
  G.castDist = dist; G.flying = true; G.mode = 'casting'; G.castAnim = 0;
  bobber.visible = true; audio.cast(); refreshHud();
}
function landBobber() {
  G.flying = false; G.bobberPos.y = 0.12;
  splashAt(G.bobberPos);
  const bait = baitOf();
  const wait = rand(2.2, 6.5) / (bait.attract * fishActivity());
  G.waitT = 0; G.biteAt = wait; G.nibbles = 0;
  G.hooked = pickSpecies(G.castDist);
  G.hookedCm = Math.round(lerp(G.hooked.cm[0], G.hooked.cm[1], Math.pow(Math.random(), 1.6)));
  G.mode = 'waiting'; refreshHud();
}
function triggerBite() {
  G.mode = 'bite';
  G.biteWindow = G.hooked.bite === 'ambush' ? 0.75 : G.hooked.bite === 'inspect' ? 1.5 : 1.1;
  $('biteFlash').style.display = 'block';
  splashAt(G.bobberPos, true); audio.bite(); refreshHud();
}
function hookFish() {
  $('biteFlash').style.display = 'none';
  const sp = G.hooked;
  G.mode = 'fight'; G.resolved = false; G.hookAnim = 0;
  G.staminaMax = sp.stamina; G.stamina = sp.stamina;
  G.distance = clamp(G.castDist, 12, 46); G.tension = 0.42; G.fishDir = 0; G.surge = 0; G.surgeT = rand(1.2, 2.4);
  if (catchFish) scene.remove(catchFish);
  catchFish = buildFish(sp, clamp(0.55 + sp.kg[1] / 55, 0.6, 1.7));
  catchFish.position.copy(G.bobberPos); scene.add(catchFish);
  bobber.visible = false;
  $('fightMeter').style.display = 'block';
  $('fightName').textContent = `${sp.legend ? '✦ ' : ''}${sp.name} · ~${G.hookedCm || sp.cm[1]} cm · ${sp.rarity}`;
  audio.hook(); showBanner(sp.name.toUpperCase() + ' ON THE LINE!', 'Read the surge, counter with A/D, keep tension green');
  refreshHud();
}
function missHook(reason) {
  $('biteFlash').style.display = 'none';
  G.mode = 'fishing'; bobber.visible = false; G.hooked = null;
  toast(reason); audio.escape(); refreshHud();
}
function endFight(outcome) {
  if (G.resolved) return; G.resolved = true;
  $('fightMeter').style.display = 'none';
  if (outcome === 'landed') { presentCatch(); return; }
  const fishPos = catchFish ? catchFish.position.clone() : G.bobberPos.clone();
  if (outcome === 'break') {
    // line snaps: loose end whips back, rod recoils, screen shakes, fish bolts
    FX.snapT = 0; FX.snapFrom.copy(fishPos); FX.recoil = 1; FX.shake = Math.max(FX.shake, 0.5);
    splashAt(fishPos, true);
    burstSparkles(fishPos, 40, [0xffffff, 0xffd76a], 0.9, 3);
    bobber.visible = true;
    G.bobberPos.copy(fishPos); G.bobberPos.y = 0.4;
    G.bobberVel.set(rand(-2, 2), 6.5, rand(2, 5)); G.flying = false;
    audio.snap();
    showBanner('LINE BREAK!', 'Ease off when the needle hits red', 'danger');
  } else {
    // escape: splash, then ripples trailing away as the fish runs deep
    splashAt(fishPos, true);
    FX.escapeTrail = [0, 1, 2, 3].map(i => ({
      t: -i * 0.32,
      pos: fishPos.clone().add(new THREE.Vector3(G.fishDir * i * 3.4, 0, -i * 4.6)),
    }));
    audio.escape();
    showBanner('FISH ESCAPED', 'Too little pressure lets it recover and shake free', 'danger');
  }
  if (catchFish) { scene.remove(catchFish); catchFish = null; }
  if (save.streak > 1) toast('Streak lost at x' + save.streak);
  save.streak = 0; persist();
  G.mode = 'fishing'; G.hooked = null;
  refreshHud();
}
function presentCatch() {
  const sp = G.hooked;
  const sizeRoll = Math.pow(Math.random(), 1.6);
  const kg = +(lerp(sp.kg[0], sp.kg[1], sizeRoll)).toFixed(1);
  const cm = Math.round(lerp(sp.cm[0], sp.cm[1], sizeRoll));
  const streakMult = 1 + Math.min(save.streak || 0, 8) * 0.12;
  const value = Math.round(sp.value * (0.55 + sizeRoll * 1.5) * streakMult * (G.event && G.event.id === 'golden' ? 1.5 : 1));
  G.lastCatch = { sp, kg, cm, value, isNew: !save.journal[sp.id] };
  G.mode = 'catch'; G.landAnim = 0;
  // class effects fire at the water where the fish was landed
  const fx = catchEffects(sp, catchFish.position.clone());
  $('catchSheet').className = 'sheet panel ' + fx.frame;
  
  // presentation: fish lifted beside the angler, line still attached
  catchFish.position.set(player.position.x - 4.9, 2.7, player.position.z - 3.2);
  catchFish.rotation.set(0, 0.25, 0.18);
  if (sp.legend) catchFish.scale.multiplyScalar(1.18);
  $('catchNew').textContent = G.lastCatch.isNew ? '✦ NEW SPECIES DISCOVERED ✦' : '';
  $('catchArt').innerHTML = fishArtSVG(sp, true, 'catch');
  $('catchName').textContent = sp.name;
  $('catchRarity').textContent = sp.rarity;
  $('catchRarity').style.color = RARITY_COLOR[sp.rarity];
  $('catchKg').textContent = kg + ' kg';
  $('catchCm').textContent = cm + ' cm';
  $('catchValue').textContent = '🪙 ' + value;
  $('catchNote').textContent = sp.legend
    ? 'A legend of the deep, landed by reading the water. The journal will remember this.'
    : `Caught in ${region.name} on ${baitOf().name}, ${TIMES[G.timeIdx].toLowerCase()}, ${G.weather.toLowerCase()} skies.`;
  $('catchOverlay').classList.add('open');
  audio.catchFanfare(sp.rarity);
  refreshHud();
}
function resolveCatch(keep) {
  const { sp, kg, cm, value } = G.lastCatch;
  save.caught++;
  save.streak = (save.streak || 0) + 1; save.bestStreak = Math.max(save.bestStreak || 0, save.streak);
  const rec = save.journal[sp.id] || { count: 0, kg: 0, cm: 0 };
  rec.count++; rec.kg = Math.max(rec.kg, kg); rec.cm = Math.max(rec.cm, cm);
  save.journal[sp.id] = rec;
  if (keep) { save.coins += value; audio.coin(); }
  const xpGain = Math.round((keep ? 14 : 30) + value / 18 + (sp.legend ? 160 : 0));
  save.xp += xpGain;
  while (save.xp >= save.level * 120) { save.xp -= save.level * 120; save.level++; showBanner('LEVEL ' + save.level, 'The realm opens a little wider'); }
  // quest checks
  const rank = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary', 'Mythic'].indexOf(sp.rarity);
  const before = save.quest;
  if (save.quest === 0 && save.caught >= 5) save.quest = 1;
  if (save.quest === 1 && rank >= 2) { save.quest = 2; save.questDone = Math.max(save.questDone, 1); }
  if (save.quest === 2 && save.caught >= 15) save.quest = 3;
  if (save.quest === 3 && Object.keys(save.journal).length >= 8) save.quest = 4;
  if (save.quest === 4 && rank >= 3) { save.quest = 5; save.questDone = Math.max(save.questDone, 5); }
  if (save.quest === 5 && sp.legend) { save.quest = 6; save.questDone = 6; }
  if (save.quest === 6 && Object.keys(save.journal).length >= 18) save.quest = 7;
  if (save.quest === 7 && save.bestStreak >= 5) save.quest = 8;
  if (save.quest === 8 && save.caught >= 40) save.quest = 9;
  if (save.quest === 9 && Object.keys(save.journal).length >= 30) save.quest = 10;
  if (save.quest > before) {
    const reward = QUESTS[before].reward; save.coins += reward;
    toast(`Quest complete! +🪙${reward}`);
  } else toast((keep ? `Sold for 🪙${value} · +${xpGain} XP` : `Released with respect · +${xpGain} XP`) + (save.streak > 1 ? ` · 🔥 streak x${save.streak}` : ''));
  persist();
  $('catchOverlay').classList.remove('open');
  if (catchFish) { scene.remove(catchFish); catchFish = null; }
  G.hooked = null; G.mode = 'fishing'; refreshHud();
}

// fight simulation step, also used by the logic tests
function fightStep(dt, reeling, counter) {
  const sp = G.hooked; if (!sp) return null;
  G.fishPhase += dt * (1.6 + sp.strength);
  G.surgeT -= dt;
  if (G.surgeT <= 0) {
    G.surgeT = rand(1.1, 2.6) / (0.7 + sp.strength * 0.35);
    G.surge = rand(0.25, 1) * sp.strength * (G.stamina / G.staminaMax * 0.7 + 0.45);
    G.fishDir = Math.random() > 0.5 ? 1 : -1;
    if (sp.id === 'eel') G.fishDir = Math.random() > 0.5 ? 1 : -1; // phantom changes
  }
  G.surge = Math.max(0, G.surge - dt * 0.55);
  const counterBonus = counter === -G.fishDir ? 0.72 : counter === G.fishDir ? 1.22 : 1;
  const pull = (0.3 + G.surge * 0.62) * counterBonus / gearOf('rod').power;
  if (reeling) {
    G.tension += dt * (0.55 + pull * 0.75);
    const gain = gearOf('reel').speed * (G.tension > 0.82 ? 0.35 : 1);
    G.distance -= dt * 3.1 * gain * (1.15 - sp.strength * 0.16);
    G.stamina -= dt * (7.5 + (G.tension > 0.5 && G.tension < 0.85 ? 6 : 0));
    if (Math.random() < dt * 9) audio.reel();
  } else {
    G.tension -= dt * 0.85;
    G.distance += dt * (1.1 + G.surge * 2.6) * (0.6 + sp.strength * 0.3);
    G.stamina = Math.min(G.staminaMax, G.stamina + dt * 3.2);
  }
  G.tension = clamp(G.tension, 0, 1.25);
  if (G.tension > 0.86 && Math.random() < dt * 4) audio.warning();
  if (G.tension >= 1.12 / gearOf('line').tension + 0.12) return 'break';
  if (G.distance > 58) return 'escape';
  if (G.distance <= 2.2 || G.stamina <= 0) return 'landed';
  return null;
}

// ---------- input ----------
let dragging = false, lastMX = 0, lastMY = 0;
canvas.addEventListener('pointerdown', e => { dragging = true; lastMX = e.clientX; lastMY = e.clientY; audio.start(); });
addEventListener('pointerup', () => dragging = false);
addEventListener('pointermove', e => {
  if (!dragging) return;
  G.yaw -= (e.clientX - lastMX) * 0.005;
  G.pitch = clamp(G.pitch + (e.clientY - lastMY) * 0.003, 0.08, 0.95);
  lastMX = e.clientX; lastMY = e.clientY;
});
addEventListener('wheel', e => { G.camDist = clamp(G.camDist + e.deltaY * 0.02, 7, 22); });
addEventListener('keydown', e => {
  if (e.repeat) return;
  G.keys[e.code] = true; audio.start();
  if (e.code === 'Space') {
    e.preventDefault();
    if (G.mode === 'fishing') beginCharge();
    else if (G.mode === 'bite') hookFish();
    else if (G.mode === 'waiting' && G.nibbles > 0) missHook('Too early — that was only a nibble');
  }
  if (e.code === 'KeyF' && ['explore', 'fishing', 'waiting'].includes(G.mode)) startFishing();
  if (e.code === 'KeyT' && G.mode !== 'menu') advanceTime();
  if (e.code.startsWith('Digit')) {
    const i = +e.code.slice(5) - 1;
    if (BAITS[i]) selectBait(BAITS[i].id);
  }
  if (e.code === 'Escape') { closePanel(); $('helpOverlay').classList.remove('open'); }
});
addEventListener('keyup', e => {
  G.keys[e.code] = false;
  if (e.code === 'Space' && G.charging) releaseCast();
});
$('btnContinue').onclick = () => { audio.start(); $('menuOverlay').classList.remove('open'); G.mode = 'explore'; showBanner(region.name, region.sub); refreshHud(); };
$('btnNew').onclick = () => { save = freshSave(); persist(); setRegion('emerald', false); G.timeIdx = 0; applyEnvironment(); $('menuOverlay').classList.remove('open'); G.mode = 'explore'; showBanner('Emerald Valley', 'A new adventure begins'); refreshHud(); };
$('btnMenuJournal').onclick = () => openJournal();
$('btnMenuHelp').onclick = () => $('helpOverlay').classList.add('open');
$('btnCloseHelp').onclick = () => $('helpOverlay').classList.remove('open');
$('btnClosePanel').onclick = closePanel;
$('btnShop').onclick = openShop;
$('btnJournal').onclick = openJournal;
$('btnMap').onclick = openMap;
$('btnTime').onclick = () => { if (G.mode !== 'menu') advanceTime(); };
$('btnHelp').onclick = () => $('helpOverlay').classList.add('open');
$('btnSound').onclick = () => { audio.start(); audio.setMuted(!audio.muted); $('btnSound').textContent = audio.muted ? '🔇 Muted' : '🔊 Sound'; };
$('btnKeep').onclick = () => resolveCatch(true);
$('btnRelease').onclick = () => resolveCatch(false);

// ---------- minimap ----------
function drawMinimap() {
  const c = $('minimap').getContext('2d');
  const W = 264, cx = W / 2, cy = W / 2;
  c.clearRect(0, 0, W, W);
  const grad = c.createRadialGradient(cx, cy, 10, cx, cy, cx);
  grad.addColorStop(0, '#2a8a9e'); grad.addColorStop(0.62, '#1d6a86'); grad.addColorStop(1, '#123a52');
  c.fillStyle = grad; c.beginPath(); c.arc(cx, cy, cx - 2, 0, 7); c.fill();
  c.fillStyle = 'rgba(90,140,80,0.95)';
  c.beginPath(); c.ellipse(cx, cy + 92, 128, 46, 0, 0, 7); c.fill(); // shore
  c.fillStyle = 'rgba(120,95,60,0.95)'; c.fillRect(cx - 7, cy + 6, 14, 92); // dock
  c.fillStyle = '#ffd76a';
  for (let i = 0; i < 7; i++) { c.beginPath(); c.arc(cx + Math.sin(i * 2.4 + performance.now() * 0.0004) * 66, cy - 34 - i * 9, 3.4, 0, 7); c.fill(); }
  const px = cx + player.position.x * 2.1, py = cy + (player.position.z + 6) * 2.1;
  c.fillStyle = '#ffffff'; c.beginPath(); c.arc(px, py, 6, 0, 7); c.fill();
  c.strokeStyle = '#d8b36b'; c.lineWidth = 3; c.stroke();
  if (bobber.visible || G.mode === 'fight') {
    const t = G.mode === 'fight' && catchFish ? catchFish.position : G.bobberPos;
    c.fillStyle = '#ff6a5c'; c.beginPath(); c.arc(cx + t.x * 2.1, cy + (t.z + 6) * 2.1, 5, 0, 7); c.fill();
  }
  c.fillStyle = 'rgba(255,255,255,0.9)'; c.font = 'bold 17px sans-serif'; c.textAlign = 'center';
  c.fillText('N', cx, 26);
}

// ---------- character and rod animation ----------
// The model faces local -z. Arm/leg meshes hang along -y, so a POSITIVE
// shoulder/hip rotation.x swings the limb FORWARD (-z) and a negative one
// throws it behind the back. The old pose used negative angles, which is
// why the reeling hand ended up behind the torso. Arms are now solved with
// two-bone IK onto real targets: right hand on the rod grip, left hand on
// the butt while casting and on the spinning-reel crank knob afterwards.
const DOWN = new THREE.Vector3(0, -1, 0);
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3();
const _q1 = new THREE.Quaternion();
const easeOut = x => 1 - Math.pow(1 - clamp(x, 0, 1), 3);
const easeInOut = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };

function solveArm(arm, side, targetWorld) {
  // target in torso space (uniform scale, so lengths stay in model units)
  const target = P.torso.worldToLocal(targetWorld.clone());
  const shoulderPos = arm.shoulder.position;
  const toTarget = _v1.copy(target).sub(shoulderPos);
  const L1 = 0.52, L2 = 0.52;
  const d = clamp(toTarget.length(), 0.28, L1 + L2 - 0.02);
  const dir = toTarget.normalize();
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  // elbow pole: down, out to the side and slightly back, like a real arm
  const pole = _v2.set(side * 0.85, -1, 0.38);
  pole.addScaledVector(dir, -pole.dot(dir));
  if (pole.lengthSq() < 0.001) pole.set(side, 0, 0);
  pole.normalize();
  const elbowPos = _v3.copy(shoulderPos).addScaledVector(dir, a).addScaledVector(pole, h);
  const upperDir = elbowPos.clone().sub(shoulderPos).normalize();
  const foreDir = target.clone().sub(elbowPos).normalize();
  arm.shoulder.quaternion.setFromUnitVectors(DOWN, upperDir);
  _q1.copy(arm.shoulder.quaternion).invert();
  arm.elbow.quaternion.setFromUnitVectors(DOWN, foreDir.applyQuaternion(_q1));
}

// Rod pose for the current state: grip point, pitch (radians above the
// forward horizontal; > PI/2 means the tip is back over the shoulder) and
// yaw. Cast = wind back during charge, whip forward on release with a
// follow-through dip, then settle. Fight = rod up against the fish, pumped
// down while cranking. Hook set and line-break recoil snap the tip up.
function rodPose(t) {
  const grip = new THREE.Vector3(player.position.x + 0.42, player.position.y + 1.78, player.position.z - 0.58);
  let pitch = 0.52, yaw = 0.06, bend = 0.1;
  if (G.mode === 'explore' || G.mode === 'menu') { pitch = 0.3; grip.y -= 0.35; grip.z += 0.3; }
  if (G.charging) {
    const w = easeInOut(G.castPower);
    pitch = lerp(0.52, 2.05, w);            // tip sweeps back over the shoulder
    yaw = lerp(0.06, 0.5, w);               // rod cocks to the right side
    grip.y += w * 0.42; grip.z += w * 0.34; grip.x += w * 0.12;
    bend = 0.1 + w * 0.3;
  } else if (G.castAnim < 0.85) {
    const k = G.castAnim / 0.85;
    // fast whip forward (first 40%), follow-through dip, gentle settle
    pitch = k < 0.4 ? lerp(2.05, 0.12, easeOut(k / 0.4))
      : k < 0.62 ? lerp(0.12, -0.06, easeInOut((k - 0.4) / 0.22))
      : lerp(-0.06, 0.52, easeInOut((k - 0.62) / 0.38));
    yaw = lerp(0.5, 0.06, easeOut(Math.min(1, k / 0.5)));
    grip.y += Math.sin(Math.min(1, k / 0.4) * Math.PI) * 0.3 - (k > 0.4 ? 0.12 : 0);
    grip.z -= easeOut(Math.min(1, k / 0.45)) * 0.34;
    bend = 0.42 * Math.sin(Math.min(1, k / 0.55) * Math.PI);
  }
  if (G.mode === 'waiting' || G.mode === 'bite') { pitch = 0.58 + Math.sin(t * 1.4) * 0.03; bend = 0.14; }
  if (G.mode === 'fight') {
    const reeling = !!G.keys.Space;
    pitch = 0.78 + G.tension * 0.5 - (reeling ? 0.22 : 0); // pump: lift, then crank down
    yaw = 0.06 + G.fishDir * (0.1 + G.surge * 0.22);
    grip.x -= G.fishDir * G.surge * 0.14;
    grip.y += G.tension * 0.16;
    bend = 0.3 + G.tension * 0.95;
  }
  if (G.hookAnim < 0.5) { // hook set: sharp lift, then into the fight pose
    const k = G.hookAnim / 0.5;
    pitch += Math.sin(k * Math.PI) * 0.85;
    grip.y += Math.sin(k * Math.PI) * 0.3; grip.z += Math.sin(k * Math.PI) * 0.18;
    bend += Math.sin(k * Math.PI) * 0.4;
  }
  if (G.mode === 'catch') { pitch = 0.34; yaw = 0.3; grip.y -= 0.2; bend = 0.22; }
  if (FX.recoil > 0) { // line break: rod springs up and back, then settles
    const r = Math.sin(FX.recoil * Math.PI);
    pitch += r * 0.9; grip.y += r * 0.34; grip.z += r * 0.2;
    bend = Math.max(0.03, bend - r * 0.8);
  }
  const dir = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
  return { grip, dir, pitch, yaw, bend };
}

function poseCharacter(t, dt) {
  G.castAnim += dt; G.hookAnim += dt; G.landAnim += dt;
  const walk = G.moving ? Math.sin(G.walkPhase) : 0;
  const breathe = Math.sin(t * 1.65) * 0.5 + 0.5;
  const fishingPose = ['fishing', 'casting', 'waiting', 'bite', 'fight', 'catch'].includes(G.mode);
  const reeling = G.mode === 'fight' && G.keys.Space;
  if (reeling) G.reelAngle += dt * 10.5;
  const strain = G.mode === 'fight' ? G.tension : 0;
  const wind = G.charging ? easeInOut(G.castPower) : 0;
  const whip = G.castAnim < 0.4 ? Math.sin((G.castAnim / 0.4) * Math.PI * 0.5) : 0;

  // ----- legs and hips: staggered athletic stance while fishing -----
  if (fishingPose) {
    const crouch = 0.1 + strain * 0.12 + wind * 0.06;
    P.hips.position.y = 1.14 - crouch + breathe * 0.008;
    P.hips.position.x = G.mode === 'fight' ? -G.fishDir * G.surge * 0.07 : wind * 0.05;
    P.hips.rotation.z = G.mode === 'fight' ? G.fishDir * G.surge * 0.06 : 0;
    P.hips.rotation.y = wind * 0.42 - whip * 0.3; // coil back, uncoil through the cast
    P.legL.hip.rotation.x = 0.42 + crouch * 0.7;  // left foot forward
    P.legL.knee.rotation.x = -(0.5 + crouch * 1.1);
    P.legR.hip.rotation.x = -0.34 - strain * 0.14; // right foot braced back
    P.legR.knee.rotation.x = -(0.22 + crouch * 0.6);
    P.legL.hip.rotation.z = 0.1; P.legR.hip.rotation.z = -0.12;
  } else {
    P.hips.position.y = 1.14 + (G.moving ? Math.abs(Math.sin(G.walkPhase)) * 0.055 : breathe * 0.016);
    P.hips.position.x = 0;
    P.hips.rotation.z = G.moving ? Math.sin(G.walkPhase) * 0.055 : Math.sin(t * 0.8) * 0.012;
    P.hips.rotation.y = G.moving ? Math.sin(G.walkPhase) * 0.09 : 0;
    P.legL.hip.rotation.x = walk * 0.58; P.legR.hip.rotation.x = -walk * 0.58;
    P.legL.knee.rotation.x = -Math.max(0, Math.sin(G.walkPhase - 0.7)) * (G.moving ? 0.9 : 0.04);
    P.legR.knee.rotation.x = -Math.max(0, Math.sin(G.walkPhase + Math.PI - 0.7)) * (G.moving ? 0.9 : 0.04);
    P.legL.hip.rotation.z = 0.04; P.legR.hip.rotation.z = -0.04;
  }

  // ----- torso and head (positive rotation.x leans BACK, negative forward) -----
  if (G.mode === 'catch') {
    P.torso.rotation.set(-0.06, -0.24 + Math.sin(t * 1.2) * 0.05, 0);
    P.headG.rotation.set(0.1, -0.35, 0);
  } else if (fishingPose) {
    const lean = wind * 0.3 - whip * 0.34           // coil back, throw weight forward
      + (G.mode === 'fight' ? 0.14 + strain * 0.22 : 0.03)  // lean back against the fish
      + (G.hookAnim < 0.5 ? Math.sin((G.hookAnim / 0.5) * Math.PI) * 0.2 : 0)
      + (FX.recoil > 0 ? Math.sin(FX.recoil * Math.PI) * 0.16 : 0);
    P.torso.rotation.x = lean;
    P.torso.rotation.y = wind * 0.55 - whip * 0.45
      + (G.mode === 'fight' ? G.fishDir * (0.12 + G.surge * 0.16) : Math.sin(t * 0.7) * 0.03);
    P.torso.rotation.z = strain * 0.045 * Math.sin(t * 9) + wind * 0.08;
    P.headG.rotation.x = G.mode === 'fight' ? -0.12 : -0.04; // eyes down on the water
    P.headG.rotation.y = G.mode === 'fight' ? G.fishDir * 0.3 : -wind * 0.3;
  } else {
    P.torso.rotation.x = G.moving ? -0.1 : (breathe - 0.5) * 0.03;
    P.torso.rotation.y = G.moving ? -Math.sin(G.walkPhase) * 0.1 : 0;
    P.torso.rotation.z = 0;
    P.headG.rotation.x = 0;
    P.headG.rotation.y = Math.sin(t * 0.55) * 0.14;
  }

  // ----- rod curve from the pose, bending under load -----
  const { grip, dir, bend } = rodPose(t);
  const butt = grip.clone().addScaledVector(dir, -0.78);
  const tip = grip.clone().addScaledVector(dir, 4.55);
  tip.y -= bend * 1.35; tip.z += bend * 0.55;
  const ctrl = grip.clone().addScaledVector(dir, 2.3);
  ctrl.y -= bend * 0.35;
  const curve = new THREE.QuadraticBezierCurve3(butt, ctrl, tip);
  rodSegments.forEach((seg, i) => {
    const a = curve.getPoint(i / 7), b = curve.getPoint((i + 1) / 7);
    seg.position.copy(a).lerp(b, 0.5);
    seg.lookAt(b); seg.rotateX(Math.PI / 2);
    seg.scale.y = a.distanceTo(b) / 0.62;
  });
  const handleA = curve.getPoint(0), handleB = curve.getPoint(0.17);
  rodHandle.position.copy(handleA).lerp(handleB, 0.5);
  rodHandle.lookAt(handleB); rodHandle.rotateX(Math.PI / 2);
  rodHandle.scale.y = handleA.distanceTo(handleB) / 0.85;
  rodGuides.forEach((guide, i) => {
    guide.position.copy(curve.getPoint(0.36 + i * 0.15)).add(new THREE.Vector3(0, -0.07, 0));
  });
  // spinning reel hangs below the rod; crank knob orbits the reel axis
  const reelCenter = grip.clone().addScaledVector(dir, -0.08).add(new THREE.Vector3(0, -0.3, 0));
  const sideVec = new THREE.Vector3(dir.z, 0, -dir.x).normalize(); // rod's left
  const downVec = new THREE.Vector3().crossVectors(dir, sideVec).normalize();
  reelMesh.position.copy(reelCenter); reelSpool.position.copy(reelCenter);
  reelMesh.lookAt(reelCenter.clone().add(dir)); reelMesh.rotateX(Math.PI / 2);
  reelSpool.lookAt(reelCenter.clone().add(dir)); reelSpool.rotateX(Math.PI / 2);
  reelBody.position.copy(reelCenter).addScaledVector(dir, -0.14).add(new THREE.Vector3(0, -0.05, 0));
  reelBody.lookAt(reelCenter.clone().add(dir));
  const stemTop = grip.clone().addScaledVector(dir, -0.08).add(new THREE.Vector3(0, -0.05, 0));
  reelStem.position.copy(stemTop).lerp(reelCenter, 0.5);
  reelStem.lookAt(reelCenter); reelStem.rotateX(Math.PI / 2);
  const knobPos = reelCenter.clone().addScaledVector(sideVec, -0.24)
    .addScaledVector(downVec, Math.sin(G.reelAngle) * 0.2)
    .addScaledVector(dir, Math.cos(G.reelAngle) * 0.2);
  const crankBase = reelCenter.clone().addScaledVector(sideVec, -0.16);
  crankArm.position.copy(crankBase).lerp(knobPos, 0.5);
  crankArm.lookAt(knobPos); crankArm.rotateX(Math.PI / 2);
  crankArm.scale.y = crankBase.distanceTo(knobPos) / 0.3;
  crankKnob.position.copy(knobPos);
  crankKnob.lookAt(knobPos.clone().add(sideVec)); crankKnob.rotateX(Math.PI / 2);

  // ----- arms: IK onto grip / butt / crank, always in front of the body -----
  player.updateMatrixWorld(true);
  if (fishingPose && G.mode !== 'catch') {
    const rightHand = grip.clone().addScaledVector(dir, 0.14); // above the reel
    const casting = G.charging || G.castAnim < 0.85;
    const leftHand = casting
      ? butt.clone().addScaledVector(dir, 0.1)   // two-handed cast grip
      : knobPos.clone();                          // left hand turns the crank
    solveArm(P.armR, 1, rightHand);
    solveArm(P.armL, -1, leftHand);
  } else if (G.mode === 'catch') {
    // right hand keeps the rod, left arm lifts toward the presented fish
    solveArm(P.armR, 1, grip.clone().addScaledVector(dir, 0.14));
    const liftK = easeOut(G.landAnim / 0.7);
    const leftTarget = new THREE.Vector3(
      player.position.x - 0.75, player.position.y + 1.5 + liftK * 1.15, player.position.z - 0.75);
    solveArm(P.armL, -1, leftTarget);
  } else {
    // explore: relaxed counter-swing, elbows softly bent forward
    P.armL.shoulder.rotation.set(-walk * 0.52, 0, 0.14);
    P.armR.shoulder.rotation.set(walk * 0.52, 0, -0.14);
    P.armL.elbow.rotation.set(0.34 + Math.max(0, walk) * 0.3, 0, 0);
    P.armR.elbow.rotation.set(0.34 + Math.max(0, -walk) * 0.3, 0, 0);
  }

  contactShadow.position.set(player.position.x, player.position.y + 0.03, player.position.z);
  const shadowScale = G.mode === 'catch' ? 1.15 : 1;
  contactShadow.scale.set(shadowScale, shadowScale * 0.72, 1);

  // line from rod tip to bobber / fish with a sag that tightens under tension
  const snapping = FX.snapT < 1.1;
  const target = G.mode === 'fight' && catchFish ? catchFish.position
    : G.mode === 'catch' && catchFish ? catchFish.position.clone().add(new THREE.Vector3(0, 0.4, 0))
    : snapping ? FX.snapFrom.clone().lerp(tip, Math.min(1, FX.snapT * 1.6))
        .add(new THREE.Vector3(Math.sin(FX.snapT * 22) * (1 - FX.snapT) * 1.6, Math.sin(FX.snapT * 9) * (1 - FX.snapT) * 2.2, 0))
    : bobber.visible && G.mode !== 'fishing' ? G.bobberPos : null;
  lineMesh.visible = !!target;
  if (target) {
    const sag = snapping ? 0.25 + FX.snapT * 1.3
      : G.mode === 'fight' ? clamp(1.6 - G.tension * 1.7, 0.05, 1.6) : 0.85;
    const mid = tip.clone().lerp(target, 0.5); mid.y -= sag;
    const lineCurve = new THREE.QuadraticBezierCurve3(tip, mid, target);
    const pos = lineGeo.attributes.position;
    for (let i = 0; i < 24; i++) { const p = lineCurve.getPoint(i / 23); pos.setXYZ(i, p.x, p.y, p.z); }
    pos.needsUpdate = true;
  }
  return bend;
}

// ---------- main loop ----------
const clock = new THREE.Clock();
let elapsed = 0, minimapT = 0;
function animate() {
  requestAnimationFrame(animate);
  let dt = Math.min(clock.getDelta(), 0.1) * (params.get('fast') ? 5 : 1);
  if (FX.slowmo > 0) { FX.slowmo -= dt; dt *= 0.32; } // epic and legendary slow moment
  elapsed += dt; const t = elapsed;
  waterKit.uniforms.time.value = t;
  motes.rotation.y = t * 0.008;
  sky.clouds.children.forEach((c, i) => { c.position.x += dt * (0.5 + i * 0.03); if (c.position.x > 260) c.position.x = -260; });
  if (rain.visible) {
    const pos = rain.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) { let y = pos.getY(i) - dt * 26; if (y < 0) y = 34; pos.setY(i, y); }
    pos.needsUpdate = true;
  }
  rings.forEach(r => {
    if (r.t > 1.4) { r.mesh.material.opacity = 0; return; }
    r.t += dt; const s = 1 + r.t * (r.big ? 7 : 4.2);
    r.mesh.scale.set(s, s, 1); r.mesh.material.opacity = Math.max(0, 0.75 - r.t * 0.55);
  });
  for (let i = 0; i < droplets.n; i++) {
    if (droplets.life[i] <= 0) continue;
    droplets.life[i] -= dt;
    droplets.vel[i * 3 + 1] -= dt * 11;
    droplets.pos[i * 3] += droplets.vel[i * 3] * dt;
    droplets.pos[i * 3 + 1] += droplets.vel[i * 3 + 1] * dt;
    droplets.pos[i * 3 + 2] += droplets.vel[i * 3 + 2] * dt;
    if (droplets.life[i] <= 0 || droplets.pos[i * 3 + 1] < 0) droplets.pos[i * 3 + 1] = -50;
  }
  droplets.pts.geometry.attributes.position.needsUpdate = true;
  for (let i = 0; i < sparkles.n; i++) {
    if (sparkles.life[i] <= 0) continue;
    sparkles.life[i] -= dt;
    sparkles.vel[i * 3 + 1] -= dt * 3.4; // gentle fall, embers not rain
    sparkles.vel[i * 3] *= 1 - dt * 0.7; sparkles.vel[i * 3 + 2] *= 1 - dt * 0.7;
    sparkles.pos[i * 3] += sparkles.vel[i * 3] * dt;
    sparkles.pos[i * 3 + 1] += sparkles.vel[i * 3 + 1] * dt;
    sparkles.pos[i * 3 + 2] += sparkles.vel[i * 3 + 2] * dt;
    if (sparkles.life[i] <= 0) sparkles.pos[i * 3 + 1] = -60;
  }
  sparkles.pts.geometry.attributes.position.needsUpdate = true;
  lightRings.forEach(r => {
    if (r.t > 1.6) { r.mesh.material.opacity = 0; return; }
    r.t += dt; const s = 1 + r.t * r.max;
    r.mesh.scale.set(s, s, 1);
    r.mesh.material.opacity = Math.max(0, 0.85 - r.t * 0.55);
  });
  if (godRays.visible) {
    godRaysT += dt;
    godRays.rotation.y = godRaysT * 0.35;
    const fade = godRaysT < 0.4 ? godRaysT / 0.4 : Math.max(0, 1 - (godRaysT - 2.2) / 1.4);
    godRays.children.forEach((ray, i) => { ray.material.opacity = fade * (0.045 + (i % 3) * 0.022); });
    if (godRaysT > 3.8) godRays.visible = false;
  }
  if (FX.escapeTrail.length) {
    FX.escapeTrail.forEach(step => {
      const before = step.t; step.t += dt;
      if (before < 0 && step.t >= 0) splashAt(step.pos, false);
    });
    FX.escapeTrail = FX.escapeTrail.filter(step => step.t < 0.2);
  }
  if (FX.snapT < 1.4) FX.snapT += dt;
  if (FX.recoil > 0) FX.recoil = Math.max(0, FX.recoil - dt * 2.6);
  if (bobber.visible && G.mode === 'fishing' && G.bobberVel.lengthSq() > 0.1) {
    // bobber flung by the snap, arcs and settles, then fades from play
    G.bobberVel.y -= dt * 12;
    G.bobberPos.addScaledVector(G.bobberVel, dt);
    if (G.bobberPos.y <= 0.12) { G.bobberPos.y = 0.12; G.bobberVel.set(0, 0, 0); splashAt(G.bobberPos); }
  }
  cruisers.forEach((c, i) => {
    c.angle += dt * c.speed * 0.32;
    c.mesh.position.set(c.cx + Math.cos(c.angle) * c.r, -0.85 + Math.sin(t * 1.3 + i) * 0.16, c.cz + Math.sin(c.angle) * c.r * 0.55);
    c.mesh.rotation.y = -c.angle;
    c.mesh.userData.tail.rotation.y = Math.sin(t * 6 + i * 2) * 0.55;
    c.mesh.userData.body.rotation.y = Math.sin(t * 6 + i * 2 - 0.7) * 0.16;
    c.mesh.userData.fins.forEach((fin, fi) => { fin.rotation.z = -0.3 + Math.sin(t * 7 + i + fi * 3.1) * 0.32; });
  });
  if (G.bannerT > 0) { G.bannerT -= dt; if (G.bannerT <= 0) $('banner').style.opacity = 0; }
  if (G.toastT > 0) { G.toastT -= dt; if (G.toastT <= 0) $('toast').style.display = 'none'; }

  // movement (exploration)
  G.moving = false;
  if (G.mode === 'explore') {
    const speed = (G.keys.ShiftLeft || G.keys.ShiftRight) ? 7.5 : 4.4;
    const move = new THREE.Vector3();
    if (G.keys.KeyW) move.z -= 1; if (G.keys.KeyS) move.z += 1;
    if (G.keys.KeyA) move.x -= 1; if (G.keys.KeyD) move.x += 1;
    if (move.lengthSq() > 0) {
      move.normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), G.yaw);
      player.position.addScaledVector(move, speed * dt);
      player.position.x = clamp(player.position.x, -26, 26);
      player.position.z = clamp(player.position.z, -11.5, 17);
      // dock is narrow: off the dock ends, keep to the shore
      if (player.position.z < 6 && Math.abs(player.position.x) > 3.2) player.position.x = Math.sign(player.position.x) * 3.2;
      player.position.y = player.position.z < 12.5 ? 1.2 : 0.85;
      // model faces local -z, so yaw must point that forward along the move vector
      G.playerYaw = Math.atan2(-move.x, -move.z);
      G.moving = true; G.walkPhase += dt * speed * 1.9;
    }
  }
  // fishing pose faces the water (-z = yaw 0); shortest-arc turn, never a spin
  const targetYaw = G.mode === 'explore' ? G.playerYaw : 0;
  let yawDiff = targetYaw - player.rotation.y;
  yawDiff = Math.atan2(Math.sin(yawDiff), Math.cos(yawDiff));
  player.rotation.y += yawDiff * Math.min(1, dt * 8);

  // casting charge and bobber flight
  if (G.charging) {
    G.castPower = clamp(G.castPower + dt * 0.85, 0, 1);
    $('castFill').style.width = G.castPower * 100 + '%';
    $('castDist').textContent = Math.round((10 + G.castPower * 30) * gearOf('rod').cast) + ' m';
  }
  if (G.mode === 'casting' && G.flying) {
    G.bobberVel.y -= dt * 13;
    G.bobberPos.addScaledVector(G.bobberVel, dt);
    if (G.bobberPos.y <= 0.12) landBobber();
  }
  if (bobber.visible) {
    const dip = G.mode === 'bite' ? -0.34 : G.mode === 'waiting' && G.nibbles > 0 ? Math.sin(t * 14) * 0.09 : 0;
    bobber.position.set(G.bobberPos.x, G.bobberPos.y + Math.sin(t * 2.3) * 0.07 + dip, G.bobberPos.z);
    bobber.rotation.z = Math.sin(t * 2.3) * 0.16;
  }
  // waiting: nibbles then the real bite, pattern by species
  if (G.mode === 'waiting') {
    G.waitT += dt;
    const nibbleEvery = G.hooked.bite === 'nibble' ? 0.9 : G.hooked.bite === 'inspect' ? 1.6 : 1.25;
    if (G.waitT > nibbleEvery * (G.nibbles + 1) && G.waitT < G.biteAt - 0.4) {
      G.nibbles++; splashAt(G.bobberPos); audio.tone(620, 0.09, 'sine', 0.04);
      toast(G.hooked.bite === 'inspect' ? 'Something huge is circling the bait…' : 'Nibble… wait for the dip');
    }
    if (G.waitT >= G.biteAt) triggerBite();
  }
  if (G.mode === 'bite') {
    G.biteWindow -= dt;
    if (G.biteWindow <= 0) missHook('Too slow — it spat the hook');
  }
  // fight
  if (G.mode === 'fight' && catchFish) {
    const counter = G.keys.KeyA ? -1 : G.keys.KeyD ? 1 : 0;
    const outcome = SHOT === 'fight' ? null : fightStep(dt, !!G.keys.Space, counter);
    if (SHOT === 'fight') { G.tension = 0.68; G.distance = 17; G.stamina = G.staminaMax * 0.55; G.surge = 0.9; }
    const sp = G.hooked;
    const angle = Math.sin(G.fishPhase * 0.55) * 0.55 + G.fishDir * G.surge * 0.35;
    const fx = player.position.x + Math.sin(angle) * G.distance * 0.62;
    const fz = player.position.z - Math.cos(angle) * G.distance * 0.82 - 3;
    const leap = G.surge > 0.62 && Math.sin(G.fishPhase * 2.2) > 0.66 ? Math.sin(G.fishPhase * 2.2) * 2.15 : 0;
    catchFish.position.set(fx, -0.35 + leap + Math.sin(t * 3.1) * 0.14, fz);
    catchFish.rotation.y = Math.PI / 2 + angle + Math.sin(t * 5) * 0.3;
    catchFish.rotation.z = leap > 0 ? -0.72 : Math.sin(t * 4) * 0.2;
    if (leap > 1.2 && Math.random() < dt * 7) splashAt(catchFish.position, true);
    if (G.surge > 0.85) FX.shake = Math.max(FX.shake, 0.12);
    catchFish.userData.tail.rotation.y = Math.sin(t * (7 + sp.strength * 3)) * 0.68;
    catchFish.userData.body.rotation.y = Math.sin(t * (7 + sp.strength * 3) - 0.8) * 0.2;
    catchFish.userData.fins.forEach((fin, fi) => { fin.rotation.z = -0.3 + Math.sin(t * 13 + fi * 3.1) * 0.45; });
    if (Math.random() < dt * (1.6 + G.surge * 4.5)) splashAt(catchFish.position, G.surge > 0.72);
    $('tensionNeedle').style.left = clamp(G.tension, 0, 1) * 100 + '%';
    $('staminaFill').style.width = clamp(G.stamina / G.staminaMax * 100, 0, 100) + '%';
    $('staminaPct').textContent = Math.round(clamp(G.stamina / G.staminaMax * 100, 0, 100)) + '%';
    $('distFill').style.width = clamp(100 - G.distance / 58 * 100, 0, 100) + '%';
    $('distText').textContent = G.distance.toFixed(0) + ' m';
    $('fightHint').textContent = G.tension > 0.82 ? '⚠ RELEASE — line about to break!'
      : G.surge > 0.65 ? `It runs ${G.fishDir < 0 ? 'LEFT — counter D' : 'RIGHT — counter A'}!`
      : 'Hold SPACE to reel · A/D counter';
    if (outcome) endFight(outcome);
  }
  if (G.mode === 'catch' && catchFish) {
    catchFish.position.y = 2.6 + Math.sin(t * 2.4) * 0.14;
    catchFish.rotation.y = 0.25 + Math.sin(t * 1.4) * 0.18;
    catchFish.userData.tail.rotation.y = Math.sin(t * 9) * 0.72;
    catchFish.userData.body.rotation.y = Math.sin(t * 9 - 0.8) * 0.22;
  }
  poseCharacter(t, dt);
  audio.update(dt, G.mode === 'fight' ? 'fight' : 'calm');

  // hybrid camera: explore orbit, fishing close-up, fight dynamic, catch portrait
  const targetPos = new THREE.Vector3(), targetLook = new THREE.Vector3();
  if (G.mode === 'menu') {
    targetPos.set(Math.sin(t * 0.07) * 17, 6.5, 13 + Math.cos(t * 0.07) * 4);
    targetLook.set(0, 2.2, -16);
  } else if (G.mode === 'fight' && catchFish) {
    const mid = player.position.clone().lerp(catchFish.position, 0.42);
    targetPos.set(player.position.x + 9.5, 4.6, player.position.z + 8.5);
    targetLook.copy(mid).add(new THREE.Vector3(0, 0.6, 0));
  } else if (G.mode === 'catch') {
    targetPos.set(player.position.x + 6.4, 3.6, player.position.z + 7.6);
    targetLook.set(player.position.x - 0.6, 2.3, player.position.z - 1.4);
  } else if (['fishing', 'casting', 'waiting', 'bite'].includes(G.mode)) {
    targetPos.set(player.position.x + 8.6, 4.1, player.position.z + 7.8);
    targetLook.set(player.position.x - 1.6, 1.7, player.position.z - 13);
  } else {
    targetPos.set(
      player.position.x + Math.sin(G.yaw) * Math.cos(G.pitch) * G.camDist,
      player.position.y + Math.sin(G.pitch) * G.camDist + 1.6,
      player.position.z + Math.cos(G.yaw) * Math.cos(G.pitch) * G.camDist);
    targetLook.copy(player.position).add(new THREE.Vector3(0, 2, 0));
  }
  const blend = 1 - Math.pow(0.0018, dt);
  G.camPos.lerp(targetPos, blend); G.camLook.lerp(targetLook, blend);
  camera.position.copy(G.camPos);
  if (FX.shake > 0.003) {
    camera.position.x += rand(-1, 1) * FX.shake * 0.34;
    camera.position.y += rand(-1, 1) * FX.shake * 0.26;
    FX.shake *= Math.pow(0.02, dt);
  }
  camera.lookAt(G.camLook);

  minimapT -= dt;
  if (minimapT <= 0) { minimapT = 0.12; drawMinimap(); }
  renderer.render(scene, camera);
}

// ---------- screenshot staging (real game states, deterministic) ----------
function stageShot(name) {
  $('menuOverlay').classList.remove('open');
  audio.setMuted(true);
  if (name === 'hero') {
    setRegion('emerald', false); G.timeIdx = 2; G.weather = 'Clear'; applyEnvironment();
    save.coins = 12450; save.level = 18; save.caught = 47; save.streak = 6; save.bestStreak = 6;
    G.event = EVENTS[0]; applyEnvironment();
    G.mode = 'waiting';
    G.hooked = SPECIES.find(s => s.id === 'salmon'); G.hookedCm = 96;
    G.bobberPos.set(2.2, 0.12, -15); bobber.visible = true; G.nibbles = 1; G.biteAt = 99;
    if (catchFish) scene.remove(catchFish);
    catchFish = buildFish(G.hooked, 2.7); catchFish.position.set(4.4, 2.3, -13.5);
    catchFish.rotation.set(0, 2.6, -0.55); scene.add(catchFish); splashAt(G.bobberPos, true);
    player.position.set(0.6, 1.2, -4.5);
    G.mode = 'bite'; G.biteWindow = 99; $('biteFlash').style.display = 'block';
    showBanner('✦ FEEDING FRENZY ✦', 'Silver Salmon · 96 cm — hook it, then read the surge');
  } else if (name === 'fight') {
    setRegion('emerald', false); G.timeIdx = 0; G.weather = 'Clear'; applyEnvironment();
    save.coins = 12450; save.level = 18; save.caught = 47;
    G.hooked = SPECIES.find(s => s.id === 'pike');
    G.castDist = 30; G.bobberPos.set(4, 0.12, -26);
    hookFish(); G.tension = 0.68; G.stamina = G.staminaMax * 0.55; G.distance = 17; G.surge = 0.9; G.fishDir = 1;
    G.hookedCm = 118; $('fightName').textContent = 'Northern Pike · ~118 cm · Rare';
    catchFish.position.set(6.8, 2.2, -15); catchFish.scale.setScalar(2.0);
  } else if (name === 'legendary') {
    setRegion('abyss', false); G.timeIdx = 3; G.weather = 'Clear'; applyEnvironment();
    save.coins = 24800; save.level = 24; save.caught = 96;
    save.bait = 'mystic'; if (!save.baits.includes('mystic')) save.baits.push('mystic');
    G.hooked = SPECIES.find(s => s.id === 'leviathan');
    if (catchFish) scene.remove(catchFish);
    catchFish = buildFish(G.hooked, 1.55); scene.add(catchFish);
    G.lastCatch = null;
    presentCatch();
    catchEffects(G.hooked, catchFish.position.clone()); // rays and sparkles around the presented fish
    FX.slowmo = 0; FX.shake = 0;
    // fixed legendary numbers for a readable presentation
    $('catchKg').textContent = '184.0 kg'; $('catchCm').textContent = '462 cm'; $('catchValue').textContent = '🪙 4,850';
  } else if (name === 'journal') {
    setRegion('coral', false); G.timeIdx = 1; G.weather = 'Clear'; applyEnvironment();
    save.coins = 12450; save.level = 18; save.caught = 47;
    ['trout','carp','bass','pike','salmon','clown','tang','barracuda','perch','char','koi2','wolf'].forEach((id, i) => {
      save.journal[id] = { count: 3 + i, kg: +(1.4 + i * 0.9).toFixed(1), cm: 44 + i * 9 };
    });
    G.mode = 'explore';
    openJournal();
  }
  refreshHud();
}

// logic self-test hook for automated verification
window.__realm = { G, renderer, scene, save: () => save, fightStep, pickSpecies, eligibleSpecies, SPECIES, BAITS, GEAR, REGIONS,
  FX, CATCH_FX, catchEffects, endFight, hookFish, player, camera,
  setHooked: sp => { G.hooked = sp; G.staminaMax = sp.stamina; G.stamina = sp.stamina; G.distance = 30; G.tension = 0.4; G.surge = 0; G.surgeT = 99; G.fishPhase = 0; } };

setRegion(save.region, false);
applyEnvironment();
refreshHud();
if (SHOT) stageShot(SHOT);
animate();
