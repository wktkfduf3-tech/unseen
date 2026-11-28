/**
 * Bestiary UI — ghost list, WHO table, UV categories, honest limits
 * Requirements: 6.1–6.3, 12.1–12.3
 */
/**
 * Initialize the bestiary view
 */
export function initBestiary() {
    const panel = document.getElementById('bestiary-panel');
    if (!panel)
        return;
    panel.innerHTML = `
    <div class="bestiary-container">
      <h2 style="font-size: 13px; color: #7dff9b; margin-bottom: 12px;">The Ghosts</h2>
      
      <div class="ghost-entry">
        <h3>The Soot Wraith</h3>
        <p>Fine particles from combustion and other sources; the pollutant with the strongest evidence of health harm.</p>
        <p style="margin-top: 4px; font-size: 10px; color: #666;">PM2.5 · 24-hour WHO level: 15 µg/m³</p>
      </div>
      
      <div class="ghost-entry">
        <h3>The Grit Phantom</h3>
        <p>Coarser particles such as dust and road wear.</p>
        <p style="margin-top: 4px; font-size: 10px; color: #666;">PM10 · 24-hour WHO level: 45 µg/m³</p>
      </div>
      
      <div class="ghost-entry">
        <h3>The Tailpipe Specter</h3>
        <p>A gas commonly released by fuel combustion in transport and industry.</p>
        <p style="margin-top: 4px; font-size: 10px; color: #666;">NO₂ · 24-hour WHO level: 25 µg/m³</p>
      </div>
      
      <div class="ghost-entry">
        <h3>The Afternoon Banshee</h3>
        <p>Forms from other gases in sunlight; a main part of photochemical smog.</p>
        <p style="margin-top: 4px; font-size: 10px; color: #666;">O₃ · 8-hour WHO level: 100 µg/m³</p>
      </div>
      
      <div class="ghost-entry">
        <h3>The Noon Ghoul</h3>
        <p>Solar ultraviolet; WHO advises sun protection from UV index 3.</p>
        <p style="margin-top: 4px; font-size: 10px; color: #666;">UV Index</p>
      </div>
      
      <h2 style="font-size: 13px; color: #7dff9b; margin: 16px 0 12px;">WHO 2021 Air Quality Guidelines</h2>
      
      <table class="who-table">
        <thead>
          <tr>
            <th>Pollutant</th>
            <th>Averaging time</th>
            <th>Level</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>PM2.5</td>
            <td>24-hour</td>
            <td>15 µg/m³</td>
          </tr>
          <tr>
            <td>PM2.5</td>
            <td>annual</td>
            <td>5 µg/m³</td>
          </tr>
          <tr>
            <td>PM10</td>
            <td>24-hour</td>
            <td>45 µg/m³</td>
          </tr>
          <tr>
            <td>PM10</td>
            <td>annual</td>
            <td>15 µg/m³</td>
          </tr>
          <tr>
            <td>NO₂</td>
            <td>24-hour</td>
            <td>25 µg/m³</td>
          </tr>
          <tr>
            <td>NO₂</td>
            <td>annual</td>
            <td>10 µg/m³</td>
          </tr>
          <tr>
            <td>O₃</td>
            <td>8-hour</td>
            <td>100 µg/m³</td>
          </tr>
          <tr>
            <td>O₃</td>
            <td>peak season</td>
            <td>60 µg/m³</td>
          </tr>
        </tbody>
      </table>
      
      <h2 style="font-size: 13px; color: #7dff9b; margin: 16px 0 12px;">UV Index Categories</h2>
      
      <div class="uv-categories">
        <div class="uv-band">
          <div class="uv-band-box" style="background: #7dff9b;"></div>
          <span>0–2 Low</span>
        </div>
        <div class="uv-band">
          <div class="uv-band-box" style="background: #c6f26b;"></div>
          <span>3–5 Moderate</span>
        </div>
        <div class="uv-band">
          <div class="uv-band-box" style="background: #ffb547;"></div>
          <span>6–7 High</span>
        </div>
        <div class="uv-band">
          <div class="uv-band-box" style="background: #ff7a45;"></div>
          <span>8–10 Very high</span>
        </div>
        <div class="uv-band">
          <div class="uv-band-box" style="background: #ff4d4d;"></div>
          <span>11+ Extreme</span>
        </div>
      </div>
      
      <h2 style="font-size: 13px; color: #7dff9b; margin: 16px 0 12px;">WHO Facts</h2>
      
      <div class="who-facts">
        <p><a href="https://www.who.int/publications/i/item/9789240016157" style="color: #7dff9b; text-decoration: none;">"In 2019, 99% of the world's population was living in places where the WHO air quality guidelines levels were not met."</a></p>
        <p><a href="https://www.who.int/publications/i/item/9789240016157" style="color: #7dff9b; text-decoration: none;">"Ambient (outdoor) air pollution is estimated to have caused 4.2 million premature deaths worldwide in 2019."</a></p>
      </div>
      
      <h2 style="font-size: 13px; color: #7dff9b; margin: 16px 0 12px;">Honest Limits</h2>
      
      <div class="honest-limits">
        <p>Values are modelled forecasts for a grid cell (11 km in Europe, 45 km elsewhere), not a sensor on your street.</p>
        <p style="margin-top: 8px;">Hourly values are compared to guideline levels defined for longer averaging periods, as a reference only.</p>
        <p style="margin-top: 8px;">We show each pollutant as a multiple of its WHO guideline level, so you can decide what matters for you.</p>
      </div>
    </div>
  `;
}
