/** Payload CMS media object (populated upload field) */
/** The WebP renditions made on upload (cms collections/Media.ts), by width. */
export type MediaSize = 'thumbnail' | 'card' | 'large';

export interface CmsMediaRendition {
    url?: string | null;
    width?: number | null;
    height?: number | null;
    mimeType?: string | null;
    filesize?: number | null;
    filename?: string | null;
}

export interface CmsMedia {
    id: number;
    url: string;
    alt: string;
    filename: string;
    mimeType: string;
    filesize: number;
    width?: number;
    height?: number;
    /**
     * Renditions made on upload. A size the original was too small for, or a
     * file sharp does not touch (SVG, video, anything uploaded before the
     * pipeline existed), has no url — `mediaUrl()` falls back to the original.
     */
    sizes?: Partial<Record<MediaSize, CmsMediaRendition | null>> | null;
    focalX?: number | null;
    focalY?: number | null;
}

/** GET /api/team-groups — teams shown as sections on the Team page. */
export interface CmsTeamGroup {
    id: number;
    name: string;
    /** A department (who looks after what) or a project team (who builds what, one per NGO). */
    kind?: 'department' | 'project' | null;
    logo?: CmsMedia | null;
    order: number;
}

/** GET /api/team */
export interface CmsTeamMember {
    id: number;
    name: string;
    role: string;
    category?: 'member' | 'adviser';
    image?: CmsMedia | null;
    bio: string;
    links?: { label: string; url: string; id?: string }[];
    // Companies this person worked at (populated at depth >= 2). Logos shown
    // on hover. May be IDs if fetched at insufficient depth.
    companies?: (CmsCompany | number)[] | null;
    // Team assignments (populated at depth >= 1). When any member has these,
    // the Team page groups people by team; `role` overrides the main role for
    // that team (falls back to `role` when blank).
    teamMemberships?: {
        team?: CmsTeamGroup | number | null;
        role?: string | null;
        id?: string;
    }[] | null;
}

/** GET /api/events */
/**
 * GET /api/events – one event of /events and its page /events/<slug>
 * (inner/cms/src/collections/Events.ts). Dates are ISO strings; whether it is
 * upcoming or past follows from them (lib/events.ts).
 */
export interface CmsEvent {
    id: number;
    slug: string;
    title: string;
    /** On /events instead of the title, at most 50 characters. */
    shortTitle?: string | null;
    type: 'company-evening' | 'talk' | 'hackathon' | 'community' | 'series';
    /** Shown after the type: "hosted by Manex AI", "Changemaker Chats". */
    context?: string | null;
    startsAt: string;
    endsAt?: string | null;
    /** Instead of the date while it is not fixed, e.g. "Spring 2027". */
    dateText?: string | null;
    /** Evenings of a series. */
    sessions?: number | null;
    location: string;
    audience: 'everyone' | 'students' | 'members';
    spots?: number | null;
    /** One line on /events; falls back to `description`. */
    summary?: string | null;
    /** The page's lead. */
    description: string;
    /** A mono line under the title, e.g. a speaker's background. */
    tagline?: string | null;
    format?: string | null;
    image?: CmsMedia | number | null;
    imageKind?: 'poster' | 'logo' | 'photo' | null;
    imageCaption?: string | null;
    about?: string | null;
    goodFit?: { text?: string | null; id?: string | null }[] | null;
    program?: { time: string; item?: string | null; id?: string | null }[] | null;
    recap?: boolean | null;
    customDesign?: boolean | null;
    customPage?: string | null;
    registrationMode: 'platform' | 'external';
    form?: CmsForm | number | null;
    provider?: 'luma' | 'google-forms' | 'other' | null;
    link?: { url?: string | null; label?: string | null } | null;
    opensAt?: string | null;
    deadline?: string | null;
    responseBy?: string | null;
    nextSteps?: { when?: string | null; text?: string | null; id?: string | null }[] | null;
    gallery?: { image: CmsMedia | number; caption?: string | null; id?: string | null }[] | null;
    logos?: (CmsMedia | number)[] | null;
    updatedAt?: string;
}

/** GET /api/projects */
export interface CmsProject {
    id: number;
    title: string;
    ngoPartner: string;
    description: string;
    /** The partner organisation's logo. */
    image?: CmsMedia | null;
    /** Bare interface screenshots for the overview tile (frames are drawn by the site). */
    screens?: { desktop?: CmsMedia | null; mobile?: CmsMedia | null } | null;
    technologies?: { name: string; id?: string }[];
    status: 'active' | 'completed' | 'recruiting';
    links?: { label: string; url: string; id?: string }[];
    // `slug` drives the /projects/<slug> detail page; `featured` marks the
    // flagship for a differentiated treatment on the projects list.
    slug?: string | null;
    featured?: boolean | null;
    // Who works on the project. Project-level, so a project can carry its team
    // without a case study — this is what the Team page reads.
    team?: CmsProjectTeamRow[] | null;
    // Case-study head.
    impactHeadline?: string | null;
    impact?: string | null;
    // Coverage of the project, shown at the top of the case study.
    press?: CmsPressItem[] | null;
    // Case-study body — freely-orderable content blocks, rendered in order.
    layout?: CmsCaseStudyBlock[] | null;
}

/** An article about a project. */
export interface CmsPressItem {
    id?: string;
    outlet: string;
    headline: string;
    url: string;
    date?: string | null;
    logo?: CmsMedia | null;
}

/** One person on a project, with the role they hold on it. */
export interface CmsProjectTeamRow {
    /** Populated at depth >= 1; may be an ID at insufficient depth. */
    member?: CmsTeamMember | number | null;
    /** Role on this project; falls back to the member's main role. */
    role?: string | null;
    id?: string | null;
}

/** A shared { image, caption } item used by gallery blocks. */
export interface CmsGalleryImage {
    image?: CmsMedia | null;
    caption?: string | null;
    id?: string | null;
}

export interface CmsTextBlock {
    blockType: 'text';
    id?: string | null;
    heading?: string | null;
    body: string;
}

export interface CmsQuoteBlock {
    blockType: 'quote';
    id?: string | null;
    text: string;
    author?: string | null;
    role?: string | null;
}

export interface CmsGalleryBlock {
    blockType: 'gallery';
    id?: string | null;
    heading?: string | null;
    /**
     * How the images are presented: `stage` stands product shots on a shared
     * tinted ground (the default — device mock-ups were the original use), while
     * `photos` lays photographs out in an edge-to-edge grid.
     */
    layout?: 'stage' | 'photos' | null;
    images?: CmsGalleryImage[] | null;
}

/** A product demo: a screen recording uploaded through the CMS. */
export interface CmsDemoBlock {
    blockType: 'demo';
    id?: string | null;
    heading?: string | null;
    video?: CmsMedia | null;
    /** Still frame shown before playback. */
    poster?: CmsMedia | null;
    caption?: string | null;
}

/** An ordered list of milestones. */
export interface CmsTimelineBlock {
    blockType: 'timeline';
    id?: string | null;
    heading?: string | null;
    points?: {
        /** Shown inside the circle; falls back to the point's position. */
        marker?: string | null;
        /** Small badge above the title (e.g. "March 2026" or "Week 2"). */
        timing?: string | null;
        title: string;
        subtitle?: string | null;
        /** Set 'current' on the phase the project is in — the frontend derives done/upcoming for the rest. */
        state?: 'done' | 'current' | 'upcoming' | null;
        /** Optional screenshot / mock-up shown with this step. */
        image?: CmsMedia | null;
        id?: string | null;
    }[] | null;
}

/** The teammates involved, with per-project roles. */
export interface CmsTeamBlock {
    blockType: 'team';
    id?: string | null;
    heading?: string | null;
    /** Empty means "show the project's own `team`". */
    members?: CmsProjectTeamRow[] | null;
}

export interface CmsFaqBlock {
    blockType: 'faq';
    id?: string | null;
    items?: { question: string; answer: string; id?: string | null }[] | null;
}

/** A block in a project's freely-orderable case-study `layout`. */
export type CmsCaseStudyBlock =
    | CmsTextBlock
    | CmsQuoteBlock
    | CmsGalleryBlock
    | CmsDemoBlock
    | CmsTimelineBlock
    | CmsTeamBlock
    | CmsFaqBlock;

/** GET /api/sponsor-tiers — CMS-managed sponsor tiers (Platinum, Gold, …). */
export interface CmsSponsorTier {
    id: number;
    label: string;
    order: number;
}

/** GET /api/sponsors */
export interface CmsSponsor {
    id: number;
    name: string;
    logo?: CmsMedia | null;
    url?: string;
    /** CMS-managed tier (populated at depth >= 1). */
    tierRef?: CmsSponsorTier | number | null;
    /** Deprecated fixed tier — fallback when `tierRef` isn't set. */
    tier?: 'platinum' | 'gold' | 'silver' | 'bronze' | 'partner' | null;
    description?: string;
}

/** GET /api/companies — companies our team members have worked at */
export interface CmsCompany {
    id: number;
    name: string;
    logo?: CmsMedia | null;
    url?: string;
}

/** GET /api/faq */
export interface CmsFaqItem {
    id: number;
    question: string;
    answer: string;
    category?: 'general' | 'membership' | 'projects' | 'technical';
}

/** GET /api/globals/site-config */
export interface CmsSiteConfig {
    clubName: string;
    tagline: string;
    description: string;
    email: string;
    socialLinks?: { platform: string; url: string; id?: string }[];
    copyrightText?: string;
    windowTitle?: string;
    bookingUrl?: string;
    teamHeroImage?: CmsMedia | null;
    /** Club headcount for the Team page — typed in, not counted off `team`. */
    memberCount?: string | null;
    stats?: { value: string; label: string; id?: string }[];
    /** Who the homepage speaks to (see `lib/homepageMode.ts`). Absent means partners. */
    homepageMode?: 'partners' | 'students' | null;
    /** "Events" is in the navigation and the footer (Site Configuration switch). */
    showEventsInNav?: boolean | null;
}

/** A node in a Payload lexical rich-text tree. */
export interface LexicalNode {
    type: string;
    version?: number;
    children?: LexicalNode[];
    // text node
    text?: string;
    format?: number | string;
    // heading node
    tag?: string;
    // link node
    fields?: { url?: string; newTab?: boolean; linkType?: string };
    // list node
    listType?: string;
    // upload node
    value?: { url?: string; alt?: string; mimeType?: string } | null;
    [key: string]: unknown;
}

/** Payload lexical rich-text field value. */
export interface LexicalRichText {
    root: LexicalNode;
}

/** Alias — same shape as LexicalRichText. */
export type LexicalDocument = LexicalRichText;

/** GET /api/globals/legal */
export interface CmsLegal {
    impressum: LexicalRichText;
    privacyPolicy: LexicalRichText;
}

/** GET /api/blog-posts?depth=2 */
export interface CmsBlogPost {
    id: number;
    title: string;
    slug: string;
    publishedAt: string;
    excerpt: string;
    featuredImage?: CmsMedia | null;
    tags?: { tag: string; id?: string }[];
    author?: CmsTeamMember | null;
    project?: CmsProject | null;
    content: LexicalDocument;
}

/** GET /api/globals/membership – the Join page's head and the applicants' contact address. */
export interface CmsMembership {
    title: string;
    description: string;
    contactEmail: string;
}

/** GET /api/globals/partner — the "Partner with us / For NGOs" page content. */
export interface CmsPartner {
    title?: string | null;
    intro?: string | null;
    heroImage?: CmsMedia | null;
    valueProps?: { title: string; description: string; id?: string }[] | null;
    process?: { title: string; description: string; id?: string }[] | null;
    commitment?: string | null;
    ctaHeading?: string | null;
    ctaText?: string | null;
    contactEmail?: string | null;
}

/** GET /api/globals/about — About page content (frontend falls back to i18n). */
export interface CmsAbout {
    kicker?: string | null;
    title?: string | null;
    lead?: string | null;
    story?: { text: string; id?: string }[] | null;
    valuesTitle?: string | null;
    values?: { title: string; text: string; id?: string }[] | null;
    teamTeaser?: string | null;
    teamCta?: string | null;
}

/** GET /api/globals/homepage — homepage section copy (falls back to i18n). */
/** Who is speaking – decides which page a quote appears on besides the homepage. */
export type TestimonialAudience = 'ngo' | 'company' | 'member';

export interface CmsTestimonial {
    quote: string;
    audience?: TestimonialAudience | null;
    name?: string | null;
    role?: string | null;
    organisation?: string | null;
    photo?: CmsMedia | number | null;
    id?: string;
}

export interface CmsHomepage {
    heroCtaPrimary?: string | null;
    heroCtaSecondary?: string | null;
    /** The photo behind the hero headline; the bundled one stands in while empty. */
    heroImage?: CmsMedia | number | null;
    aboutOneLiner?: string | null;
    aboutPitch?: string | null;
    steps?: {
        title: string;
        text: string;
        /** Small badge above the title (e.g. "Week 0", "≈ 2 weeks in"). */
        timing?: string | null;
        /** Optional button on this step; href defaults to the page's booking section. */
        ctaLabel?: string | null;
        ctaHref?: string | null;
        id?: string;
    }[] | null;
    processKicker?: string | null;
    processHeading?: string | null;
    processIntro?: string | null;
    projectsSubtitle?: string | null;
    projectsTitle?: string | null;
    projectsIntro?: string | null;
    /** Head of the /qa page. */
    qaSubtitle?: string | null;
    qaTitle?: string | null;
    qaIntro?: string | null;
    /** The homepage's "voices" section; hidden on the live site while empty. */
    testimonials?: CmsTestimonial[] | null;
    /** Student-mode copy (homepage audience = students); each falls back to i18n. */
    studentHeroTitle?: string | null;
    studentHeroLead?: string | null;
    studentHeroCtaPrimary?: string | null;
    studentHeroCtaSecondary?: string | null;
    studentWhyHeading?: string | null;
    studentWhyIntro?: string | null;
    studentProjectsTitle?: string | null;
    studentProjectsIntro?: string | null;
    ctaHeading?: string | null;
    ctaText?: string | null;
    ctaJoin?: string | null;
    ctaContact?: string | null;
}

export type CmsFormField =
    | {
          blockType: 'text';
          name: string;
          label?: string | null;
          required?: boolean | null;
          defaultValue?: string | null;
          width?: number | null;
      }
    | {
          blockType: 'textarea';
          name: string;
          label?: string | null;
          required?: boolean | null;
          defaultValue?: string | null;
          width?: number | null;
      }
    | {
          blockType: 'email';
          name: string;
          label?: string | null;
          required?: boolean | null;
          width?: number | null;
      }
    | {
          blockType: 'number';
          name: string;
          label?: string | null;
          required?: boolean | null;
          defaultValue?: number | null;
          width?: number | null;
      }
    | {
          blockType: 'checkbox';
          name: string;
          label?: string | null;
          required?: boolean | null;
          defaultValue?: boolean | null;
          width?: number | null;
      }
    | {
          blockType: 'select';
          name: string;
          label?: string | null;
          required?: boolean | null;
          defaultValue?: string | null;
          placeholder?: string | null;
          options?: { label: string; value: string; id?: string }[] | null;
          width?: number | null;
      }
    | {
          blockType: 'message';
          message?: LexicalRichText | null;
      }
    /**
     * A PDF stored privately in `applicant-files` (the submission carries the
     * id), or with `accept: 'image'` a signed-in member's photo, stored in
     * `media` through POST /api/onboarding/photo (the answer is its id).
     */
    | {
          blockType: 'upload';
          name: string;
          label?: string | null;
          required?: boolean | null;
          description?: string | null;
          accept?: 'pdf' | 'image' | null;
          width?: number | null;
      }
    /** Multi-select rendered as one checkbox per option. */
    | {
          blockType: 'checkboxGroup';
          name: string;
          label?: string | null;
          required?: boolean | null;
          description?: string | null;
          options?: { label: string; value: string; id?: string }[] | null;
          width?: number | null;
      }
    /**
     * A checkbox that reveals another form's questions inline and, when ticked,
     * creates a separate submission of that form on submit.
     */
    | {
          blockType: 'subform';
          name: string;
          label?: string | null;
          form: number | CmsForm;
          description?: string | null;
          linkLabel?: string | null;
          linkUrl?: string | null;
      };

/** POST /api/applicant-files — a privately stored applicant document. */
export interface CmsApplicantFile {
    id: number;
    filename?: string | null;
    filesize?: number | null;
    mimeType?: string | null;
    kind?: string | null;
}

/** GET /api/globals/tech-tour — the Munich TechTour event page. */
export interface CmsTechTourEvent {
    id?: string;
    company: string;
    date: string;
    title?: string | null;
    time?: string | null;
    location?: string | null;
    description?: string | null;
    /**
     * The company's full logo, with its name in it: the stop on /techtour,
     * the evening's row in the /techtour/apply form, the band on /join.
     */
    logo?: CmsMedia | null;
    website?: string | null;
    status?: 'confirmed' | 'tentative' | 'tba' | null;
}

export type CmsTechTourVisibility = 'hidden' | 'unlisted' | 'public';

export interface CmsTechTour {
    /** Publishing switch; absent (older data) behaves like 'unlisted'. */
    visibility?: CmsTechTourVisibility | null;
    registrationOpen?: boolean | null;
    registrationDeadline?: string | null;
    events?: CmsTechTourEvent[] | null;
    formHeading?: string | null;
    closedMessage?: string | null;
}

/** GET /api/forms — a form-builder form schema (rendered dynamically). */
export interface CmsForm {
    id: number;
    title: string;
    fields?: CmsFormField[] | null;
    submitButtonLabel?: string | null;
    confirmationType?: 'message' | 'redirect' | null;
    confirmationMessage?: LexicalRichText | null;
    redirect?: { url: string } | null;
}

/**
 * GET/POST /api/techtour/manage – a registrant's own view of their TechTour
 * registration (inner/cms/src/endpoints/manage.ts), behind /techtour/manage.
 */
export interface TechTourManageEvening {
    /** The evening's option key, e.g. "tue-lio". */
    option: string;
    /** The form's label for it, in the page's language. */
    label: string;
    date: string | null;
    company: string | null;
    title: string | null;
    time: string | null;
    location: string | null;
    /** The company's logo from the TechTour page (for `mediaUrl`); null without one. */
    logo: { url: string; sizes: { card: { url: string | null } } } | null;
    /** When it was given up; null while still registered. */
    withdrawnAt: string | null;
    /** It can still be given up – false once the evening is over. */
    open: boolean;
    /** The host's decision so far; null = not decided yet. Declined evenings are not listed. */
    decision: 'admitted' | 'waitlisted' | null;
    /** What the host needs beforehand – only while admitted, still on it and not over. */
    todos: TechTourManageTodo[];
}

export interface TechTourManageTodo {
    /** The to-do's row id in the CMS. */
    id: string;
    /** What ticking it confirms, in the page's language. */
    text: string;
    linkUrl: string | null;
    linkLabel: string | null;
    /** When it was ticked; null while still to do. */
    doneAt: string | null;
}

export interface TechTourManageView {
    name: string;
    /** For the greeting ("Hi Lena, …"). */
    firstName: string;
    /** When the registration was sent. */
    sentAt: string | null;
    /** How many evenings it was sent with – declined ones too, which are not listed. */
    picked: number;
    /** A CV came with it. */
    hasCv: boolean;
    /** The newest change since sending (a decision, a withdrawal, a tick); null while none. */
    updatedAt: string | null;
    /** False once every evening is over: the page only shows. */
    open: boolean;
    evenings: TechTourManageEvening[];
}

/**
 * GET/POST /api/events/manage – a registrant's own view of their registration
 * through an event's own form (inner/cms/src/endpoints/eventManage.ts),
 * behind /events/manage.
 */
export interface EventManageView {
    /** For the greeting ("Hi Lena, …"); '' when the form asks for no first name. */
    firstName: string;
    /** When the registration was sent. */
    registeredAt: string | null;
    event: {
        title: string;
        /** The start; null without one. */
        date: string | null;
        /** The start's time in Munich ("18:00"); null without a date. */
        time: string | null;
        location: string | null;
        /** Its page is /events/<slug>. */
        slug: string | null;
        /** People hear back by then (a selection); null when a spot is confirmed right away. */
        responseBy: string | null;
    };
    /** When it was cancelled through the link; null while still registered. */
    withdrawnAt: string | null;
    /** It can still be cancelled – false once the event has started. */
    open: boolean;
    /** The host's decision so far; null = not decided yet (a declined one too – that news comes by mail). */
    decision: 'admitted' | 'waitlisted' | null;
    /** From then on a cancellation is at short notice: 36 hours before the start; null without a date. */
    lateFrom: string | null;
}

/**
 * GET /api/onboarding/me – a signed-in member's own onboarding page
 * (/onboarding), always for the account of the session cookie
 * (inner/cms/src/lib/onboarding/types.ts, MemberOnboardingView). POST
 * /api/onboarding/me/check answers the same.
 */
export interface MemberTodo {
    id: string;
    text: string;
    linkUrl: string | null;
    linkLabel: string | null;
    done: boolean;
    at: string | null;
}

export interface MemberDocument {
    id: string;
    title: string;
    description: string | null;
    /** "not_started", then DocuSeal's: "pending", "opened", "completed", "declined", "expired". */
    status: string;
    startedAt: string | null;
    completedAt: string | null;
}

export interface MemberOnboardingView {
    locale: 'en' | 'de';
    member: { id: number; email: string; firstName: string; lastName: string; role: string };
    intro: string;
    form: null | {
        doc: CmsForm;
        sentAt: string | null;
        previous: Record<string, string> | null;
    };
    todos: MemberTodo[];
    documents: { configured: boolean; items: MemberDocument[] };
    profile: null | { published: boolean; hasPhoto: boolean };
    /** Their newest uploaded photo, readable with their own session; for the LinkedIn picture. */
    photoUrl?: string | null;
    stepsDone: boolean;
}

/** POST /api/onboarding/photo – the stored photo (private to the member until their profile is published). */
export interface MemberPhoto {
    id: number;
    filename: string | null;
    url: string | null;
    thumbnailUrl: string | null;
    width: number | null;
    height: number | null;
}
