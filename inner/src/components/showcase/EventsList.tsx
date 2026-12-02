'use client';
import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { mediaUrl } from '../../api';
import type { CmsEvent } from '../../api/types';
import { useLanguage } from '../../contexts/LanguageContext';
import {
    CATEGORY,
    EVENT_FILTERS,
    dateBlock,
    eventHref,
    fill,
    matchesFilter,
    mediaOf,
    registrationOf,
    splitEvents,
    timeRange,
    type EventFilter,
} from '../../lib/events';
import { listCta, listStatus } from './eventCopy';
import ClosingCta from './ClosingCta';
import './landing.css';
import './events.css';

export interface EventsListProps {
    events?: CmsEvent[] | null;
    /** Request time from the server component, so server and browser agree on what is past. */
    serverNow?: number;
}

type FactKind = 'time' | 'place' | 'spots';

/** The small icons in front of a card's facts (hidden on phones). */
const FactIcon: React.FC<{ kind: FactKind }> = ({ kind }) => (
    <svg className="ev-fact__icon" aria-hidden="true" width="15" height="15" viewBox="0 0 24 24">
        {kind === 'time' && (
            <>
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l3 2" />
            </>
        )}
        {kind === 'place' && (
            <>
                <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" />
                <circle cx="12" cy="9.5" r="2.5" />
            </>
        )}
        {kind === 'spots' && (
            <>
                <circle cx="9" cy="8" r="3.5" />
                <path d="M2.5 20a6.5 6.5 0 0 1 13 0" />
                <path d="M16 4.5a3.5 3.5 0 0 1 0 7" />
                <path d="M18 14.5a6.5 6.5 0 0 1 3.5 5.5" />
            </>
        )}
    </svg>
);

/**
 * /events: a timeline of what is coming up – soonest first, each with its
 * registration status and button – and below it everything we have done,
 * latest first. Chips filter the upcoming ones by kind. Upcoming or past
 * follows from the dates (lib/events.ts); every row leads to the event's
 * page, /events/<slug>, or its own page.
 *
 * Each card has one line of title (the short title, if there is one), so all
 * cards are the same height; the facts and, at the bottom, the status with
 * the button. On a phone the date moves into a line above each card and the
 * card stacks.
 */
const EventsList: React.FC<EventsListProps> = ({ events, serverNow }) => {
    const { t, locale } = useLanguage();
    const te = t.events;
    const [now, setNow] = useState(() => serverNow ?? Date.now());
    useEffect(() => {
        setNow(Date.now());
    }, []);
    const [filter, setFilter] = useState<EventFilter>('all');

    const { upcoming, past } = useMemo(() => splitEvents(events ?? [], now), [events, now]);
    const nextUpId = upcoming.find((ev) => !ev.dateText)?.id;
    const shown = upcoming.filter((ev) => matchesFilter(ev, filter));

    const evenings = (ev: CmsEvent) =>
        ev.type === 'series' && ev.sessions
            ? ev.sessions === 1
                ? te.evening
                : fill(te.evenings, { n: ev.sessions })
            : '';

    const row = (ev: CmsEvent, i: number, list: CmsEvent[], isPast: boolean) => {
        const href = eventHref(ev);
        const reg = registrationOf(ev, now);
        const status = listStatus(ev, reg, now, locale, te);
        const cta = listCta(ev, reg, te);
        const date = dateBlock(ev, locale, evenings(ev));
        const nextUp = !isPast && ev.id === nextUpId;
        const category = te.categories[CATEGORY[ev.type]];
        const image = mediaOf(ev.image);
        const logoCard = image && ev.imageKind === 'logo';
        const title = ev.shortTitle?.trim() || ev.title;
        // Before the event: when, where, how many; after it: where.
        const when = evenings(ev) || timeRange(ev);
        const facts: { kind: FactKind; text: string }[] = [
            { kind: 'time' as const, text: isPast ? '' : when },
            { kind: 'place' as const, text: ev.location ?? '' },
            { kind: 'spots' as const, text: !isPast && ev.spots ? fill(te.spots, { n: ev.spots }) : '' },
        ].filter((f) => f.text);
        // The line over the title: the kind, and what tells this one apart.
        const audience = te.audience[ev.audience];
        const aside = evenings(ev) || (isPast ? ev.context : audience);
        const kicker = [category, aside].filter(Boolean).join(' · ');
        const ctaClass = `ev-btn${nextUp && reg.state === 'open' ? ' ev-btn--primary' : ''}`;
        const ctaLink = cta.external ? (
            <a className={ctaClass} href={cta.href} target="_blank" rel="noopener noreferrer">
                {cta.short ? (
                    <>
                        <span className="ev-btn__long">{cta.label}</span>
                        <span className="ev-btn__short" aria-hidden="true">
                            {cta.short}
                        </span>
                    </>
                ) : (
                    cta.label
                )}
            </a>
        ) : (
            <Link className={ctaClass} href={cta.href}>
                {cta.short ? (
                    <>
                        <span className="ev-btn__long">{cta.label}</span>
                        <span className="ev-btn__short" aria-hidden="true">
                            {cta.short}
                        </span>
                    </>
                ) : (
                    cta.label
                )}
            </Link>
        );

        return (
            <li
                key={ev.id}
                className={`ev-row${isPast ? ' ev-row--past' : ''}${i === 0 ? ' is-first' : ''}${
                    i === list.length - 1 ? ' is-last' : ''
                }`}
            >
                <div className="ev-row__date">
                    <span className="ev-row__top">{date.top}</span>
                    <span className="ev-row__big">{date.big}</span>
                    <span className="ev-row__bottom">{date.bottom}</span>
                    {nextUp && <span className="ev-row__next">{te.nextUpBadge}</span>}
                </div>
                <div className="ev-row__rail" aria-hidden="true">
                    <span className="ev-row__dot" />
                </div>
                <div className="ev-row__main">
                    <p className="ev-row__line">
                        {date.line}
                        {nextUp && ` · ${te.nextUp.toUpperCase()}`}
                    </p>
                    <article className="ev-card">
                        <Link
                            className={`ev-card__media${logoCard ? ' ev-card__media--logo' : ''}${
                                image ? '' : ' ev-card__media--empty'
                            }`}
                            href={href}
                            tabIndex={-1}
                            aria-hidden="true"
                        >
                            {image ? (
                                <img
                                    src={mediaUrl(image, 'card') ?? undefined}
                                    alt=""
                                    loading={i < 2 && !isPast ? 'eager' : 'lazy'}
                                    style={
                                        logoCard || image.focalX == null
                                            ? undefined
                                            : { objectPosition: `${image.focalX}% ${image.focalY ?? 50}%` }
                                    }
                                />
                            ) : (
                                <span className="ev-mark ev-mark--big" />
                            )}
                        </Link>
                        <div className="ev-card__body">
                            {isPast ? null : (
                                <div className="ev-card__tags">
                                    <span className="ev-card__type">{category}</span>
                                    <span className={`ev-pill ev-pill--${ev.audience}`}>
                                        {ev.audience === 'members' && (
                                            <svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24">
                                                <rect x="4" y="11" width="16" height="10" rx="2" />
                                                <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                                            </svg>
                                        )}
                                        {audience}
                                    </span>
                                </div>
                            )}
                            <p className={`ev-card__kicker${isPast ? '' : ' ev-card__kicker--phone'}`}>{kicker}</p>
                            <h3 className="ev-card__title">
                                <Link href={href} title={title !== ev.title ? ev.title : undefined}>
                                    {title}
                                </Link>
                            </h3>
                            {facts.length > 0 && (
                                <ul className="ev-card__facts">
                                    {facts.map((f) => (
                                        <li key={f.kind}>
                                            <FactIcon kind={f.kind} />
                                            {f.text}
                                        </li>
                                    ))}
                                </ul>
                            )}
                            <div className="ev-card__foot">
                                {status ? (
                                    <p className="ev-card__status">
                                        {status.tone === 'past' ? (
                                            <svg
                                                className="ev-card__check"
                                                aria-hidden="true"
                                                width="14"
                                                height="14"
                                                viewBox="0 0 24 24"
                                            >
                                                <path d="M20 6L9 17l-5-5" />
                                            </svg>
                                        ) : (
                                            <span
                                                className={`ev-dot${status.tone === 'open' ? '' : ` ev-dot--${status.tone}`}`}
                                                aria-hidden="true"
                                            />
                                        )}
                                        <span className="ev-card__state">
                                            <b>{status.label}</b>
                                            {status.detail && (
                                                <>
                                                    <span className="ev-card__sep"> · </span>
                                                    <span className="ev-card__detail">{status.detail}</span>
                                                </>
                                            )}
                                        </span>
                                    </p>
                                ) : (
                                    <span />
                                )}
                                {ctaLink}
                            </div>
                        </div>
                    </article>
                </div>
            </li>
        );
    };

    return (
        <div className="lp ev">
            <div className="lp-page ev-list">
                <div className="lp-inner">
                    <header className="ev-hero">
                        <div className="ev-hero__text">
                            <p className="lp-kicker">{te.kicker}</p>
                            <h1 className="ev-hero__title">{te.title}</h1>
                            <p className="ev-hero__lead">{te.intro}</p>
                        </div>
                        <figure className="ev-hero__photo">
                            <img
                                src="/images/events/mario-kart-check24.webp"
                                alt={te.heroAlt}
                                width={1600}
                                height={1067}
                                fetchPriority="high"
                            />
                            <figcaption>{te.heroCaption}</figcaption>
                        </figure>
                    </header>

                    {/* While nothing is coming up, the page goes straight to what
                        took place; only a page without any events says so. */}
                    {(upcoming.length > 0 || past.length === 0) && (
                        <section className="ev-block" aria-labelledby="ev-coming">
                            <div className="ev-block__head">
                                <h2 id="ev-coming" className="lp-h2 ev-h2">
                                    {te.upcoming}
                                </h2>
                                {upcoming.length > 0 && (
                                    <div className="ev-filters" role="group" aria-label={te.filterLabel}>
                                        <span className="ev-filters__chips">
                                            {EVENT_FILTERS.map((f) => (
                                                <button
                                                    key={f}
                                                    type="button"
                                                    className="ev-chip"
                                                    aria-pressed={filter === f}
                                                    onClick={() => setFilter(f)}
                                                >
                                                    {te.filters[f]}
                                                </button>
                                            ))}
                                        </span>
                                    </div>
                                )}
                            </div>
                            {upcoming.length === 0 ? (
                                <div className="ev-empty">
                                    <h3 className="ev-empty__title">{te.emptyTitle}</h3>
                                    <p className="ev-empty__text">{te.emptyText}</p>
                                    <Link className="ev-btn" href="/contact">
                                        {te.emptyCta} →
                                    </Link>
                                </div>
                            ) : shown.length === 0 ? (
                                <p className="ev-none">{te.noneForFilter}</p>
                            ) : (
                                <ol className="ev-timeline">{shown.map((ev, i, list) => row(ev, i, list, false))}</ol>
                            )}
                        </section>
                    )}

                    {past.length > 0 && (
                        <section
                            id="past"
                            className={`ev-block${upcoming.length > 0 ? ' ev-block--past' : ''}`}
                            aria-labelledby="ev-past"
                        >
                            <p className="lp-kicker">{te.pastKicker}</p>
                            <h2 id="ev-past" className="lp-h2 ev-h2">
                                {te.past}
                            </h2>
                            <ol className="ev-timeline">{past.map((ev, i, list) => row(ev, i, list, true))}</ol>
                        </section>
                    )}
                </div>
            </div>
            <ClosingCta />
        </div>
    );
};

export default EventsList;
