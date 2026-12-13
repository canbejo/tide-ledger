// Scent Plume Engine for TIDE LEDGER.
// Computes the visible dotted scent trail emitted from the hook, curved by the tide current
// across depth lanes, detects crossed lanes and fires rare/legendary lane callouts.

import { DEPTH_LANES, SPECIES, WORLD_LAYOUT, getUpgradeTier } from './fish-catalog.js';
import { computeCurrentVector } from './tide-system.js';

export function laneIndexForY(y) {
  const rel = y - WORLD_LAYOUT.waterY;
  const idx = Math.floor(rel / WORLD_LAYOUT.laneHeight);
  return Math.max(0, Math.min(DEPTH_LANES.length - 1, idx));
}

export function yForLaneCenter(laneIdx) {
  const clamped = Math.max(0, Math.min(DEPTH_LANES.length - 1, laneIdx));
  return DEPTH_LANES[clamped].yCenter;
}

/**
 * Generates the scent plume spine (array of points with width & lane index) from a hook origin.
 * growth in [0, 1] represents how far the plume has drifted so far.
 */
export function buildPlumeGeometry({
  originX,
  originY,
  tideState,
  spot,
  bait,
  lureTier = 1,
  growth = 1,
  time = 0,
}) {
  const lure = getUpgradeTier('lure', lureTier);
  const vec = computeCurrentVector(tideState, spot, bait);
  const totalLen = 290 * (bait ? bait.plumeLength : 1) * lure.plumeScale * Math.max(0.15, growth);
  const steps = 22;
  const points = [];
  const lanesTouched = new Set();

  const maxY = WORLD_LAYOUT.waterY + (spot.maxLane + 1) * WORLD_LAYOUT.laneHeight - 16;
  const minY = WORLD_LAYOUT.waterY + 22;
  const maxX = WORLD_LAYOUT.waterRight - 22;

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    // Curve gently accelerates into the tide current
    const curveT = Math.pow(t, 1.18);
    const wave = Math.sin(t * 7.5 - time * 2.6) * (6 + t * 10);
    const x = Math.min(maxX, originX + vec.vx * totalLen * t * 0.92);
    const rawY = originY + vec.vy * (118 * lure.plumeScale) * curveT + wave * 0.45;
    const y = Math.max(minY, Math.min(maxY, rawY));
    const lane = laneIndexForY(y);
    lanesTouched.add(lane);
    const radius = 14 + t * 34 * lure.plumeScale;
    points.push({ x, y, t, lane, radius });
  }

  return {
    originX,
    originY,
    points,
    lanes: [...lanesTouched].sort((a, b) => a - b),
    vector: vec,
    bait,
  };
}

/**
 * Finds all species in the current spot that are attracted by this plume's lanes, scent, and tide.
 */
export function findAttractedSpecies(plume, spot, tideState) {
  const tidePhaseId = tideState ? tideState.phaseIndex : 0;
  const phaseId = plume.vector.phase.id;
  const baitId = plume.bait.id;
  const laneSet = new Set(plume.lanes);

  const matches = [];
  for (const sp of SPECIES) {
    if (!sp.spots.includes(spot.id)) continue;
    if (!laneSet.has(sp.lane)) continue;

    // Legendaries strictly require their exact scent AND required tide phase AND lane crossed
    if (sp.rarity === 'legendary') {
      if (sp.scent === baitId && sp.requiredTide === phaseId) {
        matches.push({ species: sp, affinity: 2.4, primary: true, legendaryActive: true });
      }
      continue;
    }

    if (sp.scent === baitId) {
      matches.push({ species: sp, affinity: 1.6, primary: true, legendaryActive: false });
    } else if (sp.altScent === baitId) {
      matches.push({ species: sp, affinity: 0.72, primary: false, legendaryActive: false });
    }
  }

  // Sort rarest & highest affinity first for UI display
  const rank = { legendary: 4, rare: 3, uncommon: 2, common: 1 };
  matches.sort((a, b) => rank[b.species.rarity] - rank[a.species.rarity] || b.affinity - a.affinity);
  return matches;
}

/**
 * Checks whether the plume has crossed a rare or legendary species' lane and returns a callout object.
 */
export function detectPlumeCallout(plume, spot, tideState) {
  const matches = findAttractedSpecies(plume, spot, tideState);
  const top = matches.find((m) => m.species.rarity === 'legendary') || matches.find((m) => m.species.rarity === 'rare');
  if (!top) return null;

  const targetLane = top.species.lane;
  // Find the point on the plume spine inside that lane for anchoring the callout pointer
  const anchor = plume.points.find((p) => p.lane === targetLane && p.t > 0.25) || plume.points[plume.points.length - 1];
  const label = top.species.calloutLabel || `${top.species.name} lane`;

  return {
    species: top.species,
    text: `PLUME REACHED: ${label}`,
    subtext: top.species.rarity === 'legendary'
      ? `${plume.vector.phase.shortName} TIDE MATCH • LEGENDARY ACTIVE`
      : `${DEPTH_LANES[targetLane].name} LANE • RARE SCENT MATCH`,
    anchorX: anchor.x,
    anchorY: anchor.y,
    lane: targetLane,
    isLegendary: top.species.rarity === 'legendary',
  };
}

/**
 * Evaluates a point along the plume spine from tail (t=1) back to hook (t=0) for fish steering.
 */
export function samplePlumePoint(plume, t) {
  const pts = plume.points;
  if (!pts || pts.length === 0) return { x: plume.originX, y: plume.originY };
  const clamped = Math.max(0, Math.min(1, t));
  const scaled = clamped * (pts.length - 1);
  const idx = Math.floor(scaled);
  const nextIdx = Math.min(pts.length - 1, idx + 1);
  const frac = scaled - idx;
  const a = pts[idx];
  const b = pts[nextIdx];
  return {
    x: a.x + (b.x - a.x) * frac,
    y: a.y + (b.y - a.y) * frac,
  };
}
