/**
 * Hazard meter UI — EMF-style 5-LED indicator
 * Requirements: 3.1–3.3, 9.2
 */

import type { Assessment } from '../core/types';
import { GHOST_NAMES, GHOST_NATURE } from '../core/ghosts';
import {
  CURRENT_PM2_5,
  CURRENT_PM10,
  CURRENT_NO2,
  CURRENT_OZONE,
  CURRENT_UV_INDEX,
} from '../core/fields';

type ShapeType = 'circle' | 'square' | 'triangle' | 'diamond' | 'cross' | 'dash';
type BandNumber = 0 | 1 | 2 | 3 | 4;

function getBandColor(band: BandNumber | null): string {
  if (band === null) return '#333333';
  const colors: Record<BandNumber, string> = {
    0: '#7dff9b',    // quiet
    1: '#c6f26b',    // stirring
    2: '#ffb547',    // restless
    3: '#ff7a45',    // haunting
    4: '#ff4d4d',    // screaming
  };
  return colors[band];
}

function getBandShape(band: BandNumber | null): ShapeType {
  if (band === null) return 'dash';
  const shapes: Record<BandNumber, ShapeType> = {
    0: 'circle',
    1: 'square',
    2: 'triangle',
    3: 'diamond',
    4: 'cross',
  };
  return shapes[band];
}

function getBandWord(band: BandNumber | null): string {
  if (band === null) return 'no reading';
  const words: Record<BandNumber, string> = {
    0: 'quiet',
    1: 'stirring',
    2: 'restless',
    3: 'haunting',
    4: 'screaming',
  };
  return words[band];
}

interface MeterState {
  assessment: Assessment | null;
  needleAnimationId: number | null;
  needleAngle: number;
  targetAngle: number;
  lastUpdateTime: number;
}

let meterState: MeterState = {
  assessment: null,
  needleAnimationId: null,
  needleAngle: 0,
  targetAngle: 0,
  lastUpdateTime: 0,
};

/**
 * Check if reduced motion is enabled
 */
function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Draw an LED shape in an SVG group
 */
function drawShape(
  g: SVGGElement,
  shape: ShapeType,
  size: number,
  color: string
): void {
  const half = size / 2;

  if (shape === 'circle') {
    const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    circle.setAttribute('cx', '0');
    circle.setAttribute('cy', '0');
    circle.setAttribute('r', String(half));
    circle.setAttribute('fill', color);
    g.appendChild(circle);
  } else if (shape === 'square') {
    const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    rect.setAttribute('x', String(-half));
    rect.setAttribute('y', String(-half));
    rect.setAttribute('width', String(size));
    rect.setAttribute('height', String(size));
    rect.setAttribute('fill', color);
    g.appendChild(rect);
  } else if (shape === 'triangle') {
    const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
    poly.setAttribute('points', `0,${-half * 0.9} ${half},${half * 0.6} ${-half},${half * 0.6}`);
    poly.setAttribute('fill', color);
    g.appendChild(poly);
  } else if (shape === 'diamond') {
    const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
    poly.setAttribute('points', `0,${-half} ${half},0 0,${half} ${-half},0`);
    poly.setAttribute('fill', color);
    g.appendChild(poly);
  } else if (shape === 'cross') {
    const g2 = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    const line1 = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line1.setAttribute('x1', String(-half * 0.7));
    line1.setAttribute('y1', String(-half * 0.7));
    line1.setAttribute('x2', String(half * 0.7));
    line1.setAttribute('y2', String(half * 0.7));
    line1.setAttribute('stroke', color);
    line1.setAttribute('stroke-width', '2');
    line1.setAttribute('stroke-linecap', 'round');
    g2.appendChild(line1);
    const line2 = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line2.setAttribute('x1', String(half * 0.7));
    line2.setAttribute('y1', String(-half * 0.7));
    line2.setAttribute('x2', String(-half * 0.7));
    line2.setAttribute('y2', String(half * 0.7));
    line2.setAttribute('stroke', color);
    line2.setAttribute('stroke-width', '2');
    line2.setAttribute('stroke-linecap', 'round');
    g2.appendChild(line2);
    g.appendChild(g2);
  } else if (shape === 'dash') {
    const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    rect.setAttribute('x', String(-half));
    rect.setAttribute('y', '-1');
    rect.setAttribute('width', String(size));
    rect.setAttribute('height', '2');
    rect.setAttribute('fill', color);
    g.appendChild(rect);
  }
}

/**
 * Update the needle position with damping
 */
function updateNeedle(): void {
  if (meterState.needleAnimationId !== null) {
    cancelAnimationFrame(meterState.needleAnimationId);
  }

  if (prefersReducedMotion()) {
    meterState.needleAngle = meterState.targetAngle;
    renderNeedle();
    return;
  }

  const animate = (): void => {
    const now = performance.now();
    const dt = Math.min((now - meterState.lastUpdateTime) / 1000, 0.016); // Cap at 60fps
    meterState.lastUpdateTime = now;

    // Critically damped spring: f = -kx - cv
    // Solve for smooth motion to targetAngle
    const diff = meterState.targetAngle - meterState.needleAngle;
    const springK = 20;
    const dampingC = 2 * Math.sqrt(springK); // Critical damping

    if (Math.abs(diff) > 0.1) {
      // Simple exponential decay towards target
      meterState.needleAngle += diff * (1 - Math.exp(-dampingC * dt));
      meterState.needleAnimationId = requestAnimationFrame(animate);
    } else {
      meterState.needleAngle = meterState.targetAngle;
    }

    renderNeedle();
  };

  meterState.lastUpdateTime = performance.now();
  meterState.needleAnimationId = requestAnimationFrame(animate);
}

/**
 * Render the needle element
 */
function renderNeedle(): void {
  const needle = document.getElementById('meter-needle') as unknown as SVGGElement;
  if (needle) {
    (needle as any).style.transform = `rotate(${meterState.needleAngle}deg)`;
  }
}

/**
 * Initialize and render the meter UI
 */
export function initMeter(): void {
  const panel = document.getElementById('meter-panel');
  if (!panel) return;

  panel.innerHTML = `
    <div class="meter-container">
      <div class="meter-status">
        <span id="meter-place" class="meter-place">—</span>
        <span id="meter-time" class="meter-time">—</span>
      </div>
      
      <div style="font-size: 9px; color: #999; margin: 8px 0; padding: 0 8px; line-height: 1.3;">
        <p style="margin: 0;">Modelled forecasts for a grid cell (11 km in Europe, 45 km elsewhere), not a street sensor.</p>
      </div>
      
      <!-- Worst ghost card -->
      <div id="meter-worst-card" class="meter-worst-card"></div>
      
      <!-- Individual pollutant bars -->
      <div id="meter-bars-container" class="meter-bars-container"></div>
    </div>
  `;
}

/**
 * Render the worst ghost card
 */
function renderWorstCard(assessment: Assessment): void {
  const container = document.getElementById('meter-worst-card');
  if (!container || !assessment.worst) return;

  const hazard = assessment.worst;
  const ghostName = GHOST_NAMES[hazard.pollutant] || 'Unknown';
  const bandWord = getBandWord(hazard.band as BandNumber | null);
  const color = getBandColor(hazard.band as BandNumber | null);

  const reading = hazard.latest !== null ? hazard.latest.toFixed(1) : '—';
  const ratio = hazard.ratio !== null ? hazard.ratio.toFixed(1) : '—';

  let ratioLabelHtml = '';
  if (hazard.pollutant === CURRENT_OZONE) {
    ratioLabelHtml = `<div class="worst-card-ratio" style="color: ${color}">past 8-hour average = ×${ratio} the WHO 8-hour guideline</div>`;
  } else if (hazard.pollutant !== CURRENT_UV_INDEX) {
    ratioLabelHtml = `<div class="worst-card-ratio" style="color: ${color}">past 24-hour average = ×${ratio} the WHO 24-hour guideline</div>`;
  }

  container.innerHTML = `
    <div class="worst-card" style="border-color: ${color}">
      <div class="worst-card-title" style="color: ${color}">${ghostName}</div>
      <div class="worst-card-nature">${GHOST_NATURE[hazard.pollutant]}</div>
      <div class="worst-card-reading">
        <span class="worst-card-value">${reading}</span>
        <span class="worst-card-unit">${hazard.pollutant === CURRENT_UV_INDEX ? '' : 'µg/m³'}</span>
      </div>
      ${ratioLabelHtml}
      <div class="worst-card-state">${bandWord}</div>
    </div>
  `;
}

/**
 * Render pollutant bars
 */
function renderBars(assessment: Assessment): void {
  const container = document.getElementById('meter-bars-container');
  if (!container) return;

  const bars = assessment.hazards.map(hazard => {
    const band = hazard.band as BandNumber | null;
    const color = getBandColor(band);
    const reading = hazard.latest !== null ? hazard.latest.toFixed(1) : '—';
    const ratio = hazard.ratio !== null ? hazard.ratio.toFixed(1) : '—';
    const unit = hazard.pollutant === CURRENT_UV_INDEX ? '' : 'µg/m³';
    const label = hazard.pollutant === CURRENT_PM2_5 ? 'PM2.5' :
                  hazard.pollutant === CURRENT_PM10 ? 'PM10' :
                  hazard.pollutant === CURRENT_NO2 ? 'NO₂' :
                  hazard.pollutant === CURRENT_OZONE ? 'O₃' :
                  'UV';

    return `
      <div class="meter-bar">
        <div class="meter-bar-label">${label}</div>
        <div class="meter-bar-value">${reading} ${unit}</div>
        <div class="meter-bar-ratio" style="color: ${color}">×${ratio}</div>
      </div>
    `;
  }).join('');

  container.innerHTML = bars;
}

/**
 * Update meter display with new assessment
 */
export function updateMeter(assessment: Assessment): void {
  if (!assessment) return;

  meterState.assessment = assessment;

  renderWorstCard(assessment);
  renderBars(assessment);

  // Update needle to point to worst band
  if (assessment.worst && assessment.worst.band !== null) {
    // Map band (0-4) to angle (0-180 degrees)
    const angle = ((assessment.worst.band as number) / 4) * 180;
    meterState.targetAngle = angle;
    updateNeedle();
  }

  // Update status
  const placeEl = document.getElementById('meter-place');
  const timeEl = document.getElementById('meter-time');
  if (placeEl) placeEl.textContent = 'Current location';
  if (timeEl) {
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    timeEl.textContent = now;
  }

  // Announce to screen reader
  const worstHazardName = GHOST_NAMES[assessment.worst?.pollutant] || 'Unknown';
  const bandWord = getBandWord(assessment.worst?.band ?? null);
  const ratio = assessment.worst?.ratio !== null ? assessment.worst.ratio.toFixed(1) : '—';
  
  let announcement = '';
  const hazardPoll = assessment.worst?.pollutant;
  if (hazardPoll === CURRENT_PM2_5 || hazardPoll === CURRENT_PM10 || hazardPoll === CURRENT_NO2) {
    announcement = `${worstHazardName} — ${bandWord} — past 24-hour average = ×${ratio} the WHO 24-hour guideline`;
  } else if (hazardPoll === CURRENT_OZONE) {
    announcement = `${worstHazardName} — ${bandWord} — past 8-hour average = ×${ratio} the WHO 8-hour guideline`;
  } else if (hazardPoll === CURRENT_UV_INDEX) {
    announcement = `${worstHazardName} — ${bandWord}`;
  }

  const ariaLive = document.getElementById('aria-live');
  if (ariaLive) {
    ariaLive.textContent = announcement;
  }
}

