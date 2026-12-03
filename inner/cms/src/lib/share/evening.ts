import type { Payload, PayloadRequest } from 'payload';

/**
 * One TechTour evening, as a host share link needs it: the form option the
 * registrations carry (its stable key and current label) and the TechTour
 * page's row for the same date (company, time, place). The two are matched by
 * date – the way /techtour/apply matches the rows a visitor ticks to the
 * options it stores – because the option keys predate some of the companies
 * (`wed-quantumblack` is QuantCo's evening now).
 *
 * An event with a registration form of its own (Events → Registration →
 * Registration form, e.g. the Manex AI evening) is one "evening" too: the
 * event. Its key is `event:<id>` (`eventOption`) – in a share link's
 * `option`, under `hostDecisions` on a registration, in the host's ratings and
 * waitlist, and in the withdrawals of the personal link (lib/manage/store.ts).
 * Everyone who registered through the form is on it; there is nothing to pick.
 */

export type Evening = {
  option: string;
  /** The option's label, e.g. "Wed 11 Nov · QuantCo"; for an event "Thu 17 Dec · <its short title>". */
  label: string;
  /** The multi-select question the option belongs to (usually "events"); '' for an event's own form. */
  field: string;
  date: Date | null;
  company: string | null;
  /** The page's headline for the evening, e.g. "Inside Lio: …". */
  title: string | null;
  time: string | null;
  location: string | null;
  /** The company's logo on the TechTour page, as a media id; null without one. */
  logo: number | null;
  /** What the host needs from admitted people beforehand (TechTour → To-dos), in `locale`. */
  todos: EveningTodo[];
};

/** One to-do of an evening; `id` is its row id in the TechTour global. */
export type EveningTodo = { id: string; text: string; linkUrl: string | null; linkLabel: string | null };

type Block = {
  blockType: string;
  name?: string;
  options?: { label?: string | null; value: string }[] | null;
};

type TechTourEvent = {
  date?: string | null;
  company?: string | null;
  status?: string | null;
  title?: string | null;
  time?: string | null;
  location?: string | null;
  logo?: number | { id: number } | null;
  todos?: { id?: string | null; text?: string | null; linkUrl?: string | null; linkLabel?: string | null }[] | null;
};

/** A to-do's link as the page may open it: https://…, http://… or a path on our site; anything else is dropped. */
const safeLink = (raw: string | null | undefined): string | null => {
  const url = (raw ?? '').trim();
  return /^(https?:\/\/|\/(?!\/))/i.test(url) ? url : null;
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const berlinParts = (date: Date) =>
  Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Berlin',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      weekday: 'short',
    })
      .formatToParts(date)
      .map((p) => [p.type, p.value]),
  ) as Record<string, string>;

/** "Wed 11 Nov · …" → { day: 11, month: 10 }; null for any other shape. */
export const labelDay = (label?: string | null): { day: number; month: number } | null => {
  const m = /^(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun) (\d{1,2}) ([A-Z][a-z]{2})\b/.exec((label ?? '').trim());
  const month = m ? MONTHS.indexOf(m[2]) : -1;
  return m && month !== -1 ? { day: Number(m[1]), month } : null;
};

/** The first multi-select of a form – the TechTour's "which evenings". */
export const eveningsFieldOf = (fields: Block[] | null | undefined): Block | undefined =>
  (fields ?? []).find((b) => b.blockType === 'checkboxGroup' && b.name && (b.options?.length ?? 0) > 0);

/** The prefix of an event's key (`event:4`). */
export const EVENT_OPTION_PREFIX = 'event:';

/** The key of an event with a registration form of its own: `event:<id>`. */
export const eventOption = (id: number | string): string => `${EVENT_OPTION_PREFIX}${id}`;

/** The event id in an `event:<id>` key; null for a TechTour evening's key or anything else. */
export const eventIdOf = (option: string | null | undefined): number | null => {
  const m = /^event:(\d{1,9})$/.exec(String(option ?? '').trim());
  return m ? Number(m[1]) : null;
};

/** What the share links and the personal link read of an event (collections/Events.ts). */
export type EventDoc = {
  id: number;
  title?: string | null;
  shortTitle?: string | null;
  slug?: string | null;
  startsAt?: string | null;
  endsAt?: string | null;
  location?: string | null;
  registrationMode?: string | null;
  form?: number | { id: number } | null;
  image?: number | { id: number } | null;
  imageKind?: string | null;
  deadline?: string | null;
  responseBy?: string | null;
};

const idOf = (v: number | { id: number } | null | undefined): number | null =>
  v == null ? null : typeof v === 'object' ? v.id : v;

/**
 * The event whose registration form this is – the latest, should several use
 * it – or null for any other form (the TechTour's, the membership
 * application's). Without `req` on purpose: a local-API read with a `locale`
 * writes it onto the request (see scopeOf in registrations.ts).
 */
export async function eventOfForm(
  payload: Payload,
  formId: number | string | { id: number },
  locale: 'en' | 'de' = 'en',
): Promise<EventDoc | null> {
  const id = typeof formId === 'object' ? formId.id : formId;
  const { docs } = await payload
    .find({
      collection: 'events',
      where: { form: { equals: id } },
      sort: '-startsAt',
      depth: 0,
      limit: 1,
      locale,
      overrideAccess: true,
    })
    .catch(() => ({ docs: [] as unknown[] }));
  return (docs[0] as EventDoc | undefined) ?? null;
}

/** "Thu 17 Dec", in Munich – the shape a TechTour option's label starts with. */
export const dayLabel = (date: Date): string => {
  const p = berlinParts(date);
  return `${p.weekday} ${Number(p.day)} ${MONTHS[Number(p.month) - 1]}`;
};

const berlinTime = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit' });

/** An event's own "evening" (see the top of this file); null unless the event exists and uses this form. */
async function eventEvening(
  payload: Payload,
  formId: number | string,
  option: string,
  locale: 'en' | 'de',
): Promise<Evening | null> {
  const id = eventIdOf(option);
  if (id == null) return null;
  const ev = (await payload
    .findByID({ collection: 'events', id, depth: 0, locale, overrideAccess: true })
    .catch(() => null)) as EventDoc | null;
  if (!ev || String(idOf(ev.form)) !== String(formId)) return null;
  const date = ev.startsAt ? new Date(ev.startsAt) : null;
  const name = ev.shortTitle?.trim() || ev.title?.trim() || `Event ${ev.id}`;
  return {
    option: eventOption(ev.id),
    label: date ? `${dayLabel(date)} · ${name}` : name,
    field: '',
    date,
    company: null,
    title: ev.title?.trim() || null,
    time: date ? berlinTime.format(date) : null,
    location: ev.location?.trim() || null,
    // The picture shows in the host page's bar only when it is the company's logo.
    logo: ev.imageKind === 'logo' ? idOf(ev.image) : null,
    todos: [],
  };
}

/**
 * `locale` is the language of the page's wording (headline, time, place). The
 * option is always matched in English: its label's date is read as "Wed 11 Nov".
 * An `event:<id>` key is the event itself, when it uses this form.
 */
export async function eveningOf(
  payload: Payload,
  formId: number | string | { id: number },
  option: string,
  req?: PayloadRequest,
  locale: 'en' | 'de' = 'en',
): Promise<Evening | null> {
  const id = typeof formId === 'object' ? formId.id : formId;
  if (eventIdOf(option) != null) return eventEvening(payload, id, option, locale);
  const form = await payload
    .findByID({ collection: 'forms', id, depth: 0, locale: 'en', req })
    .catch(() => null);
  const field = eveningsFieldOf(form?.fields as Block[] | undefined);
  const opt = field?.options?.find((o) => o.value === option);
  if (!field?.name || !opt) return null;

  const label = opt.label ?? option;
  const day = labelDay(label);
  const page = (await payload
    .findGlobal({ slug: 'tech-tour', depth: 0, locale, req })
    .catch(() => null)) as { events?: TechTourEvent[] | null } | null;
  const event = day
    ? (page?.events ?? []).find((ev) => {
        if (!ev.date) return false;
        const p = berlinParts(new Date(ev.date));
        return Number(p.day) === day.day && Number(p.month) - 1 === day.month;
      })
    : undefined;

  const tba = !event?.company?.trim() || event.status === 'tba' || /^tba$/i.test(event.company.trim());
  return {
    option,
    label,
    field: field.name,
    date: event?.date ? new Date(event.date) : null,
    company: event && !tba ? event.company!.trim() : null,
    title: event?.title?.trim() || null,
    time: event?.time?.trim() || null,
    location: event?.location?.trim() || null,
    logo: event && !tba && event.logo != null ? (typeof event.logo === 'object' ? event.logo.id : event.logo) : null,
    // A to-do without wording is a row left half-filled in the admin: skipped.
    todos: (event?.todos ?? []).flatMap((t) =>
      t.id && t.text?.trim()
        ? [{ id: t.id, text: t.text.trim(), linkUrl: safeLink(t.linkUrl), linkLabel: t.linkLabel?.trim() || null }]
        : [],
    ),
  };
}

/** Minutes Berlin is ahead of UTC at that instant (60 in winter, 120 in summer). */
const berlinOffset = (date: Date): number => {
  const name =
    new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Berlin', timeZoneName: 'shortOffset' })
      .formatToParts(date)
      .find((p) => p.type === 'timeZoneName')?.value ?? 'GMT+1';
  const m = /GMT([+-])(\d{1,2})(?::(\d{2}))?/.exec(name);
  return m ? (m[1] === '-' ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3] ?? 0)) : 60;
};

/** 00:00 Munich time on the day `date` falls on (in Munich). */
export function startOfBerlinDay(date: Date): Date {
  const p = berlinParts(date);
  const midnight = new Date(Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day)));
  return new Date(midnight.getTime() - berlinOffset(midnight) * 60_000);
}

/** 23:59:59 Munich time on the Sunday of the week the evening falls in. */
export function endOfEventWeek(date: Date): Date {
  const p = berlinParts(date);
  const iso = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(p.weekday) + 1;
  const sunday = new Date(Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day) + (7 - iso), 23, 59, 59));
  return new Date(sunday.getTime() - berlinOffset(sunday) * 60_000);
}
