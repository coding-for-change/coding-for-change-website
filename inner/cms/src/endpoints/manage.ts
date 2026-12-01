import type { Endpoint, Payload, PayloadRequest } from 'payload';
import type { OptionRow } from '../lib/choiceKeys';
import { confirm, confirmationsOf } from '../lib/manage/confirmations';
import { eveningOf, eveningsFieldOf } from '../lib/share/evening';
import {
  eveningsOf,
  registrationOfToken,
  withdraw,
  withdrawable,
  withdrawalsOf,
} from '../lib/manage/store';
import { techTourFormId } from '../lib/retention';
import { afterWithdrawal } from '../lib/share/moveUp';
import type { HostDecisions } from '../lib/share/registrations';

/**
 * The personal TechTour link (/techtour/manage?token=… on the site), as the
 * registered person uses it – public, guarded by nothing but the token:
 *
 *   GET  /api/techtour/manage?token=…&locale=de   the name, when it was sent, and the evenings registered for
 *   POST /api/techtour/manage                     { token, withdraw: [option…], locale } → the same, updated
 *   POST /api/techtour/manage                     { token, confirm: { option, todos: [id…] }, locale } → the same, updated
 *
 * Each evening comes with where it stands: admitted, on the waitlist or not
 * decided yet. An evening the host declined is left out – that news comes
 * from us by mail, not from this page. An admitted evening brings its to-dos
 * (TechTour → Company visits → To-dos), e.g. a host's confidentiality
 * agreement, each ticked once and kept with its wording
 * (lib/manage/confirmations.ts).
 *
 * Evenings can only be given up, never added, and each only until it is over
 * (`withdrawable`, lib/manage/store.ts) – no deadline is named. The
 * registration itself is only read – a withdrawal or a tick goes into its own
 * table. Giving up an evening the host had admitted one to lets the next on
 * its waitlist move up (lib/share/moveUp.ts). Everything answers `no-store`
 * and `noindex`.
 */

const PRIVATE = {
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex, nofollow',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
};

const json = (data: unknown, status = 200) => Response.json(data, { status, headers: PRIVATE });

const invalid = () => json({ error: 'invalid' }, 404);

export type ManageTodo = {
  id: string;
  text: string;
  linkUrl: string | null;
  linkLabel: string | null;
  /** When it was ticked; null while still to do. */
  doneAt: string | null;
};

/** A logo as the site's `mediaUrl()` takes it: the original and its card rendition. */
export type ManageLogo = { url: string; sizes: { card: { url: string | null } } };

export type ManageEvening = {
  option: string;
  /** The form's label for it, in the page's language ("Di 10. Nov · Lio"). */
  label: string;
  date: string | null;
  company: string | null;
  title: string | null;
  time: string | null;
  location: string | null;
  /** The company's logo from the TechTour page; null without one. */
  logo: ManageLogo | null;
  /** When it was given up through the link; null while still registered. */
  withdrawnAt: string | null;
  /** It can still be given up (it is not over yet). */
  open: boolean;
  /** The host's decision so far; null = not decided yet. */
  decision: 'admitted' | 'waitlisted' | null;
  /** What the host needs beforehand – only while admitted, still on it and not over. */
  todos: ManageTodo[];
};

export type ManageView = {
  name: string;
  /** For the greeting ("Hi Lena, …"). */
  firstName: string;
  /** When the registration was sent. */
  sentAt: string | null;
  /** How many evenings it was sent with – declined ones too, which are not listed. */
  picked: number;
  /** A CV came with it. */
  hasCv: boolean;
  /** The newest change since: a decision on a listed evening, a withdrawal or a tick; null while none. */
  updatedAt: string | null;
  /** Some evening can still be given up. */
  open: boolean;
  evenings: ManageEvening[];
};

type Block = { blockType: string; name?: string; options?: OptionRow[] | null };

type SubmissionDoc = {
  id: number;
  form: number | { id: number };
  createdAt?: string | null;
  submissionData?: { field: string; value: unknown }[] | null;
  files?: unknown[] | null;
  choiceKeys?: Record<string, unknown> | null;
  hostDecisions?: HostDecisions | null;
};

type MediaDoc = { id: number; url?: string | null; sizes?: { card?: { url?: string | null } | null } | null };

/** The logos of the evenings, by media id, in one query. */
async function logosOf(payload: Payload, ids: (number | null)[]): Promise<Map<number, ManageLogo>> {
  const wanted = [...new Set(ids.filter((id): id is number => typeof id === 'number'))];
  if (wanted.length === 0) return new Map();
  const found = await payload
    .find({ collection: 'media', where: { id: { in: wanted } }, depth: 0, limit: wanted.length, overrideAccess: true })
    .catch(() => null);
  return new Map(
    ((found?.docs ?? []) as unknown as MediaDoc[]).flatMap((m) =>
      m.url ? [[m.id, { url: m.url, sizes: { card: { url: m.sizes?.card?.url ?? null } } }] as const] : [],
    ),
  );
}

const latest = (times: (string | null | undefined)[]): string | null =>
  times.reduce<string | null>((a, b) => (b && (!a || Date.parse(b) > Date.parse(a)) ? b : a), null);

const localeOf = (raw: unknown): 'en' | 'de' => (raw === 'de' ? 'de' : 'en');

/** The registration behind a token, with its form's evenings question in both languages. */
async function registrationOf(payload: Payload, token: string) {
  const id = await registrationOfToken(payload, token);
  if (id == null) return null;
  const formId = await techTourFormId(payload);
  if (formId == null) return null;
  const doc = (await payload
    .findByID({ collection: 'form-submissions', id, depth: 0, overrideAccess: true })
    .catch(() => null)) as SubmissionDoc | null;
  const docForm = doc && (typeof doc.form === 'object' && doc.form ? doc.form.id : doc.form);
  if (!doc || docForm !== formId) return null;

  // One locale per call and no shared `req` – see lib/share/registrations.ts.
  const [en, de] = await Promise.all(
    (['en', 'de'] as const).map((locale) =>
      payload.findByID({ collection: 'forms', id: formId, depth: 0, locale }).catch(() => null),
    ),
  );
  const fieldEn = eveningsFieldOf((en?.fields ?? []) as Block[]);
  const fieldDe = eveningsFieldOf((de?.fields ?? []) as Block[]);
  if (!fieldEn?.name) return null;
  const options = { en: fieldEn.options ?? [], de: fieldDe?.options ?? [] };
  const picked = eveningsOf(doc, fieldEn.name, options.en, options.de);
  return { doc, formId, options, picked };
}

async function viewOf(
  payload: Payload,
  found: NonNullable<Awaited<ReturnType<typeof registrationOf>>>,
  locale: 'en' | 'de',
): Promise<ManageView> {
  const { doc, formId, options, picked } = found;
  const answers = new Map((doc.submissionData ?? []).map((kv) => [kv.field, String(kv.value ?? '').trim()]));
  const [withdrawals, confirmations] = await Promise.all([
    withdrawalsOf(payload, [doc.id]),
    confirmationsOf(payload, [doc.id]),
  ]);
  const withdrawn = withdrawals.get(doc.id) ?? new Map<string, string>();
  const done = new Map((confirmations.get(doc.id) ?? []).map((c) => [`${c.option} ${c.todo}`, c.at]));
  const labels = new Map(
    [...options.en, ...options[locale]].map((o) => [o.value, o.label?.trim() || o.value]),
  );
  // In the form's (date) order, whatever order they were picked in.
  const order = options.en.map((o) => o.value);
  const keys = [...picked].sort((a, b) => order.indexOf(a) - order.indexOf(b));

  const listed: { evening: Omit<ManageEvening, 'logo'>; logo: number | null }[] = [];
  for (const option of keys) {
    const decided = doc.hostDecisions?.[option]?.decision;
    if (decided === 'declined') continue;
    const decision = decided === 'admitted' || decided === 'waitlisted' ? decided : null;
    const ev = await eveningOf(payload, formId, option, undefined, locale);
    const withdrawnAt = withdrawn.get(option) ?? null;
    const open = withdrawable(ev?.date ?? null);
    listed.push({
      logo: ev?.logo ?? null,
      evening: {
        option,
        label: labels.get(option) ?? option,
        date: ev?.date ? ev.date.toISOString() : null,
        company: ev?.company ?? null,
        title: ev?.title ?? null,
        time: ev?.time ?? null,
        location: ev?.location ?? null,
        withdrawnAt,
        open,
        decision,
        todos:
          decision === 'admitted' && !withdrawnAt && open
            ? (ev?.todos ?? []).map((t) => ({ ...t, doneAt: done.get(`${option} ${t.id}`) ?? null }))
            : [],
      },
    });
  }
  const logos = await logosOf(payload, listed.map((l) => l.logo));
  const evenings: ManageEvening[] = listed.map((l) => ({ ...l.evening, logo: (l.logo != null && logos.get(l.logo)) || null }));
  const shown = new Set(evenings.map((e) => e.option));
  return {
    name: [answers.get('firstName'), answers.get('lastName')].filter(Boolean).join(' '),
    firstName: answers.get('firstName') ?? '',
    sentAt: doc.createdAt ?? null,
    picked: picked.length,
    hasCv: (doc.files ?? []).length > 0,
    // Only what the page shows: a declined evening's decision does not count.
    updatedAt: latest([
      ...[...shown].map((o) => doc.hostDecisions?.[o]?.at),
      ...[...withdrawn].filter(([o]) => shown.has(o)).map(([, at]) => at),
      ...[...done].filter(([key]) => shown.has(key.split(' ')[0])).map(([, at]) => at),
    ]),
    open: evenings.some((e) => e.open),
    evenings,
  };
}

const read: Endpoint = {
  path: '/techtour/manage',
  method: 'get',
  handler: async (req: PayloadRequest) => {
    const token = String(req.searchParams.get('token') ?? '');
    const found = await registrationOf(req.payload, token);
    if (!found) return invalid();
    return json(await viewOf(req.payload, found, localeOf(req.searchParams.get('locale'))));
  },
};

const update: Endpoint = {
  path: '/techtour/manage',
  method: 'post',
  handler: async (req: PayloadRequest) => {
    let body: { token?: unknown; withdraw?: unknown; confirm?: unknown; locale?: unknown };
    try {
      body = ((await req.json?.()) ?? {}) as typeof body;
    } catch {
      return json({ error: 'Invalid JSON body.' }, 400);
    }
    const found = await registrationOf(req.payload, String(body.token ?? ''));
    if (!found) return invalid();
    const locale = localeOf(body.locale);

    if (body.confirm != null) {
      const asked = (body.confirm ?? {}) as { option?: unknown; todos?: unknown };
      const option = String(asked.option ?? '');
      const ids = Array.isArray(asked.todos) ? [...new Set(asked.todos.map(String))] : [];
      if (!found.picked.includes(option) || ids.length === 0 || ids.length > 20) {
        return json({ error: 'Not a to-do of this registration.' }, 400);
      }
      // Only while admitted, still on the evening and before it is over –
      // otherwise the page is out of date: it reads the view again (403).
      const ev = await eveningOf(req.payload, found.formId, option, undefined, locale);
      const gaveUp = (await withdrawalsOf(req.payload, [found.doc.id])).get(found.doc.id)?.has(option);
      const todos = (ev?.todos ?? []).filter((t) => ids.includes(t.id));
      if (
        found.doc.hostDecisions?.[option]?.decision !== 'admitted' ||
        gaveUp ||
        !withdrawable(ev?.date ?? null) ||
        todos.length !== ids.length
      ) {
        return json({ error: 'closed' }, 403);
      }
      const now = await confirm(req.payload, found.doc.id, option, todos, locale);
      if (now.length) req.payload.logger.info(`[manage] registration ${found.doc.id} confirmed ${option}: ${now.join(', ')}`);
      return json(await viewOf(req.payload, found, locale));
    }

    const options = Array.isArray(body.withdraw) ? body.withdraw.map(String) : [];
    // Only evenings this registration was sent with: giving up, never adding.
    if (options.length === 0 || options.length > 20 || !options.every((o) => found.picked.includes(o))) {
      return json({ error: 'Not an evening of this registration.' }, 400);
    }
    const dates = await Promise.all(options.map((o) => eveningOf(req.payload, found.formId, o).then((ev) => ev?.date ?? null)));
    if (!dates.every((d) => withdrawable(d))) return json({ error: 'closed' }, 403);

    const gaveUp = await withdraw(req.payload, found.doc.id, options);
    if (gaveUp.length) {
      req.payload.logger.info(`[manage] registration ${found.doc.id} withdrew from ${gaveUp.join(', ')}`);
      // As decided before the withdrawal: an admitted person's spot is free now.
      await afterWithdrawal(req.payload, found.doc.id, gaveUp, found.doc.hostDecisions);
    }
    return json(await viewOf(req.payload, found, locale));
  },
};

export const manageEndpoints: Endpoint[] = [read, update];
