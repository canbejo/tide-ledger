// Original Procedural Canvas Art for TIDE LEDGER:
// Draws all 24 distinct fish species (full color or engraved silhouette)
// plus all nautical HUD/bait/tackle vector icons — zero emoji anywhere.

export function drawFish(ctx, species, x, y, opts = {}) {
  const {
    size = 1.0,
    facing = 1,
    tailWag = 0,
    silhouette = false,
    silhouetteColor = '#183d4a',
    highlightGlow = null,
    angle = 0,
  } = opts;

  const s = size * (species.scale || 1.0);
  const wag = Math.sin(tailWag) * 6;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(facing * s, s);

  if (highlightGlow && !silhouette) {
    ctx.save();
    ctx.shadowColor = highlightGlow;
    ctx.shadowBlur = 18;
    ctx.fillStyle = highlightGlow;
    ctx.globalAlpha = 0.25;
    ctx.beginPath();
    ctx.ellipse(0, 0, 34, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const bodyCol = silhouette ? silhouetteColor : species.bodyColor;
  const bellyCol = silhouette ? silhouetteColor : species.bellyColor;
  const finCol = silhouette ? silhouetteColor : species.finColor;
  const accentCol = silhouette ? silhouetteColor : species.accentColor;

  // Dispatch bespoke silhouette geometry per species shape
  switch (species.shape) {
    case 'oarfish':
      drawOarfishBody(ctx, bodyCol, bellyCol, finCol, accentCol, wag, silhouette);
      break;
    case 'sunfish':
      drawSunfishBody(ctx, bodyCol, bellyCol, finCol, accentCol, wag, silhouette);
      break;
    case 'koi':
      drawKoiBody(ctx, bodyCol, bellyCol, finCol, accentCol, wag, silhouette);
      break;
    case 'ray':
      drawRayBody(ctx, bodyCol, bellyCol, finCol, accentCol, wag, silhouette);
      break;
    case 'angler':
      drawAnglerBody(ctx, bodyCol, bellyCol, finCol, accentCol, wag, silhouette);
      break;
    case 'dragon':
      drawSeadragonBody(ctx, bodyCol, bellyCol, finCol, accentCol, wag, silhouette);
      break;
    case 'moonfish':
      drawMoonfishBody(ctx, bodyCol, bellyCol, finCol, accentCol, wag, silhouette);
      break;
    case 'coelacanth':
      drawCoelacanthBody(ctx, bodyCol, bellyCol, finCol, accentCol, wag, silhouette);
      break;
    case 'pike':
      drawPikeBody(ctx, bodyCol, bellyCol, finCol, accentCol, wag, silhouette);
      break;
    case 'flat':
      drawFlatfishBody(ctx, bodyCol, bellyCol, finCol, accentCol, wag, silhouette);
      break;
    case 'disc':
      drawDiscBody(ctx, bodyCol, bellyCol, finCol, accentCol, wag, silhouette);
      break;
    case 'tuna':
      drawTunaBody(ctx, bodyCol, bellyCol, finCol, accentCol, wag, silhouette);
      break;
    case 'lantern':
      drawLanternBody(ctx, bodyCol, bellyCol, finCol, accentCol, wag, silhouette);
      break;
    case 'grouper':
      drawStandardFish(ctx, 29, 14.5, bodyCol, bellyCol, finCol, accentCol, species.pattern, wag, silhouette, true);
      break;
    case 'slender':
      drawStandardFish(ctx, 28, 7.5, bodyCol, bellyCol, finCol, accentCol, species.pattern, wag, silhouette, false);
      break;
    case 'oval':
      drawStandardFish(ctx, 25, 13.5, bodyCol, bellyCol, finCol, accentCol, species.pattern, wag, silhouette, false);
      break;
    case 'bass':
      drawStandardFish(ctx, 28, 12.2, bodyCol, bellyCol, finCol, accentCol, species.pattern, wag, silhouette, true);
      break;
    default:
      drawStandardFish(ctx, 27, 10.5, bodyCol, bellyCol, finCol, accentCol, species.pattern, wag, silhouette, false);
      break;
  }

  ctx.restore();
}

function drawEye(ctx, x, y, r, silhouette, glow = false) {
  if (silhouette) {
    ctx.fillStyle = 'rgba(246, 239, 224, 0.35)';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.72, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  ctx.fillStyle = glow ? '#b0fff5' : '#f7f1dd';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#132026';
  ctx.beginPath();
  ctx.arc(x + r * 0.22, y, r * 0.56, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x + r * 0.38, y - r * 0.28, r * 0.24, 0, Math.PI * 2);
  ctx.fill();
}

function drawStandardFish(ctx, rx, ry, bodyCol, bellyCol, finCol, accentCol, pattern, wag, silhouette, spikyDorsal) {
  // Tail fin
  ctx.fillStyle = finCol;
  ctx.beginPath();
  ctx.moveTo(-rx + 3, 0);
  ctx.lineTo(-rx - 13, -ry * 0.92 + wag * 0.5);
  ctx.quadraticCurveTo(-rx - 6, wag * 0.3, -rx - 13, ry * 0.92 + wag * 0.5);
  ctx.closePath();
  ctx.fill();

  // Dorsal fin
  ctx.beginPath();
  ctx.moveTo(-rx * 0.45, -ry * 0.78);
  if (spikyDorsal) {
    ctx.lineTo(-rx * 0.15, -ry * 1.42);
    ctx.lineTo(rx * 0.05, -ry * 1.12);
    ctx.lineTo(rx * 0.22, -ry * 1.38);
    ctx.lineTo(rx * 0.44, -ry * 0.74);
  } else {
    ctx.quadraticCurveTo(0, -ry * 1.48, rx * 0.42, -ry * 0.74);
  }
  ctx.closePath();
  ctx.fill();

  // Ventral fin
  ctx.beginPath();
  ctx.moveTo(-rx * 0.38, ry * 0.74);
  ctx.lineTo(-rx * 0.18, ry * 1.24);
  ctx.lineTo(rx * 0.18, ry * 0.78);
  ctx.closePath();
  ctx.fill();

  // Main body
  ctx.fillStyle = bodyCol;
  ctx.beginPath();
  ctx.moveTo(rx, 0);
  ctx.bezierCurveTo(rx * 0.72, -ry, -rx * 0.55, -ry * 1.05, -rx, 0);
  ctx.bezierCurveTo(-rx * 0.55, ry * 1.05, rx * 0.72, ry, rx, 0);
  ctx.closePath();
  ctx.fill();

  if (!silhouette) {
    // Belly shading clipped inside body
    ctx.save();
    ctx.clip();
    ctx.fillStyle = bellyCol;
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    ctx.ellipse(rx * 0.06, ry * 0.62, rx * 0.85, ry * 0.65, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Pattern markings
    drawPatternOverlay(ctx, rx, ry, accentCol, pattern);
    ctx.restore();

    // Subtle ink outline
    ctx.strokeStyle = 'rgba(15, 30, 36, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Pectoral fin + gill curve
    ctx.fillStyle = finCol;
    ctx.globalAlpha = 0.82;
    ctx.beginPath();
    ctx.moveTo(rx * 0.25, ry * 0.15);
    ctx.quadraticCurveTo(-rx * 0.08, ry * 0.72, -rx * 0.18, ry * 0.22);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.strokeStyle = 'rgba(20, 38, 44, 0.5)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(rx * 0.45, 0, ry * 0.52, Math.PI * 0.65, Math.PI * 1.35);
    ctx.stroke();
  }

  drawEye(ctx, rx * 0.62, -ry * 0.18, Math.max(2.6, ry * 0.24), silhouette);
}

function drawPatternOverlay(ctx, rx, ry, accentCol, pattern) {
  ctx.fillStyle = accentCol;
  ctx.strokeStyle = accentCol;
  if (pattern === 'bars') {
    ctx.globalAlpha = 0.55;
    for (let i = -2; i <= 2; i++) {
      ctx.fillRect(i * (rx * 0.28) - 2, -ry, 3.6, ry * 1.25);
    }
  } else if (pattern === 'stripes-horiz') {
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = 1.8;
    for (const dy of [-ry * 0.35, 0, ry * 0.3]) {
      ctx.beginPath();
      ctx.moveTo(-rx * 0.75, dy);
      ctx.lineTo(rx * 0.55, dy);
      ctx.stroke();
    }
  } else if (pattern === 'spots' || pattern === 'mottled') {
    ctx.globalAlpha = 0.6;
    const pts = [[-0.45, -0.2], [-0.15, -0.35], [0.15, -0.18], [-0.25, 0.15], [0.05, 0.2], [0.32, -0.05]];
    for (const [px, py] of pts) {
      ctx.beginPath();
      ctx.arc(px * rx, py * ry, pattern === 'mottled' ? 3.5 : 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pattern === 'spots-line') {
    ctx.globalAlpha = 0.75;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.arc(i * rx * 0.24, -ry * 0.12, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pattern === 'waves') {
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = 2;
    for (let i = -3; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 7, -ry);
      ctx.quadraticCurveTo(i * 7 + 4, -ry * 0.35, i * 7 - 2, 0);
      ctx.stroke();
    }
  } else if (pattern === 'chevron') {
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 2.2;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 9 + 4, -ry * 0.75);
      ctx.lineTo(i * 9 - 2, 0);
      ctx.lineTo(i * 9 + 4, ry * 0.75);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

function drawKoiBody(ctx, bodyCol, bellyCol, finCol, accentCol, wag, silhouette) {
  // Flowing translucent veil tail
  ctx.fillStyle = finCol;
  ctx.beginPath();
  ctx.moveTo(-24, 0);
  ctx.bezierCurveTo(-36, -15 + wag * 0.5, -45, -18 + wag, -47, -9 + wag);
  ctx.quadraticCurveTo(-37, wag * 0.4, -47, 10 + wag);
  ctx.bezierCurveTo(-44, 18 + wag, -34, 14 + wag * 0.5, -24, 0);
  ctx.closePath();
  ctx.fill();

  // Flowing ribbon dorsal & pectoral fins
  ctx.beginPath();
  ctx.moveTo(-16, -10);
  ctx.quadraticCurveTo(2, -23, 14, -9);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(6, 7);
  ctx.quadraticCurveTo(-8, 22, -16, 10);
  ctx.closePath();
  ctx.fill();

  // Plump koi body
  ctx.fillStyle = bodyCol;
  ctx.beginPath();
  ctx.moveTo(31, 1);
  ctx.bezierCurveTo(24, -14, -12, -15, -26, 0);
  ctx.bezierCurveTo(-12, 15, 22, 14, 31, 1);
  ctx.closePath();
  ctx.fill();

  if (!silhouette) {
    ctx.save();
    ctx.clip();
    ctx.fillStyle = bellyCol;
    ctx.beginPath();
    ctx.ellipse(2, 9, 27, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    // Signature vermilion-coral koi patches
    ctx.fillStyle = accentCol;
    ctx.beginPath();
    ctx.ellipse(15, -5, 8, 5, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-6, -4, 9, 6, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-18, 2, 5, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = 'rgba(105, 58, 12, 0.7)';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // Golden whiskers (barbels)
    ctx.strokeStyle = '#f8df94';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(29, 4);
    ctx.quadraticCurveTo(35, 9, 32, 14);
    ctx.moveTo(27, 5);
    ctx.quadraticCurveTo(31, 11, 27, 15);
    ctx.stroke();
  }
  drawEye(ctx, 21, -3, 3.2, silhouette);
}

function drawSunfishBody(ctx, bodyCol, bellyCol, finCol, accentCol, wag, silhouette) {
  // Iconic tall dorsal & anal paddle fins
  ctx.fillStyle = finCol;
  ctx.beginPath();
  ctx.moveTo(-10, -14);
  ctx.lineTo(-16 + wag * 0.25, -34);
  ctx.quadraticCurveTo(-4, -30, 4, -15);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-10, 14);
  ctx.lineTo(-16 - wag * 0.25, 34);
  ctx.quadraticCurveTo(-4, 30, 4, 15);
  ctx.closePath();
  ctx.fill();

  // Scalloped rudder tail (clavus)
  ctx.fillStyle = bodyCol;
  ctx.beginPath();
  ctx.moveTo(24, 0);
  ctx.bezierCurveTo(22, -19, -8, -21, -22, -11);
  ctx.quadraticCurveTo(-28, -5, -24, 0);
  ctx.quadraticCurveTo(-28, 5, -22, 11);
  ctx.bezierCurveTo(-8, 21, 22, 19, 24, 0);
  ctx.closePath();
  ctx.fill();

  if (!silhouette) {
    ctx.save();
    ctx.clip();
    ctx.fillStyle = bellyCol;
    ctx.beginPath();
    ctx.ellipse(4, 12, 22, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    // Brass sun-ray arcs
    ctx.strokeStyle = accentCol;
    ctx.lineWidth = 1.8;
    ctx.globalAlpha = 0.72;
    for (let a = -0.7; a <= 0.7; a += 0.35) {
      ctx.beginPath();
      ctx.moveTo(-18, a * 12);
      ctx.lineTo(10, a * 18);
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(20, 40, 50, 0.65)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
  drawEye(ctx, 13, -4, 3.6, silhouette);
}

function drawOarfishBody(ctx, bodyCol, bellyCol, finCol, accentCol, wag, silhouette) {
  // Crown plume crest
  ctx.fillStyle = finCol;
  ctx.beginPath();
  ctx.moveTo(20, -7);
  ctx.quadraticCurveTo(25, -24, 14, -22);
  ctx.quadraticCurveTo(18, -12, 10, -18);
  ctx.quadraticCurveTo(12, -8, 4, -7);
  ctx.closePath();
  ctx.fill();

  // Full-length crimson dorsal ribbon
  ctx.beginPath();
  ctx.moveTo(16, -6);
  ctx.bezierCurveTo(0, -15 + wag * 0.2, -20, -11 - wag * 0.3, -42, -5 + wag * 0.5);
  ctx.lineTo(-42, 1 + wag * 0.5);
  ctx.lineTo(16, -2);
  ctx.closePath();
  ctx.fill();

  // Serpentine silver ribbon body
  ctx.fillStyle = bodyCol;
  ctx.beginPath();
  ctx.moveTo(27, -1);
  ctx.bezierCurveTo(14, -8, -8, -5 + wag * 0.3, -44, -2 + wag * 0.7);
  ctx.lineTo(-46, 2 + wag * 0.7);
  ctx.bezierCurveTo(-8, 7 + wag * 0.3, 14, 8, 27, 2);
  ctx.closePath();
  ctx.fill();

  if (!silhouette) {
    // Bioluminescent dots along lateral line
    ctx.fillStyle = accentCol;
    for (let i = -34; i <= 14; i += 8) {
      ctx.beginPath();
      ctx.arc(i, Math.sin(i * 0.14) * 1.5, 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(30, 55, 70, 0.5)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }
  drawEye(ctx, 20, -1, 3.0, silhouette, true);
}

function drawRayBody(ctx, bodyCol, bellyCol, finCol, accentCol, wag, silhouette) {
  // Whip tail
  ctx.strokeStyle = finCol;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-16, 0);
  ctx.quadraticCurveTo(-32, wag * 0.7, -45, wag * 0.4);
  ctx.stroke();

  // Sweeping wings
  ctx.fillStyle = bodyCol;
  ctx.beginPath();
  ctx.moveTo(26, 0);
  ctx.quadraticCurveTo(10, -24 + wag * 0.35, -18, -11);
  ctx.lineTo(-22, 0);
  ctx.lineTo(-18, 11);
  ctx.quadraticCurveTo(10, 24 - wag * 0.35, 26, 0);
  ctx.closePath();
  ctx.fill();

  if (!silhouette) {
    ctx.fillStyle = accentCol;
    for (const [px, py] of [[-4, -8], [4, -10], [8, -4], [-4, 8], [4, 10], [8, 4], [-6, 0]]) {
      ctx.beginPath();
      ctx.arc(px, py, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  drawEye(ctx, 16, -4, 2.4, silhouette);
}

function drawAnglerBody(ctx, bodyCol, bellyCol, finCol, accentCol, wag, silhouette) {
  // Bioluminescent esca lure stalk
  ctx.strokeStyle = silhouette ? bodyCol : '#8da3ad';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(14, -12);
  ctx.quadraticCurveTo(28, -26, 33, -10);
  ctx.stroke();

  ctx.fillStyle = silhouette ? bodyCol : accentCol;
  ctx.beginPath();
  ctx.arc(33, -9, silhouette ? 3.2 : 4.2, 0, Math.PI * 2);
  ctx.fill();

  // Tail
  ctx.fillStyle = finCol;
  ctx.beginPath();
  ctx.moveTo(-19, 0);
  ctx.lineTo(-33, -10 + wag * 0.5);
  ctx.lineTo(-33, 10 + wag * 0.5);
  ctx.closePath();
  ctx.fill();

  // Bulbous abyssal body
  ctx.fillStyle = bodyCol;
  ctx.beginPath();
  ctx.ellipse(2, 0, 22, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  if (!silhouette) {
    // Fierce jaw & teeth
    ctx.strokeStyle = '#efe8d5';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(12, 8);
    ctx.lineTo(23, 3);
    ctx.stroke();
    for (let tx = 14; tx <= 21; tx += 3.5) {
      ctx.beginPath();
      ctx.moveTo(tx, 7);
      ctx.lineTo(tx + 1, 2);
      ctx.stroke();
    }
  }
  drawEye(ctx, 14, -5, 3.0, silhouette, true);
}

function drawSeadragonBody(ctx, bodyCol, bellyCol, finCol, accentCol, wag, silhouette) {
  // Leafy kelp appendages
  ctx.fillStyle = finCol;
  for (const [lx, ly, ang] of [[-8, -11, -0.5], [4, -12, -0.2], [-18, 9, 0.6], [2, 11, 0.3]]) {
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(ang + wag * 0.03);
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Arched dragon body & tubular snout
  ctx.fillStyle = bodyCol;
  ctx.beginPath();
  ctx.moveTo(32, -2);
  ctx.lineTo(18, -5);
  ctx.quadraticCurveTo(2, -13, -12, -5);
  ctx.quadraticCurveTo(-28, 3, -38, 10 + wag * 0.5);
  ctx.quadraticCurveTo(-24, 10, -10, 5);
  ctx.quadraticCurveTo(6, 9, 18, 1);
  ctx.lineTo(32, 1);
  ctx.closePath();
  ctx.fill();

  if (!silhouette) {
    ctx.fillStyle = accentCol;
    for (let i = -14; i <= 10; i += 6) {
      ctx.beginPath();
      ctx.arc(i, -2, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  drawEye(ctx, 18, -2, 2.5, silhouette);
}

function drawMoonfishBody(ctx, bodyCol, bellyCol, finCol, accentCol, wag, silhouette) {
  // Swept scarlet sickle fins
  ctx.fillStyle = finCol;
  ctx.beginPath();
  ctx.moveTo(6, -15);
  ctx.quadraticCurveTo(-8, -28, -18, -14);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(8, 13);
  ctx.quadraticCurveTo(-6, 27, -18, 13);
  ctx.closePath();
  ctx.fill();
  // Forked tail
  ctx.beginPath();
  ctx.moveTo(-22, 0);
  ctx.lineTo(-35, -13 + wag * 0.5);
  ctx.lineTo(-28, 0);
  ctx.lineTo(-35, 13 + wag * 0.5);
  ctx.closePath();
  ctx.fill();

  // Round silvery-coral disc body
  ctx.fillStyle = bodyCol;
  ctx.beginPath();
  ctx.ellipse(0, 0, 24, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  if (!silhouette) {
    ctx.save();
    ctx.clip();
    ctx.fillStyle = bellyCol;
    ctx.beginPath();
    ctx.ellipse(4, 9, 22, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = accentCol;
    for (const [sx, sy] of [[-10, -4], [-2, -8], [6, -2], [-6, 6], [4, 8], [-14, 4]]) {
      ctx.beginPath();
      ctx.arc(sx, sy, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  drawEye(ctx, 14, -3, 3.4, silhouette);
}

function drawCoelacanthBody(ctx, bodyCol, bellyCol, finCol, accentCol, wag, silhouette) {
  // Lobed triple-fan prehistoric tail
  ctx.fillStyle = finCol;
  ctx.beginPath();
  ctx.moveTo(-22, 0);
  ctx.lineTo(-36, -13 + wag * 0.4);
  ctx.lineTo(-42, wag * 0.5);
  ctx.lineTo(-36, 13 + wag * 0.4);
  ctx.closePath();
  ctx.fill();

  // Lobed fins
  for (const [fx, fy] of [[-8, -14], [6, -14], [-8, 14], [6, 13]]) {
    ctx.beginPath();
    ctx.ellipse(fx, fy, 7, 4, fy < 0 ? -0.4 : 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = bodyCol;
  ctx.beginPath();
  ctx.ellipse(2, 0, 28, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  if (!silhouette) {
    ctx.fillStyle = accentCol;
    for (let x = -18; x <= 14; x += 6) {
      for (const y of [-5, 3]) {
        ctx.beginPath();
        ctx.arc(x + (y > 0 ? 2 : 0), y, 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  drawEye(ctx, 20, -3, 3.0, silhouette, true);
}

function drawPikeBody(ctx, bodyCol, bellyCol, finCol, accentCol, wag, silhouette) {
  ctx.fillStyle = finCol;
  ctx.beginPath();
  ctx.moveTo(-28, 0);
  ctx.lineTo(-40, -10 + wag * 0.4);
  ctx.lineTo(-34, 0);
  ctx.lineTo(-40, 10 + wag * 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-18, -6);
  ctx.lineTo(-10, -13);
  ctx.lineTo(-4, -6);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = bodyCol;
  ctx.beginPath();
  ctx.moveTo(36, 0);
  ctx.lineTo(18, -7);
  ctx.lineTo(-29, -5);
  ctx.lineTo(-29, 5);
  ctx.lineTo(18, 7);
  ctx.closePath();
  ctx.fill();

  if (!silhouette) {
    ctx.save();
    ctx.clip();
    ctx.fillStyle = bellyCol;
    ctx.fillRect(-30, 1, 66, 8);
    drawPatternOverlay(ctx, 30, 7, accentCol, 'bars');
    ctx.restore();
  }
  drawEye(ctx, 22, -2, 2.5, silhouette);
}

function drawFlatfishBody(ctx, bodyCol, bellyCol, finCol, accentCol, wag, silhouette) {
  ctx.fillStyle = finCol;
  ctx.beginPath();
  ctx.ellipse(-2, 0, 27, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = bodyCol;
  ctx.beginPath();
  ctx.ellipse(1, 0, 24, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-24, 0);
  ctx.lineTo(-35, -8 + wag * 0.4);
  ctx.lineTo(-35, 8 + wag * 0.4);
  ctx.closePath();
  ctx.fill();

  if (!silhouette) {
    ctx.save();
    ctx.clip();
    drawPatternOverlay(ctx, 24, 13, accentCol, 'mottled');
    ctx.restore();
  }
  drawEye(ctx, 15, -4, 2.3, silhouette);
  drawEye(ctx, 13, 2, 2.1, silhouette);
}

function drawDiscBody(ctx, bodyCol, bellyCol, finCol, accentCol, wag, silhouette) {
  ctx.fillStyle = finCol;
  ctx.beginPath();
  ctx.moveTo(-16, 0);
  ctx.lineTo(-28, -11 + wag * 0.4);
  ctx.lineTo(-24, 0);
  ctx.lineTo(-28, 11 + wag * 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-10, -13);
  ctx.quadraticCurveTo(2, -23, 12, -11);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = bodyCol;
  ctx.beginPath();
  ctx.ellipse(2, 0, 20, 15, 0, 0, Math.PI * 2);
  ctx.fill();

  if (!silhouette) {
    ctx.save();
    ctx.clip();
    ctx.fillStyle = bellyCol;
    ctx.beginPath();
    ctx.ellipse(2, 9, 19, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    drawPatternOverlay(ctx, 20, 15, accentCol, 'chevron');
    ctx.restore();
  }
  drawEye(ctx, 13, -3, 2.8, silhouette);
}

function drawTunaBody(ctx, bodyCol, bellyCol, finCol, accentCol, wag, silhouette) {
  ctx.fillStyle = finCol;
  ctx.beginPath();
  ctx.moveTo(-25, 0);
  ctx.lineTo(-38, -14 + wag * 0.45);
  ctx.lineTo(-31, 0);
  ctx.lineTo(-38, 14 + wag * 0.45);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-4, -11);
  ctx.lineTo(6, -19);
  ctx.lineTo(10, -10);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = bodyCol;
  ctx.beginPath();
  ctx.moveTo(31, 0);
  ctx.bezierCurveTo(22, -13, -12, -13, -27, 0);
  ctx.bezierCurveTo(-12, 13, 22, 13, 31, 0);
  ctx.closePath();
  ctx.fill();

  if (!silhouette) {
    ctx.save();
    ctx.clip();
    ctx.fillStyle = bellyCol;
    ctx.fillRect(-30, 1, 64, 14);
    drawPatternOverlay(ctx, 28, 12, accentCol, 'waves');
    ctx.restore();
  }
  drawEye(ctx, 21, -2, 2.8, silhouette);
}

function drawLanternBody(ctx, bodyCol, bellyCol, finCol, accentCol, wag, silhouette) {
  drawStandardFish(ctx, 24, 10, bodyCol, bellyCol, finCol, accentCol, 'none', wag, silhouette, false);
  if (!silhouette) {
    ctx.fillStyle = accentCol;
    for (let x = -14; x <= 10; x += 6) {
      ctx.beginPath();
      ctx.arc(x, 5, 1.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/**
 * Draws crisp vector icons for baits and HUD elements (strictly zero emoji).
 */
export function drawBaitIcon(ctx, iconType, x, y, r, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = '#1d2a2f';
  ctx.lineWidth = 1.4;

  switch (iconType) {
    case 'jar':
      ctx.beginPath();
      ctx.roundRect(-r * 0.62, -r * 0.55, r * 1.24, r * 1.25, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#c59a47';
      ctx.fillRect(-r * 0.52, -r * 0.82, r * 1.04, r * 0.3);
      ctx.strokeRect(-r * 0.52, -r * 0.82, r * 1.04, r * 0.3);
      break;
    case 'droplet':
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.88);
      ctx.bezierCurveTo(r * 0.78, -r * 0.05, r * 0.72, r * 0.82, 0, r * 0.82);
      ctx.bezierCurveTo(-r * 0.72, r * 0.82, -r * 0.78, -r * 0.05, 0, -r * 0.88);
      ctx.fill();
      ctx.stroke();
      break;
    case 'chum':
      ctx.beginPath();
      ctx.moveTo(-r * 0.75, -r * 0.25);
      ctx.lineTo(0, -r * 0.78);
      ctx.lineTo(r * 0.78, -r * 0.15);
      ctx.lineTo(r * 0.52, r * 0.72);
      ctx.lineTo(-r * 0.58, r * 0.62);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    case 'lantern':
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.68, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'shell':
      ctx.beginPath();
      ctx.arc(0, r * 0.25, r * 0.8, Math.PI, 0);
      ctx.lineTo(0, r * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    case 'leaf':
      ctx.beginPath();
      ctx.moveTo(-r * 0.65, r * 0.65);
      ctx.quadraticCurveTo(-r * 0.55, -r * 0.65, r * 0.72, -r * 0.72);
      ctx.quadraticCurveTo(r * 0.55, r * 0.55, -r * 0.65, r * 0.65);
      ctx.fill();
      ctx.stroke();
      break;
    case 'shrimp':
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.68, -Math.PI * 0.85, Math.PI * 0.45);
      ctx.lineWidth = r * 0.42;
      ctx.strokeStyle = color;
      ctx.stroke();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = '#1d2a2f';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.68, -Math.PI * 0.85, Math.PI * 0.45);
      ctx.stroke();
      break;
    case 'ink':
      for (const [dx, dy, dr] of [[0, 0, 0.58], [0.48, -0.36, 0.28], [-0.46, 0.36, 0.26], [0.42, 0.44, 0.22]]) {
        ctx.beginPath();
        ctx.arc(dx * r, dy * r, dr * r, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
  }
  ctx.restore();
}

export function drawHudIcon(ctx, type, x, y, r, color = '#c59a47') {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.8;

  if (type === 'coin') {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = '#e4b84d';
    ctx.fill();
    ctx.strokeStyle = '#8b621a';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.58, 0, Math.PI * 2);
    ctx.stroke();
  } else if (type === 'book') {
    ctx.fillStyle = '#f6efe0';
    ctx.strokeStyle = color;
    ctx.fillRect(-r * 0.82, -r * 0.72, r * 1.64, r * 1.44);
    ctx.strokeRect(-r * 0.82, -r * 0.72, r * 1.64, r * 1.44);
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.72);
    ctx.lineTo(0, r * 0.72);
    ctx.stroke();
  } else if (type === 'speaker' || type === 'muted') {
    ctx.beginPath();
    ctx.moveTo(-r * 0.75, -r * 0.3);
    ctx.lineTo(-r * 0.3, -r * 0.3);
    ctx.lineTo(r * 0.22, -r * 0.72);
    ctx.lineTo(r * 0.22, r * 0.72);
    ctx.lineTo(-r * 0.3, r * 0.3);
    ctx.lineTo(-r * 0.75, r * 0.3);
    ctx.closePath();
    ctx.fill();
    if (type === 'speaker') {
      ctx.beginPath();
      ctx.arc(r * 0.32, 0, r * 0.42, -0.7, 0.7);
      ctx.stroke();
    } else {
      ctx.strokeStyle = '#d95340';
      ctx.beginPath();
      ctx.moveTo(r * 0.35, -r * 0.42);
      ctx.lineTo(r * 0.9, r * 0.42);
      ctx.moveTo(r * 0.9, -r * 0.42);
      ctx.lineTo(r * 0.35, r * 0.42);
      ctx.stroke();
    }
  } else if (type === 'compass') {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.8);
    ctx.lineTo(r * 0.28, 0);
    ctx.lineTo(0, r * 0.8);
    ctx.lineTo(-r * 0.28, 0);
    ctx.closePath();
    ctx.fill();
  } else if (type === 'crown') {
    ctx.beginPath();
    ctx.moveTo(-r * 0.8, r * 0.5);
    ctx.lineTo(-r * 0.8, -r * 0.35);
    ctx.lineTo(-r * 0.32, r * 0.05);
    ctx.lineTo(0, -r * 0.65);
    ctx.lineTo(r * 0.32, r * 0.05);
    ctx.lineTo(r * 0.8, -r * 0.35);
    ctx.lineTo(r * 0.8, r * 0.5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}
