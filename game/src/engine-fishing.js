// Realm of the Deep: cast, bobber, nibble, bite and hook logic.
import * as THREE from 'three';
import { $, clamp, lerp, rand } from './util.js';
import { SPECIES } from './data-species.js';
import { TIMES } from './data-gear.js';
import { buildFish } from './render-fish.js';

export function createFishing(C) {
C.eligibleSpecies = function eligibleSpecies(castDist) {
  const bait = C.baitOf(), time = TIMES[C.G.timeIdx];
  return SPECIES.filter(sp => {
    if (sp.region !== C.region.id) return false;
    if (!sp.legend) return true;
    if (sp.id === 'koi') return time === 'Night' && bait.id === 'mystic';
    if (sp.id === 'eel') return C.G.weather === 'Fog' && bait.id === 'mystic';
    if (sp.id === 'angler') return castDist > 26 && (bait.id === 'mystic' || bait.id === 'deep');
    if (sp.id === 'leviathan') return time === 'Night' && bait.id === 'mystic' && castDist > 30;
    if (sp.id === 'deepjaw') return castDist > 28 && (bait.id === 'deep' || bait.id === 'mystic');
    if (sp.id === 'aurora') return time === 'Night' && (bait.id === 'glowfly' || bait.id === 'mystic');
    if (sp.id === 'phoenix') return time === 'Sunset' && (bait.id === 'stormbait' || bait.id === 'mystic');
    if (sp.id === 'tempest') return (C.G.weather === 'Rain' || C.G.weather === 'Storm') && (bait.id === 'stormbait' || bait.id === 'mystic');
    return false;
  }).map(sp => {
    let w = sp.rarity === 'Common' ? 34 : sp.rarity === 'Uncommon' ? 24 : sp.rarity === 'Rare' ? 13
      : sp.rarity === 'Epic' ? 6 : sp.rarity === 'Legendary' ? 2.6 : 1.4;
    if (sp.bait.includes(bait.id)) w *= 2.6; else w *= 0.32;
    w *= 1 + (bait.rare + (C.G.event ? C.G.event.rare : 0)) * (sp.rarity === 'Common' ? -0.4 : 2.2);
    if (castDist > 30 && (sp.rarity === 'Rare' || sp.rarity === 'Epic' || sp.legend)) w *= 1.7;
    if (castDist < 16 && sp.strength > 1.6) w *= 0.35;
    return { sp, w: Math.max(0.05, w) };
  });
}
C.pickSpecies = function pickSpecies(castDist) {
  const pool = C.eligibleSpecies(castDist);
  let total = pool.reduce((s, p) => s + p.w, 0), roll = Math.random() * total;
  for (const p of pool) { roll -= p.w; if (roll <= 0) return p.sp; }
  return pool[0].sp;
}
C.startFishing = function startFishing() {
  if (C.G.mode === 'explore') { C.G.mode = 'fishing'; C.audio.start(); C.toast('Fishing mode — hold SPACE to cast'); }
  else if (['fishing', 'waiting'].includes(C.G.mode)) { C.G.mode = 'explore'; C.bobber.visible = false; }
  C.refreshHud();
}
C.beginCharge = function beginCharge() {
  if (C.G.mode !== 'fishing') return;
  if ((C.save.stamina ?? 100) < 5) { C.toast('Exhausted — eat a catch or buy food in the Shop'); C.audio.warning(); return; }
  C.G.charging = true; C.G.castPower = 0; $('castMeter').style.display = 'block';
}
C.releaseCast = function releaseCast() {
  if (!C.G.charging) return;
  C.G.charging = false; $('castMeter').style.display = 'none';
  const power = clamp(C.G.castPower, 0.08, 1);
  C.save.stamina = Math.max(0, (C.save.stamina ?? 100) - 5); C.persist();
  const tired = C.save.stamina < 25 ? 0.82 : 1;
  const dist = (10 + power * 30) * C.gearOf('rod').cast * tired;
  const dir = new THREE.Vector3(Math.sin(C.G.playerYaw + Math.PI), 0, Math.cos(C.G.playerYaw + Math.PI));
  // cast toward open water (-z) with a little aim from camera yaw
  const aim = new THREE.Vector3(Math.sin(C.G.yaw) * 0.35, 0, -1).normalize();
  // bobber leaves from the rod tip at the top of the forward whip
  C.G.bobberPos.copy(C.player.position).add(new THREE.Vector3(0.65, 3.55, -1.5));
  C.G.bobberVel.copy(aim).multiplyScalar(dist * 0.62); C.G.bobberVel.y = 5.5 + power * 4.5;
  C.G.castDist = dist; C.G.flying = true; C.G.mode = 'casting'; C.G.castAnim = 0;
  C.bobber.visible = true; C.audio.cast(); C.refreshHud();
}
C.landBobber = function landBobber() {
  C.G.flying = false; C.G.bobberPos.y = 0.12;
  C.splashAt(C.G.bobberPos);
  const bait = C.baitOf();
  const wait = rand(2.2, 6.5) / (bait.attract * C.fishActivity());
  C.G.waitT = 0; C.G.biteAt = wait; C.G.nibbles = 0;
  C.G.hooked = C.pickSpecies(C.G.castDist);
  C.G.hookedCm = Math.round(lerp(C.G.hooked.cm[0], C.G.hooked.cm[1], Math.pow(Math.random(), 1.6)));
  C.G.mode = 'waiting'; C.refreshHud();
}
C.triggerBite = function triggerBite() {
  if (C.G.mode !== 'waiting' || !C.G.hooked) return;
  C.G.mode = 'bite';
  C.G.biteWindow = C.G.hooked.bite === 'ambush' ? 0.75 : C.G.hooked.bite === 'inspect' ? 1.5 : 1.1;
  $('biteFlash').style.display = 'block';
  C.splashAt(C.G.bobberPos, true); C.audio.bite(); C.refreshHud();
}
C.hookFish = function hookFish() {
  if (C.G.mode !== 'bite' || !C.G.hooked) return;
  $('biteFlash').style.display = 'none';
  const sp = C.G.hooked;
  C.G.mode = 'fight'; C.G.resolved = false; C.G.hookAnim = 0;
  C.G.staminaMax = sp.stamina; C.G.stamina = sp.stamina;
  C.G.distance = clamp(C.G.castDist, 12, 46); C.G.tension = 0.42; C.G.fishDir = 0; C.G.surge = 0; C.G.surgeT = rand(1.2, 2.4);
  if (C.catchFish) C.scene.remove(C.catchFish);
  C.catchFish = buildFish(sp, clamp(0.55 + sp.kg[1] / 55, 0.6, 1.7));
  C.catchFish.position.copy(C.G.bobberPos); C.scene.add(C.catchFish);
  C.bobber.visible = false;
  $('fightMeter').style.display = 'block';
  $('fightName').textContent = `${sp.legend ? '✦ ' : ''}${sp.name} · ~${C.G.hookedCm || sp.cm[1]} cm · ${sp.rarity}`;
  C.audio.hook(); C.showBanner(sp.name.toUpperCase() + ' ON THE LINE!', 'Read the surge, counter with A/D, keep tension green');
  C.refreshHud();
}
C.missHook = function missHook(reason) {
  if (!['waiting','bite'].includes(C.G.mode)) return;
  $('biteFlash').style.display = 'none';
  C.G.mode = 'fishing'; C.bobber.visible = false; C.G.hooked = null;
  C.toast(reason); C.audio.escape(); C.refreshHud();
}
}
