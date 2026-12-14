// Realm of the Deep: fight simulation, line break, escape and catch resolution.
import * as THREE from 'three';
import { $, clamp, lerp, rand } from './util.js';
import { TIMES, RARITY_COLOR } from './data-gear.js';
import { QUESTS } from './data-quests.js';
import { fishArtSVG } from './ui-fish-art.js';
import { buildFish } from './render-fish.js';

export function createFight(C) {
C.endFight = function endFight(outcome) {
  if (C.G.resolved) return; C.G.resolved = true;
  $('fightMeter').style.display = 'none';
  if (outcome === 'landed') { C.presentCatch(); return; }
  const fishPos = C.catchFish ? C.catchFish.position.clone() : C.G.bobberPos.clone();
  if (outcome === 'break') {
    // line snaps: loose end whips back, rod recoils, screen shakes, fish bolts
    C.FX.snapT = 0; C.FX.snapFrom.copy(fishPos); C.FX.recoil = 1; C.FX.shake = Math.max(C.FX.shake, 0.5);
    C.splashAt(fishPos, true);
    C.burstSparkles(fishPos, 40, [0xffffff, 0xffd76a], 0.9, 3);
    C.bobber.visible = true;
    C.G.bobberPos.copy(fishPos); C.G.bobberPos.y = 0.4;
    C.G.bobberVel.set(rand(-2, 2), 6.5, rand(2, 5)); C.G.flying = false;
    C.audio.snap();
    C.showBanner('LINE BREAK!', 'Ease off when the needle hits red', 'danger');
  } else {
    // escape: splash, then ripples trailing away as the fish runs deep
    C.splashAt(fishPos, true);
    C.FX.escapeTrail = [0, 1, 2, 3].map(i => ({
      t: -i * 0.32,
      pos: fishPos.clone().add(new THREE.Vector3(C.G.fishDir * i * 3.4, 0, -i * 4.6)),
    }));
    C.audio.escape();
    C.showBanner('FISH ESCAPED', 'Too little pressure lets it recover and shake free', 'danger');
  }
  if (C.catchFish) { C.scene.remove(C.catchFish); C.catchFish = null; }
  if (C.save.streak > 1) C.toast('Streak lost at x' + C.save.streak);
  C.save.streak = 0; C.persist();
  C.G.mode = 'fishing'; C.G.hooked = null;
  C.refreshHud();
}
const rankOf = r => ['Common','Uncommon','Rare','Epic','Legendary','Mythic'].indexOf(r);
C.presentCatch = function presentCatch() {
  if (C.G.mode === 'catch' || !C.G.hooked) return;
  const sp = C.G.hooked;
  const sizeRoll = Math.pow(Math.random(), 1.6);
  const kg = +(lerp(sp.kg[0], sp.kg[1], sizeRoll)).toFixed(1);
  const cm = Math.round(lerp(sp.cm[0], sp.cm[1], sizeRoll));
  const streakMult = (1 + Math.min(C.save.streak || 0, 8) * 0.12) * (C.G.event && C.G.event.id === 'frenzy' ? 2 : 1);
  const value = Math.round(sp.value * (0.55 + sizeRoll * 1.5) * streakMult * (C.G.event && C.G.event.id === 'golden' ? 1.5 : 1));
  C.G.lastCatch = { sp, kg, cm, value, isNew: !C.save.journal[sp.id] };
  C.G.mode = 'catch'; C.G.landAnim = 0;
  // class effects fire at the water where the fish was landed
  if (!C.catchFish) { C.catchFish = buildFish(sp, 1); C.catchFish.position.copy(C.G.bobberPos); C.scene.add(C.catchFish); }
  const fx = C.catchEffects(sp, C.catchFish.position.clone());
  $('catchSheet').className = 'sheet panel ' + fx.frame;
  
  // presentation: fish lifted beside the angler, line still attached
  C.catchFish.position.set(C.player.position.x - 4.9, 2.7, C.player.position.z - 3.2);
  C.catchFish.rotation.set(0, 0.25, 0.18);
  if (sp.legend) C.catchFish.scale.multiplyScalar(sp.rarity === 'Mythic' ? 1.42 : 1.28); C.FX.slowmo = Math.max(C.FX.slowmo, sp.rarity === 'Mythic' ? 0.9 : sp.legend ? 0.6 : 0);
  $('catchNew').textContent = C.G.lastCatch.isNew ? '✦ NEW SPECIES DISCOVERED ✦' : '';
  $('catchArt').innerHTML = fishArtSVG(sp, true, 'catch');
  $('catchName').textContent = sp.name;
  $('catchRarity').textContent = sp.rarity;
  $('catchRarity').style.color = RARITY_COLOR[sp.rarity];
  $('catchKg').textContent = kg + ' kg';
  $('catchCm').textContent = cm + ' cm';
  $('catchValue').textContent = '🪙 ' + value;
  const eatGain = Math.round(clamp(10 + kg * 4 + rankOf(sp.rarity) * 6, 12, 80));
  C.G.lastCatch.eatGain = eatGain;
  $('btnEat').textContent = `Eat (+⚡${eatGain})`;
  $('btnKeep').textContent = `Sell (🪙${value})`;
  $('catchNote').textContent = sp.legend
    ? 'A legend of the deep, landed by reading the water. The journal will remember this.'
    : `Caught in ${C.region.name} on ${C.baitOf().name}, ${TIMES[C.G.timeIdx].toLowerCase()}, ${C.G.weather.toLowerCase()} skies.`;
  $('catchOverlay').classList.add('open');
  C.audio.land(); C.audio.catchFanfare(sp.rarity);
  C.refreshHud();
}
C.resolveCatch = function resolveCatch(choice) {
  const keep = choice === true || choice === 'sell'; const eat = choice === 'eat';
  if (C.G.mode !== 'catch' || !C.G.lastCatch) return;
  const { sp, kg, cm, value, eatGain = 20 } = C.G.lastCatch; C.G.lastCatch = null;
  C.save.caught++;
  C.save.streak = (C.save.streak || 0) + 1; C.save.bestStreak = Math.max(C.save.bestStreak || 0, C.save.streak);
  const rec = C.save.journal[sp.id] || { count: 0, kg: 0, cm: 0 };
  rec.count++; rec.kg = Math.max(rec.kg, kg); rec.cm = Math.max(rec.cm, cm);
  C.save.journal[sp.id] = rec;
  if (keep) { C.save.coins += value; C.audio.coin(); }
  if (eat) { C.save.stamina = Math.min(C.save.maxStamina || 100, (C.save.stamina ?? 100) + eatGain); C.audio.coin(); }
  const xpGain = Math.round((keep ? 14 : eat ? 20 : 30) + value / 18 + (sp.legend ? 160 : 0));
  C.save.xp += xpGain;
  while (C.save.xp >= C.save.level * 120) { C.save.xp -= C.save.level * 120; C.save.level++; C.save.maxStamina = Math.min(200, (C.save.maxStamina || 100) + 5); C.save.stamina = Math.min(C.save.maxStamina, (C.save.stamina ?? 100) + 25); C.showBanner('LEVEL ' + C.save.level, 'The realm opens a little wider · max stamina up'); }
  // quest checks
  const rank = rankOf(sp.rarity);
  const before = C.save.quest;
  if (C.save.quest === 0 && C.save.caught >= 5) C.save.quest = 1;
  if (C.save.quest === 1 && rank >= 2) { C.save.quest = 2; C.save.questDone = Math.max(C.save.questDone, 1); }
  if (C.save.quest === 2 && C.save.caught >= 15) C.save.quest = 3;
  if (C.save.quest === 3 && Object.keys(C.save.journal).length >= 8) C.save.quest = 4;
  if (C.save.quest === 4 && rank >= 3) { C.save.quest = 5; C.save.questDone = Math.max(C.save.questDone, 5); }
  if (C.save.quest === 5 && sp.legend) { C.save.quest = 6; C.save.questDone = 6; }
  if (C.save.quest === 6 && Object.keys(C.save.journal).length >= 18) C.save.quest = 7;
  if (C.save.quest === 7 && C.save.bestStreak >= 5) C.save.quest = 8;
  if (C.save.quest === 8 && C.save.caught >= 40) C.save.quest = 9;
  if (C.save.quest === 9 && Object.keys(C.save.journal).length >= 30) C.save.quest = 10;
  if (C.save.quest > before) {
    const reward = QUESTS.slice(before, C.save.quest).reduce((s,q)=>s+q.reward,0); C.save.coins += reward;
    C.toast(`Quest complete! +🪙${reward}`);
  } else C.toast((keep ? `Sold for 🪙${value} · +${xpGain} XP` : eat ? `Ate the catch · +⚡${eatGain} stamina · +${xpGain} XP` : `Released with respect · +${xpGain} XP`) + (C.save.streak > 1 ? ` · 🔥 streak x${C.save.streak}` : ''));
  C.persist();
  $('catchOverlay').classList.remove('open');
  if (C.catchFish) { C.scene.remove(C.catchFish); C.catchFish = null; }
  C.G.hooked = null; C.G.mode = 'fishing'; C.refreshHud();
}

// fight simulation step, also used by the logic tests
// distinct fight archetypes: trout dart, carp pull heavy, marlin run long
C.fishArchetype = function fishArchetype(sp) {
  if (['tempest','sailfish','barracuda','leviathan','oarfish'].includes(sp.id) || sp.bite === 'run') return { name:'runner', surgeGap:0.72, surgePow:1.35, run:1.7, staminaDrain:0.85, leap:1.5 };
  if (['carp','phoenix','catfish','grouper','sturgeon','halibut','manta'].includes(sp.id) || sp.bite === 'slow') return { name:'heavy', surgeGap:1.45, surgePow:0.82, run:0.72, staminaDrain:0.7, leap:0.55 };
  return { name:'dart', surgeGap:0.58, surgePow:0.9, run:1.05, staminaDrain:1.2, leap:1.0 };
}
C.fightStep = function fightStep(dt, reeling, counter) {
  const sp = C.G.hooked; if (!sp) return null;
  const arch = C.fishArchetype(sp); C.G.arch = arch;
  const stormBoost = sp.id === 'tempest' && C.G.weather === 'Storm' ? 1.3 : sp.id === 'aurora' && C.G.timeIdx === 3 ? 1.15 : 1;
  C.G.fishPhase += dt * (1.6 + sp.strength) * (arch.name === 'dart' ? 1.35 : arch.name === 'heavy' ? 0.75 : 1);
  C.G.surgeT -= dt;
  if (C.G.surgeT <= 0) {
    C.G.surgeT = rand(1.1, 2.6) * arch.surgeGap / (0.7 + sp.strength * 0.35);
    C.G.surge = rand(0.25, 1) * sp.strength * arch.surgePow * stormBoost * (C.G.stamina / C.G.staminaMax * 0.7 + 0.45);
    C.G.fishDir = Math.random() > 0.5 ? 1 : -1; if (C.G.surge > 0.65) C.audio.surge();
    if (sp.id === 'eel') C.G.fishDir = Math.random() > 0.5 ? 1 : -1; // phantom changes
  }
  C.G.surge = Math.max(0, C.G.surge - dt * 0.55);
  const counterBonus = counter === -C.G.fishDir ? 0.72 : counter === C.G.fishDir ? 1.22 : 1;
  const pull = (0.3 + C.G.surge * 0.62) * counterBonus / C.gearOf('rod').power;
  if (reeling) {
    C.G.tension += dt * (0.55 + pull * 0.75);
    const gain = C.gearOf('reel').speed * (C.G.tension > 0.82 ? 0.35 : 1);
    C.G.distance -= dt * 3.1 * gain * (1.15 - sp.strength * 0.16);
    C.G.stamina -= dt * arch.staminaDrain * (7.5 + (C.G.tension > 0.5 && C.G.tension < 0.85 ? 6 : 0));
    C.save.stamina = Math.max(0, (C.save.stamina ?? 100) - dt * 0.55);
    if (Math.random() < dt * 9) C.audio.reel();
  } else {
    C.G.tension -= dt * 0.85;
    C.G.distance += dt * (1.1 + C.G.surge * 2.6) * arch.run * (0.6 + sp.strength * 0.3);
    C.G.stamina = Math.min(C.G.staminaMax, C.G.stamina + dt * 3.2);
  }
  C.G.tension = clamp(C.G.tension, 0, 1.25);
  if (C.G.tension > 0.86 && Math.random() < dt * 4) C.audio.warning();
  if (C.G.tension >= 1.12 / C.gearOf('line').tension + 0.12) return 'break';
  if (C.G.distance > 58) return 'escape';
  if (C.G.distance <= 2.2 || C.G.stamina <= 0) return 'landed';
  return null;
}

// ---------- input ----------
}
