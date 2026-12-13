// Deterministic ?shot= Preset Builder for TIDE LEDGER.
// Supports ?shot=play|cast|journal|start&seed=7 for crisp, rich, reproducible renders.

import { SPECIES, WORLD_LAYOUT, getBaitById, getSpeciesById, getSpotById } from './fish-catalog.js';
import { createCastState, updateAimPreview } from './cast-engine.js';
import { createLedgerState } from './journal.js';
import { createFightState } from './reel-fight.js';
import { createRng } from './rng.js';
import { buildPlumeGeometry, detectPlumeCallout, findAttractedSpecies, yForLaneCenter } from './scent-plume.js';
import { createTideState } from './tide-system.js';

/**
 * Builds a rich, realistic mid-expedition ledger with 17/24 species caught,
 * 2/3 legendaries recorded, non-trivial coins, upgrades, and realistic weights.
 */
function buildMidExpeditionLedger(rng) {
  const ledger = createLedgerState();
  ledger.coins = 465;
  ledger.score = 6420;
  ledger.bestScore = 6420;
  ledger.upgrades = { rod: 2, line: 2, lure: 2 };
  ledger.lineBreaks = 2;
  ledger.trophiesKept = 6;

  // Pick 17 distinct species: all 10 common, 4 uncommon, 2 rare, 1 legendary (or 2 legendaries for journal)
  const caughtIds = [
    'silver-mullet',
    'harbor-bream',
    'pilchard-sardine',
    'mud-flounder',
    'mangrove-jack',
    'kelp-greenling',
    'reef-chromis',
    'estuary-perch',
    'copper-rockcod',
    'dusk-lanternfish',
    'amber-mackerel',
    'crimson-snapper',
    'brass-garibaldi',
    'banded-drum',
    'gilded-seadragon',
    'coral-manta-ray',
    'sovereign-sunfish',
  ];

  let totalWeight = 0;
  let totalCaught = 0;
  for (const id of caughtIds) {
    const sp = getSpeciesById(id);
    const count = sp.rarity === 'legendary' ? 1 : sp.rarity === 'rare' ? rng.int(1, 2) : rng.int(2, 6);
    const bestWeight = Math.round((sp.minWeight + (sp.maxWeight - sp.minWeight) * rng.range(0.55, 0.92)) * 100) / 100;
    ledger.entries[id] = {
      count,
      bestWeight,
      keptCount: sp.rarity === 'legendary' || sp.rarity === 'rare' ? 1 : 0,
      firstSpot: sp.spots[0],
    };
    totalWeight += bestWeight * count * 0.72;
    totalCaught += count;
  }

  ledger.totalCaught = totalCaught;
  ledger.totalWeight = Math.round(totalWeight * 10) / 10;
  return ledger;
}

export function buildShotState(shotName, seed = 7) {
  const rng = createRng(seed);
  const ledger = buildMidExpeditionLedger(rng);

  if (shotName === 'start') {
    const spot = getSpotById('river-mouth');
    const tide = createTideState(0, 3);
    const cast = createCastState(spot);
    return {
      screen: 'start',
      spotId: spot.id,
      baitId: 'sweet',
      tide,
      cast,
      fight: null,
      ledger,
      lastCatch: null,
      showHelp: false,
      muted: false,
      time: 4.2,
      toast: null,
      shotMode: true,
    };
  }

  if (shotName === 'journal') {
    // Include Golden Koi as 17th caught species in journal view too so 2 legendaries shine!
    const koi = getSpeciesById('golden-koi');
    delete ledger.entries['dusk-lanternfish'];
    ledger.entries['golden-koi'] = {
      count: 1,
      bestWeight: 18.42,
      keptCount: 1,
      firstSpot: 'river-mouth',
    };
    ledger.score = 8140;
    ledger.bestScore = 8140;

    const spot = getSpotById('river-mouth');
    const tide = createTideState(0, 4);
    const cast = createCastState(spot);
    return {
      screen: 'journal',
      spotId: spot.id,
      baitId: 'sweet',
      tide,
      cast,
      fight: null,
      ledger,
      lastCatch: null,
      showHelp: false,
      muted: false,
      time: 5.0,
      toast: null,
      shotMode: true,
    };
  }

  if (shotName === 'cast') {
    // Charted Reef during EBB tide: Pilchard Oil aimed at Surface bends down across Shallows & Midwater
    // attracting Sovereign Sunfish (silhouette!) + Amber Mackerel + Jade Barracuda + Brass Pilchard!
    const spot = getSpotById('coral-reef');
    const bait = getBaitById('oily');
    const tide = createTideState(2, 3); // Ebb Tide
    tide.castsInPhase = 1;
    tide.totalCasts = 19;
    tide.clockAngle = 0.78;

    // Make Sovereign Sunfish uncaught in the Cast preview so its silhouette pops cleanly in the ledger!
    delete ledger.entries['sovereign-sunfish'];
    ledger.entries['golden-koi'] = { count: 1, bestWeight: 18.42, keptCount: 1, firstSpot: 'river-mouth' };

    const cast = createCastState(spot);
    cast.castPower = 0.34;
    cast.targetLane = 1; // Shallows -> Ebb carries OILY plume down into Midwater (Sovereign Sunfish lane)!
    updateAimPreview(cast, tide, spot, bait, ledger.upgrades.lure, 3.1);

    // Populate clean, non-overlapping ambient reef silhouettes
    cast.ambientFish = [
      { uid: 1, species: getSpeciesById('sovereign-sunfish'), x: 755, y: yForLaneCenter(2) + 12, baseY: yForLaneCenter(2), vx: -26, vy: 0, facing: -1, state: 'patrol', plumeT: 0.9, phase: 1.1, interest: 1.4 },
      { uid: 2, species: getSpeciesById('amber-mackerel'), x: 255, y: yForLaneCenter(1) + 14, baseY: yForLaneCenter(1), vx: 36, vy: 0, facing: 1, state: 'patrol', plumeT: 0.6, phase: 2.3, interest: 1.2 },
      { uid: 3, species: getSpeciesById('crimson-snapper'), x: 878, y: yForLaneCenter(2) + 28, baseY: yForLaneCenter(2), vx: -30, vy: 0, facing: -1, state: 'patrol', plumeT: 0.85, phase: 0.7, interest: 1.0 },
      { uid: 4, species: getSpeciesById('jade-barracuda'), x: 560, y: yForLaneCenter(0) + 6, baseY: yForLaneCenter(0), vx: -32, vy: 0, facing: -1, state: 'patrol', plumeT: 0.5, phase: 3.1, interest: 1.0 },
      { uid: 5, species: getSpeciesById('coral-manta-ray'), x: 420, y: yForLaneCenter(3) + 8, baseY: yForLaneCenter(3), vx: 24, vy: 0, facing: 1, state: 'patrol', plumeT: 0.5, phase: 4.0, interest: 1.0 },
    ];

    return {
      screen: 'cast',
      spotId: spot.id,
      baitId: bait.id,
      tide,
      cast,
      fight: null,
      ledger,
      lastCatch: null,
      showHelp: false,
      muted: false,
      time: 3.1,
      toast: null,
      shotMode: true,
    };
  }

  // Default: 'play' (1-play.jpg COVER SHOT)
  // Estuary Mouth, Flood Tide rising UP-LANE, Honey Paste (SWEET) cast in Midwater
  // curving UP into Shallows -> "PLUME REACHED: Golden Koi lane", Golden Koi hooked mid-fight
  // with tension squarely inside the Emerald Green zone!
  const spot = getSpotById('river-mouth');
  const bait = getBaitById('sweet');
  const tide = createTideState(0, 3); // Flood Tide
  tide.castsInPhase = 1;
  tide.totalCasts = 22;
  tide.clockAngle = 0.28;

  const cast = createCastState(spot);
  cast.castPower = 0.42;
  cast.targetLane = 2; // Midwater -> plume curves up into Shallows!
  cast.targetX = 368;
  cast.targetY = yForLaneCenter(2) + 8;
  cast.hookX = cast.targetX;
  cast.hookY = cast.targetY;
  cast.castProgress = 1;
  cast.sinkProgress = 1;
  cast.plumeGrowth = 1;

  const plume = buildPlumeGeometry({
    originX: cast.hookX,
    originY: cast.hookY,
    tideState: tide,
    spot,
    bait,
    lureTier: ledger.upgrades.lure,
    growth: 1.0,
    time: 2.6,
  });
  cast.plume = plume;
  cast.attractedMatches = findAttractedSpecies(plume, spot, tide);
  cast.callout = detectPlumeCallout(plume, spot, tide);

  const goldenKoi = getSpeciesById('golden-koi');
  const fight = createFightState({
    species: goldenKoi,
    startX: 500,
    startY: yForLaneCenter(1) + 6,
    rodTier: ledger.upgrades.rod,
    lineTier: ledger.upgrades.line,
    strikeQuality: 'perfect',
    rng,
  });
  fight.fishX = 486;
  fight.fishY = yForLaneCenter(1) + 8;
  fight.facing = 1;
  fight.tension = 0.54; // Dead center of Emerald Green zone!
  fight.lineHeat = 0.14;
  fight.stamina = goldenKoi.stamina * 0.54;
  fight.distance = 44;
  fight.surgeState = 'steady';
  fight.statusText = 'HOLDING IN GREEN ZONE — REELING!';
  fight.tailPhase = 1.9;

  // Ambient fish including one actively trailing the visible dotted scent plume
  cast.ambientFish = [
    { uid: 1, species: getSpeciesById('estuary-perch'), x: 758, y: yForLaneCenter(1) + 8, baseY: yForLaneCenter(1), vx: -36, vy: 0, facing: -1, state: 'following', plumeT: 0.86, phase: 2.0, interest: 1.6 },
    { uid: 2, species: getSpeciesById('silver-mullet'), x: 642, y: yForLaneCenter(0) + 14, baseY: yForLaneCenter(0), vx: -32, vy: 0, facing: -1, state: 'patrol', plumeT: 0.8, phase: 0.9, interest: 1.0 },
    { uid: 3, species: getSpeciesById('mud-flounder'), x: 264, y: yForLaneCenter(2) + 28, baseY: yForLaneCenter(2), vx: 22, vy: 0, facing: 1, state: 'patrol', plumeT: 0.4, phase: 4.2, interest: 1.0 },
    { uid: 4, species: getSpeciesById('banded-drum'), x: 856, y: yForLaneCenter(2) + 18, baseY: yForLaneCenter(2), vx: -28, vy: 0, facing: -1, state: 'patrol', plumeT: 0.9, phase: 1.4, interest: 1.0 },
    { uid: 5, species: getSpeciesById('royal-opah'), x: 688, y: yForLaneCenter(3) + 12, baseY: yForLaneCenter(3), vx: -22, vy: 0, facing: -1, state: 'patrol', plumeT: 0.9, phase: 3.6, interest: 1.0 },
  ];

  return {
    screen: 'fight',
    spotId: spot.id,
    baitId: bait.id,
    tide,
    cast,
    fight,
    ledger,
    lastCatch: null,
    showHelp: false,
    muted: false,
    time: 2.6,
    toast: null,
    shotMode: true,
  };
}
