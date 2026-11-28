/**
 * Hazard meter UI — EMF-style 5-LED indicator
 * Requirements: 3.1–3.3, 9.2
 */
function getBandColor(band) {
    if (band === null)
        return '#333333';
    const colors = {
        0: '#7dff9b', // quiet
        1: '#c6f26b', // stirring
        2: '#ffb547', // restless
        3: '#ff7a45', // haunting
        4: '#ff4d4d', // screaming
    };
    return colors[band];
}
function getBandShape(band) {
    if (band === null)
        return 'dash';
    const shapes = {
        0: 'circle',
        1: 'square',
        2: 'triangle',
        3: 'diamond',
        4: 'cross',
    };
    return shapes[band];
}
function getBandWord(band) {
    if (band === null)
        return 'no reading';
    const words = {
        0: 'quiet',
        1: 'stirring',
        2: 'restless',
        3: 'haunting',
        4: 'screaming',
    };
    return words[band];
}
const GHOST_NAMES = {
    pm2_5: 'The Soot Wraith',
    pm10: 'The Grit Phantom',
    nitrogen_dioxide: 'The Tailpipe Specter',
    ozone: 'The Afternoon Banshee',
    uv_index: 'The Noon Ghoul',
};
const GHOST_NATURE = {
    pm2_5: 'Fine particles from combustion and other sources.',
    pm10: 'Coarser particles such as dust and road wear.',
    nitrogen_dioxide: 'A gas commonly released by fuel combustion.',
    ozone: 'Forms from other gases in sunlight.',
    uv_index: 'Solar ultraviolet radiation.',
};
let meterState = {
    assessment: null,
    needleAnimationId: null,
    needleAngle: 0,
    targetAngle: 0,
    lastUpdateTime: 0,
};
/**
 * Check if reduced motion is enabled
 */
function prefersReducedMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
/**
 * Draw an LED shape in an SVG group
 */
function drawShape(g, shape, size, color) {
    const half = size / 2;
    if (shape === 'circle') {
        const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        circle.setAttribute('cx', '0');
        circle.setAttribute('cy', '0');
        circle.setAttribute('r', String(half));
        circle.setAttribute('fill', color);
        g.appendChild(circle);
    }
    else if (shape === 'square') {
        const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        rect.setAttribute('x', String(-half));
        rect.setAttribute('y', String(-half));
        rect.setAttribute('width', String(size));
        rect.setAttribute('height', String(size));
        rect.setAttribute('fill', color);
        g.appendChild(rect);
    }
    else if (shape === 'triangle') {
        const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
        poly.setAttribute('points', `0,${-half * 0.9} ${half},${half * 0.6} ${-half},${half * 0.6}`);
        poly.setAttribute('fill', color);
        g.appendChild(poly);
    }
    else if (shape === 'diamond') {
        const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
        poly.setAttribute('points', `0,${-half} ${half},0 0,${half} ${-half},0`);
        poly.setAttribute('fill', color);
        g.appendChild(poly);
    }
    else if (shape === 'cross') {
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
    }
    else if (shape === 'dash') {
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
function updateNeedle() {
    if (meterState.needleAnimationId !== null) {
        cancelAnimationFrame(meterState.needleAnimationId);
    }
    if (prefersReducedMotion()) {
        meterState.needleAngle = meterState.targetAngle;
        renderNeedle();
        return;
    }
    const animate = () => {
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
        }
        else {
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
function renderNeedle() {
    const needle = document.getElementById('meter-needle');
    if (needle) {
        needle.style.transform = `rotate(${meterState.needleAngle}deg)`;
    }
}
/**
 * Initialize and render the meter UI
 */
export function initMeter() {
    const panel = document.getElementById('meter-panel');
    if (!panel)
        return;
    panel.innerHTML = `
    <div class="meter-container">
      <div class="meter-status">
        <span id="meter-place" class="meter-place">—</span>
        <span id="meter-time" class="meter-time">—</span>
      </div>
      
      <svg class="meter-faceplate" viewBox="0 0 320 480" xmlns="http://www.w3.org/2000/svg">
        <!-- Bezel/frame -->
        <rect width="320" height="480" fill="#1b1d1f" stroke="#b08d57" stroke-width="2"/>
        
        <!-- Screw heads (corners) -->
        <circle cx="12" cy="12" r="3" fill="#b08d57"/>
        <circle cx="308" cy="12" r="3" fill="#b08d57"/>
        <circle cx="12" cy="468" r="3" fill="#b08d57"/>
        <circle cx="308" cy="468" r="3" fill="#b08d57"/>
        
        <!-- Display window background -->
        <rect x="20" y="40" width="280" height="160" fill="#0a110c" stroke="#b08d57" stroke-width="1" rx="2"/>
        
        <!-- LED Columns (5 columns of 5 LEDs each) -->
        <g id="meter-leds" class="meter-leds">
          <!-- PM2.5 column -->
          <g class="led-column" data-hazard="pm2_5">
            <g id="led-pm25-4" class="led-segment" data-band="4" transform="translate(60, 65)"></g>
            <g id="led-pm25-3" class="led-segment" data-band="3" transform="translate(60, 90)"></g>
            <g id="led-pm25-2" class="led-segment" data-band="2" transform="translate(60, 115)"></g>
            <g id="led-pm25-1" class="led-segment" data-band="1" transform="translate(60, 140)"></g>
            <g id="led-pm25-0" class="led-segment" data-band="0" transform="translate(60, 165)"></g>
          </g>
          
          <!-- PM10 column -->
          <g class="led-column" data-hazard="pm10">
            <g id="led-pm10-4" class="led-segment" data-band="4" transform="translate(110, 65)"></g>
            <g id="led-pm10-3" class="led-segment" data-band="3" transform="translate(110, 90)"></g>
            <g id="led-pm10-2" class="led-segment" data-band="2" transform="translate(110, 115)"></g>
            <g id="led-pm10-1" class="led-segment" data-band="1" transform="translate(110, 140)"></g>
            <g id="led-pm10-0" class="led-segment" data-band="0" transform="translate(110, 165)"></g>
          </g>
          
          <!-- NO2 column -->
          <g class="led-column" data-hazard="nitrogen_dioxide">
            <g id="led-no2-4" class="led-segment" data-band="4" transform="translate(160, 65)"></g>
            <g id="led-no2-3" class="led-segment" data-band="3" transform="translate(160, 90)"></g>
            <g id="led-no2-2" class="led-segment" data-band="2" transform="translate(160, 115)"></g>
            <g id="led-no2-1" class="led-segment" data-band="1" transform="translate(160, 140)"></g>
            <g id="led-no2-0" class="led-segment" data-band="0" transform="translate(160, 165)"></g>
          </g>
          
          <!-- O3 column -->
          <g class="led-column" data-hazard="ozone">
            <g id="led-o3-4" class="led-segment" data-band="4" transform="translate(210, 65)"></g>
            <g id="led-o3-3" class="led-segment" data-band="3" transform="translate(210, 90)"></g>
            <g id="led-o3-2" class="led-segment" data-band="2" transform="translate(210, 115)"></g>
            <g id="led-o3-1" class="led-segment" data-band="1" transform="translate(210, 140)"></g>
            <g id="led-o3-0" class="led-segment" data-band="0" transform="translate(210, 165)"></g>
          </g>
          
          <!-- UV Index column -->
          <g class="led-column" data-hazard="uv_index">
            <g id="led-uv-4" class="led-segment" data-band="4" transform="translate(260, 65)"></g>
            <g id="led-uv-3" class="led-segment" data-band="3" transform="translate(260, 90)"></g>
            <g id="led-uv-2" class="led-segment" data-band="2" transform="translate(260, 115)"></g>
            <g id="led-uv-1" class="led-segment" data-band="1" transform="translate(260, 140)"></g>
            <g id="led-uv-0" class="led-segment" data-band="0" transform="translate(260, 165)"></g>
          </g>
        </g>
        
        <!-- Column labels -->
        <text x="60" y="195" text-anchor="middle" font-size="10" fill="#666">PM2.5</text>
        <text x="110" y="195" text-anchor="middle" font-size="10" fill="#666">PM10</text>
        <text x="160" y="195" text-anchor="middle" font-size="10" fill="#666">NO2</text>
        <text x="210" y="195" text-anchor="middle" font-size="10" fill="#666">O3</text>
        <text x="260" y="195" text-anchor="middle" font-size="10" fill="#666">UV</text>
        
        <!-- Needle base and pointer -->
        <circle cx="160" cy="250" r="12" fill="#b08d57" stroke="#7dff9b" stroke-width="1"/>
        <g id="meter-needle" transform="translate(160, 250)">
          <line x1="0" y1="0" x2="0" y2="-80" stroke="#7dff9b" stroke-width="3" stroke-linecap="round"/>
          <circle cx="0" cy="-80" r="4" fill="#7dff9b"/>
        </g>
        
        <!-- Ghost card container (hidden by default) -->
        <g id="meter-ghost-card" class="ghost-card" style="display:none">
          <rect x="40" y="220" width="240" height="120" fill="#1b1d1f" stroke="#b08d57" stroke-width="2" rx="4"/>
          <text id="ghost-name" x="160" y="245" text-anchor="middle" font-size="13" font-weight="bold" fill="#7dff9b">The Ghost</text>
          <text id="ghost-nature" x="50" y="270" font-size="9" fill="#999">Nature</text>
          <text id="ghost-reading" x="50" y="310" font-size="11" font-family="monospace" fill="#7dff9b">Reading: —</text>
        </g>
      </svg>
      
      <div id="meter-ghost-info" class="ghost-info"></div>
    </div>
  `;
    // Initialize LED segments
    const ledColumns = document.querySelectorAll('.led-column');
    ledColumns.forEach(col => {
        const hazard = col.getAttribute('data-hazard');
        const segments = col.querySelectorAll('.led-segment');
        segments.forEach(seg => {
            const bandStr = seg.getAttribute('data-band');
            const band = bandStr !== null ? parseInt(bandStr, 10) : null;
            const color = getBandColor(band);
            const shape = getBandShape(band);
            drawShape(seg, shape, 16, color);
            // Add click handler to show ghost card
            seg.addEventListener('click', (e) => {
                e.stopPropagation();
                showGhostCard(hazard, band);
            });
        });
    });
    // Handle clicks on SVG to hide card
    const svg = document.querySelector('.meter-faceplate');
    svg?.addEventListener('click', hideGhostCard);
}
/**
 * Show ghost card for a hazard
 */
function showGhostCard(hazard, band) {
    if (!hazard || !meterState.assessment)
        return;
    const hazardObj = meterState.assessment.hazards.find(h => h.pollutant === hazard);
    if (!hazardObj)
        return;
    const ghostCard = document.getElementById('meter-ghost-card');
    const ghostName = document.getElementById('ghost-name');
    const ghostNature = document.getElementById('ghost-nature');
    const ghostReading = document.getElementById('ghost-reading');
    if (ghostName && ghostNature && ghostReading) {
        const bandWord = getBandWord(band);
        ghostName.textContent = `${GHOST_NAMES[hazard]} — ${bandWord}`;
        ghostNature.textContent = GHOST_NATURE[hazard];
        const unit = hazard === 'uv_index' ? '' : 'µg/m³';
        const latest = hazardObj.latest !== null ? hazardObj.latest.toFixed(1) : '—';
        const ratio = hazardObj.ratio !== null ? hazardObj.ratio.toFixed(1) : '—';
        // Label following data-contracts §3 exactly
        let label = '';
        if (hazard === 'pm2_5') {
            label = `past 24-hour average = ×${ratio} the WHO 24-hour guideline`;
        }
        else if (hazard === 'pm10') {
            label = `past 24-hour average = ×${ratio} the WHO 24-hour guideline`;
        }
        else if (hazard === 'nitrogen_dioxide') {
            label = `past 24-hour average = ×${ratio} the WHO 24-hour guideline`;
        }
        else if (hazard === 'ozone') {
            label = `past 8-hour average = ×${ratio} the WHO 8-hour guideline`;
        }
        else if (hazard === 'uv_index') {
            label = `category ${bandWord}`;
        }
        if (hazard === 'uv_index') {
            ghostReading.textContent = `UV index ${latest} — ${label}`;
        }
        else {
            ghostReading.textContent = `${latest} ${unit} — ${label}`;
        }
    }
    if (ghostCard) {
        ghostCard.style.display = 'block';
    }
}
/**
 * Hide ghost card
 */
function hideGhostCard() {
    const ghostCard = document.getElementById('meter-ghost-card');
    if (ghostCard) {
        ghostCard.style.display = 'none';
    }
}
/**
 * Update meter display with new assessment
 */
export function updateMeter(assessment) {
    if (!assessment)
        return;
    meterState.assessment = assessment;
    // Update LED states
    assessment.hazards.forEach(hazard => {
        const band = hazard.band;
        const columnId = hazard.pollutant;
        // Clear previous LEDs
        for (let b = 0; b <= 4; b++) {
            const ledId = `led-${columnId.replace(/_/g, '')}-${b}`;
            const led = document.getElementById(ledId);
            if (led) {
                led.innerHTML = '';
                const isLit = band !== null && b <= band;
                const color = isLit ? getBandColor(b) : '#333333';
                const shape = isLit ? getBandShape(b) : 'dash';
                drawShape(led, shape, 16, color);
            }
        }
    });
    // Update needle to point to worst band
    if (assessment.worst && assessment.worst.band !== null) {
        // Map band (0-4) to angle (0-180 degrees, with 0 at bottom)
        const angle = (assessment.worst.band / 4) * 180;
        meterState.targetAngle = angle;
        updateNeedle();
    }
    // Update status
    const placeEl = document.getElementById('meter-place');
    const timeEl = document.getElementById('meter-time');
    if (placeEl)
        placeEl.textContent = 'Current location';
    if (timeEl) {
        const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        timeEl.textContent = now;
    }
    // Announce to screen reader
    const worstHazardName = GHOST_NAMES[assessment.worst?.pollutant] || 'Unknown';
    const bandWord = getBandWord(assessment.worst?.band ?? null);
    const ratio = assessment.worst?.ratio !== null ? assessment.worst.ratio.toFixed(1) : '—';
    // Label following data-contracts §3 exactly
    let label = '';
    const hazardPoll = assessment.worst?.pollutant;
    if (hazardPoll === 'pm2_5' || hazardPoll === 'pm10' || hazardPoll === 'nitrogen_dioxide') {
        label = `past 24-hour average = ×${ratio} the WHO 24-hour guideline`;
    }
    else if (hazardPoll === 'ozone') {
        label = `past 8-hour average = ×${ratio} the WHO 8-hour guideline`;
    }
    else if (hazardPoll === 'uv_index') {
        label = bandWord;
    }
    const announcement = `${worstHazardName} — ${label}`;
    const ariaLive = document.getElementById('aria-live');
    if (ariaLive) {
        ariaLive.textContent = announcement;
    }
}
