// Realm of the Deep: banner, toast, quest tracker, HUD refresh and minimap.
import { $, clamp } from './util.js';
import { BAITS } from './data-gear.js';
import { QUESTS } from './data-quests.js';

export function createHud(C) {
C.showBanner = function showBanner(title, sub, cls = '') {
  $('bannerTitle').textContent = title; $('bannerSub').textContent = sub || '';
  $('banner').className = cls;
  $('banner').style.opacity = 1; C.G.bannerT = 3.2;
}
C.toast = function toast(text) {
  $('toast').textContent = text; $('toast').style.display = 'block'; C.G.toastT = 3;
}
C.questProgress = function questProgress() {
  const q = QUESTS[Math.min(C.save.quest, QUESTS.length - 1)];
  const discovered = Object.keys(C.save.journal).length;
  const vals = [Math.min(C.save.caught, 5), C.save.questDone > 0 ? 1 : 0, Math.min(C.save.caught, 15),
    Math.min(discovered, 8), C.save.questDone > 4 ? 1 : 0, C.save.questDone > 5 ? 1 : 0,
    Math.min(discovered, 18), Math.min(C.save.bestStreak || 0, 5), Math.min(C.save.caught, 40),
    Math.min(discovered, 30)];
  return { q, value: vals[Math.min(C.save.quest, QUESTS.length - 1)] ?? 0 };
}
C.refreshHud = function refreshHud() {
  $('statLevel').textContent = 'Lv ' + C.save.level;
  $('statCoins').textContent = '🪙 ' + C.save.coins.toLocaleString();
  $('statCaught').textContent = '🎣 ' + C.save.caught;
  $('statDay').textContent = 'Day ' + C.save.day;
  const stam = Math.round(C.save.stamina ?? 100), maxStam = C.save.maxStamina || 100;
  $('statStamina').textContent = '⚡ ' + stam + '/' + maxStam;
  $('staminaBar').style.width = clamp(stam / maxStam * 100, 0, 100) + '%';
  $('staminaBar').style.background = stam < 25 ? '#ff6a5c' : stam < 50 ? '#ffd76a' : 'linear-gradient(90deg,#69d5d0,#ffd76a)';
  $('gearRod').textContent = C.gearOf('rod').name;
  $('gearReel').textContent = C.gearOf('reel').name;
  $('gearLine').textContent = C.gearOf('line').name;
  const { q, value } = C.questProgress();
  $('questText').textContent = C.save.quest >= QUESTS.length ? 'All quests complete — hunt the legends' : `${q.text} (${value}/${q.goal})`;
  $('questBar').style.width = clamp(value / q.goal * 100, 0, 100) + '%';
  const row = $('baitRow'); row.innerHTML = '';
  BAITS.forEach((b, i) => {
    const btn = document.createElement('button');
    const owned = C.save.baits.includes(b.id);
    btn.textContent = `${b.icon} ${b.name}${owned ? '' : ' 🪙' + b.cost}`;
    btn.title = b.note + ` (key ${i + 1})`;
    btn.className = C.save.bait === b.id ? 'sel' : 'ghost';
    btn.onclick = () => C.selectBait(b.id);
    row.appendChild(btn);
  });
  const prompts = {
    menu: '', explore: '<b>WASD</b> walk · drag to look · <b>F</b> fish here · <b>T</b> time',
    fishing: 'Hold <b>SPACE</b> to charge · release to cast · <b>1–8</b> bait · <b>F</b> step back',
    casting: 'Casting…', waiting: 'Watch the C.bobber… <b>SPACE</b> the instant it dips',
    bite: '<b>SPACE!</b> Hook it now!', fight: 'Hold <b>SPACE</b> reel · release to ease · <b>A/D</b> counter the run',
    catch: 'A catch worth counting',
  };
  $('prompt').innerHTML = prompts[C.G.mode] || '';
  $('prompt').style.display = C.G.mode === 'menu' ? 'none' : 'block';
}
C.selectBait = function selectBait(id) {
  const bait = BAITS.find(b => b.id === id);
  if (!C.save.baits.includes(id)) {
    if (C.save.coins < bait.cost) { C.toast(`Need 🪙${bait.cost} for ${bait.name}`); return; }
    C.save.coins -= bait.cost; C.save.baits.push(id); C.audio.coin();
    C.toast(`${bait.icon} ${bait.name} added to your tackle`);
  }
  C.save.bait = id; C.persist(); C.refreshHud(); C.audio.ui();
}

// ---------- panels: shop, journal, map ----------

C.drawMinimap = function drawMinimap() {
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
  const px = cx + C.player.position.x * 2.1, py = cy + (C.player.position.z + 6) * 2.1;
  c.fillStyle = '#ffffff'; c.beginPath(); c.arc(px, py, 6, 0, 7); c.fill();
  c.strokeStyle = '#d8b36b'; c.lineWidth = 3; c.stroke();
  if (C.bobber.visible || C.G.mode === 'fight') {
    const t = C.G.mode === 'fight' && C.catchFish ? C.catchFish.position : C.G.bobberPos;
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
}
