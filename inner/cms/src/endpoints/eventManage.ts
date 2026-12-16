import type { Endpoint, Payload, PayloadRequest } from 'payload';
import { cancellable, isLate, lateFrom } from '../lib/manage/eventCancel';
import { hadEventMail } from '../lib/mailing/store';
import { registrationOfToken, withdraw, withdrawalsOf } from '../lib/manage/store';
import { eveningOf, eventOfForm, eventOption, type EventDoc } from '../lib/share/evening';
import { afterWithdrawal } from '../lib/share/moveUp';
import type { HostDecisions } from '../lib/share/registrations';
import { decisionOn } from '../lib/share/standing';

/**
 * The personal link of an event registration (/events/manage?token=… on the
 * site, sent with the confirmation mail – lib/manage/eventCancel.ts), as the
 * registered person uses it – public, guarded by nothing but the token:
 *
 *   GET  /api/events/manage?token=…&locale=de   the event, where they stand, whether they can still cancel
 *   POST /api/events/manage                     { token, cancel: true, locale } → the same, cancelled
 *
 * Mounted on the events collection (collections/Events.ts), not with the
 * TechTour link's endpoints (endpoints/manage.ts): Payload hands every
 * /api/events/… request to that collection's own endpoints and never looks at
 * the root ones.
 *
 * Only a registration through the form of an event (`eventOfForm`) opens
 * anything; any other token answers 404. Where it stands is the host's
 * decision on the share page (`hostDecisions` under `event:<id>`): admitted,
 * on the waitlist, or nothing yet – a declined one reads as nothing yet, that
 * news comes from us by mail. Where the host decided nothing, our own decision
 * in Event applications counts (lib/share/standing.ts) – once the person has
 * had a mail from an event mailing, so the page never gets ahead of it.
 * Cancelling is a withdrawal under `event:<id>` (lib/manage/store.ts),
 * possible until the event starts and never undone here; the registration
 * itself is only read. When someone who was in cancels, the first on the
 * waitlist moves up, while the event's share link says so (lib/share/moveUp.ts).
 * Everything answers `no-store` and `noindex`.
 */

const PRIVATE = {
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex, nofollow',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
};

const json = (data: unknown, status = 200) => Response.json(data, { status, headers: PRIVATE });

const invalid = () => json({ error: 'invalid' }, 404);

const localeOf = (raw: unknown): 'en' | 'de' => (raw === 'de' ? 'de' : 'en');

export type EventManageView = {
  /** For the greeting ("Hi Lena, …"); '' when the form has no `firstName`. */
  firstName: string;
  /** When the registration was sent. */
  registeredAt: string | null;
  event: {
    title: string;
    /** The start; null without one. */
    date: string | null;
    /** The start's time in Munich ("18:00"); null without a date. */
    time: string | null;
    location: string | null;
    /** Its page is /events/<slug>. */
    slug: string | null;
    /** "People hear back by", for a selection; null when a spot is confirmed right away. */
    responseBy: string | null;
  };
  /** When it was cancelled through the link; null while still registered. */
  withdrawnAt: string | null;
  /** It can still be cancelled: the event has not started yet. */
  open: boolean;
  /** The host's decision so far; null = not decided yet (a declined one too). */
  decision: 'admitted' | 'waitlisted' | null;
  /** From when a cancellation is at short notice: 36 hours before the start; null without a date. */
  lateFrom: string | null;
};

type SubmissionDoc = {
  id: number;
  form?: number | { id: number } | null;
  createdAt?: string | null;
  submissionData?: { field: string; value: unknown }[] | null;
  hostDecisions?: HostDecisions | null;
  reviewStatus?: string | null;
};

type Found = { doc: SubmissionDoc; formId: number; event: EventDoc; option: string };

/** The registration behind a token, when it came through the form of an event. */
async function registrationOf(payload: Payload, token: string, locale: 'en' | 'de'): Promise<Found | null> {
  const id = await registrationOfToken(payload, token);
  if (id == null) return null;
  const doc = (await payload
    .findByID({ collection: 'form-submissions', id, depth: 0, overrideAccess: true })
    .catch(() => null)) as SubmissionDoc | null;
  const formId = doc?.form != null ? (typeof doc.form === 'object' ? doc.form.id : doc.form) : null;
  if (!doc || formId == null) return null;
  const event = await eventOfForm(payload, formId, locale);
  if (!event) return null;
  return { doc, formId, event, option: eventOption(event.id) };
}

const startOf = (event: EventDoc): Date | null => (event.startsAt ? new Date(event.startsAt) : null);

async function viewOf(payload: Payload, found: Found, locale: 'en' | 'de'): Promise<EventManageView> {
  const { doc, formId, event, option } = found;
  const answers = new Map((doc.submissionData ?? []).map((kv) => [kv.field, String(kv.value ?? '').trim()]));
  // Title, time and place as the host's share page names the event.
  const [evening, withdrawals] = await Promise.all([
    eveningOf(payload, formId, option, undefined, locale),
    withdrawalsOf(payload, [doc.id]),
  ]);
  const start = evening?.date ?? startOf(event);
  const decided =
    doc.hostDecisions?.[option]?.decision ?? ((await hadEventMail(payload, doc.id)) ? decisionOn(doc, option) : null);
  return {
    firstName: answers.get('firstName') ?? '',
    registeredAt: doc.createdAt ?? null,
    event: {
      title: evening?.title || event.title?.trim() || '',
      date: start ? start.toISOString() : null,
      time: evening?.time ?? null,
      location: evening?.location || event.location?.trim() || null,
      slug: event.slug ?? null,
      responseBy: event.responseBy ?? null,
    },
    withdrawnAt: withdrawals.get(doc.id)?.get(option) ?? null,
    open: cancellable(start),
    decision: decided === 'admitted' || decided === 'waitlisted' ? decided : null,
    lateFrom: start ? lateFrom(start).toISOString() : null,
  };
}

const read: Endpoint = {
  path: '/manage',
  method: 'get',
  handler: async (req: PayloadRequest) => {
    const locale = localeOf(req.searchParams.get('locale'));
    const found = await registrationOf(req.payload, String(req.searchParams.get('token') ?? ''), locale);
    if (!found) return invalid();
    return json(await viewOf(req.payload, found, locale));
  },
};

const cancel: Endpoint = {
  path: '/manage',
  method: 'post',
  handler: async (req: PayloadRequest) => {
    let body: { token?: unknown; cancel?: unknown; locale?: unknown };
    try {
      body = ((await req.json?.()) ?? {}) as typeof body;
    } catch {
      return json({ error: 'Invalid JSON body.' }, 400);
    }
    const locale = localeOf(body.locale);
    const found = await registrationOf(req.payload, String(body.token ?? ''), locale);
    if (!found) return invalid();
    if (body.cancel !== true) return json({ error: 'Nothing to change.' }, 400);

    // Once the event has started the page is out of date: it reads the view again (403).
    const start = startOf(found.event);
    if (!cancellable(start)) return json({ error: 'closed' }, 403);
    const now = await withdraw(req.payload, found.doc.id, [found.option]);
    if (now.length) {
      req.payload.logger.info(
        `[manage] registration ${found.doc.id} cancelled ${found.option}${isLate(start) ? ' at short notice' : ''}`,
      );
      // As decided before the cancellation: their spot is free now.
      await afterWithdrawal(req.payload, found.doc, now);
    }
    return json(await viewOf(req.payload, found, locale));
  },
};

export const eventManageEndpoints: Endpoint[] = [read, cancel];
