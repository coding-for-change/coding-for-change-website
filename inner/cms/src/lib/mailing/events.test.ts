import { describe, expect, it } from 'vitest';
import { cleanConfig, emptyConfig, emptyGroup, problemsOf } from './model';
import { manageLinkOf, renderMail } from './render';
import { resolveMailing, type Candidate } from './resolve';

const person = (submission: number, email: string, status: string, lang: 'en' | 'de' = 'en'): Candidate => ({
  submission,
  email,
  name: `Person ${submission}`,
  firstName: `Person`,
  lang,
  props: { status, score: null, language: lang },
});

const written = { subject: 'Hi', message: 'Hello {{firstName}}', ctaLabel: '' };

describe('mailing source "events"', () => {
  it('keeps the event form only for the events source', () => {
    expect(cleanConfig({ ...emptyConfig(), form: 5 }, 'events').form).toBe(5);
    expect(cleanConfig({ ...emptyConfig(), form: 5 }, 'applications').form).toBeNull();
    expect(cleanConfig({ ...emptyConfig(), form: '5' }, 'events').form).toBeNull();
    expect(cleanConfig({ ...emptyConfig(), form: -1 }, 'events').form).toBeNull();
    expect(cleanConfig({}, 'events').form).toBeNull();
  });

  it('asks for the event before anything can go out', () => {
    expect(problemsOf('events', emptyConfig(), {})).toContain('Pick the event this mailing goes to.');
    expect(problemsOf('events', { ...emptyConfig(), form: 5 }, {})).not.toContain('Pick the event this mailing goes to.');
    expect(problemsOf('applications', emptyConfig(), {})).not.toContain('Pick the event this mailing goes to.');
  });

  it('sorts registrations into groups by the decision, one mail per address', () => {
    const accepted = { ...emptyGroup('Accepted'), filter: { status: ['accepted'] }, mail: { en: written, de: written } };
    const unsure = { ...emptyGroup('Waitlist'), filter: { status: ['unsure'] }, mail: { en: written, de: written } };
    const rejected = { ...emptyGroup('Rejected'), filter: { status: ['rejected'] }, mail: { en: written, de: written } };
    const config = { ...emptyConfig(), form: 5, requireAll: true, groups: [accepted, unsure, rejected] };
    const r = resolveMailing(
      'events',
      config,
      [
        person(1, 'a@example.org', 'accepted'),
        person(2, 'b@example.org', 'unsure', 'de'),
        person(3, 'c@example.org', 'rejected'),
        // Registered twice: one person, the first group any entry fits.
        person(4, 'A@example.org', 'rejected'),
      ],
      new Map(),
    );
    expect(r.groups.map((g) => g.people.map((p) => p.email))).toEqual([['a@example.org'], ['b@example.org'], ['c@example.org']]);
    expect(r.problems).toEqual([]);
    expect(r.toSend).toBe(3);

    const blocked = resolveMailing('events', config, [person(5, 'd@example.org', 'unreviewed')], new Map());
    expect(blocked.unassigned).toHaveLength(1);
    expect(blocked.problems.some((p) => p.includes('1 person fit no group'))).toBe(true);
  });

  it('fills {{manageLink}} with the /events/manage link to cancel', () => {
    const site = { siteOrigin: 'https://codingforchange.com', contactEmail: 'info@codingforchange.com' };
    expect(manageLinkOf('events', site.siteOrigin, 'tok')).toBe('https://codingforchange.com/events/manage?token=tok');
    expect(manageLinkOf('techtour', site.siteOrigin, 'tok')).toBe('https://codingforchange.com/techtour/manage?token=tok');

    const mail = { subject: 'You are in', message: 'Hi {{firstName}}, cannot come? {{manageLink}}', ctaLabel: 'Cancel my spot' };
    const group = { ...emptyGroup('Accepted'), filter: { status: ['accepted'] }, mail: { en: mail, de: mail }, ctaUrl: '{{manageLink}}' };
    const config = { ...emptyConfig(), form: 5, groups: [group] };
    expect(problemsOf('events', config, { [group.id]: ['en'] })).toEqual([]);

    const link = manageLinkOf('events', site.siteOrigin, 'tok');
    const out = renderMail('events', group, { firstName: 'Ana', lang: 'en', manageLink: link }, site);
    expect(out?.text).toContain('cannot come? https://codingforchange.com/events/manage?token=tok');
    expect(out?.html).toContain('href="https://codingforchange.com/events/manage?token=tok"');
    expect(out?.text).not.toContain('{{manageLink}}');
  });
});
