// Realm of the Deep: persistent save state, tolerant of corrupt storage.
import { REGIONS } from './data-regions.js';

const SAVE_KEY = 'realm-of-the-deep-save-v1';
export function freshSave() {
  return { coins: 120, xp: 0, level: 1, caught: 0, day: 1, region: 'emerald',
    unlocked: ['emerald'], gear: { rod: 0, reel: 0, line: 0 }, baits: ['earthworm'],
    bait: 'earthworm', journal: {}, quest: 0, questDone: 0, streak: 0, bestStreak: 0 };
}
export function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return freshSave();
    const s = { ...freshSave(), ...JSON.parse(raw) };
    if (!REGIONS.some(r => r.id === s.region)) s.region = 'emerald';
    s.coins = Math.max(0, +s.coins || 0); s.caught = Math.max(0, +s.caught || 0);
    return s;
  } catch { return freshSave(); }
}

export function persistSave(save) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch {}
}
