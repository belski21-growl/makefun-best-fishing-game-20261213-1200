// Realm of the Deep: splash, sparkle and catch effects, tiered by fish class.
import * as THREE from 'three';
import { rand } from './util.js';

export function createEffects(C) {
C.burstDroplets = function burstDroplets(pos, count, power) {
  for (let k = 0; k < count; k++) {
    const i = C.droplets.cursor; C.droplets.cursor = (C.droplets.cursor + 1) % C.droplets.n;
    C.droplets.pos[i * 3] = pos.x + rand(-0.25, 0.25);
    C.droplets.pos[i * 3 + 1] = 0.25;
    C.droplets.pos[i * 3 + 2] = pos.z + rand(-0.25, 0.25);
    const a = rand(0, Math.PI * 2), sp = rand(0.4, 1.7) * power;
    C.droplets.vel[i * 3] = Math.cos(a) * sp;
    C.droplets.vel[i * 3 + 1] = rand(2.2, 4.6) * power;
    C.droplets.vel[i * 3 + 2] = Math.sin(a) * sp;
    C.droplets.life[i] = rand(0.45, 0.85);
  }
}
C.splashAt = function splashAt(pos, big = false) {
  const r = C.rings.find(r => r.t > 1) || C.rings[0];
  r.t = 0; r.big = big; r.mesh.position.set(pos.x, 0.16, pos.z);
  C.burstDroplets(pos, big ? 64 : 26, big ? 1.25 : 0.8);
  C.audio.splash(big);
}

// ---------- catch / break effects, tiered by fish class ----------
C.burstSparkles = function burstSparkles(pos, count, colors, power = 1, up = 3.2) {
  const c = new THREE.Color();
  for (let k = 0; k < count; k++) {
    const i = C.sparkles.cursor; C.sparkles.cursor = (C.sparkles.cursor + 1) % C.sparkles.n;
    C.sparkles.pos[i * 3] = pos.x + rand(-0.4, 0.4);
    C.sparkles.pos[i * 3 + 1] = Math.max(0.3, pos.y) + rand(-0.2, 0.5);
    C.sparkles.pos[i * 3 + 2] = pos.z + rand(-0.4, 0.4);
    const a = rand(0, Math.PI * 2), sp = rand(0.6, 3.4) * power;
    C.sparkles.vel[i * 3] = Math.cos(a) * sp;
    C.sparkles.vel[i * 3 + 1] = rand(1.4, up) * power;
    C.sparkles.vel[i * 3 + 2] = Math.sin(a) * sp;
    c.set(colors[k % colors.length]);
    C.sparkles.col[i * 3] = c.r; C.sparkles.col[i * 3 + 1] = c.g; C.sparkles.col[i * 3 + 2] = c.b;
    C.sparkles.life[i] = rand(0.7, 1.7);
  }
  C.sparkles.pts.geometry.attributes.color.needsUpdate = true;
}
C.lightRingAt = function lightRingAt(pos, color, max = 8) {
  const r = C.lightRings.find(r => r.t > 1.6) || C.lightRings[0];
  r.t = 0; r.max = max; r.mesh.material.color.set(color);
  r.mesh.position.set(pos.x, 0.22, pos.z);
}
// god-ray cone shown over legendary catches
C.catchEffects = function catchEffects(sp, pos) {
  const fx = C.CATCH_FX[sp.rarity] || C.CATCH_FX.Common;
  if (fx.splash) C.splashAt(pos, true); else C.burstDroplets(pos, 22, 0.85);
  if (fx.sparkles) C.burstSparkles(pos, fx.sparkles, fx.colors, sp.legend ? 1.5 : 1.05, sp.legend ? 5.2 : 3.6);
  if (fx.ring) { C.lightRingAt(pos, fx.ring, sp.legend ? 15 : 9); if (sp.legend) C.lightRingAt(pos, 0x9874c7, 10); }
  C.FX.shake = Math.max(C.FX.shake, fx.shake);
  C.FX.slowmo = Math.max(C.FX.slowmo, fx.slowmo);
  if (fx.rays) {
    C.godRays.position.set(pos.x, 0, pos.z);
    C.godRays.visible = true; C.godRaysT = 0;
  }
  return fx;
}
// ambient fish shadows cruising under the surface
}
