// Realm of the Deep: deterministic pseudo-random, so procedural textures
// and forests look identical on every load.
export function seeded(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
