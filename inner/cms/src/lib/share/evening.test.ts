import { describe, expect, it } from 'vitest';
import { dayLabel, endOfEventWeek, eventIdOf, eventOption, labelDay } from './evening';

describe('event keys', () => {
  it('round-trips an event id', () => {
    expect(eventOption(4)).toBe('event:4');
    expect(eventIdOf(eventOption(4))).toBe(4);
    expect(eventIdOf(' event:12 ')).toBe(12);
  });

  it('is null for a TechTour evening and anything else', () => {
    for (const key of ['wed-quantumblack', 'event:', 'event:x', 'event:4:5', 'events:4', '', null, undefined]) {
      expect(eventIdOf(key)).toBeNull();
    }
  });
});

describe('dayLabel', () => {
  it('names the day in Munich, the way a TechTour label starts', () => {
    // 17 Dec 2026, 18:00 in Munich (17:00 UTC).
    expect(dayLabel(new Date('2026-12-17T17:00:00.000Z'))).toBe('Thu 17 Dec');
    // 23:30 UTC on the 31st is already the 1st in Munich.
    expect(dayLabel(new Date('2026-12-31T23:30:00.000Z'))).toBe('Fri 1 Jan');
    expect(labelDay(`${dayLabel(new Date('2026-12-17T17:00:00.000Z'))} · Manex AI`)).toEqual({ day: 17, month: 11 });
  });

  it('gives an event the end of its week as the link expiry', () => {
    // Thu 17 Dec → Sun 20 Dec, 23:59:59 in Munich (22:59:59 UTC).
    expect(endOfEventWeek(new Date('2026-12-17T17:00:00.000Z')).toISOString()).toBe('2026-12-20T22:59:59.000Z');
  });
});
