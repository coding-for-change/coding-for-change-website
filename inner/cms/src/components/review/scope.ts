import { eventOption, type EventDoc } from '../../lib/share/evening';
import { formIdOf, type FormDoc, type Submission } from './model';

/**
 * The review workspace comes as two admin views of one component (ReviewView,
 * registered twice in payload.config.ts): "Review applications"
 * (/admin/review) for the club's own forms – the membership application,
 * contact, onboarding – and "Event applications" (/admin/event-applications)
 * for the events: the TechTour's registration form and every form an event
 * uses as its registration form (Events → Registration → Registration form).
 * Which view a form belongs to, the tabs of each and the key an event form's
 * host side is filed under are worked out here, from the REST documents.
 */

export type ReviewScope = 'club' | 'events';

/** Each view's path under the admin route, as registered in payload.config.ts. */
export const REVIEW_PATHS = {
  club: '/review',
  events: '/event-applications',
} as const satisfies Record<ReviewScope, `/${string}`>;

/** Each view's heading, in the breadcrumb and above the tabs. */
export const REVIEW_HEADINGS: Record<ReviewScope, string> = {
  club: 'Review applications',
  events: 'Event applications',
};

export const otherScope = (scope: ReviewScope): ReviewScope => (scope === 'club' ? 'events' : 'club');

/** Which view Payload renders, from the segments of its catch-all admin route (`['event-applications']`). */
export const scopeOfSegments = (segments: string | string[] | undefined): ReviewScope =>
  `/${[segments ?? []].flat().join('/')}` === REVIEW_PATHS.events ? 'events' : 'club';

/** What the workspace reads of an event (collections/Events.ts). */
export type EventRow = Pick<EventDoc, 'id' | 'title' | 'shortTitle' | 'startsAt' | 'form'>;

/** The TechTour's form and the membership application's are found by their titles, as everywhere else. */
const TECHTOUR = 'techtour';
const APPLICATION = 'application';
const NAMES: Record<string, string> = { [APPLICATION]: 'Applications', [TECHTOUR]: 'TechTour' };

const titleOf = (form: Pick<FormDoc, 'title'>): string => form.title.trim().toLowerCase();

const time = (iso: string | null | undefined): number => {
  const t = iso ? new Date(iso).getTime() : NaN;
  return Number.isNaN(t) ? -Infinity : t;
};

/**
 * Per form id, the event that registers through it – the one starting last,
 * should several use the same form, as lib/share/evening.ts (eventOfForm)
 * picks it for the share links.
 */
export function eventsByForm(events: EventRow[]): Map<number, EventRow> {
  const out = new Map<number, EventRow>();
  for (const event of events) {
    const form = event.form == null ? null : typeof event.form === 'object' ? event.form.id : event.form;
    if (form == null) continue;
    const seen = out.get(form);
    if (!seen || time(event.startsAt) > time(seen.startsAt)) out.set(form, event);
  }
  return out;
}

/** The view a form belongs to: the TechTour's and every event's form to "Event applications", any other to "Review applications". */
export const scopeOfForm = (form: FormDoc, byForm: Map<number, EventRow>): ReviewScope =>
  titleOf(form) === TECHTOUR || byForm.has(form.id) ? 'events' : 'club';

/**
 * The event an event form takes the registrations for; null for the
 * TechTour's form – its evenings are the options of its multi-select – and
 * for every club form.
 */
export const eventOf = (form: FormDoc | undefined, byForm: Map<number, EventRow>): EventRow | null =>
  form && titleOf(form) !== TECHTOUR ? (byForm.get(form.id) ?? null) : null;

/**
 * The key an event form's host side is filed under – the host's decisions,
 * ratings and waitlist, and the withdrawals: `event:<id>` of its event
 * (lib/share/evening.ts). Null for the TechTour's form and every club form.
 */
export const eventKeyOf = (form: FormDoc | undefined, byForm: Map<number, EventRow>): string | null => {
  const event = eventOf(form, byForm);
  return event ? eventOption(event.id) : null;
};

/** An event's name in the host decisions: its title. */
export const eventTitleOf = (event: EventRow): string =>
  event.title?.trim() || event.shortTitle?.trim() || `Event ${event.id}`;

/**
 * A form's name on its tab and wherever it is named: "Applications",
 * "TechTour", an event form by its event's short title (or title), any other
 * form by its own title.
 */
export function formLabel(form: FormDoc, byForm: Map<number, EventRow>): string {
  const event = eventOf(form, byForm);
  return NAMES[titleOf(form)] ?? (event?.shortTitle?.trim() || event?.title?.trim() || form.title);
}

/**
 * The forms a view shows as tabs, in order.
 *
 * "Review applications": the application first – also before anything came
 * in – then every other club form something came in through, by title.
 *
 * "Event applications": the TechTour's form and every event form, also before
 * anything came in, newest first – an event form by the start of its event,
 * the TechTour's by its newest registration.
 */
export function tabsOf(
  scope: ReviewScope,
  forms: FormDoc[],
  subs: Submission[],
  byForm: Map<number, EventRow>,
): FormDoc[] {
  const count = new Map<number, number>();
  const newest = new Map<number, number>();
  for (const s of subs) {
    const id = formIdOf(s);
    count.set(id, (count.get(id) ?? 0) + 1);
    newest.set(id, Math.max(newest.get(id) ?? -Infinity, time(s.createdAt)));
  }
  const mine = forms.filter((f) => scopeOfForm(f, byForm) === scope);
  const byTitle = (a: FormDoc, b: FormDoc) => a.title.localeCompare(b.title);

  if (scope === 'club') {
    const rank = (f: FormDoc) => (titleOf(f) === APPLICATION ? 0 : 1);
    return mine
      .filter((f) => rank(f) === 0 || (count.get(f.id) ?? 0) > 0)
      .sort((a, b) => rank(a) - rank(b) || byTitle(a, b));
  }
  const when = (f: FormDoc) =>
    titleOf(f) === TECHTOUR ? (newest.get(f.id) ?? -Infinity) : time(eventOf(f, byForm)?.startsAt);
  return mine.sort((a, b) => (when(a) === when(b) ? byTitle(a, b) : when(b) - when(a)));
}

/**
 * The form a link into the workspace opens (`?form=<title>&id=<submission>`):
 * the submission's form, else the form of that title; undefined for neither.
 */
export function linkedForm(search: string, forms: FormDoc[], subs: Submission[]): FormDoc | undefined {
  const params = new URLSearchParams(search);
  const sub = subs.find((s) => s.id === Number(params.get('id')));
  const ofSub = sub ? forms.find((f) => f.id === formIdOf(sub)) : undefined;
  const title = params.get('form')?.trim().toLowerCase();
  return ofSub ?? (title ? forms.find((f) => titleOf(f) === title) : undefined);
}
