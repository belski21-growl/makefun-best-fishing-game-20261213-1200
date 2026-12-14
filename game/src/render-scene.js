// Realm of the Deep: renderer, scene, lights, angler, rod, line, bobber,
// particle systems and the shared game state object. Everything lives on
// the context C so each engine module stays one clear job.
import * as THREE from 'three';
import { $, rand } from './util.js';
import { REGIONS } from './data-regions.js';
import { SPECIES } from './data-species.js';
import { buildSky, buildWater } from './render-sky-water.js';
import { buildRegion } from './render-world.js';
import { buildCharacter } from './render-character.js';
import { buildFish } from './render-fish.js';
import { mat, groundTexture } from './render-textures.js';
import { AudioEngine } from './audio.js';

export function createScene(C) {
// ---------- renderer / scene ----------
C.canvas = $('game');
C.renderer = new THREE.WebGLRenderer({ canvas: C.canvas, antialias: true });
C.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
C.renderer.shadowMap.enabled = true;
C.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
C.renderer.outputColorSpace = THREE.SRGBColorSpace;
C.renderer.toneMapping = THREE.ACESFilmicToneMapping;
C.renderer.toneMappingExposure = 1.24;
C.scene = new THREE.Scene();
C.scene.fog = new THREE.Fog(0xbfe3e2, 55, 320);
C.camera = new THREE.PerspectiveCamera(55, 1, 0.1, 900);
function resize() {
  C.renderer.setSize(innerWidth, innerHeight);
  C.camera.aspect = innerWidth / innerHeight; C.camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

C.sun = new THREE.DirectionalLight(0xfff2d0, 2.6);
C.sun.position.set(45, 62, -55); C.sun.castShadow = true;
C.sun.shadow.mapSize.set(2048, 2048);
C.sun.shadow.camera.left = -48; C.sun.shadow.camera.right = 48;
C.sun.shadow.camera.top = 48; C.sun.shadow.camera.bottom = -48;
C.sun.shadow.camera.near = 5; C.sun.shadow.camera.far = 220;
C.sun.shadow.bias = -0.0006; C.sun.shadow.normalBias = 0.03; C.sun.shadow.radius = 4;
C.scene.add(C.sun);
C.scene.add(new THREE.HemisphereLight(0xbfe8ff, 0x3a5a44, 0.95));
C.fill = new THREE.DirectionalLight(0x9ad8e8, 0.5); C.fill.position.set(-40, 25, 50); C.scene.add(C.fill);
// warm rim from the low sun side, separates character and trees from the backdrop
C.rim = new THREE.DirectionalLight(0xffb878, 1.05); C.rim.position.set(-55, 18, -70); C.scene.add(C.rim);
// dock lantern pools of warm light
for (const lz of [6, -3, -12]) {
  const lampLight = new THREE.PointLight(0xffb84d, 14, 17, 1.9);
  lampLight.position.set(0, 3.6, lz); C.scene.add(lampLight);
}

C.sky = buildSky(C.scene);
C.region = REGIONS.find(r => r.id === C.save.region) || REGIONS[0];
C.waterKit = buildWater(C.region); C.scene.add(C.waterKit.water);
C.regionGroup = buildRegion(C.region); C.scene.add(C.regionGroup);

// underwater floor with plants so the shallows read as depth, not a plane
C.floorTex = groundTexture('#7d8f68', ['#5c7050', '#97a87c', '#6b7f5e', '#a8b48a'], 2024);
C.floorTex.repeat.set(30, 30);
C.floor = new THREE.Mesh(new THREE.PlaneGeometry(420, 420),
  new THREE.MeshStandardMaterial({ map: C.floorTex, roughness: 1 }));
C.floor.rotation.x = -Math.PI / 2; C.floor.position.set(0, -3.4, -70); C.scene.add(C.floor);
C.weedGroup = new THREE.Group(); C.scene.add(C.weedGroup);
for (let i = 0; i < 55; i++) {
  const weed = new THREE.Mesh(new THREE.ConeGeometry(0.16, rand(1.6, 3.2), 5),
    mat([0x2c7a52, 0x3a9a6b, 0x267e6b][i % 3], 0.9));
  weed.position.set(rand(-85, 85), -2.2, rand(-95, 2)); C.weedGroup.add(weed);
}
// drifting surface sparkles / spora
C.motes = (() => {
  const n = 260, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { pos[i*3] = rand(-70, 70); pos[i*3+1] = rand(0.4, 9); pos[i*3+2] = rand(-90, 16); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xfff2c8, size: 0.14, transparent: true, opacity: 0.75 }));
  C.scene.add(pts); return pts;
})();
// underwater bubbles and plankton, ecosystem depth cue
C.bubbles = (() => {
  const n = 320, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { pos[i*3] = rand(-70, 70); pos[i*3+1] = rand(-3.1, -0.25); pos[i*3+2] = rand(-85, 4); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xcfefff, size: 0.11, transparent: true, opacity: 0.55, depthWrite: false }));
  C.scene.add(pts); return pts;
})();
// rain
C.rain = (() => {
  const n = 900, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { pos[i*3] = rand(-45, 45); pos[i*3+1] = rand(0, 34); pos[i*3+2] = rand(-70, 24); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xbfe0f2, size: 0.16, transparent: true, opacity: 0.65 }));
  pts.visible = false; C.scene.add(pts); return pts;
})();

// ---------- character, rod, line, bobber ----------
C.player = buildCharacter();
C.player.position.set(0.6, 1.2, -4.5); C.player.rotation.y = 0; C.player.scale.setScalar(1.14); C.scene.add(C.player);
C.P = C.player.userData.parts;
// soft contact shadow so the character sits on the dock, not floats
C.contactShadow = new THREE.Mesh(new THREE.CircleGeometry(0.85, 24),
  new THREE.MeshBasicMaterial({ color: 0x0c1a20, transparent: true, opacity: 0.34, depthWrite: false }));
C.contactShadow.rotation.x = -Math.PI / 2; C.scene.add(C.contactShadow);
// layered mist bands drifting over the far shore (atmospheric depth)
C.mistBands = [];
for (let i = 0; i < 4; i++) {
  const band = new THREE.Mesh(new THREE.PlaneGeometry(340, 9 + i * 5),
    new THREE.MeshBasicMaterial({ color: 0xeef4f0, transparent: true, opacity: 0.13,
      depthWrite: false, side: THREE.DoubleSide }));
  band.position.set(0, 5 + i * 6.5, -86 - i * 26);
  C.scene.add(band); C.mistBands.push(band);
}
C.rodGroup = new THREE.Group(); C.scene.add(C.rodGroup);
C.rodSegments = [];
for (let i = 0; i < 7; i++) {
  const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.035 - i * 0.0035, 0.042 - i * 0.0035, 0.62, 7),
    mat(i < 2 ? 0x5a4030 : 0x2e4a5a, 0.5));
  seg.castShadow = true; C.rodGroup.add(seg); C.rodSegments.push(seg);
}
C.reelMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.12, 14), mat(0xc8a44a, 0.35));
C.reelMesh.rotation.x = Math.PI / 2; C.rodGroup.add(C.reelMesh);
C.reelSpool = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.16, 14), mat(0x8a6a34, 0.4));
C.reelSpool.rotation.x = Math.PI / 2; C.rodGroup.add(C.reelSpool);
// spinning-reel body, stem and the crank arm + knob the left hand turns
C.reelBody = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), mat(0x2e3a44, 0.4));
C.reelBody.scale.set(0.8, 1.15, 1.25); C.rodGroup.add(C.reelBody);
C.reelStem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.3, 8), mat(0x2e3a44, 0.4));
C.rodGroup.add(C.reelStem);
C.crankArm = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.3, 8), mat(0xc8a44a, 0.35));
C.rodGroup.add(C.crankArm);
C.crankKnob = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.13, 4, 10), mat(0x3a2e22, 0.7));
C.rodGroup.add(C.crankKnob);
C.rodGuides = [];
for (let i = 0; i < 5; i++) {
  const guide = new THREE.Mesh(new THREE.TorusGeometry(0.075 - i * 0.011, 0.013, 6, 14), mat(0xd8c48a, 0.35));
  C.rodGroup.add(guide); C.rodGuides.push(guide);
}
C.rodHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.07, 0.85, 10), mat(0xc8a878, 0.85));
C.rodGroup.add(C.rodHandle);
C.lineGeo = new THREE.BufferGeometry().setFromPoints(new Array(24).fill(0).map(() => new THREE.Vector3()));
C.lineMesh = new THREE.Line(C.lineGeo, new THREE.LineBasicMaterial({ color: 0xf4f8ff, transparent: true, opacity: 0.95 }));
C.lineMesh.frustumCulled = false; C.scene.add(C.lineMesh);
C.bobber = new THREE.Group();
C.bobTop = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), mat(0xe8544a, 0.45)); C.bobTop.position.y = 0.06;
C.bobBot = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), mat(0xf4f0e2, 0.45)); C.bobBot.position.y = -0.1;
C.bobber.add(C.bobTop, C.bobBot); C.bobber.visible = false; C.scene.add(C.bobber);
// splash rings
C.rings = [];
for (let i = 0; i < 8; i++) {
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.55, 28),
    new THREE.MeshBasicMaterial({ color: 0xeafcff, transparent: true, opacity: 0, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.16; C.scene.add(ring);
  C.rings.push({ mesh: ring, t: 99 });
}
// droplet burst particles for splashes and leaping fish
C.droplets = (() => {
  const n = 420, pos = new Float32Array(n * 3), vel = new Float32Array(n * 3), life = new Float32Array(n);
  for (let i = 0; i < n; i++) pos[i * 3 + 1] = -50;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xeafcff, size: 0.17,
    transparent: true, opacity: 0.92, depthWrite: false }));
  pts.frustumCulled = false; C.scene.add(pts);
  return { pts, pos, vel, life, cursor: 0, n };
})();
C.FX = { shake: 0, slowmo: 0, recoil: 0, snapT: 99, snapFrom: new THREE.Vector3(), escapeTrail: [] };
C.sparkles = (() => {
  const n = 700, pos = new Float32Array(n * 3), vel = new Float32Array(n * 3);
  const col = new Float32Array(n * 3), life = new Float32Array(n);
  for (let i = 0; i < n; i++) pos[i * 3 + 1] = -60;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.13, vertexColors: true,
    transparent: true, opacity: 0.96, blending: THREE.AdditiveBlending, depthWrite: false }));
  pts.frustumCulled = false; C.scene.add(pts);
  return { pts, pos, vel, col, life, cursor: 0, n };
})();
C.lightRings = [];
for (let i = 0; i < 5; i++) {
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 44),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0,
      side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.22; C.scene.add(ring);
  C.lightRings.push({ mesh: ring, t: 99, max: 8 });
}
C.lightRingAt = function lightRingAt(pos, color, max = 8) {
  const r = C.lightRings.find(r => r.t > 1.6) || C.lightRings[0];
  r.t = 0; r.max = max; r.mesh.material.color.set(color);
  r.mesh.position.set(pos.x, 0.22, pos.z);
}
// god-ray cone shown over legendary catches
C.godRays = new THREE.Group();
for (let i = 0; i < 7; i++) {
  const ray = new THREE.Mesh(new THREE.ConeGeometry(0.34 + (i % 3) * 0.18, 13, 8, 1, true),
    new THREE.MeshBasicMaterial({ color: i % 2 ? 0x9874c7 : 0xffd76a, transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  const a = i / 7 * Math.PI * 2;
  ray.position.set(Math.cos(a) * 1.7, 7.5, Math.sin(a) * 1.7);
  ray.rotation.z = Math.cos(a) * 0.24; ray.rotation.x = -Math.sin(a) * 0.24;
  C.godRays.add(ray);
}
C.godRays.visible = false; C.scene.add(C.godRays);
C.godRaysT = 99;
C.CATCH_FX = {
  Common:    { splash: false, sparkles: 0,   colors: [0xeafcff], ring: 0,        shake: 0,    slowmo: 0,    rays: false, frame: '' },
  Uncommon:  { splash: false, sparkles: 26,  colors: [0x7ee2a0, 0xeafcff], ring: 0x7ee2a0, shake: 0, slowmo: 0, rays: false, frame: '' },
  Rare:      { splash: true,  sparkles: 90,  colors: [0x69c8ff, 0xbfe8ff, 0xffffff], ring: 0x69c8ff, shake: 0.12, slowmo: 0, rays: false, frame: 'rare' },
  Epic:      { splash: true,  sparkles: 190, colors: [0xc89aff, 0x9874c7, 0xffe8ff], ring: 0xc89aff, shake: 0.22, slowmo: 0.85, rays: false, frame: 'epic' },
  Legendary: { splash: true,  sparkles: 380, colors: [0xffd76a, 0x9874c7, 0xffffff, 0xff9ad5], ring: 0xffd76a, shake: 0.4, slowmo: 1.15, rays: true, frame: 'legendary' },
  Mythic:    { splash: true,  sparkles: 520, colors: [0xffd76a, 0xff9ad5, 0x9874c7, 0xffffff], ring: 0xff9ad5, shake: 0.55, slowmo: 1.35, rays: true, frame: 'legendary' },
};
C.cruisers = [];
for (let i = 0; i < 18; i++) {
  const sp = SPECIES[(i * 2) % SPECIES.length];
  const band = i % 3; // shallow / mid / deep cruising bands under the surface
  const f = buildFish(sp, rand(0.8, 1.5));
  f.position.set(rand(-42, 42), [-0.55, -1.35, -2.3][band], rand(-58, -12));
  C.scene.add(f);
  C.cruisers.push({ mesh: f, angle: rand(0, 6.28), speed: rand(0.25, 0.6), cx: f.position.x, cz: f.position.z, r: rand(6, 15), depth: [-0.55, -1.35, -2.3][band] });
}
C.catchFish = null; // presentation / fight fish mesh

// ---------- game state ----------
C.audio = new AudioEngine();
C.G = {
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
}
