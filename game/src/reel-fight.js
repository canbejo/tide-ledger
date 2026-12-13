// Reel Fight Engine for TIDE LEDGER:
// Models hooked fish tension meter, emerald green sweet zone, coral red line-break heat,
// fish stamina, distance-to-boat, and species-specific surge patterns.

import { WORLD_LAYOUT, getUpgradeTier } from './fish-catalog.js';

export function createFightState({ species, startX, startY, rodTier = 1, lineTier = 1, strikeQuality = 'good', rng }) {
  const rod = getUpgradeTier('rod', rodTier);
  const line = getUpgradeTier('line', lineTier);

  const initialStamina = species.stamina * (strikeQuality === 'perfect' ? 0.82 : 0.95);
  const greenMin = 0.30;
  const greenMax = line.maxTensionSafe; // 0.72 / 0.77 / 0.82

  return {
    species,
    rod,
    line,
    fishX: startX,
    fishY: startY,
    startX,
    startY,
    facing: 1,
    tension: 0.48,
    greenMin,
    greenMax,
    stamina: initialStamina,
    maxStamina: species.stamina,
    distance: 68, // 0 = landed at pier, 100 = spooled out
    maxDistance: 100,
    lineHeat: 0, // 0..1; >= 1 snaps the line
    slackTimer: 0,
    elapsed: 0,
    surgeState: 'steady', // 'steady' | 'surge' | 'rest'
    surgeTimer: rng ? rng.range(1.1, 2.0) : 1.5,
    surgeIntensity: 0,
    tailPhase: 0,
    outcome: null, // null | 'caught' | 'snapped' | 'escaped'
    statusText: 'HOOKED! KEEP TENSION IN GREEN',
    strikeQuality,
  };
}

/**
 * Advances reel fight physics by dt seconds.
 * reeling = true when Space or mouse button is held.
 */
export function stepFight(fight, dt, reeling, rng) {
  if (fight.outcome) return { outcome: fight.outcome, surgeChanged: false, redZone: false };

  fight.elapsed += dt;
  fight.tailPhase += dt * (fight.surgeState === 'surge' ? 14 : 6.5);

  let surgeChanged = false;
  fight.surgeTimer -= dt;
  if (fight.surgeTimer <= 0) {
    surgeChanged = true;
    const pattern = fight.species.surgePattern;
    if (fight.surgeState === 'surge') {
      fight.surgeState = 'rest';
      fight.surgeTimer = rng ? rng.range(1.3, 2.2) : 1.7;
      fight.surgeIntensity = 0.15;
      fight.statusText = 'FISH RESTING — REEL HARD!';
    } else if (fight.surgeState === 'rest') {
      fight.surgeState = 'steady';
      fight.surgeTimer = rng ? rng.range(1.2, 2.1) : 1.6;
      fight.surgeIntensity = 0.55;
      fight.statusText = 'STEADY PULL — HOLD GREEN ZONE';
    } else {
      fight.surgeState = 'surge';
      const dur = pattern === 'dart' ? [0.9, 1.5] : pattern === 'thrash' ? [1.2, 1.9] : [1.3, 2.2];
      fight.surgeTimer = rng ? rng.range(dur[0], dur[1]) : 1.5;
      fight.surgeIntensity = 1.0;
      fight.statusText = pattern === 'dive'
        ? 'DEEP DIVE SURGE — EASE LINE!'
        : pattern === 'thrash'
          ? 'VIOLENT THRASH — WATCH TENSION!'
          : 'SUDDEN SURGE — RELEASE TO COOL!';
    }
  }

  // Fish pull pressure depends on species strength and current surge state
  const str = fight.species.strength;
  const surgeMult = fight.surgeState === 'surge' ? 1.55 : fight.surgeState === 'rest' ? 0.42 : 0.88;
  const fishPull = 0.24 * str * surgeMult;

  // Tension dynamics
  const controlDamp = 1 / fight.rod.tensionControl;
  if (reeling) {
    const reelGain = (0.34 + fishPull * 0.95) * controlDamp;
    fight.tension = Math.min(1.0, fight.tension + reelGain * dt);
  } else {
    const releaseDrop = Math.max(0.18, 0.54 - fishPull * 0.35);
    fight.tension = Math.max(0.02, fight.tension - releaseDrop * dt);
  }

  const inGreen = fight.tension >= fight.greenMin && fight.tension <= fight.greenMax;
  const inRed = fight.tension > fight.greenMax;
  const inSlack = fight.tension < 0.12;

  // Line heat (red zone) & snap check
  if (inRed) {
    const excess = (fight.tension - fight.greenMax) / Math.max(0.1, 1 - fight.greenMax);
    const heatRate = (0.48 + excess * 0.95) / fight.line.breakResist;
    fight.lineHeat = Math.min(1.0, fight.lineHeat + heatRate * dt);
  } else {
    fight.lineHeat = Math.max(0, fight.lineHeat - 0.38 * dt);
  }

  if (fight.lineHeat >= 1.0) {
    fight.outcome = 'snapped';
    fight.statusText = 'LINE SNAPPED UNDER RED TENSION!';
    return { outcome: 'snapped', surgeChanged, redZone: true };
  }

  // Slack hook-slip protection (very generous so normal releasing never punishes)
  if (inSlack) {
    fight.slackTimer += dt;
    if (fight.slackTimer > 3.8) {
      fight.outcome = 'escaped';
      fight.statusText = 'LINE WENT SLACK — FISH SHOOK HOOK!';
      return { outcome: 'escaped', surgeChanged, redZone: false };
    }
  } else {
    fight.slackTimer = Math.max(0, fight.slackTimer - dt * 1.6);
  }

  // Stamina drain & distance reel progress
  if (reeling) {
    const efficiency = inGreen ? 1.35 : inRed ? 0.9 : 0.55;
    const staminaDrain = 17.5 * fight.rod.pullPower * efficiency;
    fight.stamina = Math.max(0, fight.stamina - staminaDrain * dt);

    const netPull = (14.5 * fight.rod.pullPower * efficiency) - (fishPull * 18.0);
    fight.distance = Math.max(0, Math.min(fight.maxDistance, fight.distance - netPull * dt));
  } else {
    // Fish tires slightly when surging even if player lets out line
    if (fight.surgeState === 'surge') {
      fight.stamina = Math.max(0, fight.stamina - 4.2 * dt);
      fight.distance = Math.min(fight.maxDistance, fight.distance + fishPull * 13.5 * dt);
    } else {
      fight.distance = Math.min(fight.maxDistance, fight.distance + fishPull * 4.5 * dt);
    }
  }

  // Visual fish position in cross-section water based on distance & surge movement
  const distRatio = fight.distance / fight.maxDistance;
  const minWaterX = WORLD_LAYOUT.waterLeft + 115;
  const maxWaterX = WORLD_LAYOUT.waterRight - 90;
  const targetX = minWaterX + (maxWaterX - minWaterX) * Math.min(1, Math.max(0.05, distRatio * 0.92));

  let surgeOffsetY = Math.sin(fight.elapsed * 3.4) * 18;
  if (fight.surgeState === 'surge') {
    if (fight.species.surgePattern === 'dive') surgeOffsetY += 36;
    else if (fight.species.surgePattern === 'thrash') surgeOffsetY += Math.sin(fight.elapsed * 14) * 24;
    else surgeOffsetY += Math.cos(fight.elapsed * 7) * 20;
  }

  const targetY = Math.max(
    WORLD_LAYOUT.waterY + 34,
    Math.min(WORLD_LAYOUT.waterBottom - 36, fight.startY + surgeOffsetY),
  );
  fight.fishX += (targetX - fight.fishX) * Math.min(1, dt * 5.2);
  fight.fishY += (targetY - fight.fishY) * Math.min(1, dt * 4.2);
  fight.facing = fight.surgeState === 'surge' ? 1 : -1;

  // Catch condition: stamina exhausted OR fish reeled all the way to boat
  if (fight.stamina <= 0 || fight.distance <= 5) {
    fight.outcome = 'caught';
    fight.statusText = `${fight.species.name.toUpperCase()} LANDED!`;
    return { outcome: 'caught', surgeChanged, redZone: false };
  }

  // Spooled out far past max distance
  if (fight.distance >= fight.maxDistance && fight.surgeState === 'surge' && !reeling) {
    fight.slackTimer += dt * 0.8;
    if (fight.slackTimer > 3.8) {
      fight.outcome = 'escaped';
      fight.statusText = 'FISH SPOOLED THE LINE!';
      return { outcome: 'escaped', surgeChanged, redZone: false };
    }
  }

  return { outcome: null, surgeChanged, redZone: inRed };
}

/**
 * Rolls specimen weight in kg with a natural bell-like curve favoring mid weights and trophy tails.
 */
export function rollSpecimenWeight(species, rng, lureTier = 1) {
  const u1 = rng.next();
  const u2 = rng.next();
  const lure = getUpgradeTier('lure', lureTier);
  const trophyBias = (lure.tier - 1) * 0.08;
  const t = Math.min(1, (u1 * 0.65 + u2 * 0.35) + trophyBias * rng.next());
  const raw = species.minWeight + (species.maxWeight - species.minWeight) * t;
  return Math.round(raw * 100) / 100;
}
