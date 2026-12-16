import { eventManageUrl } from '../manage/eventCancel';
import { manageUrl } from '../manage/link';
import { buildWaitlistEmail } from '../waitlistEmailTemplate';
import { mailFor, SOURCES, type MailingGroup, type MailLang, type SourceKey } from './model';

/**
 * One person's mail from a mailing group: their language (or the other one
 * when theirs is not written), `{{firstName}}`, `{{link}}` and – for the
 * TechTour and an event – `{{manageLink}}` filled in, in the branded template of
 * lib/waitlistEmailTemplate.ts. The admin preview renders with this too, so
 * what it shows is what is sent – and what is stored as sent
 * (lib/mailing/store.ts).
 */

export type MailSite = { siteOrigin: string; contactEmail: string };

export type RenderedMail = { lang: MailLang; subject: string; html: string; text: string };

/** The mailing-wide extras: an image under the logo and the band colour behind it (lib/heroAccent.ts). */
export type MailLook = { headerImageUrl?: string; heroAccent?: { hue: number; sat: number } | null };

/**
 * The person's own link that `{{manageLink}}` becomes: a TechTour
 * registration's /techtour/manage, an event registration's /events/manage
 * (where they cancel – the link of their confirmation mail, same token).
 * Pure, so the admin preview shows the same address with the sample token.
 */
export const manageLinkOf = (source: SourceKey, siteOrigin: string, token: string): string =>
  source === 'events' ? eventManageUrl(siteOrigin, token) : manageUrl(siteOrigin, token);

const fill = (s: string, values: Record<string, string>) =>
  s.replace(/\{\{\s*(\w+)\s*\}\}/g, (whole, key: string) => (key in values ? values[key] : whole));

export function renderMail(
  source: SourceKey,
  group: MailingGroup,
  person: { firstName: string; lang: MailLang; manageLink?: string },
  site: MailSite,
  look: MailLook = {},
): RenderedMail | null {
  const used = mailFor(group, person.lang);
  if (!used) return null;
  const values: Record<string, string> = { firstName: person.firstName.trim() };
  if (person.manageLink) values.manageLink = person.manageLink;
  // The button link may itself be {{manageLink}}; {{link}} in the text is the button link as sent.
  const link = fill(group.ctaUrl.trim(), values);
  values.link = link;
  // "Hi {{firstName}}," with no first name reads "Hi ,": close the gap instead.
  const message = fill(used.mail.message, values).replace(/ +,/g, ',').trim();
  const ctaLabel = used.mail.ctaLabel.trim();
  const { html, text } = buildWaitlistEmail({
    message,
    contactEmail: site.contactEmail,
    siteOrigin: site.siteOrigin,
    lang: used.lang,
    audience: SOURCES[source].audience,
    headerImageUrl: look.headerImageUrl || undefined,
    heroAccent: look.heroAccent,
    ctaLabel: link && ctaLabel ? ctaLabel : undefined,
    ctaUrl: link && ctaLabel ? link : undefined,
  });
  return { lang: used.lang, subject: fill(used.mail.subject, values).trim(), html, text };
}
