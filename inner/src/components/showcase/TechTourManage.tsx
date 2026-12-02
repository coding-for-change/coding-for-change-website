'use client';
import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { mediaUrl } from '../../api/client';
import type { TechTourManageEvening, TechTourManageView } from '../../api/types';
import { useLanguage } from '../../contexts/LanguageContext';
import { known } from '../../lib/techTour';
import './techtourManage.css';

const CONTACT_EMAIL = 'info@codingforchange.com';

/** The token test mails and the mail preview carry (inner/cms/src/lib/manage/link.ts). */
const SAMPLE_TOKEN = 'sample';

export interface TechTourManageProps {
    token: string;
    /** Read on the server for the token; null when it opens nothing. */
    initialView: TechTourManageView | null;
    initialLocale: 'en' | 'de';
}

type Status = { option: string; kind: 'withdrawn' | 'confirmed' | 'error' };

const todoKey = (option: string, id: string) => `${option} ${id}`;

/** Where an evening stands: its badge, and what its card offers. */
type Stand = 'due' | 'in' | 'waitlist' | 'review' | 'withdrawn' | 'over';

const standOf = (ev: TechTourManageEvening): Stand => {
    if (ev.withdrawnAt) return 'withdrawn';
    if (!ev.open) return 'over';
    if (ev.decision === 'admitted') return ev.todos.some((td) => !td.doneAt) ? 'due' : 'in';
    return ev.decision === 'waitlisted' ? 'waitlist' : 'review';
};

/** Evenings that still need something from the person first, then by date; what is over or given up last. */
const RANK: Record<Stand, number> = { due: 0, in: 1, waitlist: 1, review: 1, withdrawn: 2, over: 2 };

/**
 * /techtour/manage – the link in our mails to a TechTour registrant: their
 * status (designs 2a and 2b of the "Events · Website" canvas). The head says
 * where things stand in one line and what is still due; one card per evening
 * says whether they are in, on the waitlist or still in review (an evening the
 * host declined is not listed – that news comes by mail) and what to do:
 *
 * - Admitted with to-dos from the host (TechTour → Company visits → To-dos in
 *   the CMS, e.g. registering in the host's portal, a confidentiality
 *   agreement): tick them and confirm. A tick stays, with its date.
 * - Any evening until it is over: cancel, after a second "are you sure",
 *   because the page cannot undo it. Never add one: a new evening means a new
 *   registration. Cancelling an evening one was admitted to lets the next on
 *   its waitlist move up.
 *
 * While no evening is decided yet the head says the application arrived and
 * shows the steps ahead. The aside has the cancel rule and the application.
 */
const TechTourManage: React.FC<TechTourManageProps> = ({ token, initialView, initialLocale }) => {
    const { t, locale } = useLanguage();
    const m = t.techtourManage;
    const [view, setView] = useState(initialView);
    const [ticked, setTicked] = useState<Set<string>>(() => new Set());
    const [asking, setAsking] = useState<string | null>(null);
    const [busy, setBusy] = useState<string | null>(null);
    const [status, setStatus] = useState<Status | null>(null);
    const readIn = useRef<string>(initialLocale);
    // The cards' order as the page opened, kept while it is open: a card done
    // or cancelled stays where it was instead of jumping away from its message.
    const [order] = useState(() =>
        (initialView?.evenings ?? [])
            .map((ev) => ({ option: ev.option, rank: RANK[standOf(ev)] }))
            .sort((a, b) => a.rank - b.rank)
            .map((e) => e.option)
    );

    const reload = async (lang: string) => {
        const res = await fetch(`/api/techtour/manage?token=${encodeURIComponent(token)}&locale=${lang}`, {
            cache: 'no-store',
        });
        if (res.ok) setView((await res.json()) as TechTourManageView);
    };

    // The evenings' labels and to-dos come from the CMS in one language:
    // switching the site's language reads them again.
    useEffect(() => {
        if (!view || locale === readIn.current) return;
        readIn.current = locale;
        reload(locale).catch(() => undefined);
    }, [locale, token, view]);

    const dateLocale = locale === 'de' ? 'de-DE' : 'en-GB';
    /** A date in Munich time; its spaces do not break ("Thu, 10 Dec" stays on one line). */
    const fmt = (iso: string, options: Intl.DateTimeFormatOptions) =>
        new Date(iso).toLocaleDateString(dateLocale, { ...options, timeZone: 'Europe/Berlin' }).replace(/ /g, ' ');
    /** "4 Nov" / "4. Nov." */
    const shortDate = (iso: string) => fmt(iso, { day: 'numeric', month: 'short' });
    /** "Wed, 4 Nov" / "Mi., 4. Nov." */
    const day = (iso: string) => `${fmt(iso, { weekday: 'short' })}, ${shortDate(iso)}`;
    /** "9–12 Nov" / "9.–12. Nov." – the days from the first evening to the last. */
    const span = (dates: string[]) => {
        const [first, last] = [dates[0], dates[dates.length - 1]];
        if (!first) return '';
        if (shortDate(first) === shortDate(last)) return day(first);
        const month = (iso: string) => fmt(iso, { month: 'numeric', year: 'numeric' });
        return month(first) === month(last)
            ? `${fmt(first, { day: 'numeric' })}–${shortDate(last)}`
            : `${shortDate(first)} – ${shortDate(last)}`;
    };
    /** "two", "three" … in the page's language; digits past the list. */
    const count = (n: number) => m.numbers[n - 1] ?? String(n);
    const withEmail = (text: string) => {
        const [before, after] = text.split('{email}');
        return after === undefined ? (
            text
        ) : (
            <>
                {before}
                <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
                {after}
            </>
        );
    };

    const evenings = view?.evenings ?? [];
    const live = evenings.filter((ev) => !ev.withdrawnAt && ev.open);
    const admitted = live.filter((ev) => ev.decision === 'admitted');
    const waiting = live.filter((ev) => ev.decision === 'waitlisted');
    const review = live.filter((ev) => ev.decision === null);
    const due = admitted.filter((ev) => ev.todos.some((td) => !td.doneAt));
    /** Nothing decided yet: "Application received" and the steps ahead (2b). */
    const inReview = review.length > 0 && admitted.length === 0 && waiting.length === 0;
    const firstName = view?.firstName || view?.name || '';
    const nameOf = (ev: TechTourManageEvening) => ev.company || ev.label;
    const stepsLeft = (ev: TechTourManageEvening) => ev.todos.filter((td) => !td.doneAt).length;

    /** One POST; true when it went through. 403: the page was out of date – show where things stand now. */
    const post = async (option: string, body: Record<string, unknown>): Promise<boolean> => {
        setBusy(option);
        setStatus(null);
        try {
            const res = await fetch('/api/techtour/manage', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ token, locale, ...body }),
            });
            if (res.status === 403) {
                await reload(locale);
                return false;
            }
            if (!res.ok) throw new Error(String(res.status));
            setView((await res.json()) as TechTourManageView);
            return true;
        } catch {
            setStatus({ option, kind: 'error' });
            return false;
        } finally {
            setBusy(null);
            setAsking(null);
        }
    };

    const withdraw = async (ev: TechTourManageEvening) => {
        if (await post(ev.option, { withdraw: [ev.option] })) setStatus({ option: ev.option, kind: 'withdrawn' });
    };

    const confirmTodos = async (ev: TechTourManageEvening) => {
        const ids = ev.todos.filter((td) => !td.doneAt && ticked.has(todoKey(ev.option, td.id))).map((td) => td.id);
        if (ids.length === 0) return;
        if (await post(ev.option, { confirm: { option: ev.option, todos: ids } })) {
            setStatus({ option: ev.option, kind: 'confirmed' });
            setTicked((prev) => new Set([...prev].filter((k) => !k.startsWith(`${ev.option} `))));
        }
    };

    const tick = (key: string, checked: boolean) => {
        setStatus(null);
        setTicked((prev) => {
            const next = new Set(prev);
            if (checked) next.add(key);
            else next.delete(key);
            return next;
        });
    };

    // ---- The head: one line on where things stand, one on what is still due ----

    const title = (() => {
        if (!view) return token === SAMPLE_TOKEN ? m.sampleTitle : m.invalidTitle;
        if (inReview) return m.received;
        if (admitted.length === 1) return m.inOne.replace('{name}', firstName);
        if (admitted.length > 1) return m.inMany.replace('{name}', firstName).replace('{n}', count(admitted.length));
        if (waiting.length) return m.waitlisted.replace('{name}', firstName);
        return m.hi.replace('{name}', firstName);
    })();

    const lead = (() => {
        if (!view) return token === SAMPLE_TOKEN ? m.sample : withEmail(m.invalid);
        if (inReview) return m.receivedLead.replace('{name}', firstName);
        if (due.length === 1) {
            const [ev] = due;
            const left = stepsLeft(ev);
            return m.dueOne
                .replace('{name}', nameOf(ev))
                .replace('{steps}', left === 1 ? m.stepsOne : m.stepsMany.replace('{n}', count(left)))
                .replace('{date}', ev.date ? day(ev.date) : ev.label);
        }
        if (due.length > 1) return m.dueMany;
        if (review.length) return m.restReview;
        if (admitted.length && waiting.length) return m.restWaitlist;
        if (waiting.length) return m.waitHint;
        if (admitted.length) return m.nothingElse;
        if (evenings.length === 0) return withEmail(m.none);
        return evenings.every((ev) => ev.withdrawnAt) ? m.allGone : withEmail(m.closed);
    })();

    // ---- One card per evening ----

    const renderBadge = (ev: TechTourManageEvening, stand: Stand) => {
        const left = stepsLeft(ev);
        const [tone, text] =
            stand === 'due'
                ? ['due', left === 1 ? m.badgeStepsOne : m.badgeSteps.replace('{n}', String(left))]
                : stand === 'in'
                  ? ['in', m.badgeIn]
                  : stand === 'waitlist'
                    ? ['waitlist', m.badgeWaitlist]
                    : stand === 'review'
                      ? ['review', m.badgeReview]
                      : stand === 'withdrawn'
                        ? ['gone', m.badgeWithdrawn.replace('{date}', shortDate(ev.withdrawnAt ?? ''))]
                        : ['gone', m.badgeOver];
        return (
            <span className={`ttm-badge ttm-badge--${tone}`}>
                {tone !== 'review' && tone !== 'gone' && <span className="ttm-badge__dot" aria-hidden="true" />}
                {text}
            </span>
        );
    };

    const renderTodos = (ev: TechTourManageEvening, name: string) => {
        const allDone = ev.todos.every((td) => td.doneAt);
        return (
            <div className="ttm-todos">
                <p className="ttm-todos__head">
                    {allDone ? m.todosDone : (ev.todos.length === 1 ? m.todosHeadOne : m.todosHead).replace('{name}', name)}
                </p>
                <ul className="ttm-todos__list">
                    {ev.todos.map((td) => {
                        const key = todoKey(ev.option, td.id);
                        return (
                            <li key={td.id} className={`ttm-todo${td.doneAt ? ' ttm-todo--done' : ''}`}>
                                <label className="ttm-todo__check">
                                    <input
                                        type="checkbox"
                                        checked={Boolean(td.doneAt) || ticked.has(key)}
                                        disabled={Boolean(td.doneAt) || busy !== null}
                                        onChange={(e) => tick(key, e.target.checked)}
                                    />
                                    <span className="ttm-todo__text">
                                        {td.text}
                                        {td.doneAt && (
                                            <span className="ttm-todo__done">
                                                ✓ {m.todoDoneOn.replace('{date}', shortDate(td.doneAt))}
                                            </span>
                                        )}
                                    </span>
                                </label>
                                {td.linkUrl && (
                                    <a
                                        className="ttm-btn ttm-todo__link"
                                        href={td.linkUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                    >
                                        {td.linkLabel || m.openLink} ↗
                                    </a>
                                )}
                            </li>
                        );
                    })}
                </ul>
            </div>
        );
    };

    /** "Are you sure": in the card, in place of what it offers. */
    const renderAsk = (ev: TechTourManageEvening, stand: Stand, name: string) => {
        const spot = stand === 'in' || stand === 'due';
        return (
            <div className="ttm-ask">
                <p className="ttm-ask__text" role="alert">
                    <b>{(spot ? m.askSpot : m.ask).replace('{name}', name)}</b> {spot ? m.askSpotNote : m.askNote}
                </p>
                <div className="ttm-ask__actions">
                    <button
                        className="ttm-btn ttm-btn--quiet"
                        type="button"
                        onClick={() => setAsking(null)}
                        disabled={busy !== null}
                        autoFocus
                    >
                        {spot ? m.keepSpot : m.neverMind}
                    </button>
                    <button
                        className="ttm-btn ttm-btn--danger"
                        type="button"
                        onClick={() => void withdraw(ev)}
                        disabled={busy !== null}
                    >
                        {busy === ev.option ? m.saving : spot ? m.yesCancel : m.yesWithdraw}
                    </button>
                </div>
            </div>
        );
    };

    const renderBody = (ev: TechTourManageEvening, stand: Stand, name: string) => {
        if (asking === ev.option) return renderAsk(ev, stand, name);
        const anyTicked = ev.todos.some((td) => !td.doneAt && ticked.has(todoKey(ev.option, td.id)));
        const hint =
            stand === 'waitlist'
                ? m.waitHint
                : stand === 'in' && ev.todos.length === 0
                  ? m.nothingElse
                  : // While nothing is decided the box above already says when they hear back.
                    stand === 'review' && !inReview
                    ? m.reviewHint
                    : null;
        return (
            <div className="ttm-ev__body">
                {ev.todos.length > 0 && renderTodos(ev, name)}
                <div className="ttm-ev__foot">
                    {stand === 'due' ? (
                        <button
                            className="ttm-btn ttm-btn--primary"
                            type="button"
                            onClick={() => void confirmTodos(ev)}
                            disabled={!anyTicked || busy !== null}
                        >
                            {busy === ev.option ? m.saving : m.confirmTodos}
                        </button>
                    ) : (
                        hint && <p className="ttm-ev__hint">{hint}</p>
                    )}
                    <button
                        className={`ttm-ev__cancel${stand === 'in' || stand === 'due' ? ' ttm-ev__cancel--spot' : ''}`}
                        type="button"
                        onClick={() => {
                            setStatus(null);
                            setAsking(ev.option);
                        }}
                        disabled={busy !== null}
                    >
                        {stand === 'in' || stand === 'due'
                            ? m.cancelSpot
                            : stand === 'waitlist'
                              ? m.leaveWaitlist
                              : m.withdraw}
                    </button>
                </div>
            </div>
        );
    };

    const renderEvening = (ev: TechTourManageEvening, stand: Stand) => {
        const name = nameOf(ev);
        const logo = mediaUrl(ev.logo, 'card');
        const meta = [ev.date ? day(ev.date) : '', known(ev.time), known(ev.location)].filter(Boolean).join(' · ');
        const mine = status?.option === ev.option ? status : null;
        return (
            <article key={ev.option} className={`ttm-ev ttm-ev--${stand}`} aria-label={name}>
                <div className="ttm-ev__head">
                    <span className="ttm-ev__who">
                        <span className="ttm-ev__logo">
                            {logo ? <img src={logo} alt={name} /> : <span className="ttm-ev__company">{name}</span>}
                        </span>
                        <span className="ttm-ev__id">
                            <span className="ttm-ev__title">{ev.title || name}</span>
                            {meta && <span className="ttm-ev__meta">{meta}</span>}
                        </span>
                    </span>
                    {renderBadge(ev, stand)}
                </div>

                {stand !== 'withdrawn' && stand !== 'over' && renderBody(ev, stand, name)}

                {mine && (
                    <p
                        className={`ttm-status${mine.kind === 'error' ? ' ttm-status--error' : ''}`}
                        role={mine.kind === 'error' ? 'alert' : 'status'}
                    >
                        {mine.kind === 'error'
                            ? withEmail(m.error)
                            : mine.kind === 'confirmed'
                              ? m.todosSaved
                              : live.length === 0
                                ? m.allGone
                                : m.saved}
                    </p>
                )}
            </article>
        );
    };

    // ---- While nothing is decided: when they hear back, and the steps ahead (2b) ----

    const renderAhead = (v: TechTourManageView) => {
        const dates = evenings.flatMap((ev) => (ev.date && !ev.withdrawnAt ? [ev.date] : [])).sort();
        const steps: { name: string; when: string; state: 'done' | 'now' | 'next' }[] = [
            { name: m.stepApplied, when: v.sentAt ? day(v.sentAt) : '', state: 'done' },
            { name: m.stepPick, when: m.stepNow, state: 'now' },
            { name: m.stepDecision, when: m.nextValue, state: 'next' },
            { name: m.stepEvenings, when: span(dates), state: 'next' },
        ];
        return (
            <>
                <div className="ttm-next">
                    <span className="ttm-next__label">{m.nextLabel}</span>
                    <span className="ttm-next__value">{m.nextValue}</span>
                    <span className="ttm-next__note">{m.nextNote}</span>
                </div>
                <ol className="ttm-steps" aria-label={m.stepsLabel}>
                    {steps.map((s) => (
                        <li
                            key={s.name}
                            className={`ttm-step ttm-step--${s.state}`}
                            aria-current={s.state === 'now' ? 'step' : undefined}
                        >
                            <span className="ttm-step__mark" aria-hidden="true">
                                {s.state === 'done' && (
                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                                        <path
                                            d="M20 6L9 17l-5-5"
                                            stroke="currentColor"
                                            strokeWidth="3"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                        />
                                    </svg>
                                )}
                            </span>
                            <span className="ttm-step__text">
                                <span className="ttm-step__name">{s.name}</span>
                                {s.when && <span className="ttm-step__when">{s.when}</span>}
                            </span>
                        </li>
                    ))}
                </ol>
                <h2 className="ttm-picked">{m.pickedTitle}</h2>
            </>
        );
    };

    const renderApplication = (v: TechTourManageView) => {
        const facts = [
            v.sentAt ? m.appSent.replace('{date}', day(v.sentAt)) : '',
            v.picked === 1 ? m.appPickedOne : m.appPicked.replace('{n}', String(v.picked)),
            v.hasCv ? m.appCv : '',
        ].filter(Boolean);
        return (
            <div className="ttm-app">
                <span className="ttm-app__label">{m.appTitle}</span>
                <span className="ttm-app__text">
                    {facts.map((fact, i) => (
                        <React.Fragment key={fact}>
                            {i > 0 && ' · '}
                            <span className="ttm-app__fact">{fact}</span>
                        </React.Fragment>
                    ))}
                </span>
            </div>
        );
    };

    const place = (option: string) => {
        const i = order.indexOf(option);
        return i === -1 ? order.length : i;
    };
    const sorted = evenings
        .map((ev) => ({ ev, stand: standOf(ev) }))
        .sort((a, b) => place(a.ev.option) - place(b.ev.option));

    return (
        <div className="ttm">
            <div className="ttm-page">
                <motion.div
                    className="ttm-top"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                >
                    <Link className="ttm-back" href="/techtour">
                        ← {m.back}
                    </Link>
                    <div className="ttm-head">
                        {view && (
                            <p className="ttm-kicker">
                                {view.updatedAt
                                    ? `${m.status} · ${m.updated.replace('{date}', day(view.updatedAt))}`
                                    : m.status}
                            </p>
                        )}
                        <h1 className="ttm-title">{title}</h1>
                        <p className="ttm-lead">{lead}</p>
                    </div>
                </motion.div>

                {view && evenings.length > 0 && (
                    <motion.div
                        className="ttm-layout"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, delay: 0.1 }}
                    >
                        <div className="ttm-main">
                            {inReview && renderAhead(view)}
                            {sorted.map(({ ev, stand }) => renderEvening(ev, stand))}
                        </div>
                        <aside className="ttm-aside">
                            {view.open && (
                                <div className="ttm-help">
                                    <h2 className="ttm-help__title">{m.helpTitle}</h2>
                                    <p>{m.helpText}</p>
                                    <p>{withEmail(m.helpContact)}</p>
                                </div>
                            )}
                            {renderApplication(view)}
                        </aside>
                    </motion.div>
                )}
            </div>
        </div>
    );
};

export default TechTourManage;
