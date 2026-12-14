// Realm of the Deep: wiring only. Each module is one clear job; they share
// state through the context object C.
import { loadSave, persistSave } from './save.js';
import { GEAR, BAITS, FOODS } from './data-gear.js';
import { SPECIES } from './data-species.js';
import { REGIONS } from './data-regions.js';
import { createScene } from './render-scene.js';
import { createEffects } from './effects.js';
import { createEnvironment } from './environment.js';
import { createHud } from './ui-hud.js';
import { createPanels } from './ui-panels.js';
import { createFishing } from './engine-fishing.js';
import { createFight } from './engine-fight.js';
import { createAnim } from './anim-character.js';
import { createInput } from './input.js';
import { createLoop } from './engine-loop.js';
import { createStage } from './stage-shots.js';

const params = new URLSearchParams(location.search);
const C = { params, SHOT: params.get('shot'), save: loadSave() };
C.persist = () => persistSave(C.save);
C.gearOf = kind => GEAR[kind][C.save.gear[kind]];
C.baitOf = () => BAITS.find(b => b.id === C.save.bait) || BAITS[0];

createScene(C);
createEffects(C);
createEnvironment(C);
createHud(C);
createPanels(C);
createFishing(C);
createFight(C);
createAnim(C);
createInput(C);
createLoop(C);
createStage(C);

// logic self-test hook for automated verification
window.__realm = { G: C.G, renderer: C.renderer, scene: C.scene, save: () => C.save,
  fightStep: C.fightStep, pickSpecies: C.pickSpecies, eligibleSpecies: C.eligibleSpecies,
  SPECIES, BAITS, GEAR, FOODS, REGIONS, C, resolveCatch: C.resolveCatch, presentCatch: C.presentCatch, openShop: C.openShop, FX: C.FX, CATCH_FX: C.CATCH_FX, catchEffects: C.catchEffects,
  endFight: C.endFight, hookFish: C.hookFish, player: C.player, camera: C.camera,
  setHooked: sp => { C.G.hooked = sp; C.G.staminaMax = sp.stamina; C.G.stamina = sp.stamina;
    C.G.distance = 30; C.G.tension = 0.4; C.G.surge = 0; C.G.surgeT = 99; C.G.fishPhase = 0; } };

C.setRegion(C.save.region, false);
C.applyEnvironment();
C.refreshHud();
if (C.SHOT) C.stageShot(C.SHOT);
C.animate();
