/**
 * Clicker UI — Geiger-style press-and-hold button
 * Requirements: 4.1–4.4
 */

import { clickRate, scheduleClicks } from '../core/clicks';
import { mulberry32 } from '../core/rng';
import type { Band } from '../core/types';

interface ClickerState {
  isPressed: boolean;
  audioContext: AudioContext | null;
  currentBand: Band | null;
  holdStartTime: number;
  animationId: number | null;
  noiseBuffer: AudioBuffer | null;
  bandpassNode: BiquadFilterNode | null;
  gainNode: GainNode | null;
  oscillators: OscillatorNode[];
  envelopes: GainNode[];
}

let clickerState: ClickerState = {
  isPressed: false,
  audioContext: null,
  currentBand: null,
  holdStartTime: 0,
  animationId: null,
  noiseBuffer: null,
  bandpassNode: null,
  gainNode: null,
  oscillators: [],
  envelopes: [],
};

/**
 * Check if reduced motion is enabled
 */
function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Check if sound is enabled
 */
function isSoundEnabled(): boolean {
  const setting = localStorage.getItem('unseen-sound-enabled');
  return setting !== 'false'; // Default to true
}

/**
 * Check if vibration is available and enabled
 */
function canVibrate(): boolean {
  return !prefersReducedMotion() && 'vibrate' in navigator;
}

/**
 * Initialize or get the Web Audio context
 */
function getAudioContext(): AudioContext {
  if (clickerState.audioContext) {
    return clickerState.audioContext;
  }
  const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
  clickerState.audioContext = ctx;
  return ctx;
}

/**
 * Create a noise buffer for clicks
 */
function createNoiseBuffer(ctx: AudioContext, duration: number = 0.008): AudioBuffer {
  if (clickerState.noiseBuffer) {
    return clickerState.noiseBuffer;
  }

  const sampleRate = ctx.sampleRate;
  const length = sampleRate * duration;
  const noiseBuffer = ctx.createBuffer(1, length, sampleRate);
  const data = noiseBuffer.getChannelData(0);

  // Fill with white noise
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }

  clickerState.noiseBuffer = noiseBuffer;
  return noiseBuffer;
}

/**
 * Schedule and play a single click
 */
function playClick(ctx: AudioContext, timeOffset: number): void {
  if (!isSoundEnabled()) return;

  const noiseBuffer = createNoiseBuffer(ctx, 0.008);
  const bandpassNode = ctx.createBiquadFilter();
  bandpassNode.type = 'bandpass';
  bandpassNode.frequency.value = 3200; // 3.2 kHz center
  bandpassNode.Q.value = 2;

  const envelope = ctx.createGain();
  envelope.gain.setValueAtTime(0.3, ctx.currentTime + timeOffset);
  envelope.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + timeOffset + 0.008);

  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer;
  source.connect(bandpassNode);
  bandpassNode.connect(envelope);
  envelope.connect(ctx.destination);

  source.start(ctx.currentTime + timeOffset);
  source.stop(ctx.currentTime + timeOffset + 0.008);
}

/**
 * Play vibration if enabled
 */
function vibrate(duration: number): void {
  if (!canVibrate()) return;

  // Vibration is capped at 4/s, so for high band rates we sample
  const vibrationDuration = Math.min(duration * 1000, 100);
  navigator.vibrate(vibrationDuration);
}

/**
 * Schedule clicks for the hold duration
 */
function scheduleClicksForHold(band: Band | null, duration: number): void {
  if (!isSoundEnabled() || band === null) return;

  const ctx = getAudioContext();
  const rate = clickRate(band);

  // Create a seeded RNG for reproducibility
  const rng = mulberry32(Date.now());

  // Schedule clicks with look-ahead chunks
  const chunkSize = 0.25; // 250ms look-ahead
  const totalChunks = Math.ceil(duration / chunkSize);

  let processedDuration = 0;

  const processChunk = (): void => {
    if (!clickerState.isPressed || processedDuration >= duration) {
      return;
    }

    const chunkStart = processedDuration;
    const chunkEnd = Math.min(chunkStart + chunkSize, duration);
    const chunkDuration = chunkEnd - chunkStart;

    // Schedule clicks for this chunk
    const times = scheduleClicks(rate, chunkDuration, rng);
    times.forEach(time => {
      const absoluteTime = ctx.currentTime + chunkStart + time;
      playClick(ctx, chunkStart + time);

      // Vibration
      if (rate <= 4) {
        // Only vibrate for rates <= 4/s
        vibrate(16); // 16ms vibration per click
      }
    });

    processedDuration = chunkEnd;

    if (processedDuration < duration && clickerState.isPressed) {
      setTimeout(processChunk, chunkSize * 1000 * 0.8); // Schedule next chunk a bit early
    }
  };

  processChunk();
}

/**
 * Stop all audio and vibration
 */
function stopAudio(): void {
  if (clickerState.audioContext) {
    // Stop all oscillators
    clickerState.oscillators.forEach(osc => {
      try {
        osc.stop();
      } catch (e) {
        // Already stopped
      }
    });
    clickerState.oscillators = [];

    // Stop all envelope nodes (they'll fade out)
    clickerState.envelopes.forEach(env => {
      try {
        env.gain.cancelScheduledValues(clickerState.audioContext!.currentTime);
        env.gain.setValueAtTime(0, clickerState.audioContext!.currentTime);
      } catch (e) {
        // Already stopped
      }
    });
    clickerState.envelopes = [];
  }

  // Stop vibration
  if (canVibrate()) {
    navigator.vibrate(0);
  }
}

/**
 * Update the rate display
 */
function updateRateDisplay(): void {
  const rateEl = document.getElementById('click-rate-display');
  if (!rateEl || clickerState.currentBand === null) {
    if (rateEl) rateEl.textContent = '— clicks/sec';
    return;
  }

  const rate = clickRate(clickerState.currentBand);
  const bandWord = ['quiet', 'stirring', 'restless', 'haunting', 'screaming'][clickerState.currentBand];
  rateEl.textContent = `${rate.toFixed(1)}/s — ${bandWord}`;
}

/**
 * Handle button press
 */
function handlePressStart(band: Band | null): void {
  if (clickerState.isPressed) return;

  clickerState.isPressed = true;
  clickerState.currentBand = band;
  clickerState.holdStartTime = performance.now();

  updateRateDisplay();

  if (isSoundEnabled()) {
    // Ensure audio context is running
    const ctx = getAudioContext();
    if (ctx.state === 'suspended') {
      ctx.resume();
    }
  }

  // Start scheduling clicks
  scheduleClicksForHold(band, 60); // Schedule for up to 60 seconds
}

/**
 * Handle button release
 */
function handlePressEnd(): void {
  if (!clickerState.isPressed) return;

  clickerState.isPressed = false;
  clickerState.currentBand = null;
  clickerState.holdStartTime = 0;

  stopAudio();
  updateRateDisplay();
}

/**
 * Initialize the clicker button and audio system
 */
export function initClicker(): void {
  const panel = document.getElementById('clicker-panel');
  if (!panel) return;

  panel.innerHTML = `
    <div class="clicker-container">
      <p style="font-size: 11px; color: #999; text-align: center;">Press and hold (or use Space)</p>
      
      <button id="hold-button" class="hold-button" aria-label="Hold to listen">
        LISTEN
      </button>
      
      <div class="click-rate" id="click-rate-display">— clicks/sec</div>
      
      <p style="font-size: 9px; color: #999; text-align: center; margin-top: 8px;">Click rate based on current readings.</p>
      
      <label style="font-size: 11px; color: #999; display: flex; gap: 8px; align-items: center; justify-content: center;">
        <input 
          type="checkbox" 
          id="sound-toggle" 
          ${isSoundEnabled() ? 'checked' : ''}
          aria-label="Toggle sound"
        />
        Sound on
      </label>
    </div>
  `;

  const button = document.getElementById('hold-button') as HTMLButtonElement;
  const soundToggle = document.getElementById('sound-toggle') as HTMLInputElement;

  if (!button) return;

  // Handle sound toggle
  if (soundToggle) {
    soundToggle.addEventListener('change', (e) => {
      const enabled = (e.target as HTMLInputElement).checked;
      localStorage.setItem('unseen-sound-enabled', String(enabled));
    });
  }

  // Pointer events for touch/mouse
  button.addEventListener('pointerdown', (e) => {
    if (e.button === 0 || e.pointerType === 'touch') {
      e.preventDefault();
      e.stopPropagation();
      handlePressStart(0); // Will be updated when assessment is available
    }
  });

  button.addEventListener('pointerup', () => {
    handlePressEnd();
  });

  button.addEventListener('pointercancel', () => {
    handlePressEnd();
  });

  button.addEventListener('pointerleave', () => {
    if (clickerState.isPressed) {
      handlePressEnd();
    }
  });

  // Space key for keyboard
  document.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && !clickerState.isPressed) {
      e.preventDefault();
      handlePressStart(0); // Will be updated when assessment is available
    }
  });

  document.addEventListener('keyup', (e) => {
    if (e.code === 'Space' && clickerState.isPressed) {
      e.preventDefault();
      handlePressEnd();
    }
  });
}

/**
 * Update clicker with current band
 */
export function updateClicker(band: Band | null): void {
  clickerState.currentBand = band;

  if (clickerState.isPressed) {
    // If currently holding, we might need to reschedule
    // For now, just update the display
    updateRateDisplay();
  } else {
    updateRateDisplay();
  }
}

/**
 * Stop all audio (for cleanup)
 */
export function stopClicker(): void {
  handlePressEnd();
}
