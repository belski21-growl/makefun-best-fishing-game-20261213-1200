// Realm of the Deep: species, regions, gear and bait definitions.
export const REGIONS = [
  { id:'emerald', name:'Emerald Valley', sub:'Alpine lake · pine shore', unlock:0,
    sky:[0x7fc4e8,0xdff3f2], fog:0xbfe3e2, water:0x1d7f8c, deep:0x0d4a63, sun:0xfff2d0,
    ground:0x3f7a44, accent:0xd8b36b, weatherBias:'Clear' },
  { id:'coral', name:'Coral Paradise', sub:'Turquoise reef · white sand', unlock:350,
    sky:[0x63c7e8,0xe8fbff], fog:0xcdf2ee, water:0x18b8b0, deep:0x087a96, sun:0xfff6da,
    ground:0xd9c69a, accent:0xe58c70, weatherBias:'Clear' },
  { id:'marsh', name:'Whispering Marsh', sub:'Fog · black reflective water', unlock:900,
    sky:[0x5d7d7a,0xc9d6c2], fog:0x9db3a4, water:0x27584f, deep:0x102a28, sun:0xe8f0d0,
    ground:0x33513a, accent:0x9fc46b, weatherBias:'Fog' },
  { id:'abyss', name:'Abyssal Frontier', sub:'Bioluminescent deep · crystal caves', unlock:1800,
    sky:[0x081a33,0x173a5e], fog:0x102a44, water:0x0d3a66, deep:0x041426, sun:0xbfe8ff,
    ground:0x1c2f47, accent:0x9874c7, weatherBias:'Clear' },
];

// body: length, depth, tail, fin, snout shape factors. pattern drives the canvas skin.
export const SPECIES = [
  { id:'trout', name:'Rainbow Trout', region:'emerald', rarity:'Common', kg:[0.4,2.8], cm:[28,62], value:26, strength:0.55, stamina:55, bite:'nibble', bait:['earthworm','insect'],
    colors:[0x7fae8e,0xe8a0a8,0xf2e6c8], pattern:'speckle', body:[1,0.34,0.5,0.5,0.5] },
  { id:'carp', name:'Golden Carp', region:'emerald', rarity:'Uncommon', kg:[1.2,6.5], cm:[40,88], value:48, strength:0.8, stamina:80, bite:'slow', bait:['earthworm','deep'],
    colors:[0xd8a83c,0xf0c860,0xfff0c0], pattern:'scales', body:[1,0.46,0.55,0.6,0.35] },
  { id:'bass', name:'Largemouth Bass', region:'emerald', rarity:'Common', kg:[0.8,4.6], cm:[35,72], value:42, strength:0.95, stamina:85, bite:'strike', bait:['minnow','spinner'],
    colors:[0x4d7a3c,0x9ab86a,0xeef0d8], pattern:'stripe', body:[1,0.42,0.6,0.65,0.8] },
  { id:'pike', name:'Northern Pike', region:'emerald', rarity:'Rare', kg:[2.5,11], cm:[65,125], value:95, strength:1.35, stamina:120, bite:'ambush', bait:['minnow','spinner'],
    colors:[0x3c6b4a,0xc8d88a,0xf0f2da], pattern:'spots', body:[1.35,0.3,0.5,0.5,1] },
  { id:'salmon', name:'Silver Salmon', region:'emerald', rarity:'Rare', kg:[2,9], cm:[60,110], value:110, strength:1.45, stamina:135, bite:'run', bait:['spinner','minnow'],
    colors:[0xb8c8cc,0xe8f2f2,0x8aa8b8], pattern:'sheen', body:[1.15,0.36,0.7,0.55,0.6] },
  { id:'catfish', name:'Giant Catfish', region:'marsh', rarity:'Rare', kg:[6,28], cm:[90,180], value:160, strength:1.8, stamina:190, bite:'slow', bait:['deep','earthworm'],
    colors:[0x4a4a52,0x7a7a82,0xc8c8bc], pattern:'plain', body:[1.25,0.4,0.45,0.4,1], whiskers:true },
  { id:'clown', name:'Clownfish', region:'coral', rarity:'Common', kg:[0.1,0.5], cm:[10,18], value:34, strength:0.35, stamina:35, bite:'nibble', bait:['insect','earthworm'],
    colors:[0xf07828,0xffffff,0x2a2a2a], pattern:'bands', body:[0.8,0.5,0.55,0.6,0.3] },
  { id:'tang', name:'Blue Tang', region:'coral', rarity:'Uncommon', kg:[0.3,1.1], cm:[18,32], value:58, strength:0.6, stamina:60, bite:'nibble', bait:['insect','spinner'],
    colors:[0x2456d8,0x69d5d0,0xf2d13c], pattern:'sheen', body:[0.85,0.55,0.6,0.7,0.3] },
  { id:'barracuda', name:'Barracuda', region:'coral', rarity:'Rare', kg:[3,16], cm:[80,160], value:150, strength:1.6, stamina:150, bite:'ambush', bait:['minnow','spinner'],
    colors:[0x8aa4a8,0xd8e8e8,0x3c5a66], pattern:'stripe', body:[1.5,0.26,0.65,0.45,1], teeth:true },
  { id:'grouper', name:'Giant Grouper', region:'coral', rarity:'Epic', kg:[12,55], cm:[110,230], value:280, strength:2.1, stamina:240, bite:'slow', bait:['deep','minnow'],
    colors:[0x7a5a3c,0xb88a5a,0xe8d8b8], pattern:'spots', body:[1.1,0.55,0.6,0.7,0.9] },
  { id:'sailfish', name:'Sailfish', region:'coral', rarity:'Epic', kg:[18,70], cm:[180,300], value:420, strength:2.4, stamina:260, bite:'run', bait:['spinner','minnow'],
    colors:[0x2a5a9e,0x69b8d8,0xe8f4ff], pattern:'sheen', body:[1.6,0.34,0.8,1.4,1], bill:true },
  { id:'manta', name:'Manta Ray', region:'coral', rarity:'Epic', kg:[40,160], cm:[220,420], value:520, strength:2.2, stamina:280, bite:'slow', bait:['deep','mystic'],
    colors:[0x2a3444,0x5a6a82,0xeef4ff], pattern:'spots', body:[1,0.16,0.2,2.2,0.4], ray:true },
  { id:'koi', name:'Moonfin Koi', region:'emerald', rarity:'Legendary', kg:[3,12], cm:[70,130], value:900, strength:1.9, stamina:220, bite:'inspect', bait:['mystic'], legend:true, condition:'Night in Emerald Valley',
    colors:[0xf2e8ff,0xb89ae8,0xffe8f4], pattern:'glow', body:[1.05,0.44,0.9,1,0.35] },
  { id:'eel', name:'Phantom Eel', region:'marsh', rarity:'Legendary', kg:[5,20], cm:[140,260], value:1100, strength:2.2, stamina:250, bite:'ambush', bait:['mystic','deep'], legend:true, condition:'Fog in Whispering Marsh',
    colors:[0x9ad8c8,0xe8fff4,0x3c7a6b], pattern:'glow', body:[1.9,0.22,0.35,0.5,0.7], eel:true },
  { id:'angler', name:'Abyssal Angler', region:'abyss', rarity:'Legendary', kg:[8,35], cm:[90,190], value:1400, strength:2.5, stamina:300, bite:'inspect', bait:['mystic','deep'], legend:true, condition:'Deep water, Abyssal Frontier',
    colors:[0x2a2a4a,0x5a4a8a,0x9ae8ff], pattern:'glow', body:[1,0.6,0.5,0.7,1], teeth:true, lure:true },
  { id:'leviathan', name:'Crystal Leviathan', region:'abyss', rarity:'Mythic', kg:[60,240], cm:[300,520], value:3000, strength:3.1, stamina:420, bite:'run', bait:['mystic'], legend:true, condition:'Night, Abyssal Frontier, Mystic Lure',
    colors:[0x2a6ab8,0x69c8e8,0x9874c7], pattern:'crystal', body:[1.7,0.42,0.9,1.2,0.8], crystal:true },
  { id:'deepjaw', name:'Ancient Deepjaw', region:'abyss', rarity:'Mythic', kg:[45,190], cm:[260,450], value:2600, strength:2.9, stamina:390, bite:'ambush', bait:['deep','mystic'], legend:true, condition:'Abyssal Frontier, deep cast',
    colors:[0x3c3a52,0x8a7a9a,0xe8dcc8], pattern:'scales', body:[1.45,0.5,0.8,0.8,1], teeth:true },
];

export const BAITS = [
  { id:'earthworm', name:'Earthworm', icon:'🪱', cost:0, attract:1, rare:0, note:'Reliable freshwater bait' },
  { id:'minnow', name:'Minnow', icon:'🐟', cost:60, attract:1.15, rare:0.04, note:'Predators strike harder' },
  { id:'insect', name:'Insect Lure', icon:'🦟', cost:90, attract:1.1, rare:0.03, note:'Surface feeders rise' },
  { id:'spinner', name:'Spinner', icon:'✨', cost:180, attract:1.25, rare:0.08, note:'Flash draws hunters' },
  { id:'deep', name:'Deep Bait', icon:'⚓', cost:320, attract:1.2, rare:0.12, note:'Sinks to giants' },
  { id:'mystic', name:'Mystic Lure', icon:'🔮', cost:700, attract:1.35, rare:0.3, note:'Legends notice this' },
];

export const GEAR = {
  rod: [
    { name:'Beginner Rod', cost:0, cast:1, power:1 },
    { name:'Carbon Rod', cost:250, cast:1.18, power:1.18 },
    { name:'Professional Rod', cost:700, cast:1.36, power:1.4 },
    { name:'Deepwater Rod', cost:1500, cast:1.55, power:1.7 },
    { name:'Legendary Rod', cost:3200, cast:1.8, power:2.1 },
  ],
  reel: [
    { name:'Basic Reel', cost:0, speed:1 },
    { name:'Smooth Reel', cost:220, speed:1.22 },
    { name:'Power Reel', cost:650, speed:1.48 },
    { name:'Precision Reel', cost:1400, speed:1.8 },
  ],
  line: [
    { name:'Standard Line', cost:0, tension:1 },
    { name:'Reinforced Line', cost:200, tension:1.3 },
    { name:'Professional Line', cost:600, tension:1.65 },
    { name:'Deepwater Line', cost:1300, tension:2.1 },
  ],
};

export const TIMES = ['Morning','Afternoon','Sunset','Night'];
export const WEATHERS = ['Clear','Rain','Fog'];
export const RARITY_COLOR = { Common:'#cfe8d8', Uncommon:'#7ee2a0', Rare:'#69c8ff', Epic:'#c89aff', Legendary:'#ffd76a', Mythic:'#ff9ad5' };
