import { eventIdOf } from './evening';
import type { HostDecision, HostDecisions } from './registrations';

/**
 * Where someone stands on an evening, for moving up from its waitlist
 * (moveUp.ts) and for their own /events/manage page: what the host decided on
 * the share page – or, for an event the host left to us (the Manex AI
 * evening), our decision in Event applications: Accepted is admitted, Unsure
 * is the waitlist. A TechTour evening only ever goes by the host.
 *
 * Never shown to the host: the share page carries nothing of our review
 * (registrations.ts). Pure.
 */

type Decided = { hostDecisions?: HostDecisions | null; reviewStatus?: string | null };

export const decisionOn = (doc: Decided, option: string): HostDecision | null => {
  const host = doc.hostDecisions?.[option]?.decision;
  if (host) return host;
  if (eventIdOf(option) == null) return null;
  if (doc.reviewStatus === 'accepted') return 'admitted';
  return doc.reviewStatus === 'unsure' ? 'waitlisted' : null;
};

/** Our own waitlist of an event, next to move up first: by our score (unscored last), then first registered first. */
export const ourWaitlist = <T extends Decided & { id: number; createdAt: string; reviewScore?: number | null }>(
  docs: T[],
  option: string,
): T[] =>
  docs
    .filter((d) => !d.hostDecisions?.[option] && decisionOn(d, option) === 'waitlisted')
    .sort(
      (a, b) =>
        (b.reviewScore ?? 0) - (a.reviewScore ?? 0) || Date.parse(a.createdAt) - Date.parse(b.createdAt) || a.id - b.id,
    );
