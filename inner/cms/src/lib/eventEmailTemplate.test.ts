import { describe, expect, it } from 'vitest';
import { buildEventEmail, longDay, messageText, styleMessage, type EventEmailInput } from './eventEmailTemplate';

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
  message: null,
  image: null,
  cancelUrl: 'https://codingforchange.com/events/manage?token=abc',
};

describe('the event confirmation mail – built-in text', () => {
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

describe('the event confirmation mail – the form’s own text', () => {
  const message = {
    subject: 'We got your application: Manex AI',
    html: '<div><h1 style="text-align: center">You’re in the running</h1><p>Hi Nora,</p><p>see <a href="https://example.org">this</a>.</p><ul class="bullet"><li value="1">one</li></ul></div>',
  };

  it('takes the subject and the words from the form, in the frame’s look', () => {
    const mail = buildEventEmail({ ...base, message });
    expect(mail.subject).toBe('We got your application: Manex AI');
    expect(mail.html).toContain('Hi Nora,</p>');
    expect(mail.html).not.toContain('Your application is in.');
    expect(mail.html).toMatch(/<h1 style="margin:0 0 24px;[^"]*text-align: center">/);
    expect(mail.html).toMatch(/<a style="color:#[0-9a-fA-F]+;text-decoration:underline;" href="https:\/\/example.org">/);
    expect(mail.text.startsWith('You’re in the running\n\nHi Nora,')).toBe(true);
  });

  it('keeps the event card and the cancel part', () => {
    const mail = buildEventEmail({ ...base, message });
    expect(mail.html).toContain('Your event');
    expect(mail.html).toContain('href="https://codingforchange.com/events/manage?token=abc"');
  });

  it('falls back to the built-in text when the form has none, and to its subject when the form gives none', () => {
    expect(buildEventEmail({ ...base, message: { subject: 'S', html: '<div><p> </p></div>' } }).html).toContain('Your application is in.');
    expect(buildEventEmail({ ...base, message: { ...message, subject: null } }).subject).toBe(
      'We got your application: Forward Deployed Engineering at Manex AI',
    );
  });
});

describe('the event picture', () => {
  it('shows a logo small on white and a photo at the card’s width', () => {
    const logo = buildEventEmail({ ...base, image: { url: 'https://codingforchange.com/api/media/file/l.webp', kind: 'logo', alt: 'Manex AI' } });
    expect(logo.html).toContain('src="https://codingforchange.com/api/media/file/l.webp" width="200" alt="Manex AI"');
    const photo = buildEventEmail({ ...base, image: { url: 'https://x/p.webp', kind: 'photo', alt: 'A & B', ratio: 533 / 800 } });
    expect(photo.html).toContain('width="474" alt="A &amp; B"');
    const square = buildEventEmail({ ...base, image: { url: 'https://x/s.webp', kind: 'photo', alt: 's', ratio: 1 } });
    expect(square.html).toContain('width="300" alt="s"');
    expect(buildEventEmail(base).html).not.toContain('<img src="https://x');
  });
});

describe('messageText and styleMessage', () => {
  it('reads the words out of the form builder’s HTML', () => {
    expect(messageText('<div><p>Hi &amp; hello</p><p></p></div>')).toBe('Hi & hello');
    expect(messageText('<div></div>')).toBe('');
  });

  it('styles only the tags it knows and keeps the editor’s own style last', () => {
    expect(styleMessage('<p>x</p>')).toBe('<p style="margin:0 0 1em;font-size:16px;line-height:1.7;">x</p>');
    expect(styleMessage('<h2 style="text-align: right">t</h2>')).toMatch(/^<h2 style="margin:0 0 16px;[^"]*text-align: right">t<\/h2>$/);
    expect(styleMessage('<strong>b</strong><em>i</em>')).toBe('<strong>b</strong><em>i</em>');
  });
});
