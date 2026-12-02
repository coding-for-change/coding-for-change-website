import { describe, expect, it } from 'vitest';
import { cancellable, cancelNote, eventManageUrl, isLate, lateFrom, withCancelNote } from './eventCancel';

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

describe('the cancel link in the confirmation mail', () => {
  const token = 'Ab-_0123456789abcdefghijklmnopqrstuvwxyzABC';
  const url = eventManageUrl('https://codingforchange.com', token);

  it('points at the site page with the token', () => {
    expect(url).toBe(`https://codingforchange.com/events/manage?token=${token}`);
    expect(eventManageUrl('http://localhost:3000', 'a b&c')).toBe('http://localhost:3000/events/manage?token=a%20b%26c');
  });

  it('says it in English and in German, with the 36 hours', () => {
    const en = cancelNote('en', url);
    expect(en.text).toBe(
      `Can’t make it after all? Cancel here: ${url} – please as early as you can. Cancelling at short notice, less than 36 hours before the event, can lead to us blocking you from future events.`,
    );
    expect(en.html).toContain(`Cancel here: <a href="${url}">${url}</a> – please as early as you can.`);

    const de = cancelNote('de', url);
    expect(de.text).toBe(
      `Du kannst doch nicht? Hier meldest du dich ab: ${url} – bitte so früh wie möglich. Kurzfristige Absagen, weniger als 36 Stunden vorher, können dazu führen, dass wir dich für zukünftige Events sperren.`,
    );
    expect(de.html).toContain(`<a href="${url}">${url}</a>`);
    for (const note of [en, de]) {
      expect(note.html.startsWith('<p ')).toBe(true);
      expect(note.html.endsWith('</p>')).toBe(true);
      expect(note.text).not.toContain('—');
    }
  });

  it('escapes the link in the HTML', () => {
    const odd = 'https://example.org/?a="x"&b=<y>';
    const { html, text } = cancelNote('en', odd);
    expect(html).toContain('<a href="https://example.org/?a=&quot;x&quot;&amp;b=&lt;y&gt;">');
    expect(html).not.toContain('"x"');
    expect(html).not.toContain('<y>');
    expect(text).toContain(odd);
  });

  it('goes at the end of the mail, after the plain text too when there is one', () => {
    const note = cancelNote('en', url);
    const formMail = { to: 'lena@example.org', subject: 'We got your application', html: '<div><p>Hi Lena,</p></div>' };
    const withNote = withCancelNote(formMail, note);
    expect(withNote.html).toBe(`<div><p>Hi Lena,</p></div>${note.html}`);
    expect('text' in withNote).toBe(false);
    expect(withNote.to).toBe(formMail.to);

    const page = withCancelNote({ html: '<html><body><p>Hi</p></body></html>', text: 'Hi\n' }, note);
    expect(page.html).toBe(`<html><body><p>Hi</p>${note.html}</body></html>`);
    expect(page.text).toBe(`Hi\n\n${note.text}`);
  });
});
