import { describe, expect, it } from 'vitest';
import { buildEventEmail, longDay, type EventEmailInput } from './eventEmailTemplate';

const base: EventEmailInput = {
  firstName: 'Nora',
  lang: 'en',
  siteOrigin: 'https://codingforchange.com',
  contactEmail: 'info@codingforchange.com',
  event: {
    title: 'From Code to Factory Floor: Forward Deployed Engineering at Manex AI',
    name: 'Forward Deployed Engineering at Manex AI',
    // Thu 17 Dec 2026, 18:00 in Munich.
    date: new Date('2026-12-17T17:00:00.000Z'),
    time: '18:00',
    location: 'Manex AI office, Munich',
    slug: 'manex-ai-fde-evening',
    responseBy: new Date('2026-12-11T22:59:00.000Z'),
  },
  cancelUrl: 'https://codingforchange.com/events/manage?token=abc',
};

describe('the event confirmation mail', () => {
  it('is an application while people hear back on a set day', () => {
    const mail = buildEventEmail(base);
    expect(mail.subject).toBe('We got your application: Forward Deployed Engineering at Manex AI');
    expect(mail.html).toContain('Your application is in.');
    expect(mail.text).toContain('we’ll let you know by Friday, 11 December whether you’re in');
    expect(mail.html).toContain('Thu 17 Dec');
    expect(mail.html).toContain('Thu 17 Dec · 18:00 · Manex AI office, Munich');
    expect(mail.html).toContain('href="https://codingforchange.com/events/manex-ai-fde-evening"');
  });

  it('confirms the spot when nobody is picked', () => {
    const mail = buildEventEmail({ ...base, event: { ...base.event, responseBy: null } });
    expect(mail.subject).toBe('You’re registered: Forward Deployed Engineering at Manex AI');
    expect(mail.text).toContain('Your spot is confirmed');
    expect(mail.text).not.toContain('Spots are limited');
  });

  it('speaks German', () => {
    const mail = buildEventEmail({ ...base, lang: 'de' });
    expect(mail.subject).toBe('Deine Bewerbung ist da: Forward Deployed Engineering at Manex AI');
    expect(mail.html).toContain('Hallo Nora,');
    expect(mail.text).toContain('bis Freitag, 11. Dezember sagen wir dir, ob du dabei bist');
    expect(mail.html).toContain('Do 17. Dez · 18:00');
    expect(mail.text).toContain('weniger als 36 Stunden vorher');
  });

  it('carries the cancel link and the 36 hours – only with a link', () => {
    const mail = buildEventEmail(base);
    expect(mail.html).toContain('href="https://codingforchange.com/events/manage?token=abc"');
    expect(mail.html).toContain('less than 36 hours before the event');
    expect(mail.text).toContain('Cancel your registration: https://codingforchange.com/events/manage?token=abc');
    const without = buildEventEmail({ ...base, cancelUrl: null });
    expect(without.html).not.toContain('/events/manage');
    expect(without.html).not.toContain('36 hours');
  });

  it('escapes what comes from the CMS', () => {
    const mail = buildEventEmail({ ...base, firstName: '<b>N</b>', event: { ...base.event, title: 'A & B <i>' } });
    expect(mail.html).toContain('A &amp; B &lt;i&gt;');
    expect(mail.html).toContain('Hi &lt;b&gt;N&lt;/b&gt;,');
    expect(mail.html).not.toContain('<i>');
  });
});

describe('longDay', () => {
  it('names the day in Munich, in both languages', () => {
    // 23:30 UTC on the 10th is already the 11th in Munich.
    expect(longDay(new Date('2026-12-10T23:30:00.000Z'), 'en')).toBe('Friday, 11 December');
    expect(longDay(new Date('2026-12-10T23:30:00.000Z'), 'de')).toBe('Freitag, 11. Dezember');
  });
});
