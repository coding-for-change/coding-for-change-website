import { escapeHtml } from '../waitlistEmailTemplate';

/**
 * The personal link of an event registration – an event with a registration
 * form of its own (Events → Registration → Registration form, e.g. the Manex
 * AI evening): /events/manage?token=… on the site, where the person can
 * cancel (endpoints/eventManage.ts). It goes out right away, at the end of the
 * confirmation mail the form sends (lib/applicationEmail.ts), together with
 * the rule: cancelling at short notice, less than 36 hours before the start,
 * can get someone blocked from future events.
 *
 * The token is the TechTour's (lib/manage/store.ts) and a cancellation is a
 * withdrawal under the event's key `event:<id>` – so the host's share page
 * shows the person as cancelled and the review as withdrawn, as for a
 * TechTour evening.
 *
 * This file is the pure part: the link, the times and the mail's block. No
 * server imports.
 */

/** From this many hours before the start a cancellation is at short notice. */
export const SHORT_NOTICE_HOURS = 36;

export const eventManageUrl = (siteOrigin: string, token: string): string =>
  `${siteOrigin}/events/manage?token=${encodeURIComponent(token)}`;

/** When short notice begins: 36 hours before the start. */
export const lateFrom = (start: Date): Date => new Date(start.getTime() - SHORT_NOTICE_HOURS * 60 * 60 * 1000);

/** A registration can be cancelled until the event starts (always, when it has no date). */
export const cancellable = (start: Date | null, now: Date = new Date()): boolean =>
  !start || now.getTime() < start.getTime();

/** Cancelling now is at short notice: less than 36 hours before the start, and before it. */
export const isLate = (start: Date | null, now: Date = new Date()): boolean =>
  start !== null && cancellable(start, now) && now.getTime() >= lateFrom(start).getTime();

/** `{link}` stands for the personal link. */
const NOTE = {
  en: `Can’t make it after all? Cancel here: {link} – please as early as you can. Cancelling at short notice, less than ${SHORT_NOTICE_HOURS} hours before the event, can lead to us blocking you from future events.`,
  de: `Du kannst doch nicht? Hier meldest du dich ab: {link} – bitte so früh wie möglich. Kurzfristige Absagen, weniger als ${SHORT_NOTICE_HOURS} Stunden vorher, können dazu führen, dass wir dich für zukünftige Events sperren.`,
} as const;

export type CancelNote = { html: string; text: string };

/** The block at the end of the confirmation mail, in the language the form was sent in. */
export function cancelNote(lang: 'en' | 'de', url: string): CancelNote {
  const [before, after = ''] = NOTE[lang].split('{link}');
  const href = escapeHtml(url);
  return {
    html:
      '<p style="margin:24px 0 0;padding-top:16px;border-top:1px solid #e2e1d8;">' +
      `${escapeHtml(before)}<a href="${href}">${href}</a>${escapeHtml(after)}</p>`,
    text: `${before}${url}${after}`,
  };
}

/**
 * The mail with the block at its end: after the message's HTML (before
 * `</body>` when it is a whole document), and after its plain-text part when
 * it has one – the form builder's mails have none.
 */
export function withCancelNote<T extends { html: string; text?: string }>(email: T, note: CancelNote): T {
  const end = email.html.lastIndexOf('</body>');
  const html = end === -1 ? `${email.html}${note.html}` : `${email.html.slice(0, end)}${note.html}${email.html.slice(end)}`;
  return typeof email.text === 'string' && email.text.trim()
    ? { ...email, html, text: `${email.text.trimEnd()}\n\n${note.text}` }
    : { ...email, html };
}
