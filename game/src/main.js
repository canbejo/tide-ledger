// Main Orchestrator & Loop for TIDE LEDGER.
// Wires simulation modules, canvas renderer, WebAudio synth, controls, and ?shot= presets.

import { createAudioSynth } from './audio-synth.js';
import {
  beginCast,
  createCastState,
  evaluateStrike,
  spawnAmbientFish,
  stepDrift,
  stepStrike,
  updateAimPreview,
} from './cast-engine.js';
import {
  BAITS,
  SPOTS,
  WORLD_LAYOUT,
  getBaitById,
  getSpotById,
} from './fish-catalog.js';
import { bindInputControls } from './input-controls.js';
import {
  buyUpgrade,
  loadLedger,
  prepareCatchRecord,
  resolveCatchChoice,
  saveLedger,
} from './journal.js';
import { createFightState, rollSpecimenWeight, stepFight } from './reel-fight.js';
import { renderGame } from './renderer.js';
import { createRng } from './rng.js';
import { laneIndexForY } from './scent-plume.js';
import { buildShotState } from './shot-presets.js';
import { advanceTideOnCast, createTideState } from './tide-system.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shotParam = params.get('shot');
const seedParam = Number(params.get('seed') ?? '7') || 7;

const rng = createRng(seedParam);
const audio = createAudioSynth();

let state;
if (shotParam) {
  state = buildShotState(shotParam, seedParam);
} else {
  const initialSpot = SPOTS[0];
  const ledger = loadLedger(false);
  const tide = createTideState(0, 1);
  const cast = createCastState(initialSpot);
  cast.ambientFish = spawnAmbientFish(initialSpot, tide, rng, ledger.upgrades.lure);
  updateAimPreview(cast, tide, initialSpot, getBaitById('sweet'), ledger.upgrades.lure, 0);
  state = {
    screen: 'start',
    spotId: initialSpot.id,
    baitId: 'sweet',
    tide,
    cast,
    fight: null,
    ledger,
    lastCatch: null,
    showHelp: false,
    muted: false,
    time: 0,
    toast: null,
    shotMode: false,
  };
}

let prevScreenBeforeJournal = 'cast';

function showToast(text, color = '#c59a47', duration = 2.6) {
  state.toast = { text, color, timer: duration };
}

function switchSpot(newSpotId) {
  if (state.screen === 'fight' || state.screen === 'strike') {
    showToast('FINISH REEL FIGHT BEFORE CHANGING SPOT', '#d95340', 1.8);
    return;
  }
  const spot = getSpotById(newSpotId);
  state.spotId = spot.id;
  state.screen = 'cast';
  state.fight = null;
  state.cast = createCastState(spot);
  state.cast.ambientFish = spawnAmbientFish(spot, state.tide, rng, state.ledger.upgrades.lure);
  updateAimPreview(state.cast, state.tide, spot, getBaitById(state.baitId), state.ledger.upgrades.lure, state.time);
  audio.uiTap();
  showToast(`MOVED TO ${spot.name.toUpperCase()} — ${spot.subtitle.toUpperCase()}`, '#c59a47', 2.4);
}

function selectBait(baitId) {
  if (state.screen === 'fight' || state.screen === 'strike') return;
  const bait = getBaitById(baitId);
  state.baitId = bait.id;
  audio.uiTap();
  if (state.screen === 'cast') {
    updateAimPreview(state.cast, state.tide, getSpotById(state.spotId), bait, state.ledger.upgrades.lure, state.time);
  }
}

function finishCastCycleAndReset(message, toastColor = '#c59a47') {
  const { shifted, phase } = advanceTideOnCast(state.tide);
  const spot = getSpotById(state.spotId);
  const bait = getBaitById(state.baitId);

  state.screen = 'cast';
  state.fight = null;
  state.lastCatch = null;
  state.cast.plumeGrowth = 0;
  state.cast.castProgress = 0;
  state.cast.sinkProgress = 0;
  state.cast.biteFish = null;
  state.cast.ambientFish = spawnAmbientFish(spot, state.tide, rng, state.ledger.upgrades.lure);
  updateAimPreview(state.cast, state.tide, spot, bait, state.ledger.upgrades.lure, state.time);
  saveLedger(state.ledger, state.shotMode);

  if (shifted) {
    showToast(`TIDE SHIFTED TO ${phase.name} (${phase.directionLabel})`, phase.color, 3.2);
  } else if (message) {
    showToast(message, toastColor, 2.4);
  }
}

function handlePrimaryDown() {
  if (state.showHelp) {
    state.showHelp = false;
    audio.uiTap();
    return;
  }
  if (state.screen === 'start') {
    state.screen = 'cast';
    const spot = getSpotById(state.spotId);
    state.cast.ambientFish = spawnAmbientFish(spot, state.tide, rng, state.ledger.upgrades.lure);
    updateAimPreview(state.cast, state.tide, spot, getBaitById(state.baitId), state.ledger.upgrades.lure, state.time);
    audio.uiTap();
    return;
  }
  if (state.screen === 'journal') {
    state.screen = prevScreenBeforeJournal;
    audio.uiTap();
    return;
  }
  if (state.screen === 'catch' && state.lastCatch) {
    handleCatchDecision('sell');
    return;
  }
  if (state.screen === 'cast') {
    const spot = getSpotById(state.spotId);
    beginCast(state.cast, spot, state.tide, rng, state.ledger.upgrades.lure);
    state.screen = 'drift';
    audio.castWhoosh();
    return;
  }
  if (state.screen === 'strike') {
    const res = evaluateStrike(state.cast);
    if (res.hit && state.cast.biteFish) {
      const fish = state.cast.biteFish;
      state.fight = createFightState({
        species: fish.species,
        startX: fish.x,
        startY: fish.y,
        rodTier: state.ledger.upgrades.rod,
        lineTier: state.ledger.upgrades.line,
        strikeQuality: res.quality,
        rng,
      });
      state.screen = 'fight';
      audio.bitePing();
      showToast(
        res.quality === 'perfect' ? 'PERFECT HOOKSET! KEEP TENSION IN GREEN' : 'HOOKED! KEEP TENSION IN GREEN',
        '#2e8b6a',
        2.0,
      );
    } else {
      audio.uiTap();
      finishCastCycleAndReset('MISSED THE STRIKE WINDOW — RECAST!', '#d95340');
    }
    return;
  }
  if (state.screen === 'drift') {
    // Allow early retrieve
    audio.uiTap();
    state.screen = 'cast';
    updateAimPreview(state.cast, state.tide, getSpotById(state.spotId), getBaitById(state.baitId), state.ledger.upgrades.lure, state.time);
    showToast('LINE RETRIEVED — ADJUST BAIT OR DEPTH', '#c59a47', 1.8);
  }
}

function handleCatchDecision(choice) {
  if (state.screen !== 'catch' || !state.lastCatch) return;
  resolveCatchChoice(state.ledger, state.lastCatch, choice);
  audio.uiTap();
  const msg = choice === 'sell'
    ? `SOLD ${state.lastCatch.species.name.toUpperCase()} FOR +${state.lastCatch.sellCoins} COINS`
    : `KEPT TROPHY ${state.lastCatch.species.name.toUpperCase()} (+${state.lastCatch.keepBonusScore} SCORE)`;
  finishCastCycleAndReset(msg, '#2e8b6a');
}

const controls = bindInputControls(canvas, {
  onToggleMute() {
    state.muted = audio.toggleMute();
    showToast(state.muted ? 'AUDIO MUTED' : 'AUDIO ENABLED', '#c59a47', 1.4);
  },
  onToggleHelp() {
    state.showHelp = !state.showHelp;
    audio.uiTap();
  },
  onToggleJournal() {
    if (state.screen === 'journal') {
      state.screen = prevScreenBeforeJournal;
    } else if (state.screen !== 'fight' && state.screen !== 'strike') {
      prevScreenBeforeJournal = state.screen === 'start' ? 'cast' : state.screen;
      state.screen = 'journal';
    }
    audio.uiTap();
  },
  onEscape() {
    if (state.showHelp) {
      state.showHelp = false;
    } else if (state.screen === 'journal') {
      state.screen = prevScreenBeforeJournal;
    } else if (state.screen === 'drift') {
      state.screen = 'cast';
      updateAimPreview(state.cast, state.tide, getSpotById(state.spotId), getBaitById(state.baitId), state.ledger.upgrades.lure, state.time);
    }
    audio.uiTap();
  },
  onCycleSpot(dir) {
    if (state.screen === 'start' || state.screen === 'journal' || state.screen === 'catch') return;
    const idx = SPOTS.findIndex((s) => s.id === state.spotId);
    const nextIdx = (idx + dir + SPOTS.length) % SPOTS.length;
    switchSpot(SPOTS[nextIdx].id);
  },
  onAdjustLane(delta) {
    if (state.screen !== 'cast') return;
    const spot = getSpotById(state.spotId);
    state.cast.targetLane = Math.max(0, Math.min(spot.maxLane, state.cast.targetLane + delta));
    updateAimPreview(state.cast, state.tide, spot, getBaitById(state.baitId), state.ledger.upgrades.lure, state.time);
    audio.uiTap();
  },
  onNumberKey(num) {
    if (state.screen === 'catch') {
      if (num === 1) handleCatchDecision('sell');
      if (num === 2) handleCatchDecision('keep');
      return;
    }
    if (state.screen === 'cast' || state.screen === 'drift') {
      const bait = BAITS[num - 1];
      if (bait) selectBait(bait.id);
    }
  },
  onCatchChoice(choice) {
    handleCatchDecision(choice);
  },
  onPrimaryDown: handlePrimaryDown,
  onPrimaryUp() {},
  onWaterHover(x, y) {
    if (state.screen !== 'cast') return;
    const spot = getSpotById(state.spotId);
    const lane = Math.min(spot.maxLane, laneIndexForY(y));
    const minX = WORLD_LAYOUT.waterLeft + 150;
    const maxX = WORLD_LAYOUT.waterRight - 280;
    state.cast.castPower = Math.max(0.2, Math.min(0.92, (x - minX) / (maxX - minX)));
    state.cast.targetLane = lane;
    updateAimPreview(state.cast, state.tide, spot, getBaitById(state.baitId), state.ledger.upgrades.lure, state.time);
  },
  onWaterDown(x, y) {
    if (state.screen === 'cast') {
      const spot = getSpotById(state.spotId);
      const lane = Math.min(spot.maxLane, laneIndexForY(y));
      const minX = WORLD_LAYOUT.waterLeft + 150;
      const maxX = WORLD_LAYOUT.waterRight - 280;
      state.cast.castPower = Math.max(0.2, Math.min(0.92, (x - minX) / (maxX - minX)));
      state.cast.targetLane = lane;
      handlePrimaryDown();
    } else if (state.screen === 'strike') {
      handlePrimaryDown();
    }
  },
  onHitClick(hit) {
    switch (hit.id) {
      case 'start-game':
        handlePrimaryDown();
        break;
      case 'start-help':
      case 'toggle-help':
        state.showHelp = !state.showHelp;
        audio.uiTap();
        break;
      case 'close-help':
        state.showHelp = false;
        audio.uiTap();
        break;
      case 'toggle-mute':
        state.muted = audio.toggleMute();
        break;
      case 'spot':
        switchSpot(hit.data);
        break;
      case 'select-bait':
        selectBait(hit.data);
        break;
      case 'select-lane':
        if (state.screen === 'cast') {
          state.cast.targetLane = hit.data;
          updateAimPreview(state.cast, state.tide, getSpotById(state.spotId), getBaitById(state.baitId), state.ledger.upgrades.lure, state.time);
          audio.uiTap();
        }
        break;
      case 'open-journal':
        if (state.screen !== 'fight' && state.screen !== 'strike') {
          prevScreenBeforeJournal = state.screen === 'start' ? 'cast' : state.screen;
          state.screen = 'journal';
          audio.uiTap();
        }
        break;
      case 'close-journal':
        state.screen = prevScreenBeforeJournal;
        audio.uiTap();
        break;
      case 'buy-upgrade': {
        const res = buyUpgrade(state.ledger, hit.data);
        if (res.ok) {
          audio.catchChime(false);
          saveLedger(state.ledger, state.shotMode);
          updateAimPreview(state.cast, state.tide, getSpotById(state.spotId), getBaitById(state.baitId), state.ledger.upgrades.lure, state.time);
          showToast(`UPGRADED ${hit.data.toUpperCase()} TO ${res.item.name.toUpperCase()}!`, '#2e8b6a', 2.4);
        }
        break;
      }
      case 'primary-action':
        handlePrimaryDown();
        break;
      case 'catch-sell':
        handleCatchDecision('sell');
        break;
      case 'catch-keep':
        handleCatchDecision('keep');
        break;
    }
  },
});

function update(dt) {
  if (state.shotMode) return; // Keep deterministic ?shot= frame rock-solid!

  state.time += dt;
  if (state.toast) {
    state.toast.timer -= dt;
    if (state.toast.timer <= 0) state.toast = null;
  }

  const spot = getSpotById(state.spotId);
  const bait = getBaitById(state.baitId);

  if (state.screen === 'cast') {
    const hAxis = controls.getHorizontalAxis();
    if (hAxis !== 0) {
      state.cast.castPower = Math.max(0.2, Math.min(0.92, state.cast.castPower + hAxis * dt * 0.55));
    }
    updateAimPreview(state.cast, state.tide, spot, bait, state.ledger.upgrades.lure, state.time);

    // Gentle ambient fish patrol while aiming
    for (const fish of state.cast.ambientFish) {
      fish.phase += dt * 3.4;
      fish.x += fish.vx * dt * 0.7;
      fish.y = fish.baseY + Math.sin(fish.phase) * 7;
      if (fish.x < WORLD_LAYOUT.waterLeft + 60) {
        fish.x = WORLD_LAYOUT.waterLeft + 60;
        fish.vx = Math.abs(fish.vx);
        fish.facing = 1;
      } else if (fish.x > WORLD_LAYOUT.waterRight - 46) {
        fish.x = WORLD_LAYOUT.waterRight - 46;
        fish.vx = -Math.abs(fish.vx);
        fish.facing = -1;
      }
    }
  } else if (state.screen === 'drift') {
    const ev = stepDrift(state.cast, dt, {
      tideState: state.tide,
      spot,
      bait,
      lureTier: state.ledger.upgrades.lure,
      rodTier: state.ledger.upgrades.rod,
      time: state.time,
      rng,
    });
    if (ev.splash) audio.splash();
    if (ev.calloutFired) audio.plumeCallout();
    if (ev.bite) {
      state.screen = 'strike';
      audio.bitePing();
    }
  } else if (state.screen === 'strike') {
    const ev = stepStrike(state.cast, dt);
    if (ev.expired) {
      finishCastCycleAndReset('FISH SPAT THE HOOK — TRY STRIKING FASTER!', '#d95340');
    }
  } else if (state.screen === 'fight' && state.fight) {
    const reeling = controls.isReelingHeld();
    if (reeling) audio.reelClick();

    const ev = stepFight(state.fight, dt, reeling, rng);
    if (ev.redZone) audio.tensionCreak();

    if (ev.outcome === 'caught') {
      const weight = rollSpecimenWeight(state.fight.species, rng, state.ledger.upgrades.lure);
      state.lastCatch = prepareCatchRecord(state.ledger, state.fight.species, weight, state.spotId);
      state.screen = 'catch';
      saveLedger(state.ledger, state.shotMode);
      audio.catchChime(state.fight.species.rarity === 'legendary');
    } else if (ev.outcome === 'snapped') {
      state.ledger.lineBreaks += 1;
      audio.lineSnap();
      finishCastCycleAndReset('LINE SNAPPED! RELEASE [SPACE] WHEN TENSION ENTERS RED', '#d94836');
    } else if (ev.outcome === 'escaped') {
      audio.uiTap();
      finishCastCycleAndReset('FISH ESCAPED ON SLACK LINE — REEL STEADY!', '#d95340');
    }
  }
}

let lastFrame = performance.now();
function loop(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
  lastFrame = now;

  update(dt);
  const hits = renderGame(ctx, state);
  controls.setHitboxes(hits);

  if (!state.shotMode) {
    requestAnimationFrame(loop);
  }
}

// Render initial frame immediately (guarantees instant deterministic ?shot= capture)
const initialHits = renderGame(ctx, state);
controls.setHitboxes(initialHits);
if (!state.shotMode) {
  requestAnimationFrame(loop);
}
