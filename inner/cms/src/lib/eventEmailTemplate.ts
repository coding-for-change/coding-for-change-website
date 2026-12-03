/**
 * The confirmation someone gets right after registering for an event through
 * its own form (Events → Registration → Registration form, e.g. the Manex AI
 * evening). As with the TechTour (techtourEmailTemplate.ts), the form's Emails
 * tab decides *that* it goes out and to whom (`{{email}}`); `beforeEmail`
 * (lib/applicationEmail.ts) swaps the admin's rich-text body for this one, in
 * the language the form was sent in.
 *
 * Same frame as the TechTour mail. A box with the event – its title, and
 * date, time and place in mono – and what happens next: with "People hear back by"
 * set it is an application, decided by that day (the same rule as the event
 * page, inner/src/lib/events.ts); without it the spot is confirmed. Then the
 * person's own cancel link (/events/manage, lib/manage/eventCancel.ts) with
 * the rule that cancelling at short notice can get them blocked from future
 * events.
 *
 * Dependency-free: render it standalone to preview the design.
 */
import { SHORT_NOTICE_HOURS } from './manage/eventCancel';
import { evenDate, known } from './techtourEmailTemplate';
import { FONT_BODY, FONT_MONO, INK, LINE, MUTED, PAGE_BG, escapeHtml } from './waitlistEmailTemplate';

export type EventEmailInput = {
  firstName?: string | null;
  lang: 'en' | 'de';
  /** Absolute https origin serving the logo + links (no trailing slash). */
  siteOrigin: string;
  contactEmail: string;
  event: {
    /** The full title, for the box. */
    title: string;
    /** The short title (or the title), for the subject and above the heading. */
    name: string;
    date: Date | null;
    /** "18:00", in Munich. */
    time: string | null;
    location: string | null;
    slug: string | null;
    /** "People hear back by": set, it is an application; empty, the spot is confirmed. */
    responseBy: Date | null;
  };
  /** The person's own link to /events/manage; null leaves the cancel part out. */
  cancelUrl: string | null;
};

export type BuiltEventEmail = { subject: string; html: string; text: string };

type Kind = 'select' | 'signup';

const COPY = {
  en: {
    subject: { select: (n: string) => `We got your application: ${n}`, signup: (n: string) => `You’re registered: ${n}` },
    preheader: {
      select: 'Thanks for applying – your event and what happens next.',
      signup: 'Thanks for registering – your event and what happens next.',
    },
    heading: { select: 'Your application is in.', signup: 'You’re registered.' },
    hi: (name: string) => (name ? `Hi ${name},` : 'Hi,'),
    intro: {
      select: 'thank you for applying – we’re glad you want to come along.',
      signup: 'thank you for registering – we’re glad you’re coming.',
    },
    eventLabel: 'Your event',
    next: {
      select: (day: string) =>
        day
          ? `Spots are limited – we’ll let you know by ${day} whether you’re in.`
          : 'Spots are limited – we’ll let you know whether you’re in.',
      signup: () => 'Your spot is confirmed – we’re looking forward to seeing you.',
    },
    cta: 'See the event',
    cancelLead: 'Can’t make it after all?',
    cancelLink: 'Cancel your registration',
    cancelAfter: ' – please as early as you can, so someone else can take your spot.',
    shortNotice: `Cancelling at short notice – less than ${SHORT_NOTICE_HOURS} hours before the event – can lead to us blocking you from future events.`,
    questions: 'Questions? Just reply to this email – it reaches our team directly.',
    signoff: 'See you soon,',
    team: 'The Coding for Change team',
    footer: {
      select: (mail: string) =>
        `You are receiving this email because you applied for this event on codingforchange.com. Questions about your data: ${mail}.`,
      signup: (mail: string) =>
        `You are receiving this email because you registered for this event on codingforchange.com. Questions about your data: ${mail}.`,
    },
  },
  de: {
    subject: { select: (n: string) => `Deine Bewerbung ist da: ${n}`, signup: (n: string) => `Du bist angemeldet: ${n}` },
    preheader: {
      select: 'Danke für deine Bewerbung – dein Event und wie es weitergeht.',
      signup: 'Danke für deine Anmeldung – dein Event und wie es weitergeht.',
    },
    heading: { select: 'Deine Bewerbung ist da.', signup: 'Du bist angemeldet.' },
    hi: (name: string) => (name ? `Hallo ${name},` : 'Hallo,'),
    intro: {
      select: 'danke für deine Bewerbung – schön, dass du dabei sein willst.',
      signup: 'danke für deine Anmeldung – schön, dass du dabei bist.',
    },
    eventLabel: 'Dein Event',
    next: {
      select: (day: string) =>
        day
          ? `Die Plätze sind begrenzt – bis ${day} sagen wir dir, ob du dabei bist.`
          : 'Die Plätze sind begrenzt – wir sagen dir rechtzeitig, ob du dabei bist.',
      signup: () => 'Dein Platz ist sicher – wir freuen uns auf dich.',
    },
    cta: 'Zum Event',
    cancelLead: 'Du kannst doch nicht?',
    cancelLink: 'Hier meldest du dich ab',
    cancelAfter: ' – bitte so früh wie möglich, damit jemand anderes deinen Platz bekommt.',
    shortNotice: `Kurzfristige Absagen – weniger als ${SHORT_NOTICE_HOURS} Stunden vorher – können dazu führen, dass wir dich für zukünftige Events sperren.`,
    questions: 'Fragen? Antworte einfach auf diese E-Mail – sie landet direkt bei unserem Team.',
    signoff: 'Bis bald',
    team: 'Dein Coding for Change Team',
    footer: {
      select: (mail: string) =>
        `Du erhältst diese E-Mail, weil du dich auf codingforchange.com für dieses Event beworben hast. Fragen zu deinen Daten: ${mail}.`,
      signup: (mail: string) =>
        `Du erhältst diese E-Mail, weil du dich auf codingforchange.com für dieses Event angemeldet hast. Fragen zu deinen Daten: ${mail}.`,
    },
  },
} as const;

/** "Friday, 11 December" / "Freitag, 11. Dezember", in Munich. */
export const longDay = (date: Date, lang: 'en' | 'de'): string => {
  if (lang === 'de') {
    return new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', weekday: 'long', day: 'numeric', month: 'long' }).format(date);
  }
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', weekday: 'long', day: 'numeric', month: 'long' })
      .formatToParts(date)
      .map((part) => [part.type, part.value]),
  ) as Record<string, string>;
  return `${p.weekday}, ${p.day} ${p.month}`;
};

export function buildEventEmail(input: EventEmailInput): BuiltEventEmail {
  const { lang, siteOrigin, contactEmail, event, cancelUrl } = input;
  const c = COPY[lang];
  const kind: Kind = event.responseBy ? 'select' : 'signup';
  const name = (input.firstName ?? '').trim();
  const logoUrl = `${siteOrigin}/images/email-logo-wordmark.png`;
  const ctaUrl = event.slug ? `${siteOrigin}/events/${encodeURIComponent(event.slug)}` : `${siteOrigin}/events`;
  const mail = escapeHtml(contactEmail);
  const mailLink = `<a href="mailto:${mail}" style="color:${MUTED};text-decoration:underline;">${mail}</a>`;

  const subject = c.subject[kind](event.name);
  const when = event.date ? evenDate(event.date, lang) : '';
  const meta = [when, known(event.time), known(event.location)].filter(Boolean).join(' · ');
  const next = c.next[kind](event.responseBy ? longDay(event.responseBy, lang) : '');

  const text = [
    c.hi(name),
    c.intro[kind],
    `${c.eventLabel}: ${event.title}${meta ? ` (${meta})` : ''}`,
    next,
    `${c.cta}: ${ctaUrl}`,
    ...(cancelUrl ? [`${c.cancelLead} ${c.cancelLink}: ${cancelUrl}${c.cancelAfter}`, c.shortNotice] : []),
    c.questions,
    `${c.signoff}\n${c.team}`,
    '–',
    c.footer[kind](contactEmail),
  ].join('\n\n');

  const cancelPart = cancelUrl
    ? `<tr>
                <td class="tt-pad" style="padding:28px 40px 0;font-family:${FONT_BODY};color:${INK};">
                  <p style="margin:0;padding-top:24px;border-top:1px solid ${LINE};font-size:16px;line-height:1.7;"><strong style="font-weight:600;">${escapeHtml(c.cancelLead)}</strong> <a href="${escapeHtml(cancelUrl)}" style="color:${INK};text-decoration:underline;">${escapeHtml(c.cancelLink)}</a>${escapeHtml(c.cancelAfter)}</p>
                  <p style="margin:8px 0 0;font-size:13px;line-height:1.6;color:${MUTED};">${escapeHtml(c.shortNotice)}</p>
                </td>
              </tr>`
    : '';

  const html = `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="x-apple-disable-message-reformatting" />
<title>${escapeHtml(subject)}</title>
<style>
  @media only screen and (max-width: 620px) {
    .tt-pad { padding-left: 24px !important; padding-right: 24px !important; }
    .tt-h1 { font-size: 26px !important; }
  }
</style>
</head>
<body style="margin:0;padding:0;background-color:${PAGE_BG};">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${escapeHtml(c.preheader[kind])}${'&nbsp;&zwnj;'.repeat(48)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${PAGE_BG};">
  <tr>
    <td align="center" style="padding:36px 12px;">
      <!--[if mso]><table role="presentation" width="600" align="center" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
      <table role="presentation" align="center" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;">
        <tr>
          <td style="background-color:#ffffff;border:1px solid ${LINE};">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
              <tr>
                <td class="tt-pad" align="center" style="padding:36px 40px 28px;border-bottom:1px solid ${LINE};">
                  <img src="${escapeHtml(logoUrl)}" width="300" height="41" alt="&gt;_&#9825; Coding for Change"
                    style="display:inline-block;border:0;max-width:100%;height:auto;" />
                </td>
              </tr>
              <tr>
                <td class="tt-pad" style="padding:36px 40px 0;font-family:${FONT_BODY};color:${INK};">
                  <p style="margin:0 0 6px;font-family:${FONT_MONO};font-size:12px;line-height:1.6;letter-spacing:1.5px;text-transform:uppercase;color:${MUTED};">${escapeHtml(event.name)}</p>
                  <h1 class="tt-h1" style="margin:0 0 24px;font-family:${FONT_BODY};font-size:30px;line-height:1.2;font-weight:600;color:${INK};">${escapeHtml(c.heading[kind])}</h1>
                  <p style="margin:0 0 1em;font-size:16px;line-height:1.7;">${escapeHtml(c.hi(name))}</p>
                  <p style="margin:0;font-size:16px;line-height:1.7;">${escapeHtml(c.intro[kind])}</p>
                </td>
              </tr>
              <tr>
                <td class="tt-pad" style="padding:28px 40px 0;">
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#fafafa;border:1px solid ${LINE};">
                    <tr>
                      <td style="padding:22px;font-family:${FONT_BODY};color:${INK};">
                        <p style="margin:0 0 12px;font-family:${FONT_MONO};font-size:12px;letter-spacing:1.5px;text-transform:uppercase;color:${MUTED};">${escapeHtml(c.eventLabel)}</p>
                        <strong style="display:block;font-size:16px;line-height:1.5;font-weight:600;">${escapeHtml(event.title)}</strong>
                        ${meta ? `<span style="display:block;margin-top:6px;font-family:${FONT_MONO};font-size:12px;line-height:1.6;color:${MUTED};">${escapeHtml(meta)}</span>` : ''}
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
              <tr>
                <td class="tt-pad" style="padding:24px 40px 0;font-family:${FONT_BODY};font-size:16px;line-height:1.7;color:${INK};">
                  <p style="margin:0;">${escapeHtml(next)}</p>
                </td>
              </tr>
              <tr>
                <td class="tt-pad" align="left" style="padding:28px 40px 4px;">
                  <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                    <tr>
                      <td align="center" bgcolor="${INK}" style="background-color:${INK};">
                        <a href="${escapeHtml(ctaUrl)}"
                          style="display:inline-block;padding:13px 28px;font-family:${FONT_MONO};font-size:14px;font-weight:600;letter-spacing:0.5px;color:#ffffff;text-decoration:none;">${escapeHtml(c.cta)} →</a>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
              ${cancelPart}
              <tr>
                <td class="tt-pad" style="padding:24px 40px 36px;font-family:${FONT_BODY};font-size:16px;line-height:1.7;color:${INK};">
                  <p style="margin:0 0 1.2em;">${escapeHtml(c.questions)}</p>
                  <p style="margin:0;">${escapeHtml(c.signoff)}<br /><strong style="font-weight:600;">${escapeHtml(c.team)}</strong></p>
                </td>
              </tr>
              <tr>
                <td class="tt-pad" style="padding:20px 40px 24px;border-top:1px solid ${LINE};font-family:${FONT_BODY};font-size:12px;line-height:1.65;color:${MUTED};">
                  ${c.footer[kind](mailLink)}
                </td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td align="center" style="padding:20px 8px 0;font-family:${FONT_MONO};font-size:11px;letter-spacing:1.5px;color:${MUTED};">
            <a href="${escapeHtml(siteOrigin)}" style="color:${MUTED};text-decoration:none;">codingforchange.com</a>
          </td>
        </tr>
      </table>
      <!--[if mso]></td></tr></table><![endif]-->
    </td>
  </tr>
</table>
</body>
</html>`;

  return { subject, html, text };
}
