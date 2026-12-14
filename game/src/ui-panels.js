// Realm of the Deep: tackle shop, collection journal and realm map panels.
import { $ } from './util.js';
import { REGIONS } from './data-regions.js';
import { SPECIES } from './data-species.js';
import { BAITS, GEAR, FOODS, RARITY_COLOR } from './data-gear.js';
import { fishArtSVG } from './ui-fish-art.js';

export function createPanels(C) {
C.openPanel = function openPanel(title, sub, cards) {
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
  $('panelOverlay').classList.add('open'); C.audio.ui();
}
C.closePanel = () => $('panelOverlay').classList.remove('open');
C.openShop = function openShop() {
  const cards = [];
  for (const kind of ['rod', 'reel', 'line']) {
    GEAR[kind].forEach((item, i) => {
      const owned = C.save.gear[kind] >= i, equipped = C.save.gear[kind] === i;
      const stat = kind === 'rod' ? `Cast ×${item.cast} · power ×${item.power}`
        : kind === 'reel' ? `Reel speed ×${item.speed}` : `Tension limit ×${item.tension}`;
      cards.push({
        html: `<h4>${kind === 'rod' ? '🎣' : kind === 'reel' ? '🌀' : '🧵'} ${item.name}</h4>
          <p>${stat}<br>${equipped ? '<b style="color:#7ee2a0">Equipped</b>' : owned ? 'Owned' : `<span class="price">🪙 ${item.cost}</span>`}</p>`,
        button: equipped ? 'Equipped' : owned ? 'Equip' : 'Buy',
        disabled: equipped, gold: !owned,
        onClick: () => {
          if (!owned) {
            if (C.save.coins < item.cost) { C.toast('Not enough coins — sell more fish'); return; }
            C.save.coins -= item.cost; C.audio.coin();
          }
          C.save.gear[kind] = i; C.persist(); C.refreshHud(); C.openShop();
          C.toast(`${item.name} equipped`);
        },
      });
    });
  }
  BAITS.forEach(b => {
    const owned = C.save.baits.includes(b.id);
    const hunters = SPECIES.filter(sp => sp.bait.includes(b.id)).slice(0, 3);
    const hunterArt = `<div class="baitFishRow">${hunters.map(sp =>
      `<div class="fishArtWrap" title="${C.save.journal[sp.id] ? sp.name : 'Undiscovered'}">${fishArtSVG(sp, !!C.save.journal[sp.id], 'shop')}</div>`).join('')}</div>`;
    cards.push({
      html: `<h4>${b.icon} ${b.name}</h4><p><span class="flavour">${b.note}</span><br>Attraction ×${b.attract} · rare +${Math.round(b.rare * 100)}%<br>${owned ? '<b style="color:#7ee2a0">In tackle box</b>' : `<span class="price">🪙 ${b.cost}</span>`}</p>${hunterArt}`,
      button: C.save.bait === b.id ? 'Selected' : owned ? 'Select' : 'Buy',
      disabled: C.save.bait === b.id, gold: !owned,
      onClick: () => { C.selectBait(b.id); C.openShop(); },
    });
  });
  FOODS.forEach(f => {
    const full = (C.save.stamina ?? 100) >= (C.save.maxStamina || 100);
    cards.push({
      html: `<h4>${f.icon} ${f.name}</h4><p><span class="flavour">${f.note}</span><br>Restores <b style="color:#ffd76a">⚡${f.stamina >= 999 ? 'full' : f.stamina} stamina</b> · now ⚡${Math.round(C.save.stamina ?? 100)}/${C.save.maxStamina || 100}<br><span class="price">🪙 ${f.cost}</span></p>`,
      button: full ? 'Stamina full' : 'Buy & Eat', disabled: full, gold: true,
      onClick: () => {
        if (C.save.coins < f.cost) { C.toast('Not enough coins for food'); return; }
        C.save.coins -= f.cost;
        C.save.stamina = Math.min(C.save.maxStamina || 100, (C.save.stamina ?? 100) + f.stamina);
        C.persist(); C.audio.coin(); C.refreshHud(); C.openShop();
        C.toast(`${f.icon} ${f.name} · stamina ⚡${Math.round(C.save.stamina)}`);
      },
    });
  });
  C.openPanel('Tackle Shop', `Gear changes the cast, the fight and the fish. You have 🪙 ${C.save.coins.toLocaleString()}.`, cards);
}
C.openJournal = function openJournal() {
  const discovered = Object.keys(C.save.journal).length;
  const cards = SPECIES.map(sp => {
    const rec = C.save.journal[sp.id];
    return { html: `<div class="fishRow">
      <div class="fishArtWrap">${fishArtSVG(sp, !!rec, 'journal')}</div>
      <div><div class="fishName">${rec ? sp.name : 'Undiscovered'}</div>
      <p><span class="rarityLine" style="color:${RARITY_COLOR[sp.rarity]}">${sp.rarity}</span> · ${REGIONS.find(r => r.id === sp.region).name}<br>
      ${rec ? `Caught ×${rec.count} · best ${rec.kg} kg / ${rec.cm} cm` : sp.legend ? `<span class="flavour">${sp.condition}</span>` : '<span class="flavour">Not yet discovered</span>'}</p></div></div>` };
  });
  C.openPanel('Collection Journal', `${discovered} of ${SPECIES.length} species discovered · ${C.save.caught} fish landed · Day ${C.save.day}`, cards);
}
C.openMap = function openMap() {
  const cards = REGIONS.map(r => {
    const unlocked = C.save.unlocked.includes(r.id);
    const species = SPECIES.filter(s => s.region === r.id).map(s => s.name).join(', ');
    return {
      html: `<h4>${({emerald:'🏔',coral:'🪸',marsh:'🌫',abyss:'💎',glacier:'🧊',canyon:'🏜',lagoon:'🌸',storm:'⛈'})[r.id] || '🎣'} ${r.name}</h4>
        <p>${r.sub}<br><span style="color:#a8d8d2">${species}</span><br>
        ${C.region.id === r.id ? '<b style="color:#7ee2a0">You are here</b>' : unlocked ? 'Unlocked' : `<span class="price">Unlock 🪙 ${r.unlock}</span>`}</p>`,
      button: C.region.id === r.id ? 'Current' : unlocked ? 'Travel' : 'Unlock & Travel',
      disabled: C.region.id === r.id, gold: !unlocked,
      onClick: () => {
        if (!unlocked) {
          if (C.save.coins < r.unlock) { C.toast(`Need 🪙${r.unlock} to reach ${r.name}`); return; }
          C.save.coins -= r.unlock; C.save.unlocked.push(r.id); C.audio.coin();
        }
        C.closePanel(); C.setRegion(r.id); C.G.mode = 'explore'; C.refreshHud();
      },
    };
  });
  C.openPanel('Realm Map', 'Spot matters: each water holds its own species, and legends keep conditions.', cards);
}

// ---------- fishing logic ----------
}
