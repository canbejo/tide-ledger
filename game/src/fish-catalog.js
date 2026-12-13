// Master nautical catalog for TIDE LEDGER:
// 5 Depth Lanes, 6 Spots, 8 Scented Baits, 24 Original Species (including 3 Legendaries),
// and 3x3 Tackle Upgrades.

export const WORLD_LAYOUT = {
  width: 1280, height: 800, topBarH: 60, waterY: 196, waterBottom: 696,
  rulerW: 96, waterLeft: 96, waterRight: 1004, panelLeft: 1004, dockTop: 696,
  laneHeight: 100, anglerX: 148, anglerY: 162, rodTipX: 204, rodTipY: 126,
};

export const DEPTH_LANES = [
  { id: 0, key: 'surface', name: 'SURFACE', depthLabel: '0-4m', yTop: 196, yCenter: 246, colorTop: '#216875', colorBot: '#185461' },
  { id: 1, key: 'shallows', name: 'SHALLOWS', depthLabel: '4-14m', yTop: 296, yCenter: 346, colorTop: '#185461', colorBot: '#124250' },
  { id: 2, key: 'midwater', name: 'MIDWATER', depthLabel: '14-32m', yTop: 396, yCenter: 446, colorTop: '#124250', colorBot: '#0d3140' },
  { id: 3, key: 'deep', name: 'DEEP', depthLabel: '32-65m', yTop: 496, yCenter: 546, colorTop: '#0d3140', colorBot: '#08222f' },
  { id: 4, key: 'abyss', name: 'ABYSS', depthLabel: '65-120m', yTop: 596, yCenter: 646, colorTop: '#08222f', colorBot: '#051520' },
];

export const RARITY_INFO = {
  common: { label: 'COMMON', color: '#4d6f74', badgeBg: '#e4dfd0', scoreMult: 1.0 },
  uncommon: { label: 'UNCOMMON', color: '#2b7a62', badgeBg: '#d8eadf', scoreMult: 1.6 },
  rare: { label: 'RARE', color: '#b57b1e', badgeBg: '#f4e5c3', scoreMult: 2.8 },
  legendary: { label: 'LEGENDARY', color: '#c94332', badgeBg: '#f9dad1', scoreMult: 6.0 },
};

export const SPOTS = [
  { id: 'harbor', name: 'Brass Harbor', shortName: 'HARBOR', subtitle: 'Sheltered stone quays & gentle swells', tideStrength: 0.78, maxLane: 2, skyTop: '#f3ead6', skyBot: '#e3d0ad', waterTint: 'rgba(30,108,114,0.14)', horizonType: 'harbor', legendaryHint: 'Gentle tides; ideal for learning scent drift.' },
  { id: 'mangrove', name: 'Silt Mangrove', shortName: 'MANGROVE', subtitle: 'Tangled brackish roots & tea-dark channels', tideStrength: 0.95, maxLane: 3, skyTop: '#efe4cc', skyBot: '#d9c39b', waterTint: 'rgba(38,92,74,0.18)', horizonType: 'mangrove', legendaryHint: 'Briny and crustacean plumes weave through submerged roots.' },
  { id: 'river-mouth', name: 'Estuary Mouth', shortName: 'ESTUARY', subtitle: 'Freshwater meets rising brass flood currents', tideStrength: 1.15, maxLane: 3, skyTop: '#f5ebd8', skyBot: '#e4cca4', waterTint: 'rgba(26,112,104,0.15)', horizonType: 'estuary', legendaryHint: 'LEGEND: Golden Koi follows SWEET plume into SHALLOWS on FLOOD tide.' },
  { id: 'coral-reef', name: 'Charted Reef', shortName: 'REEF', subtitle: 'Limestone shelves & brisk offshore ebbs', tideStrength: 1.1, maxLane: 3, skyTop: '#f4ecd9', skyBot: '#e7d5b5', waterTint: 'rgba(22,122,130,0.18)', horizonType: 'reef', legendaryHint: 'LEGEND: Sovereign Sunfish follows OILY plume into MIDWATER on EBB tide.' },
  { id: 'kelp-forest', name: 'Gilded Kelp', shortName: 'KELP', subtitle: 'Towering golden fronds & sweeping undertows', tideStrength: 1.25, maxLane: 4, skyTop: '#ece3cd', skyBot: '#d5c4a1', waterTint: 'rgba(34,98,86,0.2)', horizonType: 'kelp', legendaryHint: 'Herbal and ink trails cross deep kelp alleys.' },
  { id: 'abyss-trench', name: 'Abyssal Trench', shortName: 'ABYSS', subtitle: 'Volcanic drop-off & bioluminescent rip surges', tideStrength: 1.42, maxLane: 4, skyTop: '#e6dcc8', skyBot: '#c9b89b', waterTint: 'rgba(10,32,54,0.25)', horizonType: 'abyss', legendaryHint: 'LEGEND: Abyssal Oarfish follows GLOWING plume into ABYSS on RIP tide.' },
];

export const BAITS = [
  { id: 'sweet', key: 1, name: 'Honey Paste', scentLabel: 'SWEET', color: '#f2b84b', glow: 'rgba(242,184,75,0.45)', sinkBias: -0.22, plumeLength: 1.05, icon: 'jar', description: 'Golden nectar dough; rides upward in rising currents.' },
  { id: 'oily', key: 2, name: 'Pilchard Oil', scentLabel: 'OILY', color: '#6ad1c5', glow: 'rgba(106,209,197,0.42)', sinkBias: -0.05, plumeLength: 1.22, icon: 'droplet', description: 'Broad shimmering slick; drifts farthest across lanes.' },
  { id: 'bloody', key: 3, name: 'Chum Blood', scentLabel: 'BLOODY', color: '#e5624e', glow: 'rgba(229,98,78,0.48)', sinkBias: 0.14, plumeLength: 1.12, icon: 'chum', description: 'Heavy crimson stream; draws fierce mid-to-deep predators.' },
  { id: 'glowing', key: 4, name: 'Lumen Jelly', scentLabel: 'GLOWING', color: '#79f2e6', glow: 'rgba(121,242,230,0.52)', sinkBias: 0.28, plumeLength: 1.16, icon: 'lantern', description: 'Phosphor-rich gel; cuts through abyssal darkness.' },
  { id: 'briny', key: 5, name: 'Mussel Mash', scentLabel: 'BRINY', color: '#9fd6a7', glow: 'rgba(159,214,167,0.42)', sinkBias: 0.08, plumeLength: 0.96, icon: 'shell', description: 'Salty shell puree; reliable in harbor & estuary shoals.' },
  { id: 'herbal', key: 6, name: 'Kelp Bolus', scentLabel: 'HERBAL', color: '#7cc973', glow: 'rgba(124,201,115,0.42)', sinkBias: 0.02, plumeLength: 1.04, icon: 'leaf', description: 'Pressed sea-frond paste; lures reef & kelp browsers.' },
  { id: 'crustacean', key: 7, name: 'Prawn Brine', scentLabel: 'CRUSTY', color: '#f29361', glow: 'rgba(242,147,97,0.44)', sinkBias: 0.18, plumeLength: 1.02, icon: 'shrimp', description: 'Rich shellfish extract; sinks into rocky ledges.' },
  { id: 'ink', key: 8, name: 'Cuttle Ink', scentLabel: 'INK', color: '#b494f6', glow: 'rgba(180,148,246,0.46)', sinkBias: 0.22, plumeLength: 1.18, icon: 'ink', description: 'Velvet cephalopod cloud; wakes deep trench hunters.' },
];

export const UPGRADES = {
  rod: [
    { tier: 1, name: 'Ashwood Rod', cost: 0, pullPower: 1.0, strikeBonus: 1.0, tensionControl: 1.0, desc: 'Standard survey pole' },
    { tier: 2, name: 'Brass Split-Cane', cost: 140, pullPower: 1.24, strikeBonus: 1.18, tensionControl: 1.16, desc: '+24% pull, wider strike' },
    { tier: 3, name: 'Chrono-Alloy Rod', cost: 380, pullPower: 1.52, strikeBonus: 1.35, tensionControl: 1.32, desc: '+52% pull, master control' },
  ],
  line: [
    { tier: 1, name: 'Hemp Braid', cost: 0, breakResist: 1.0, maxTensionSafe: 0.72, reachBonus: 0, desc: 'Basic braided cord' },
    { tier: 2, name: 'Silk Monofilament', cost: 130, breakResist: 1.32, maxTensionSafe: 0.77, reachBonus: 1, desc: '+32% snap tolerance' },
    { tier: 3, name: 'Steel-Silk Wire', cost: 360, breakResist: 1.72, maxTensionSafe: 0.82, reachBonus: 2, desc: '+72% snap tolerance' },
  ],
  lure: [
    { tier: 1, name: 'Tin Diffuser', cost: 0, plumeScale: 1.0, rareBoost: 1.0, attractSpeed: 1.0, desc: 'Basic scent trail' },
    { tier: 2, name: 'Brass Vane Bell', cost: 150, plumeScale: 1.24, rareBoost: 1.3, attractSpeed: 1.22, desc: '+24% plume, +30% rare' },
    { tier: 3, name: 'Hydro Injector', cost: 410, plumeScale: 1.48, rareBoost: 1.65, attractSpeed: 1.44, desc: '+48% plume, +65% rare' },
  ],
};

function sp(id, name, rarity, scent, altScent, lane, spots, minW, maxW, value, stamina, strength, surgePattern, shape, bodyColor, bellyColor, finColor, accentColor, pattern, scale, extra = {}) {
  return { id, name, rarity, scent, altScent, lane, spots, minWeight: minW, maxWeight: maxW, value, stamina, strength, surgePattern, shape, bodyColor, bellyColor, finColor, accentColor, pattern, scale, ...extra };
}

// 24 Distinct Original Species (10 Common, 6 Uncommon, 5 Rare, 3 Legendary)
export const SPECIES = [
  // Common (10)
  sp('silver-mullet', 'Silver Mullet', 'common', 'sweet', 'briny', 0, ['harbor', 'river-mouth', 'mangrove'], 0.6, 2.4, 22, 44, 0.62, 'dart', 'torpedo', '#b7ced4', '#eef4f2', '#6f929b', '#d9c27a', 'stripes-horiz', 0.86),
  sp('harbor-bream', 'Harbor Bream', 'common', 'briny', 'crustacean', 1, ['harbor', 'mangrove', 'coral-reef'], 0.8, 3.1, 26, 50, 0.68, 'steady', 'oval', '#8eb1b5', '#e7e2cf', '#b68a4d', '#365863', 'bars', 0.88),
  sp('pilchard-sardine', 'Brass Pilchard', 'common', 'oily', 'sweet', 0, ['harbor', 'coral-reef', 'kelp-forest'], 0.3, 1.2, 18, 38, 0.55, 'dart', 'slender', '#548c9e', '#e5efe9', '#cfa557', '#98dce0', 'spots-line', 0.78),
  sp('mud-flounder', 'Silt Flounder', 'common', 'crustacean', 'briny', 2, ['harbor', 'mangrove', 'river-mouth'], 1.1, 4.5, 30, 56, 0.74, 'dive', 'flat', '#8d795a', '#d9ccb2', '#b99c6b', '#4c3e2b', 'mottled', 0.94),
  sp('mangrove-jack', 'Mangrove Jack', 'common', 'bloody', 'crustacean', 1, ['mangrove', 'river-mouth'], 1.4, 5.2, 34, 60, 0.82, 'thrash', 'bass', '#b95a46', '#e9c8a4', '#7d3428', '#e09d58', 'bars', 0.96),
  sp('kelp-greenling', 'Kelp Greenling', 'common', 'herbal', 'briny', 1, ['kelp-forest', 'coral-reef'], 0.9, 3.4, 28, 54, 0.72, 'steady', 'torpedo', '#4d8a68', '#c9deb8', '#c8a64e', '#295745', 'spots', 0.9),
  sp('reef-chromis', 'Teal Chromis', 'common', 'herbal', 'sweet', 0, ['coral-reef', 'harbor'], 0.4, 1.6, 24, 42, 0.6, 'dart', 'disc', '#2d9da0', '#c6eee4', '#e3b354', '#195f6b', 'chevron', 0.82),
  sp('estuary-perch', 'Estuary Perch', 'common', 'sweet', 'crustacean', 1, ['river-mouth', 'harbor', 'mangrove'], 1.0, 3.8, 30, 56, 0.75, 'steady', 'bass', '#5b8c76', '#e9e1c4', '#d07d4b', '#2a4a3f', 'bars', 0.92),
  sp('copper-rockcod', 'Copper Rockcod', 'common', 'crustacean', 'bloody', 2, ['kelp-forest', 'coral-reef', 'abyss-trench'], 1.8, 6.4, 38, 66, 0.85, 'dive', 'grouper', '#b36b43', '#e8c499', '#693b25', '#f0b86e', 'mottled', 1.0),
  sp('dusk-lanternfish', 'Dusk Lanternfish', 'common', 'glowing', 'ink', 3, ['abyss-trench', 'kelp-forest'], 0.5, 2.1, 36, 52, 0.74, 'dart', 'lantern', '#2d4e6e', '#5fa4b8', '#7be8db', '#a2fff2', 'biolum', 0.84),
  // Uncommon (6)
  sp('amber-mackerel', 'Amber Mackerel', 'uncommon', 'oily', 'bloody', 1, ['harbor', 'coral-reef', 'river-mouth'], 2.2, 7.8, 58, 74, 0.96, 'dart', 'tuna', '#2f6d82', '#e9ebd8', '#ddb049', '#1a3f50', 'waves', 1.02),
  sp('crimson-snapper', 'Crimson Snapper', 'uncommon', 'bloody', 'crustacean', 2, ['coral-reef', 'mangrove', 'river-mouth'], 2.8, 9.6, 66, 80, 1.04, 'thrash', 'bass', '#cf5040', '#f5ccb8', '#e4a752', '#8d241c', 'spots', 1.04),
  sp('brass-garibaldi', 'Brass Garibaldi', 'uncommon', 'herbal', 'sweet', 1, ['kelp-forest', 'coral-reef'], 1.6, 5.5, 62, 72, 0.92, 'steady', 'disc', '#de7c32', '#f7c16c', '#b84f1d', '#fae09a', 'chevron', 0.96),
  sp('banded-drum', 'Banded Drum', 'uncommon', 'briny', 'crustacean', 2, ['mangrove', 'harbor', 'river-mouth'], 3.4, 12.2, 72, 84, 1.06, 'dive', 'grouper', '#9f967c', '#ece4cc', '#6f654e', '#2d3538', 'bars', 1.08),
  sp('violet-cuttlehunter', 'Ink Pomfret', 'uncommon', 'ink', 'oily', 3, ['kelp-forest', 'abyss-trench', 'coral-reef'], 2.5, 8.8, 78, 82, 1.08, 'dive', 'disc', '#584a7a', '#c9bddb', '#9881d1', '#e2c574', 'chevron', 1.02),
  sp('jade-barracuda', 'Jade Barracuda', 'uncommon', 'bloody', 'oily', 0, ['coral-reef', 'river-mouth', 'kelp-forest'], 3.6, 13.5, 82, 86, 1.15, 'dart', 'pike', '#487a78', '#dceae5', '#c9aa5b', '#1f4246', 'bars', 1.14),
  // Rare (5)
  sp('gilded-seadragon', 'Gilded Seadragon', 'rare', 'herbal', 'glowing', 2, ['kelp-forest', 'coral-reef'], 1.2, 3.9, 145, 92, 1.18, 'dart', 'dragon', '#cfa042', '#f5dc8e', '#5ea878', '#d9573b', 'spots', 1.08),
  sp('coral-manta-ray', 'Charted Eagle Ray', 'rare', 'crustacean', 'briny', 3, ['coral-reef', 'mangrove', 'abyss-trench'], 12.0, 34.0, 165, 108, 1.28, 'dive', 'ray', '#244b61', '#e4dec9', '#3f768e', '#e8c474', 'spots', 1.22),
  sp('abyssal-angler', 'Lantern Angler', 'rare', 'glowing', 'bloody', 4, ['abyss-trench', 'kelp-forest'], 4.5, 14.8, 180, 104, 1.32, 'thrash', 'angler', '#2d2438', '#574666', '#c94c3d', '#8df7eb', 'biolum', 1.12),
  sp('royal-opah', 'Royal Moonfish', 'rare', 'ink', 'oily', 3, ['abyss-trench', 'kelp-forest', 'river-mouth'], 16.0, 42.0, 195, 114, 1.35, 'steady', 'moonfish', '#3c6e85', '#e88b70', '#d94836', '#f6ebd2', 'spots', 1.2),
  sp('coelacanth-relic', 'Relic Coelacanth', 'rare', 'ink', 'glowing', 4, ['abyss-trench'], 22.0, 58.0, 230, 120, 1.4, 'dive', 'coelacanth', '#1f4966', '#82a7ba', '#c49d52', '#d7f2f2', 'spots', 1.24),
  // Legendary (3) — Require Plume Crossing Lane + Specific Tide + Preferred Scent
  sp('golden-koi', 'Golden Koi', 'legendary', 'sweet', null, 1, ['river-mouth'], 8.5, 21.4, 440, 132, 1.44, 'thrash', 'koi', '#e6a832', '#fff1c1', '#f5d27a', '#d4452e', 'koi-calico', 1.28, { requiredTide: 'flood', calloutLabel: 'Golden Koi lane' }),
  sp('sovereign-sunfish', 'Sovereign Sunfish', 'legendary', 'oily', null, 2, ['coral-reef'], 48.0, 124.0, 520, 146, 1.52, 'dive', 'sunfish', '#2d687d', '#e8d8b5', '#d89f3c', '#f2ca6b', 'sun-rays', 1.32, { requiredTide: 'ebb', calloutLabel: 'Sovereign Sunfish lane' }),
  sp('abyssal-oarfish', 'Abyssal Oarfish', 'legendary', 'glowing', null, 4, ['abyss-trench'], 62.0, 168.0, 640, 158, 1.62, 'dart', 'oarfish', '#c8dce3', '#f4fafc', '#d94432', '#78f5e8', 'biolum', 1.38, { requiredTide: 'rip', calloutLabel: 'Abyssal Oarfish lane' }),
];

export function getSpotById(id) { return SPOTS.find((s) => s.id === id) || SPOTS[0]; }
export function getBaitById(id) { return BAITS.find((b) => b.id === id) || BAITS[0]; }
export function getSpeciesById(id) { return SPECIES.find((s) => s.id === id) || SPECIES[0]; }
export function getSpotSpecies(spotId) { return SPECIES.filter((s) => s.spots.includes(spotId)); }
export function getUpgradeTier(category, tier) { return (UPGRADES[category] || []).find((u) => u.tier === tier) || UPGRADES[category][0]; }
