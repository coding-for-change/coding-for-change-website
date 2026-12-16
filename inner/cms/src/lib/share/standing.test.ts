import { describe, expect, it } from 'vitest';
import { buildMoveUpEmail } from './moveUpEmail';
import { decisionOn, ourWaitlist } from './standing';

const EVENT = 'event:4';
const host = (decision: 'admitted' | 'waitlisted' | 'declined', option = EVENT) => ({
  [option]: { decision, by: 'host@example.org', at: '2026-12-10T10:00:00.000Z' },
});

describe('where someone stands', () => {
  it('goes by our decision for an event the host left to us', () => {
    expect(decisionOn({ reviewStatus: 'accepted' }, EVENT)).toBe('admitted');
    expect(decisionOn({ reviewStatus: 'unsure' }, EVENT)).toBe('waitlisted');
    expect(decisionOn({ reviewStatus: 'rejected' }, EVENT)).toBeNull();
    expect(decisionOn({ reviewStatus: 'unreviewed' }, EVENT)).toBeNull();
  });

  it('goes by the host where the host decided, and always for the TechTour', () => {
    expect(decisionOn({ reviewStatus: 'accepted', hostDecisions: host('declined') }, EVENT)).toBe('declined');
    expect(decisionOn({ reviewStatus: 'accepted' }, 'tue-lio')).toBeNull();
    expect(decisionOn({ hostDecisions: host('admitted', 'tue-lio') }, 'tue-lio')).toBe('admitted');
  });

  it('orders our waitlist by score, then first registered', () => {
    const reg = (id: number, day: number, more = {}) => ({ id, createdAt: `2026-12-0${day}T10:00:00.000Z`, reviewStatus: 'unsure', ...more });
    const docs = [reg(1, 7), reg(2, 6), reg(3, 8, { reviewScore: 9 }), reg(4, 5, { reviewStatus: 'accepted' }), reg(5, 4, { hostDecisions: host('declined') })];
    expect(ourWaitlist(docs, EVENT).map((d) => d.id)).toEqual([3, 2, 1]);
    expect(ourWaitlist(docs, 'tue-lio')).toEqual([]);
  });
});

describe('the mail to who moved up', () => {
  const input = {
    lang: 'en' as const,
    firstName: 'Ana',
    evening: { name: 'Forward Deployed Engineering at Manex AI', date: new Date('2026-12-17T17:00:00.000Z'), time: '18:00', location: 'Munich', title: null, hasTodos: false },
    manageLink: 'https://codingforchange.com/events/manage?token=tok',
    siteOrigin: 'https://codingforchange.com',
    contactEmail: 'info@codingforchange.com',
  };

  it('names the event, not the Tech Tour', () => {
    for (const lang of ['en', 'de'] as const) {
      const mail = buildMoveUpEmail({ ...input, lang, kind: 'event' });
      expect(mail.subject).toContain('Forward Deployed Engineering at Manex AI');
      expect(mail.text).toContain('/events/manage?token=tok');
      expect(mail.subject + mail.text).not.toMatch(/Tech.?Tour/i);
    }
    expect(buildMoveUpEmail({ ...input, kind: 'techtour' }).subject).toContain('Tech Tour evening at');
  });
});
