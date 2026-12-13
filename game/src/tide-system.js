// Tide & Day Cycle System for TIDE LEDGER.
// Cycles through 4 distinct tidal phases every CASTS_PER_PHASE casts,
// bending scent plumes upward (Flood), horizontally (Slack), downward (Ebb),
// or sweeping deeply across 2 lanes (Rip Surge).

export const CASTS_PER_PHASE = 3;

export const TIDE_PHASES = [
  {
    id: 'flood',
    name: 'FLOOD TIDE',
    shortName: 'FLOOD',
    directionLabel: 'RISING UP-LANE',
    // Positive dx drifts right across water; negative dy bends plume UP toward shallower lanes
    dx: 1.0,
    dy: -0.92,
    laneShift: -1,
    chartPhase: 0.25,
    color: '#d49d3a',
    description: 'Incoming tide lifts scent plumes one lane shallower.',
  },
  {
    id: 'slack',
    name: 'HIGH SLACK',
    shortName: 'SLACK',
    directionLabel: 'STEADY DRIFT',
    dx: 0.72,
    dy: 0.0,
    laneShift: 0,
    chartPhase: 0.5,
    color: '#6bb8aa',
    description: 'Calm slack water holds scent concentrated in target lane.',
  },
  {
    id: 'ebb',
    name: 'EBB TIDE',
    shortName: 'EBB',
    directionLabel: 'PULLING DOWN-LANE',
    dx: 1.0,
    dy: 0.92,
    laneShift: 1,
    chartPhase: 0.75,
    color: '#c97848',
    description: 'Outflowing ebb draws scent plumes one lane deeper.',
  },
  {
    id: 'rip',
    name: 'RIP SURGE',
    shortName: 'RIP',
    directionLabel: 'DEEP CROSS-CURRENT',
    dx: 1.28,
    dy: 1.38,
    laneShift: 2,
    chartPhase: 0.0,
    color: '#d95340',
    description: 'Strong spring rip sweeps scent plumes across two deeper lanes.',
  },
];

export function createTideState(initialPhaseIndex = 0, day = 1) {
  return {
    day,
    phaseIndex: ((initialPhaseIndex % TIDE_PHASES.length) + TIDE_PHASES.length) % TIDE_PHASES.length,
    castsInPhase: 0,
    totalCasts: 0,
    clockAngle: TIDE_PHASES[initialPhaseIndex % TIDE_PHASES.length].chartPhase,
  };
}

export function getCurrentTide(tideState) {
  return TIDE_PHASES[tideState.phaseIndex % TIDE_PHASES.length];
}

export function getCastsUntilShift(tideState) {
  return Math.max(1, CASTS_PER_PHASE - tideState.castsInPhase);
}

export function advanceTideOnCast(tideState) {
  tideState.totalCasts += 1;
  tideState.castsInPhase += 1;
  let shifted = false;
  if (tideState.castsInPhase >= CASTS_PER_PHASE) {
    tideState.castsInPhase = 0;
    tideState.phaseIndex = (tideState.phaseIndex + 1) % TIDE_PHASES.length;
    shifted = true;
    if (tideState.phaseIndex === 0) {
      tideState.day += 1;
    }
  }
  const phase = getCurrentTide(tideState);
  const sub = tideState.castsInPhase / CASTS_PER_PHASE;
  tideState.clockAngle = (phase.chartPhase + sub * 0.25) % 1;
  return { shifted, phase };
}

/**
 * Returns normalized tide height [-1, 1] for drawing the sine-wave hydrographic tide chart.
 */
export function sampleTideCurve(t) {
  return Math.sin(t * Math.PI * 2);
}

/**
 * Computes the effective world drift vector (px/sec-equivalent curve offset) for a spot & bait.
 */
export function computeCurrentVector(tideState, spot, bait) {
  const phase = getCurrentTide(tideState);
  const strength = spot ? spot.tideStrength : 1.0;
  const sinkBias = bait ? bait.sinkBias : 0;
  return {
    vx: phase.dx * strength,
    vy: phase.dy * strength + sinkBias * 0.65,
    phase,
    strength,
  };
}
