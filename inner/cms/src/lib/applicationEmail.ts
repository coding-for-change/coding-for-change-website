import type { BeforeEmail, FormattedEmail } from '@payloadcms/plugin-form-builder/types';
import type { ChoiceKeys } from '../fields/submissionRecord';
import { buildApplicationEmail } from './applicationEmailTemplate';
import { buildEventEmail } from './eventEmailTemplate';
import { eventManageUrl } from './manage/eventCancel';
import { tokenOfNewRegistration } from './manage/store';
import { eveningOf, eventOfForm } from './share/evening';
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
 * Manex AI evening) gets eventEmailTemplate.ts: the event, what happens next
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

/**
 * A registration through the form of an event: the mail to the person becomes
 * the branded event confirmation (lib/eventEmailTemplate.ts) – the event, what
 * happens next, and their own cancel link (/events/manage?token=…) with the
 * short-notice rule. Any other form, and every other mail, passes through.
 * When no token can be made the mail still goes out, without the cancel part
 * – a failure here must not stop the confirmation.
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
  if (!emails.some(toApplicant)) return emails;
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

  const contactEmail = process.env.CONTACT_TO_EMAIL || 'info@codingforchange.com';
  const date = event.startsAt ? new Date(event.startsAt) : null;
  const title = event.title?.trim() || '';
  const built = buildEventEmail({
    firstName,
    lang,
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
