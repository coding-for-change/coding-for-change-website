import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import EventPage from '@/components/showcase/EventPage';
import { fetchEventBySlug, fetchEvents } from '@/lib/cms';
import { getServerLocale } from '@/lib/locale';
import { hasOwnPage, mediaOf } from '@/lib/events';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
    const { slug } = await params;
    const locale = await getServerLocale();
    const event = await fetchEventBySlug(slug, locale);
    if (!event) return { title: 'Event not found – Coding for Change' };
    const description = event.summary || event.description;
    const image = mediaOf(event.image);
    return {
        title: `${event.title} – Coding for Change`,
        description,
        openGraph: {
            title: event.title,
            description,
            images: image?.url ? [image.url] : undefined,
        },
    };
}

/**
 * One event, from the events template (EventPage). An event with a page of
 * its own (the Munich Tech Tour) is sent there.
 */
export default async function EventDetailPage({ params }: Params) {
    const { slug } = await params;
    const locale = await getServerLocale();
    const [event, events] = await Promise.all([fetchEventBySlug(slug, locale), fetchEvents(locale)]);
    if (!event) notFound();
    if (hasOwnPage(event)) redirect(event.customPage as string);
    return <EventPage event={event} events={events} serverNow={Date.now()} />;
}
