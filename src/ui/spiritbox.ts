/**
 * Spirit box UI — forecast sweep and quiet window finder
 * Requirements: 5.1–5.5
 */

import type { Forecast, Band } from '../core/types';
import { quietWindow, windowIcs } from '../core/window';

interface SpiritboxState {
  isSweeping: boolean;
  forecast: Forecast | null;
  nowIndex: number;
  currentHourIndex: number;
  audioContext: AudioContext | null;
  noiseSource: AudioBufferSourceNode | null;
  bandpassNode: BiquadFilterNode | null;
  gainNode: GainNode | null;
  durationMinutes: number;
  awakeStart: number;
  awakeEnd: number;
  includeUv: boolean;
  lockedWindowIndex: number | null;
  animationId: number | null;
}

let spiritboxState: SpiritboxState = {
  isSweeping: false,
  forecast: null,
  nowIndex: 0,
  currentHourIndex: 0,
  audioContext: null,
  noiseSource: null,
  bandpassNode: null,
  gainNode: null,
  durationMinutes: 60,
  awakeStart: 7,
  awakeEnd: 21,
  includeUv: true,
  lockedWindowIndex: null,
  animationId: null,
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
  return setting !== 'false';
}

/**
 * Initialize or get the Web Audio context
 */
function getAudioContext(): AudioContext {
  if (spiritboxState.audioContext) {
    return spiritboxState.audioContext;
  }
  const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
  spiritboxState.audioContext = ctx;
  return ctx;
}

/**
 * Create a noise buffer for static
 * @param ctx AudioContext
 * @param durationSeconds Duration in seconds (clamped to max 10 seconds)
 */
function createNoiseBuffer(ctx: AudioContext, durationSeconds: number = 2): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  // Clamp to max 10 seconds to avoid huge buffers
  const clampedDuration = Math.min(Math.max(durationSeconds, 0.1), 10);
  const length = sampleRate * clampedDuration;
  const noiseBuffer = ctx.createBuffer(1, length, sampleRate);
  const data = noiseBuffer.getChannelData(0);

  // Fill with pink-ish noise
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }

  return noiseBuffer;
}

/**
 * Play the "station found" tone
 */
function playStationFoundTone(ctx: AudioContext): void {
  if (!isSoundEnabled()) return;

  const gainNode = ctx.createGain();
  gainNode.connect(ctx.destination);
  gainNode.gain.setValueAtTime(0.15, ctx.currentTime);
  gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);

  // Two-note tone: 1200 Hz then 1600 Hz
  const osc1 = ctx.createOscillator();
  osc1.type = 'sine';
  osc1.frequency.setValueAtTime(1200, ctx.currentTime);
  osc1.connect(gainNode);
  osc1.start(ctx.currentTime);
  osc1.stop(ctx.currentTime + 0.15);

  const osc2 = ctx.createOscillator();
  osc2.type = 'sine';
  osc2.frequency.setValueAtTime(1600, ctx.currentTime + 0.15);
  osc2.connect(gainNode);
  osc2.start(ctx.currentTime + 0.15);
  osc2.stop(ctx.currentTime + 0.3);
}

/**
 * Speak the quiet window sentence through the radio
 */
async function speakWindowSentence(sentence: string): Promise<void> {
  if (!isSoundEnabled()) return;
  if (!(window as any).speechSynthesis) return;

  const ctx = getAudioContext();

  // Create a band-pass filter to simulate radio voice
  const bandpass = ctx.createBiquadFilter();
  bandpass.type = 'bandpass';
  bandpass.frequency.value = 1500;
  bandpass.Q.value = 2;

  // Use native speech synthesis
  const utterance = new SpeechSynthesisUtterance(sentence);
  utterance.rate = 0.9; // Slightly slower
  (window as any).speechSynthesis.speak(utterance);
}

/**
 * Update the dial sweep animation
 */
function updateDialSweep(progress: number): void {
  if (spiritboxState.lockedWindowIndex !== null) {
    return; // Don't sweep if locked
  }

  // Clamp progress to [0, 1] to handle cases where currentTime < startTime
  progress = Math.max(0, Math.min(1, progress));

  const slots = document.querySelectorAll('.hour-slot');
  const totalSlots = slots.length;
  const currentFrontIndex = Math.floor(progress * totalSlots);
  
  slots.forEach((slot, idx) => {
    if (idx < currentFrontIndex) {
      slot.classList.add('active');
      slot.classList.remove('front');
    } else {
      slot.classList.remove('active', 'front');
    }
  });
  
  // Add front highlight to the current sweep front cell (only if not in reduced motion and index is valid)
  if (!prefersReducedMotion() && currentFrontIndex >= 0 && currentFrontIndex < totalSlots) {
    slots[currentFrontIndex].classList.add('front');
  }
}

/**
 * Find and display the quiet window
 */
function displayQuietWindow(): void {
  if (!spiritboxState.forecast) return;

  const windows = quietWindow(spiritboxState.forecast, spiritboxState.durationMinutes, spiritboxState.nowIndex, {
    awake: [spiritboxState.awakeStart, spiritboxState.awakeEnd],
    uvHours: [6, 18],
    horizon: 48,
    includeUv: spiritboxState.includeUv,
  });

  if (windows.length === 0) {
    const infoEl = document.getElementById('window-info');
    if (infoEl) {
      infoEl.innerHTML = '<p>No quiet window found in the next 48 hours.</p>';
    }
    return;
  }

  const best = windows[0];
  spiritboxState.lockedWindowIndex = best.startIndex;

  // Highlight the locked window
  const nowIndex = spiritboxState.nowIndex;
  const slots = document.querySelectorAll('.hour-slot');
  slots.forEach((slot, idx) => {
    const absoluteIndex = nowIndex + idx;
    if (absoluteIndex >= best.startIndex && absoluteIndex < best.startIndex + best.hours) {
      slot.classList.add('locked');
    } else {
      slot.classList.remove('locked', 'active');
    }
  });

  // Get real local times from the forecast
  const startTimeStr = spiritboxState.forecast.hourly.time[best.startIndex];
  const endIndex = Math.min(best.startIndex + best.hours, spiritboxState.forecast.hourly.time.length - 1);
  const endTimeStr = spiritboxState.forecast.hourly.time[endIndex];
  
  // Parse ISO local time strings (e.g., "2026-11-29T06:00") as UTC to preserve forecast's local hours
  // The forecast.hourly.time values are local wall-clock strings without timezone offset.
  // Using UTC prevents shifting into browser's timezone.
  const startDate = new Date(startTimeStr + 'Z');
  const endDate = new Date(endTimeStr + 'Z');
  
  // Format with weekday and time using UTC to show forecast's local hours
  const startWeekday = startDate.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
  const startTime = startDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'UTC' });
  const endTime = endDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'UTC' });
  
  const windowLabel = `${startWeekday} ${startTime}–${endTime}`;
  const durationLabel = `${best.hours} ${best.hours === 1 ? 'hour' : 'hours'}`;
  const sentence = `Best window: ${windowLabel} (${durationLabel})`;

  const infoEl = document.getElementById('window-info');
  if (infoEl) {
    infoEl.innerHTML = `
      <div class="window-info">
        <p>${sentence}</p>
        <p style="font-size: 9px; color: #999; margin-top: 6px;">Based on modelled forecasts for this grid cell, not a street sensor. Local conditions may differ.</p>
        <button id="download-ics" style="margin-top: 8px; padding: 6px 12px; background: rgba(125, 255, 155, 0.2); border: 1px solid rgba(125, 255, 155, 0.5); color: #7dff9b; border-radius: 2px; cursor: pointer; font-size: 11px;">
          Add to calendar
        </button>
      </div>
    `;

    const downloadBtn = document.getElementById('download-ics');
    if (downloadBtn) {
      downloadBtn.addEventListener('click', () => {
        const ics = windowIcs(best, spiritboxState.forecast!, 'Current location');
        const blob = new Blob([ics], { type: 'text/calendar' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `quiet-window-${best.startIndex}.ics`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      });
    }
  }

  // Speak the sentence
  speakWindowSentence(sentence);
}

/**
 * Stop the sweep
 */
function stopSweep(): void {
  if (spiritboxState.animationId !== null) {
    cancelAnimationFrame(spiritboxState.animationId);
    spiritboxState.animationId = null;
  }

  if (spiritboxState.noiseSource) {
    try {
      spiritboxState.noiseSource.stop();
    } catch (e) {
      // Already stopped
    }
    spiritboxState.noiseSource = null;
  }

  spiritboxState.isSweeping = false;
  spiritboxState.lockedWindowIndex = null;

  // Clear slot highlighting
  const slots = document.querySelectorAll('.hour-slot');
  slots.forEach(slot => {
    slot.classList.remove('active', 'locked');
  });
}

/**
 * Start a sweep animation
 */
export function startSweep(forecast: Forecast, nowIndex: number): void {
  if (spiritboxState.isSweeping) return;

  spiritboxState.forecast = forecast;
  spiritboxState.nowIndex = nowIndex;
  spiritboxState.isSweeping = true;
  spiritboxState.currentHourIndex = nowIndex;
  spiritboxState.lockedWindowIndex = null;

  if (!prefersReducedMotion() && isSoundEnabled()) {
    const ctx = getAudioContext();
    if (ctx.state === 'suspended') {
      ctx.resume();
    }

    // Create noise buffer (2 seconds, will loop for 48-hour sweep)
    const noiseBuffer = createNoiseBuffer(ctx, 2);
    spiritboxState.noiseSource = ctx.createBufferSource();
    spiritboxState.noiseSource.buffer = noiseBuffer;
    spiritboxState.noiseSource.loop = true;

    // Create band-pass filter that moves across the spectrum
    spiritboxState.bandpassNode = ctx.createBiquadFilter();
    spiritboxState.bandpassNode.type = 'bandpass';
    spiritboxState.bandpassNode.frequency.value = 500;
    spiritboxState.bandpassNode.Q.value = 2;

    spiritboxState.gainNode = ctx.createGain();
    spiritboxState.gainNode.gain.setValueAtTime(0.1, ctx.currentTime);

    spiritboxState.noiseSource.connect(spiritboxState.bandpassNode);
    spiritboxState.bandpassNode.connect(spiritboxState.gainNode);
    spiritboxState.gainNode.connect(ctx.destination);

    spiritboxState.noiseSource.start();
  }

  // Animate the sweep
  const startTime = performance.now();
  const sweepDuration = 5000; // 5 seconds for full sweep

  const animate = (currentTime: number): void => {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / sweepDuration, 1);

    // Sweep the band-pass frequency across the spectrum
    if (spiritboxState.bandpassNode && spiritboxState.isSweeping) {
      spiritboxState.bandpassNode.frequency.setValueAtTime(
        500 + progress * 2000, // Sweep from 500 Hz to 2500 Hz
        spiritboxState.audioContext?.currentTime || 0
      );
    }

    updateDialSweep(progress);

    if (progress < 1 && spiritboxState.isSweeping) {
      spiritboxState.animationId = requestAnimationFrame(animate);
    } else if (spiritboxState.isSweeping) {
      // End of sweep - find and display quiet window
      playStationFoundTone(spiritboxState.audioContext || getAudioContext());
      displayQuietWindow();
    }
  };

  spiritboxState.animationId = requestAnimationFrame(animate);
}

/**
 * Initialize the spirit box interface
 */
export function initSpiritBox(): void {
  const panel = document.getElementById('spiritbox-panel');
  if (!panel) return;

  panel.innerHTML = `
    <div class="spiritbox-container">
      <div class="spiritbox-options">
        <div class="option-group">
          <label for="duration-select">Duration:</label>
          <select id="duration-select">
            <option value="30">30 minutes</option>
            <option value="60" selected>1 hour</option>
            <option value="120">2 hours</option>
            <option value="180">3 hours</option>
          </select>
        </div>
        
        <div class="option-group">
          <label for="awake-start">Awake hours:</label>
          <div style="display: flex; gap: 8px;">
            <input type="number" id="awake-start" min="0" max="23" value="7" style="width: 50px;" />
            <span style="color: #999;">to</span>
            <input type="number" id="awake-end" min="0" max="23" value="21" style="width: 50px;" />
          </div>
        </div>
        
        <div class="option-group">
          <label for="include-uv">
            <input type="checkbox" id="include-uv" checked />
            Include UV (6 AM–6 PM)
          </label>
        </div>
      </div>
      
      <div class="dial-container">
        <div class="hour-dial" id="hour-dial"></div>
      </div>
      
      <button id="sweep-button" class="hold-button" style="width: 100%; border-radius: 2px;" aria-label="Start sweep">
        SWEEP
      </button>
      
      <div id="window-info"></div>
    </div>
  `;

  // Create hour slots
  const dial = document.getElementById('hour-dial');
  if (dial) {
    for (let i = 0; i < 48; i++) {
      const slot = document.createElement('div');
      slot.className = 'hour-slot';
      slot.textContent = `+${i}h`;
      dial.appendChild(slot);
    }
  }

  // Setup controls
  const durationSelect = document.getElementById('duration-select') as HTMLSelectElement;
  const awakeStart = document.getElementById('awake-start') as HTMLInputElement;
  const awakeEnd = document.getElementById('awake-end') as HTMLInputElement;
  const includeUv = document.getElementById('include-uv') as HTMLInputElement;
  const sweepButton = document.getElementById('sweep-button') as HTMLButtonElement;

  if (durationSelect) {
    durationSelect.addEventListener('change', (e) => {
      spiritboxState.durationMinutes = parseInt((e.target as HTMLSelectElement).value, 10);
    });
  }

  if (awakeStart) {
    awakeStart.addEventListener('change', (e) => {
      spiritboxState.awakeStart = parseInt((e.target as HTMLInputElement).value, 10);
    });
  }

  if (awakeEnd) {
    awakeEnd.addEventListener('change', (e) => {
      spiritboxState.awakeEnd = parseInt((e.target as HTMLInputElement).value, 10);
    });
  }

  if (includeUv) {
    includeUv.addEventListener('change', (e) => {
      spiritboxState.includeUv = (e.target as HTMLInputElement).checked;
    });
  }

  if (sweepButton) {
    sweepButton.addEventListener('click', () => {
      if (spiritboxState.forecast && !spiritboxState.isSweeping) {
        startSweep(spiritboxState.forecast, spiritboxState.nowIndex);
      }
    });

    sweepButton.addEventListener('pointerup', () => {
      if (spiritboxState.isSweeping) {
        stopSweep();
      }
    });
  }
}

/**
 * Update spirit box with forecast
 */
export function updateSpiritBox(forecast: Forecast, nowIndex: number): void {
  spiritboxState.forecast = forecast;
  spiritboxState.nowIndex = nowIndex;
}

/**
 * Stop sweep and release audio
 */
export function stopSpiritBox(): void {
  stopSweep();
}
