// Procedural WebAudio Synthesizer for TIDE LEDGER.
// Generates cast whoosh, splash, reel clicks, tension creak, bite ping,
// plume callout chime, catch fanfare, and line snap with M mute toggle.

export function createAudioSynth() {
  let ctx = null;
  let muted = false;
  let lastClickAt = 0;
  let lastCreakAt = 0;

  function ensureContext() {
    if (muted) return null;
    if (typeof window === 'undefined') return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) {
      try {
        ctx = new AC();
      } catch {
        return null;
      }
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function makeNoiseBuffer(audioCtx, duration) {
    const sampleRate = audioCtx.sampleRate;
    const len = Math.max(1, Math.floor(sampleRate * duration));
    const buf = audioCtx.createBuffer(1, len, sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  function playTone(freqStart, freqEnd, duration, type = 'sine', gainPeak = 0.12, delay = 0) {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  return {
    isMuted() {
      return muted;
    },
    setMuted(flag) {
      muted = Boolean(flag);
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    castWhoosh() {
      const ac = ensureContext();
      if (!ac) return;
      const now = ac.currentTime;
      const src = ac.createBufferSource();
      src.buffer = makeNoiseBuffer(ac, 0.34);
      const filter = ac.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(420, now);
      filter.frequency.exponentialRampToValueAtTime(1650, now + 0.14);
      filter.frequency.exponentialRampToValueAtTime(340, now + 0.32);
      filter.Q.value = 2.4;

      const gain = ac.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.09);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.33);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ac.destination);
      src.start(now);
    },
    splash() {
      const ac = ensureContext();
      if (!ac) return;
      const now = ac.currentTime;
      const src = ac.createBufferSource();
      src.buffer = makeNoiseBuffer(ac, 0.28);
      const filter = ac.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1400, now);
      filter.frequency.exponentialRampToValueAtTime(220, now + 0.26);

      const gain = ac.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.2, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.27);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ac.destination);
      src.start(now);

      playTone(290, 115, 0.18, 'sine', 0.1);
    },
    plumeCallout() {
      playTone(587.3, 587.3, 0.18, 'triangle', 0.09, 0);
      playTone(880, 880, 0.28, 'sine', 0.1, 0.09);
    },
    bitePing() {
      playTone(720, 960, 0.12, 'triangle', 0.14, 0);
      playTone(960, 1180, 0.18, 'triangle', 0.13, 0.09);
    },
    reelClick() {
      const nowMs = performance.now();
      if (nowMs - lastClickAt < 75) return;
      lastClickAt = nowMs;
      playTone(920, 480, 0.032, 'square', 0.045);
    },
    tensionCreak() {
      const nowMs = performance.now();
      if (nowMs - lastCreakAt < 210) return;
      lastCreakAt = nowMs;
      playTone(175, 132, 0.14, 'sawtooth', 0.065);
    },
    catchChime(isLegendary = false) {
      const notes = isLegendary ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [440, 554.37, 659.25, 880];
      notes.forEach((n, idx) => {
        playTone(n, n * 1.005, 0.3, 'triangle', 0.12, idx * 0.085);
      });
    },
    lineSnap() {
      playTone(440, 75, 0.22, 'sawtooth', 0.16, 0);
      playTone(160, 55, 0.25, 'square', 0.11, 0.04);
    },
    uiTap() {
      playTone(520, 620, 0.055, 'sine', 0.06);
    },
  };
}
