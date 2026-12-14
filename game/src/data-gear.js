// Realm of the Deep: baits, gear tiers, time, weather and events.
export const BAITS = [
  { id:'earthworm', name:'Earthworm', icon:'🪱', cost:0, attract:1, rare:0, note:'Reliable freshwater bait' },
  { id:'minnow', name:'Minnow', icon:'🐟', cost:60, attract:1.15, rare:0.04, note:'Predators strike harder' },
  { id:'insect', name:'Insect Lure', icon:'🦟', cost:90, attract:1.1, rare:0.03, note:'Surface feeders rise' },
  { id:'spinner', name:'Spinner', icon:'✨', cost:180, attract:1.25, rare:0.08, note:'Flash draws hunters' },
  { id:'deep', name:'Deep Bait', icon:'⚓', cost:320, attract:1.2, rare:0.12, note:'Sinks to giants' },
  { id:'mystic', name:'Mystic Lure', icon:'🔮', cost:700, attract:1.35, rare:0.3, note:'Legends notice this' },
  { id:'glowfly', name:'Glow Fly', icon:'🪰', cost:450, attract:1.28, rare:0.18, note:'Night and aurora feeders rise' },
  { id:'stormbait', name:'Storm Bait', icon:'⛈', cost:950, attract:1.42, rare:0.24, note:'Built for surge and giants' },
];

export const GEAR = {
  rod: [
    { name:'Beginner Rod', cost:0, cast:1, power:1 },
    { name:'Carbon Rod', cost:250, cast:1.18, power:1.18 },
    { name:'Professional Rod', cost:700, cast:1.36, power:1.4 },
    { name:'Deepwater Rod', cost:1500, cast:1.55, power:1.7 },
    { name:'Legendary Rod', cost:3200, cast:1.8, power:2.1 },
    { name:'Aurora Rod', cost:5200, cast:2.0, power:2.45 },
  ],
  reel: [
    { name:'Basic Reel', cost:0, speed:1 },
    { name:'Smooth Reel', cost:220, speed:1.22 },
    { name:'Power Reel', cost:650, speed:1.48 },
    { name:'Precision Reel', cost:1400, speed:1.8 },
    { name:'Tempest Reel', cost:2600, speed:2.1 },
  ],
  line: [
    { name:'Standard Line', cost:0, tension:1 },
    { name:'Reinforced Line', cost:200, tension:1.3 },
    { name:'Professional Line', cost:600, tension:1.65 },
    { name:'Deepwater Line', cost:1300, tension:2.1 },
    { name:'Crystal Braid', cost:2400, tension:2.55 },
  ],
};

export const FOODS = [
  { id:'rations', name:'Trail Rations', icon:'🍞', cost:40, stamina:25, note:'A dockside bite between casts' },
  { id:'fishmeal', name:'Grilled Fish Meal', icon:'🍽', cost:90, stamina:60, note:'Hot, hearty, back to the water' },
  { id:'feast', name:'Realm Feast', icon:'🍲', cost:180, stamina:999, note:'Full stamina, legend-sized appetite' },
];
export const TIMES = ['Morning','Afternoon','Sunset','Night'];
export const WEATHERS = ['Clear','Cloudy','Rain','Fog','Storm'];
export const EVENTS = [
  { id:'frenzy', name:'FEEDING FRENZY', note:'the water boils - bites come fast, streaks pay double', bite:1.7, rare:0.08 },
  { id:'aurora', name:'AURORA NIGHT', note:'sky-fire wakes the mythic ones', bite:1.25, rare:0.22 },
  { id:'surge', name:'STORM SURGE', note:'giants ride the swell - hold the tension green', bite:1.4, rare:0.14 },
  { id:'golden', name:'GOLDEN HOUR', note:'every catch gleams - coin value up', bite:1.3, rare:0.1 },
];
export const RARITY_COLOR = { Common:'#cfe8d8', Uncommon:'#7ee2a0', Rare:'#69c8ff', Epic:'#c89aff', Legendary:'#ffd76a', Mythic:'#ff9ad5' };
