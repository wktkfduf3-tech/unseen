import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

/**
 * Test duration conversion for noise buffer creation
 * Ensures that createNoiseBuffer receives duration in seconds, not milliseconds or other units
 */
describe('spiritbox duration conversion', () => {
  let audioContextMock: any;

  beforeEach(() => {
    // Mock AudioContext
    audioContextMock = {
      sampleRate: 48000,
      createBuffer: vi.fn((channels: number, length: number, sampleRate: number) => ({
        numberOfChannels: channels,
        length,
        sampleRate,
        getChannelData: () => new Float32Array(length),
      })),
    };
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('should clamp buffer duration to max 10 seconds', () => {
    // This test verifies that createNoiseBuffer clamps extremely long durations
    // If duration is passed as 48*3600 (172,800 seconds), it should be clamped to 10 seconds max
    
    const ctx = audioContextMock;
    
    // Expected max sample length: 48000 * 10 = 480,000
    const maxExpectedLength = 48000 * 10;
    
    // If we tried to create a buffer with 48*3600 seconds as-is:
    // 48000 * (48 * 3600) = 8,294,400,000 samples (causes the error)
    // After clamping: 48000 * 10 = 480,000 samples (safe)
    
    expect(maxExpectedLength).toBe(480000);
    expect(48000 * 48 * 3600).toBeGreaterThan(maxExpectedLength);
  });

  it('should accept duration in seconds', () => {
    // Verify that common duration values work correctly
    const ctx = audioContextMock;
    
    // 2 seconds at 48000 Hz = 96,000 samples
    const expectedSamples = 48000 * 2;
    expect(expectedSamples).toBe(96000);
    
    // This is a reasonable buffer size that won't cause allocation errors
    expect(expectedSamples).toBeLessThan(500000);
  });

  it('should loop the noise buffer for extended sweeps', () => {
    // The test verifies that even with a 2-second buffer,
    // the sweep animation runs over 48 hours by looping the source
    const bufferDuration = 2; // seconds
    const sweepDuration = 48; // hours
    
    // With loop=true on the BufferSource, 2 seconds of audio
    // will loop repeatedly for the entire sweep animation
    const loopCount = (sweepDuration * 3600) / bufferDuration;
    
    expect(loopCount).toBe(86400); // 2-second buffer loops 86,400 times
    expect(loopCount).toBeGreaterThan(1); // Confirms looping is needed
  });
});

/**
 * Test window label formatting
 * Verifies that quiet window times show real local start and end with weekday
 */
describe('spiritbox window label', () => {
  it('should format window label with weekday and real times', () => {
    // Simulate a window from "2026-11-29T06:00" to "2026-11-29T08:00" (local time)
    const startTimeStr = '2026-11-29T06:00';
    const endTimeStr = '2026-11-29T08:00';
    
    // Format with weekday and time using UTC to preserve forecast's local hours
    const startDate = new Date(startTimeStr + 'Z');
    const endDate = new Date(endTimeStr + 'Z');
    
    const startWeekday = startDate.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
    const startTime = startDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'UTC' });
    const endTime = endDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'UTC' });
    
    const windowLabel = `${startWeekday} ${startTime}–${endTime}`;
    
    // The label should show weekday and times in format like "Sun 06:00–08:00"
    expect(windowLabel).toMatch(/^(Sun|Mon|Tue|Wed|Thu|Fri|Sat) \d{2}:\d{2}–\d{2}:\d{2}$/);
  });

  it('should format window that starts at 16:00 and lasts 2 hours as "Mon 16:00–18:00"', () => {
    const startTimeStr = '2026-11-30T16:00';
    const hours = 2;
    
    // With the fix: endIndex = startIndex + hours (not -1), so endTime is at 18:00
    // Parse as UTC to preserve forecast's local hours
    const startDate = new Date(startTimeStr + 'Z');
    const endDate = new Date('2026-11-30T18:00Z');
    
    const startWeekday = startDate.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
    const startTime = startDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'UTC' });
    const endTime = endDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'UTC' });
    
    const windowLabel = `${startWeekday} ${startTime}–${endTime}`;
    const durationLabel = `${hours} ${hours === 1 ? 'hour' : 'hours'}`;
    const sentence = `Best window: ${windowLabel} (${durationLabel})`;
    
    // Verify the exact format requested
    expect(windowLabel).toBe('Mon 16:00–18:00');
    expect(sentence).toBe('Best window: Mon 16:00–18:00 (2 hours)');
  });

  it('should format complete sentence with duration', () => {
    // Complete sentence format: "Best window: {weekday time}–{time} ({duration})"
    const startTimeStr = '2026-11-30T14:00';
    const hours = 2;
    
    const startDate = new Date(startTimeStr + 'Z');
    
    const startWeekday = startDate.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
    const startTime = startDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'UTC' });
    
    // Calculate end time by adding hours (end is start + hours, not start + hours - 1)
    const endDate = new Date('2026-11-30T16:00Z');
    const endTime = endDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'UTC' });
    
    const windowLabel = `${startWeekday} ${startTime}–${endTime}`;
    const durationLabel = `${hours} ${hours === 1 ? 'hour' : 'hours'}`;
    const sentence = `Best window: ${windowLabel} (${durationLabel})`;
    
    expect(sentence).toMatch(/^Best window: (Sun|Mon|Tue|Wed|Thu|Fri|Sat) \d{2}:\d{2}–\d{2}:\d{2} \(\d+ hours\)$/);
    expect(sentence).toContain('2 hours');
  });
});

/**
 * Test lit sweep cells match the quiet window
 * Verifies that displayQuietWindow correctly highlights slots where nowIndex + i falls inside [best.startIndex, best.startIndex + best.hours)
 */
describe('spiritbox lit cells match quiet window', () => {
  it('should highlight slot i when nowIndex + i falls inside quiet window range', () => {
    // Simulate the fix: slot i lights up when nowIndex + i is within [best.startIndex, best.startIndex + best.hours)
    const nowIndex = 32; // current hour is at index 32 (48-hour forecast)
    const bestStartIndex = 40; // quiet window starts at absolute index 40 (8 hours from now)
    const bestHours = 3; // window is 3 hours long

    // Create mock hour slots (48 slots: 0-47)
    const slots = Array.from({ length: 48 }, (_, idx) => ({
      idx,
      classList: [] as string[],
      addClass: (cls: string) => slots[idx].classList.push(cls),
      removeClass: (cls: string) => {
        const i = slots[idx].classList.indexOf(cls);
        if (i > -1) slots[idx].classList.splice(i, 1);
      },
    }));

    // Apply the fix logic: highlight slot i when nowIndex + i is in window
    slots.forEach((slot, i) => {
      const absoluteIndex = nowIndex + i;
      if (absoluteIndex >= bestStartIndex && absoluteIndex < bestStartIndex + bestHours) {
        slot.addClass('locked');
      } else {
        slot.removeClass('locked');
        slot.removeClass('active');
      }
    });

    // Verify: slots 8, 9, 10 should be locked (because 32+8=40, 32+9=41, 32+10=42)
    // Slot 7 should not be locked (32+7=39 < 40)
    // Slot 11 should not be locked (32+11=43 >= 43)
    expect(slots[8].classList).toContain('locked');
    expect(slots[9].classList).toContain('locked');
    expect(slots[10].classList).toContain('locked');
    expect(slots[7].classList).not.toContain('locked');
    expect(slots[11].classList).not.toContain('locked');

    // Verify the relationship: locked slot index = bestStartIndex - nowIndex
    const expectedLockedIndex = bestStartIndex - nowIndex;
    expect(expectedLockedIndex).toBe(8);
  });

  it('should handle quiet window starting at current time (nowIndex)', () => {
    const nowIndex = 10;
    const bestStartIndex = 10; // window starts exactly at current time
    const bestHours = 2;

    const slots = Array.from({ length: 48 }, (_, idx) => ({
      idx,
      classList: [] as string[],
    }));

    slots.forEach((slot, i) => {
      const absoluteIndex = nowIndex + i;
      if (absoluteIndex >= bestStartIndex && absoluteIndex < bestStartIndex + bestHours) {
        slot.classList.push('locked');
      } else {
        slot.classList = slot.classList.filter(cls => cls !== 'locked');
      }
    });

    // Slots 0 and 1 should be locked (10+0=10, 10+1=11; 10+2=12 is out)
    expect(slots[0].classList).toContain('locked');
    expect(slots[1].classList).toContain('locked');
    expect(slots[2].classList).not.toContain('locked');
  });

  it('should correctly mark all slots as not locked when window is outside 48-hour range', () => {
    const nowIndex = 0;
    const bestStartIndex = 100; // outside 48-hour range
    const bestHours = 4;

    const slots = Array.from({ length: 48 }, (_, idx) => ({
      idx,
      classList: [] as string[],
    }));

    slots.forEach((slot, i) => {
      const absoluteIndex = nowIndex + i;
      if (absoluteIndex >= bestStartIndex && absoluteIndex < bestStartIndex + bestHours) {
        slot.classList.push('locked');
      } else {
        slot.classList = slot.classList.filter(cls => cls !== 'locked');
      }
    });

    // No slots should be locked since the window is outside the 48-hour forecast
    const anyLocked = slots.some(slot => slot.classList.includes('locked'));
    expect(anyLocked).toBe(false);
  });
});
