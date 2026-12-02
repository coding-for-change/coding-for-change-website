import React from 'react';
import type { CmsEvent } from '../../api/types';
import type { Translations } from '../../i18n/translations';
import {
    eventHref,
    fill,
    formatDay,
    type EventLocale,
    type Registration,
} from '../../lib/events';

/**
 * The words /events and the event pages put around an event's registration:
 * its status ("Applications open"), what follows it ("Apply until Thu,
 * 10 Dec") and where its button goes. Shared so the list and the page always
 * say the same.
 */

type EventWords = Translations['events'];

/** `*…*` in a translation is set in bold. */
export const Rich: React.FC<{ text: string }> = ({ text }) => (
    <>
        {text.split(/\*([^*]+)\*/g).map((part, i) =>
            i % 2 === 1 ? <b key={i}>{part}</b> : <React.Fragment key={i}>{part}</React.Fragment>
        )}
    </>
);

export type StatusTone = 'open' | 'soon' | 'closed';

export const statusOf = (reg: Registration, te: EventWords): { tone: StatusTone; label: string } | null => {
    const s = te.status;
    const w = reg.wording;
    if (reg.state === 'open') {
        return { tone: 'open', label: w === 'select' ? s.selectOpen : w === 'signup' ? s.signupOpen : s.externalOpen };
    }
    if (reg.state === 'soon') return { tone: 'soon', label: s.soon };
    if (reg.state === 'closed') {
        return {
            tone: 'closed',
            label: w === 'select' ? s.selectClosed : w === 'signup' ? s.signupClosed : s.externalClosed,
        };
    }
    return null;
};

/** The provider's name for "via Luma", or '' for "Other". */
export const providerName = (ev: CmsEvent, te: EventWords): string =>
    ev.registrationMode === 'external' ? te.providers[ev.provider ?? 'other'] ?? '' : '';

/**
 * What follows the status in the head of an event's page, each a translation
 * with `*bold*` parts, all on one line after " · ": "Sign up until *Wed,
 * 3 Feb* · spot confirmed *right away*". A second part continues the
 * sentence (the `…Next` wordings, lower case in English).
 */
export const statusLines = (
    ev: CmsEvent,
    reg: Registration,
    now: number,
    locale: EventLocale,
    te: EventWords
): string[] => {
    const day = (d: Date) => formatDay(d, locale);
    const lines: (string | false | null)[] = [];
    if (reg.state === 'open') {
        if (reg.wording === 'select') {
            lines.push(reg.deadline && fill(te.applyUntil, { date: day(reg.deadline) }));
            lines.push(
                reg.responseBy && fill(reg.deadline ? te.hearBackNext : te.hearBack, { date: day(reg.responseBy) })
            );
        } else if (reg.wording === 'signup') {
            lines.push(reg.deadline && fill(te.signupUntil, { date: day(reg.deadline) }));
            lines.push(reg.deadline ? te.confirmedNowNext : te.confirmedNow);
        } else {
            const provider = providerName(ev, te);
            lines.push(provider ? fill(te.noApplicationVia, { provider }) : te.noApplication);
        }
    } else if (reg.state === 'soon' && reg.opensAt) {
        const template =
            reg.wording === 'select' ? te.opensSelect : reg.wording === 'signup' ? te.opensSignup : te.opensExternal;
        lines.push(fill(template, { date: day(reg.opensAt) }));
    } else if (reg.state === 'closed' && reg.responseBy && reg.responseBy.getTime() > now) {
        lines.push(fill(te.hearBack, { date: day(reg.responseBy) }));
    }
    return lines.filter((line): line is string => Boolean(line));
};

export interface ListStatus {
    tone: StatusTone | 'past';
    label: string;
    /** After " · " on a wide card, on its own line on a phone. */
    detail?: string;
}

/**
 * The status at the foot of a card on /events: "Sign-up open · until Wed,
 * 16 Dec", "Opens soon · from Mon, 1 Mar", and once it took place "Recap
 * online · " with the event's line for the list.
 */
export const listStatus = (
    ev: CmsEvent,
    reg: Registration,
    now: number,
    locale: EventLocale,
    te: EventWords
): ListStatus | null => {
    const day = (d: Date) => formatDay(d, locale);
    const words = te.listStatus;
    if (reg.state === 'past') {
        return { tone: 'past', label: te.status.past, detail: ev.summary?.trim() || undefined };
    }
    const status = statusOf(reg, te);
    if (!status) return null;
    if (reg.state === 'open') {
        return { ...status, detail: reg.deadline ? fill(words.until, { date: day(reg.deadline) }) : undefined };
    }
    if (reg.state === 'soon') {
        return { ...status, detail: reg.opensAt ? fill(words.from, { date: day(reg.opensAt) }) : undefined };
    }
    const hearBack = reg.responseBy && reg.responseBy.getTime() > now;
    return { ...status, detail: hearBack ? fill(words.hearBack, { date: day(reg.responseBy as Date) }) : undefined };
};

export interface EventCta {
    label: string;
    /** For a phone, where the long label crowds the status next to it ("Luma ↗", "Recap →"). */
    short?: string;
    href: string;
    /** Someone else's page: opens in a new tab. */
    external: boolean;
}

/**
 * The button of an event in the list: register while open (on its page's
 * form, or straight on Luma & co.), otherwise its page – a recap once it
 * took place.
 */
export const listCta = (ev: CmsEvent, reg: Registration, te: EventWords): EventCta => {
    const href = eventHref(ev);
    if (reg.state === 'open') {
        if (reg.url) {
            const provider = providerName(ev, te);
            return {
                label: ev.link?.label || te.register[ev.provider ?? 'other'],
                short: provider && !ev.link?.label ? `${provider} ↗` : undefined,
                href: reg.url,
                external: true,
            };
        }
        const target = reg.onPage ? `${href}#register` : href;
        return { label: reg.wording === 'select' ? te.cta.apply : te.cta.signup, href: target, external: false };
    }
    if (reg.state === 'past') {
        return ev.gallery?.length
            ? { label: te.cta.recapPhotos, short: te.cta.recap, href, external: false }
            : { label: te.cta.recap, href, external: false };
    }
    return { label: te.cta.details, href, external: false };
};
