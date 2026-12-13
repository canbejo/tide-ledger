// Journal, Economy, Upgrades & Local Persistence for TIDE LEDGER.
// Safe in headless Node (skips localStorage when unavailable or in ?shot= mode).

import { RARITY_INFO, SPECIES, UPGRADES, getUpgradeTier } from './fish-catalog.js';

const STORAGE_KEY = 'tide-ledger-save-v1';

export function createLedgerState() {
  return {
    coins: 90,
    score: 0,
    bestScore: 0,
    totalCaught: 0,
    totalWeight: 0,
    lineBreaks: 0,
    trophiesKept: 0,
    upgrades: {
      rod: 1,
      line: 1,
      lure: 1,
    },
    entries: {}, // speciesId -> { count, bestWeight, keptCount, firstSpot }
  };
}

export function countUniqueCaught(ledger) {
  let count = 0;
  for (const sp of SPECIES) {
    if (ledger.entries[sp.id] && ledger.entries[sp.id].count > 0) count += 1;
  }
  return count;
}

export function countLegendariesCaught(ledger) {
  let count = 0;
  for (const sp of SPECIES) {
    if (sp.rarity === 'legendary' && ledger.entries[sp.id] && ledger.entries[sp.id].count > 0) {
      count += 1;
    }
  }
  return count;
}

export function calculateCatchRewards(species, weight) {
  const ratio = (weight - species.minWeight) / Math.max(0.1, species.maxWeight - species.minWeight);
  const weightMult = 0.85 + Math.max(0, Math.min(1, ratio)) * 0.55;
  const sellCoins = Math.round(species.value * weightMult);
  const rarityInfo = RARITY_INFO[species.rarity] || RARITY_INFO.common;
  const baseScore = Math.round(species.value * rarityInfo.scoreMult * weightMult);
  const keepBonusScore = Math.round(baseScore * 0.65);
  return { sellCoins, baseScore, keepBonusScore };
}

/**
 * Records a catch into the species journal and computes flags (isNewSpecies, isRecordWeight).
 */
export function prepareCatchRecord(ledger, species, weight, spotId) {
  const existing = ledger.entries[species.id];
  const isNewSpecies = !existing || existing.count === 0;
  const isRecordWeight = !existing || weight > existing.bestWeight;
  const rewards = calculateCatchRewards(species, weight);

  if (!existing) {
    ledger.entries[species.id] = {
      count: 1,
      bestWeight: weight,
      keptCount: 0,
      firstSpot: spotId,
    };
  } else {
    existing.count += 1;
    if (weight > existing.bestWeight) existing.bestWeight = weight;
  }

  ledger.totalCaught += 1;
  ledger.totalWeight = Math.round((ledger.totalWeight + weight) * 100) / 100;
  ledger.score += rewards.baseScore + (isNewSpecies ? 150 : 0);
  if (ledger.score > ledger.bestScore) ledger.bestScore = ledger.score;

  return {
    species,
    weight,
    spotId,
    isNewSpecies,
    isRecordWeight,
    sellCoins: rewards.sellCoins,
    baseScore: rewards.baseScore,
    keepBonusScore: rewards.keepBonusScore,
    resolved: false,
  };
}

export function resolveCatchChoice(ledger, catchRecord, action) {
  if (!catchRecord || catchRecord.resolved) return;
  catchRecord.resolved = true;
  if (action === 'sell') {
    ledger.coins += catchRecord.sellCoins;
  } else {
    ledger.trophiesKept += 1;
    ledger.score += catchRecord.keepBonusScore;
    if (ledger.score > ledger.bestScore) ledger.bestScore = ledger.score;
    const entry = ledger.entries[catchRecord.species.id];
    if (entry) entry.keptCount += 1;
  }
}

export function getNextUpgrade(ledger, category) {
  const curTier = ledger.upgrades[category] || 1;
  const list = UPGRADES[category] || [];
  return list.find((u) => u.tier === curTier + 1) || null;
}

export function buyUpgrade(ledger, category) {
  const next = getNextUpgrade(ledger, category);
  if (!next) return { ok: false, reason: 'MAX TIER' };
  if (ledger.coins < next.cost) return { ok: false, reason: 'NEED COINS' };
  ledger.coins -= next.cost;
  ledger.upgrades[category] = next.tier;
  return { ok: true, tier: next.tier, item: next };
}

export function getEquippedSummary(ledger) {
  return {
    rod: getUpgradeTier('rod', ledger.upgrades.rod),
    line: getUpgradeTier('line', ledger.upgrades.line),
    lure: getUpgradeTier('lure', ledger.upgrades.lure),
  };
}

export function saveLedger(ledger, disabled = false) {
  if (disabled) return;
  try {
    if (typeof globalThis.localStorage === 'undefined') return;
    globalThis.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      coins: ledger.coins,
      score: ledger.score,
      bestScore: ledger.bestScore,
      totalCaught: ledger.totalCaught,
      totalWeight: ledger.totalWeight,
      lineBreaks: ledger.lineBreaks,
      trophiesKept: ledger.trophiesKept,
      upgrades: ledger.upgrades,
      entries: ledger.entries,
    }));
  } catch {
    // Ignore storage quota or private mode failures
  }
}

export function loadLedger(disabled = false) {
  const fresh = createLedgerState();
  if (disabled) return fresh;
  try {
    if (typeof globalThis.localStorage === 'undefined') return fresh;
    const raw = globalThis.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fresh;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return fresh;
    return {
      ...fresh,
      coins: Number.isFinite(parsed.coins) ? parsed.coins : fresh.coins,
      score: Number.isFinite(parsed.score) ? parsed.score : 0,
      bestScore: Number.isFinite(parsed.bestScore) ? parsed.bestScore : 0,
      totalCaught: Number.isFinite(parsed.totalCaught) ? parsed.totalCaught : 0,
      totalWeight: Number.isFinite(parsed.totalWeight) ? parsed.totalWeight : 0,
      lineBreaks: Number.isFinite(parsed.lineBreaks) ? parsed.lineBreaks : 0,
      trophiesKept: Number.isFinite(parsed.trophiesKept) ? parsed.trophiesKept : 0,
      upgrades: {
        rod: Math.max(1, Math.min(3, parsed.upgrades?.rod || 1)),
        line: Math.max(1, Math.min(3, parsed.upgrades?.line || 1)),
        lure: Math.max(1, Math.min(3, parsed.upgrades?.lure || 1)),
      },
      entries: parsed.entries && typeof parsed.entries === 'object' ? parsed.entries : {},
    };
  } catch {
    return fresh;
  }
}
