import type { BeforeEmail, FormattedEmail } from '@payloadcms/plugin-form-builder/types';
import type { ChoiceKeys } from '../fields/submissionRecord';
import { buildApplicationEmail } from './applicationEmailTemplate';
import { buildEventEmail, messageText, type EventEmailImage } from './eventEmailTemplate';
import { eventManageUrl } from './manage/eventCancel';
import { tokenOfNewRegistration } from './manage/store';
import { eveningOf, eventOfForm, type EventDoc } from './share/evening';
import { buildTechTourEmail, type TechTourEmailEvening } from './techtourEmailTemplate';

/** The membership application is the form titled "application" (as on /join/apply). */
const APPLICATION_FORM_TITLE = 'application';
/** The TechTour registration is the form titled "techtour" (as on /techtour/apply). */
const TECHTOUR_FORM_TITLE = 'techtour';

const SITE_ORIGIN = () =>
  (process.env.PUBLIC_SITE_ORIGIN || 'https://codingforchange.com').replace(/\/+$/, '');

/**
 * `beforeEmail` for the form-builder plugin: the mail that goes back to the
 * applicant ("to" is their own address, i.e. the form's `{{email}}` entry) is
 * replaced by a branded confirmation, in the language the form was sent in
 * (the site posts with `?locale=`) – applicationEmailTemplate.ts for the
 * membership application (with the speedrun's own timeline when it came
 * through /join/speedrun), techtourEmailTemplate.ts (with the evenings they
 * picked) for the TechTour. Both tell the person to just reply, so a reply
 * goes to the team when the admin's entry names no reply-to address.
 *
 * The form of an event (Events → Registration → Registration form, e.g. the
 * Manex AI evening) keeps its own words – the subject and message of its
 * email entry – in eventEmailTemplate.ts's frame, with a card of the event
 * and the person's own cancel link (`brandEventEmail`).
 *
 * Everything else passes through untouched: other forms, and any mail of these
 * forms addressed to someone else (e.g. a notification to the team). Whether
 * the confirmation goes out at all is still decided in the admin – delete the
 * form's email entry and nothing is sent.
 */
export const brandApplicationEmails: BeforeEmail = async (emails, args) => {
  const { data, req } = args;
  if (!emails.length) return emails;
  const formId = typeof data?.form === 'object' ? data.form?.id : data?.form;
  if (formId == null) return emails;

  const form = await req.payload
    .findByID({ collection: 'forms', id: formId, depth: 0, req })
    .catch(() => null);
  const kind = form?.title?.trim().toLowerCase();
  const branded = kind === APPLICATION_FORM_TITLE || kind === TECHTOUR_FORM_TITLE;

  const answers = new Map<string, string>(
    ((data?.submissionData ?? []) as { field: string; value: unknown }[]).map((kv) => [
      kv.field,
      String(kv.value ?? ''),
    ]),
  );
  const applicant = (answers.get('email') ?? '').trim().toLowerCase();
  if (!applicant) return emails;

  const lang = req.locale === 'de' ? 'de' : 'en';
  if (!branded) return brandEventEmail(emails, args, formId, applicant, answers.get('firstName'), lang);

  const contactEmail = process.env.CONTACT_TO_EMAIL || 'info@codingforchange.com';
  const common = { firstName: answers.get('firstName'), lang, siteOrigin: SITE_ORIGIN(), contactEmail } as const;
  const built =
    kind === TECHTOUR_FORM_TITLE
      ? buildTechTourEmail({ ...common, evenings: await pickedEvenings(req, formId, data?.choiceKeys, lang) })
      : buildApplicationEmail({ ...common, speedrun: data?.source === 'speedrun' });

  return emails.map((email) =>
    email.to.trim().toLowerCase() === applicant
      ? ({
          ...email,
          subject: built.subject,
          html: built.html,
          text: built.text,
          replyTo: email.replyTo?.trim() || contactEmail,
        } as FormattedEmail)
      : email,
  );
};

/** What the form builder puts in an email entry whose subject nobody filled in. */
const PLUGIN_DEFAULT_SUBJECT = 'You\u2019ve received a new message.';
const pluginDefault = (subject: string | undefined) =>
  !subject?.trim() || subject.trim().replace(/\u2019/g, "'") === PLUGIN_DEFAULT_SUBJECT.replace(/\u2019/g, "'");

/**
 * A registration through the form of an event: the mail to the person is put
 * into the event frame (lib/eventEmailTemplate.ts) – the form's own subject
 * and message (edited in the CMS, per event), then a card with the event's
 * picture, title, date, place and their own cancel link
 * (/events/manage?token=…) with the short-notice rule. Any other form, and
 * every other mail, passes through. When no token can be made the mail still
 * goes out, without the cancel part – a failure here must not stop it.
 */
async function brandEventEmail(
  emails: FormattedEmail[],
  args: Parameters<BeforeEmail>[1],
  formId: number | string,
  applicant: string,
  firstName: string | undefined,
  lang: 'en' | 'de',
): Promise<FormattedEmail[]> {
  const toApplicant = (email: FormattedEmail) => email.to.trim().toLowerCase() === applicant;
  const mine = emails.find(toApplicant);
  if (!mine) return emails;
  const { req } = args;
  const event = await eventOfForm(req.payload, formId, lang);
  if (!event) return emails;

  // The plugin calls `beforeEmail` from its afterChange hook: the new submission is `doc`.
  const id = Number((args as unknown as { doc?: { id?: unknown } }).doc?.id);
  const token = Number.isInteger(id)
    ? await tokenOfNewRegistration(req, id).catch((err: unknown) => {
        req.payload.logger.error({ err, msg: `[manage] no cancel link for registration ${id}` });
        return null;
      })
    : null;

  const message = messageText(mine.html) ? { subject: pluginDefault(mine.subject) ? null : mine.subject, html: mine.html } : null;
  // The frame speaks the message's language: a form without its own German
  // text sends the English one to German visitors too.
  const frameLang = message ? await mailLanguage(req, formId, lang) : lang;
  const contactEmail = process.env.CONTACT_TO_EMAIL || 'info@codingforchange.com';
  const date = event.startsAt ? new Date(event.startsAt) : null;
  const title = event.title?.trim() || '';
  const built = buildEventEmail({
    firstName,
    lang: frameLang,
    siteOrigin: SITE_ORIGIN(),
    contactEmail,
    event: {
      title,
      name: event.shortTitle?.trim() || title,
      date,
      time: date ? berlinTime.format(date) : null,
      location: event.location?.trim() || null,
      slug: event.slug ?? null,
      responseBy: event.responseBy ? new Date(event.responseBy) : null,
    },
    message,
    image: await eventImage(req.payload, event, title),
    cancelUrl: token ? eventManageUrl(SITE_ORIGIN(), token) : null,
  });
  return emails.map((email) =>
    toApplicant(email)
      ? ({
          ...email,
          subject: built.subject,
          html: built.html,
          text: built.text,
          replyTo: email.replyTo?.trim() || contactEmail,
        } as FormattedEmail)
      : email,
  );
}

/**
 * The event's picture for the mail: the logo small (its thumbnail rendition),
 * a photo or poster at the card's width (the card rendition), as an absolute
 * address on our own site. Without a picture, or one we cannot read: none.
 */
async function eventImage(
  payload: Parameters<BeforeEmail>[1]['req']['payload'],
  event: EventDoc,
  title: string,
): Promise<EventEmailImage | null> {
  const id = typeof event.image === 'object' && event.image ? event.image.id : event.image;
  if (id == null) return null;
  const media = (await payload
    .findByID({ collection: 'media', id, depth: 0, overrideAccess: true })
    .catch(() => null)) as {
    url?: string | null;
    alt?: string | null;
    width?: number | null;
    height?: number | null;
    sizes?: Record<string, { url?: string | null; width?: number | null; height?: number | null } | undefined>;
  } | null;
  const kind = event.imageKind === 'logo' ? 'logo' : event.imageKind === 'poster' ? 'poster' : 'photo';
  const size = media?.sizes?.[kind === 'logo' ? 'thumbnail' : 'card'];
  const shown = size?.url ? size : media;
  if (!shown?.url) return null;
  return {
    url: new URL(shown.url, `${SITE_ORIGIN()}/`).toString(),
    kind,
    alt: media?.alt?.trim() || title,
    ratio: shown.width && shown.height ? shown.height / shown.width : null,
  };
}

/** Whether a rich-text value (Lexical JSON) holds any words. */
const hasText = (node: unknown): boolean => {
  if (!node || typeof node !== 'object') return false;
  const n = node as { text?: unknown; root?: unknown; children?: unknown };
  if (typeof n.text === 'string' && n.text.trim()) return true;
  return [n.root, ...(Array.isArray(n.children) ? n.children : [])].some(hasText);
};

/**
 * The language of the form's message to the registrant: German only when
 * the form has its own German text for the mail to `{{email}}` – otherwise
 * the form builder sends the English one, and the frame follows it, so a mail
 * is never half English, half German. The message decides, not the subject:
 * an empty German subject still holds the plugin's default. Without `req`: a
 * read with a `locale` writes it onto the request.
 */
async function mailLanguage(
  req: Parameters<BeforeEmail>[1]['req'],
  formId: number | string,
  lang: 'en' | 'de',
): Promise<'en' | 'de'> {
  if (lang === 'en') return 'en';
  const form = (await req.payload
    .findByID({ collection: 'forms', id: formId, depth: 0, locale: 'de', fallbackLocale: false, overrideAccess: true })
    .catch(() => null)) as { emails?: { emailTo?: string | null; message?: unknown }[] | null } | null;
  const mail = (form?.emails ?? []).find((e) => /\{\{\s*email\s*\}\}/.test(e.emailTo ?? ''));
  return hasText(mail?.message) ? 'de' : 'en';
}

const berlinTime = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit' });

/**
 * The evenings a TechTour registration picked, in date order: the option keys
 * the submission recorded on arrival (`choiceKeys`, fields/submissionRecord.ts
 * – its beforeChange hook has run by now), matched to the TechTour page the
 * way the host share links match them. Keys of any other multi-select find no
 * evening and drop out.
 */
async function pickedEvenings(
  req: Parameters<BeforeEmail>[1]['req'],
  formId: number | string,
  choiceKeys: ChoiceKeys | null | undefined,
  lang: 'en' | 'de',
): Promise<TechTourEmailEvening[]> {
  const evenings: TechTourEmailEvening[] = [];
  // One after the other: a local-API read with `locale` writes it onto `req`,
  // and eveningOf reads the form in English and the page in `lang`.
  for (const key of Object.values(choiceKeys ?? {}).flat()) {
    const evening = await eveningOf(req.payload, formId, key, req, lang).catch(() => null);
    if (evening) evenings.push(evening);
  }
  return evenings.sort((a, b) => (a.date?.getTime() ?? Infinity) - (b.date?.getTime() ?? Infinity));
}
