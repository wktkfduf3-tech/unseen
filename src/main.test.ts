import { describe, it, expect } from 'vitest';
import { modeElementMap } from './main';
import type { Mode } from './main';

/**
 * Test that the mode-to-panel mapping is complete and consistent with site/index.html
 */
describe('mode element mapping', () => {
  it('should map every Mode to a tab and panel id', () => {
    const modes: Mode[] = ['METER', 'LISTEN', 'SWEEP', 'LOG', 'BESTIARY'];

    // Expected mapping as per site/index.html
    const expectedMap: Record<Mode, { tabId: string; panelId: string }> = {
      METER: { tabId: 'meter-tab', panelId: 'meter-panel' },
      LISTEN: { tabId: 'clicker-tab', panelId: 'clicker-panel' },
      SWEEP: { tabId: 'spiritbox-tab', panelId: 'spiritbox-panel' },
      LOG: { tabId: 'log-tab', panelId: 'log-panel' },
      BESTIARY: { tabId: 'bestiary-tab', panelId: 'bestiary-panel' },
    };

    // Check every mode has entries
    for (const mode of modes) {
      expect(modeElementMap).toHaveProperty(mode);
      const { tabId, panelId } = modeElementMap[mode];

      // Verify mapping matches expected
      expect(tabId).toBe(expectedMap[mode].tabId);
      expect(panelId).toBe(expectedMap[mode].panelId);
    }

    // Verify no duplicate IDs
    const allIds = Object.values(modeElementMap).flatMap(({ tabId, panelId }) => [
      tabId,
      panelId,
    ]);
    const uniqueIds = new Set(allIds);
    expect(uniqueIds.size).toBe(allIds.length);
  });

  it('should map LISTEN mode to clicker-panel (not listen-panel)', () => {
    // The old code would have created 'listen-panel', verify it's corrected
    expect(modeElementMap.LISTEN.panelId).toBe('clicker-panel');
    expect(modeElementMap.LISTEN.panelId).not.toBe('listen-panel');
  });

  it('should map SWEEP mode to spiritbox-panel (not sweep-panel)', () => {
    // The old code would have created 'sweep-panel', verify it's corrected
    expect(modeElementMap.SWEEP.panelId).toBe('spiritbox-panel');
    expect(modeElementMap.SWEEP.panelId).not.toBe('sweep-panel');
  });
});
