import type { CmsEvent, CmsMedia } from '../api/types';

/**
 * What /events and the event pages work out from an event's CMS fields
 * (inner/cms/src/collections/Events.ts): upcoming or past, where its page is,
 * whether registration is open, and the dates as the design writes them.
 *
 * Dates are Munich time wherever the visitor is: the events happen there, and
 * a deadline at 23:59 is already the next day further east – which would also
 * make the server's HTML disagree with the browser's.
 */
export const EVENTS_TZ = 'Europe/Berlin';

export type EventLocale = 'en' | 'de';

/** The four kinds the page groups events into (type label, filter chip). */
export type EventCategory = 'company' | 'talk' | 'community' | 'series';

export const CATEGORY: Record<CmsEvent['type'], EventCategory> = {
    'company-evening': 'company',
    talk: 'talk',
    hackathon: 'community',
    community: 'community',
    series: 'series',
};

/** The filter chips above "Coming up". A series of company evenings counts as company evenings. */
export type EventFilter = 'all' | 'company' | 'talk' | 'community';
export const EVENT_FILTERS: EventFilter[] = ['all', 'company', 'talk', 'community'];

export const matchesFilter = (ev: CmsEvent, filter: EventFilter): boolean => {
    if (filter === 'all') return true;
    const category = CATEGORY[ev.type];
    return filter === 'company' ? category === 'company' || category === 'series' : category === filter;
};

const toDate = (value?: string | null): Date | null => {
    if (!value) return null;
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
};

const dayKey = (d: Date) =>
    new Intl.DateTimeFormat('en-CA', {
        timeZone: EVENTS_TZ,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).format(d);

/** Past once its (last) day is over in Munich: on the day itself it is still coming up. */
export const isPast = (ev: CmsEvent, now: number): boolean => {
    const last = toDate(ev.endsAt) ?? toDate(ev.startsAt);
    return last ? dayKey(last) < dayKey(new Date(now)) : false;
};

/** Upcoming soonest first, past latest first. */
export const splitEvents = (events: CmsEvent[], now: number) => {
    const start = (ev: CmsEvent) => toDate(ev.startsAt)?.getTime() ?? 0;
    return {
        upcoming: events.filter((ev) => !isPast(ev, now)).sort((a, b) => start(a) - start(b)),
        past: events.filter((ev) => isPast(ev, now)).sort((a, b) => start(b) - start(a)),
    };
};

/** An event with a design of its own (the Tech Tour) lives on its own page. */
export const hasOwnPage = (ev: CmsEvent): boolean => Boolean(ev.customDesign && ev.customPage);

export const eventHref = (ev: CmsEvent): string =>
    hasOwnPage(ev) ? (ev.customPage as string) : `/events/${encodeURIComponent(ev.slug)}`;

export const isExternalHref = (href: string): boolean => /^https?:\/\//i.test(href);

export const mediaOf = (value: CmsMedia | number | null | undefined): CmsMedia | null =>
    value && typeof value === 'object' && value.url ? value : null;

// ---- Registration ---------------------------------------------------------

/**
 * - open: people can register now
 * - soon: registration opens later ("Opens soon")
 * - closed: the deadline has passed
 * - none: nothing to register through (no form, no link) – or an event that
 *   needs no registration
 * - past: the event took place
 */
export type RegState = 'open' | 'soon' | 'closed' | 'none' | 'past';

/**
 * How it reads:
 * - select: a selection, people hear back by a date ("Applications open")
 * - signup: our form, a spot is confirmed at once ("Sign-up open")
 * - external: someone else's page, e.g. Luma ("Registration open")
 */
export type RegWording = 'select' | 'signup' | 'external';

export interface Registration {
    state: RegState;
    wording: RegWording;
    /** The form is on this page (#register); false for external links and own pages. */
    onPage: boolean;
    opensAt: Date | null;
    deadline: Date | null;
    responseBy: Date | null;
    /** The page people register on, for an external link. */
    url: string | null;
}

export const registrationOf = (ev: CmsEvent, now: number): Registration => {
    const external = ev.registrationMode === 'external';
    const responseBy = toDate(ev.responseBy);
    const url = external ? ev.link?.url?.trim() || null : null;
    const base = {
        wording: (responseBy ? 'select' : external ? 'external' : 'signup') as RegWording,
        onPage: !external && Boolean(ev.form) && !hasOwnPage(ev),
        opensAt: toDate(ev.opensAt),
        deadline: toDate(ev.deadline),
        responseBy,
        url,
    };
    if (isPast(ev, now)) return { ...base, state: 'past' };
    if (base.opensAt && now < base.opensAt.getTime()) return { ...base, state: 'soon' };
    // An own page (the Tech Tour) takes its registrations there.
    const target = external ? Boolean(url) : Boolean(ev.form) || hasOwnPage(ev);
    if (!target) return { ...base, state: 'none' };
    if (base.deadline && now > base.deadline.getTime()) return { ...base, state: 'closed' };
    return { ...base, state: 'open' };
};

// ---- Dates ----------------------------------------------------------------

const parts = (d: Date, locale: string, options: Intl.DateTimeFormatOptions) =>
    Object.fromEntries(
        new Intl.DateTimeFormat(locale, { timeZone: EVENTS_TZ, ...options })
            .formatToParts(d)
            .map((p) => [p.type, p.value])
    ) as Record<string, string>;

/** "Mon, 11 Jan" / "Mo., 11. Jan."; with the year on request. */
export const formatDay = (d: Date, locale: EventLocale, withYear = false): string => {
    if (locale === 'de') {
        return d.toLocaleDateString('de-DE', {
            timeZone: EVENTS_TZ,
            weekday: 'short',
            day: 'numeric',
            month: 'short',
            ...(withYear ? { year: 'numeric' } : {}),
        });
    }
    // en-US names ("Sep", not the British "Sept"), in British order.
    const p = parts(d, 'en-US', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
    return `${p.weekday}, ${p.day} ${p.month}${withYear ? ` ${p.year}` : ''}`;
};

/** "18:30". */
export const formatTime = (d: Date): string =>
    d.toLocaleTimeString('de-DE', { timeZone: EVENTS_TZ, hour: '2-digit', minute: '2-digit' });

/** A start at midnight means the time was left open. */
const hasTime = (d: Date) => formatTime(d) !== '00:00';

const sameDay = (a: Date, b: Date) => dayKey(a) === dayKey(b);

/** "18:30" or "10:00–20:00"; empty while the date is not fixed or no time was set. */
export const timeRange = (ev: CmsEvent): string => {
    const start = toDate(ev.startsAt);
    if (!start || ev.dateText || !hasTime(start)) return '';
    const end = toDate(ev.endsAt);
    return end && sameDay(start, end) && hasTime(end) && end > start
        ? `${formatTime(start)}–${formatTime(end)}`
        : formatTime(start);
};

/**
 * The "When" fact, as its date and its time: "Wed, 20 Jan 2027" + "18:30",
 * "Mon, 9 Nov – Thu, 12 Nov 2026" or "Spring 2027" (no time).
 */
export const whenParts = (ev: CmsEvent, locale: EventLocale): { date: string; time: string } => {
    if (ev.dateText) return { date: ev.dateText, time: '' };
    const start = toDate(ev.startsAt);
    if (!start) return { date: '', time: '' };
    const end = toDate(ev.endsAt);
    if (end && !sameDay(start, end)) {
        return { date: `${formatDay(start, locale)} – ${formatDay(end, locale, true)}`, time: '' };
    }
    return { date: formatDay(start, locale, true), time: timeRange(ev) };
};

/** "Nov 2026" / "Nov. 2026". */
export const monthYear = (value: string | null | undefined, locale: EventLocale): string => {
    const d = toDate(value);
    return d
        ? d.toLocaleDateString(locale === 'de' ? 'de-DE' : 'en-US', {
              timeZone: EVENTS_TZ,
              month: 'short',
              year: 'numeric',
          })
        : '';
};

const upper = (text: string) => text.replace(/\./g, '').toUpperCase();

/**
 * The date column of the timeline: weekday, day, month and year, stacked –
 * "WED / 20 / JAN 2027", "MON–THU / 9–12 / NOV 2026", or for a date not
 * fixed yet "SPRING / 2027 / 4 EVENINGS". `line` is all of it on one line,
 * for phones.
 */
export interface DateBlock {
    top: string;
    big: string;
    bottom: string;
    line: string;
}

export const dateBlock = (ev: CmsEvent, locale: EventLocale, eveningsLabel = ''): DateBlock => {
    if (ev.dateText) {
        const words = ev.dateText.trim().split(/\s+/);
        const big = words.pop() ?? '';
        const top = upper(words.join(' '));
        return { top, big, bottom: upper(eveningsLabel), line: upper(ev.dateText) };
    }
    const loc = locale === 'de' ? 'de-DE' : 'en-US';
    const start = toDate(ev.startsAt);
    if (!start) return { top: '', big: '', bottom: '', line: '' };
    const s = parts(start, loc, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
    const end = toDate(ev.endsAt);
    if (end && !sameDay(start, end)) {
        const e = parts(end, loc, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
        const top = `${upper(s.weekday)}–${upper(e.weekday)}`;
        const big = `${s.day.replace('.', '')}–${e.day.replace('.', '')}`;
        const months = s.month === e.month ? upper(e.month) : `${upper(s.month)}–${upper(e.month)}`;
        const bottom = `${months} ${e.year}`;
        return { top, big, bottom, line: `${big} ${bottom}` };
    }
    const top = upper(s.weekday);
    const big = s.day.replace('.', '');
    const bottom = `${upper(s.month)} ${s.year}`;
    return { top, big, bottom, line: `${top} ${big} ${bottom}` };
};

// ---- Photos of past events --------------------------------------------------

export interface RecapPhoto {
    key: string;
    image: CmsMedia;
    caption: string;
    when: string;
}

/**
 * The photos an event lends to the slider of other events: its gallery, then
 * its picture when that is a photo (not a poster or a logo), each one once.
 * So an event needs no gallery to show up there.
 */
const photosOf = (ev: CmsEvent): Omit<RecapPhoto, 'when'>[] => {
    const seen = new Set<number>();
    const out: Omit<RecapPhoto, 'when'>[] = [];
    (ev.gallery ?? []).forEach((item, i) => {
        const image = mediaOf(item.image);
        if (!image || seen.has(image.id)) return;
        seen.add(image.id);
        out.push({ key: `${ev.id}-${item.id ?? i}`, image, caption: item.caption || ev.title });
    });
    const picture = ev.imageKind === 'photo' ? mediaOf(ev.image) : null;
    if (picture && !seen.has(picture.id)) out.push({ key: `${ev.id}-picture`, image: picture, caption: ev.title });
    return out;
};

/**
 * The photos for the slider at the end of an event page ("It's going to be
 * awesome" before the event, "It was awesome" after it): from other past
 * events, latest event first and taking turns between them, so the slider
 * shows many evenings rather than one.
 */
export const recapPhotos = (
    events: CmsEvent[],
    now: number,
    locale: EventLocale,
    exceptId?: number,
    max = 8
): RecapPhoto[] => {
    const sources = splitEvents(events, now)
        .past.filter((ev) => ev.id !== exceptId)
        .map((ev) => ({ ev, photos: photosOf(ev) }))
        .filter((source) => source.photos.length > 0);
    const out: RecapPhoto[] = [];
    for (let i = 0; out.length < max; i++) {
        let added = false;
        for (const { ev, photos } of sources) {
            const photo = photos[i];
            if (!photo) continue;
            added = true;
            out.push({ ...photo, when: monthYear(ev.startsAt, locale) });
            if (out.length >= max) break;
        }
        if (!added) break;
    }
    return out;
};

/** An event's own photos, for its page once it took place. */
export const galleryOf = (ev: CmsEvent, locale: EventLocale): RecapPhoto[] =>
    (ev.gallery ?? []).flatMap((item, i) => {
        const image = mediaOf(item.image);
        return image
            ? [{ key: `${ev.id}-${item.id ?? i}`, image, caption: item.caption || ev.title, when: monthYear(ev.startsAt, locale) }]
            : [];
    });

/** Fill "{name}" placeholders. */
export const fill = (text: string, values: Record<string, string | number>): string =>
    text.replace(/\{(\w+)\}/g, (match, key) => (key in values ? String(values[key]) : match));
