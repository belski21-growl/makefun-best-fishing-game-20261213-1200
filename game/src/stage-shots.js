// Realm of the Deep: screenshot staging in real game states, deterministic.
import { $ } from './util.js';
import { SPECIES } from './data-species.js';
import { EVENTS } from './data-gear.js';
import { buildFish } from './render-fish.js';

export function createStage(C) {
C.stageShot = function stageShot(name) {
  $('menuOverlay').classList.remove('open');
  C.audio.setMuted(true);
  if (name === 'hero') {
    C.setRegion('emerald', false); C.G.timeIdx = 2; C.G.weather = 'Clear'; C.applyEnvironment();
    C.save.coins = 12450; C.save.level = 18; C.save.caught = 47; C.save.stamina = 72; C.save.maxStamina = 100; C.save.streak = 6; C.save.bestStreak = 6;
    C.G.event = EVENTS[0]; C.applyEnvironment();
    C.G.mode = 'waiting';
    C.G.hooked = SPECIES.find(s => s.id === 'salmon'); C.G.hookedCm = 96;
    C.G.bobberPos.set(2.2, 0.12, -15); C.bobber.visible = true; C.G.nibbles = 1; C.G.biteAt = 99;
    if (C.catchFish) C.scene.remove(C.catchFish);
    C.catchFish = buildFish(C.G.hooked, 2.7); C.catchFish.position.set(4.4, 2.3, -13.5);
    C.catchFish.rotation.set(0, 2.6, -0.55); C.scene.add(C.catchFish); C.splashAt(C.G.bobberPos, true);
    C.player.position.set(0.6, 1.2, -4.5);
    C.G.mode = 'bite'; C.G.biteWindow = 99; $('biteFlash').style.display = 'block';
    C.showBanner('✦ FEEDING FRENZY ✦', 'Silver Salmon · 96 cm — hook it, then read the surge');
  } else if (name === 'fight') {
    C.setRegion('emerald', false); C.G.timeIdx = 0; C.G.weather = 'Clear'; C.applyEnvironment();
    C.save.coins = 12450; C.save.level = 18; C.save.caught = 47;
    C.G.hooked = SPECIES.find(s => s.id === 'pike');
    C.G.mode = 'bite'; C.G.castDist = 30; C.G.bobberPos.set(4, 0.12, -26);
    C.hookFish(); C.G.tension = 0.68; C.G.stamina = C.G.staminaMax * 0.55; C.G.distance = 17; C.G.surge = 0.9; C.G.fishDir = 1;
    C.G.hookedCm = 118; $('fightName').textContent = 'Northern Pike · ~118 cm · Rare';
    C.catchFish.position.set(6.8, 2.2, -15); C.catchFish.scale.setScalar(2.0);
  } else if (name === 'legendary') {
    C.setRegion('abyss', false); C.G.timeIdx = 3; C.G.weather = 'Clear'; C.applyEnvironment();
    C.save.coins = 24800; C.save.level = 24; C.save.caught = 96;
    C.save.bait = 'mystic'; if (!C.save.baits.includes('mystic')) C.save.baits.push('mystic');
    C.G.hooked = SPECIES.find(s => s.id === 'leviathan');
    if (C.catchFish) C.scene.remove(C.catchFish);
    C.catchFish = buildFish(C.G.hooked, 1.55); C.scene.add(C.catchFish);
    C.G.lastCatch = null;
    C.presentCatch();
    C.catchEffects(C.G.hooked, C.catchFish.position.clone()); // rays and sparkles around the presented fish
    C.FX.slowmo = 0; C.FX.shake = 0;
    // fixed legendary numbers for a readable presentation
    $('catchKg').textContent = '184.0 kg'; $('catchCm').textContent = '462 cm'; $('catchValue').textContent = '🪙 4,850'; $('btnKeep').textContent = 'Sell (🪙4,850)';
  } else if (name === 'journal') {
    C.setRegion('coral', false); C.G.timeIdx = 1; C.G.weather = 'Clear'; C.applyEnvironment();
    C.save.coins = 12450; C.save.level = 18; C.save.caught = 47;
    ['trout','carp','bass','pike','salmon','clown','tang','barracuda','perch','char','koi2','wolf'].forEach((id, i) => {
      C.save.journal[id] = { count: 3 + i, kg: +(1.4 + i * 0.9).toFixed(1), cm: 44 + i * 9 };
    });
    C.G.mode = 'explore';
    C.openJournal();
  }
  C.refreshHud();
}
}
