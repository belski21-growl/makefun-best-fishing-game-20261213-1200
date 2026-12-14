// Realm of the Deep: main loop - movement, bobber, bite, fight, camera.
import * as THREE from 'three';
import { $, clamp, rand } from './util.js';

export function createLoop(C) {
const clock = new THREE.Clock();
let elapsed = 0, minimapT = 0;
C.animate = function animate() {
  requestAnimationFrame(C.animate);
  let dt = Math.min(clock.getDelta(), 0.1) * (C.params.get('fast') ? 5 : 1);
  if (C.FX.slowmo > 0) { C.FX.slowmo -= dt; dt *= 0.32; } // epic and legendary slow moment
  elapsed += dt; const t = elapsed;
  C.waterKit.uniforms.time.value = t;
  C.motes.rotation.y = t * 0.008;
  if (C.bubbles) { const bp = C.bubbles.geometry.attributes.position;
    for (let i = 0; i < bp.count; i++) { let y = bp.getY(i) + dt * 0.35; if (y > -0.2) y = -3.1; bp.setY(i, y); }
    bp.needsUpdate = true; }
  C.sky.clouds.children.forEach((c, i) => { c.position.x += dt * (0.5 + i * 0.03); if (c.position.x > 260) c.position.x = -260; });
  if (C.rain.visible) {
    const pos = C.rain.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) { let y = pos.getY(i) - dt * 26; if (y < 0) y = 34; pos.setY(i, y); }
    pos.needsUpdate = true;
  }
  C.rings.forEach(r => {
    if (r.t > 1.4) { r.mesh.material.opacity = 0; return; }
    r.t += dt; const s = 1 + r.t * (r.big ? 7 : 4.2);
    r.mesh.scale.set(s, s, 1); r.mesh.material.opacity = Math.max(0, 0.75 - r.t * 0.55);
  });
  for (let i = 0; i < C.droplets.n; i++) {
    if (C.droplets.life[i] <= 0) continue;
    C.droplets.life[i] -= dt;
    C.droplets.vel[i * 3 + 1] -= dt * 11;
    C.droplets.pos[i * 3] += C.droplets.vel[i * 3] * dt;
    C.droplets.pos[i * 3 + 1] += C.droplets.vel[i * 3 + 1] * dt;
    C.droplets.pos[i * 3 + 2] += C.droplets.vel[i * 3 + 2] * dt;
    if (C.droplets.life[i] <= 0 || C.droplets.pos[i * 3 + 1] < 0) C.droplets.pos[i * 3 + 1] = -50;
  }
  C.droplets.pts.geometry.attributes.position.needsUpdate = true;
  for (let i = 0; i < C.sparkles.n; i++) {
    if (C.sparkles.life[i] <= 0) continue;
    C.sparkles.life[i] -= dt;
    C.sparkles.vel[i * 3 + 1] -= dt * 3.4; // gentle fall, embers not rain
    C.sparkles.vel[i * 3] *= 1 - dt * 0.7; C.sparkles.vel[i * 3 + 2] *= 1 - dt * 0.7;
    C.sparkles.pos[i * 3] += C.sparkles.vel[i * 3] * dt;
    C.sparkles.pos[i * 3 + 1] += C.sparkles.vel[i * 3 + 1] * dt;
    C.sparkles.pos[i * 3 + 2] += C.sparkles.vel[i * 3 + 2] * dt;
    if (C.sparkles.life[i] <= 0) C.sparkles.pos[i * 3 + 1] = -60;
  }
  C.sparkles.pts.geometry.attributes.position.needsUpdate = true;
  C.lightRings.forEach(r => {
    if (r.t > 1.6) { r.mesh.material.opacity = 0; return; }
    r.t += dt; const s = 1 + r.t * r.max;
    r.mesh.scale.set(s, s, 1);
    r.mesh.material.opacity = Math.max(0, 0.85 - r.t * 0.55);
  });
  if (C.godRays.visible) {
    C.godRaysT += dt;
    C.godRays.rotation.y = C.godRaysT * 0.35;
    const fade = C.godRaysT < 0.4 ? C.godRaysT / 0.4 : Math.max(0, 1 - (C.godRaysT - 2.2) / 1.4);
    C.godRays.children.forEach((ray, i) => { ray.material.opacity = fade * (0.045 + (i % 3) * 0.022); });
    if (C.godRaysT > 3.8) C.godRays.visible = false;
  }
  if (C.FX.escapeTrail.length) {
    C.FX.escapeTrail.forEach(step => {
      const before = step.t; step.t += dt;
      if (before < 0 && step.t >= 0) C.splashAt(step.pos, false);
    });
    C.FX.escapeTrail = C.FX.escapeTrail.filter(step => step.t < 0.2);
  }
  if (C.FX.snapT < 1.4) C.FX.snapT += dt;
  if (C.FX.recoil > 0) C.FX.recoil = Math.max(0, C.FX.recoil - dt * 2.6);
  if (C.bobber.visible && C.G.mode === 'fishing' && C.G.bobberVel.lengthSq() > 0.1) {
    // bobber flung by the snap, arcs and settles, then fades from play
    C.G.bobberVel.y -= dt * 12;
    C.G.bobberPos.addScaledVector(C.G.bobberVel, dt);
    if (C.G.bobberPos.y <= 0.12) { C.G.bobberPos.y = 0.12; C.G.bobberVel.set(0, 0, 0); C.splashAt(C.G.bobberPos); }
  }
  C.cruisers.forEach((c, i) => {
    c.angle += dt * c.speed * 0.32;
    c.mesh.position.set(c.cx + Math.cos(c.angle) * c.r, (c.depth ?? -0.85) + Math.sin(t * 1.3 + i) * 0.16, c.cz + Math.sin(c.angle) * c.r * 0.55);
    c.mesh.rotation.y = -c.angle;
    c.mesh.userData.tail.rotation.y = Math.sin(t * 6 + i * 2) * 0.55;
    c.mesh.userData.body.rotation.y = Math.sin(t * 6 + i * 2 - 0.7) * 0.16;
    c.mesh.userData.fins.forEach((fin, fi) => { fin.rotation.z = -0.3 + Math.sin(t * 7 + i + fi * 3.1) * 0.32; });
  });
  if (C.G.bannerT > 0) { C.G.bannerT -= dt; if (C.G.bannerT <= 0) $('banner').style.opacity = 0; }
  if (C.G.toastT > 0) { C.G.toastT -= dt; if (C.G.toastT <= 0) $('toast').style.display = 'none'; }

  // movement (exploration)
  C.G.moving = false;
  if (C.G.mode === 'explore') {
    const speed = (C.G.keys.ShiftLeft || C.G.keys.ShiftRight) ? 7.5 : 4.4;
    const move = new THREE.Vector3();
    if (C.G.keys.KeyW) move.z -= 1; if (C.G.keys.KeyS) move.z += 1;
    if (C.G.keys.KeyA) move.x -= 1; if (C.G.keys.KeyD) move.x += 1;
    if (move.lengthSq() > 0) {
      move.normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), C.G.yaw);
      C.player.position.addScaledVector(move, speed * dt);
      C.player.position.x = clamp(C.player.position.x, -26, 26);
      C.player.position.z = clamp(C.player.position.z, -11.5, 17);
      // dock is narrow: off the dock ends, keep to the shore
      if (C.player.position.z < 6 && Math.abs(C.player.position.x) > 3.2) C.player.position.x = Math.sign(C.player.position.x) * 3.2;
      C.player.position.y = C.player.position.z < 12.5 ? 1.2 : 0.85;
      // model faces local -z, so yaw must point that forward along the move vector
      C.G.playerYaw = Math.atan2(-move.x, -move.z);
      C.G.moving = true; C.G.walkPhase += dt * speed * 1.9;
    }
  }
  // fishing pose faces the water (-z = yaw 0); shortest-arc turn, never a spin
  const targetYaw = C.G.mode === 'explore' ? C.G.playerYaw : 0;
  let yawDiff = targetYaw - C.player.rotation.y;
  yawDiff = Math.atan2(Math.sin(yawDiff), Math.cos(yawDiff));
  C.player.rotation.y += yawDiff * Math.min(1, dt * 8);

  // casting charge and bobber flight
  if (C.G.charging) {
    C.G.castPower = clamp(C.G.castPower + dt * 0.85, 0, 1);
    $('castFill').style.width = C.G.castPower * 100 + '%';
    $('castDist').textContent = Math.round((10 + C.G.castPower * 30) * C.gearOf('rod').cast) + ' m';
  }
  if (C.G.mode === 'casting' && C.G.flying) {
    C.G.bobberVel.y -= dt * 13;
    C.G.bobberPos.addScaledVector(C.G.bobberVel, dt);
    if (C.G.bobberPos.y <= 0.12) C.landBobber();
  }
  if (C.bobber.visible) {
    const dip = C.G.mode === 'bite' ? -0.34 : C.G.mode === 'waiting' && C.G.nibbles > 0 ? Math.sin(t * 14) * 0.09 : 0;
    C.bobber.position.set(C.G.bobberPos.x, C.G.bobberPos.y + Math.sin(t * 2.3) * 0.07 + dip, C.G.bobberPos.z);
    C.bobber.rotation.z = Math.sin(t * 2.3) * 0.16;
  }
  // waiting: nibbles then the real bite, pattern by species
  if (C.G.mode === 'waiting') {
    C.G.waitT += dt;
    const nibbleEvery = C.G.hooked.bite === 'nibble' ? 0.9 : C.G.hooked.bite === 'inspect' ? 1.6 : 1.25;
    if (C.G.waitT > nibbleEvery * (C.G.nibbles + 1) && C.G.waitT < C.G.biteAt - 0.4) {
      C.G.nibbles++; C.splashAt(C.G.bobberPos); C.audio.nibble();
      C.toast(C.G.hooked.bite === 'inspect' ? 'Something huge is circling the bait…' : 'Nibble… wait for the dip');
    }
    if (C.G.waitT >= C.G.biteAt) C.triggerBite();
  }
  if (C.G.mode === 'bite') {
    C.G.biteWindow -= dt;
    if (C.G.biteWindow <= 0) C.missHook('Too slow — it spat the hook');
  }
  // fight
  if (C.G.mode === 'fight' && C.catchFish) {
    const counter = C.G.keys.KeyA ? -1 : C.G.keys.KeyD ? 1 : 0;
    const outcome = C.SHOT === 'fight' ? null : C.fightStep(dt, !!C.G.keys.Space, counter);
    if (C.SHOT === 'fight') { C.G.tension = 0.68; C.G.distance = 17; C.G.stamina = C.G.staminaMax * 0.55; C.G.surge = 0.9; }
    const sp = C.G.hooked;
    const angle = Math.sin(C.G.fishPhase * 0.55) * 0.55 + C.G.fishDir * C.G.surge * 0.35;
    const fx = C.player.position.x + Math.sin(angle) * C.G.distance * 0.62;
    const fz = C.player.position.z - Math.cos(angle) * C.G.distance * 0.82 - 3;
    const leapPow = (C.G.arch ? C.G.arch.leap : 1); const leap = C.G.surge > 0.62 && Math.sin(C.G.fishPhase * 2.2) > 0.66 ? Math.sin(C.G.fishPhase * 2.2) * 2.15 * leapPow : 0;
    C.catchFish.position.set(fx, -0.35 + leap + Math.sin(t * 3.1) * 0.14, fz);
    C.catchFish.rotation.y = Math.PI / 2 + angle + Math.sin(t * 5) * 0.3;
    C.catchFish.rotation.z = leap > 0 ? -0.72 : Math.sin(t * 4) * 0.2;
    if (leap > 1.2 && Math.random() < dt * 7) C.splashAt(C.catchFish.position, true);
    if (C.G.surge > 0.85) C.FX.shake = Math.max(C.FX.shake, 0.12);
    C.catchFish.userData.tail.rotation.y = Math.sin(t * (7 + sp.strength * 3)) * 0.68;
    C.catchFish.userData.body.rotation.y = Math.sin(t * (7 + sp.strength * 3) - 0.8) * 0.2;
    C.catchFish.userData.fins.forEach((fin, fi) => { fin.rotation.z = -0.3 + Math.sin(t * 13 + fi * 3.1) * 0.45; });
    if (Math.random() < dt * (2.2 + C.G.surge * 6)) C.splashAt(C.catchFish.position, C.G.surge > 0.72); if (leap > 0.4 && Math.random() < dt * 10) C.burstDroplets(C.catchFish.position, 18, 1.1);
    $('tensionNeedle').style.left = clamp(C.G.tension, 0, 1) * 100 + '%';
    $('staminaFill').style.width = clamp(C.G.stamina / C.G.staminaMax * 100, 0, 100) + '%';
    $('staminaPct').textContent = Math.round(clamp(C.G.stamina / C.G.staminaMax * 100, 0, 100)) + '%';
    $('distFill').style.width = clamp(100 - C.G.distance / 58 * 100, 0, 100) + '%';
    $('distText').textContent = C.G.distance.toFixed(0) + ' m';
    $('fightHint').textContent = C.G.tension > 0.82 ? '⚠ RELEASE — line about to break!'
      : C.G.surge > 0.65 ? `It runs ${C.G.fishDir < 0 ? 'LEFT — counter D' : 'RIGHT — counter A'}!`
      : 'Hold SPACE to reel · A/D counter';
    if (outcome) C.endFight(outcome);
  }
  if (C.G.mode === 'catch' && C.catchFish) {
    C.catchFish.position.y = 2.6 + Math.sin(t * 2.4) * 0.14;
    C.catchFish.rotation.y = 0.25 + Math.sin(t * 1.4) * 0.18;
    C.catchFish.userData.tail.rotation.y = Math.sin(t * 9) * 0.72;
    C.catchFish.userData.body.rotation.y = Math.sin(t * 9 - 0.8) * 0.22;
  }
  C.poseCharacter(t, dt);
  C.audio.update(dt, C.G.mode === 'fight' ? 'fight' : 'calm');

  // hybrid camera: explore orbit, fishing close-up, fight dynamic, catch portrait
  const targetPos = new THREE.Vector3(), targetLook = new THREE.Vector3();
  if (C.G.mode === 'menu') {
    targetPos.set(Math.sin(t * 0.07) * 17, 6.5, 13 + Math.cos(t * 0.07) * 4);
    targetLook.set(0, 2.2, -16);
  } else if (C.G.mode === 'fight' && C.catchFish) {
    const mid = C.player.position.clone().lerp(C.catchFish.position, 0.42);
    targetPos.set(C.player.position.x + 9.5, 4.6, C.player.position.z + 8.5);
    targetLook.copy(mid).add(new THREE.Vector3(0, 0.6, 0));
  } else if (C.G.mode === 'catch') {
    targetPos.set(C.player.position.x + 6.4, 3.6, C.player.position.z + 7.6);
    targetLook.set(C.player.position.x - 0.6, 2.3, C.player.position.z - 1.4);
  } else if (['fishing', 'casting', 'waiting', 'bite'].includes(C.G.mode)) {
    targetPos.set(C.player.position.x + 8.6, 4.1, C.player.position.z + 7.8);
    targetLook.set(C.player.position.x - 1.6, 1.7, C.player.position.z - 13);
  } else {
    targetPos.set(
      C.player.position.x + Math.sin(C.G.yaw) * Math.cos(C.G.pitch) * C.G.camDist,
      C.player.position.y + Math.sin(C.G.pitch) * C.G.camDist + 1.6,
      C.player.position.z + Math.cos(C.G.yaw) * Math.cos(C.G.pitch) * C.G.camDist);
    targetLook.copy(C.player.position).add(new THREE.Vector3(0, 2, 0));
  }
  const blend = 1 - Math.pow(0.0018, dt);
  C.G.camPos.lerp(targetPos, blend); C.G.camLook.lerp(targetLook, blend);
  C.camera.position.copy(C.G.camPos);
  if (C.FX.shake > 0.003) {
    C.camera.position.x += rand(-1, 1) * C.FX.shake * 0.34;
    C.camera.position.y += rand(-1, 1) * C.FX.shake * 0.26;
    C.FX.shake *= Math.pow(0.02, dt);
  }
  C.camera.lookAt(C.G.camLook);

  minimapT -= dt;
  if (minimapT <= 0) { minimapT = 0.12; C.drawMinimap(); }
  C.renderer.render(C.scene, C.camera);
}

// ---------- screenshot staging (real game states, deterministic) ----------
}
