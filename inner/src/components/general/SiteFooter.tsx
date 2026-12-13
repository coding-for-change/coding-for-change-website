'use client';
import React, { useEffect, useState } from 'react';
import RouterLink from 'next/link';
import { useSiteConfig, useLanguage } from '../../api';
import { useChromeTone } from '../../hooks/useDarkNav';
import type { PageTone } from '../../hooks/useDarkNav';
import useIsMobile from '../../hooks/useIsMobile';
import {
    openConsentSettings,
    consentUiAvailable,
    onConsentUiChange,
} from '../../lib/consent';

/* Brand tokens (index.css). */
const INK = 'var(--cfc-ink)';
const GREY = 'var(--cfc-grey)';
const LINE = 'var(--cfc-line)';
const SANS = 'var(--font-sans)';
const MONO = 'var(--font-mono)';

/**
 * The footer on a page that is dark from top to bottom – /techtour/apply, which
 * declares it with `useDarkNav`. Off-white on white would leave the footer
 * sitting under the page like a strip of paper taped to the bottom of a
 * screen, so it takes the stage's own colours (`.lp--techtour` in
 * landing.css) rather than a generic dark grey.
 */
const DARK = {
    background: '#060d12',
    border: 'rgba(255, 255, 255, 0.08)',
    strong: '#ffffff',
    muted: 'rgba(255, 255, 255, 0.62)',
    faint: 'rgba(255, 255, 255, 0.38)',
} as const;

/**
 * The footer under the tour page (/techtour), which keeps its own, warmer
 * paper (`--tt-paper` in techtour.css): the footer takes that ground so it
 * does not read as a second strip of paper. Only the ground and the rules
 * change.
 */
const PAPER = {
    background: '#f2efe7',
    border: '#e2ded3',
} as const;

/** Icons for the social buttons. */
const SOCIAL_ICONS: Record<string, React.ReactNode> = {
    instagram: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="3" y="3" width="18" height="18" rx="5" />
            <circle cx="12" cy="12" r="4" />
            <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
        </svg>
    ),
    linkedin: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="3" y="3" width="18" height="18" rx="3" />
            <path d="M8 10.5V16" />
            <path d="M8 7.6v.01" />
            <path d="M12 16v-5.5" />
            <path d="M12 13a2.5 2.5 0 0 1 5 0v3" />
        </svg>
    ),
};

/** The footer's social buttons, in this order: Instagram, then LinkedIn. */
const SOCIAL_LINKS = [
    { platform: 'Instagram', url: 'https://www.instagram.com/coding.for.change/', icon: SOCIAL_ICONS.instagram },
    { platform: 'LinkedIn', url: 'https://www.linkedin.com/company/coding-for-change-tum', icon: SOCIAL_ICONS.linkedin },
];

/**
 * "© 2026 Coding for Change e.V." from the CMS copyright text, whatever year
 * (or none) it was entered with: the footer always shows the current one.
 */
const copyrightLine = (text: string): string => {
    const holder = text.replace(/^\s*(©|\(c\))?\s*(\d{4}(\s*[-–]\s*\d{4})?)?\s*/i, '');
    return `© ${new Date().getFullYear()} ${holder}`.trim();
};

/**
 * Site-wide footer, shared by the desktop site shell and the mobile layout.
 * Top row: logo, the page links, the social links. Bottom row: copyright and
 * contact address, then Privacy, Imprint and the cookie settings. Labels are
 * localized (EN/DE).
 *
 * Styled inline on purpose: the tone overrides below come from
 * `useChromeTone`, and html[data-nav] (which the nav follows) also flips
 * while the landing scrolls past its dark bands – the footer must not.
 */
const SiteFooter: React.FC = () => {
    const siteConfig = useSiteConfig();
    const { t } = useLanguage();
    const eventsListed = Boolean(siteConfig.showEventsInNav);
    const tone = useChromeTone();
    const isMobile = useIsMobile();
    /** A style from `styles`, with the mobile and page-tone overrides folded in. */
    const sx = (key: string): React.CSSProperties => {
        const mobile = isMobile ? mobileStyles[key] : undefined;
        const override = tone ? toneStyles[tone][key] : undefined;
        return { ...styles[key], ...mobile, ...override };
    };

    const f = t.footer;
    // The top nav's links in its order (TopNav.tsx), then what only the
    // footer carries.
    const PAGE_LINKS = [
        { to: '/projects', label: f.projects },
        { to: '/ngos', label: f.ngos },
        { to: '/partners', label: f.partners },
        ...(eventsListed ? [{ to: '/events', label: f.events }] : []),
        { to: '/team', label: f.team },
        { to: '/join', label: f.join },
        { to: '/qa', label: f.qa },
        { to: '/contact', label: f.contact },
    ];

    const LEGAL_LINKS = [
        { to: '/privacy', label: f.privacy },
        { to: '/imprint', label: f.imprint },
    ];

    /**
     * GDPR Art. 7(3): withdrawing consent must be as easy as giving it, so the
     * banner needs a permanent way back. Only rendered once the CMP has actually
     * registered its dialog — a dead link would be worse than none. The consent
     * subscription is what re-renders us when that happens.
     */
    const [showConsentLink, setShowConsentLink] = useState(false);
    useEffect(
        () => onConsentUiChange(() => setShowConsentLink(consentUiAvailable())),
        []
    );

    return (
        <footer style={sx('footer')}>
            <div style={sx('inner')}>
                <div style={sx('top')}>
                    <RouterLink href="/" aria-label="Coding for Change" style={styles.logoLink}>
                        <img src="/images/logo.svg" alt="Coding for Change" style={sx('logo')} />
                    </RouterLink>

                    <div style={sx('right')}>
                        <nav aria-label={f.pages} style={sx('nav')}>
                            {PAGE_LINKS.map((link) => (
                                <RouterLink key={link.to} href={link.to} style={sx('navLink')}>
                                    {link.label}
                                </RouterLink>
                            ))}
                        </nav>
                        <div style={sx('separator')} aria-hidden="true" />
                        <div style={sx('socials')}>
                            {SOCIAL_LINKS.map((s) => (
                                <a
                                    key={s.platform}
                                    href={s.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    aria-label={s.platform}
                                    title={s.platform}
                                    style={sx('socialButton')}
                                >
                                    {s.icon}
                                </a>
                            ))}
                        </div>
                    </div>
                </div>

                <div style={sx('divider')} />

                <div style={sx('bottom')}>
                    <p style={sx('copyright')}>
                        {siteConfig.copyrightText && copyrightLine(siteConfig.copyrightText)}
                        {siteConfig.copyrightText && siteConfig.email && ' · '}
                        {siteConfig.email && (
                            <a href={`mailto:${siteConfig.email}`} style={sx('email')}>
                                {siteConfig.email}
                            </a>
                        )}
                    </p>
                    <div style={sx('legal')}>
                        {LEGAL_LINKS.map((link) => (
                            <RouterLink key={link.to} href={link.to} style={sx('legalLink')}>
                                {link.label}
                            </RouterLink>
                        ))}
                        {showConsentLink && (
                            <button
                                type="button"
                                onClick={openConsentSettings}
                                style={sx('consentButton')}
                            >
                                {f.cookieSettings}
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </footer>
    );
};

/**
 * What changes on a dark page — nothing else is repeated, so the light footer
 * stays the one description of the layout.
 */
const darkStyles: StyleSheetCSS = {
    footer: {
        backgroundColor: DARK.background,
        borderTopColor: DARK.border,
    },
    navLink: { color: DARK.strong },
    separator: { backgroundColor: DARK.border },
    socialButton: { color: DARK.strong, borderColor: DARK.border },
    divider: { backgroundColor: DARK.border },
    copyright: { color: DARK.muted },
    email: { color: DARK.muted },
    legalLink: { color: DARK.muted },
    consentButton: { color: DARK.muted },
    logo: { filter: 'brightness(0) invert(1)' },
};

/** What changes on the paper page. */
const paperStyles: StyleSheetCSS = {
    footer: {
        backgroundColor: PAPER.background,
        borderTopColor: PAPER.border,
    },
    separator: { backgroundColor: PAPER.border },
    socialButton: { borderColor: PAPER.border },
    divider: { backgroundColor: PAPER.border },
};

const toneStyles: Record<PageTone, StyleSheetCSS> = { dark: darkStyles, paper: paperStyles };

/** Below the mobile breakpoint the top row stacks: logo, links, socials. */
const mobileStyles: StyleSheetCSS = {
    footer: { padding: '40px 24px 28px' },
    top: { flexDirection: 'column', alignItems: 'flex-start', gap: 28 },
    logo: { height: 28 },
    right: { flexDirection: 'column', alignItems: 'flex-start', gap: 24 },
    nav: { gap: '10px 22px' },
    separator: { display: 'none' },
    bottom: { flexDirection: 'column', alignItems: 'flex-start', gap: 14 },
};

const styles: StyleSheetCSS = {
    footer: {
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: 'var(--cfc-paper)',
        // Spelled out rather than the `borderTop` shorthand: the dark page
        // overrides the colour alone, and React warns (rightly) that dropping
        // a longhand on re-render while a shorthand still sets it can leave
        // the wrong value behind. Every override in `darkStyles` names the
        // same property its light counterpart does.
        borderTopWidth: 1,
        borderTopStyle: 'solid',
        borderTopColor: LINE,
        padding: '48px 24px 30px',
        width: '100%',
        boxSizing: 'border-box',
        // A child of the .site-scroll flex column: never let it be squeezed.
        flexShrink: 0,
    },
    inner: {
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        // The page column's width (index.css, landing.css).
        maxWidth: 1060,
        margin: '0 auto',
        boxSizing: 'border-box',
    },
    top: {
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 32,
    },
    logoLink: {
        display: 'flex',
        flexShrink: 0,
    },
    logo: {
        display: 'block',
        height: 30,
        width: 'auto',
    },
    right: {
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 22,
    },
    nav: {
        display: 'flex',
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: '8px 26px',
    },
    navLink: {
        fontFamily: SANS,
        fontSize: 15,
        color: INK,
        textDecoration: 'none',
        whiteSpace: 'nowrap',
    },
    separator: {
        width: 1,
        height: 42,
        backgroundColor: LINE,
        flexShrink: 0,
    },
    socials: {
        display: 'flex',
        flexDirection: 'row',
        gap: 8,
    },
    socialButton: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: 42,
        height: 42,
        boxSizing: 'border-box',
        borderWidth: 1,
        borderStyle: 'solid',
        borderColor: LINE,
        borderRadius: 8,
        color: INK,
        textDecoration: 'none',
    },
    divider: {
        height: 1,
        backgroundColor: LINE,
        margin: '32px 0 22px',
        width: '100%',
    },
    bottom: {
        display: 'flex',
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: '8px 24px',
    },
    copyright: {
        fontFamily: SANS,
        fontSize: 13,
        color: GREY,
        margin: 0,
    },
    email: {
        fontFamily: MONO,
        fontSize: 13,
        color: GREY,
        textDecoration: 'none',
    },
    legal: {
        display: 'flex',
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: '8px 22px',
    },
    legalLink: {
        fontFamily: SANS,
        fontSize: 13,
        color: GREY,
        textDecoration: 'none',
    },
    consentButton: {
        fontFamily: SANS,
        fontSize: 13,
        color: GREY,
        padding: 0,
        background: 'none',
        border: 'none',
        cursor: 'pointer',
    },
};

export default SiteFooter;
