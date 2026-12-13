// Cast Engine for TIDE LEDGER:
// Handles cast aiming (distance + depth lane), hook arc & sink physics,
// ambient fish spawning/steering along scent plumes, and the bite strike timing bar.

import { DEPTH_LANES, WORLD_LAYOUT, getSpotSpecies, getUpgradeTier } from './fish-catalog.js';
import { buildPlumeGeometry, detectPlumeCallout, findAttractedSpecies, samplePlumePoint, yForLaneCenter } from './scent-plume.js';

export function createCastState(spot) {
  return {
    castPower: 0.48,
    targetLane: Math.min(1, spot.maxLane),
    hookX: WORLD_LAYOUT.rodTipX,
    hookY: WORLD_LAYOUT.rodTipY,
    targetX: 430,
    targetY: yForLaneCenter(Math.min(1, spot.maxLane)),
    castProgress: 0,
    sinkProgress: 0,
    plumeGrowth: 0,
    driftElapsed: 0,
    plume: null,
    callout: null,
    ambientFish: [],
    attractedMatches: [],
    biteFish: null,
    strikeCursor: 0.1,
    strikeDir: 1,
    strikeSweetMin: 0.36,
    strikeSweetMax: 0.64,
    strikeElapsed: 0,
    strikeDuration: 2.8,
  };
}

export function computeTargetCoords(castPower, targetLane, spot) {
  const clampedPower = Math.max(0.2, Math.min(0.92, castPower));
  const clampedLane = Math.max(0, Math.min(spot.maxLane, targetLane));
  const minX = WORLD_LAYOUT.waterLeft + 150;
  const maxX = WORLD_LAYOUT.waterRight - 280;
  return {
    x: minX + (maxX - minX) * clampedPower,
    y: yForLaneCenter(clampedLane),
    lane: clampedLane,
  };
}

export function spawnAmbientFish(spot, tideState, rng, lureTier = 1) {
  const pool = getSpotSpecies(spot.id);
  const tidePhaseId = tideState.phaseIndex;
  const list = [];
  const count = 8;
  const lure = getUpgradeTier('lure', lureTier);

  // Filter eligible ambient species (include legendary only when its required tide matches)
  const eligible = pool.filter((sp) => {
    if (sp.rarity === 'legendary') return sp.requiredTide === tidePhaseIdToId(tidePhaseId);
    return true;
  });

  // Always include one legendary silhouette patrolling its lane if active in this spot & tide
  const activeLegendary = eligible.find((sp) => sp.rarity === 'legendary');
  if (activeLegendary) {
    list.push(makeAmbientEntity(activeLegendary, rng, 0, true));
  }

  // Always include one rare if present in this spot
  const rares = eligible.filter((sp) => sp.rarity === 'rare');
  if (rares.length > 0 && rng.next() < 0.72 * lure.rareBoost) {
    list.push(makeAmbientEntity(rng.pick(rares), rng, list.length, false));
  }

  const nonLegend = eligible.filter((sp) => sp.rarity !== 'legendary');
  while (list.length < count && nonLegend.length > 0) {
    const picked = rng.weighted(nonLegend, (sp) => {
      if (sp.rarity === 'rare') return 0.9 * lure.rareBoost;
      if (sp.rarity === 'uncommon') return 1.8;
      return 3.0;
    });
    list.push(makeAmbientEntity(picked, rng, list.length, false));
  }

  return list;
}

function tidePhaseIdToId(phaseIndex) {
  return ['flood', 'slack', 'ebb', 'rip'][phaseIndex % 4];
}

function makeAmbientEntity(species, rng, index, isLegendary) {
  const laneY = yForLaneCenter(species.lane);
  const facing = rng.next() < 0.55 ? -1 : 1;
  return {
    uid: index + 1,
    species,
    x: rng.range(WORLD_LAYOUT.waterLeft + 210, WORLD_LAYOUT.waterRight - 55),
    y: laneY + rng.range(-24, 24),
    baseY: laneY,
    vx: facing * rng.range(24, 48),
    vy: 0,
    facing,
    state: 'patrol', // 'patrol' | 'following' | 'striking'
    plumeT: 1.0,
    phase: rng.range(0, Math.PI * 2),
    interest: isLegendary ? 1.35 : 1.0,
  };
}

/**
 * Updates live aim preview plume & attracted species list while in 'cast' phase.
 */
export function updateAimPreview(castState, tideState, spot, bait, lureTier, time) {
  const target = computeTargetCoords(castState.castPower, castState.targetLane, spot);
  castState.targetX = target.x;
  castState.targetY = target.y;
  castState.targetLane = target.lane;

  const previewPlume = buildPlumeGeometry({
    originX: target.x,
    originY: target.y,
    tideState,
    spot,
    bait,
    lureTier,
    growth: 1.0,
    time,
  });
  castState.plume = previewPlume;
  castState.attractedMatches = findAttractedSpecies(previewPlume, spot, tideState);
  castState.callout = detectPlumeCallout(previewPlume, spot, tideState);
}

/**
 * Begins a cast from the angler's rod tip toward the aimed target coordinates.
 */
export function beginCast(castState, spot, tideState, rng, lureTier) {
  const target = computeTargetCoords(castState.castPower, castState.targetLane, spot);
  castState.targetX = target.x;
  castState.targetY = target.y;
  castState.targetLane = target.lane;
  castState.hookX = WORLD_LAYOUT.rodTipX;
  castState.hookY = WORLD_LAYOUT.rodTipY;
  castState.castProgress = 0;
  castState.sinkProgress = 0;
  castState.plumeGrowth = 0;
  castState.driftElapsed = 0;
  castState.biteFish = null;
  castState.callout = null;

  if (castState.ambientFish.length === 0) {
    castState.ambientFish = spawnAmbientFish(spot, tideState, rng, lureTier);
  }
}

/**
 * Advances cast flight, sinking, plume drift, and fish attraction.
 * Returns events: { splash, calloutFired, bite }
 */
export function stepDrift(castState, dt, { tideState, spot, bait, lureTier, rodTier, time, rng }) {
  const events = { splash: false, calloutFired: false, bite: false };

  // 1. Cast flight arc to water surface
  if (castState.castProgress < 1) {
    castState.castProgress = Math.min(1, castState.castProgress + dt * 2.5);
    const p = castState.castProgress;
    castState.hookX = WORLD_LAYOUT.rodTipX + (castState.targetX - WORLD_LAYOUT.rodTipX) * p;
    const arcLift = Math.sin(p * Math.PI) * 92;
    castState.hookY = WORLD_LAYOUT.rodTipY + (WORLD_LAYOUT.waterY - WORLD_LAYOUT.rodTipY) * p - arcLift;
    if (castState.castProgress >= 1) {
      events.splash = true;
    }
    return events;
  }

  // 2. Sink down to aimed depth lane
  if (castState.sinkProgress < 1) {
    const sinkRate = 1.7 + castState.targetLane * 0.15;
    castState.sinkProgress = Math.min(1, castState.sinkProgress + dt * sinkRate);
    const p = castState.sinkProgress;
    castState.hookX = castState.targetX + Math.sin(p * Math.PI * 2) * 5;
    castState.hookY = WORLD_LAYOUT.waterY + (castState.targetY - WORLD_LAYOUT.waterY) * p;
    return events;
  }

  // 3. Scent plume expands & curves across depth lanes with tide
  castState.driftElapsed += dt;
  castState.plumeGrowth = Math.min(1, castState.plumeGrowth + dt * 0.62);
  castState.hookX = castState.targetX + Math.sin(time * 2.1) * 3;
  castState.hookY = castState.targetY + Math.cos(time * 1.7) * 3;

  const prevCallout = castState.callout;
  const plume = buildPlumeGeometry({
    originX: castState.hookX,
    originY: castState.hookY,
    tideState,
    spot,
    bait,
    lureTier,
    growth: castState.plumeGrowth,
    time,
  });
  castState.plume = plume;
  castState.attractedMatches = findAttractedSpecies(plume, spot, tideState);

  const callout = castState.plumeGrowth > 0.45 ? detectPlumeCallout(plume, spot, tideState) : null;
  if (callout && !prevCallout) {
    events.calloutFired = true;
  }
  castState.callout = callout;

  const matchById = new Map(castState.attractedMatches.map((m) => [m.species.id, m]));
  const lure = getUpgradeTier('lure', lureTier);

  // Ensure an attracted species exists in ambient fish if matches are present and none is following yet
  if (castState.plumeGrowth > 0.55 && castState.attractedMatches.length > 0) {
    const hasMatchEntity = castState.ambientFish.some((f) => matchById.has(f.species.id));
    if (!hasMatchEntity) {
      const chosen = rng.weighted(castState.attractedMatches, (m) => {
        if (m.species.rarity === 'legendary') return 2.8 * lure.rareBoost;
        if (m.species.rarity === 'rare') return 2.1 * lure.rareBoost;
        if (m.species.rarity === 'uncommon') return 1.6;
        return 1.2;
      });
      const tailPt = samplePlumePoint(plume, 0.96);
      castState.ambientFish.push({
        uid: 900 + castState.ambientFish.length,
        species: chosen.species,
        x: Math.min(WORLD_LAYOUT.waterRight - 32, tailPt.x + 40),
        y: yForLaneCenter(chosen.species.lane),
        baseY: yForLaneCenter(chosen.species.lane),
        vx: -42,
        vy: 0,
        facing: -1,
        state: 'following',
        plumeT: 0.96,
        phase: rng.range(0, 6.28),
        interest: chosen.affinity,
      });
    }
  }

  // Update ambient fish movement & plume following
  let candidateFollowers = 0;
  for (const f of castState.ambientFish) {
    if (f.state === 'following') candidateFollowers += 1;
  }

  for (const fish of castState.ambientFish) {
    fish.phase += dt * 3.8;
    const match = matchById.get(fish.species.id);

    if (fish.state === 'patrol') {
      fish.x += fish.vx * dt;
      fish.y = fish.baseY + Math.sin(fish.phase) * 9;
      if (fish.x < WORLD_LAYOUT.waterLeft + 60) {
        fish.x = WORLD_LAYOUT.waterLeft + 60;
        fish.vx = Math.abs(fish.vx);
        fish.facing = 1;
      } else if (fish.x > WORLD_LAYOUT.waterRight - 46) {
        fish.x = WORLD_LAYOUT.waterRight - 46;
        fish.vx = -Math.abs(fish.vx);
        fish.facing = -1;
      }

      // Detect scent plume overlap & turn to swim along plume toward hook
      if (match && castState.plumeGrowth > 0.35 && candidateFollowers < 3) {
        let bestDist = Infinity;
        let bestT = 0.9;
        for (const pt of plume.points) {
          if (pt.t < 0.2) continue;
          const d = Math.hypot(fish.x - pt.x, fish.y - pt.y);
          if (d < bestDist) {
            bestDist = d;
            bestT = pt.t;
          }
        }
        const detectRadius = (135 + match.affinity * 48) * lure.plumeScale;
        if (bestDist < detectRadius) {
          fish.state = 'following';
          fish.plumeT = bestT;
          fish.interest = match.affinity;
          candidateFollowers += 1;
        }
      }
    } else if (fish.state === 'following') {
      const followSpeed = (0.24 + 0.08 * lure.attractSpeed) * (fish.species.rarity === 'legendary' ? 1.12 : 1.0);
      fish.plumeT = Math.max(0, fish.plumeT - dt * followSpeed);
      const targetPt = samplePlumePoint(plume, fish.plumeT);
      const dx = targetPt.x - fish.x;
      const dy = targetPt.y - fish.y;
      const dist = Math.hypot(dx, dy) || 1;
      const swimSpd = 98 * lure.attractSpeed;
      fish.x += (dx / dist) * Math.min(dist, swimSpd * dt);
      fish.y += (dy / dist) * Math.min(dist, swimSpd * dt);
      fish.facing = dx < -1 ? -1 : dx > 1 ? 1 : fish.facing;

      // Entered strike zone!
      const hookDist = Math.hypot(fish.x - castState.hookX, fish.y - castState.hookY);
      if (fish.plumeT <= 0.06 || hookDist < 24) {
        fish.state = 'striking';
        castState.biteFish = fish;
        initStrikeBar(castState, fish.species, rodTier, rng);
        events.bite = true;
        return events;
      }
    }
  }

  return events;
}

export function initStrikeBar(castState, species, rodTier, rng) {
  const rod = getUpgradeTier('rod', rodTier);
  const halfWidth = Math.min(0.24, (0.145 * rod.strikeBonus) / Math.max(0.85, species.strength * 0.85));
  const center = rng ? rng.range(0.42, 0.58) : 0.5;
  castState.strikeSweetMin = Math.max(0.18, center - halfWidth);
  castState.strikeSweetMax = Math.min(0.82, center + halfWidth);
  castState.strikeCursor = 0.06;
  castState.strikeDir = 1;
  castState.strikeElapsed = 0;
  castState.strikeDuration = 2.9;
}

/**
 * Advances strike timing bar oscillation. Returns { expired }.
 */
export function stepStrike(castState, dt) {
  castState.strikeElapsed += dt;
  const speed = 1.48;
  castState.strikeCursor += castState.strikeDir * speed * dt;
  if (castState.strikeCursor >= 0.96) {
    castState.strikeCursor = 0.96;
    castState.strikeDir = -1;
  } else if (castState.strikeCursor <= 0.04) {
    castState.strikeCursor = 0.04;
    castState.strikeDir = 1;
  }
  return { expired: castState.strikeElapsed >= castState.strikeDuration };
}

/**
 * Evaluates player strike attempt.
 * Returns { hit: boolean, quality: 'perfect'|'good'|'miss' }
 */
export function evaluateStrike(castState) {
  const c = castState.strikeCursor;
  if (c >= castState.strikeSweetMin && c <= castState.strikeSweetMax) {
    const mid = (castState.strikeSweetMin + castState.strikeSweetMax) * 0.5;
    const distFromCenter = Math.abs(c - mid);
    const half = (castState.strikeSweetMax - castState.strikeSweetMin) * 0.5;
    const quality = distFromCenter < half * 0.42 ? 'perfect' : 'good';
    return { hit: true, quality };
  }
  return { hit: false, quality: 'miss' };
}
