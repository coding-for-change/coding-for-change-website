import path from 'path';
import { fileURLToPath } from 'url';
import { buildConfig, type Field } from 'payload';
import { postgresAdapter } from '@payloadcms/db-postgres';
import { lexicalEditor } from '@payloadcms/richtext-lexical';
import sharp from 'sharp';
import { formBuilderPlugin } from '@payloadcms/plugin-form-builder';
import { mcpPlugin } from '@payloadcms/plugin-mcp';
import { resendAdapter } from '@payloadcms/email-resend';
import { Team } from './collections/Team';
import { TeamGroups } from './collections/TeamGroups';
import { Projects } from './collections/Projects';
import { Events } from './collections/Events';
import { FAQ } from './collections/FAQ';
import { Sponsors } from './collections/Sponsors';
import { SponsorTiers } from './collections/SponsorTiers';
import { Companies } from './collections/Companies';
import { Media } from './collections/Media';
import { Users } from './collections/Users';
import { BlogPost } from './collections/BlogPost';
import { WaitlistSignups } from './collections/WaitlistSignups';
import { AnalyticsEvents } from './collections/AnalyticsEvents';
import { ConsentRecords } from './collections/ConsentRecords';
import { ApplicantFiles } from './collections/ApplicantFiles';
import { ShareLinks } from './collections/ShareLinks';
import { ShareAccessLog } from './collections/ShareAccessLog';
import { attributionField } from './fields/attribution';
import { reviewFields } from './fields/review';
import { recordSubmission, submissionRecordFields } from './fields/submissionRecord';
import { submissionSourceField } from './fields/submissionSource';
import { hostDecisionsField } from './fields/hostDecisions';
import { submissionsExport } from './endpoints/submissionsExport';
import { shareEndpoints } from './endpoints/share';
import { manageEndpoints } from './endpoints/manage';
import { memberEndpoints } from './endpoints/members';
import { withdrawalEndpoints } from './endpoints/withdrawals';
import { todoEndpoints } from './endpoints/todos';
import { hostMarkEndpoints } from './endpoints/hostMarks';
import { mailingEndpoints } from './endpoints/mailing';
import { mediaUploadEndpoints } from './endpoints/mediaUpload';
import { applicantFileLinkEndpoints } from './endpoints/applicantFileLink';
import { mediaUploadTool, rememberMcpKey } from './lib/mcp';
import { adminTools } from './lib/mcpAdmin';
import {
  CheckboxGroupBlock,
  SubformBlock,
  UploadBlock,
  submissionFilesField,
} from './lib/formBlocks';
import { purgeOrphanApplicantFiles } from './lib/purgeApplicantFiles';
import { deleteSubmissionFiles, purgeTechTourRegistrations } from './lib/retention';
import { rejectHoneypot } from './lib/honeypot';
import { analyticsExportEndpoints } from './endpoints/analyticsExport';
import { analyticsApplications } from './endpoints/analyticsApplications';
import { stageEndpoints } from './endpoints/stages';
import { stageTables } from './lib/stages';
import { analyticsFlow } from './endpoints/analyticsFlow';
import { analyticsSummary } from './endpoints/analyticsSummary';
import { purgeAnalyticsEvents } from './lib/purgeAnalytics';
import { SiteConfig } from './globals/SiteConfig';
import { Membership } from './globals/Membership';
import { Legal } from './globals/Legal';
import { Partner } from './globals/Partner';
import { About } from './globals/About';
import { Homepage } from './globals/Homepage';
import { TechTour } from './globals/TechTour';
import { Onboarding } from './globals/Onboarding';
import { onboardingEndpoints } from './endpoints/onboarding';
import { onboardingMemberEndpoints } from './endpoints/onboardingMember';
import { onboardingDocumentEndpoints } from './endpoints/onboardingDocuments';
import { checkOnboardingAnswers, requireLoginForForm, syncOnboardingSubmission } from './lib/onboarding/sync';
import { onboardingTables } from './lib/onboarding/tables';
import { requiresLoginField, submittedByField } from './fields/submittedBy';
import { brandApplicationEmails } from './lib/applicationEmail';
import { manageTables } from './lib/manage/tables';
import { memberTables } from './lib/members';
import { mailingTables } from './lib/mailing/tables';
import { hostTables } from './lib/share/tables';
import { keepMailsOfDuplicates } from './lib/mailing/store';
import { adminNavPlugin } from './lib/adminNav';
import { googleAuthEndpoints } from './endpoints/googleAuth';
import { adminOnlyAccess, fieldIsEditor, isAdmin, isEditor } from './access/roles';

const dirname = path.dirname(fileURLToPath(import.meta.url));

/** Keep the applicant's answers as sent: only the review fields are editable. */
const readOnlyInAdmin = (field: Field): Field =>
  'name' in field && (field.name === 'form' || field.name === 'submissionData')
    ? ({ ...field, admin: { ...(field.admin ?? {}), readOnly: true } } as Field)
    : field;

/** The same field with whatever `admin.width` it carried taken off. */
const fullWidth = (field: Field): Field => {
  if (!('admin' in field) || !field.admin) return field;
  const { width: _column, ...admin } = field.admin as { width?: string };
  return { ...field, admin } as Field;
};

/**
 * Take "Field Width (percentage)" back out of the form builder.
 *
 * It ships with the plugin's stock question blocks, but the site lays forms
 * out itself (`components/forms/CmsForm.tsx`) and has never read the value —
 * so it is a box that asks an editor to make a decision the page then ignores.
 * Our own blocks (lib/formBlocks.ts) do not offer it either.
 *
 * A row left holding a single question setting would keep that setting in a
 * half-width column, so it is unwrapped back to full width; a row left empty
 * goes altogether.
 */
const withoutWidthSetting = (fields: Field[]): Field[] =>
  fields
    .filter((field) => !('name' in field && field.name === 'width'))
    .map((field) => {
      if (field.type !== 'row') return field;
      const kept = withoutWidthSetting(field.fields);
      return kept.length === 1 ? fullWidth(kept[0]) : ({ ...field, fields: kept } as Field);
    })
    .filter((field) => field.type !== 'row' || field.fields.length > 0);

/**
 * The plugin shows a form's notification emails (recipients, reply-to) to
 * anyone logged in; with members signed in on the public site that has to be
 * editors and admins.
 */
const emailsForEditors = (field: Field): Field =>
  'name' in field && field.name === 'emails'
    ? ({ ...field, access: { ...('access' in field ? field.access : {}), read: fieldIsEditor } } as Field)
    : field;

/** `withoutWidthSetting` applied to every question block of a form. */
const questionsWithoutWidth = (field: Field): Field =>
  field.type === 'blocks' && field.name === 'fields'
    ? ({
        ...field,
        blocks: field.blocks.map((block) => ({
          ...block,
          fields: withoutWidthSetting(block.fields),
        })),
      } as Field)
    : field;

export default buildConfig({
  // Image processing for the Media collection (WebP conversion + renditions,
  // see collections/Media.ts). Payload only resizes when sharp is handed in.
  sharp,
  editor: lexicalEditor(),
  collections: [Users, Team, TeamGroups, Projects, Events, FAQ, Sponsors, SponsorTiers, Companies, Media, BlogPost, WaitlistSignups, AnalyticsEvents, ConsentRecords, ApplicantFiles, ShareLinks, ShareAccessLog],
  globals: [SiteConfig, Membership, Legal, Partner, About, Homepage, TechTour, Onboarding],
  // Admin-only analytics reporting: JSON aggregates for the /admin/analytics
  // dashboard, plus CSV exports (campaign funnel, raw events, signups) and
  // the bulk "email the waitlist" sender (individual mails via Resend).
  // The host share links (/api/share/:token…) are public, guarded by their
  // token and an emailed sign-in code – see endpoints/share.ts. So is a
  // TechTour registrant's own link (/api/techtour/manage), guarded by its
  // token alone – see endpoints/manage.ts. So are the one-time image upload
  // links (/api/media-upload/:token) the MCP tool hands out – see
  // endpoints/mediaUpload.ts – and the CV download links of
  // endpoints/applicantFileLink.ts.
  // Google sign-in (/api/auth/google…) – see endpoints/googleAuth.ts. The
  // board's onboarding dashboard (/api/onboarding/admin/…, admins only) – see
  // endpoints/onboarding.ts. The member's own page (/api/onboarding/me…,
  // /api/onboarding/photo, any signed-in account, always their own) – see
  // endpoints/onboardingMember.ts.
  endpoints: [...googleAuthEndpoints, ...onboardingEndpoints, ...onboardingMemberEndpoints, ...onboardingDocumentEndpoints, analyticsSummary, analyticsFlow, analyticsApplications, ...analyticsExportEndpoints, submissionsExport, ...shareEndpoints, ...manageEndpoints, ...memberEndpoints, ...withdrawalEndpoints, ...todoEndpoints, ...hostMarkEndpoints, ...mailingEndpoints, ...mediaUploadEndpoints, ...applicantFileLinkEndpoints, ...stageEndpoints],
  localization: {
    locales: [
      { label: 'English', code: 'en' },
      { label: 'Deutsch', code: 'de' },
    ],
    defaultLocale: 'en',
    fallback: true,
  },
  secret: process.env.PAYLOAD_SECRET || 'CHANGE-ME',
  // Resend transactional email. Only wired up when a key is present, so local
  // dev still boots without one (Payload logs emails to the console instead).
  email: process.env.RESEND_API_KEY
    ? resendAdapter({
        apiKey: process.env.RESEND_API_KEY,
        defaultFromAddress:
          process.env.EMAIL_FROM || 'noreply@codingforchange.com',
        defaultFromName: process.env.EMAIL_FROM_NAME || 'Coding for Change',
      })
    : undefined,
  plugins: [
    // Contact (and any future) forms are defined in the admin panel and stored
    // in the `forms` / `form-submissions` collections. The inner site fetches
    // the schema and POSTs submissions to /api/form-submissions.
    formBuilderPlugin({
      fields: {
        text: true,
        textarea: true,
        email: true,
        number: true,
        select: true,
        checkbox: true,
        message: true,
        // Our own blocks (see lib/formBlocks.ts): a private PDF upload for
        // CVs, a multi-select checkbox group, and a "linked form" checkbox
        // that reveals another form's questions inline.
        // Not under the key `upload`: since 3.90 the plugin has its own upload
        // block there and silently replaces whatever object we pass with it.
        // The block's slug stays `upload`, so stored forms are unchanged.
        upload: false,
        cfcUpload: UploadBlock,
        checkboxGroup: CheckboxGroupBlock,
        subform: SubformBlock,
        // Not needed for our forms — keep the builder UI focused.
        country: false,
        state: false,
        date: false,
        payment: false,
      },
      // The applicant's confirmation for the membership application and the
      // TechTour gets a branded template (lib/applicationEmail.ts); all other
      // mails pass through.
      beforeEmail: brandApplicationEmails,
      // Fallback recipient when a form doesn't define its own emails.
      defaultToEmail:
        process.env.CONTACT_TO_EMAIL || 'info@codingforchange.com',
      // Every setting the admin offers has to be one the site honours.
      // Two of the plugin's defaults are not: the per-question width (see
      // `withoutWidthSetting`), and "redirect to a page after submit" —
      // CmsForm always shows the confirmation message, so picking Redirect
      // leaves a form that appears to do nothing once it is sent.
      // Editors keep the form definitions; reading them stays public, the
      // site renders its forms from them.
      formOverrides: {
        access: { read: () => true, create: isEditor, update: isEditor, delete: isEditor },
        fields: ({ defaultFields }) =>
          defaultFields
            .filter(
              (field) =>
                !(
                  'name' in field &&
                  (field.name === 'confirmationType' || field.name === 'redirect')
                )
            )
            .map((field) => {
              // The confirmation message was only shown while confirmationType
              // was "message"; with the choice gone that condition would hide
              // it for good.
              if ('name' in field && field.name === 'confirmationMessage') {
                const { condition: _always, ...admin } = field.admin ?? {};
                return { ...field, admin } as Field;
              }
              return field;
            })
            .map(questionsWithoutWidth)
            .map(emailsForEditors)
            // The onboarding form: members only, answers tied to their account.
            .concat(requiresLoginField),
      },
      // Submissions get: the reviewer's status + notes (sidebar), the answers
      // (read-only in the admin — what the applicant sent stays as sent), the
      // documents (CV) uploaded to `applicant-files`, what the submission
      // records about itself on arrival (language, the wording of the ticked
      // boxes, the keys of the picked options – fields/submissionRecord.ts),
      // which version of the form it came through (the /join/speedrun short
      // application – fields/submissionSource.ts),
      // and the campaign / traffic-source attribution (same shared field as
      // WaitlistSignups) so conversions can be attributed to the poster or
      // link a visitor came from. A submission whose hidden spam-trap box is
      // filled is refused (lib/honeypot.ts); a deleted one takes its CV with
      // it (lib/retention.ts).
      formSubmissionOverrides: {
        fields: ({ defaultFields }) => [
          ...reviewFields,
          ...defaultFields.map(readOnlyInAdmin),
          submissionFilesField,
          ...submissionRecordFields,
          submissionSourceField,
          hostDecisionsField,
          attributionField,
          // The signed-in account it came from (fields/submittedBy.ts).
          submittedByField,
        ],
        // A form with "Requires sign-in" takes members only, and the
        // onboarding form's answers go to the member's account and profile
        // (lib/onboarding/sync.ts).
        hooks: {
          beforeOperation: [rejectHoneypot, requireLoginForForm],
          beforeChange: [recordSubmission, checkOnboardingAnswers],
          afterChange: [syncOnboardingSubmission],
          // A mail sent to someone who applied twice stays recorded when the duplicate goes (lib/mailing/store.ts).
          beforeDelete: [keepMailsOfDuplicates('submission')],
          afterDelete: [deleteSubmissionFiles],
        },
        // Anyone may send a form (the plugin's `create`); only admins read,
        // review or delete what came in. The plugin forbids updates; admins
        // need them for the review fields.
        access: {
          read: isAdmin,
          update: isAdmin,
          delete: isAdmin,
        },
        admin: {
          defaultColumns: ['form', 'reviewStatus', 'reviewScore', 'createdAt'],
          description:
            'Someone withdrew their consent or asked to be deleted? Delete their submission – its CV is deleted with it. TechTour registrations are also deleted automatically on the day set under TechTour Page → "Delete registrations on".',
          components: {
            // "Download as Excel" — one .xlsx per form (see endpoints/submissionsExport.ts).
            beforeListTable: ['/components/submissions/ExportSubmissions#ExportSubmissions'],
          },
        },
      },
    }),
    // Model Context Protocol server at /api/mcp. Content, applicant data and the
    // admin tools are exposed here, but every request still needs a Bearer API key (managed in the
    // admin "MCP API Keys" collection) whose per-capability access can be
    // narrowed there. Declared after formBuilderPlugin so it can see the
    // forms / form-submissions collections.
    mcpPlugin({
      collections: {
        team: { enabled: true },
        projects: { enabled: true },
        events: { enabled: true },
        faq: { enabled: true },
        sponsors: { enabled: true },
        'sponsor-tiers': { enabled: true },
        companies: { enabled: true },
        media: { enabled: true },
        'blog-posts': { enabled: true },
        forms: { enabled: true },
        'form-submissions': { enabled: true },
        'team-groups': { enabled: true },
        'waitlist-signups': { enabled: true },
        'share-links': { enabled: true },
        // Read-only: a CV comes in with its form and goes with its submission
        // (lib/retention.ts); its content comes through
        // createApplicantFileDownloadUrl. Consent records and the share access
        // log are evidence, analytics events are raw data with their own
        // retention – nothing to write by hand.
        'applicant-files': { enabled: { find: true } },
        'consent-records': { enabled: { find: true } },
        'share-access-log': { enabled: { find: true } },
        'analytics-events': { enabled: { find: true } },
        // Not here on purpose: users and the MCP API keys themselves – a key
        // that could make admins or keys could widen its own rights.
      },
      globals: {
        'site-config': { enabled: true },
        membership: { enabled: true },
        legal: { enabled: true },
        partner: { enabled: true },
        about: { enabled: true },
        homepage: { enabled: true },
        'tech-tour': { enabled: true },
      },
      // MCP arguments can't carry files, so images come in through a one-time
      // upload link instead (lib/mcp.ts, lib/mediaUpload.ts). The tool needs
      // the calling key, which the plugin only passes to its own tools –
      // rememberMcpKey keeps it per request; the Bearer-key check is unchanged.
      // adminTools (lib/mcpAdmin.ts) run the admin endpoints – mailing, review
      // stages, TechTour marks, analytics – as the key's user, plus CV links.
      mcp: { tools: [mediaUploadTool, ...adminTools] },
      overrideAuth: rememberMcpKey,
      // A key acts with its user's rights, so making or reading keys is for
      // admins only (the plugin leaves the collection open to any login).
      overrideApiKeyCollection: (collection) => ({ ...collection, access: { ...collection.access, ...adminOnlyAccess } }),
    }),
    // Last, so it also reaches the collections the two plugins above add:
    // every collection and global gets the sidebar section it sits in as
    // its admin group, in the sidebar's order (lib/adminNav.ts).
    adminNavPlugin,
  ],
  db: postgresAdapter({
    // push:true is Drizzle's schema-push — dev convenience only.
    // In production NODE_ENV is 'production' (set by next build), so this is false
    // and the Dockerfile runs `payload migrate` instead before starting.
    push: process.env.NODE_ENV !== 'production',
    // The /techtour/manage tables, the member mark, the mailing tool and the
    // host ratings and waitlist – plain tables beside the collections, so
    // that no existing table gets a column (lib/manage/tables.ts,
    // lib/members.ts, lib/mailing/tables.ts, lib/share/tables.ts).
    // The onboarding's to-do ticks and DocuSeal documents too (lib/onboarding/tables.ts).
    afterSchemaInit: [manageTables, memberTables, mailingTables, hostTables, stageTables, onboardingTables],
    pool: {
      connectionString:
        process.env.DATABASE_URL ||
        'postgresql://payload:payload@localhost:5432/payload',
    },
  }),
  admin: {
    user: 'users',
    meta: {
      titleSuffix: '— Coding for Change CMS',
    },
    // Custom component paths ('/components/…') resolve against src/, not cwd.
    importMap: {
      baseDir: dirname,
    },
    components: {
      views: {
        // First-party analytics dashboard (charts over analytics-events).
        // The view guards auth itself — root custom views are public by default.
        analyticsDashboard: {
          Component:
            '/components/analytics/AnalyticsDashboardView#AnalyticsDashboardView',
          path: '/analytics',
          exact: true,
        },
        // Going through applications and registrations one by one: answers,
        // CV, score, decision, notes (components/review/). One component, two
        // views: the club's forms here, the TechTour and the events' own
        // forms at /event-applications – it tells them apart by the path
        // (components/review/scope.ts). Guards auth itself, like the dashboard.
        reviewWorkspace: {
          Component: '/components/review/ReviewView#ReviewView',
          path: '/review',
          exact: true,
        },
        eventApplications: {
          Component: '/components/review/ReviewView#ReviewView',
          path: '/event-applications',
          exact: true,
        },
        // Writing to the people in the CMS – applications first – in groups,
        // with history (components/mailing/, lib/mailing/). Guards auth itself.
        mailing: {
          Component: '/components/mailing/MailingView#MailingView',
          path: '/mailing',
          exact: true,
        },
        // New members from "admitted" to done: creating their accounts with
        // the Google CSV and password sheets, then their progress, the board's
        // to-dos and their public profile (components/onboarding/). Guards
        // auth itself.
        onboarding: {
          Component: '/components/onboarding/OnboardingView#OnboardingView',
          path: '/onboarding',
          exact: true,
        },
      },
      // "Sign in with Google" above the password form, shown only when Google
      // sign-in is configured (components/auth/GoogleLoginButton.tsx).
      beforeLogin: ['/components/auth/GoogleLoginButton#GoogleLoginButton'],
      // The sidebar, with the views above inside its sections and an icon
      // per entry – sections and order in lib/adminNav.ts.
      Nav: '/components/nav/Nav#Nav',
    },
  },
  // Enforce the analytics retention window (GDPR storage limitation): purge
  // old behavioural events once at startup, then daily while the server runs.
  // The same schedule deletes the TechTour registrations once their deletion
  // day has come (lib/retention.ts) and removes applicant uploads that never
  // made it onto a submission. Failures are logged, never fatal; the interval
  // is unref'd so it never holds a build/CLI process open.
  onInit: async (payload) => {
    const run = async () => {
      await purgeAnalyticsEvents(payload).catch((err) =>
        payload.logger.error(err, '[analytics] retention purge failed'),
      );
      await purgeTechTourRegistrations(payload).catch((err) =>
        payload.logger.error(err, '[retention] TechTour purge failed'),
      );
      await purgeOrphanApplicantFiles(payload).catch((err) =>
        payload.logger.error(err, '[applicant-files] orphan purge failed'),
      );
    };
    await run();
    const timer = setInterval(run, 24 * 60 * 60 * 1000);
    (timer as { unref?: () => void }).unref?.();
  },
  typescript: {
    outputFile: './src/payload-types.ts',
  },
});
