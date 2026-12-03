/**
 * The confirmation someone gets right after registering for an event through
 * its own form (Events → Registration → Registration form, e.g. the Manex AI
 * evening). As with the TechTour (techtourEmailTemplate.ts), the form's Emails
 * tab decides *that* it goes out and to whom (`{{email}}`); `beforeEmail`
 * (lib/applicationEmail.ts) puts it into this frame.
 *
 * The words are the form's own: the subject and message of its email entry,
 * as the form builder rendered them (placeholders like {{firstName}} filled
 * in) – so they are edited in the CMS, or through the MCP connector, per
 * event. The message's paragraphs, headings, links and lists get the frame's
 * look (`styleMessage`). Only an entry without a message (or with the
 * plugin's default subject) falls back to the built-in text below.
 *
 * Under the message, a card with the event: its picture (the logo on white,
 * or the photo), title, date · time · place, "See the event", and the
 * person's own cancel link (/events/manage, lib/manage/eventCancel.ts) with
 * the rule that cancelling at short notice can get them blocked from future
 * events. With "People hear back by" set it is an application (the same rule
 * as the event page, inner/src/lib/events.ts); without it the spot is
 * confirmed.
 *
 * Dependency-free: render it standalone to preview the design.
 */
import { SHORT_NOTICE_HOURS } from './manage/eventCancel';
import { evenDate, known } from './techtourEmailTemplate';
import { FONT_BODY, FONT_MONO, INK, LINE, MUTED, PAGE_BG, escapeHtml } from './waitlistEmailTemplate';

export type EventEmailImage = {
  /** Absolute URL of the rendition to show. */
  url: string;
  /** A logo sits small on white; a photo fills the card's width, a poster less. */
  kind: 'logo' | 'photo' | 'poster';
  alt: string;
  /** Height ÷ width of the rendition, when known: a square or upright photo is shown smaller. */
  ratio?: number | null;
};

export type EventEmailInput = {
  firstName?: string | null;
  /** The language of the frame's own words – the language the message is in. */
  lang: 'en' | 'de';
  /** Absolute https origin serving the logo + links (no trailing slash). */
  siteOrigin: string;
  contactEmail: string;
  event: {
    /** The full title, for the card. */
    title: string;
    /** The short title (or the title), for the default subject and above the message. */
    name: string;
    date: Date | null;
    /** "18:00", in Munich. */
    time: string | null;
    location: string | null;
    slug: string | null;
    /** "People hear back by": set, it is an application; empty, the spot is confirmed. */
    responseBy: Date | null;
  };
  /** The form's own words, rendered by the form builder; null for the built-in text. */
  message: { subject: string | null; html: string } | null;
  image: EventEmailImage | null;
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
    next: {
      select: (day: string) =>
        day
          ? `Spots are limited – we’ll let you know by ${day} whether you’re in.`
          : 'Spots are limited – we’ll let you know whether you’re in.',
      signup: () => 'Your spot is confirmed – we’re looking forward to seeing you.',
    },
    questions: 'Questions? Just reply to this email – it reaches our team directly.',
    signoff: 'See you soon,',
    team: 'The Coding for Change team',
    eventLabel: 'Your event',
    cta: 'See the event',
    cancelLead: 'Can’t make it after all?',
    cancelLink: 'Cancel your registration',
    cancelAfter: ' – please as early as you can, so someone else can take your spot.',
    shortNotice: `Cancelling at short notice – less than ${SHORT_NOTICE_HOURS} hours before the event – can lead to us blocking you from future events.`,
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
    next: {
      select: (day: string) =>
        day
          ? `Die Plätze sind begrenzt – bis ${day} sagen wir dir, ob du dabei bist.`
          : 'Die Plätze sind begrenzt – wir sagen dir rechtzeitig, ob du dabei bist.',
      signup: () => 'Dein Platz ist sicher – wir freuen uns auf dich.',
    },
    questions: 'Fragen? Antworte einfach auf diese E-Mail – sie landet direkt bei unserem Team.',
    signoff: 'Bis bald',
    team: 'Dein Coding for Change Team',
    eventLabel: 'Dein Event',
    cta: 'Zum Event',
    cancelLead: 'Du kannst doch nicht?',
    cancelLink: 'Hier meldest du dich ab',
    cancelAfter: ' – bitte so früh wie möglich, damit jemand anderes deinen Platz bekommt.',
    shortNotice: `Kurzfristige Absagen – weniger als ${SHORT_NOTICE_HOURS} Stunden vorher – können dazu führen, dass wir dich für zukünftige Events sperren.`,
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

/** The message's words without its tags – '' for an entry nobody wrote. */
export const messageText = (html: string): string =>
  html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<li[^>]*>/gi, '– ')
    .replace(/<\/(li|ul|ol)>/gi, '\n')
    .replace(/<\/(p|h[1-6]|blockquote)>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

const STYLE: Record<string, string> = {
  p: 'margin:0 0 1em;font-size:16px;line-height:1.7;',
  h1: `margin:0 0 24px;font-family:${FONT_BODY};font-size:30px;line-height:1.2;font-weight:600;color:${INK};`,
  h2: `margin:0 0 16px;font-family:${FONT_BODY};font-size:22px;line-height:1.3;font-weight:600;color:${INK};`,
  h3: `margin:0 0 12px;font-family:${FONT_BODY};font-size:18px;line-height:1.4;font-weight:600;color:${INK};`,
  h4: 'margin:0 0 8px;font-size:16px;line-height:1.5;font-weight:600;',
  ul: 'margin:0 0 1em;padding:0 0 0 22px;font-size:16px;line-height:1.7;',
  ol: 'margin:0 0 1em;padding:0 0 0 22px;font-size:16px;line-height:1.7;',
  li: 'margin:0 0 4px;',
  blockquote: `margin:0 0 1em;padding:0 0 0 16px;border-left:3px solid ${LINE};color:${MUTED};`,
  a: `color:${INK};text-decoration:underline;`,
};

/**
 * The form builder's HTML (the Lexical converters of
 * @payloadcms/plugin-form-builder: p, h1–h6, ul/ol/li, blockquote, a) with the
 * frame's look written onto each tag – mail clients drop <style> blocks, so
 * it has to be inline. A style the editor set (a heading's alignment) is kept
 * after ours.
 */
export function styleMessage(html: string): string {
  return html.replace(/<(p|h[1-4]|ul|ol|li|blockquote|a)(\s[^>]*)?>/gi, (_m, tag: string, attrs = '') => {
    const css = STYLE[tag.toLowerCase()];
    const own = /\sstyle="([^"]*)"/i.exec(attrs);
    const rest = attrs.replace(/\sstyle="[^"]*"/i, '');
    return `<${tag} style="${css}${own ? own[1] : ''}"${rest}>`;
  });
}

const imageHtml = (image: EventEmailImage): string => {
  const src = escapeHtml(image.url);
  const alt = escapeHtml(image.alt);
  if (image.kind === 'logo') {
    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 18px;">
                          <tr>
                            <td align="center" bgcolor="#ffffff" style="background-color:#ffffff;border:1px solid ${LINE};padding:24px 16px;">
                              <img src="${src}" width="200" alt="${alt}" style="display:block;border:0;width:200px;max-width:100%;height:auto;" />
                            </td>
                          </tr>
                        </table>`;
  }
  // At the card's full width a poster, or a square photo, would fill the
  // screen: those are shown smaller, centred.
  const full = image.kind === 'photo' && (image.ratio ?? 0.66) < 0.9;
  const width = full ? 474 : image.kind === 'poster' ? 240 : 300;
  const img = `<img src="${src}" width="${width}" alt="${alt}" style="display:block;border:0;width:100%;max-width:${width}px;height:auto;margin:0 auto;" />`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 18px;">
                          <tr><td align="center">${img}</td></tr>
                        </table>`;
};

export function buildEventEmail(input: EventEmailInput): BuiltEventEmail {
  const { lang, siteOrigin, contactEmail, event, cancelUrl, image } = input;
  const c = COPY[lang];
  const kind: Kind = event.responseBy ? 'select' : 'signup';
  const name = (input.firstName ?? '').trim();
  const logoUrl = `${siteOrigin}/images/email-logo-wordmark.png`;
  const ctaUrl = event.slug ? `${siteOrigin}/events/${encodeURIComponent(event.slug)}` : `${siteOrigin}/events`;
  const mail = escapeHtml(contactEmail);
  const mailLink = `<a href="mailto:${mail}" style="color:${MUTED};text-decoration:underline;">${mail}</a>`;

  const own = input.message && messageText(input.message.html) ? input.message : null;
  const subject = own?.subject?.trim() || c.subject[kind](event.name);
  const when = event.date ? evenDate(event.date, lang) : '';
  const meta = [when, known(event.time), known(event.location)].filter(Boolean).join(' · ');
  const next = c.next[kind](event.responseBy ? longDay(event.responseBy, lang) : '');

  const bodyHtml = own
    ? styleMessage(own.html)
    : `<h1 class="tt-h1" style="${STYLE.h1}">${escapeHtml(c.heading[kind])}</h1>
                  <p style="${STYLE.p}">${escapeHtml(c.hi(name))}</p>
                  <p style="${STYLE.p}">${escapeHtml(c.intro[kind])}</p>
                  <p style="${STYLE.p}">${escapeHtml(next)}</p>
                  <p style="${STYLE.p}">${escapeHtml(c.questions)}</p>
                  <p style="margin:0;font-size:16px;line-height:1.7;">${escapeHtml(c.signoff)}<br /><strong style="font-weight:600;">${escapeHtml(c.team)}</strong></p>`;
  const bodyText = own
    ? messageText(own.html)
    : [c.heading[kind], c.hi(name), c.intro[kind], next, c.questions, `${c.signoff}\n${c.team}`].join('\n\n');

  const text = [
    bodyText,
    '–',
    `${c.eventLabel}: ${event.title}${meta ? ` (${meta})` : ''}`,
    `${c.cta}: ${ctaUrl}`,
    ...(cancelUrl ? [`${c.cancelLead} ${c.cancelLink}: ${cancelUrl}${c.cancelAfter}`, c.shortNotice] : []),
    '–',
    c.footer[kind](contactEmail),
  ].join('\n\n');

  const cancelPart = cancelUrl
    ? `<tr>
                      <td style="padding:20px 22px 22px;border-top:1px solid ${LINE};font-family:${FONT_BODY};color:${INK};">
                        <p style="margin:0;font-size:15px;line-height:1.65;"><strong style="font-weight:600;">${escapeHtml(c.cancelLead)}</strong> <a href="${escapeHtml(cancelUrl)}" style="color:${INK};text-decoration:underline;">${escapeHtml(c.cancelLink)}</a>${escapeHtml(c.cancelAfter)}</p>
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
                <td class="tt-pad" style="padding:36px 40px 0;font-family:${FONT_BODY};font-size:16px;line-height:1.7;color:${INK};">
                  <p style="margin:0 0 6px;font-family:${FONT_MONO};font-size:12px;line-height:1.6;letter-spacing:1.5px;text-transform:uppercase;color:${MUTED};">${escapeHtml(event.name)}</p>
                  ${bodyHtml}
                </td>
              </tr>
              <tr>
                <td class="tt-pad" style="padding:28px 40px 36px;">
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#fafafa;border:1px solid ${LINE};">
                    <tr>
                      <td style="padding:22px;font-family:${FONT_BODY};color:${INK};">
                        <p style="margin:0 0 14px;font-family:${FONT_MONO};font-size:12px;letter-spacing:1.5px;text-transform:uppercase;color:${MUTED};">${escapeHtml(c.eventLabel)}</p>
                        ${image ? imageHtml(image) : ''}
                        <strong style="display:block;font-size:17px;line-height:1.45;font-weight:600;">${escapeHtml(event.title)}</strong>
                        ${meta ? `<span style="display:block;margin-top:6px;font-family:${FONT_MONO};font-size:12px;line-height:1.6;color:${MUTED};">${escapeHtml(meta)}</span>` : ''}
                        <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:20px;">
                          <tr>
                            <td align="center" bgcolor="${INK}" style="background-color:${INK};">
                              <a href="${escapeHtml(ctaUrl)}"
                                style="display:inline-block;padding:12px 24px;font-family:${FONT_MONO};font-size:14px;font-weight:600;letter-spacing:0.5px;color:#ffffff;text-decoration:none;">${escapeHtml(c.cta)} →</a>
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>
                    ${cancelPart}
                  </table>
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
