'use client';
import { useRouter } from 'next/navigation';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Banner,
  Button,
  ChevronIcon,
  Pill,
  Popup,
  PopupList,
  SearchIcon,
  SetStepNav,
  TextareaInput,
  ViewDescription,
} from '@payloadcms/ui';
import { REVIEW_SCORE_MAX, REVIEW_SCORE_MIN, REVIEW_STATUSES } from '../../fields/review';
import { APPLICATION_STAGES, type ApplicationStage } from '../../lib/stageOptions';
import type { PersonMail } from '../../lib/mailing/store';
import { consentedToSharing } from '../../lib/sharingConsent';
import {
  answerRows,
  byEmail,
  choiceFieldOf,
  choiceKeysOf,
  filesOf,
  formIdOf,
  HOST_DECISION_LABELS,
  hostDecisionOf,
  personOf,
  SORTS,
  sortSubmissions,
  summaryOf,
  type FileDoc,
  type FormDoc,
  type ReviewStatus,
  type SortKey,
  type Submission,
} from './model';
import {
  eventKeyOf,
  eventOf,
  eventsByForm,
  eventTitleOf,
  formLabel,
  linkedForm,
  otherScope,
  REVIEW_HEADINGS,
  REVIEW_PATHS,
  scopeOfForm,
  tabsOf,
  type EventRow,
  type ReviewScope,
} from './scope';
import { PageHeader } from '../shared/PageHeader';
import './review.css';

/**
 * Go through what came in through the forms one by one: the answers under
 * their questions, the CV beside them, a score from 1 to 10, a decision and
 * notes. Everything saves as it is set, to the same fields the submission's
 * own admin page and the Excel export use.
 *
 * Two views, one per `scope` (scope.ts): "Review applications"
 * (/admin/review) has the club's forms as tabs – the membership application
 * first, then every other form something came in through – and "Event
 * applications" (/admin/event-applications) the TechTour and every form an
 * event registers through, newest first. A link to a form of the other view
 * (an old /admin/review?form=techtour&id=12, say) goes on to it, query and
 * all, and so does "Also in …" under a person for a form of the other view.
 *
 * Keyboard: ↑/↓ (or K/J) move through the list, 1–9 and 0 (= 10) score,
 * A / U / R decide, N jumps to the notes, / to the search.
 *
 * An event's own form has no evenings to pick: its one "evening" is the event,
 * under the key `event:<id>` (lib/share/evening.ts). The host's side – the
 * counts, the decision in the list, the host decisions under the person, the
 * withdrawals and the host's rating – shows for it as for a TechTour evening
 * picked in the filter, and "Share with the host" makes a share link for it.
 *
 * TechTour registrations can also be marked "Coding for Change member" (M):
 * the host page shows it as a badge and the mass mail can go to members only.
 * The mark is not a field of the submission but a row in its own table
 * (lib/members.ts), set through /api/techtour/members.
 *
 * An evening someone gave up through their own link (/techtour/manage) shows
 * as "Withdrew" – under the host decisions, struck through in the answer, and
 * with an evening picked, in the list and outside the counts, as on the host's
 * page. "Add back" there puts it back (and "Undo" takes that back). The
 * registration itself is never changed: each withdrawal and each add-back is a
 * row of its own (lib/manage/store.ts), through /api/techtour/withdrawals.
 *
 * Mails a person got through the mailing tool (/admin/mailing) are listed
 * under them, and marked in the list. For the applications, "Decide by score"
 * accepts everyone still unreviewed from a score up and rejects the rest of
 * them in one go – the speedrun applications and anyone without a score are
 * left alone – and can be undone right after.
 */

type Props = { scope: ReviewScope; apiRoute: string; adminRoute: string };

/** Per registration id, each evening given up or added back since: its newest state. */
type EveningState = { withdrawn: boolean; at: string; by: string };
type Evenings = Record<number, Record<string, EveningState>>;

/** Per registration id and evening: the host's 1–10 rating, and a move up from the waitlist (/api/techtour/host-marks). */
type MoveUp = { at: string; mailStatus: 'sent' | 'failed' | 'no-address'; mailError: string | null };
type HostMarks = {
  scores: Record<number, Record<string, number>>;
  moves: Record<number, Record<string, MoveUp>>;
};

const DECISIONS = REVIEW_STATUSES.filter((s) => s.value !== 'unreviewed');
const DECISION_KEYS: Record<string, ReviewStatus> = { a: 'accepted', u: 'unsure', r: 'rejected' };
const SCORES = Array.from(
  { length: REVIEW_SCORE_MAX - REVIEW_SCORE_MIN + 1 },
  (_, i) => REVIEW_SCORE_MIN + i,
);

type StatusFilter = 'all' | ReviewStatus;
type SaveState = 'idle' | 'saving' | 'saved' | 'error';
type ReviewPatch = Partial<Pick<Submission, 'reviewScore' | 'reviewStatus' | 'reviewNotes'>>;

const statusOf = (s: Submission): ReviewStatus => s.reviewStatus ?? 'unreviewed';

const when = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Berlin',
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});
const day = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', day: 'numeric', month: 'short' });

/** Every document of a REST list, page by page. */
async function fetchAll<T>(url: string): Promise<T[]> {
  const out: T[] = [];
  for (let page = 1; page <= 50; page++) {
    const res = await fetch(`${url}&limit=200&page=${page}`, { credentials: 'include' });
    if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
    const data = (await res.json()) as { docs: T[]; hasNextPage?: boolean };
    out.push(...data.docs);
    if (!data.hasNextPage) break;
  }
  return out;
}

const isTyping = (target: EventTarget | null) => {
  const el = target as HTMLElement | null;
  return Boolean(
    el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable),
  );
};

export function ReviewWorkspace({ scope, apiRoute, adminRoute }: Props) {
  const router = useRouter();
  const [forms, setForms] = useState<FormDoc[]>([]);
  // The events with a registration form of their own: which forms are event forms.
  const [events, setEvents] = useState<EventRow[]>([]);
  const [subs, setSubs] = useState<Submission[]>([]);
  const [files, setFiles] = useState<Map<number, FileDoc>>(new Map());
  const [members, setMembers] = useState<Set<number>>(new Set());
  // Membership applications: interview held / admitted / … (lib/stages.ts).
  const [stages, setStages] = useState<Record<number, ApplicationStage>>({});
  const [evenings, setEvenings] = useState<Evenings>({});
  const [marks, setMarks] = useState<HostMarks>({ scores: {}, moves: {} });
  const [mails, setMails] = useState<PersonMail[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  // On the way to the other view, for a link to one of its forms.
  const [leaving, setLeaving] = useState(false);

  const [formId, setFormId] = useState<number | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [choiceFilter, setChoiceFilter] = useState<string>('all');
  const [sort, setSort] = useState<SortKey>('newest');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [notes, setNotes] = useState('');

  const listRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const notesRef = useRef<HTMLDivElement>(null);

  // ---- load ----------------------------------------------------------------
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    (async () => {
      try {
        const [formDocs, eventDocs, subDocs, fileDocs, memberIds, withdrawn, sentMails, hostMarks, appStages] = await Promise.all([
          fetchAll<FormDoc>(`${apiRoute}/forms?depth=0&locale=en`),
          fetchAll<EventRow>(
            `${apiRoute}/events?depth=0&locale=en&select[title]=true&select[shortTitle]=true&select[startsAt]=true&select[form]=true`,
          ),
          fetchAll<Submission>(`${apiRoute}/form-submissions?depth=0&sort=-createdAt`),
          fetchAll<FileDoc>(`${apiRoute}/applicant-files?depth=0`),
          fetch(`${apiRoute}/techtour/members`, { credentials: 'include' }).then(async (res) => {
            if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
            return ((await res.json()) as { ids: number[] }).ids;
          }),
          fetch(`${apiRoute}/techtour/withdrawals`, { credentials: 'include' }).then(async (res) => {
            if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
            return ((await res.json()) as { evenings: Evenings }).evenings;
          }),
          // The mails sent – nice to have, so a failure here leaves the review usable.
          fetch(`${apiRoute}/mailing/people`, { credentials: 'include' })
            .then(async (res) => (res.ok ? ((await res.json()) as { mails: PersonMail[] }).mails : []))
            .catch(() => [] as PersonMail[]),
          // The hosts' ratings and the waitlist's moves – nice to have, too.
          fetch(`${apiRoute}/techtour/host-marks`, { credentials: 'include' })
            .then(async (res) => (res.ok ? ((await res.json()) as HostMarks) : { scores: {}, moves: {} }))
            .catch((): HostMarks => ({ scores: {}, moves: {} })),
          // Interview / admission stages – nice to have, too.
          fetch(`${apiRoute}/applications/stages`, { credentials: 'include' })
            .then(async (res) =>
              res.ok ? ((await res.json()) as { stages: Record<number, ApplicationStage> }).stages : {},
            )
            .catch((): Record<number, ApplicationStage> => ({})),
        ]);
        if (cancelled) return;
        setForms(formDocs);
        setEvents(eventDocs);
        setSubs(subDocs);
        setFiles(new Map(fileDocs.map((f) => [f.id, f])));
        setMembers(new Set(memberIds));
        setEvenings(withdrawn);
        setMails(sentMails);
        setMarks(hostMarks);
        setStages(appStages);
      } catch (err) {
        if (!cancelled) setError(`Could not load the submissions (${(err as Error).message}).`);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [apiRoute, reloadKey]);

  // ---- this view's forms, in their order, with their counts -------------------
  const counts = useMemo(() => {
    const map = new Map<number, number>();
    for (const s of subs) map.set(formIdOf(s), (map.get(formIdOf(s)) ?? 0) + 1);
    return map;
  }, [subs]);

  const eventByForm = useMemo(() => eventsByForm(events), [events]);
  const tabs = useMemo(() => tabsOf(scope, forms, subs, eventByForm), [scope, forms, subs, eventByForm]);

  // Start where the URL says (?form=techtour&id=12), else on the first tab. A
  // form of the other view is opened there, with the same query.
  useEffect(() => {
    if (loading || leaving || formId !== null) return;
    const linked = linkedForm(window.location.search, forms, subs);
    if (linked && scopeOfForm(linked, eventByForm) !== scope) {
      setLeaving(true);
      router.replace(`${adminRoute}${REVIEW_PATHS[otherScope(scope)]}${window.location.search}`);
      return;
    }
    if (tabs.length === 0) return;
    const start = (linked && tabs.find((f) => f.id === linked.id)) || tabs[0];
    const sub = subs.find((s) => s.id === Number(new URLSearchParams(window.location.search).get('id')));
    setFormId(start.id);
    if (sub && formIdOf(sub) === start.id) setSelectedId(sub.id);
  }, [loading, leaving, formId, forms, subs, tabs, eventByForm, scope, adminRoute, router]);

  const form = useMemo(() => forms.find((f) => f.id === formId), [forms, formId]);
  /** When the person gave this evening up, if it is given up now. */
  const gaveUpAt = useCallback(
    (id: number, key: string) => (evenings[id]?.[key]?.withdrawn ? evenings[id][key].at : undefined),
    [evenings],
  );
  const techTour = form?.title.trim().toLowerCase() === 'techtour';
  const applications = form?.title.trim().toLowerCase() === 'application';
  /** An event's own form: its event, and the key the host's side of it is filed under (`event:<id>`). */
  const event = useMemo(() => eventOf(form, eventByForm), [form, eventByForm]);
  const eventKey = useMemo(() => eventKeyOf(form, eventByForm), [form, eventByForm]);
  /** Mails sent through the mailing tool, per lower-cased address, newest first. */
  const mailsByEmail = useMemo(() => {
    const map = new Map<string, PersonMail[]>();
    for (const m of mails) map.set(m.email, [...(map.get(m.email) ?? []), m]);
    return map;
  }, [mails]);
  // The TechTour's "which evenings"; an event's own form has none to pick – its one evening is the event.
  const choiceField = useMemo(() => (event ? undefined : choiceFieldOf(form)), [form, event]);
  /** The evening whose host side shows: an event form's event, always, or the one picked in the filter. */
  const evening = eventKey ?? (choiceField?.name && choiceFilter !== 'all' ? choiceFilter : null);
  const people = useMemo(() => byEmail(subs), [subs]);
  const formTitleById = useMemo(() => new Map(forms.map((f) => [f.id, f])), [forms]);

  // ---- the list --------------------------------------------------------------
  const inForm = useMemo(() => subs.filter((s) => formIdOf(s) === formId), [subs, formId]);

  const statusCounts = useMemo(() => {
    const c: Record<string, number> = { all: inForm.length };
    for (const s of inForm) c[statusOf(s)] = (c[statusOf(s)] ?? 0) + 1;
    return c;
  }, [inForm]);
  const scored = useMemo(() => inForm.filter((s) => s.reviewScore != null).length, [inForm]);

  // With one evening picked (an event form's always is): where its host
  // stands. Whoever gave it up is no longer on it, as on the host's page –
  // counted apart. Everyone who registered through an event's form is on it.
  const hostCounts = useMemo(() => {
    if (!evening) return null;
    const picked = eventKey
      ? inForm
      : inForm.filter((s) => choiceKeysOf(form, s, choiceField?.name ?? '').includes(evening));
    const on = picked.filter((s) => !gaveUpAt(s.id, evening));
    const n = (d: string | null) => on.filter((s) => hostDecisionOf(s, evening) === d).length;
    return {
      total: on.length,
      admitted: n('admitted'),
      waitlisted: n('waitlisted'),
      declined: n('declined'),
      waiting: n(null),
      withdrew: picked.length - on.length,
    };
  }, [inForm, form, choiceField, evening, eventKey, gaveUpAt]);

  const matches = useCallback(
    (s: Submission) => {
      if (statusFilter !== 'all' && statusOf(s) !== statusFilter) return false;
      if (choiceField?.name && choiceFilter !== 'all' && !choiceKeysOf(form, s, choiceField.name).includes(choiceFilter))
        return false;
      const q = query.trim().toLowerCase();
      if (!q) return true;
      const { name, email } = personOf(s);
      return name.toLowerCase().includes(q) || email.toLowerCase().includes(q);
    },
    [statusFilter, choiceFilter, choiceField, form, query],
  );

  // The one being reviewed stays in the list until you move on, even once its
  // new decision no longer matches the filter…
  const list = useMemo(
    () => sortSubmissions(inForm.filter((s) => matches(s) || s.id === selectedId), sort),
    [inForm, matches, sort, selectedId],
  );

  // …but a new filter applies to it too: if it does not match, start at the top.
  useEffect(() => {
    setSelectedId((id) => {
      const current = inForm.find((s) => s.id === id);
      if (current && matches(current)) return id;
      return sortSubmissions(inForm.filter(matches), sort)[0]?.id ?? null;
    });
    // Only on a change of filter – not when the selected person's decision changes.
  }, [statusFilter, choiceFilter, query]);

  const selected = useMemo(
    () => list.find((s) => s.id === selectedId) ?? null,
    [list, selectedId],
  );
  const position = selected ? list.indexOf(selected) : -1;

  // Nothing selected (or it left this form): take the first in the list.
  useEffect(() => {
    if (formId === null) return;
    if (!selected && list.length > 0) setSelectedId(list[0].id);
  }, [formId, selected, list]);

  // Keep the URL pointing at what is on screen, so it can be bookmarked or sent on.
  useEffect(() => {
    if (!form) return;
    const params = new URLSearchParams(window.location.search);
    params.set('form', form.title.trim().toLowerCase());
    if (selected) params.set('id', String(selected.id));
    else params.delete('id');
    window.history.replaceState(null, '', `${window.location.pathname}?${params}`);
  }, [form, selected]);

  // Scroll the selected row into view when moving with the keyboard.
  useEffect(() => {
    listRef.current
      ?.querySelector<HTMLElement>(`[data-id="${selectedId}"]`)
      ?.scrollIntoView({ block: 'nearest' });
  }, [selectedId]);

  // ---- saving ------------------------------------------------------------------
  // One queue per submission, so quick successive edits reach the server in order.
  const queues = useRef(new Map<number, Promise<void>>());

  const save = useCallback(
    (id: number, patch: ReviewPatch) => {
      let previous: ReviewPatch = {};
      setSubs((all) =>
        all.map((s) => {
          if (s.id !== id) return s;
          previous = Object.fromEntries(Object.keys(patch).map((k) => [k, s[k as keyof ReviewPatch] ?? null]));
          return { ...s, ...patch };
        }),
      );
      setSaveState('saving');
      const run = async () => {
        const res = await fetch(`${apiRoute}/form-submissions/${id}?depth=0`, {
          method: 'PATCH',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(patch),
        });
        if (!res.ok) throw new Error(String(res.status));
      };
      const next = (queues.current.get(id) ?? Promise.resolve()).then(run).then(
        () => setSaveState('saved'),
        () => {
          setSubs((all) => all.map((s) => (s.id === id ? { ...s, ...previous } : s)));
          setSaveState('error');
        },
      );
      queues.current.set(id, next);
    },
    [apiRoute],
  );

  // Notes: typed into a draft, saved a moment after the last keystroke, on
  // leaving the box, and before moving to someone else.
  const notesTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const notesFor = useRef<{ id: number; value: string } | null>(null);

  const flushNotes = useCallback(() => {
    if (notesTimer.current) clearTimeout(notesTimer.current);
    notesTimer.current = null;
    const pending = notesFor.current;
    notesFor.current = null;
    if (!pending) return;
    const current = subs.find((s) => s.id === pending.id);
    if ((current?.reviewNotes ?? '') !== pending.value) save(pending.id, { reviewNotes: pending.value });
  }, [subs, save]);

  // A new person resets the box; a save (new object, same person) must not.
  const subsRef = useRef(subs);
  subsRef.current = subs;
  const notesSubject = selected?.id ?? null;
  useEffect(() => {
    setNotes(subsRef.current.find((s) => s.id === notesSubject)?.reviewNotes ?? '');
  }, [notesSubject]);

  const onNotesChange = (value: string) => {
    if (!selected) return;
    setNotes(value);
    notesFor.current = { id: selected.id, value };
    if (notesTimer.current) clearTimeout(notesTimer.current);
    notesTimer.current = setTimeout(flushNotes, 800);
  };

  const select = useCallback(
    (id: number | null) => {
      flushNotes();
      setSelectedId(id);
      setSaveState('idle');
    },
    [flushNotes],
  );

  const move = useCallback(
    (by: number) => {
      if (list.length === 0) return;
      const at = position === -1 ? 0 : Math.min(list.length - 1, Math.max(0, position + by));
      select(list[at].id);
    },
    [list, position, select],
  );

  const setScore = useCallback(
    (score: number) => {
      if (!selected) return;
      save(selected.id, { reviewScore: selected.reviewScore === score ? null : score });
    },
    [selected, save],
  );

  const setDecision = useCallback(
    (status: ReviewStatus) => {
      if (!selected) return;
      save(selected.id, { reviewStatus: statusOf(selected) === status ? 'unreviewed' : status });
    },
    [selected, save],
  );

  // "Decide by score": everyone still unreviewed in the applications, except
  // the speedrun ones (they skip the screening) and those without a score.
  const [threshold, setThreshold] = useState(7);
  const [lastBulk, setLastBulk] = useState<{ accepted: number[]; rejected: number[] } | null>(null);
  const bulkPlan = useMemo(() => {
    const open = inForm.filter((s) => statusOf(s) === 'unreviewed' && s.source !== 'speedrun');
    const scoredOpen = open.filter((s) => s.reviewScore != null);
    return {
      accept: scoredOpen.filter((s) => (s.reviewScore as number) >= threshold).map((s) => s.id),
      reject: scoredOpen.filter((s) => (s.reviewScore as number) < threshold).map((s) => s.id),
      unscored: open.length - scoredOpen.length,
    };
  }, [inForm, threshold]);
  // The list was loaded a while ago and others may have decided since: ask the
  // server who is still unreviewed, and decide only those.
  const applyBulk = useCallback(async () => {
    const ids = [...bulkPlan.accept, ...bulkPlan.reject];
    if (!ids.length) return;
    let open: Set<number>;
    try {
      const fresh = await fetchAll<Submission>(
        `${apiRoute}/form-submissions?depth=0&${ids.map((id, i) => `where[id][in][${i}]=${id}`).join('&')}`,
      );
      setSubs((all) => all.map((s) => fresh.find((f) => f.id === s.id) ?? s));
      open = new Set(fresh.filter((f) => statusOf(f) === 'unreviewed').map((f) => f.id));
    } catch {
      setSaveState('error');
      return;
    }
    const accepted = bulkPlan.accept.filter((id) => open.has(id));
    const rejected = bulkPlan.reject.filter((id) => open.has(id));
    for (const id of accepted) save(id, { reviewStatus: 'accepted' });
    for (const id of rejected) save(id, { reviewStatus: 'rejected' });
    setLastBulk({ accepted, rejected });
  }, [bulkPlan, save, apiRoute]);
  // Undo takes back only what is still as the bulk left it – not a decision changed since.
  const undoBulk = useCallback(() => {
    if (!lastBulk) return;
    const still = (id: number, status: ReviewStatus) => subs.find((s) => s.id === id && statusOf(s) === status);
    for (const id of lastBulk.accepted) if (still(id, 'accepted')) save(id, { reviewStatus: 'unreviewed' });
    for (const id of lastBulk.rejected) if (still(id, 'rejected')) save(id, { reviewStatus: 'unreviewed' });
    setLastBulk(null);
  }, [lastBulk, save, subs]);

  // The member mark goes to its own endpoint, in the same queue as the review fields.
  const toggleMember = useCallback(() => {
    if (!selected || !techTour) return;
    const id = selected.id;
    const member = !members.has(id);
    const mark = (on: boolean) =>
      setMembers((prev) => {
        const next = new Set(prev);
        if (on) next.add(id);
        else next.delete(id);
        return next;
      });
    mark(member);
    setSaveState('saving');
    const run = async () => {
      const res = await fetch(`${apiRoute}/techtour/members`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ submission: id, member }),
      });
      if (!res.ok) throw new Error(String(res.status));
    };
    const next = (queues.current.get(id) ?? Promise.resolve()).then(run).then(
      () => setSaveState('saved'),
      () => {
        mark(!member);
        setSaveState('error');
      },
    );
    queues.current.set(id, next);
  }, [selected, techTour, members, apiRoute]);

  // A membership application's stage after the review, its own endpoint, in the
  // same queue. Clicking the current stage again clears it. Only in "Review
  // applications": the TechTour and the events have none.
  const pickStage = useCallback(
    (value: ApplicationStage) => {
      if (!selected || scope !== 'club') return;
      const id = selected.id;
      const before = stages[id] ?? null;
      const stage = before === value ? null : value;
      const put = (v: ApplicationStage | null) =>
        setStages((prev) => {
          const next = { ...prev };
          if (v) next[id] = v;
          else delete next[id];
          return next;
        });
      put(stage);
      setSaveState('saving');
      const run = async () => {
        const res = await fetch(`${apiRoute}/applications/stages`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ submission: id, stage }),
        });
        if (!res.ok) throw new Error(String(res.status));
      };
      const next = (queues.current.get(id) ?? Promise.resolve()).then(run).then(
        () => setSaveState('saved'),
        () => {
          put(before);
          setSaveState('error');
        },
      );
      queues.current.set(id, next);
    },
    [selected, scope, stages, apiRoute],
  );

  // Add an evening the person gave up back (or undo that), in the same queue.
  const setWithdrawn = useCallback(
    (id: number, option: string, withdrawn: boolean) => {
      const before = evenings[id]?.[option];
      const put = (state: EveningState | undefined) =>
        setEvenings((prev) => {
          const mine = { ...(prev[id] ?? {}) };
          if (state) mine[option] = state;
          else delete mine[option];
          return { ...prev, [id]: mine };
        });
      put({ withdrawn, at: new Date().toISOString(), by: 'you' });
      setSaveState('saving');
      const run = async () => {
        const res = await fetch(`${apiRoute}/techtour/withdrawals`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ submission: id, option, withdrawn }),
        });
        if (!res.ok) throw new Error(String(res.status));
        put(((await res.json()) as { state: EveningState }).state);
      };
      const next = (queues.current.get(id) ?? Promise.resolve()).then(run).then(
        () => setSaveState('saved'),
        () => {
          put(before);
          setSaveState('error');
        },
      );
      queues.current.set(id, next);
    },
    [evenings, apiRoute],
  );

  // ---- keyboard ----------------------------------------------------------------
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target)) return;
      const key = e.key.toLowerCase();
      if (key === 'arrowdown' || key === 'j') move(1);
      else if (key === 'arrowup' || key === 'k') move(-1);
      else if (/^[0-9]$/.test(key)) setScore(key === '0' ? 10 : Number(key));
      else if (DECISION_KEYS[key]) setDecision(DECISION_KEYS[key]);
      else if (key === 'm' && techTour) toggleMember();
      else if (key === 'n') notesRef.current?.querySelector('textarea')?.focus();
      else if (key === '/') searchRef.current?.focus();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [move, setScore, setDecision, toggleMember, techTour]);

  // Leaving the page with a note still waiting to be saved.
  useEffect(() => {
    const onLeave = () => flushNotes();
    window.addEventListener('pagehide', onLeave);
    return () => window.removeEventListener('pagehide', onLeave);
  }, [flushNotes]);

  const switchForm = (id: number) => {
    flushNotes();
    setFormId(id);
    setSelectedId(null);
    setChoiceFilter('all');
    setStatusFilter('all');
  };

  // ---- render --------------------------------------------------------------------
  const heading = REVIEW_HEADINGS[scope];
  if (loading || leaving || error || tabs.length === 0)
    return (
      <div className="rv rv--message">
        <SetStepNav nav={[{ label: heading }]} />
        <PageHeader title={heading} />
        {(loading || leaving) && <p className="rv-empty">Loading submissions…</p>}
        {!loading && !leaving && error && (
          <Banner type="error">
            {error}{' '}
            <Button buttonStyle="pill" size="small" margin={false} onClick={() => setReloadKey((k) => k + 1)}>
              Try again
            </Button>
          </Banner>
        )}
        {!loading && !leaving && !error && <p className="rv-empty">No forms yet.</p>}
      </div>
    );

  const person = selected ? personOf(selected) : null;
  const rows = selected ? answerRows(form, selected) : [];
  const cvs = selected ? filesOf(selected, files) : [];
  const others = selected && person?.email ? (people.get(person.email.toLowerCase()) ?? []).filter((s) => s.id !== selected.id) : [];
  // The host's side under the person: each TechTour evening they picked, or an event form's one event.
  const hostRows: { key: string; label: string }[] = !selected
    ? []
    : event && eventKey
      ? [{ key: eventKey, label: eventTitleOf(event) }]
      : choiceField?.name
        ? choiceKeysOf(form, selected, choiceField.name).map((key) => ({
            key,
            label: choiceField.options?.find((o) => o.value === key)?.label ?? key,
          }))
        : [];
  const exportHref = form ? `${apiRoute}/submissions-export.xlsx?form=${encodeURIComponent(form.title)}` : undefined;

  const summary = hostCounts
    ? `${hostCounts.total} registered${eventKey ? '' : ' for this evening'} · the host admitted ${hostCounts.admitted}, waitlisted ${hostCounts.waitlisted}, declined ${hostCounts.declined}, ${hostCounts.waiting} still open${hostCounts.withdrew ? ` · ${hostCounts.withdrew} withdrew` : ''}`
    : `${scored} of ${inForm.length} scored · ${statusCounts.accepted ?? 0} accepted · ${statusCounts.unsure ?? 0} unsure · ${statusCounts.rejected ?? 0} rejected`;

  const statusOptions = (['all', 'unreviewed', ...DECISIONS.map((d) => d.value)] as StatusFilter[]).map((key) => ({
    value: key,
    label: key === 'all' ? 'All' : (REVIEW_STATUSES.find((s) => s.value === key)?.label ?? key),
    count: statusCounts[key] ?? 0,
    dot: key === 'all' ? undefined : key,
  }));

  return (
    <div className="rv">
      <SetStepNav nav={[{ label: heading }]} />
      <PageHeader
        title={heading}
        titleActions={[
          ...(exportHref
            ? [
                <Button key="export" buttonStyle="pill" size="small" margin={false} el="anchor" url={exportHref}>
                  Download as Excel
                </Button>,
              ]
            : []),
          ...(applications
            ? [
                <Popup
                  key="bulk"
                  buttonType="custom"
                  noBackground
                  horizontalAlign="left"
                  button={
                    <Pill icon={<ChevronIcon />} alignIcon="right">
                      Decide by score
                    </Pill>
                  }
                  render={() => (
                    <div className="rv-bulk">
                      <p className="rv-bulk__lead">For everyone still unreviewed – not the speedrun applications, not anyone without a score:</p>
                      <span className="field-label">Accept from score</span>
                      <div className="rv-segments" role="group" aria-label="Accept from score">
                        {SCORES.map((n) => (
                          <button
                            key={n}
                            type="button"
                            className={`rv-segments__btn rv-segments__btn--num${threshold === n ? ' is-active' : ''}`}
                            aria-pressed={threshold === n}
                            onClick={() => setThreshold(n)}
                          >
                            {n}
                          </button>
                        ))}
                      </div>
                      <ul className="rv-bulk__plan">
                        <li>
                          <span className="rv-dot rv-dot--accepted" /> {bulkPlan.accept.length} → Accepted (score {threshold} or more)
                        </li>
                        <li>
                          <span className="rv-dot rv-dot--rejected" /> {bulkPlan.reject.length} → Rejected (below {threshold})
                        </li>
                        {bulkPlan.unscored > 0 && (
                          <li>
                            <span className="rv-dot rv-dot--unreviewed" /> {bulkPlan.unscored} without a score stay unreviewed
                          </li>
                        )}
                      </ul>
                      <div className="rv-bulk__actions">
                        <Button
                          buttonStyle="primary"
                          size="small"
                          margin={false}
                          disabled={bulkPlan.accept.length + bulkPlan.reject.length === 0}
                          onClick={() => void applyBulk()}
                        >
                          Decide {bulkPlan.accept.length + bulkPlan.reject.length}
                        </Button>
                        {lastBulk && (
                          <Button buttonStyle="secondary" size="small" margin={false} onClick={undoBulk}>
                            Undo ({lastBulk.accepted.length + lastBulk.rejected.length})
                          </Button>
                        )}
                      </div>
                      <p className="rv-bulk__note">Decisions you set yourself are never changed. Nothing is sent – mails go out from Mailing.</p>
                    </div>
                  )}
                />,
              ]
            : []),
        ]}
        actions={[
          <div key="forms" className="rv-tabs" role="group" aria-label="Forms">
            {tabs.map((f) => (
              <Button
                key={f.id}
                buttonStyle="tab"
                margin={false}
                disabled={f.id === formId}
                onClick={() => switchForm(f.id)}
              >
                {formLabel(f, eventByForm)}
                <span className="rv-tabs__count">{counts.get(f.id) ?? 0}</span>
              </Button>
            ))}
          </div>,
        ]}
        after={<ViewDescription description={summary} />}
      />

      <div className="search-bar rv-search">
        <SearchIcon />
        <div className="search-filter">
          <input
            ref={searchRef}
            className="search-filter__input"
            type="text"
            aria-label="Search by name or email"
            placeholder="Search by name or email"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && e.currentTarget.blur()}
          />
        </div>
        <div className="search-bar__actions">
          <FilterMenu label="Decision" value={statusFilter} options={statusOptions} onChange={(v) => setStatusFilter(v as StatusFilter)} />
          {choiceField?.name && (
            <FilterMenu
              label="Evening"
              value={choiceFilter}
              options={[
                { value: 'all', label: 'Every evening' },
                ...(choiceField.options ?? []).map((o) => ({ value: o.value, label: o.label || o.value })),
              ]}
              onChange={setChoiceFilter}
            />
          )}
          <FilterMenu label="Sort" value={sort} options={SORTS.map((o) => ({ value: o.key, label: o.label }))} onChange={(v) => setSort(v as SortKey)} showValue />
          {(choiceField?.name || eventKey) && (
            <Button
              buttonStyle="pill"
              size="small"
              margin={false}
              el="link"
              to={
                evening
                  ? `${adminRoute}/collections/share-links/create?option=${encodeURIComponent(evening)}`
                  : `${adminRoute}/collections/share-links`
              }
            >
              {evening ? 'Share with the host' : 'Host share links'}
            </Button>
          )}
        </div>
      </div>

      <div className="rv-body">
        <div className="rv-list" ref={listRef} role="listbox" aria-label="Submissions">
          {list.length === 0 && <p className="rv-empty">Nobody matches these filters.</p>}
          {list.map((s) => {
            const p = personOf(s);
            const also = (people.get(p.email.toLowerCase()) ?? []).filter((o) => o.id !== s.id);
            const gaveUp = evening ? gaveUpAt(s.id, evening) : undefined;
            const host = evening && !gaveUp ? hostDecisionOf(s, evening) : null;
            return (
              <button
                key={s.id}
                type="button"
                role="option"
                aria-selected={s.id === selectedId}
                data-id={s.id}
                className={`rv-row${s.id === selectedId ? ' is-active' : ''}`}
                onClick={() => select(s.id)}
              >
                <span className={`rv-dot rv-dot--${statusOf(s)}`} title={REVIEW_STATUSES.find((x) => x.value === statusOf(s))?.label} />
                <span className="rv-row__main">
                  <span className="rv-row__name">{p.name}</span>
                  <span className="rv-row__meta">
                    {day.format(new Date(s.createdAt))}
                    {summaryOf(form, s) && ` · ${summaryOf(form, s)}`}
                  </span>
                </span>
                <span className="rv-row__side">
                  {gaveUp && (
                    <span className="rv-badge rv-badge--withdrawn" title={`Gave this evening up through their link on ${day.format(new Date(gaveUp))} – the host no longer sees them`}>
                      Withdrew
                    </span>
                  )}
                  {host && (
                    <span
                      className={`rv-badge rv-badge--${host}`}
                      title={host === 'waitlisted' ? 'The host put this person on the waitlist' : `The host ${host} this person`}
                    >
                      {HOST_DECISION_LABELS[host]}
                    </span>
                  )}
                  {members.has(s.id) && (
                    <span className="rv-badge" title="Coding for Change member – the host sees it">
                      Member
                    </span>
                  )}
                  {stages[s.id] && (
                    <span className={`rv-badge rv-badge--stage-${stages[s.id]}`} title="Stage after the review">
                      {APPLICATION_STAGES.find((x) => x.value === stages[s.id])?.label}
                    </span>
                  )}
                  {mailsByEmail.has(p.email.toLowerCase()) && (
                    <span
                      className="rv-badge"
                      title={mailsByEmail
                        .get(p.email.toLowerCase())!
                        .map((m) => `${m.mailingTitle}: ${m.groupLabel} (${day.format(new Date(m.at))})`)
                        .join('\n')}
                    >
                      Mailed
                    </span>
                  )}
                  {also.length > 0 && (
                    <span className="rv-badge" title={also.map((o) => formLabel(formTitleById.get(formIdOf(o)) ?? { id: 0, title: '?' }, eventByForm)).join(', ')}>
                      +{also.length}
                    </span>
                  )}
                  <span className={`rv-badge rv-badge--score${s.reviewScore == null ? ' is-empty' : ''}`}>{s.reviewScore ?? '–'}</span>
                </span>
              </button>
            );
          })}
        </div>

        <div className={`rv-main${cvs.length ? '' : ' rv-main--no-cv'}`}>
          {selected && person ? (
            <article className="rv-detail" aria-label={person.name}>
              <header className="rv-person">
                <div className="rv-person__who">
                  <h2 className="rv-person__name">{person.name}</h2>
                  <p className="rv-person__meta">
                    {person.email && <a href={`mailto:${person.email}`}>{person.email}</a>}
                    <span>{when.format(new Date(selected.createdAt))}</span>
                    {selected.language && <span className="rv-badge">{selected.language.toUpperCase()}</span>}
                    {selected.source === 'speedrun' && (
                      <span className="rv-badge" title="Sent through the short application at /join/speedrun – no CV">
                        Speedrun
                      </span>
                    )}
                  </p>
                </div>
                <div className="rv-person__nav">
                  <Button
                    buttonStyle="pill"
                    size="small"
                    margin={false}
                    icon={<ChevronIcon direction="up" />}
                    disabled={position <= 0}
                    onClick={() => move(-1)}
                    aria-label="Previous (↑)"
                  />
                  <span className="rv-person__pos">
                    {position + 1} / {list.length}
                  </span>
                  <Button
                    buttonStyle="pill"
                    size="small"
                    margin={false}
                    icon={<ChevronIcon direction="down" />}
                    disabled={position >= list.length - 1}
                    onClick={() => move(1)}
                    aria-label="Next (↓)"
                  />
                </div>
              </header>

              <section className="rv-review" aria-label="Your review">
                <div className="rv-review__field">
                  <span className="field-label">Score</span>
                  <div className="rv-segments" role="group" aria-label="Score from 1 to 10">
                    {SCORES.map((n) => (
                      <button
                        key={n}
                        type="button"
                        className={`rv-segments__btn rv-segments__btn--num${selected.reviewScore === n ? ' is-active' : ''}`}
                        aria-pressed={selected.reviewScore === n}
                        onClick={() => setScore(n)}
                        title={n === 10 ? 'Key 0' : `Key ${n}`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="rv-review__field">
                  <span className="field-label">Decision</span>
                  <div className="rv-review__line">
                    <div className="rv-segments" role="group" aria-label="Decision">
                      {DECISIONS.map((d) => (
                        <button
                          key={d.value}
                          type="button"
                          className={`rv-segments__btn${statusOf(selected) === d.value ? ' is-active' : ''}`}
                          aria-pressed={statusOf(selected) === d.value}
                          onClick={() => setDecision(d.value)}
                          title={`Key ${d.label.charAt(0)}`}
                        >
                          <span className={`rv-dot rv-dot--${d.value}`} />
                          {d.label}
                        </button>
                      ))}
                    </div>
                    <span className={`rv-save rv-save--${saveState}`} aria-live="polite">
                      {saveState === 'saving' ? 'Saving…' : saveState === 'saved' ? 'Saved' : saveState === 'error' ? 'Not saved – try again' : ''}
                    </span>
                  </div>
                </div>
                {scope === 'club' && (
                  <div className="rv-review__field">
                    <span className="field-label">Interview &amp; admission</span>
                    <div className="rv-segments" role="group" aria-label="Interview and admission">
                      {APPLICATION_STAGES.map((st) => (
                        <button
                          key={st.value}
                          type="button"
                          className={`rv-segments__btn${stages[selected.id] === st.value ? ' is-active' : ''}`}
                          aria-pressed={stages[selected.id] === st.value}
                          onClick={() => pickStage(st.value)}
                          title="Click again to clear"
                        >
                          {st.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {techTour && (
                  <div className="rv-review__field">
                    <span className="field-label">Membership</span>
                    <div className="rv-segments" role="group" aria-label="Membership">
                      <button
                        type="button"
                        className={`rv-segments__btn${members.has(selected.id) ? ' is-active' : ''}`}
                        aria-pressed={members.has(selected.id)}
                        onClick={toggleMember}
                        title="Key M – the host sees a “Member” badge"
                      >
                        Coding for Change member
                      </button>
                    </div>
                  </div>
                )}
              </section>

              <div
                className="rv-notes"
                ref={notesRef}
                onBlur={flushNotes}
                onKeyDown={(e) => e.key === 'Escape' && (e.target as HTMLElement).blur()}
              >
                <TextareaInput
                  path="reviewNotes"
                  label="Notes"
                  rows={2}
                  placeholder="Only the team sees these – press N to jump here"
                  value={notes}
                  onChange={(e) => onNotesChange(e.target.value)}
                />
              </div>

              {person.email && mailsByEmail.has(person.email.toLowerCase()) && (
                <section className="rv-section" aria-label="Mails">
                  <span className="field-label">Mails</span>
                  <ul className="rv-mails">
                    {mailsByEmail.get(person.email.toLowerCase())!.map((m) => (
                      <li key={m.id} className="rv-mails__row">
                        <span>
                          <a href={`${adminRoute}/mailing?id=${m.mailingId}`}>{m.mailingTitle}</a> · {m.groupLabel}
                        </span>
                        <span className="rv-mails__side">
                          <span className={`rv-badge${m.status === 'failed' ? ' rv-badge--declined' : ''}`}>
                            {m.status === 'sent' ? 'Sent' : m.status === 'failed' ? 'Failed' : 'Unclear'} · {when.format(new Date(m.at))}
                          </span>
                          <a href={`${apiRoute}/mailing/recipients/${m.id}`} target="_blank" rel="noreferrer">
                            View
                          </a>
                        </span>
                      </li>
                    ))}
                  </ul>
                  <p className="rv-mails__note">A new decision sends nothing by itself.</p>
                </section>
              )}

              {others.length > 0 && (
                <div className="rv-others">
                  {others.map((o) => {
                    const of = formTitleById.get(formIdOf(o));
                    const choice = choiceFieldOf(of);
                    const picked = choice?.name ? choiceKeysOf(of, o, choice.name) : [];
                    const labels = picked.map((k) => choice?.options?.find((x) => x.value === k)?.label ?? k);
                    return (
                      <Banner
                        key={o.id}
                        type="info"
                        onClick={() => {
                          // A form of the other view: the person is opened there.
                          if (of && scopeOfForm(of, eventByForm) !== scope) {
                            flushNotes();
                            const to = new URLSearchParams({ form: of.title.trim().toLowerCase(), id: String(o.id) });
                            router.push(`${adminRoute}${REVIEW_PATHS[otherScope(scope)]}?${to}`);
                            return;
                          }
                          if (formIdOf(o) !== formId) {
                            flushNotes();
                            setFormId(formIdOf(o));
                          }
                          setStatusFilter('all');
                          setChoiceFilter('all');
                          setQuery('');
                          select(o.id);
                        }}
                      >
                        <strong>{formIdOf(o) === formId ? 'Sent this form again' : `Also in ${of ? formLabel(of, eventByForm) : 'another form'}`}</strong>
                        {' · '}
                        {day.format(new Date(o.createdAt))}
                        {labels.length > 0 && ` · ${labels.join(', ')}`}
                        {o.reviewScore != null && ` · score ${o.reviewScore}`} →
                      </Banner>
                    );
                  })}
                </div>
              )}

              {hostRows.length > 0 && (
                <section className="rv-section" aria-label="Host decisions">
                  <span className="field-label">Host decisions</span>
                  <ul className="rv-hosts">
                    {hostRows.map(({ key, label }) => {
                      const d = selected.hostDecisions?.[key];
                      // The host share links leave out anyone who did not agree
                      // to it (lib/sharingConsent.ts) – say so rather than wait.
                      const shared = consentedToSharing(selected);
                      // Nor do they show an evening given up – whatever the host had decided.
                      const state = evenings[selected.id]?.[key];
                      const gaveUp = state?.withdrawn ? state.at : undefined;
                      const addedBack = state && !state.withdrawn ? state : undefined;
                      const score = marks.scores[selected.id]?.[key];
                      // Moved up on their own (lib/share/moveUp.ts) – and whether the mail went out.
                      const moved = d?.decision === 'admitted' && d.by === 'waitlist' ? marks.moves[selected.id]?.[key] : undefined;
                      return (
                        <li key={key} className={`rv-hosts__row${gaveUp ? ' is-withdrawn' : ''}`}>
                          <span className="rv-hosts__evening">{label}</span>
                          <span className="rv-hosts__side">
                            {addedBack && (
                              <span className="rv-hosts__note">
                                added back{addedBack.by === 'you' ? '' : ` by ${addedBack.by}`} · {day.format(new Date(addedBack.at))}
                              </span>
                            )}
                            {score != null && (
                              <span className="rv-badge rv-badge--score" title="The host's rating on its share link, 1–10">
                                Host {score}/10
                              </span>
                            )}
                            {moved && moved.mailStatus !== 'sent' && (
                              <span className="rv-hosts__note rv-hosts__note--warn" title={moved.mailError ?? undefined}>
                                {moved.mailStatus === 'no-address' ? 'no email address – tell them yourself' : 'mail failed – tell them yourself'}
                              </span>
                            )}
                            <span
                              className={`rv-badge${gaveUp ? ' rv-badge--withdrawn' : d ? ` rv-badge--${d.decision}` : ''}`}
                              title={
                                gaveUp
                                  ? `${state?.by === 'link' ? 'Through their own link' : `Withdrawn again by ${state?.by}`} – the host no longer sees them${d ? ` (had ${d.decision} them)` : ''}`
                                  : undefined
                              }
                            >
                              {gaveUp
                                ? `Withdrew · ${day.format(new Date(gaveUp))}`
                                : d?.by === 'waitlist'
                                  ? `Moved up from the waitlist · ${day.format(new Date(d.at))}${moved?.mailStatus === 'sent' ? ' · mailed' : ''}`
                                  : d
                                    ? `${HOST_DECISION_LABELS[d.decision] ?? d.decision} · ${d.by} · ${day.format(new Date(d.at))}`
                                    : shared
                                      ? 'Waiting for the host'
                                      : 'Not shared – no consent to pass it on'}
                            </span>
                            {/* A title, not Payload's tooltip: that one sticks out past the right edge. */}
                            {(gaveUp || addedBack) && (
                              <span
                                title={gaveUp ? 'Back on this evening – the host sees them again' : 'Withdrawn again, as the person had chosen'}
                              >
                                <Button
                                  buttonStyle="pill"
                                  size="small"
                                  margin={false}
                                  onClick={() => setWithdrawn(selected.id, key, !gaveUp)}
                                >
                                  {gaveUp ? 'Add back' : 'Undo'}
                                </Button>
                              </span>
                            )}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              )}

              <section className="rv-answers">
                {rows.some((r) => r.kind === 'short') && (
                  <dl className="rv-facts">
                    {rows.map((r) =>
                      r.kind === 'short' ? (
                        <div key={r.name} className="rv-fact">
                          <dt className="field-label">{r.label}</dt>
                          <dd>{r.value}</dd>
                        </div>
                      ) : null,
                    )}
                  </dl>
                )}
                {rows.map((r) => {
                  if (r.kind === 'long')
                    return (
                      <div key={r.name} className="rv-qa">
                        <span className="field-label">{r.label}</span>
                        <p className="rv-qa__a">{r.value || '–'}</p>
                        <span className="rv-qa__len">{r.value.length} characters</span>
                      </div>
                    );
                  if (r.kind === 'choices')
                    return (
                      <div key={r.name} className="rv-qa">
                        <span className="field-label">{r.label}</span>
                        <div className="rv-picks">
                          {r.values.length
                            ? r.values.map((v, i) => {
                                const gaveUp = r.keys[i] ? gaveUpAt(selected.id, r.keys[i]) : undefined;
                                return (
                                  <Pill
                                    key={v}
                                    size="small"
                                    className={gaveUp ? 'rv-pick--withdrawn' : undefined}
                                    aria-label={gaveUp ? `${v} – withdrew` : undefined}
                                  >
                                    {v}
                                  </Pill>
                                );
                              })
                            : '–'}
                        </div>
                      </div>
                    );
                  return null;
                })}
                {rows.some((r) => r.kind === 'confirm' || r.kind === 'linked') && (
                  <ul className="rv-confirms" aria-label="Boxes">
                    {rows.map((r) =>
                      r.kind === 'confirm' || r.kind === 'linked' ? (
                        <li key={r.name} className={r.checked ? 'is-checked' : ''}>
                          <span aria-hidden>{r.checked ? '✓' : '–'}</span>
                          {r.label}
                        </li>
                      ) : null,
                    )}
                  </ul>
                )}
              </section>
            </article>
          ) : (
            <div className="rv-detail">
              <p className="rv-empty">Pick someone from the list.</p>
            </div>
          )}

          {selected && cvs.length > 0 && <CvViewer key={selected.id} files={cvs} name={person?.name ?? ''} />}
        </div>
      </div>

      <p className="rv-keys">
        <kbd>↑</kbd> <kbd>↓</kbd> move · <kbd>1</kbd>–<kbd>9</kbd> <kbd>0</kbd> score · <kbd>A</kbd> <kbd>U</kbd> <kbd>R</kbd> decide ·{' '}
        {techTour && (
          <>
            <kbd>M</kbd> member ·{' '}
          </>
        )}
        <kbd>N</kbd> notes · <kbd>/</kbd> search. Saved as you go – one shared review per person.
      </p>
    </div>
  );
}

type MenuOption = { value: string; label: string; count?: number; dot?: string };

/** A filter as Payload's list controls draw theirs: a pill that opens a menu. */
function FilterMenu({
  label,
  value,
  options,
  onChange,
  showValue = false,
}: {
  label: string;
  value: string;
  options: MenuOption[];
  onChange: (value: string) => void;
  /** Always name the current choice (e.g. the sort), not only once it differs from the first. */
  showValue?: boolean;
}) {
  const current = options.find((o) => o.value === value);
  const named = showValue || value !== options[0]?.value;
  return (
    <Popup
      buttonType="custom"
      noBackground
      horizontalAlign="right"
      button={
        <Pill pillStyle={named && !showValue ? 'dark' : 'light'} icon={<ChevronIcon />} alignIcon="right">
          {label}
          {named && current ? `: ${current.label}` : ''}
        </Pill>
      }
      render={({ close }) => (
        <PopupList.ButtonGroup>
          {options.map((o) => (
            <PopupList.Button
              key={o.value}
              active={o.value === value}
              onClick={() => {
                onChange(o.value);
                close();
              }}
            >
              <span className="rv-menu">
                {o.dot && <span className={`rv-dot rv-dot--${o.dot}`} />}
                <span className="rv-menu__label">{o.label}</span>
                {o.count != null && <span className="rv-menu__count">{o.count}</span>}
              </span>
            </PopupList.Button>
          ))}
        </PopupList.ButtonGroup>
      )}
    />
  );
}

/** The CV beside the answers, in the browser's own PDF viewer. */
function CvViewer({ files, name }: { files: FileDoc[]; name: string }) {
  const [at, setAt] = useState(0);
  const file = files[Math.min(at, files.length - 1)];
  return (
    <section className="rv-cv" aria-label="CV">
      <div className="rv-cv__bar">
        {files.length > 1 ? (
          <div className="rv-tabs">
            {files.map((f, i) => (
              <Button key={f.id} buttonStyle="tab" size="small" margin={false} disabled={i === at} onClick={() => setAt(i)}>
                {f.filename}
              </Button>
            ))}
          </div>
        ) : (
          <span className="rv-cv__name">{file.filename}</span>
        )}
        <Button buttonStyle="pill" size="small" margin={false} el="anchor" url={file.url ?? '#'} newTab>
          Open in new tab
        </Button>
      </div>
      <iframe className="rv-cv__frame" src={`${file.url}#navpanes=0&view=FitH`} title={`CV of ${name}`} />
    </section>
  );
}
