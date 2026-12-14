// Realm of the Deep: persistent save state, tolerant of corrupt storage.
import { REGIONS } from './data-regions.js';
import { GEAR, BAITS } from './data-gear.js';
import { SPECIES } from './data-species.js';

const SAVE_KEY = 'realm-of-the-deep-save-v1';
export function freshSave() {
  return { coins: 120, xp: 0, level: 1, caught: 0, day: 1, region: 'emerald',
    unlocked: ['emerald'], gear: { rod: 0, reel: 0, line: 0 }, baits: ['earthworm'],
    bait: 'earthworm', journal: {}, quest: 0, questDone: 0, streak: 0, bestStreak: 0, stamina: 100, maxStamina: 100 };
}
export function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return freshSave();
    const s = { ...freshSave(), ...JSON.parse(raw) };
    if (!REGIONS.some(r => r.id === s.region)) s.region = 'emerald';
    s.coins = Math.max(0, +s.coins || 0); s.caught = Math.max(0, +s.caught || 0);
    s.xp = Math.max(0, +s.xp || 0); s.level = Math.max(1, Math.floor(+s.level) || 1);
    s.day = Math.max(1, Math.floor(+s.day) || 1);
    s.streak = Math.max(0, Math.floor(+s.streak) || 0);
    s.bestStreak = Math.max(s.streak, Math.floor(+s.bestStreak) || 0);
    s.quest = Math.min(10, Math.max(0, Math.floor(+s.quest) || 0));
    s.unlocked = Array.isArray(s.unlocked) ? [...new Set(s.unlocked.filter(id => REGIONS.some(r => r.id === id)))] : ['emerald'];
    if (!s.unlocked.includes('emerald')) s.unlocked.push('emerald');
    if (!s.unlocked.includes(s.region)) s.region = 'emerald';
    s.gear = { ...freshSave().gear, ...(s.gear || {}) };
    for (const kind of ['rod','reel','line']) s.gear[kind] = Math.min(GEAR[kind].length - 1, Math.max(0, Math.floor(+s.gear[kind]) || 0));
    s.baits = Array.isArray(s.baits) ? [...new Set(s.baits.filter(id => BAITS.some(b => b.id === id)))] : ['earthworm'];
    if (!s.baits.includes('earthworm')) s.baits.push('earthworm');
    if (!s.baits.includes(s.bait)) s.bait = 'earthworm';
    const journal = {};
    if (s.journal && typeof s.journal === 'object') for (const sp of SPECIES) {
      const rec = s.journal[sp.id];
      if (rec && +rec.count > 0) journal[sp.id] = { count: Math.floor(+rec.count), kg: Math.max(0, +rec.kg || 0), cm: Math.max(0, +rec.cm || 0) };
    }
    s.journal = journal;
    s.maxStamina = Math.min(200, Math.max(60, Math.floor(+s.maxStamina) || 100));
    s.stamina = Math.min(s.maxStamina, Math.max(0, +s.stamina ?? s.maxStamina));
    if (!Number.isFinite(s.stamina)) s.stamina = s.maxStamina;
    return s;
  } catch { return freshSave(); }
}

export function persistSave(save) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch {}
}
