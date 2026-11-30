'use client';
import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import Enter3DButton from '../general/Enter3DButton';
import { useLanguage } from '../../contexts/LanguageContext';
import { useSiteConfig, useHomepageMode } from '../../api';
import useNow from '../../hooks/useNow';
import { useSiteFlags } from '../../api/SiteFlagsContext';
import {
    applicationsOpen,
    applicationStatus,
    daysUntilDeadline,
} from '../../lib/applicationPhase';
import './landing.css';

// Sections that live on the single-scroll landing page (`/`). Clicking one
// navigates to /#id; the Landing component handles the smooth scroll.
const SECTION_IDS = ['home', 'process', 'partners', 'qa'];

const TopNav: React.FC = () => {
    const { t, locale, setLocale } = useLanguage();
    const siteConfig = useSiteConfig();
    // Student mode (application round): the one button on every page says
    // "Apply now", counts down the days, and lands straight on the form.
    const students = useHomepageMode() === 'students';
    const now = useNow();
    const status = applicationStatus(now);
    const daysLeft = daysUntilDeadline(now);
    const pathname = usePathname() ?? '/';
    const router = useRouter();
    const [active, setActive] = useState('home');
    const [scrolled, setScrolled] = useState(false);
    const navRef = useRef<HTMLElement>(null);

    const onLanding = pathname === '/';

    // Inside the 3D scene's monitor iframe the nav carries the way back out
    // (the scene hides its own exit while zoomed into the monitor). The way
    // in lives in the footer. Resolved after mount: window.top is unreadable
    // server-side.
    const [embedded, setEmbedded] = useState(false);
    useEffect(() => {
        try {
            setEmbedded(window.self !== window.top);
        } catch {
            setEmbedded(true);
        }
    }, []);

    // The nav sits transparent over the hero gradient at the top of the
    // page and fades to a solid background once the content scrolls beneath
    // it. The scroll happens inside the sibling `.site-scroll` container, so
    // we listen there rather than on the window.
    useEffect(() => {
        const scroller = navRef.current?.parentElement?.querySelector(
            '.site-scroll'
        ) as HTMLElement | null;
        if (!scroller) return;
        const onScroll = () => setScrolled(scroller.scrollTop > 8);
        onScroll();
        scroller.addEventListener('scroll', onScroll, { passive: true });
        return () => scroller.removeEventListener('scroll', onScroll);
    }, []);

    // Highlight the section currently in view while on the landing page.
    useEffect(() => {
        if (!onLanding) return;
        const els = SECTION_IDS.map((id) => document.getElementById(id)).filter(
            (el): el is HTMLElement => !!el
        );
        if (els.length === 0) return;
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) setActive(entry.target.id);
                });
            },
            { rootMargin: '-45% 0px -50% 0px', threshold: 0 }
        );
        els.forEach((el) => observer.observe(el));
        return () => observer.disconnect();
    }, [onLanding]);

    const goToSection = (id: string) => {
        if (id === 'home' && onLanding) {
            document.getElementById('home')?.scrollIntoView({ block: 'start' });
            // Clear any lingering hash so the URL reflects the top of the page.
            router.push('/');
            return;
        }
        router.push(id === 'home' ? '/' : `/#${id}`);
    };

    // No "Home" text link — the logo/wordmark already links home, and dropping
    // it keeps the row from overflowing as conditional items are added.
    const sectionLinks: { id: string; label: string }[] = [];

    // Contact sits in the footer, Join is the button on the right, and an
    // event like the TechTour is announced in the homepage hero. Events shows
    // once the CMS has any, upcoming or past.
    const { eventsListed } = useSiteFlags();
    const pageLinks: { to: string; label: string }[] = [
        { to: '/projects', label: t.nav.projects },
        { to: '/ngos', label: t.nav.ngos },
        { to: '/partners', label: t.nav.partners },
        ...(eventsListed ? [{ to: '/events', label: t.nav.events }] : []),
        { to: '/team', label: t.nav.team },
    ];

    return (
        <nav
            ref={navRef}
            // Transparent only over the homepage hero; solid everywhere else
            // (and once scrolled) so it can never read as "invisible" on a
            // short standalone page — e.g. inside the 3D monitor.
            className={
                'lp-nav' + (scrolled || !onLanding ? ' lp-nav--scrolled' : '')
            }
        >
            {/* Our logo, a hairline and TUM's: we are a TUM Student Club
                (tum.de's student club gallery lists us). */}
            <div className="lp-nav__lockup">
                <button
                    className="lp-nav__brand"
                    onClick={() => goToSection('home')}
                    aria-label={siteConfig.clubName || 'Home'}
                >
                    <img
                        className="lp-nav__logo"
                        src="/images/logo.svg"
                        alt=""
                        width={220}
                        height={30}
                    />
                </button>
                <span className="lp-nav__divider" aria-hidden="true" />
                <img
                    className="lp-nav__tum"
                    src="/images/tum-logo.svg"
                    alt="TUM Student Club"
                    width={38}
                    height={20}
                />
            </div>

            <div className="lp-nav__links">
                {sectionLinks.map((link) => (
                    <button
                        key={link.id}
                        className={
                            'lp-nav__link' +
                            (onLanding &&
                            (link.id === 'home' || active === link.id)
                                ? ' lp-nav__link--active'
                                : '')
                        }
                        onClick={() => goToSection(link.id)}
                    >
                        {link.label}
                    </button>
                ))}
                {pageLinks.map((link) => (
                    <Link
                        key={link.to}
                        href={link.to}
                        className={
                            'lp-nav__link' +
                            (pathname.startsWith(link.to) ? ' lp-nav__link--active' : '')
                        }
                    >
                        {link.label}
                    </Link>
                ))}
            </div>

            <div className="lp-nav__right">
                {embedded && <Enter3DButton />}
                <div className="lp-lang">
                    {(['en', 'de'] as const).map((code, i) => (
                        <React.Fragment key={code}>
                            {i > 0 && <span aria-hidden="true">/</span>}
                            <button
                                className={
                                    'lp-lang__btn' +
                                    (locale === code ? ' lp-lang__btn--active' : '')
                                }
                                aria-pressed={locale === code}
                                onClick={() => setLocale(code)}
                            >
                                {code}
                            </button>
                        </React.Fragment>
                    ))}
                </div>
                {/* Pulses while the round is open (lib/applicationPhase.ts). */}
                <Link
                    className={
                        'lp-nav__cta' + (applicationsOpen(now) ? ' lp-nav__cta--pulse' : '')
                    }
                    href={students ? '/join/apply' : '/join'}
                    data-cta="nav-join"
                >
                    {students ? t.join.cta[status] : t.nav.join}
                    {students && status === 'open' && daysLeft > 0 && (
                        <span className="lp-nav__cta-days">
                            ·{' '}
                            {daysLeft === 1
                                ? t.join.countdown.closesIn.one
                                : t.join.countdown.closesIn.other.replace('{n}', String(daysLeft))}
                        </span>
                    )}
                </Link>
            </div>
        </nav>
    );
};

export default TopNav;
