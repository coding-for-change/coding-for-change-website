'use client';
import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type { EventManageView } from '../../api/types';
import { useLanguage } from '../../contexts/LanguageContext';
import { fill, formatDay, formatTime } from '../../lib/events';
import { Rich } from './eventCopy';
import './events.css';
import './eventManage.css';

const CONTACT_EMAIL = 'info@codingforchange.com';

export interface EventManageProps {
    token: string;
    /** Read on the server for the token; null when it opens nothing. */
    initialView: EventManageView | null;
    initialLocale: 'en' | 'de';
    /** The server's clock, so that the first render in the browser says the same. */
    serverNow: number;
}

/** Where a registration stands: the head's words and the card's status. */
type Stand = 'in' | 'waitlist' | 'review' | 'registered' | 'cancelled' | 'over';

const standOf = (v: EventManageView): Stand => {
    if (v.withdrawnAt) return 'cancelled';
    if (!v.open) return 'over';
    if (v.decision === 'admitted') return 'in';
    if (v.decision === 'waitlisted') return 'waitlist';
    // With a "hear back by" date it is a selection; without one the spot was confirmed right away.
    return v.event.responseBy ? 'review' : 'registered';
};

/** "Hi {name}, you’re in." – "You’re in." when the form asked for no name. */
const greet = (text: string, name: string): string =>
    name ? fill(text, { name }) : text.replace(/^[^{]*\{name\},\s*/, '').replace(/^\S/, (c) => c.toUpperCase());

/**
 * /events/manage – the link in the confirmation mail of an event's own form
 * (e.g. the Manex AI evening). The head says where the registration stands:
 * in, on the waitlist, in review until the host decides (an event with a
 * "hear back by" date), or registered when a spot is confirmed right away. A
 * declined registration reads as in review – that news comes by mail. The
 * card under it names the event, when and where, and offers to cancel until
 * the event starts, after a second "are you sure": the page cannot undo it.
 *
 * Next to the button is the short-notice rule: cancelling less than 36 hours
 * before the start can get someone blocked from future events. Inside those
 * 36 hours it is a box of its own, above the button.
 */
const EventManage: React.FC<EventManageProps> = ({ token, initialView, initialLocale, serverNow }) => {
    const { t, locale } = useLanguage();
    const te = t.events;
    const m = te.manage;
    const [view, setView] = useState(initialView);
    const [now, setNow] = useState(serverNow);
    const [asking, setAsking] = useState(false);
    const [busy, setBusy] = useState(false);
    const [failed, setFailed] = useState(false);
    const readIn = useRef<string>(initialLocale);

    useEffect(() => {
        setNow(Date.now());
    }, []);

    const reload = async (lang: string) => {
        const res = await fetch(`/api/events/manage?token=${encodeURIComponent(token)}&locale=${lang}`, {
            cache: 'no-store',
        });
        if (res.ok) setView((await res.json()) as EventManageView);
    };

    // The event's title and place come from the CMS in one language:
    // switching the site's language reads them again.
    useEffect(() => {
        if (!view || locale === readIn.current) return;
        readIn.current = locale;
        reload(locale).catch(() => undefined);
    }, [locale, token, view]);

    const cancel = async () => {
        setBusy(true);
        setFailed(false);
        try {
            const res = await fetch('/api/events/manage', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ token, cancel: true, locale }),
            });
            // 403: the event started in the meantime – show where things stand now.
            if (res.status === 403) await reload(locale);
            else if (res.ok) setView((await res.json()) as EventManageView);
            else throw new Error(String(res.status));
        } catch {
            setFailed(true);
        } finally {
            setBusy(false);
            setAsking(false);
        }
    };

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
    /** "Wed, 16 Dec" / "Mi., 16. Dez.", in Munich time. */
    const day = (iso: string, withYear = false) => formatDay(new Date(iso), locale, withYear);
    /** "Wed, 16 Dec, 06:00" / "Mi., 16. Dez. um 06:00 Uhr". */
    const dayAndTime = (iso: string) => fill(m.when, { day: day(iso), time: formatTime(new Date(iso)) });

    const stand = view ? standOf(view) : null;
    const name = view?.firstName.trim() ?? '';
    const open = stand !== null && stand !== 'cancelled' && stand !== 'over';
    const late = open && Boolean(view?.lateFrom) && now >= Date.parse(view?.lateFrom ?? '');

    const head = ((): { title: string; lead: React.ReactNode } => {
        if (!view) return { title: m.invalidTitle, lead: withEmail(m.invalid) };
        switch (stand) {
            case 'cancelled':
                return { title: m.cancelledTitle, lead: m.cancelledLead };
            case 'over':
                return { title: m.overTitle, lead: withEmail(m.over) };
            case 'in':
                return { title: greet(m.titleIn, name), lead: m.leadIn };
            case 'waitlist':
                return { title: greet(m.titleWaitlist, name), lead: m.leadWaitlist };
            case 'review': {
                const by = view.event.responseBy;
                return {
                    title: greet(m.titleReview, name),
                    lead: by && Date.parse(by) > now ? <Rich text={fill(m.leadReview, { date: day(by) })} /> : m.leadDeciding,
                };
            }
            default:
                return { title: greet(m.titleRegistered, name), lead: m.leadIn };
        }
    })();

    const badge = ((): { tone: 'open' | 'soon' | 'closed'; label: string } => {
        switch (stand) {
            case 'in':
                return { tone: 'open', label: m.badgeIn };
            case 'registered':
                return { tone: 'open', label: m.badgeRegistered };
            case 'waitlist':
                return { tone: 'soon', label: m.badgeWaitlist };
            case 'review':
                return { tone: 'soon', label: m.badgeReview };
            case 'cancelled':
                return { tone: 'closed', label: fill(m.badgeCancelled, { date: day(view?.withdrawnAt ?? '') }) };
            default:
                return { tone: 'closed', label: m.badgeOver };
        }
    })();

    const ev = view?.event;
    const facts: { label: string; value: React.ReactNode }[] = [
        {
            label: te.facts.when,
            // A line may break before the time, never inside it.
            value: ev?.date ? (
                <>
                    {day(ev.date, true)}
                    {ev.time && (
                        <>
                            , <span className="ev-nowrap">{ev.time}</span>
                        </>
                    )}
                </>
            ) : null,
        },
        { label: te.facts.where, value: ev?.location ?? null },
    ].filter((f) => f.value);

    return (
        <div className="ev evm">
            <div className="ev-wrap evm-wrap">
                <Link className="ev-back" href={ev?.slug ? `/events/${encodeURIComponent(ev.slug)}` : '/events'}>
                    {ev?.slug ? m.back : te.back}
                </Link>

                <div className="evm-head" aria-live="polite">
                    {view && (
                        <p className="evm-kicker">
                            {view.registeredAt
                                ? `${m.kicker} · ${fill(m.sent, { date: day(view.registeredAt) })}`
                                : m.kicker}
                        </p>
                    )}
                    <h1 className="evm-title">{head.title}</h1>
                    <p className="evm-lead">{head.lead}</p>
                </div>

                {view && ev && (
                    <section className="ev-info evm-card" aria-labelledby="evm-event">
                        <div className="ev-info__bar">
                            <h2 id="evm-event" className="evm-card__title">
                                {ev.title}
                            </h2>
                            <p className="ev-info__status">
                                <span className={`ev-dot ev-dot--${badge.tone}`} aria-hidden="true" />
                                <span>
                                    <b>{badge.label}</b>
                                </span>
                            </p>
                        </div>
                        {facts.length > 0 && (
                            <dl className="ev-facts" style={{ '--ev-facts': facts.length } as React.CSSProperties}>
                                {facts.map((f) => (
                                    <div key={f.label} className="ev-facts__item">
                                        <dt>{f.label}</dt>
                                        <dd>{f.value}</dd>
                                    </div>
                                ))}
                            </dl>
                        )}
                        {open && (
                            <div className="evm-cancel">
                                {late && (
                                    <div className="evm-late" role="note">
                                        <b className="evm-late__title">{m.lateTitle}</b>
                                        <span>{m.late}</span>
                                    </div>
                                )}
                                {asking ? (
                                    <div className="evm-ask">
                                        <p className="evm-ask__text" role="alert">
                                            <b>{m.ask}</b> {m.askNote}
                                        </p>
                                        <div className="evm-ask__actions">
                                            <button
                                                className="ev-btn evm-btn evm-btn--quiet"
                                                type="button"
                                                onClick={() => setAsking(false)}
                                                disabled={busy}
                                                autoFocus
                                            >
                                                {m.keep}
                                            </button>
                                            <button
                                                className="ev-btn evm-btn evm-btn--danger"
                                                type="button"
                                                onClick={() => void cancel()}
                                                disabled={busy}
                                            >
                                                {busy ? m.saving : m.yesCancel}
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <button
                                        className="ev-btn evm-btn"
                                        type="button"
                                        onClick={() => {
                                            setFailed(false);
                                            setAsking(true);
                                        }}
                                    >
                                        {m.cancel}
                                    </button>
                                )}
                                {!late && view.lateFrom && (
                                    <p className="evm-note">
                                        <Rich text={fill(m.note, { when: dayAndTime(view.lateFrom) })} />
                                    </p>
                                )}
                                {failed && (
                                    <p className="evm-error" role="alert">
                                        {withEmail(m.error)}
                                    </p>
                                )}
                            </div>
                        )}
                    </section>
                )}
            </div>
        </div>
    );
};

export default EventManage;
