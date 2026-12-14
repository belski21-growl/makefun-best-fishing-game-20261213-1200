// Realm of the Deep: keyboard, mouse camera and button wiring.
import { $, clamp } from './util.js';
import { BAITS } from './data-gear.js';
import { freshSave } from './save.js';

export function createInput(C) {
let dragging = false, lastMX = 0, lastMY = 0;
C.canvas.addEventListener('pointerdown', e => { dragging = true; lastMX = e.clientX; lastMY = e.clientY; C.audio.start(); });
addEventListener('pointerup', () => dragging = false);
addEventListener('pointermove', e => {
  if (!dragging) return;
  C.G.yaw -= (e.clientX - lastMX) * 0.005;
  C.G.pitch = clamp(C.G.pitch + (e.clientY - lastMY) * 0.003, 0.08, 0.95);
  lastMX = e.clientX; lastMY = e.clientY;
});
addEventListener('wheel', e => { C.G.camDist = clamp(C.G.camDist + e.deltaY * 0.02, 7, 22); });
addEventListener('keydown', e => {
  if (e.repeat) return;
  C.G.keys[e.code] = true; C.audio.start();
  if (e.code === 'Space') {
    e.preventDefault();
    if (C.G.mode === 'fishing') C.beginCharge();
    else if (C.G.mode === 'bite') C.hookFish();
    else if (C.G.mode === 'waiting' && C.G.nibbles > 0) C.missHook('Too early — that was only a nibble');
  }
  if (e.code === 'KeyF' && ['explore', 'fishing', 'waiting'].includes(C.G.mode)) C.startFishing();
  if (e.code === 'KeyT' && C.G.mode !== 'menu') C.advanceTime();
  if (e.code.startsWith('Digit')) {
    const i = +e.code.slice(5) - 1;
    if (BAITS[i]) C.selectBait(BAITS[i].id);
  }
  if (e.code === 'Escape') { C.closePanel(); $('helpOverlay').classList.remove('open'); }
});
addEventListener('keyup', e => {
  C.G.keys[e.code] = false;
  if (e.code === 'Space' && C.G.charging) C.releaseCast();
});
$('btnContinue').onclick = () => { C.audio.start(); $('menuOverlay').classList.remove('open'); C.G.mode = 'explore'; C.showBanner(C.region.name, C.region.sub); C.refreshHud(); };
$('btnNew').onclick = () => { C.save = freshSave(); C.persist(); C.setRegion('emerald', false); C.G.timeIdx = 0; C.applyEnvironment(); $('menuOverlay').classList.remove('open'); C.G.mode = 'explore'; C.showBanner('Emerald Valley', 'A new adventure begins'); C.refreshHud(); };
$('btnMenuJournal').onclick = () => C.openJournal();
$('btnMenuHelp').onclick = () => $('helpOverlay').classList.add('open');
$('btnCloseHelp').onclick = () => $('helpOverlay').classList.remove('open');
$('btnClosePanel').onclick = C.closePanel;
$('btnShop').onclick = C.openShop;
$('btnJournal').onclick = C.openJournal;
$('btnMap').onclick = C.openMap;
$('btnTime').onclick = () => { if (C.G.mode !== 'menu') C.advanceTime(); };
$('btnHelp').onclick = () => $('helpOverlay').classList.add('open');
$('btnSound').onclick = () => { C.audio.start(); C.audio.setMuted(!C.audio.muted); $('btnSound').textContent = C.audio.muted ? '🔇 Muted' : '🔊 Sound'; };
$('btnKeep').onclick = () => C.resolveCatch('sell');
$('btnEat').onclick = () => C.resolveCatch('eat');
$('btnRelease').onclick = () => C.resolveCatch('release');

// ---------- minimap ----------
}
