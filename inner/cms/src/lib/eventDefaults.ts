/**
 * The event types and what each one starts with (the "Standards je Event-Typ"
 * of the events template). Choosing a type in the admin fills these in
 * (components/events/EventTypeDefaults.tsx); every one of them stays
 * changeable per event afterwards – a talk can still run on our platform, a
 * company evening through Google Forms.
 *
 * - registration: our platform (a form on the event page) or an external link
 *   (Luma, Google Forms, …), whose button leads straight there.
 * - recap: the slider with photos of other events at the end of the page
 *   ("It's going to be awesome", after the event "It was awesome"). Off for
 *   hackathons, which are mostly internal, and for events with their own
 *   design.
 */

export const EVENT_TYPES = ['company-evening', 'talk', 'hackathon', 'community', 'series'] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export type RegistrationMode = 'platform' | 'external';

export const EVENT_TYPE_LABELS: Record<EventType, string> = {
  'company-evening': 'Company evening',
  talk: 'Talk / speaker event',
  hackathon: 'Hackathon',
  community: 'Community night',
  series: 'Event series',
};

export const EVENT_TYPE_DEFAULTS: Record<EventType, { registrationMode: RegistrationMode; recap: boolean }> = {
  'company-evening': { registrationMode: 'platform', recap: true },
  talk: { registrationMode: 'external', recap: true },
  hackathon: { registrationMode: 'platform', recap: false },
  community: { registrationMode: 'external', recap: true },
  series: { registrationMode: 'platform', recap: false },
};

export const isEventType = (value: unknown): value is EventType =>
  typeof value === 'string' && (EVENT_TYPES as readonly string[]).includes(value);

/** "An evening at Manex AI" → "an-evening-at-manex-ai"; German letters spelled out. */
export const slugify = (text: string): string =>
  text
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/g, '');
