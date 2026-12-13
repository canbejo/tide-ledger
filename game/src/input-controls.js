// Keyboard and Mouse Input Controller for TIDE LEDGER.
// Maps client coordinates cleanly to the 1280x800 virtual canvas and dispatches
// semantic actions to the main game orchestrator.

import { BAITS, WORLD_LAYOUT } from './fish-catalog.js';

export function bindInputControls(canvas, handlers) {
  const keysHeld = new Set();
  let pointerDown = false;
  let hitboxes = [];

  function toCanvasCoords(evt) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = WORLD_LAYOUT.width / Math.max(1, rect.width);
    const scaleY = WORLD_LAYOUT.height / Math.max(1, rect.height);
    return {
      x: (evt.clientX - rect.left) * scaleX,
      y: (evt.clientY - rect.top) * scaleY,
    };
  }

  function findHit(x, y) {
    // Reverse order so top-most overlays/modals win hit-testing
    for (let i = hitboxes.length - 1; i >= 0; i--) {
      const hb = hitboxes[i];
      if (x >= hb.x && x <= hb.x + hb.w && y >= hb.y && y <= hb.y + hb.h) {
        return hb;
      }
    }
    return null;
  }

  function onKeyDown(evt) {
    const code = evt.code;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(code)) {
      evt.preventDefault();
    }

    const firstPress = !keysHeld.has(code);
    keysHeld.add(code);

    if (!firstPress) return;

    if (code === 'KeyM') {
      handlers.onToggleMute();
      return;
    }
    if (code === 'KeyH') {
      handlers.onToggleHelp();
      return;
    }
    if (code === 'KeyJ') {
      handlers.onToggleJournal();
      return;
    }
    if (code === 'Escape') {
      handlers.onEscape();
      return;
    }
    if (code === 'Tab') {
      handlers.onCycleSpot(evt.shiftKey ? -1 : 1);
      return;
    }
    if (code === 'Space' || code === 'Enter') {
      handlers.onPrimaryDown();
      return;
    }
    if (code === 'ArrowUp' || code === 'KeyW') {
      handlers.onAdjustLane(-1);
      return;
    }
    if (code === 'ArrowDown' || code === 'KeyS') {
      handlers.onAdjustLane(1);
      return;
    }
    if (code === 'KeyK') {
      handlers.onCatchChoice('keep');
      return;
    }

    // Keys 1-8 choose baits (or sell/keep on catch screen)
    if (code.startsWith('Digit')) {
      const num = Number(code.slice(5));
      if (num >= 1 && num <= BAITS.length) {
        handlers.onNumberKey(num);
      }
    }
  }

  function onKeyUp(evt) {
    keysHeld.delete(evt.code);
    if (evt.code === 'Space' || evt.code === 'Enter') {
      handlers.onPrimaryUp();
    }
  }

  function onPointerDown(evt) {
    pointerDown = true;
    const pt = toCanvasCoords(evt);
    const hit = findHit(pt.x, pt.y);
    if (!hit) {
      handlers.onPrimaryDown();
      return;
    }

    if (hit.id === 'water-field') {
      handlers.onWaterDown(pt.x, pt.y);
    } else {
      handlers.onHitClick(hit);
    }
  }

  function onPointerMove(evt) {
    const pt = toCanvasCoords(evt);
    const hit = findHit(pt.x, pt.y);
    canvas.style.cursor = hit && hit.id !== 'water-field' ? 'pointer' : 'crosshair';
    if (hit && hit.id === 'water-field') {
      handlers.onWaterHover(pt.x, pt.y);
    }
  }

  function onPointerUp() {
    if (pointerDown) {
      pointerDown = false;
      handlers.onPrimaryUp();
    }
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);

  return {
    setHitboxes(next) {
      hitboxes = next || [];
    },
    isReelingHeld() {
      return pointerDown || keysHeld.has('Space') || keysHeld.has('Enter');
    },
    getHorizontalAxis() {
      let ax = 0;
      if (keysHeld.has('ArrowLeft') || keysHeld.has('KeyA')) ax -= 1;
      if (keysHeld.has('ArrowRight') || keysHeld.has('KeyD')) ax += 1;
      return ax;
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    },
  };
}
