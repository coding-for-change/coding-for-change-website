import type { Metadata } from 'next';
import EventManage from '@/components/showcase/EventManage';
import { translations } from '@/i18n/translations';
import { fetchEventManage } from '@/lib/cms';
import { getServerLocale } from '@/lib/locale';

export const dynamic = 'force-dynamic';

/**
 * A registrant's own page for an event they registered for through its form,
 * reached only through the link in the confirmation mail (`?token=…`): where
 * the registration stands, and cancelling it. A static segment, so it comes
 * before /events/[slug]. Never indexed, and no referrer leaves it – the token
 * in the address is the whole key. The Google tag stays off this page too
 * (lib/privatePages.ts), and the sitemap lists only the events' own pages.
 */
export async function generateMetadata(): Promise<Metadata> {
    const locale = await getServerLocale();
    return {
        title: translations[locale].events.manage.metaTitle,
        robots: { index: false, follow: false },
        referrer: 'no-referrer',
    };
}

export default async function EventManagePage({
    searchParams,
}: {
    searchParams: Promise<{ token?: string | string[] }>;
}) {
    const { token: raw } = await searchParams;
    const token = typeof raw === 'string' ? raw.trim() : '';
    const locale = await getServerLocale();
    const view = token ? await fetchEventManage(token, locale) : null;
    return <EventManage token={token} initialView={view} initialLocale={locale} serverNow={Date.now()} />;
}
