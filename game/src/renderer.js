// Canvas Renderer for TIDE LEDGER (1280x800 virtual coordinate space).
// Nautical hydrographic ledger aesthetic: deep teal water cross-section,
// brass chart contours, warm cream paper panels, coral & emerald accents.
// Registers clickable UI hitboxes each frame for synchronized mouse input.

import {
  BAITS, DEPTH_LANES, RARITY_INFO, SPECIES, SPOTS, WORLD_LAYOUT,
  getBaitById, getSpotById,
} from './fish-catalog.js';
import { drawBaitIcon, drawFish, drawHudIcon } from './fish-art.js';
import {
  countLegendariesCaught, countUniqueCaught, getEquippedSummary, getNextUpgrade,
} from './journal.js';
import { getCastsUntilShift, getCurrentTide, sampleTideCurve } from './tide-system.js';

const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = 'system-ui, -apple-system, "Segoe UI", sans-serif';
const MONO = 'ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace';

const fSerif = (px, w = 700) => `${w} ${px}px ${SERIF}`;
const fSans = (px, w = 700) => `${w} ${px}px ${SANS}`;
const fMono = (px, w = 700) => `${w} ${px}px ${MONO}`;

function box(ctx, x, y, w, h, r, fill, stroke = null, lw = 1.4) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}

function txt(ctx, text, x, y, font, fill, align = 'left') {
  ctx.font = font;
  ctx.fillStyle = fill;
  ctx.textAlign = align;
  ctx.fillText(text, x, y);
}

export function renderGame(ctx, state) {
  const hitboxes = [];
  const addHit = (id, x, y, w, h, data = null) => hitboxes.push({ id, x, y, w, h, data });

  ctx.save();
  ctx.textBaseline = 'middle';

  if (state.screen === 'start') {
    renderStartScreen(ctx, state, addHit);
  } else if (state.screen === 'journal') {
    renderJournalScreen(ctx, state, addHit);
  } else {
    renderMainPlayfield(ctx, state, addHit);
    if (state.screen === 'catch' && state.lastCatch) renderCatchModal(ctx, state, addHit);
    if (state.showHelp) renderHelpModal(ctx, state, addHit);
  }

  if (state.toast && state.toast.timer > 0) renderToast(ctx, state.toast.text, state.toast.color);
  ctx.restore();
  return hitboxes;
}

// ============================================================================
// MAIN PLAYFIELD (CAST / DRIFT / STRIKE / FIGHT)
// ============================================================================

function renderMainPlayfield(ctx, state, addHit) {
  const spot = getSpotById(state.spotId);
  const bait = getBaitById(state.baitId);
  const tide = getCurrentTide(state.tide);

  renderSkyAndPier(ctx, state, spot);
  renderWaterCrossSection(ctx, state, spot, bait, tide, addHit);
  renderDepthRuler(ctx, state, spot, addHit);
  renderCausalChainBanner(ctx, state);
  renderRightLedgerPanel(ctx, state, spot, bait, tide, addHit);
  renderTopHudBar(ctx, state, addHit);
  renderBottomDock(ctx, state, addHit);
}

function renderTopHudBar(ctx, state, addHit) {
  const { width: W, topBarH: H } = WORLD_LAYOUT;
  ctx.fillStyle = '#0d2630';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#c59a47';
  ctx.fillRect(0, H - 2, W, 2);

  drawHudIcon(ctx, 'compass', 28, 30, 12, '#e2b85c');
  txt(ctx, 'TIDE LEDGER', 48, 25, fSerif(18), '#f6efe0');
  txt(ctx, `DAY ${state.tide.day}  |  CAST #${state.tide.totalCasts + 1}`, 48, 44, fMono(10, 600), '#b9a67d');

  // 6 Spot selector tabs
  for (let i = 0; i < SPOTS.length; i++) {
    const sp = SPOTS[i];
    const tx = 196 + i * 86;
    const active = sp.id === state.spotId;
    box(ctx, tx, 10, 82, 40, 5, active ? '#f6efe0' : '#163845', active ? '#e2b85c' : '#2d5866', active ? 2 : 1);
    txt(ctx, sp.shortName, tx + 41, 24, fSans(11), active ? '#13262e' : '#cfe0e3', 'center');
    txt(ctx, `D:${sp.maxLane + 1} T:${sp.tideStrength.toFixed(1)}`, tx + 41, 39, fMono(9, 600), active ? '#8f6321' : '#89aeb5', 'center');
    addHit('spot', tx, 10, 82, 40, sp.id);
  }

  // Journal, Coins, Score, Help, Mute chips
  const caught = countUniqueCaught(state.ledger);
  const legs = countLegendariesCaught(state.ledger);
  box(ctx, 720, 10, 134, 40, 5, '#163845', '#c59a47');
  drawHudIcon(ctx, 'book', 740, 30, 10, '#e2b85c');
  txt(ctx, `${caught}/${SPECIES.length}`, 758, 24, fMono(14), '#f6efe0');
  txt(ctx, `JOURNAL ${legs}/3 LEG`, 758, 40, fSans(9.5, 600), '#d4b46a');
  addHit('open-journal', 720, 10, 134, 40);

  box(ctx, 862, 10, 114, 40, 5, '#163845', '#4c737d');
  drawHudIcon(ctx, 'coin', 882, 30, 10, '#e2b85c');
  txt(ctx, `${state.ledger.coins}`, 900, 24, fMono(15), '#f7d67e');
  txt(ctx, 'COINS', 900, 40, fSans(9, 600), '#9bbec4');

  box(ctx, 984, 10, 140, 40, 5, '#163845', '#4c737d');
  txt(ctx, state.ledger.score.toLocaleString('en-US'), 998, 24, fMono(15), '#f6efe0');
  txt(ctx, `BEST ${Math.max(state.ledger.score, state.ledger.bestScore).toLocaleString('en-US')}`, 998, 40, fSans(9, 600), '#9bbec4');

  box(ctx, 1132, 10, 64, 40, 5, state.showHelp ? '#c59a47' : '#163845', '#c59a47');
  txt(ctx, 'HELP', 1164, 24, fSans(11), state.showHelp ? '#13262e' : '#f6efe0', 'center');
  txt(ctx, '[H]', 1164, 39, fMono(9, 600), state.showHelp ? '#13262e' : '#b9a67d', 'center');
  addHit('toggle-help', 1132, 10, 64, 40);

  box(ctx, 1204, 10, 64, 40, 5, '#163845', state.muted ? '#d95340' : '#4c737d');
  drawHudIcon(ctx, state.muted ? 'muted' : 'speaker', 1226, 30, 9, state.muted ? '#d95340' : '#e2b85c');
  txt(ctx, 'M', 1244, 30, fMono(11), '#f6efe0');
  addHit('toggle-mute', 1204, 10, 64, 40);
}

function renderSkyAndPier(ctx, state, spot) {
  const skyGrad = ctx.createLinearGradient(0, WORLD_LAYOUT.topBarH, 0, WORLD_LAYOUT.waterY);
  skyGrad.addColorStop(0, spot.skyTop);
  skyGrad.addColorStop(1, spot.skyBot);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, WORLD_LAYOUT.topBarH, WORLD_LAYOUT.panelLeft, WORLD_LAYOUT.waterY - WORLD_LAYOUT.topBarH);

  // Brass nautical chart meridian lines
  ctx.strokeStyle = 'rgba(155, 118, 56, 0.2)';
  ctx.lineWidth = 1;
  for (let gx = 160; gx < WORLD_LAYOUT.panelLeft; gx += 120) {
    ctx.beginPath();
    ctx.moveTo(gx, WORLD_LAYOUT.topBarH);
    ctx.lineTo(gx, WORLD_LAYOUT.waterY);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, 148);
  ctx.lineTo(WORLD_LAYOUT.panelLeft, 148);
  ctx.stroke();

  // Coastal silhouette per spot
  ctx.fillStyle = 'rgba(104, 88, 62, 0.25)';
  ctx.beginPath();
  ctx.moveTo(160, WORLD_LAYOUT.waterY);
  if (spot.horizonType === 'harbor') {
    ctx.lineTo(240, 166); ctx.lineTo(310, 166); ctx.lineTo(318, 142); ctx.lineTo(336, 142);
    ctx.lineTo(344, 166); ctx.lineTo(520, 174); ctx.lineTo(680, 158); ctx.lineTo(860, 172); ctx.lineTo(1004, 164);
  } else if (spot.horizonType === 'estuary') {
    ctx.quadraticCurveTo(320, 146, 500, 170); ctx.quadraticCurveTo(700, 140, 880, 168); ctx.lineTo(1004, 156);
  } else if (spot.horizonType === 'abyss') {
    ctx.lineTo(300, 158); ctx.lineTo(390, 134); ctx.lineTo(480, 172); ctx.lineTo(680, 136);
    ctx.lineTo(790, 166); ctx.lineTo(940, 142); ctx.lineTo(1004, 172);
  } else {
    ctx.quadraticCurveTo(340, 154, 540, 168); ctx.quadraticCurveTo(740, 152, 1004, 166);
  }
  ctx.lineTo(1004, WORLD_LAYOUT.waterY);
  ctx.closePath();
  ctx.fill();

  // Wooden pier & pilings
  ctx.fillStyle = '#4e3a27';
  ctx.fillRect(0, 168, 176, 10);
  ctx.fillStyle = '#362719';
  for (const px of [24, 78, 132, 164]) ctx.fillRect(px, 176, 10, 26);
  ctx.fillStyle = '#c59a47';
  ctx.fillRect(42, 156, 10, 12);

  // Angler silhouette + flexing brass-reel survey rod
  const { anglerX: ax, anglerY: ay } = WORLD_LAYOUT;
  ctx.fillStyle = '#1b343d';
  ctx.beginPath();
  ctx.moveTo(ax - 12, ay + 6); ctx.lineTo(ax - 8, ay - 22);
  ctx.lineTo(ax + 10, ay - 22); ctx.lineTo(ax + 14, ay + 6);
  ctx.closePath(); ctx.fill();

  ctx.fillStyle = '#d4b185';
  ctx.beginPath(); ctx.arc(ax + 1, ay - 28, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c59a47';
  ctx.beginPath(); ctx.ellipse(ax + 1, ay - 33, 12, 4, -0.1, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(ax + 1, ay - 33, 6.5, Math.PI, 0); ctx.fill();

  const tension = state.screen === 'fight' && state.fight ? state.fight.tension : 0.12;
  const rodTipX = WORLD_LAYOUT.rodTipX + tension * 8;
  const rodTipY = WORLD_LAYOUT.rodTipY + tension * 34;

  ctx.strokeStyle = '#6e4a22';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(ax + 8, ay - 14);
  ctx.quadraticCurveTo(ax + 44, ay - 42, rodTipX, rodTipY);
  ctx.stroke();

  ctx.fillStyle = '#d8aa4c';
  ctx.beginPath(); ctx.arc(ax + 17, ay - 17, 4.5, 0, Math.PI * 2); ctx.fill();
  state._rodTip = { x: rodTipX, y: rodTipY };
}

function renderCausalChainBanner(ctx, state) {
  const bx = 224, by = 68, bw = 766, bh = 52;
  box(ctx, bx, by, bw, bh, 6, 'rgba(246, 239, 224, 0.94)', '#b89352', 1.6);

  const activeStage = state.screen === 'cast' ? 1
    : state.screen === 'drift' ? 2
      : (state.screen === 'strike' || state.screen === 'fight') ? 3 : 1;

  const steps = [
    { num: '1', title: 'BAIT + DEPTH LANE', sub: 'Releases Scent Plume', x: bx + 10, w: 224 },
    { num: '2', title: 'TIDE CURRENT', sub: 'Carries Plume Across Lanes', x: bx + 260, w: 236 },
    { num: '3', title: 'MATCHING SPECIES', sub: 'Follow Plume to Strike Zone', x: bx + 522, w: 234 },
  ];

  for (let i = 0; i < steps.length; i++) {
    const st = steps[i];
    const lit = i + 1 <= activeStage;
    const cur = i + 1 === activeStage;
    box(ctx, st.x, by + 6, st.w, bh - 12, 5, cur ? '#173e4a' : lit ? '#e9dec4' : '#f2ead9', cur ? '#c59a47' : '#cbb482', cur ? 1.8 : 1);

    ctx.fillStyle = cur ? '#e2b85c' : lit ? '#2e8b6a' : '#a8946b';
    ctx.beginPath(); ctx.arc(st.x + 17, by + 26, 10, 0, Math.PI * 2); ctx.fill();
    txt(ctx, st.num, st.x + 17, by + 26, fMono(12), cur ? '#12262e' : '#ffffff', 'center');
    txt(ctx, st.title, st.x + 33, by + 19, fSans(11), cur ? '#f6efe0' : '#1a2e35');
    txt(ctx, st.sub, st.x + 33, by + 35, fSans(10, 600), cur ? '#e2c57e' : '#58686d');

    if (i < 2) {
      const ax = st.x + st.w + 5, ay = by + 26;
      ctx.strokeStyle = '#b58838'; ctx.fillStyle = '#b58838'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax + 12, ay); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ax + 16, ay); ctx.lineTo(ax + 9, ay - 5); ctx.lineTo(ax + 9, ay + 5); ctx.closePath(); ctx.fill();
    }
  }
}

function renderWaterCrossSection(ctx, state, spot, bait, tide, addHit) {
  const x0 = WORLD_LAYOUT.waterLeft, y0 = WORLD_LAYOUT.waterY;
  const w = WORLD_LAYOUT.waterRight - x0, h = WORLD_LAYOUT.waterBottom - y0;

  ctx.save();
  ctx.beginPath(); ctx.rect(x0, y0, w, h); ctx.clip();

  // 5 Stratified depth lanes with brass dashed contour dividers
  for (const lane of DEPTH_LANES) {
    const grad = ctx.createLinearGradient(0, lane.yTop, 0, lane.yTop + WORLD_LAYOUT.laneHeight);
    grad.addColorStop(0, lane.colorTop); grad.addColorStop(1, lane.colorBot);
    ctx.fillStyle = grad;
    ctx.fillRect(x0, lane.yTop, w, WORLD_LAYOUT.laneHeight);

    if (lane.id > spot.maxLane) {
      ctx.fillStyle = 'rgba(7, 15, 20, 0.54)';
      ctx.fillRect(x0, lane.yTop, w, WORLD_LAYOUT.laneHeight);
    }
    if (state.screen === 'cast' && state.cast.targetLane === lane.id) {
      ctx.fillStyle = 'rgba(226, 184, 92, 0.11)';
      ctx.fillRect(x0, lane.yTop, w, WORLD_LAYOUT.laneHeight);
    }
    if (lane.id > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(205, 168, 92, 0.36)'; ctx.lineWidth = 1; ctx.setLineDash([8, 8]);
      ctx.beginPath(); ctx.moveTo(x0, lane.yTop); ctx.lineTo(x0 + w, lane.yTop); ctx.stroke();
      ctx.restore();
    }
  }

  ctx.fillStyle = spot.waterTint;
  ctx.fillRect(x0, y0, w, h);
  renderSpotSubsurfaceDecor(ctx, spot, state.time);

  // Subtle brass longitude grid inside water
  ctx.strokeStyle = 'rgba(205, 168, 92, 0.11)'; ctx.lineWidth = 1;
  for (let gx = x0 + 110; gx < x0 + w; gx += 120) {
    ctx.beginPath(); ctx.moveTo(gx, y0); ctx.lineTo(gx, y0 + h); ctx.stroke();
  }

  // Dotted scent plume bending with tide current
  if (state.cast.plume && state.cast.plume.points.length > 1) {
    renderScentPlume(ctx, state.cast.plume, state.time, state.screen === 'cast');
  }

  // Ambient fish swimming & trailing scent plume
  for (const fish of state.cast.ambientFish) {
    if (state.screen === 'fight' && state.cast.biteFish && fish.uid === state.cast.biteFish.uid) continue;
    const following = fish.state === 'following' || fish.state === 'striking';
    if (following) {
      ctx.save();
      ctx.strokeStyle = bait.color; ctx.lineWidth = 1.6; ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.arc(fish.x, fish.y, 28, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    drawFish(ctx, fish.species, fish.x, fish.y, {
      size: fish.species.rarity === 'legendary' ? 1.15 : 0.88,
      facing: fish.facing, tailWag: fish.phase, highlightGlow: following ? bait.color : null,
    });
  }

  // Cast underwater aim reticle
  if (state.screen === 'cast') {
    const { targetX: tx, targetY: ty } = state.cast;
    ctx.save();
    ctx.strokeStyle = 'rgba(242, 212, 138, 0.72)'; ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.moveTo(tx, y0); ctx.lineTo(tx, ty); ctx.stroke();
    ctx.restore();

    ctx.strokeStyle = '#f2c763'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(tx, ty, 16 + Math.sin(state.time * 5) * 2, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = bait.color;
    ctx.beginPath(); ctx.arc(tx, ty, 5.5, 0, Math.PI * 2); ctx.fill();

    box(ctx, tx - 68, ty - 44, 136, 22, 4, 'rgba(13, 38, 48, 0.9)', '#c59a47', 1.2);
    txt(ctx, `AIM: ${DEPTH_LANES[state.cast.targetLane].name}`, tx, ty - 33, fMono(10), '#f6efe0', 'center');
  }

  // Hook & strike ring in drift / strike
  if (state.screen === 'drift' || state.screen === 'strike') {
    const { hookX: ex, hookY: ey } = state.cast;
    ctx.fillStyle = bait.color; ctx.strokeStyle = '#13262e'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(ex, ey, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.save();
    ctx.strokeStyle = 'rgba(242, 206, 114, 0.5)'; ctx.setLineDash([4, 4]); ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(ex, ey, 26, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  // Hooked Hero Fish mid-fight
  if (state.screen === 'fight' && state.fight) {
    const f = state.fight;
    ctx.save();
    ctx.strokeStyle = f.surgeState === 'surge' ? 'rgba(229, 98, 78, 0.72)' : 'rgba(122, 232, 198, 0.55)';
    ctx.lineWidth = 2;
    for (let r = 0; r < 2; r++) {
      const rad = 38 + r * 18 + ((state.time * 36 + r * 14) % 24);
      ctx.globalAlpha = Math.max(0.1, 0.65 - r * 0.28);
      ctx.beginPath(); ctx.ellipse(f.fishX, f.fishY, rad, rad * 0.56, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();

    drawFish(ctx, f.species, f.fishX, f.fishY, {
      size: 1.52, facing: f.facing, tailWag: f.tailPhase,
      highlightGlow: f.species.rarity === 'legendary' ? '#f5c352' : '#7be8db',
      angle: f.surgeState === 'surge' ? f.facing * 0.14 : -0.06,
    });

    const rarity = RARITY_INFO[f.species.rarity];
    const tagX = Math.max(x0 + 12, Math.min(x0 + w - 208, f.fishX - 98));
    const tagY = Math.min(WORLD_LAYOUT.waterBottom - 36, f.fishY + 42);
    box(ctx, tagX, tagY, 196, 28, 5, 'rgba(246, 239, 224, 0.94)', rarity.color, 2);
    txt(ctx, rarity.label, tagX + 10, tagY + 14, fMono(10), rarity.color);
    txt(ctx, f.species.name, tagX + 186, tagY + 14, fSerif(12), '#14262d', 'right');
  }

  if (state.cast.callout) renderPlumeCallout(ctx, state.cast.callout, state.fight);
  renderWaterTideArrow(ctx, tide, spot);
  if (state.screen === 'strike') renderStrikeBar(ctx, state.cast);

  // Waterline seafoam wave crest
  ctx.strokeStyle = 'rgba(244, 236, 216, 0.85)'; ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let wx = x0; wx <= x0 + w; wx += 14) {
    const wy = y0 + 2 + Math.sin(wx * 0.04 + state.time * 2.4) * 2.2;
    if (wx === x0) ctx.moveTo(wx, wy); else ctx.lineTo(wx, wy);
  }
  ctx.stroke();
  ctx.restore();

  // Unclipped fishing line / cast arc connecting cleanly from rod tip in sky to water
  const tip = state._rodTip || { x: WORLD_LAYOUT.rodTipX, y: WORLD_LAYOUT.rodTipY };
  if (state.screen === 'cast') {
    const tx = state.cast.targetX;
    ctx.save();
    ctx.strokeStyle = 'rgba(130, 92, 34, 0.72)'; ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + tx) * 0.5, Math.min(tip.y, y0) - 24, tx, y0);
    ctx.stroke();
    ctx.restore();
  } else if (state.screen === 'drift' || state.screen === 'strike' || state.screen === 'fight') {
    const endX = state.screen === 'fight' && state.fight ? state.fight.fishX - 18 : state.cast.hookX;
    const endY = state.screen === 'fight' && state.fight ? state.fight.fishY - 4 : state.cast.hookY;
    const tension = state.screen === 'fight' && state.fight ? state.fight.tension : 0.25;
    let lineCol = '#d8b66c';
    if (state.screen === 'fight' && state.fight) {
      lineCol = tension > state.fight.greenMax ? '#e5543e' : tension >= state.fight.greenMin ? '#35c98e' : '#d8c9a3';
    }
    ctx.save();
    ctx.strokeStyle = lineCol; ctx.lineWidth = state.screen === 'fight' ? 2.4 : 1.7;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + endX) * 0.45, Math.max(tip.y + 18, (tip.y + endY) * 0.5 + (1 - tension) * 34), endX, endY);
    ctx.stroke();
    ctx.restore();
  }

  addHit('water-field', x0, y0, w, h);
}

function renderSpotSubsurfaceDecor(ctx, spot, time) {
  const x0 = WORLD_LAYOUT.waterLeft, yBot = WORLD_LAYOUT.waterBottom;
  ctx.save();
  if (spot.horizonType === 'kelp' || spot.horizonType === 'mangrove') {
    ctx.strokeStyle = 'rgba(84, 140, 102, 0.24)'; ctx.lineWidth = 6;
    for (let i = 0; i < 7; i++) {
      const kx = x0 + 90 + i * 130;
      ctx.beginPath(); ctx.moveTo(kx, yBot);
      ctx.bezierCurveTo(kx + Math.sin(time + i) * 22, yBot - 140, kx - Math.cos(time * 0.8 + i) * 24, yBot - 280, kx + 12, yBot - 360);
      ctx.stroke();
    }
  } else if (spot.horizonType === 'reef') {
    ctx.fillStyle = 'rgba(182, 134, 82, 0.14)';
    ctx.beginPath(); ctx.moveTo(x0, yBot);
    for (let rx = x0; rx <= WORLD_LAYOUT.waterRight; rx += 90) {
      ctx.lineTo(rx + 45, yBot - 55 - ((rx * 13) % 45));
      ctx.lineTo(rx + 90, yBot - 22);
    }
    ctx.lineTo(WORLD_LAYOUT.waterRight, yBot); ctx.closePath(); ctx.fill();
  } else if (spot.horizonType === 'abyss') {
    for (let i = 0; i < 5; i++) {
      const vx = x0 + 150 + i * 170;
      const g = ctx.createLinearGradient(vx, yBot, vx, yBot - 160);
      g.addColorStop(0, 'rgba(116, 232, 224, 0.16)'); g.addColorStop(1, 'rgba(116, 232, 224, 0)');
      ctx.fillStyle = g; ctx.fillRect(vx - 14, yBot - 160, 28, 160);
    }
  }
  ctx.restore();
}

function renderScentPlume(ctx, plume, time, isPreview) {
  const { points: pts, bait } = plume;
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    if (i === 0) ctx.moveTo(pts[i].x, pts[i].y - pts[i].radius * 0.55);
    else ctx.lineTo(pts[i].x, pts[i].y - pts[i].radius * 0.55);
  }
  for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i].x, pts[i].y + pts[i].radius * 0.55);
  ctx.closePath();
  ctx.fillStyle = bait.glow; ctx.globalAlpha = isPreview ? 0.34 : 0.44; ctx.fill();

  ctx.globalAlpha = isPreview ? 0.55 : 0.72;
  ctx.strokeStyle = bait.color; ctx.lineWidth = 1.5; ctx.setLineDash([5, 7]); ctx.lineDashOffset = -time * 24;
  ctx.stroke();

  ctx.globalAlpha = 0.96; ctx.lineWidth = 4; ctx.setLineDash([9, 8]); ctx.lineDashOffset = -time * 36;
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    if (i === 0) ctx.moveTo(pts[i].x, pts[i].y); else ctx.lineTo(pts[i].x, pts[i].y);
  }
  ctx.stroke();

  ctx.setLineDash([]);
  for (let i = 2; i < pts.length; i += 3) {
    const p = pts[i], prev = pts[i - 1];
    ctx.fillStyle = '#fff5d6';
    ctx.beginPath(); ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2); ctx.fill();
    if (i % 6 === 0) {
      ctx.save();
      ctx.translate(p.x, p.y); ctx.rotate(Math.atan2(p.y - prev.y, p.x - prev.x));
      ctx.strokeStyle = '#fff5d6'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-5, -5); ctx.lineTo(3, 0); ctx.lineTo(-5, 5); ctx.stroke();
      ctx.restore();
    }
  }
  ctx.restore();
}

function renderPlumeCallout(ctx, callout, fight) {
  const boxW = 304, boxH = 44;
  let bx = Math.max(WORLD_LAYOUT.waterLeft + 24, Math.min(WORLD_LAYOUT.waterRight - boxW - 190, callout.anchorX - 40));
  let by = callout.anchorY - 82;
  if (by < WORLD_LAYOUT.waterY + 18) by = callout.anchorY + 34;
  if (fight && Math.abs(bx + boxW / 2 - fight.fishX) < 170 && Math.abs(by + boxH / 2 - fight.fishY) < 76) {
    by = Math.max(WORLD_LAYOUT.waterY + 18, fight.fishY - 122);
  }

  const col = callout.isLegendary ? '#d94836' : '#c59a47';
  ctx.save();
  ctx.strokeStyle = callout.isLegendary ? '#e65a42' : '#e2b85c'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]);
  ctx.beginPath(); ctx.moveTo(bx + 42, by + boxH); ctx.lineTo(callout.anchorX, callout.anchorY); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = ctx.strokeStyle;
  ctx.beginPath(); ctx.arc(callout.anchorX, callout.anchorY, 5, 0, Math.PI * 2); ctx.fill();

  box(ctx, bx, by, boxW, boxH, 6, callout.isLegendary ? 'rgba(249,238,224,0.96)' : 'rgba(246,239,224,0.94)', col, 2.2);
  box(ctx, bx + 4, by + 4, 6, boxH - 8, 3, col);
  txt(ctx, callout.text, bx + 18, by + 16, fSans(13, 800), callout.isLegendary ? '#b82e1d' : '#8a5d14');
  txt(ctx, callout.subtext, bx + 18, by + 33, fMono(10), '#334d55');
  ctx.restore();
}

function renderWaterTideArrow(ctx, tide, spot) {
  const bw = 184, bh = 62, bx = WORLD_LAYOUT.waterRight - bw - 12, by = WORLD_LAYOUT.waterY + 12;
  ctx.save();
  box(ctx, bx, by, bw, bh, 6, 'rgba(12, 36, 46, 0.9)', '#c59a47', 1.6);

  const cx = bx + 28, cy = by + 31;
  ctx.strokeStyle = 'rgba(226, 184, 92, 0.55)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(cx, cy, 18, 0, Math.PI * 2); ctx.stroke();

  ctx.save();
  ctx.translate(cx, cy); ctx.rotate(Math.atan2(tide.dy, tide.dx));
  ctx.strokeStyle = tide.color; ctx.fillStyle = tide.color; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(8, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(13, 0); ctx.lineTo(4, -5.5); ctx.lineTo(4, 5.5); ctx.closePath(); ctx.fill();
  ctx.restore();

  txt(ctx, tide.name, bx + 54, by + 19, fSans(12, 800), '#f6efe0');
  txt(ctx, tide.directionLabel, bx + 54, by + 35, fMono(9.5), tide.color);
  txt(ctx, `FLOW ${spot.tideStrength.toFixed(2)} kt`, bx + 54, by + 50, fMono(9, 600), '#9bbec4');
  ctx.restore();
}

function renderStrikeBar(ctx, castState) {
  const bx = 330, by = 224, bw = 440, bh = 68;
  box(ctx, bx, by, bw, bh, 8, 'rgba(246, 239, 224, 0.96)', '#d94836', 2.5);
  txt(ctx, 'BITE DETECTED! PRESS [SPACE] OR CLICK IN GREEN ZONE', bx + bw / 2, by + 18, fSans(13, 800), '#c43624', 'center');

  const tx = bx + 20, ty = by + 34, tw = bw - 40, th = 22;
  box(ctx, tx, ty, tw, th, 4, '#1a3640');
  ctx.fillStyle = '#2e9c74';
  ctx.fillRect(tx + castState.strikeSweetMin * tw, ty + 2, (castState.strikeSweetMax - castState.strikeSweetMin) * tw, th - 4);

  const nx = tx + castState.strikeCursor * tw;
  ctx.fillStyle = '#f7d67e'; ctx.strokeStyle = '#12262e'; ctx.lineWidth = 1.5;
  ctx.fillRect(nx - 4, ty - 3, 8, th + 6); ctx.strokeRect(nx - 4, ty - 3, 8, th + 6);
}

function renderDepthRuler(ctx, state, spot, addHit) {
  const w = WORLD_LAYOUT.rulerW, y0 = WORLD_LAYOUT.waterY, h = WORLD_LAYOUT.waterBottom - y0;
  ctx.fillStyle = '#efe5cf'; ctx.fillRect(0, y0, w, h);
  ctx.fillStyle = '#b89352'; ctx.fillRect(w - 2, y0, 2, h);

  const plumeLanes = new Set(state.cast.plume ? state.cast.plume.lanes : []);
  for (const lane of DEPTH_LANES) {
    const ly = lane.yTop, lh = WORLD_LAYOUT.laneHeight;
    const isTarget = state.cast.targetLane === lane.id;
    const isPlume = plumeLanes.has(lane.id);
    const blocked = lane.id > spot.maxLane;

    if (isTarget || blocked) {
      ctx.fillStyle = isTarget ? '#e5d1a3' : '#dcd2bc';
      ctx.fillRect(0, ly, w - 2, lh);
    }
    ctx.strokeStyle = '#b89352'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, ly); ctx.lineTo(w, ly); ctx.stroke();
    for (let t = 20; t < lh; t += 20) {
      ctx.beginPath(); ctx.moveTo(w - (t === 50 ? 14 : 8), ly + t); ctx.lineTo(w - 2, ly + t); ctx.stroke();
    }

    txt(ctx, lane.name, 8, ly + 30, fSans(11, 800), blocked ? '#8c816d' : '#182b32');
    txt(ctx, blocked ? 'SEABED' : lane.depthLabel, 8, ly + 48, fMono(10), blocked ? '#9d9381' : '#735a2d');

    if (!blocked && (isPlume || isTarget)) {
      box(ctx, 8, ly + 62, isPlume ? 62 : 54, 18, 3, isPlume ? '#185461' : '#b87f24');
      txt(ctx, isPlume ? (isTarget ? 'AIM+PLUME' : 'PLUME IN') : 'AIM LANE', isPlume ? 39 : 35, ly + 71, fMono(9), isPlume ? '#f2c763' : '#fff9ec', 'center');
    }
    if (!blocked) addHit('select-lane', 0, ly, w, lh, lane.id);
  }
}

// ============================================================================
// RIGHT LEDGER PANEL (TIDE CHART, TENSION / SPECIES PREVIEW, UPGRADES)
// ============================================================================

function renderRightLedgerPanel(ctx, state, spot, bait, tide, addHit) {
  const px = WORLD_LAYOUT.panelLeft, py = WORLD_LAYOUT.topBarH;
  const pw = WORLD_LAYOUT.width - px, ph = WORLD_LAYOUT.dockTop - py;
  ctx.fillStyle = '#f6efe0'; ctx.fillRect(px, py, pw, ph);
  ctx.fillStyle = '#b89352'; ctx.fillRect(px, py, 2, ph);

  const sx = px + 14, sw = pw - 28;
  // Section A: Tide Chart & Clock
  box(ctx, sx, 70, sw, 162, 6, '#fffaf0', '#c59a47', 1.6);
  const rem = getCastsUntilShift(state.tide);
  txt(ctx, 'TIDE CHART', sx + 10, 86, fSerif(13), '#1a2e35');
  txt(ctx, `SHIFT IN ${rem} CAST${rem > 1 ? 'S' : ''}`, sx + sw - 10, 86, fMono(10), '#8b6324', 'right');

  const gx = sx + 10, gy = 102, gw = sw - 20, gh = 64;
  box(ctx, gx, gy, gw, gh, 4, '#11303b');
  ctx.strokeStyle = 'rgba(205, 168, 92, 0.35)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(gx + 4, gy + gh / 2); ctx.lineTo(gx + gw - 4, gy + gh / 2); ctx.stroke();

  ctx.strokeStyle = '#e4b84d'; ctx.lineWidth = 2.2;
  ctx.beginPath();
  for (let i = 0; i <= 48; i++) {
    const t = i / 48, x = gx + 6 + t * (gw - 12), y = gy + gh / 2 - sampleTideCurve(t) * (gh * 0.34);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();

  const ct = state.tide.clockAngle;
  const mx = gx + 6 + ct * (gw - 12), my = gy + gh / 2 - sampleTideCurve(ct) * (gh * 0.34);
  ctx.strokeStyle = 'rgba(229, 98, 78, 0.7)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(mx, gy + 4); ctx.lineTo(mx, gy + gh - 4); ctx.stroke();
  ctx.fillStyle = '#e5624e'; ctx.beginPath(); ctx.arc(mx, my, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff5d6'; ctx.beginPath(); ctx.arc(mx, my, 2, 0, Math.PI * 2); ctx.fill();

  ['RIP', 'FLOOD', 'SLACK', 'EBB'].forEach((lbl, i) => {
    txt(ctx, lbl, gx + 14 + (i / 3.6) * (gw - 24), gy + gh - 7, fMono(8), '#9bbec4', 'center');
  });

  txt(ctx, `${tide.name}  —  ${tide.directionLabel}`, sx + 10, 184, fSans(12, 800), '#182b32');
  ctx.fillStyle = '#53676d'; ctx.font = fSans(10, 600); ctx.textAlign = 'left';
  wrapText(ctx, tide.description, sx + 10, 202, sw - 20, 14);

  // Section B: Fight Monitor OR Attracted Species
  if (state.screen === 'fight' && state.fight) renderFightPanel(ctx, sx, 240, sw, 284, state.fight);
  else renderAttractedSpeciesPanel(ctx, sx, 240, sw, 284, state, spot, bait);

  // Section C: Tackle Upgrades
  renderTacklePanel(ctx, sx, 532, sw, 156, state, addHit);
}

function renderFightPanel(ctx, x, y, w, h, fight) {
  box(ctx, x, y, w, h, 6, '#fffaf0', '#c94332', 1.6);
  const rarity = RARITY_INFO[fight.species.rarity];
  txt(ctx, `HOOKED • ${rarity.label}`, x + 12, y + 18, fMono(10, 800), rarity.color);
  txt(ctx, fight.species.name, x + 12, y + 38, fSerif(17), '#13262e');

  const surgeCol = fight.surgeState === 'surge' ? '#d94836' : fight.surgeState === 'rest' ? '#2e8b6a' : '#b8832c';
  box(ctx, x + 12, y + 52, w - 24, 22, 4, surgeCol);
  txt(ctx, fight.statusText, x + w / 2, y + 63, fSans(10.5, 800), '#fffaf0', 'center');

  // Tension Meter (zone labels placed cleanly below track so needle never obscures text)
  const tmX = x + 12, tmY = y + 98, tmW = w - 24, tmH = 22;
  const inGreen = fight.tension >= fight.greenMin && fight.tension <= fight.greenMax;
  const inRed = fight.tension > fight.greenMax;
  txt(ctx, 'LINE TENSION', tmX, tmY - 10, fSans(11, 800), '#1a2e35');
  txt(ctx, inRed ? 'RED DANGER!' : inGreen ? 'GREEN ZONE (OPTIMAL)' : 'LOW SLACK', tmX + tmW, tmY - 10, fMono(10.5, 800), inRed ? '#c93826' : inGreen ? '#217a58' : '#6c7a7e', 'right');

  const g1 = fight.greenMin * tmW, g2 = fight.greenMax * tmW;
  box(ctx, tmX, tmY, tmW, tmH, 5, '#536c73');
  ctx.fillStyle = '#2e9c74'; ctx.fillRect(tmX + g1, tmY + 2, g2 - g1, tmH - 4);
  ctx.fillStyle = '#d94836'; ctx.fillRect(tmX + g2, tmY + 2, tmW - g2 - 2, tmH - 4);

  // Zone dividers
  ctx.fillStyle = '#fffaf0';
  ctx.fillRect(tmX + g1 - 1, tmY + 2, 2, tmH - 4);
  ctx.fillRect(tmX + g2 - 1, tmY + 2, 2, tmH - 4);

  // Brass tension needle with crisp pointer caret (stays strictly within track band)
  const nx = tmX + Math.max(0.02, Math.min(0.98, fight.tension)) * tmW;
  ctx.fillStyle = '#fff9eb'; ctx.strokeStyle = '#12262e'; ctx.lineWidth = 2;
  ctx.fillRect(nx - 3.5, tmY - 3, 7, tmH + 6);
  ctx.strokeRect(nx - 3.5, tmY - 3, 7, tmH + 6);

  // Zone labels directly below the bar (always 100% readable at every needle position)
  const zY = tmY + tmH + 11;
  txt(ctx, 'SLACK', tmX + g1 * 0.5, zY, fMono(9, 800), '#4c646b', 'center');
  txt(ctx, 'GREEN REEL', tmX + (g1 + g2) * 0.5, zY, fMono(9, 800), '#217a58', 'center');
  txt(ctx, 'SNAP', tmX + (g2 + tmW) * 0.5, zY, fMono(9, 800), '#c93826', 'center');

  const heatY = y + 150;
  drawLabeledBar(ctx, tmX, heatY, tmW, 10, 'LINE STRESS', fight.lineHeat, '#d94836', `${Math.round(fight.lineHeat * 100)}%`);
  const stam = Math.max(0, fight.stamina / fight.maxStamina);
  drawLabeledBar(ctx, tmX, heatY + 32, tmW, 12, 'FISH STAMINA', stam, '#c59a47', `${Math.round(stam * 100)}%`);
  const dist = Math.max(0, fight.distance / fight.maxDistance);
  drawLabeledBar(ctx, tmX, heatY + 64, tmW, 12, 'DISTANCE TO PIER', dist, '#206b7a', `${Math.round(fight.distance * 0.45)}m`);

  box(ctx, tmX, y + h - 34, tmW, 24, 4, '#183842');
  txt(ctx, 'HOLD [SPACE] REEL • RELEASE COOL', x + w / 2, y + h - 22, fMono(9.5), '#f2c763', 'center');
}

function renderAttractedSpeciesPanel(ctx, x, y, w, h, state, spot, bait) {
  box(ctx, x, y, w, h, 6, '#fffaf0', '#c59a47', 1.6);
  txt(ctx, 'SPECIES ATTRACTED', x + 10, y + 18, fSerif(13), '#1a2e35');
  txt(ctx, `${bait.scentLabel} PLUME`, x + w - 10, y + 18, fMono(10), '#735a2d', 'right');

  const matches = state.cast.attractedMatches || [];
  if (matches.length === 0) {
    txt(ctx, 'No species match current plume.', x + w / 2, y + 108, fSans(11, 600), '#6c7572', 'center');
    txt(ctx, 'Change Bait [1-8] or Depth [W/S]', x + w / 2, y + 128, fSans(11, 600), '#6c7572', 'center');
  } else {
    matches.slice(0, 4).forEach((m, i) => {
      const ry = y + 36 + i * 48;
      const caught = Boolean(state.ledger.entries[m.species.id]?.count);
      const rarity = RARITY_INFO[m.species.rarity];
      box(ctx, x + 10, ry, w - 20, 42, 5, m.legendaryActive ? '#f9e3d7' : '#efe6d1', m.legendaryActive ? '#d94836' : '#cbb482', m.legendaryActive ? 1.8 : 1);
      drawFish(ctx, m.species, x + 44, ry + 21, { size: 0.52, facing: 1, silhouette: !caught, silhouetteColor: '#1b4754' });
      txt(ctx, m.species.name, x + 82, ry + 15, fSans(12), '#152830');
      txt(ctx, `${rarity.label} • ${DEPTH_LANES[m.species.lane].name}`, x + 82, ry + 31, fMono(9), rarity.color);
    });
  }

  box(ctx, x + 10, y + h - 48, w - 20, 38, 4, '#e9dec4');
  ctx.fillStyle = '#5c4620'; ctx.font = fSans(10, 600); ctx.textAlign = 'left';
  wrapText(ctx, spot.legendaryHint, x + 16, y + h - 35, w - 32, 13);
}

function renderTacklePanel(ctx, x, y, w, h, state, addHit) {
  box(ctx, x, y, w, h, 6, '#fffaf0', '#c59a47', 1.6);
  const eq = getEquippedSummary(state.ledger);
  txt(ctx, 'TACKLE UPGRADES', x + 10, y + 16, fSerif(12), '#1a2e35');
  txt(ctx, `R${eq.rod.tier} • L${eq.line.tier} • U${eq.lure.tier}`, x + w - 10, y + 16, fMono(10), '#8b6324', 'right');

  [['rod', 'ROD', eq.rod], ['line', 'LINE', eq.line], ['lure', 'LURE', eq.lure]].forEach(([key, label, item], i) => {
    const ry = y + 32 + i * 39;
    const next = getNextUpgrade(state.ledger, key);
    const canBuy = state.screen === 'cast' && next && state.ledger.coins >= next.cost;
    box(ctx, x + 10, ry, w - 20, 33, 4, '#efe6d1');
    txt(ctx, label, x + 16, ry + 11, fMono(10, 800), '#182b32');
    txt(ctx, item.name, x + 16, ry + 24, fSans(10, 600), '#4e5d61');

    for (let t = 1; t <= 3; t++) {
      ctx.fillStyle = t <= item.tier ? '#c59a47' : '#d2c7ae';
      ctx.fillRect(x + 126 + (t - 1) * 11, ry + 11, 8, 10);
    }
    const bx = x + w - 82;
    box(ctx, bx, ry + 5, 68, 23, 4, !next ? '#7a8a86' : canBuy ? '#2e8b6a' : '#b7ac96');
    txt(ctx, !next ? 'MAX' : `+${next.cost}c`, bx + 34, ry + 16.5, fMono(10), '#fffaf0', 'center');
    if (canBuy) addHit('buy-upgrade', bx, ry + 5, 68, 23, key);
  });
}

function renderBottomDock(ctx, state, addHit) {
  const y0 = WORLD_LAYOUT.dockTop, W = WORLD_LAYOUT.width;
  ctx.fillStyle = '#0f2730'; ctx.fillRect(0, y0, W, WORLD_LAYOUT.height - y0);
  ctx.fillStyle = '#c59a47'; ctx.fillRect(0, y0, W, 2);

  // 8 Bait Cards
  for (let i = 0; i < BAITS.length; i++) {
    const b = BAITS[i], cx = 12 + i * 124, cy = y0 + 8;
    const sel = b.id === state.baitId;
    box(ctx, cx, cy, 119, 62, 6, sel ? '#f6efe0' : '#173845', sel ? b.color : '#2e5866', sel ? 2.4 : 1);
    box(ctx, cx + 5, cy + 5, 16, 16, 3, sel ? '#163540' : '#0d222a');
    txt(ctx, String(b.key), cx + 13, cy + 13.5, fMono(10), '#f2c763', 'center');
    drawBaitIcon(ctx, b.icon, cx + 34, cy + 34, 11, b.color);
    txt(ctx, b.name, cx + 48, cy + 20, fSans(10.5), sel ? '#13262e' : '#edf2ee');
    box(ctx, cx + 48, cy + 32, 64, 16, 3, b.color);
    txt(ctx, b.scentLabel, cx + 80, cy + 40.5, fMono(9, 800), '#11242b', 'center');
    addHit('select-bait', cx, cy, 119, 62, b.id);
  }

  // Primary Action & Journal buttons
  const actX = 1008;
  const pLabel = state.screen === 'cast' ? 'CAST LINE' : state.screen === 'strike' ? 'STRIKE!' : state.screen === 'fight' ? 'HOLD REEL' : 'RETRIEVE';
  const pCol = state.screen === 'strike' ? '#d94836' : state.screen === 'fight' ? '#2e8b6a' : '#c59a47';
  box(ctx, actX, y0 + 8, 134, 62, 6, pCol);
  txt(ctx, pLabel, actX + 67, y0 + 32, fSans(15, 800), state.screen === 'cast' ? '#13262e' : '#fffaf0', 'center');
  txt(ctx, '[SPACE / CLICK]', actX + 67, y0 + 52, fMono(10), state.screen === 'cast' ? '#13262e' : '#fffaf0', 'center');
  addHit('primary-action', actX, y0 + 8, 134, 62);

  box(ctx, actX + 142, y0 + 8, 118, 62, 6, '#f6efe0', '#c59a47', 1.8);
  txt(ctx, 'JOURNAL', actX + 201, y0 + 31, fSans(13, 800), '#162b33', 'center');
  txt(ctx, `${countUniqueCaught(state.ledger)}/24  [J]`, actX + 201, y0 + 50, fMono(10), '#8b6324', 'center');
  addHit('open-journal', actX + 142, y0 + 8, 118, 62);

  // Controls Legend strip
  ctx.fillStyle = '#091b22'; ctx.fillRect(0, y0 + 76, W, 28);
  txt(ctx, '[W/S or Up/Dn] Depth Lane   |   [A/D or L/R] Cast Power   |   [1-8] Bait Scent   |   [Tab] Switch Spot   |   [Space] Cast / Strike / Hold Reel   |   [J] Journal   |   [M] Mute', W / 2, y0 + 90, fMono(11, 600), '#d8cfb8', 'center');
}

// ============================================================================
// JOURNAL SCREEN (24-SPECIES GRID)
// ============================================================================

function renderJournalScreen(ctx, state, addHit) {
  const { width: W, height: H } = WORLD_LAYOUT;
  ctx.fillStyle = '#0f2730'; ctx.fillRect(0, 0, W, H);
  box(ctx, 18, 16, W - 36, H - 32, 10, '#f6efe0', '#c59a47', 3);

  drawHudIcon(ctx, 'compass', 56, 56, 15, '#b8832c');
  txt(ctx, 'TIDE LEDGER — SPECIMEN ATLAS', 82, 50, fSerif(28), '#14262e');
  txt(ctx, '24 ORIGINAL SPECIES  •  PEAK WEIGHTS, CATCH COUNTS & SCENT NOTES', 82, 74, fMono(12, 600), '#6f5a33');

  const stats = [
    ['CATALOGED', `${countUniqueCaught(state.ledger)} / 24`],
    ['LEGENDARIES', `${countLegendariesCaught(state.ledger)} / 3`],
    ['TOTAL WEIGHT', `${state.ledger.totalWeight.toFixed(1)} kg`],
    ['SCORE', state.ledger.score.toLocaleString('en-US')],
  ];
  stats.forEach(([lbl, val], i) => {
    const sx = 664 + i * 116;
    box(ctx, sx, 34, 108, 48, 5, '#ebe1c9', '#c59a47', 1.2);
    txt(ctx, lbl, sx + 54, 48, fMono(9), '#735a2d', 'center');
    txt(ctx, val, sx + 54, 67, fMono(14, 800), '#13262e', 'center');
  });

  box(ctx, 1136, 34, 108, 48, 6, '#173a46');
  txt(ctx, 'RETURN', 1190, 52, fSans(13, 800), '#f6efe0', 'center');
  txt(ctx, '[J / ESC]', 1190, 69, fMono(10), '#e2b85c', 'center');
  addHit('close-journal', 1136, 34, 108, 48);

  ctx.fillStyle = '#c59a47'; ctx.fillRect(36, 94, W - 72, 2);

  // Unscaled shape bounds [minX, maxX, minY, maxY] for crisp atlas framing
  const SHAPE_BOUNDS = {
    slender: [-41, 28, -11, 11], torpedo: [-40, 27, -15.5, 13], lantern: [-37, 24, -15, 12.5],
    oval: [-38, 25, -20, 17], bass: [-41, 28, -17.3, 15.2], grouper: [-42, 29, -20.6, 18],
    flat: [-35, 25, -17, 17], disc: [-28, 22, -23, 15], tuna: [-38, 31, -19, 14],
    pike: [-40, 36, -13, 10], dragon: [-38, 32, -16, 15], ray: [-45, 26, -24, 24],
    angler: [-33, 37, -26, 16], moonfish: [-35, 24, -28, 27], coelacanth: [-42, 30, -18, 18],
    koi: [-47, 34, -23, 22], sunfish: [-28, 24, -34, 34], oarfish: [-46, 27, -24, 8],
  };

  // 6 x 4 Specimen Grid
  for (let i = 0; i < SPECIES.length; i++) {
    const sp = SPECIES[i];
    const cx = 33 + (i % 6) * 204, cy = 108 + Math.floor(i / 6) * 162;
    const entry = state.ledger.entries[sp.id];
    const isCaught = Boolean(entry && entry.count > 0);
    const rarity = RARITY_INFO[sp.rarity];

    box(ctx, cx, cy, 194, 152, 6, isCaught ? '#fffbf0' : '#ebe3cf', isCaught && sp.rarity === 'legendary' ? '#d94836' : isCaught ? '#b89352' : '#c6bca4', isCaught && sp.rarity === 'legendary' ? 2.2 : 1.3);
    txt(ctx, `#${String(i + 1).padStart(2, '0')}`, cx + 8, cy + 14, fMono(10), '#7e6e50');
    box(ctx, cx + 112, cy + 5, 74, 17, 3, rarity.badgeBg);
    txt(ctx, rarity.label, cx + 149, cy + 13.5, fMono(9, 800), rarity.color, 'center');

    const trayX = cx + 8, trayY = cy + 25, trayW = 178, trayH = 66;
    box(ctx, trayX, trayY, trayW, trayH, 4, isCaught ? '#133d4b' : '#244754');

    // Subtle specimen chart crosshairs & clipped enlarged fish scaled by species size class
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(trayX, trayY, trayW, trayH, 4);
    ctx.clip();
    ctx.strokeStyle = 'rgba(205, 168, 92, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(trayX, trayY + trayH / 2); ctx.lineTo(trayX + trayW, trayY + trayH / 2);
    ctx.moveTo(trayX + trayW / 2, trayY); ctx.lineTo(trayX + trayW / 2, trayY + trayH);
    ctx.stroke();

    const [minX, maxX, minY, maxY] = SHAPE_BOUNDS[sp.shape] || SHAPE_BOUNDS.torpedo;
    const fillClass = (sp.rarity === 'legendary' || sp.maxWeight >= 14) ? 0.96 : sp.maxWeight >= 4 ? 0.88 : 0.80;
    const targetS = Math.min((158 * fillClass) / (maxX - minX), (56 * fillClass) / (maxY - minY));
    const drawX = trayX + trayW / 2 - ((minX + maxX) * 0.5) * targetS;
    const drawY = trayY + trayH / 2 - ((minY + maxY) * 0.5) * targetS;

    drawFish(ctx, sp, drawX, drawY, {
      size: targetS / (sp.scale || 1.0), facing: 1, silhouette: !isCaught, silhouetteColor: '#0b2029',
      highlightGlow: isCaught && sp.rarity === 'legendary' ? '#f5c352' : null,
    });
    ctx.restore();

    txt(ctx, isCaught ? sp.name : 'Undiscovered Species', cx + 9, cy + 105, fSerif(13), isCaught ? '#13262e' : '#586468');
    if (isCaught) {
      txt(ctx, `MAX ${entry.bestWeight.toFixed(2)} kg`, cx + 9, cy + 123, fMono(11, 800), '#257659');
      txt(ctx, `x${entry.count} CAUGHT`, cx + 185, cy + 123, fMono(10), '#6f5a33', 'right');
    } else {
      const tideHint = sp.requiredTide ? ` • ${sp.requiredTide.toUpperCase()}` : '';
      txt(ctx, `HINT: ${sp.scent.toUpperCase()}${tideHint}`, cx + 9, cy + 123, fMono(10), '#8b6324');
    }
    txt(ctx, `${DEPTH_LANES[sp.lane].name} • ${getSpotById(sp.spots[0]).shortName}`, cx + 9, cy + 140, fMono(9, 600), '#6b7578');
  }
}

// ============================================================================
// TITLE / START SCREEN (4-start.jpg)
// ============================================================================

function renderStartScreen(ctx, state, addHit) {
  const { width: W, height: H } = WORLD_LAYOUT;
  const skyGrad = ctx.createLinearGradient(0, 0, 0, 380);
  skyGrad.addColorStop(0, '#f5ecd9'); skyGrad.addColorStop(1, '#e4d1ad');
  ctx.fillStyle = skyGrad; ctx.fillRect(0, 0, W, 380);

  const seaGrad = ctx.createLinearGradient(0, 380, 0, H);
  seaGrad.addColorStop(0, '#1c606d'); seaGrad.addColorStop(0.45, '#0f3947'); seaGrad.addColorStop(1, '#061823');
  ctx.fillStyle = seaGrad; ctx.fillRect(0, 380, W, H - 380);

  // Hydrographic chart grid & horizon tide wave
  ctx.strokeStyle = 'rgba(184, 147, 82, 0.24)'; ctx.lineWidth = 1;
  for (let gx = 80; gx < W; gx += 120) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke(); }
  for (let gy = 80; gy < H; gy += 95) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke(); }

  ctx.strokeStyle = 'rgba(205, 168, 92, 0.48)'; ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 12) {
    const y = 380 + Math.sin(x * 0.0085 + state.time * 0.9) * 24;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Animated dotted scent plume curving between diagram and buttons
  ctx.save();
  ctx.strokeStyle = '#f2b84b'; ctx.lineWidth = 4.5; ctx.setLineDash([10, 9]); ctx.lineDashOffset = -state.time * 32;
  ctx.beginPath(); ctx.moveTo(140, 504); ctx.bezierCurveTo(380, 514, 620, 470, 1080, 468); ctx.stroke();
  ctx.restore();

  drawFish(ctx, SPECIES.find((s) => s.id === 'golden-koi'), 930 + Math.sin(state.time) * 16, 476, { size: 1.52, facing: -1, tailWag: state.time * 5, highlightGlow: '#f2b84b' });
  drawFish(ctx, SPECIES.find((s) => s.id === 'coral-manta-ray'), 238 + Math.cos(state.time * 0.7) * 16, 548, { size: 1.25, facing: 1, tailWag: state.time * 4 });
  drawFish(ctx, SPECIES.find((s) => s.id === 'abyssal-oarfish'), 640 + Math.sin(state.time * 0.6) * 18, 738, { size: 1.32, facing: -1, tailWag: state.time * 4.5, highlightGlow: '#78f5e8' });
  drawFish(ctx, SPECIES.find((s) => s.id === 'sovereign-sunfish'), 1090, 650, { size: 1.15, facing: -1, tailWag: state.time * 3.5 });

  ctx.strokeStyle = '#c59a47'; ctx.lineWidth = 3; ctx.strokeRect(22, 22, W - 44, H - 44);

  // Masthead
  drawHudIcon(ctx, 'compass', W / 2, 86, 22, '#b8832c');
  txt(ctx, 'TIDE LEDGER', W / 2, 152, fSerif(62), '#13262e', 'center');
  txt(ctx, 'Cast the Scent, Ride the Tide, Hook the Rare Ones', W / 2, 194, fSerif(18), '#8b5e1d', 'center');
  txt(ctx, '24 ORIGINAL SPECIES   •   6 HYDROGRAPHIC SPOTS   •   8 SCENTED BAITS   •   3 LEGENDARY TIDES', W / 2, 224, fMono(12), '#3c535b', 'center');

  // 3-Step Visual Causal Diagram
  box(ctx, 96, 256, W - 192, 166, 10, 'rgba(246, 239, 224, 0.96)', '#b89352', 2.4);
  const cards = [
    ['1', 'BAIT + DEPTH LANE', 'Choose 1 of 8 scented baits and aim into Surface, Shallows, Midwater, Deep, or Abyss.', 'RELEASES SCENT PLUME', '#d49d3a'],
    ['2', 'TIDE CURRENT DRIFT', 'Flood, Slack, Ebb, and Rip currents bend your dotted scent plume across depth lanes.', 'CROSSES RARE LANES', '#2e8b6a'],
    ['3', 'SPECIES FOLLOW & FIGHT', 'Matching fish follow the scent trail to strike. Keep reel tension in the Emerald Green zone!', 'HOOK 3 LEGENDARIES', '#d94836'],
  ];
  cards.forEach(([num, title, body, tag, col], i) => {
    const cx = 120 + i * 360, cy = 274;
    box(ctx, cx, cy, 322, 130, 7, '#fffbf2', col, 2);
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(cx + 24, cy + 26, 14, 0, Math.PI * 2); ctx.fill();
    txt(ctx, num, cx + 24, cy + 26, fMono(15, 800), '#fffaf0', 'center');
    txt(ctx, title, cx + 48, cy + 26, fSans(14, 800), '#13262e');
    ctx.fillStyle = '#3f545b'; ctx.font = fSans(12, 600); ctx.textAlign = 'left';
    wrapText(ctx, body, cx + 16, cy + 58, 290, 17);
    box(ctx, cx + 16, cy + 98, 290, 22, 4, col);
    txt(ctx, tag, cx + 161, cy + 109, fMono(10, 800), '#fffaf0', 'center');

    if (i < 2) {
      const ax = cx + 329, ay = cy + 65;
      ctx.fillStyle = '#b8832c';
      ctx.beginPath();
      ctx.moveTo(ax + 24, ay); ctx.lineTo(ax + 10, ay - 9); ctx.lineTo(ax + 10, ay - 3);
      ctx.lineTo(ax, ay - 3); ctx.lineTo(ax, ay + 3); ctx.lineTo(ax + 10, ay + 3); ctx.lineTo(ax + 10, ay + 9);
      ctx.closePath(); ctx.fill();
    }
  });

  // Start & How to Play buttons
  box(ctx, W / 2 - 238, 550, 240, 62, 8, '#d94836', '#f6df9d', 2.5);
  txt(ctx, 'START EXPEDITION', W / 2 - 118, 576, fSans(19, 800), '#fffaf0', 'center');
  txt(ctx, 'PRESS [SPACE / ENTER]', W / 2 - 118, 597, fMono(11), '#fde2c4', 'center');
  addHit('start-game', W / 2 - 238, 550, 240, 62);

  box(ctx, W / 2 + 20, 550, 218, 62, 8, '#f6efe0', '#c59a47', 2.5);
  txt(ctx, 'HOW TO PLAY', W / 2 + 129, 576, fSans(18, 800), '#13262e', 'center');
  txt(ctx, 'CONTROLS & TIDES [H]', W / 2 + 129, 597, fMono(11), '#735a2d', 'center');
  addHit('start-help', W / 2 + 20, 550, 218, 62);

  const best = Math.max(state.ledger.score, state.ledger.bestScore);
  box(ctx, W / 2 - 240, 636, 480, 36, 6, 'rgba(13, 38, 48, 0.88)', '#c59a47');
  txt(ctx, `SAVED LEDGER: ${countUniqueCaught(state.ledger)}/24 SPECIES  •  BEST SCORE ${best.toLocaleString('en-US')}`, W / 2, 654, fMono(12), '#f2e4bd', 'center');

  if (state.showHelp) renderHelpModal(ctx, state, addHit);
}

// ============================================================================
// CATCH RESULT MODAL, HELP MODAL & TOAST
// ============================================================================

function renderCatchModal(ctx, state, addHit) {
  const rec = state.lastCatch, { width: W, height: H } = WORLD_LAYOUT;
  const rarity = RARITY_INFO[rec.species.rarity];
  ctx.fillStyle = 'rgba(8, 22, 29, 0.62)'; ctx.fillRect(0, 0, W, H);

  const mw = 540, mh = 390, mx = (W - mw) / 2, my = (H - mh) / 2 - 14;
  box(ctx, mx, my, mw, mh, 10, '#f6efe0', rarity.color, 3);
  txt(ctx, `${rarity.label} SPECIMEN LANDED${rec.isNewSpecies ? '  •  NEW LEDGER ENTRY!' : ''}${rec.isRecordWeight ? '  •  WEIGHT RECORD!' : ''}`, mx + mw / 2, my + 28, fMono(12, 800), rarity.color, 'center');
  txt(ctx, rec.species.name, mx + mw / 2, my + 60, fSerif(30), '#13262e', 'center');

  box(ctx, mx + 44, my + 86, mw - 88, 128, 7, '#113a48', '#c59a47', 2);
  drawFish(ctx, rec.species, mx + mw / 2, my + 150, {
    size: 1.65, facing: 1, tailWag: state.time * 4,
    highlightGlow: rec.species.rarity === 'legendary' ? '#f5c352' : '#7be8db',
  });

  box(ctx, mx + 44, my + 228, mw - 88, 56, 6, '#ebe1c9');
  [['WEIGHT', `${rec.weight.toFixed(2)} kg`], ['LANE', DEPTH_LANES[rec.species.lane].name], ['MARKET VALUE', `${rec.sellCoins} coins`], ['BASE SCORE', `+${rec.baseScore}`]].forEach(([lbl, val], i) => {
    const cx = mx + 98 + i * 114;
    txt(ctx, lbl, cx, my + 245, fMono(9), '#735a2d', 'center');
    txt(ctx, val, cx, my + 266, fMono(14, 800), '#13262e', 'center');
  });

  const btnY = my + 306;
  box(ctx, mx + 44, btnY, 216, 56, 6, '#c59a47');
  txt(ctx, `SELL (+${rec.sellCoins} COINS)`, mx + 152, btnY + 22, fSans(15, 800), '#13262e', 'center');
  txt(ctx, 'FUND TACKLE UPGRADES [1]', mx + 152, btnY + 42, fMono(10), '#13262e', 'center');
  addHit('catch-sell', mx + 44, btnY, 216, 56);

  box(ctx, mx + mw / 2 + 10, btnY, 216, 56, 6, '#2e8b6a');
  txt(ctx, `KEEP (+${rec.keepBonusScore} SCORE)`, mx + mw / 2 + 118, btnY + 22, fSans(15, 800), '#fffaf0', 'center');
  txt(ctx, 'TROPHY PRESTIGE [2/K]', mx + mw / 2 + 118, btnY + 42, fMono(10), '#fffaf0', 'center');
  addHit('catch-keep', mx + mw / 2 + 10, btnY, 216, 56);
}

function renderHelpModal(ctx, state, addHit) {
  const { width: W, height: H } = WORLD_LAYOUT;
  ctx.fillStyle = 'rgba(8, 22, 29, 0.72)'; ctx.fillRect(0, 0, W, H);
  const mw = 680, mh = 460, mx = (W - mw) / 2, my = (H - mh) / 2;
  box(ctx, mx, my, mw, mh, 10, '#f6efe0', '#c59a47', 3);
  txt(ctx, 'HOW TO PLAY — TIDE LEDGER', mx + 28, my + 38, fSerif(24), '#13262e');

  const lines = [
    ['1. CAST THE SCENT', 'Pick 1 of 6 Spots [Tab] and 1 of 8 Scented Baits [1-8]. Aim Depth Lane [W/S] and Distance [A/D], then press [Space] or click water to cast.'],
    ['2. RIDE THE TIDE', 'Every 3 casts the tide shifts (Flood, Slack, Ebb, Rip). Flood lifts scent plumes upward; Ebb pulls downward; Rip sweeps two lanes deep!'],
    ['3. HOOK THE RARE ONES', 'When your dotted plume enters a lane with matching scent, fish turn and swim along it. Time the green Strike bar, then hold/release [Space] to keep reel tension in the Emerald Green zone.'],
    ['4. THREE LEGENDARIES', 'Golden Koi (Estuary, Shallows, Sweet, Flood Tide) • Sovereign Sunfish (Reef, Midwater, Oily, Ebb Tide) • Abyssal Oarfish (Abyss, Abyss lane, Glowing, Rip Tide).'],
  ];
  lines.forEach(([h, b], i) => {
    const ly = my + 82 + i * 76;
    txt(ctx, h, mx + 28, ly, fSans(13, 800), '#9c671c');
    ctx.fillStyle = '#243a42'; ctx.font = fSans(12, 600); ctx.textAlign = 'left';
    wrapText(ctx, b, mx + 28, ly + 19, mw - 56, 17);
  });

  box(ctx, mx + mw / 2 - 90, my + mh - 58, 180, 40, 6, '#173a46');
  txt(ctx, 'CLOSE [H / ESC]', mx + mw / 2, my + mh - 38, fSans(14, 800), '#f6efe0', 'center');
  addHit('close-help', mx + mw / 2 - 90, my + mh - 58, 180, 40);
}

function renderToast(ctx, text, color = '#c59a47') {
  const tw = Math.min(540, Math.max(240, text.length * 9 + 44));
  const tx = (WORLD_LAYOUT.panelLeft - tw) / 2 + 48;
  box(ctx, tx, 140, tw, 34, 6, 'rgba(13, 38, 48, 0.94)', color, 2);
  txt(ctx, text, tx + tw / 2, 157, fMono(12), '#f6efe0', 'center');
}

function drawLabeledBar(ctx, x, y, w, h, label, ratio, fillCol, valueText) {
  txt(ctx, label, x, y - 6, fSans(10), '#334a52');
  txt(ctx, valueText, x + w, y - 6, fMono(10, 800), '#182b32', 'right');
  box(ctx, x, y + 3, w, h, 4, '#dfd4bc');
  const fw = Math.max(0, Math.min(1, ratio)) * w;
  if (fw > 2) box(ctx, x, y + 3, fw, h, 4, fillCol);
}

function wrapText(ctx, text, x, y, maxW, lineH) {
  let line = '', cy = y;
  for (const word of String(text).split(' ')) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, cy); line = word; cy += lineH;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, cy);
}
