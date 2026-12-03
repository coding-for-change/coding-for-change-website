/**
 * The personal link of an event registration – an event with a registration
 * form of its own (Events → Registration → Registration form, e.g. the Manex
 * AI evening): /events/manage?token=… on the site, where the person can
 * cancel (endpoints/eventManage.ts). It goes out right away, in the
 * confirmation mail (lib/eventEmailTemplate.ts), together with the rule:
 * cancelling at short notice, less than 36 hours before the start, can get
 * someone blocked from future events.
 *
 * The token is the TechTour's (lib/manage/store.ts) and a cancellation is a
 * withdrawal under the event's key `event:<id>` – so the host's share page
 * shows the person as cancelled and the review as withdrawn, as for a
 * TechTour evening.
 *
 * This file is the pure part: the link and the times. No server imports.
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
