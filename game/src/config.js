// Last Light Lagoon — every catalogue the lagoon runs on: sixteen species,
// four spots, the day's four lights, weather, gear, bait and the regulars
// who pin a quest to the pier board each morning.

export const VIEW = { w: 1280, h: 720, waterY: 430, pierX: 300 };

export const RARITY = [
  { name: 'Common', color: '#b8c7ce', weight: 100 },
  { name: 'Uncommon', color: '#7fd08a', weight: 42 },
  { name: 'Rare', color: '#5db7e8', weight: 16 },
  { name: 'Epic', color: '#c792ea', weight: 5.5 },
  { name: 'Legendary', color: '#ffc857', weight: 1.6 },
];

// fight: how the fish behaves on the line — calm, dasher, diver, jumper, brute.
// shape: how render.js draws it — round, long, eel, ray, bill, tetra.
export const SPECIES = [
  { id: 'minnow', name: 'Pebble Minnow', rarity: 0, spots: ['shallows', 'pier'], times: ['dawn', 'noon', 'dusk'], kg: [0.1, 0.4], price: 14, fight: 'calm', shape: 'round', colors: ['#9fb6bd', '#6e8b94', '#e8f0ee'], blurb: 'Flickers like a dropped coin.' },
  { id: 'dace', name: 'Reed Dace', rarity: 0, spots: ['shallows'], times: ['dawn', 'noon'], kg: [0.2, 0.7], price: 16, fight: 'dasher', shape: 'long', colors: ['#a8c686', '#6f9a52', '#f2f5d8'], blurb: 'Lives between the reed shadows.' },
  { id: 'sunperch', name: 'Sunperch', rarity: 0, spots: ['pier', 'shallows'], times: ['noon', 'dusk'], kg: [0.3, 1.1], price: 20, fight: 'jumper', shape: 'round', colors: ['#f2b04e', '#d97b2f', '#ffe9bd'], blurb: 'Wears the noon on its back.' },
  { id: 'mudcat', name: 'Mudcat', rarity: 0, spots: ['shallows', 'kelp'], times: ['dusk', 'night'], weather: 'rain', kg: [0.6, 2.4], price: 18, fight: 'diver', shape: 'long', colors: ['#7a6a58', '#54463a', '#cfc0aa'], blurb: 'Whiskers first, questions later.' },
  { id: 'koi', name: 'Ember Koi', rarity: 1, spots: ['pier'], times: ['dusk', 'dawn'], kg: [0.8, 3.2], price: 46, fight: 'jumper', shape: 'long', colors: ['#e8572a', '#b23a1e', '#ffd9a8'], blurb: 'A coal that learned to swim.' },
  { id: 'eel', name: 'Glass Eel', rarity: 1, spots: ['deep', 'kelp'], times: ['night'], kg: [0.4, 1.6], price: 52, fight: 'dasher', shape: 'eel', colors: ['#bfe3e0', '#7fb5b0', '#ffffff'], blurb: 'You see the water bend, not the fish.' },
  { id: 'trout', name: 'Brine Trout', rarity: 1, spots: ['kelp', 'pier'], times: ['dawn', 'noon'], kg: [0.7, 2.8], price: 44, fight: 'dasher', shape: 'long', colors: ['#5e8f7b', '#38614f', '#f6d8c3'], blurb: 'Spots like rain that stayed.' },
  { id: 'grouper', name: 'Coral Grouper', rarity: 2, spots: ['kelp'], times: ['noon', 'dusk'], kg: [1.8, 6.5], price: 68, fight: 'brute', shape: 'round', colors: ['#c65d7b', '#8e3a56', '#f7cfda'], blurb: 'A boulder with opinions.' },
  { id: 'pike', name: 'Mist Pike', rarity: 2, spots: ['shallows'], times: ['dawn'], weather: 'fog', kg: [1.2, 4.6], price: 74, fight: 'dasher', shape: 'bill', colors: ['#8fa3a8', '#5b7078', '#e6eeee'], blurb: 'Only bites when the reeds disappear.' },
  { id: 'lantern', name: 'Lanternfish', rarity: 2, spots: ['deep'], times: ['night', 'dusk'], kg: [0.5, 1.9], price: 88, fight: 'jumper', shape: 'tetra', colors: ['#3b4a7a', '#232f52', '#ffe08a'], blurb: 'Carries its own small evening.' },
  { id: 'tetra', name: 'Moonfin Tetra', rarity: 2, spots: ['deep', 'pier'], times: ['night'], kg: [0.2, 0.8], price: 96, fight: 'calm', shape: 'tetra', colors: ['#7ec8e3', '#3d7ea6', '#eaf7ff'], blurb: 'A thumbnail of moonlight.' },
  { id: 'arowana', name: 'Golden Arowana', rarity: 3, spots: ['pier', 'shallows'], times: ['dusk'], weather: 'clear', kg: [1.5, 5.2], price: 150, fight: 'jumper', shape: 'long', colors: ['#e8b93e', '#b98a1f', '#fff0c0'], blurb: 'The lagoon keeps one bar of gold.' },
  { id: 'marlin', name: 'Storm Marlin', rarity: 3, spots: ['kelp'], times: ['noon', 'dusk'], weather: 'rain', kg: [3.5, 11], price: 132, fight: 'brute', shape: 'bill', colors: ['#3e6fb0', '#274a7d', '#d7e9f7'], blurb: 'Arrives with the weather, leaves with your line.' },
  { id: 'ray', name: 'Velvet Ray', rarity: 3, spots: ['deep', 'kelp'], times: ['dusk', 'night'], kg: [2.5, 9], price: 140, fight: 'diver', shape: 'ray', colors: ['#6a5a8c', '#463a63', '#d9cff2'], blurb: 'A slow wing over the drop.' },
  { id: 'coelacanth', name: 'Ancient Coelacanth', rarity: 4, spots: ['deep'], times: ['night'], weather: 'fog', kg: [6, 18], price: 260, fight: 'brute', shape: 'long', colors: ['#4a5d6b', '#2e3d47', '#b9cdd6'], blurb: 'Older than the pier, older than the hill.' },
  { id: 'leviathan', name: 'Prism Leviathan', rarity: 4, spots: ['kelp', 'deep'], times: ['dusk'], weather: 'clear', kg: [5, 16], price: 320, fight: 'jumper', shape: 'bill', colors: ['#8e6fd8', '#5b439e', '#a8f0e0'], blurb: 'Every colour the lagoon ever lent the sky.' },
];

export const SPOTS = [
  { id: 'shallows', name: 'Reed Shallows', note: 'calm water, quick bites', bite: 0.75, depth: 'shallow' },
  { id: 'pier', name: 'Old Pier', note: 'koi at dusk, crowds at noon', bite: 1.0, depth: 'mid' },
  { id: 'kelp', name: 'Kelp Drop', note: 'big fish, hard fights', bite: 1.25, depth: 'deep' },
  { id: 'deep', name: 'Lantern Deep', note: 'night water — needs a lantern', bite: 1.45, depth: 'abyss', lockedBy: 'lantern' },
];

export const TIMES = [
  { id: 'dawn', name: 'Dawn', from: 6, to: 9 },
  { id: 'noon', name: 'Noon', from: 9, to: 16 },
  { id: 'dusk', name: 'Dusk', from: 16, to: 19.5 },
  { id: 'night', name: 'Night', from: 19.5, to: 22 },
];

export const WEATHER = [
  { id: 'clear', name: 'Clear', bite: 1.0 },
  { id: 'breeze', name: 'Breeze', bite: 0.9 },
  { id: 'rain', name: 'Rain', bite: 0.8 },
  { id: 'fog', name: 'Fog', bite: 1.1 },
];

export const RODS = [
  { id: 'bamboo', name: 'Bamboo Rod', price: 0, cast: 1.0, grip: 1.0, note: 'Your grandfather\'s spare.' },
  { id: 'willow', name: 'Willow Rod', price: 180, cast: 1.16, grip: 1.18, note: 'Casts farther, forgives more.' },
  { id: 'carbon', name: 'Carbon Rod', price: 450, cast: 1.32, grip: 1.38, note: 'Feather light, iron spine.' },
  { id: 'moonwood', name: 'Moonwood Rod', price: 900, cast: 1.5, grip: 1.62, luck: 1.6, note: 'Rare fish notice it first.' },
];

export const LINES = [
  { id: 'cotton', name: 'Cotton Line', price: 0, snap: 1.0, note: 'Honest string.' },
  { id: 'braided', name: 'Braided Line', price: 200, snap: 1.5, note: 'Surges stop scaring you.' },
  { id: 'silksteel', name: 'Silksteel Line', price: 520, snap: 2.2, note: 'Woven for legends.' },
];

export const BUCKETS = [
  { id: 'wood', name: 'Wooden Bucket', price: 0, cap: 8, bonus: 1.0, note: 'Holds a morning.' },
  { id: 'tin', name: 'Tin Bucket', price: 150, cap: 16, bonus: 1.0, note: 'Holds a day.' },
  { id: 'coldbox', name: 'Coldbox', price: 420, cap: 30, bonus: 1.12, note: 'Fresh fish, +12% price.' },
];

export const BAITS = [
  { id: 'worm', name: 'Garden Worm', price: 6, pack: 10, bite: 1.0, luck: 1.0, note: 'The classic. Never wrong.' },
  { id: 'grub', name: 'Glow Grub', price: 26, pack: 6, bite: 0.8, luck: 1.5, night: true, note: 'Night fish come to look.' },
  { id: 'roe', name: 'Royal Roe', price: 54, pack: 5, bite: 0.9, luck: 2.2, note: 'Big mouths, big prices.' },
  { id: 'paste', name: 'Starfruit Paste', price: 40, pack: 6, bite: 0.7, luck: 1.35, note: 'Sweet. Bites come fast.' },
];

export const LANTERN = { id: 'lantern', name: 'Pier Lantern', price: 120, note: 'Unlocks Lantern Deep + night bites.' };

export const REGULARS = [
  { name: 'Mira the Cook', want: 'for tonight\'s soup' },
  { name: 'Old Bram', want: 'to prove a point' },
  { name: 'Sinta', want: 'for her aquarium wall' },
  { name: 'Captain Rook', want: 'before the tide turns' },
  { name: 'Piko', want: 'because it is shiny' },
  { name: 'Widow Asha', want: 'the way her husband liked' },
];

export const HELP_LINES = [
  'Move the mouse to aim the ring. Hold SPACE (or mouse) to charge, release to cast.',
  'Land the bobber in the ring for a PERFECT CAST — bites come faster.',
  'When the bobber plunges and "!" flashes, tap SPACE fast to hook. Early = perfect hook.',
  'Reeling: HOLD to reel, RELEASE when the fish telegraphs a SURGE. Red tension snaps the line.',
  'Spots, light and weather decide what swims here. Press T to wait an hour.',
  'Sell the bucket in the shop (S). Check the log book (L). Quests pay bonus coins.',
];
