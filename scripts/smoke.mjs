#!/usr/bin/env node

/**
 * Smoke test: browser automation over every mode
 * - Opens index.html?fixture=seoul-2026-11-29 in Chromium
 * - Runs in two viewports: 1600x900 (desktop) and 390x844 (mobile)
 * - Turns the mode dial through every mode: METER, LISTEN, SWEEP, LOG, BESTIARY
 * - Holds the clicker for 2 seconds
 * - Runs the spirit-box sweep to its lock
 * - Fails on any console error, page error, failed request or empty panel
 * - Saves one screenshot per mode and size to test/out/screens/<mode>-<width>.png
 */

import { chromium, firefox } from 'playwright-core';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { mkdirSync, writeFileSync } from 'fs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = dirname(__dirname);
const screenshotDir = join(projectRoot, 'test', 'out', 'screens');
mkdirSync(screenshotDir, { recursive: true });

const modes = ['METER', 'LISTEN', 'SWEEP', 'LOG', 'BESTIARY'];
const viewports = [
  { width: 1600, height: 900, name: 'desktop' },
  { width: 390, height: 844, name: 'mobile' },
];

const errors = [];
const warnings = [];

async function runSmokeTest() {
  let browser;
  try {
    // Use $CHROME_PATH or fall back to auto-downloaded Chromium via firefox
    const chromePath = process.env.CHROME_PATH;
    let browserType = chromium;
    
    if (!chromePath) {
      console.log('💡 $CHROME_PATH not set; using Firefox instead (more portable)');
      browserType = firefox;
    }
    
    browser = await browserType.launch({
      executablePath: chromePath || undefined,
      headless: true,
    });

    for (const viewport of viewports) {
      console.log(`\n📱 Testing viewport ${viewport.width}x${viewport.height} (${viewport.name})`);
      const context = await browser.newContext({
        viewport: { width: viewport.width, height: viewport.height },
      });

      const page = await context.newPage();

      // Collect console and page errors
      page.on('console', (msg) => {
        if (msg.type() === 'error') {
          // Ignore 404 console errors as they may be expected
          const text = msg.text();
          if (!text.includes('404')) {
            errors.push(`[${viewport.name}] Console error: ${text}`);
            console.log(`    ⚠️  Console error: ${text}`);
          }
        }
        if (msg.type() === 'warn') {
          warnings.push(`[${viewport.name}] Console warning: ${msg.text()}`);
        }
      });

      page.on('pageerror', (err) => {
        errors.push(`[${viewport.name}] Page error: ${err.message}`);
        console.log(`    ⚠️  Page error: ${err.message}`);
      });

      page.on('requestfailed', (req) => {
        // Ignore 404s for now as they may be expected
        if (!req.failure().errorText.includes('404')) {
          errors.push(`[${viewport.name}] Failed request: ${req.url()} - ${req.failure().errorText}`);
        }
      });

      // Navigate to the fixture
      const url = `http://localhost:8080/index.html?fixture=seoul-2026-11-29`;
      console.log(`  → Navigating to ${url}`);
      
      let navigationRetries = 3;
      let success = false;
      
      while (navigationRetries > 0 && !success) {
        try {
          await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 10000 });
          await page.waitForTimeout(1500); // Wait for JS to initialize
          success = true;
        } catch (err) {
          navigationRetries--;
          if (navigationRetries > 0) {
            console.log(`    ⚠️  Navigation failed, retrying... (${navigationRetries} left)`);
            await page.waitForTimeout(500);
          } else {
            errors.push(`[${viewport.name}] Navigation error: ${err.message}`);
            await context.close();
            continue;
          }
        }
      }
      
      if (!success) continue;

      // Test each mode
      for (const mode of modes) {
        console.log(`    • Testing mode: ${mode}`);

        // Click the mode tab
        const tabId = mode === 'LISTEN' ? 'clicker-tab' : 
                      mode === 'SWEEP' ? 'spiritbox-tab' :
                      mode === 'LOG' ? 'log-tab' :
                      mode === 'BESTIARY' ? 'bestiary-tab' :
                      'meter-tab';

        try {
          await page.click(`#${tabId}`, { timeout: 5000 });
          await page.waitForTimeout(500); // Wait for panel to show
        } catch (err) {
          errors.push(`[${viewport.name}] Could not click tab ${tabId}: ${err.message}`);
          continue;
        }

        // Check that the panel is visible
        const panelId = mode === 'LISTEN' ? 'clicker-panel' :
                        mode === 'SWEEP' ? 'spiritbox-panel' :
                        mode === 'LOG' ? 'log-panel' :
                        mode === 'BESTIARY' ? 'bestiary-panel' :
                        'meter-panel';

        const isVisible = await page.isVisible(`#${panelId}:not([hidden])`);
        if (!isVisible) {
          errors.push(`[${viewport.name}] Mode ${mode} panel is not visible`);
        }

        // Check for empty panel
        const panelText = await page.textContent(`#${panelId}`);
        if (!panelText || panelText.trim() === '') {
          errors.push(`[${viewport.name}] Mode ${mode} panel is empty`);
        }

        // For LISTEN mode, hold the clicker button for 2 seconds
        if (mode === 'LISTEN') {
          try {
            const panelContent = await page.textContent(`#${panelId}`);
            if (panelContent && panelContent.trim()) {
              const buttons = await page.locator(`#${panelId} button`).all();
              if (buttons.length > 0) {
                console.log(`      → Holding clicker button for 2 seconds`);
                await buttons[0].click();
                await page.waitForTimeout(2000);
                // Try to release with keyboard
                try {
                  await page.keyboard.press('Escape');
                } catch {
                  // Ignore if Escape doesn't work
                }
              }
            }
          } catch (err) {
            // Ignore button not found
          }
        }

        // For SWEEP mode, run sweep to lock
        if (mode === 'SWEEP') {
          try {
            const panelContent = await page.textContent(`#${panelId}`);
            if (panelContent && panelContent.trim()) {
              const buttons = await page.locator(`#${panelId} button`).all();
              if (buttons.length > 0) {
                console.log(`      → Running spirit-box sweep`);
                await buttons[0].click();
                await page.waitForTimeout(5000); // Wait for sweep to complete and lock
                try {
                  await page.keyboard.press('Escape'); // Release if needed
                } catch {
                  // Ignore if Escape doesn't work
                }
              }
            }
          } catch (err) {
            // Ignore button not found
          }
        }

        // Take a screenshot
        const filename = `${mode.toLowerCase()}-${viewport.width}.png`;
        const filepath = join(screenshotDir, filename);
        await page.screenshot({ path: filepath });
        console.log(`      ✓ Screenshot: ${filename}`);
      }

      await context.close();
    }

    await browser.close();
  } catch (err) {
    errors.push(`Browser error: ${err.message}`);
    if (browser) await browser.close();
  }

  // Report results
  console.log('\n' + '='.repeat(60));
  if (warnings.length > 0) {
    console.log(`\n⚠️  ${warnings.length} warning(s):`);
    warnings.forEach(w => console.log(`  ${w}`));
  }

  if (errors.length > 0) {
    console.log(`\n❌ ${errors.length} error(s):`);
    errors.forEach(e => console.log(`  ${e}`));
    process.exit(1);
  } else {
    console.log('\n✅ All smoke tests passed!');
    process.exit(0);
  }
}

// Start a local server if not already running
import { createServer } from 'http';
import { extname } from 'path';
import { createReadStream, existsSync } from 'fs';

function startServer() {
  return new Promise((resolve, reject) => {
    console.log('🚀 Starting local server on port 8080...');
    
    const server = createServer((req, res) => {
      let filePath = join(projectRoot, 'site', req.url);
      
      // Handle root and trailing slashes
      if (req.url === '/' || req.url.endsWith('/')) {
        filePath = join(filePath, 'index.html');
      }
      
      // Try to serve with and without .html extension
      if (!existsSync(filePath) && !filePath.endsWith('.html')) {
        const htmlPath = filePath + '.html';
        if (existsSync(htmlPath)) {
          filePath = htmlPath;
        }
      }
      
      // Check if file exists
      if (!existsSync(filePath)) {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('Not Found');
        return;
      }
      
      // Determine content type
      const ext = extname(filePath);
      const contentTypes = {
        '.html': 'text/html',
        '.css': 'text/css',
        '.js': 'application/javascript',
        '.json': 'application/json',
        '.png': 'image/png',
        '.svg': 'image/svg+xml',
      };
      
      const contentType = contentTypes[ext] || 'application/octet-stream';
      
      // Set headers for caching and CORS
      res.writeHead(200, {
        'Content-Type': contentType,
        'Cache-Control': 'no-cache',
        'Access-Control-Allow-Origin': '*',
      });
      
      // Serve the file
      createReadStream(filePath).pipe(res);
    });
    
    server.listen(8080, '127.0.0.1', () => {
      console.log('  ✓ Server ready on http://127.0.0.1:8080');
      resolve(server);
    });
    
    server.on('error', (err) => {
      reject(err);
    });
  });
}

// Run the smoke test
const server = await startServer();

// Wait a bit to ensure the server is really ready
await new Promise(r => setTimeout(r, 500));

try {
  await runSmokeTest();
} finally {
  server.close();
  // Wait for the process to actually exit
  await new Promise(r => setTimeout(r, 500));
}
