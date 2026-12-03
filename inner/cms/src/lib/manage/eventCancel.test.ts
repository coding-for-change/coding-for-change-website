import { describe, expect, it } from 'vitest';
import { cancellable, eventManageUrl, isLate, lateFrom } from './eventCancel';

// The Manex AI evening: Thu 17 Dec 2026, 18:00 in Munich (17:00 UTC).
const start = new Date('2026-12-17T17:00:00.000Z');
const at = (iso: string) => new Date(iso);

describe('cancelling an event registration', () => {
  it('starts short notice 36 hours before the start', () => {
    // Wed 16 Dec, 06:00 in Munich.
    expect(lateFrom(start).toISOString()).toBe('2026-12-16T05:00:00.000Z');
  });

  it('is open until the event starts', () => {
    expect(cancellable(start, at('2026-12-03T12:00:00.000Z'))).toBe(true);
    expect(cancellable(start, at('2026-12-17T16:59:59.999Z'))).toBe(true);
    expect(cancellable(start, start)).toBe(false);
    expect(cancellable(start, at('2026-12-18T09:00:00.000Z'))).toBe(false);
    expect(cancellable(null, at('2026-12-18T09:00:00.000Z'))).toBe(true);
  });

  it('is late within the 36 hours, and only before the start', () => {
    expect(isLate(start, at('2026-12-16T04:59:59.999Z'))).toBe(false);
    expect(isLate(start, at('2026-12-16T05:00:00.000Z'))).toBe(true);
    expect(isLate(start, at('2026-12-17T16:30:00.000Z'))).toBe(true);
    expect(isLate(start, start)).toBe(false);
    expect(isLate(null, at('2026-12-17T16:30:00.000Z'))).toBe(false);
  });
});

describe('the personal link', () => {
  it('points at the site page with the token', () => {
    const token = 'Ab-_0123456789abcdefghijklmnopqrstuvwxyzABC';
    expect(eventManageUrl('https://codingforchange.com', token)).toBe(`https://codingforchange.com/events/manage?token=${token}`);
    expect(eventManageUrl('http://localhost:3000', 'a b&c')).toBe('http://localhost:3000/events/manage?token=a%20b%26c');
  });
});
