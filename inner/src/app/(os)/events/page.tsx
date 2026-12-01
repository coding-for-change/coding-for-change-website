import type { Metadata } from 'next';
import EventsList from '@/components/showcase/EventsList';
import { fetchEvents } from '@/lib/cms';
import { getServerLocale } from '@/lib/locale';
import { translations } from '@/i18n/translations';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
    const locale = await getServerLocale();
    const te = translations[locale].events;
    return { title: te.metaTitle, description: te.metaDescription };
}

export default async function EventsPage() {
    const locale = await getServerLocale();
    const events = await fetchEvents(locale);
    return <EventsList events={events} serverNow={Date.now()} />;
}
