'use client';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { mediaUrl } from '../../api';
import type { CmsEvent, CmsForm as CmsFormDoc } from '../../api/types';
import { useLanguage } from '../../contexts/LanguageContext';
import CmsForm from '../forms/CmsForm';
import {
    CATEGORY,
    fill,
    formatDay,
    galleryOf,
    isPast as isPastEvent,
    mediaOf,
    recapPhotos,
    registrationOf,
    whenParts,
    type RecapPhoto,
} from '../../lib/events';
import { Rich, statusLines, statusOf } from './eventCopy';
import './landing.css';
import './events.css';

export interface EventPageProps {
    event: CmsEvent;
    /** All events, for the photos of past ones. */
    events?: CmsEvent[] | null;
    serverNow?: number;
}

/** Parts of a line with " · " between them; a line never starts with the dot. */
const dotted = (parts: React.ReactNode[]) =>
    parts.map((part, i) => (
        <React.Fragment key={i}>
            {i > 0 && <>&nbsp;· </>}
            {part}
        </React.Fragment>
    ));

/**
 * The "What to expect" text from the CMS: an empty line starts a new
 * paragraph, lines starting with "- " are a list.
 */
const AboutText: React.FC<{ text: string }> = ({ text }) => {
    const blocks: { list: boolean; lines: string[] }[] = [];
    let current: (typeof blocks)[number] | null = null;
    for (const raw of text.split('\n')) {
        const line = raw.trim();
        if (!line) {
            current = null;
            continue;
        }
        const item = /^[-–•]\s+(.+)$/.exec(line);
        if (!current || current.list !== Boolean(item)) {
            current = { list: Boolean(item), lines: [] };
            blocks.push(current);
        }
        current.lines.push(item ? item[1] : line);
    }
    return (
        <div className="ev-expect__about">
            {blocks.map((b, i) =>
                b.list ? (
                    <ul key={i}>
                        {b.lines.map((line, j) => (
                            <li key={j}>{line}</li>
                        ))}
                    </ul>
                ) : (
                    <p key={i}>{b.lines.join('\n')}</p>
                )
            )}
        </div>
    );
};

/**
 * One event's page, /events/<slug>, built from the events template:
 *
 * 1. the head: kind, title and lead on the left, a square picture on the
 *    right (a logo on white, a poster or a photo), and under both a card:
 *    the button with the status and what comes next, then the key facts;
 * 2. "What to expect": the evening and who it suits, next to the program;
 * 3. the registration form, when people register on our platform (an
 *    external link – Luma, Google Forms – is just the button in the head);
 * 4. "It's going to be awesome": photos of past events, when switched on.
 *
 * Once the event took place the head says so and the form goes; the text
 * stays. The end then says "It was awesome" over photos of other events, or,
 * for an event with photos of its own (the Tech Tour), "How it went" over
 * those.
 */
const EventPage: React.FC<EventPageProps> = ({ event: ev, events, serverNow }) => {
    const { t, locale } = useLanguage();
    const te = t.events;
    const [now, setNow] = useState(() => serverNow ?? Date.now());
    useEffect(() => {
        setNow(Date.now());
    }, []);

    const past = isPastEvent(ev, now);
    const reg = registrationOf(ev, now);
    const status = statusOf(reg, te);
    const lines = statusLines(ev, reg, now, locale, te);
    const category = te.categories[CATEGORY[ev.type]];
    const day = ev.type === 'hackathon';
    const form = ev.form && typeof ev.form === 'object' ? (ev.form as CmsFormDoc) : null;
    const showForm = reg.onPage && reg.state === 'open';

    // The button in the head and again under the photos.
    const action: { label: string; href: string; external: boolean } | null =
        reg.state !== 'open'
            ? null
            : reg.url
              ? { label: ev.link?.label || te.register[ev.provider ?? 'other'], href: reg.url, external: true }
              : showForm
                ? {
                      label: reg.wording === 'select' ? te.cta.applyNow : te.cta.signupNow,
                      href: '#register',
                      external: false,
                  }
                : null;

    // The end of the page: once it took place, an event's own photos ("How it
    // went"); otherwise, when switched on, photos of other events.
    const own: RecapPhoto[] = useMemo(() => (past ? galleryOf(ev, locale) : []), [past, ev, locale]);
    const photos: RecapPhoto[] = useMemo(
        () => (own.length > 0 ? own : ev.recap ? recapPhotos(events ?? [], now, locale, ev.id) : []),
        [own, ev, events, now, locale]
    );

    const evenings =
        ev.type === 'series' && ev.sessions
            ? ev.sessions === 1
                ? te.evening
                : fill(te.evenings, { n: ev.sessions })
            : '';
    const kicker = [category, ev.context || evenings].filter(Boolean).join(' · ');
    const image = mediaOf(ev.image);
    const kind = ev.imageKind ?? 'photo';
    const who: React.ReactNode[] = [te.audienceFact[ev.audience]];
    if (ev.spots) {
        who.push(
            <span key="spots" className="ev-nowrap">
                {fill(te.spots, { n: ev.spots })}
            </span>
        );
    }
    const when = whenParts(ev, locale);
    const facts: { label: string; value: React.ReactNode }[] = [
        {
            label: te.facts.when,
            // A line may break before the time, never inside "10:00–20:00".
            value: when.time
                ? dotted([
                      when.date,
                      <span key="time" className="ev-nowrap">
                          {when.time}
                      </span>,
                  ])
                : when.date,
        },
        { label: te.facts.where, value: ev.location },
        { label: te.facts.format, value: ev.format ?? '' },
        { label: te.facts.who, value: who.length > 0 ? dotted(who) : '' },
    ].filter((f) => f.value);
    const goodFit = (ev.goodFit ?? []).map((g) => g.text?.trim()).filter(Boolean) as string[];
    const program = (ev.program ?? []).filter((p) => p.time?.trim() || p.item?.trim());
    const nextSteps = (ev.nextSteps ?? []).filter((s) => s.when?.trim() || s.text?.trim());
    const hasExpect = Boolean(ev.about?.trim()) || goodFit.length > 0 || program.length > 0;

    const actionButton = (className: string, arrow: string) =>
        action &&
        (action.external ? (
            <a className={className} href={action.href} target="_blank" rel="noopener noreferrer">
                {action.label}
            </a>
        ) : (
            <a className={className} href={action.href}>
                {action.label} {arrow}
            </a>
        ));

    const picture =
        image &&
        (kind === 'logo' ? (
            <div className="ev-pic ev-pic--logo">
                <img src={mediaUrl(image, 'card') ?? undefined} alt={image.alt || ''} />
            </div>
        ) : (
            <figure className={`ev-pic ev-pic--${kind}`}>
                <img
                    src={mediaUrl(image, 'card') ?? undefined}
                    alt={image.alt || ''}
                    style={
                        image.focalX == null ? undefined : { objectPosition: `${image.focalX}% ${image.focalY ?? 50}%` }
                    }
                />
                {kind === 'photo' && ev.imageCaption && <figcaption>{ev.imageCaption}</figcaption>}
            </figure>
        ));

    // The strip at the top of the head's card: the button, then the status
    // and what comes next ("Sign up until *Wed, 3 Feb* · spot confirmed …").
    const strip = past
        ? { tone: 'closed', label: fill(te.tookPlace, { date: when.date }), lines: [] as string[] }
        : status && { tone: status.tone, label: status.label, lines };
    const button = past ? null : actionButton('ev-btn ev-btn--primary ev-btn--big', '↓');

    return (
        <div className={`lp ev ev-page${past ? ' ev-page--past' : ''}`}>
            <header className="ev-wrap ev-head">
                <Link className="ev-back" href="/events">
                    {te.back}
                </Link>
                <div className={`ev-head__grid${picture ? '' : ' ev-head__grid--text'}`}>
                    <div className="ev-head__text">
                        <p className="ev-head__kicker">{kicker}</p>
                        <h1 className="ev-head__title">{ev.title}</h1>
                        {ev.tagline && <p className="ev-head__tagline">{ev.tagline}</p>}
                        <p className="ev-head__lead">{ev.description}</p>
                    </div>
                    {picture}
                    {(strip || facts.length > 0) && (
                        <div className="ev-info">
                            {strip && (
                                <div className={`ev-info__bar${button ? '' : ' ev-info__bar--solo'}`}>
                                    {button}
                                    <p className="ev-info__status">
                                        <span className={`ev-dot ev-dot--${strip.tone}`} aria-hidden="true" />
                                        <span>
                                            <b>{strip.label}</b>
                                            {strip.lines.map((line) => (
                                                <React.Fragment key={line}>
                                                    &nbsp;· <Rich text={line} />
                                                </React.Fragment>
                                            ))}
                                        </span>
                                    </p>
                                </div>
                            )}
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
                        </div>
                    )}
                </div>
            </header>

            {hasExpect && (
                <section className="ev-wrap ev-expect" aria-labelledby="ev-expect">
                    <p className="lp-kicker">{day ? te.expectKicker.day : te.expectKicker.evening}</p>
                    <h2 id="ev-expect" className="lp-h2 ev-h2">
                        {te.expectTitle}
                    </h2>
                    <div className="ev-expect__grid">
                        {(ev.about?.trim() || goodFit.length > 0) && (
                            <div className="ev-expect__col">
                                <h3 className="ev-h3">{day ? te.theDay : te.theEvening}</h3>
                                {ev.about?.trim() && <AboutText text={ev.about} />}
                                {goodFit.length > 0 && (
                                    <>
                                        <p className="ev-expect__fit">{te.goodFit}</p>
                                        <ul className="ev-checks">
                                            {goodFit.map((text) => (
                                                <li key={text}>
                                                    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24">
                                                        <path d="M20 6L9 17l-5-5" />
                                                    </svg>
                                                    <span>{text}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </>
                                )}
                            </div>
                        )}
                        {program.length > 0 && (
                            <div className="ev-expect__col">
                                <h3 className="ev-h3">{te.program}</h3>
                                <ol className="ev-program">
                                    {program.map((p, i) => (
                                        <li key={p.id ?? i}>
                                            <span className="ev-program__time">{p.time}</span>
                                            <span>{p.item}</span>
                                        </li>
                                    ))}
                                </ol>
                            </div>
                        )}
                    </div>
                </section>
            )}

            {showForm && (
                <section id="register" className="ev-register" aria-labelledby="ev-register">
                    <div className={`ev-register__box${nextSteps.length ? '' : ' ev-register__box--solo'}`}>
                        <div className="ev-register__main">
                            <p className="lp-kicker">{te.registerKicker}</p>
                            <h2 id="ev-register" className="lp-h2 ev-h2">
                                {reg.wording === 'select' ? te.registerSelect : te.registerSignup}
                            </h2>
                            {form ? (
                                <CmsForm form={form} className="ev-form" />
                            ) : (
                                <p className="ev-register__error">{te.formUnavailable}</p>
                            )}
                        </div>
                        {nextSteps.length > 0 && (
                            <aside className="ev-next" aria-labelledby="ev-next">
                                <h3 id="ev-next" className="ev-next__title">
                                    {te.nextSteps}
                                </h3>
                                <ol className="ev-next__steps">
                                    {nextSteps.map((s, i) => (
                                        <li key={s.id ?? i}>
                                            <span className="ev-next__dot" aria-hidden="true" />
                                            <span className="ev-next__text">
                                                <b>{s.when}</b>
                                                <span>{s.text}</span>
                                            </span>
                                        </li>
                                    ))}
                                </ol>
                            </aside>
                        )}
                    </div>
                </section>
            )}

            {photos.length > 0 ? (
                <PhotoSlider
                    photos={photos}
                    kicker={own.length > 0 ? te.photosKicker : te.recapKicker}
                    title={own.length > 0 ? te.photosTitle : past ? te.recapTitlePast : te.recapTitle}
                    lead={own.length > 0 ? null : past ? te.recapLeadPast : te.recapLead}
                    labels={{ region: te.photosRegion, prev: te.prevPhotos, next: te.nextPhotos }}
                    footer={
                        <>
                            <Link className="ev-photos__all" href="/events#past">
                                {te.allPast}
                            </Link>
                            {!past && action && (
                                <span className="ev-photos__cta">
                                    {action.external || !reg.deadline ? null : (
                                        <span>
                                            <Rich
                                                text={fill(
                                                    reg.wording === 'select' ? te.applyUntil : te.signupUntil,
                                                    { date: formatDay(reg.deadline, locale) }
                                                )}
                                            />
                                        </span>
                                    )}
                                    {actionButton('ev-btn ev-btn--primary', '↑')}
                                </span>
                            )}
                        </>
                    }
                />
            ) : (
                <div className="ev-end" aria-hidden="true" />
            )}
        </div>
    );
};

interface PhotoSliderProps {
    photos: RecapPhoto[];
    kicker: string;
    title: string;
    lead: string | null;
    labels: { region: string; prev: string; next: string };
    footer: React.ReactNode;
}

/** A row of photos to swipe or scroll, with arrows on wider screens. */
const PhotoSlider: React.FC<PhotoSliderProps> = ({ photos, kicker, title, lead, labels, footer }) => {
    const track = useRef<HTMLDivElement>(null);
    const step = (dir: 1 | -1) => {
        const el = track.current;
        const card = el?.querySelector('figure');
        if (!el || !card) return;
        el.scrollBy({ left: dir * (card.getBoundingClientRect().width + 16), behavior: 'smooth' });
    };
    return (
        <section className="ev-photos" aria-labelledby="ev-photos">
            <div className="ev-wrap ev-photos__head">
                <div>
                    <p className="lp-kicker">{kicker}</p>
                    <h2 id="ev-photos" className="lp-h2 ev-h2">
                        {title}
                    </h2>
                    {lead && <p className="ev-photos__lead">{lead}</p>}
                </div>
                {photos.length > 2 && (
                    <div className="ev-photos__arrows">
                        <button type="button" className="ev-arrow" aria-label={labels.prev} onClick={() => step(-1)}>
                            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24">
                                <path d="M15 18l-6-6 6-6" />
                            </svg>
                        </button>
                        <button
                            type="button"
                            className="ev-arrow ev-arrow--next"
                            aria-label={labels.next}
                            onClick={() => step(1)}
                        >
                            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24">
                                <path d="M9 18l6-6-6-6" />
                            </svg>
                        </button>
                    </div>
                )}
            </div>
            <div className="ev-photos__track" ref={track} role="region" aria-label={labels.region} tabIndex={0}>
                {photos.map((p) => (
                    <figure key={p.key} className="ev-photo">
                        <img
                            src={mediaUrl(p.image, 'card') ?? undefined}
                            alt={p.image.alt || p.caption}
                            loading="lazy"
                            style={
                                p.image.focalX == null
                                    ? undefined
                                    : { objectPosition: `${p.image.focalX}% ${p.image.focalY ?? 50}%` }
                            }
                        />
                        <figcaption>
                            <span className="ev-photo__caption">{p.caption}</span>
                            <span className="ev-photo__when">{p.when}</span>
                        </figcaption>
                    </figure>
                ))}
            </div>
            <div className="ev-wrap ev-photos__foot">{footer}</div>
        </section>
    );
};

export default EventPage;
