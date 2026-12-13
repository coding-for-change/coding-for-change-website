import type { ApplicationStatus, ApplicationStepId } from '../lib/applicationPhase';

export type Locale = 'en' | 'de';

export interface Translations {
    nav: {
        home: string; events: string; projects: string;
        partners: string; team: string; blog: string; qa: string; join: string; contact: string;
        ngos: string; techtour: string;
        /** The bar above the nav while applications are open; {round} e.g. "Winter 2026/27". */
        /** `applyBarShort` replaces `applyBar` on a phone, where the full line wraps. */
        applyBar: string; applyBarShort: string; applyBarCta: string;
    };
    common: {
        learnMore: string; partner: string; at: string;
        enterThreeD: string; exitThreeD: string; unavailable: string;
        close: string;
    };
    /** The homepage (Landing.tsx). CMS fields on the Homepage global win where they exist. */
    landing: {
        heroTitle: string; heroTitleDim: string; heroLead: string;
        /** The headline as it is first "mistyped", then corrected (TypedTitle). */
        heroTitleSlip: string;
        /** The last words of heroTitleDim, set in the pixel face. */
        heroTitlePixel: string;
        heroCtaPrimary: string; heroCtaSecondary: string;
        photoAlt: string; photoCaption: string;
        /** One caption per bundled hero photo (HeroPhotos.tsx), in order. */
        photoCaptions: string[];
        partnersLabel: string;
        statement: string; statementDim: string; statWeeks: string; statEvents: string;
        /** Mono section labels, written like paths. */
        labels: { ways: string; projects: string; process: string };
        waysTitle: string;
        ways: Record<'ngo' | 'students' | 'companies', { label: string; title: string; text: string; cta: string }>;
        processCta: string;
        closingClaim: string; closingText: string;
        closingNgo: string; closingJoin: string; closingPartner: string;
    };
    /** The subpages' redesigned sections (Nov 2026). */
    pages: {
        voicesLabel: string; voicesTitle: string;
        faq: {
            ngoTitle: string; joinTitle: string; all: string;
            groups: Record<'projects' | 'membership' | 'general' | 'technical', string>;
        };
        /** /ngos: the second button in the head, down to the references. */
        ngoProjectsCta: string;
        ngoRefsLabel: string; ngoRefsTitle: string;
        /** /ngos: what an NGO decides on – a figure and one short line each. */
        ngoFactsLabel: string; ngoFactsTitle: string;
        ngoFacts: { label: string; value: string; note: string }[];
        ngoBookLabel: string; ngoBookTitle: string; ngoBookText: string;
        /** Press and awards: three tiles under the head of /ngos and /partners,
         *  one sentence each (Recognition.tsx). */
        recognitionLabel: string; recognitionTitle: string;
        recognition: Record<'press' | 'startsocial' | 'movers', { title: string; text: string; link: string }>;
        /** Homepage: the card that leads into the 3D version of the site (ThreeDTeaser.tsx). */
        threedLabel: string; threedTitle: string; threedText: string; threedCta: string;
        /** /partners – the page for companies. */
        partnersKicker: string; partnersTitle: string; partnersLead: string;
        partnersCta: string; partnersFormatsCta: string;
        /** The photo beside the head, and the row of event partners' logos under it. */
        partnersPhotoAlt: string; partnersEventLabel: string;
        partnersFormatsLabel: string; partnersFormatsTitle: string; partnersHostsLabel: string;
        /** After the first two hosts' logos: "+2 more". */
        partnersHostsMore: string;
        /** One card per format; `key` picks the photo and the hosts' logos (SponsorsList.tsx). */
        partnersFormats: { key: 'company' | 'community' | 'hackathon'; title: string; text: string; alt: string }[];
        /** The sponsors' logo tiles (SponsorTiers.tsx). */
        partnersWallLabel: string; partnersWallTitle: string;
        partnersTalentLabel: string; partnersTalentTitle: string;
        /** The two figures after the CMS member count. */
        partnersFigures: { value: string; label: string }[];
        partnersUniLabel: string; partnersDegreeLabel: string;
        /** Names for the shares in lib/memberStats.ts. */
        partnersUnis: Record<'tum' | 'lmu' | 'other', string>;
        partnersDegrees: Record<'cs' | 'is' | 'business', string>;
        partnersTeamCta: string;
        contactAsideTitle: string;
    };
    process: {
        kicker: string; heading: string; intro: string;
        steps: { timing: string; title: string; text: string }[];
    };
    projects: {
        title: string; subtitle: string; intro: string; viewAll: string;
        status: { active: string; completed: string; recruiting: string };
    };
    projectDetail: {
        back: string; problem: string; approach: string; outcome: string;
        impact: string; stack: string; links: string;
        timeline: string; team: string; partnerLabel: string; status: string;
    };
    caseStudy: {
        chooseKicker: string; chooseTitle: string;
        technicalCardTitle: string; technicalCardText: string;
        impactCardTitle: string; impactCardText: string;
        technicalLabel: string; impactLabel: string;
        joinHeading: string; joinText: string; joinButton: string;
        challengeHeading: string; solutionHeading: string; resultsHeading: string;
        workingHeading: string; workingPoints: string[]; partnerLink: string;
        faqHeading: string; bookHeading: string; bookText: string;
        eyebrow: string; teamLink: string; moreProjects: string;
        pressLabel: string; pressRead: string;
        stepDone: string; stepNow: string; stepNext: string;
        /** Section kickers on the case study, mono `~/path` labels. */
        kickerProgress: string; kickerTeam: string; kickerPress: string;
    };
    /**
     * /events and the event pages (EventsList.tsx, EventPage.tsx). The events
     * themselves come from the CMS (Events collection); this is the wording
     * around them. `{date}`, `{n}` and `{provider}` are filled in by the page;
     * `*…*` is set in bold (the dates in the status lines).
     */
    events: {
        kicker: string; title: string; intro: string;
        heroAlt: string; heroCaption: string;
        upcoming: string; filterLabel: string;
        filters: { all: string; company: string; talk: string; community: string };
        noneForFilter: string;
        pastKicker: string; past: string;
        emptyTitle: string; emptyText: string; emptyCta: string;
        nextUp: string; nextUpBadge: string;
        categories: { company: string; talk: string; community: string; series: string };
        audience: { everyone: string; students: string; members: string };
        audienceFact: { everyone: string; students: string; members: string };
        evenings: string; evening: string; spots: string;
        status: {
            selectOpen: string; signupOpen: string; externalOpen: string; soon: string;
            selectClosed: string; signupClosed: string; externalClosed: string; past: string;
        };
        listStatus: { until: string; from: string; hearBack: string };
        applyUntil: string; signupUntil: string; hearBack: string;
        noApplication: string; confirmedNow: string; providerConfirms: string;
        opensSelect: string; opensSignup: string; opensExternal: string;
        cta: {
            apply: string; signup: string; details: string;
            applyNow: string; signupNow: string; recap: string; recapPhotos: string;
        };
        register: { luma: string; 'google-forms': string; other: string };
        providers: { luma: string; 'google-forms': string; other: string };
        back: string;
        facts: { when: string; where: string; format: string; who: string };
        via: string;
        expectKicker: { evening: string; day: string };
        expectTitle: string; theEvening: string; theDay: string; goodFit: string; program: string;
        registerKicker: string; registerSelect: string; registerSignup: string; nextSteps: string;
        recapKicker: string; recapTitle: string; recapLead: string; recapTitlePast: string; recapLeadPast: string;
        photosKicker: string; photosTitle: string;
        photosRegion: string; prevPhotos: string; nextPhotos: string;
        allPast: string; tookPlace: string;
        formUnavailable: string;
        metaTitle: string; metaDescription: string;
        /**
         * /events/manage – the link in the confirmation mail of an event's own
         * form: where the registration stands, and cancelling it.
         * "Hi {name}, …" loses the greeting when the form asks for no name.
         * {email} is our address, {when} short notice's start ("Wed, 16 Dec,
         * 06:00", from `when`), {date} a day; `*…*` is bold.
         */
        manage: {
            metaTitle: string; back: string; kicker: string; sent: string;
            titleIn: string; titleWaitlist: string; titleReview: string; titleRegistered: string;
            leadIn: string; leadWaitlist: string; leadReview: string; leadDeciding: string;
            cancelledTitle: string; cancelledLead: string; overTitle: string; over: string;
            badgeIn: string; badgeWaitlist: string; badgeReview: string; badgeRegistered: string;
            badgeCancelled: string; badgeOver: string;
            cancel: string; ask: string; askNote: string; keep: string; yesCancel: string; saving: string;
            note: string; lateTitle: string; late: string; when: string;
            error: string; invalidTitle: string; invalid: string;
        };
    };
    team: { title: string; subtitle: string; intro: string; advisersTitle: string;
        /** Label of the logo strip: where the members have worked or studied. */
        experienceTitle: string;
        joinTileHint: string;
        /** Heading and line above the project teams (team-groups of kind "project"), below the departments. */
        projectTeamsTitle: string; projectTeamsIntro: string;
        /** The last row: everyone in no department or project team. No count: not everyone has a profile in the CMS. */
        moreTitle: string; moreText: string;
        statMembers: string; statNgos: string; };
    qa: { title: string; subtitle: string; intro: string; };
    /**
     * /join (the page that makes the case) and /join/apply (the form). Dates
     * written into the copy follow `lib/applicationPhase.ts` – update both
     * together for the next round.
     */
    /**
     * Student-oriented homepage – shown while Site Configuration → Homepage
     * audience is "Students" (the application round). It reuses the Join
     * page's sections and strings; these are only what the homepage adds.
     * The `homepage` global can override the hero and projects copy.
     */
    studentHome: {
        heroTitle: string; heroLead: string;
        projectsSubtitle: string; projectsTitle: string; projectsIntro: string;
        /** The NGO panel of "Talk to us" when the booking tool is not on the page. */
        ngoText: string; ngoCta: string;
        metaTitle: string; metaDescription: string;
    };
    join: {
        /** Head fallbacks – the CMS Membership global's title and description win. */
        title: string; lead: string;
        /** Secondary button in the head, down to the three steps. */
        howItWorks: string;
        /**
         * The slideshow in the head: what happened in each photo – a casual,
         * lower-case note beside a hand-drawn arrow – with the event's cover
         * image where there is one. `{n}` is the photo number.
         */
        slides: {
            label: string; goTo: string;
            items: Record<
                'marioKart' | 'hackathon' | 'changemakerChat',
                { caption: string; alt: string; posterAlt?: string }
            >;
        };
        /** Where the round stands: "Opens 5 Oct", "Closes 30 Oct", closed. */
        status: Record<ApplicationStatus, string>;
        /** The line under the status. `{n}` is the day count. */
        countdown: {
            opensIn: { one: string; other: string };
            closesIn: { one: string; other: string };
        };
        /** The button to /join/apply, by where the round stands. */
        cta: Record<ApplicationStatus, string>;
        expect: {
            kicker: string; heading: string; lead: string;
            items: Record<'projects' | 'community' | 'companies', { title: string; text: string; alt: string }>;
        };
        ways: {
            kicker: string; heading: string;
            items: Record<'projects' | 'taskForce', { label: string; title: string; text: string; points: string[] }>;
            /** Footer of each card: the member to ask. `{name}` is their first name. */
            contactLabel: string; contactLink: string;
        };
        process: { kicker: string; heading: string };
        /** Beside the steps: a project members built, linking to its case study. `{ngo}` is the partner. */
        showcase: { kicker: string; forNgo: string; link: string; alt: string };
        steps: Record<ApplicationStepId, { timing: string; title: string; text: string }>;
        /** Badge on the step that is running right now. */
        stepNow: string;
        /** The band at the foot of /join. */
        closing: { heading: string; text: Record<ApplicationStatus, string> };
        /** /join/apply. `{round}` is the round label, `{email}` the contact address. */
        apply: {
            back: string; title: string;
            lead: Record<ApplicationStatus, string>;
            contact: string;
            /** Headings the form is split into (who you are, then the application). */
            sectionAbout: string; sectionApplication: string;
            /** Under the form: answers are kept automatically, in this browser only. */
            draftNote: string;
        };
        /**
         * /join/speedrun, the short application – reached by direct link
         * only. `{round}` is the round label, `{firstName}` what the
         * applicant typed.
         */
        speedrun: {
            title: string;
            /** One line under the title while the form is open; " · " separates its parts. */
            meta: string;
            lead: string; success: string;
            /** The question this page adds to the ones taken from the application form. */
            questions: {
                hours: string;
                hoursOptions: Record<'under3' | 'from3to5' | 'from5to7' | 'over7', string>;
            };
        };
        loadingForm: string; formUnavailable: string;
        waitlistTitle: string; waitlistLead: string;
        /** Heading + lead over the waitlist before the round opens (in place of waitlistTitle / waitlistLead). */
        upcomingTitle: string; upcomingLead: string;
        waitlistEmailLabel: string; waitlistEmailPlaceholder: string;
        waitlistButton: string; waitlistSubmitting: string;
        waitlistSuccess: string; waitlistError: string;
    };
    contact: {
        title: string; intro: string;
        nameLabel: string; namePlaceholder: string;
        emailLabel: string; emailPlaceholder: string;
        orgLabel: string; orgPlaceholder: string;
        messageLabel: string; messagePlaceholder: string;
        sendMessage: string; emailClientNote: string; requiredNote: string;
        submitting: string; sendError: string; loadingForm: string;
        formUnavailable: string; successFallback: string;
    };
    book: { title: string; intro: string; fallback: string; openInNewTab: string; pickTime: string; };
    talk: {
        ngoKicker: string; ngoHeading: string; ngoText: string;
        studentKicker: string; studentHeading: string; studentText: string; studentCta: string;
    };
    /** The CMS `sponsors` collection, which the site calls "Partners". */
    sponsors: {
        title: string; subtitle: string; intro: string;
        tiers: { platinum: string; gold: string; silver: string; bronze: string; partner: string };
    };
    blog: {
        title: string; subtitle: string; searchPlaceholder: string;
        all: string; noPosts: string; back: string; notFound: string;
    };
    navbar: { title: string; subtitle: string; };
    footer: {
        pages: string; info: string;
        home: string; projects: string; team: string; blog: string;
        partners: string; join: string; contact: string; qa: string; ngos: string;
        events: string; techtour: string;
        privacy: string; imprint: string; cookieSettings: string;
    };
    /** Shared strings of the CMS form renderer (components/forms/CmsForm). */
    forms: {
        send: string; submitting: string; sendError: string; required: string;
        successFallback: string; chooseAtLeastOne: string; opensNewTab: string;
        linkedUnavailable: string;
        /** The free-text box under a dropdown's "Other" option. */
        otherPlaceholder: string;
        /** Under a textarea with a limit: {n} typed of {max}. */
        charCount: string;
        uploadChoose: string; uploadHint: string; uploading: string; uploadRemove: string;
        uploadTooLarge: string; uploadWrongType: string; uploadFailed: string;
        /** A photo question (`accept: image`, the onboarding form). */
        photoChoose: string; photoHint: string; photoWrongType: string;
    };
    /**
     * Munich TechTour page (/techtour). The page's own wording lives here and
     * only here — the CMS holds the visits and the registration settings, and
     * overrides just two of these strings (`formHeading`, `closedFallback`).
     */
    techtour: {
        statusOpen: string; statusClosed: string;
        tbaCompany: string; tentative: string;
        formHeading: string; closedFallback: string; formUnavailable: string;
        /** The page's headline. Three words, unlike the one-word brand usage
         *  in the nav and the footer. */
        title: string;
        /** The chip above it, and the line under it: "Open event series ·
         *  9–12 Nov 2026 · Munich" (the dates come from the CMS). */
        badgeOpen: string; badgeClosed: string; kicker: string; city: string;
        /**
         * {count} is the number of evenings, spelled out from `numbers` while
         * it has a word there ("four"), in figures beyond that. The lead
         * starts a sentence, so the page capitalises its first letter.
         */
        lead: string; applyNote: string; until: string; numbers: string[];
        /** The one ask: the button, and the page behind it (/techtour/apply). */
        applyCta: string; backToTour: string;
        /** Accessible names for the logo row and the route. */
        hostsLabel: string; routeLabel: string;
        /** One stop on the route. {n} is its number, {company} the host. */
        stop: string; stopApply: string; stopNote: string;
        timeTba: string; placeTba: string; websiteLabel: string;
        /** The ask again, under the route. {date} is the deadline. */
        endKicker: string; endTitle: string; endText: string;
        /**
         * /techtour/apply — the half-filled form a visitor can park and come
         * back to. Saved only when they press the button, only in their own
         * browser (see `cfc-techtour-draft` in klaroConfig's "site basics").
         */
        draftSave: string; draftSaved: string; draftRestored: string;
        draftClear: string; draftCleared: string; draftNote: string;
        /**
         * The three steps above the form, in place of a lead paragraph.
         * `{date}` is the CMS registration deadline and `{range}` the span the
         * tour runs. Step 2 carries no date on purpose — the CMS has no
         * "feedback by" field and we do not promise a day we cannot keep.
         */
        stepApplyTitle: string; stepApplyText: string;
        stepConfirmTitle: string; stepConfirmText: string;
        stepJoinTitle: string; stepJoinText: string;
        /** Heading over the name / email / consent half of the form. */
        sectionDetailsTitle: string;
        /**
         * The one-line reminder under the evening rows. It took the place of a
         * CMS `commitment` field, which was a paragraph where a sentence was
         * wanted.
         */
        attendAsk: string;
    };
    /**
     * /techtour/manage – a registrant's own link from our mail: per evening
     * whether they are in, the host's to-dos, and giving an evening up (never
     * adding one) until it is over. {date} is a day, {email} our contact
     * address, {name} the evening's company.
     */
    /**
     * /techtour/manage – a registrant's status page. {name} is a first name or
     * a company, {n} a number word from `numbers` (two, three, …), {date} a day,
     * {email} our address.
     */
    techtourManage: {
        back: string; status: string; updated: string;
        /** Number words for {n}: index 0 is 1. Past the end, digits. */
        numbers: string[];
        hi: string; inOne: string; inMany: string; waitlisted: string;
        received: string; receivedLead: string;
        dueOne: string; dueMany: string; stepsOne: string; stepsMany: string;
        restReview: string; restWaitlist: string; waitHint: string; reviewHint: string; nothingElse: string;
        closed: string; none: string; allGone: string;
        nextLabel: string; nextValue: string; nextNote: string;
        stepsLabel: string; stepApplied: string; stepPick: string; stepNow: string; stepDecision: string;
        stepEvenings: string; pickedTitle: string;
        badgeIn: string; badgeStepsOne: string; badgeSteps: string; badgeWaitlist: string; badgeReview: string;
        badgeWithdrawn: string; badgeOver: string;
        todosHeadOne: string; todosHead: string; todosDone: string; todoDoneOn: string; openLink: string;
        confirmTodos: string; todosSaved: string;
        cancelSpot: string; leaveWaitlist: string; withdraw: string;
        askSpot: string; askSpotNote: string; ask: string; askNote: string;
        keepSpot: string; yesCancel: string; neverMind: string; yesWithdraw: string;
        saving: string; saved: string; error: string;
        helpTitle: string; helpText: string; helpContact: string;
        appTitle: string; appSent: string; appPickedOne: string; appPicked: string; appCv: string;
        invalidTitle: string; invalid: string; sampleTitle: string; sample: string;
    };
    /**
     * /techtour/mckinsey-nda – McKinsey's confidentiality agreement for its
     * evening, linked from the to-do on /techtour/manage. Only the page's own
     * lines live here; the agreement itself is data/mckinseyNda.ts.
     */
    /**
     * /onboarding: a new member's own page behind Google sign-in, with the
     * form, their to-dos and the documents. {email} is an address, {date} a day.
     */
    onboarding: {
        liTitle: string; liOptional: string; liPostTitle: string; liLead: string; liName: string;
        liLine1: string; liLine1Default: string; liLine2: string; liLine2Placeholder: string;
        liPhotoChoose: string; liPhotoChange: string; liDownloadPost: string; liPhotoNote: string;
        liFailed: string; liBannerTitle: string; liBannerText: string; liDownloadBanner: string;
        hello: string; statProgress: string; statSteps: string; statSent: string; statOpen: string;
        statOn: string; statFormHint: string; statLeft: string; statAllDone: string;
        kicker: string; title: string; signedInAs: string; signOut: string; signingOut: string;
        signedOutTitle: string; signedOutLead: string; signIn: string; signInNote: string;
        unavailable: string;
        formTitle: string; formLead: string; formSentOn: string; formChange: string; formCancel: string;
        formThanks: string;
        githubInvalid: string; linkedinInvalid: string;
        profileDraft: string; profileLive: string;
        todosTitle: string; todosLead: string; todoDoneOn: string; openLink: string; todoError: string;
        docsTitle: string; docsLead: string; docsHint: string;
        signStart: string; signContinue: string; signAgain: string; signOpening: string;
        signError: string; signUnavailable: string; signBlocked: string; signOpenLink: string;
        docStatus: {
            not_started: string; pending: string; opened: string; completed: string;
            declined: string; expired: string;
        };
        doneTitle: string; doneText: string; contact: string;
    };
    techtourNda: {
        kicker: string; title: string; lead: string; versions: string; german: string; english: string;
    };
    aboutPage: {
        valuesTitle: string;
        values: { title: string; text: string }[];
    };
    partner: {
        kicker: string; fallbackTitle: string; fallbackLead: string;
        /** The word of fallbackTitle set in the pixel face. */
        fallbackTitlePixel: string;
        /** Who we are and what we do, in two sentences under the head's lead. */
        about: string;
        talkCta: string;
    };
    notFound: {
        kicker: string; title: string; lead: string;
        backHome: string; helpfulLinks: string;
        projects: string; ngos: string; join: string;
    };
}

const en: Translations = {
    nav: {
        home: 'Home', events: 'Events', projects: 'Projects',
        partners: 'Partners', team: 'Team', blog: 'Blog', qa: 'Q&A', join: 'Join', contact: 'Contact',
        ngos: 'NGOs', techtour: 'TechTour 2026',
        applyBar: 'Applications for {round} are open – until 30 October',
        applyBarShort: 'Applications open until 30 Oct',
        applyBarCta: 'Apply now',
    },
    common: {
        learnMore: 'Learn More', partner: 'Partner:', at: 'at',
        enterThreeD: 'Enter 3D mode', exitThreeD: 'Exit 3D mode',
        unavailable: 'Content unavailable.',
        close: 'Close',
    },
    landing: {
        heroTitle: 'Helping NGOs escape',
        heroTitleDim: 'the digital stone age.',
        heroTitleSlip: 'Helping NGOs escape Excel.',
        heroTitlePixel: 'stone age.',
        heroLead: 'Students from Munich build free software for non-profits.',
        heroCtaPrimary: 'Start a project',
        heroCtaSecondary: 'Become a member',
        photoAlt: 'Students at laptops during a Coding for Change hackathon at Picus Capital',
        photoCaption: 'Community event, Munich',
        photoCaptions: ['Hackathon at Picus Capital', 'Intro Day at TUM Think Tank', 'Tech Tour Evening at QuantCo'],
        partnersLabel: 'Partners & organisations',
        statement: 'NGOs have the mission.',
        statementDim: 'We have the people who turn it into software – selected, mentored and volunteering.',
        statWeeks: 'weeks from first call to handover',
        statEvents: 'events organised',
        labels: { ways: '~/get-involved', projects: '~/projects', process: '~/how-we-work' },
        waysTitle: 'Three ways in.',
        ways: {
            ngo: {
                label: 'for NGOs',
                title: 'You have a problem software can solve.',
                text: 'A student team builds your solution in one semester – free of charge, with a proper handover.',
                cta: 'Start a project',
            },
            students: {
                label: 'for students',
                title: 'You want to build software people actually use.',
                text: 'Real users, real responsibility and a strong network. Applications open in rounds every semester.',
                cta: 'Become a member',
            },
            companies: {
                label: 'for companies',
                title: 'You want to meet talent and show impact.',
                text: 'As a partner you back our projects, host an evening on the TechTour and meet our members.',
                cta: 'Become a partner',
            },
        },
        processCta: 'Start a project',
        closingClaim: 'Good software is not a privilege.',
        closingText: 'For NGOs, students and companies who see it the same way.',
        closingNgo: 'Start a project',
        closingJoin: 'Become a member',
        closingPartner: 'Become a partner',
    },
    pages: {
        voicesLabel: '~/voices',
        voicesTitle: 'What people say about us.',
        faq: {
            ngoTitle: 'Questions from NGOs.',
            joinTitle: 'Questions about joining.',
            all: 'All questions',
            groups: { projects: 'For NGOs', membership: 'For students', general: 'General', technical: 'Technical' },
        },
        ngoProjectsCta: 'Projects so far',
        ngoRefsLabel: '~/references',
        ngoRefsTitle: 'What we have built so far.',
        ngoFactsLabel: '~/at-a-glance',
        ngoFactsTitle: 'At a glance.',
        ngoFacts: [
            { label: 'Cost', value: '€0', note: 'for development, and the code is yours' },
            { label: 'Duration', value: '1 semester', note: 'from the first talk to a working MVP' },
            { label: 'Team', value: '3–5 students', note: 'plus a dedicated project lead' },
            { label: 'Your part', value: '~1 hour a week', note: 'one contact person on your side' },
            { label: 'Hosting', value: 'Germany', note: 'GDPR-compliant, on German servers' },
            { label: 'Confidentiality', value: 'NDA', note: 'signed before we start' },
        ],
        ngoBookLabel: '~/first-talk',
        ngoBookTitle: 'Book a first talk.',
        ngoBookText: '30 minutes, free and non-binding: tell us what you need, and we will see together whether we can help.',
        recognitionLabel: '~/impact',
        recognitionTitle: 'Learn more about our impact.',
        recognition: {
            press: { title: 'Süddeutsche Zeitung', text: 'A feature on our project with Lebenshilfe München.', link: 'Read the article' },
            startsocial: { title: 'startsocial scholarship', text: 'We are a scholarship holder for 2026/27.', link: 'View our profile' },
            movers: { title: 'Movers of Tomorrow Award', text: 'Finalists 2026 for the Allianz Foundation’s award.', link: 'Watch the video' },
        },
        threedLabel: '~/3d',
        threedTitle: 'Prefer the scenic route?',
        threedText: 'This site also comes in 3D: a retro computer on a desk that you can explore right in your browser.',
        threedCta: 'Open the 3D version',
        partnersKicker: '~/for-companies',
        partnersTitle: 'Meet the talent. Show your impact.',
        partnersLead: 'Get to know driven students from TUM, LMU and HM – at events in your offices.',
        partnersCta: 'Become a partner',
        partnersFormatsCta: 'See our formats',
        partnersPhotoAlt: 'Members building their projects at the hackathon at Picus Capital',
        partnersEventLabel: 'Our event partners',
        partnersFormatsLabel: '~/formats',
        partnersFormatsTitle: 'What we do with partners.',
        partnersHostsLabel: 'Hosted by',
        partnersHostsMore: 'more',
        partnersFormats: [
            { key: 'company', title: 'Company Events', text: 'An evening at your office: a talk or case study, a look behind the scenes and time to get to know each other.', alt: 'A full room for a talk at one of our events' },
            { key: 'community', title: 'Community Events', text: 'A charity Mario Kart tournament with 100+ sign-ups, poker nights and more – relaxed, with the right people in the room.', alt: 'Two members talking at our community evening at CHECK24' },
            { key: 'hackathon', title: 'Hackathons', text: 'A day of building at your office, in mixed teams of our members.', alt: 'Students coding at the hackathon at Picus Capital' },
        ],
        partnersWallLabel: '~/partners',
        partnersWallTitle: 'Who already supports us.',
        partnersTalentLabel: '~/talent',
        partnersTalentTitle: 'Who builds with us.',
        partnersFigures: [
            { value: '80%', label: 'STEM degrees' },
            { value: '10+', label: 'events organised' },
        ],
        partnersUniLabel: 'University',
        partnersDegreeLabel: 'Degree',
        partnersUnis: { tum: 'TUM', lmu: 'LMU', other: 'Other' },
        partnersDegrees: { cs: 'Computer science', is: 'Information systems', business: 'Business & other' },
        partnersTeamCta: 'Meet the team',
        contactAsideTitle: 'Other ways to reach us',
    },
    process: {
        kicker: 'How it works',
        heading: 'How we work with NGOs.',
        intro: 'From the first talk to finished software in one semester.',
        steps: [
            {
                timing: 'Week 0',
                title: 'First talk',
                text: 'You tell us about your problem – 30 minutes, free and non-binding.',
            },
            {
                timing: 'Week 2',
                title: 'Clickable mock-up',
                text: 'A first clickable draft, refined with you until it fits.',
            },
            {
                timing: 'Week 8',
                title: 'Working MVP',
                text: 'The core features run – your team tests early and steers.',
            },
            {
                timing: 'Week 12',
                title: 'Fully featured product',
                text: 'Tested, documented, handed over – and we stay on for maintenance.',
            },
        ],
    },
    projects: {
        title: 'Projects', subtitle: 'Building Tech for Social Good',
        intro: 'We build software for NGOs that makes a real difference — by student teams, together with our partners.',
        viewAll: 'See all projects',
        status: { active: 'Active', completed: 'Completed', recruiting: 'Recruiting' },
    },
    projectDetail: {
        back: 'All projects', problem: 'The problem', approach: 'Our approach',
        outcome: 'What we shipped', impact: 'Impact', stack: 'Built with', links: 'Links',
        timeline: 'Timeline', team: 'The team', partnerLabel: 'Partner', status: 'Status',
    },
    caseStudy: {
        chooseKicker: 'Two ways to read this',
        chooseTitle: 'How would you like to read it?',
        technicalCardTitle: 'Technical deep-dive',
        technicalCardText: 'How we built it — the problem, our approach and the stack. Best if you’re a student thinking about joining.',
        impactCardTitle: 'Impact story',
        impactCardText: 'What a project like this could mean for your organisation. Best if you’re a nonprofit exploring a partnership.',
        technicalLabel: 'Technical deep-dive',
        impactLabel: 'Impact story',
        joinHeading: 'Want to build things like this?',
        joinText: 'This is the kind of real, shipped software you’ll work on as a member — with a team, a real partner, and people who depend on it.',
        joinButton: 'Join the club',
        challengeHeading: 'The challenge',
        solutionHeading: 'What we built',
        resultsHeading: 'The impact',
        workingHeading: 'Working with us',
        workingPoints: [
            'Free of charge — funded by our university backing and partners',
            'Delivered in a single semester by a dedicated student team',
            'You own the result — documented, handed over, no lock-in',
        ],
        partnerLink: 'See how partnering works',
        faqHeading: 'Questions nonprofits ask',
        bookHeading: 'Have a problem worth solving?',
        bookText: 'Tell us about it — grab a slot and we’ll explore whether we can help.',
        pressLabel: 'Featured in',
        pressRead: 'Read the article',
        stepDone: 'done',
        stepNow: 'in progress',
        stepNext: 'up next',
        kickerProgress: '~/progress',
        kickerTeam: '~/team',
        kickerPress: '~/press',
        eyebrow: 'Case study',
        teamLink: 'Meet the whole team',
        moreProjects: 'See all projects',
    },
    events: {
        kicker: '~/events', title: 'Events',
        intro: 'Company evenings, talks and community nights in Munich. Some are open to all students, some only to members.',
        heroAlt: 'Students cheering at the Mario Kart tournament at CHECK24',
        heroCaption: 'Mario Kart tournament at CHECK24, August 2026',
        upcoming: 'Coming up.', filterLabel: 'Filter events',
        filters: { all: 'All', company: 'Company evenings', talk: 'Talks', community: 'Community' },
        noneForFilter: 'Nothing in this category coming up right now.',
        pastKicker: '~/past-events', past: 'What we have done so far.',
        emptyTitle: 'Nothing coming up right now',
        emptyText: 'New events are on the way. Have an idea for one? Let’s talk.',
        emptyCta: 'Get in touch',
        nextUp: 'Next up', nextUpBadge: 'Next up',
        categories: { company: 'Company evening', talk: 'Talk', community: 'Community', series: 'Event series' },
        audience: { everyone: 'Open', students: 'Open', members: 'Members' },
        audienceFact: { everyone: 'Everyone', students: 'All students', members: 'Members only' },
        evenings: '{n} evenings', evening: '1 evening', spots: '{n} spots',
        status: {
            selectOpen: 'Applications open', signupOpen: 'Sign-up open', externalOpen: 'Registration open',
            soon: 'Opens soon',
            selectClosed: 'Applications closed', signupClosed: 'Sign-up closed', externalClosed: 'Registration closed',
            past: 'Recap online',
        },
        listStatus: { until: 'until {date}', from: 'from {date}', hearBack: 'you hear back by {date}' },
        applyUntil: 'Apply until *{date}*', signupUntil: 'Sign up until *{date}*', hearBack: 'You hear back by *{date}*',
        noApplication: 'No application needed', confirmedNow: 'Spot confirmed *right away*',
        providerConfirms: '{provider} confirms your spot right away',
        opensSelect: 'Applications open *{date}*', opensSignup: 'Sign-up opens *{date}*',
        opensExternal: 'Registration opens *{date}*',
        cta: {
            apply: 'Apply →', signup: 'Sign up →', details: 'Details →',
            applyNow: 'Apply now', signupNow: 'Sign up', recap: 'Recap →', recapPhotos: 'Recap and photos →',
        },
        register: { luma: 'Register on Luma ↗', 'google-forms': 'Register via Google Forms ↗', other: 'Register ↗' },
        providers: { luma: 'Luma', 'google-forms': 'Google Forms', other: '' },
        back: '← All events',
        facts: { when: 'When', where: 'Where', format: 'Format', who: 'Who can come' },
        via: 'via {provider}',
        expectKicker: { evening: '~/the-evening', day: '~/the-day' },
        expectTitle: 'What to expect.', theEvening: 'The evening', theDay: 'The day',
        goodFit: 'Good fit if you', program: 'Program',
        registerKicker: '~/register', registerSelect: 'Apply for a spot.', registerSignup: 'Sign up.',
        nextSteps: 'What happens next',
        recapKicker: '~/previously', recapTitle: 'It’s going to be awesome.',
        recapLead: 'Don’t take our word for it. This is what our last evenings looked like.',
        recapTitlePast: 'It was awesome.',
        recapLeadPast: 'And this is what our other evenings looked like.',
        photosKicker: '~/photos', photosTitle: 'How it went.',
        photosRegion: 'Photos from past events', prevPhotos: 'Previous photos', nextPhotos: 'Next photos',
        allPast: 'All past events →', tookPlace: 'Took place on {date}.',
        formUnavailable: 'The form could not be loaded. Please try again later or write to info@codingforchange.com.',
        metaTitle: 'Events – Coding for Change',
        metaDescription: 'Company evenings, talks, hackathons and community nights in Munich – some open to all students, some to members.',
        manage: {
            metaTitle: 'Your registration – Coding for Change',
            back: '← Event page',
            kicker: 'Your registration',
            sent: 'sent {date}',
            titleIn: 'Hi {name}, you’re in.',
            titleWaitlist: 'Hi {name}, you’re on the waitlist.',
            titleReview: 'Hi {name}, your application is in.',
            titleRegistered: 'Hi {name}, you’re registered.',
            leadIn: 'Nothing else to do – see you there!',
            leadWaitlist: 'We’ll email you if a spot opens up.',
            leadReview: 'You hear back by *{date}*.',
            leadDeciding: 'We’ll email you as soon as it’s decided.',
            cancelledTitle: 'You’ve cancelled.',
            cancelledLead: 'Thanks for letting us know – we hope to see you at another event.',
            overTitle: 'The event has started.',
            over: 'You can’t cancel here any more. Questions? Write to us at {email}.',
            badgeIn: 'You’re in',
            badgeWaitlist: 'Waitlist',
            badgeReview: 'In review',
            badgeRegistered: 'Registered',
            badgeCancelled: 'Cancelled on {date}',
            badgeOver: 'Started',
            cancel: 'Cancel my registration',
            ask: 'Cancel your registration?',
            askNote: 'You can’t undo this.',
            keep: 'Stay registered',
            yesCancel: 'Yes, cancel',
            saving: 'Saving…',
            note: 'Please cancel as early as you can. From *{when}* – less than 36 hours before the event – a cancellation counts as short notice and can lead to us blocking you from future events.',
            lateTitle: 'The event starts in less than 36 hours.',
            late: 'Cancelling now is at short notice and can lead to us blocking you from future events. If you really can’t come, please still cancel – that’s better than not showing up.',
            when: '{day}, {time}',
            error: 'That didn’t work. Please try again, or write to us at {email}.',
            invalidTitle: 'This link doesn’t work.',
            invalid: 'Please use the link from our email, or write to us at {email}.',
        },
    },
    team: {
        title: 'The people behind Coding for Change', subtitle: '~/team',
        intro: 'Students from TUM, LMU and HM who build software for non-profits in their spare time.',
        experienceTitle: 'Where our members have been',
        advisersTitle: 'Advisers',
        joinTileHint: 'We are growing – join the club',
        projectTeamsTitle: 'Project teams',
        projectTeamsIntro: 'Who builds what: one team per NGO partner.',
        moreTitle: 'More members',
        moreText: 'More members build software for NGOs with us, with stops at:',
        statMembers: 'Members',
        statNgos: 'NGO partners',
    },
    qa: {
        title: 'Q&A', subtitle: 'Frequently Asked Questions',
        intro: 'Find answers to common questions about Coding for Change below.',
    },
    studentHome: {
        heroTitle: 'Build software for a non-profit. This semester.',
        heroLead:
            'Join a student team in Munich, ship a product an NGO actually uses, and learn more in two months than in any lecture. Whatever you study.',
        projectsSubtitle: 'What you would be building',
        projectsTitle: 'Real products for real non-profits',
        projectsIntro:
            'Every project is a product a non-profit uses day to day. This is what previous teams shipped.',
        ngoText:
            'You’re an NGO with a problem worth solving? Tell us about it — we start with a relaxed 30-minute call, free and non-binding.',
        ngoCta: 'Partner with us',
        metaTitle: 'Join Coding for Change — applications open for Winter 2026/27',
        metaDescription:
            'Build software for a non-profit with a student team in Munich. Applications for the Winter 2026/27 round are open until 30 Oct 2026 — about five hours a week, any degree.',
    },
    join: {
        title: 'Build software that matters',
        lead: 'Join a community of ambitious students who ship real software for non-profits\u00a0– and meet the people and companies shaping Munich’s tech scene.',
        howItWorks: 'How it works',
        slides: {
            label: 'Moments from our events',
            goTo: 'Show photo {n}',
            items: {
                marioKart: {
                    caption: 'here, we took on the CHECK24 team in a Mario Kart tournament',
                    alt: 'Students cheering at the Mario Kart tournament at CHECK24',
                    posterAlt: 'Event poster: Mario Kart tournament, hosted by CHECK24',
                },
                hackathon: {
                    caption: 'here, we spent a weekend building at our mini-hackathon',
                    alt: 'Members at a long table during the mini-hackathon',
                },
                changemakerChat: {
                    caption: 'here, we welcomed the former CEO of Welthungerhilfe for a chat',
                    alt: 'A panel talk with the former CEO of Welthungerhilfe in the TUM Think Tank',
                    posterAlt: 'Event poster: chat with Till Wahnbaeck',
                },
            },
        },
        status: { upcoming: 'Opens 5 Oct', open: 'Closes 30 Oct', closed: 'Applications closed' },
        countdown: {
            opensIn: { one: 'tomorrow', other: 'in {n} days' },
            closesIn: { one: 'last day', other: '{n} days left' },
        },
        cta: { upcoming: 'Get notified', open: 'Apply now', closed: 'Notify me for the next round' },
        expect: {
            kicker: 'What to expect',
            heading: 'More than a side project',
            lead: 'A semester with us means building real software, meeting people you’ll want to keep around, and seeing Munich’s tech companies from the inside.',
            items: {
                projects: {
                    title: 'Project work',
                    text: 'Build software for a non-profit in a small team\u00a0– from the first conversation to launch.',
                    alt: 'Members present their app to the team at Lebenshilfe München',
                },
                community: {
                    title: 'Community events',
                    text: 'Hackathons, talks, socials\u00a0– and the odd Mario Kart tournament.',
                    alt: 'Members around a long table, listening to a talk',
                },
                companies: {
                    title: 'Company visits',
                    text: 'A look behind the scenes at Munich’s top tech companies.',
                    alt: 'A full room of students at a Coding for Change presentation',
                },
            },
        },
        ways: {
            kicker: 'Ways to get involved',
            heading: 'Two ways to make a difference',
            items: {
                projects: {
                    label: 'Projects',
                    title: 'Build software people rely on',
                    text: 'Join a small team, take on a real problem of a non-profit and turn it into a product that is used every day.',
                    points: [
                        'A team and project matched to your skills',
                        'Around five hours a week\u00a0– one team meeting included',
                        'Past partners: Lebenshilfe, Cycling Without Age, edunovo',
                    ],
                },
                taskForce: {
                    label: 'Task Force',
                    title: 'Run the club like a startup',
                    text: 'Behind every project, event and partnership is the Task Force\u00a0– the people who make Coding for Change happen.',
                    points: [
                        'Bring top tech companies on board and host hackathons',
                        'Scout NGOs and uncover the problems worth solving',
                        'Own legal and finance for a registered association',
                    ],
                },
            },
            contactLabel: 'Questions? Reach out!',
            contactLink: '{name} on LinkedIn',
        },
        process: { kicker: 'Application', heading: 'Three steps to your first project' },
        showcase: {
            kicker: 'What you could build',
            forNgo: 'for {ngo}',
            link: 'Read the case study',
            alt: '{title} on a laptop and a phone',
        },
        steps: {
            apply: {
                timing: '5–30 Oct 2026',
                title: 'Apply',
                text: 'A few questions about you, plus your CV.',
            },
            interview: {
                timing: '2–8 Nov 2026',
                title: 'Interview',
                text: 'A conversation and a small hands-on challenge.',
            },
            admission: {
                timing: '9–11 Nov 2026',
                title: 'You’re in',
                text: 'Meet the others at the new-joiner event and find your team.',
            },
        },
        stepNow: 'Now',
        closing: {
            heading: 'Your first project starts here',
            text: {
                upcoming: 'Applications open on 5 October. Leave your email and we’ll let you know the moment the form goes live.',
                open: 'Applications close on 30 October at 23:59.',
                closed: 'This round is closed. Leave your email and you’ll be the first to know when applications reopen.',
            },
        },
        apply: {
            back: 'All about joining',
            title: 'Apply for {round}',
            lead: {
                upcoming: 'The form opens on 5 October.',
                open: 'Take your time with the answers\u00a0– and have your CV ready as a PDF.',
                closed: 'Applications for this round are closed.',
            },
            contact: 'Questions about applying? Email us at {email}.',
            sectionAbout: 'About you',
            sectionApplication: 'Your application',
            draftNote:
                'Your answers are saved automatically in this browser, so you can come back and finish later – we receive nothing until you send the form.',
        },
        speedrun: {
            title: 'Speedrun your application',
            meta: '{round} · closes Sat, 31 Oct, 23:59',
            lead: 'You skip the screening – no CV, no essays. Instead, we’ll get to know each other in a relaxed, personal call.',
            success: 'Thanks, {firstName}! We’ll get back to you by Sunday, Nov 1.',
            questions: {
                hours: 'How much time can you realistically invest per week?',
                hoursOptions: {
                    under3: 'less than 3h',
                    from3to5: '3–5h',
                    from5to7: '5–7h',
                    over7: '7h+',
                },
            },
        },
        loadingForm: 'Loading form…',
        formUnavailable:
            'The application form is currently unavailable. Please email us directly.',
        waitlistTitle: 'Applications are currently closed',
        waitlistLead:
            'Sign up to be the first to know when applications reopen\u00a0– we’ll email you the moment they do.',
        upcomingTitle: 'Applications open on 5 October',
        upcomingLead:
            'Leave your email and we’ll let you know the moment the form goes live.',
        waitlistEmailLabel: 'Email:',
        waitlistEmailPlaceholder: 'you@example.com',
        waitlistButton: 'Notify me',
        waitlistSubmitting: 'Signing up…',
        waitlistSuccess:
            'You’re on the list! We’ll email you as soon as applications open.',
        waitlistError:
            'Something went wrong. Please try again or email us directly.',
    },
    contact: {
        title: 'Contact',
        intro: 'Whether you are an NGO looking for someone to solve a hard problem using technology or just curious about what we do — we would love to hear from you!',
        nameLabel: 'Your name:', namePlaceholder: 'Name',
        emailLabel: 'Email:', emailPlaceholder: 'Email',
        orgLabel: 'Organization/NGO (optional):', orgPlaceholder: 'Organization or NGO name',
        messageLabel: 'Message:', messagePlaceholder: 'Message',
        sendMessage: 'Send Message',
        emailClientNote: 'This will open your email client to send the message',
        requiredNote: '* = required',
        submitting: 'Sending…',
        sendError:
            'Something went wrong sending your message. Please try again, or email us directly.',
        loadingForm: 'Loading form…',
        formUnavailable:
            'The contact form is currently unavailable. Please email us directly.',
        successFallback: 'Thanks! Your message has been sent.',
    },
    book: {
        title: 'Book a meeting',
        intro: 'Prefer to talk? Grab a slot that suits you and we will meet you there.',
        fallback: 'Online booking is not set up yet — email us and we will find a time.',
        openInNewTab: 'Open booking page',
        pickTime: 'Pick a time',
    },
    talk: {
        ngoKicker: 'For NGOs',
        ngoHeading: 'Have a problem worth solving?',
        ngoText: 'You’re an NGO and interested? Speak with us — grab a slot below and we’ll explore whether we can help.',
        studentKicker: 'For students',
        studentHeading: 'Want to make an impact?',
        studentText: 'You’re a student who’s passionate about having an impact? Whatever your background, there’s something for you at Coding for Change.',
        studentCta: 'Join the club',
    },
    sponsors: {
        title: 'Partners', subtitle: 'Our Supporters',
        intro: 'We are grateful for the support of our partners who make our work possible. Interested in becoming a partner? Reach out to us!',
        tiers: { platinum: 'Platinum', gold: 'Gold', silver: 'Silver', bronze: 'Bronze', partner: 'Partners' },
    },
    blog: {
        title: 'News', subtitle: 'Projects, lessons, and reflections from our teams',
        searchPlaceholder: 'Search posts...', all: 'All',
        noPosts: 'No posts found.', back: 'Back to Blog', notFound: 'Post not found.',
    },
    navbar: { title: 'Coding for Change', subtitle: 'Munich Student Club' },
    footer: {
        pages: 'Pages', info: 'Information',
        home: 'Home', projects: 'Projects', team: 'Team', blog: 'Blog',
        partners: 'Partners', join: 'Join', contact: 'Contact', qa: 'Q&A', ngos: 'For NGOs',
        events: 'Events', techtour: 'Munich TechTour',
        privacy: 'Privacy', imprint: 'Imprint', cookieSettings: 'Cookie settings',
    },
    forms: {
        send: 'Send',
        submitting: 'Sending…',
        sendError:
            'Something went wrong sending the form. Please try again or email us directly.',
        required: 'required',
        successFallback: 'Thanks! We have received your submission.',
        chooseAtLeastOne: 'Choose at least one.',
        opensNewTab: 'Opens in a new tab',
        linkedUnavailable: 'This part of the form is currently unavailable. Please email us directly.',
        otherPlaceholder: 'Please specify',
        charCount: '{n} / {max} characters',
        uploadChoose: 'Choose PDF',
        uploadHint: 'PDF, max. 5 MB',
        uploading: 'Uploading…',
        uploadRemove: 'Remove',
        uploadTooLarge: 'That file is too large. The limit is 5 MB.',
        uploadWrongType: 'Please upload a PDF.',
        uploadFailed: 'The upload failed. Please try again.',
        photoChoose: 'Choose photo',
        photoHint: 'JPEG, PNG or WebP, max. 5 MB',
        photoWrongType: 'Please upload a photo as JPEG, PNG, WebP or GIF.',
    },
    techtour: {
        statusOpen: 'Registration open',
        statusClosed: 'Registration closed',
        tbaCompany: 'Company to be announced',
        tentative: 'Tentative',
        formHeading: 'Register for the TechTour',
        closedFallback:
            'Registration for this TechTour has closed. Follow us on LinkedIn to hear about the next one.',
        formUnavailable:
            'The registration form is currently unavailable. Please email us directly.',
        title: 'Munich Tech Tour',
        badgeOpen: 'Applications open',
        badgeClosed: 'Applications closed',
        kicker: 'Open event series',
        city: 'Munich',
        lead: '{count} independent evenings at {count} tech companies – hop on at any stop.',
        applyNote: 'Apply for one stop or all {count}',
        until: 'until {date}',
        numbers: ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'],
        applyCta: 'Apply now',
        backToTour: 'Back to the tour',
        hostsLabel: 'Host companies',
        routeLabel: 'The stops',
        stop: 'Stop {n}',
        stopApply: 'Apply for this stop',
        stopNote: 'Separate event · open to all students',
        timeTba: 'time TBA',
        placeTba: 'location TBA',
        websiteLabel: '{company} website',
        endKicker: 'Your stop?',
        endTitle: 'Apply by {date}',
        endText:
            'Pick one stop or all {count}. Every evening is a separate event, open to all students – no matter what you study.',
        draftSave: 'Save and finish later',
        draftSaved: 'Saved in this browser',
        draftRestored: 'We brought back the answers you saved here.',
        draftClear: 'Delete saved answers',
        draftCleared: 'Saved answers deleted.',
        draftNote:
            'Saving keeps your answers in this browser only – we receive nothing until you send the form.',
        stepApplyTitle: 'Apply',
        stepApplyText: 'by {date}',
        stepConfirmTitle: 'Get your place',
        stepConfirmText: 'we confirm by email',
        stepJoinTitle: 'Come along',
        stepJoinText: '{range}',
        sectionDetailsTitle: 'About you',
        attendAsk: 'Please only tick the evenings you’ll actually attend.',
    },
    techtourManage: {
        back: 'Munich Tech Tour',
        status: 'Your status',
        updated: 'updated {date}',
        numbers: ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'],
        hi: 'Hi {name}.',
        inOne: 'Hi {name}, you’re in for one evening.',
        inMany: 'Hi {name}, you’re in for {n} evenings.',
        waitlisted: 'Hi {name}, you’re on the waitlist.',
        received: 'Application received.',
        receivedLead: 'Thanks, {name}. The companies are looking at the applications now.',
        dueOne: '{name} still needs {steps} from you before the evening on {date}.',
        dueMany: 'Some of your evenings still need a few quick steps from you – see below.',
        stepsOne: 'one quick step',
        stepsMany: '{n} quick steps',
        restReview: 'The rest is still in review – we’ll email you as soon as it’s decided.',
        restWaitlist: 'For the rest you’re on the waitlist – we’ll email you if a spot opens up.',
        waitHint: 'We’ll email you if a spot opens up.',
        reviewHint: 'We’ll email you as soon as it’s decided.',
        nothingElse: 'Nothing else to do – see you there!',
        closed: 'Your evenings are over – there is nothing left to change here. Questions? Write to us at {email}.',
        none: 'There’s nothing here for you at the moment. Questions? Write to us at {email}.',
        allGone: 'You have withdrawn from all your evenings. Thanks for letting us know!',
        nextLabel: 'You hear back',
        nextValue: 'by email',
        nextNote: 'One email per evening: in, waitlist or not this time.',
        stepsLabel: 'Where your application stands',
        stepApplied: 'Applied',
        stepPick: 'Companies pick',
        stepNow: 'happening now',
        stepDecision: 'Decision',
        stepEvenings: 'Your evenings',
        pickedTitle: 'Evenings you picked',
        badgeIn: 'You’re in',
        badgeStepsOne: 'You’re in · 1 step left',
        badgeSteps: 'You’re in · {n} steps left',
        badgeWaitlist: 'Waitlist',
        badgeReview: 'In review',
        badgeWithdrawn: 'Cancelled on {date}',
        badgeOver: 'Over',
        todosHeadOne: '{name} needs this before the evening.',
        todosHead: '{name} needs these before the evening.',
        todosDone: 'All done – thank you!',
        todoDoneOn: 'Done on {date}',
        openLink: 'Open link',
        confirmTodos: 'Confirm',
        todosSaved: 'Saved – thank you!',
        cancelSpot: 'Cancel my spot',
        leaveWaitlist: 'Leave the waitlist',
        withdraw: 'Withdraw',
        askSpot: 'Cancel your spot at {name}?',
        askSpotNote: 'It can go to someone on the waitlist. You can’t undo this.',
        ask: 'Withdraw from the evening at {name}?',
        askNote: 'You can’t undo this.',
        keepSpot: 'Keep my spot',
        yesCancel: 'Yes, cancel',
        neverMind: 'Never mind',
        yesWithdraw: 'Yes, withdraw',
        saving: 'Saving…',
        saved: 'Done – you’ve cancelled this evening. Thanks for letting us know!',
        error: 'That didn’t work. Please try again, or write to us at {email}.',
        helpTitle: 'Can’t make it?',
        helpText: 'Cancel here, up to the day of the evening. The sooner you do, the better the chance someone from the waitlist can still go.',
        helpContact: 'Questions? Write to {email}.',
        appTitle: 'Your application',
        appSent: 'Sent {date}',
        appPickedOne: '1 evening picked',
        appPicked: '{n} evenings picked',
        appCv: 'CV on file',
        invalidTitle: 'This link doesn’t work.',
        invalid: 'Please use the link from our email, or write to us at {email}.',
        sampleTitle: 'Sample link',
        sample: 'This is the sample link from a test mail – each recipient sees their own registration here.',
    },
    onboarding: {
        liTitle: 'Share it on LinkedIn', liOptional: 'Optional', liPostTitle: 'Your new joiner post',
        liLead: 'Tell your network you joined. The picture is made here with your photo and name; download it and add it to a LinkedIn post.',
        liName: 'Name', liLine1: 'Role', liLine1Default: 'New member at Coding for Change',
        liLine2: 'Studies (optional)', liLine2Placeholder: 'e.g. M.Sc. Informatics, TUM',
        liPhotoChoose: 'Choose a photo', liPhotoChange: 'Use another photo', liDownloadPost: 'Download post',
        liPhotoNote: 'The picture is made in your browser. A photo you pick here is not uploaded.',
        liFailed: 'The template could not be loaded. Please reload the page.',
        liBannerTitle: 'Profile banner', liBannerText: 'Set it as the background picture of your LinkedIn profile.',
        liDownloadBanner: 'Download banner',
        hello: 'Welcome, {name}', statProgress: 'Progress', statSteps: '{done} of {total} steps done',
        statSent: 'Sent', statOpen: 'Open', statOn: 'on {date}', statFormHint: 'Fill in the form below',
        statLeft: '{n} still open', statAllDone: 'All done',
        kicker: 'Coding for Change · New members',
        title: 'Welcome on board',
        signedInAs: 'Signed in as {email}',
        signOut: 'Sign out',
        signingOut: 'Signing out…',
        signedOutTitle: 'Your onboarding',
        signedOutLead:
            'This page is for new members of Coding for Change. Sign in with your new @codingforchange.com account to see your form, your to-dos and your documents.',
        signIn: 'Sign in with Google',
        signInNote: 'Your address and first password are on the sheet the board gave you. Trouble signing in? Write to {email}.',
        unavailable: 'Your onboarding page can’t be loaded right now. Please try again in a moment, or write to us at {email}.',
        formTitle: 'About you',
        formLead:
            'This goes to the board. If you agree, it also becomes your profile on our Team page, once the board has looked at it.',
        formSentOn: 'Sent on {date}. Send it again any time to change your details.',
        formChange: 'Change my details',
        formCancel: 'Cancel',
        formThanks: 'Thank you, the board has your details.',
        githubInvalid: 'That is not a GitHub username. Use letters, digits and single hyphens, for example octocat.',
        linkedinInvalid: 'Please paste the link to your LinkedIn profile, for example https://www.linkedin.com/in/your-name.',
        profileDraft: 'Your profile is waiting for the board. It appears on the Team page once they publish it.',
        profileLive: 'Your profile is on the Team page.',
        todosTitle: 'Your to-dos',
        todosLead: 'Tick each one once it is done. You can take a tick back.',
        todoDoneOn: 'Done on {date}',
        openLink: 'Open link',
        todoError: 'That did not save. Please try again.',
        docsTitle: 'Your documents',
        docsLead: 'Please read and sign these.',
        docsHint: 'Signing opens our signing service in a new tab. When you are done, come back to this tab: it updates by itself.',
        signStart: 'Read and sign',
        signContinue: 'Continue signing',
        signAgain: 'Sign again',
        signOpening: 'Opening…',
        signError: 'The signing page could not be opened. Please try again in a few minutes.',
        signUnavailable: 'Signing is not available at the moment. Please try again later or write to us at {email}.',
        signBlocked: 'Your browser did not open a new tab.',
        signOpenLink: 'Open the signing page',
        docStatus: {
            not_started: 'Not signed yet',
            pending: 'Started',
            opened: 'Opened',
            completed: 'Signed on {date}',
            declined: 'Declined',
            expired: 'Expired',
        },
        doneTitle: 'All done on your side. Thank you!',
        doneText: 'The board still sets up a few things for you and will be in touch.',
        contact: 'Questions? Write to us at {email}.',
    },
    techtourNda: {
        kicker: 'Tech Tour · McKinsey QuantumBlack',
        title: 'Confidentiality agreement',
        lead: 'McKinsey asks everyone coming to its Tech Tour evening to take note of this agreement. You confirm that with the tick box on your own Tech Tour page – the link in our email.',
        versions: 'Read in',
        german: 'German',
        english: 'English (applies)',
    },
    aboutPage: {
        valuesTitle: 'What we care about',
        values: [
            { title: 'Real work, real stakes', text: 'No toy projects. Everything we build goes into production and gets used by real people.' },
            { title: 'Craft over credit', text: 'We ship things we are proud to put our names on — documented, maintainable, handed over cleanly.' },
            { title: 'Open to every discipline', text: 'Great software needs more than engineers. Product, design, comms and operations shape every project.' },
            { title: 'Impact you can point at', text: 'Success is measured by what changes for our partner and the people they serve — not by lines of code.' },
        ],
    },
    partner: {
        kicker: '~/for-ngos',
        fallbackTitle: 'What is your hardest problem?',
        fallbackTitlePixel: 'hardest',
        fallbackLead: 'Let’s find a digital solution – together and free of charge.',
        about: 'We are students from TUM, LMU and HM. As a non-profit association we build software for NGOs as volunteers – from the first idea to running it.',
        talkCta: 'Book a first talk',
    },
    notFound: {
        kicker: 'Error 404',
        title: 'This page wandered off',
        lead: "The page you're looking for doesn't exist or may have moved — but there's plenty more to explore. Let's get you back on track.",
        backHome: 'Back to home',
        helpfulLinks: 'Or head somewhere useful',
        projects: 'Our projects',
        ngos: 'For NGOs',
        join: 'Join us',
    },
};

const de: Translations = {
    nav: {
        home: 'Start', events: 'Events', projects: 'Projekte',
        partners: 'Partner', team: 'Team', blog: 'Blog', qa: 'F&A', join: 'Mitmachen', contact: 'Kontakt',
        ngos: 'NGOs', techtour: 'TechTour 2026',
        applyBar: 'Bewerbungen für {round} sind offen – bis 30. Oktober',
        applyBarShort: 'Bewerbung bis 30. Okt. offen',
        applyBarCta: 'Jetzt bewerben',
    },
    common: {
        learnMore: 'Mehr erfahren', partner: 'Partner:', at: 'um',
        enterThreeD: '3D-Modus starten', exitThreeD: '3D-Modus beenden',
        unavailable: 'Inhalt nicht verfügbar.',
        close: 'Schließen',
    },
    landing: {
        heroTitle: 'Wir holen NGOs',
        heroTitleDim: 'aus der digitalen Steinzeit.',
        heroTitleSlip: 'Wir holen NGOs aus Excel.',
        heroTitlePixel: 'Steinzeit.',
        heroLead: 'Studierende aus München bauen kostenlos Software für gemeinnützige Organisationen.',
        heroCtaPrimary: 'Projekt anfragen',
        heroCtaSecondary: 'Mitglied werden',
        photoAlt: 'Studierende an Laptops beim Hackathon von Coding for Change bei Picus Capital',
        photoCaption: 'Community-Event, München',
        photoCaptions: ['Hackathon bei Picus Capital', 'Intro Day beim TUM Think Tank', 'Tech-Tour-Abend bei QuantCo'],
        partnersLabel: 'Partner & Organisationen',
        statement: 'NGOs haben die Mission.',
        statementDim: 'Wir haben die Menschen, die sie digital umsetzen – ausgewählt, betreut und ehrenamtlich.',
        statWeeks: 'Wochen vom Erstgespräch bis zur Übergabe',
        statEvents: 'organisierte Events',
        labels: { ways: '~/mitmachen', projects: '~/projekte', process: '~/so-arbeiten-wir' },
        waysTitle: 'Drei Wege zu uns.',
        ways: {
            ngo: {
                label: 'für NGOs',
                title: 'Ihr habt ein Problem, das Software lösen kann.',
                text: 'Ein Studierenden-Team baut eure Lösung in einem Semester – kostenlos und mit Übergabe.',
                cta: 'Projekt anfragen',
            },
            students: {
                label: 'für Studierende',
                title: 'Du willst Software bauen, die wirklich genutzt wird.',
                text: 'Echte Nutzer, echte Verantwortung, ein starkes Netzwerk. Bewerbungsrunden gibt es jedes Semester.',
                cta: 'Mitglied werden',
            },
            companies: {
                label: 'für Unternehmen',
                title: 'Ihr wollt Talente kennenlernen und Wirkung zeigen.',
                text: 'Als Partner unterstützt ihr unsere Projekte, richtet einen Abend der TechTour aus und trefft unsere Mitglieder.',
                cta: 'Partner werden',
            },
        },
        processCta: 'Projekt anfragen',
        closingClaim: 'Gute Software ist kein Privileg.',
        closingText: 'Für NGOs, Studierende und Unternehmen, die das genauso sehen.',
        closingNgo: 'Projekt anfragen',
        closingJoin: 'Mitglied werden',
        closingPartner: 'Partner werden',
    },
    pages: {
        voicesLabel: '~/stimmen',
        voicesTitle: 'Was andere über uns sagen.',
        faq: {
            ngoTitle: 'Fragen von NGOs.',
            joinTitle: 'Fragen zur Mitgliedschaft.',
            all: 'Alle Fragen',
            groups: { projects: 'Für NGOs', membership: 'Für Studierende', general: 'Allgemein', technical: 'Technik' },
        },
        ngoProjectsCta: 'Bisherige Projekte',
        ngoRefsLabel: '~/referenzen',
        ngoRefsTitle: 'Was wir bisher gebaut haben.',
        ngoFactsLabel: '~/auf-einen-blick',
        ngoFactsTitle: 'Auf einen Blick.',
        ngoFacts: [
            { label: 'Kosten', value: '0 €', note: 'für die Entwicklung, der Code gehört euch' },
            { label: 'Dauer', value: '1 Semester', note: 'vom ersten Gespräch bis zum fertigen MVP' },
            { label: 'Team', value: '3–5 Studierende', note: 'plus eine feste Projektleitung' },
            { label: 'Euer Aufwand', value: '~1 Stunde pro Woche', note: 'eine feste Ansprechperson bei euch' },
            { label: 'Hosting', value: 'Deutschland', note: 'DSGVO-konform, auf Servern in Deutschland' },
            { label: 'Vertraulichkeit', value: 'NDA', note: 'unterschrieben vor Projektstart' },
        ],
        ngoBookLabel: '~/erstgespräch',
        ngoBookTitle: 'Erstgespräch buchen.',
        ngoBookText: '30 Minuten, kostenlos und unverbindlich: Erzählt uns, was ihr braucht, und wir schauen gemeinsam, ob wir helfen können.',
        recognitionLabel: '~/wirkung',
        recognitionTitle: 'Mehr über unsere Wirkung.',
        recognition: {
            press: { title: 'Süddeutsche Zeitung', text: 'Bericht über unser Projekt mit der Lebenshilfe München.', link: 'Artikel lesen' },
            startsocial: { title: 'startsocial-Stipendium', text: 'Wir sind Stipendiat 2026/27.', link: 'Zum Profil' },
            movers: { title: 'Movers of Tomorrow Award', text: 'Finalisten 2026 beim Award der Allianz Foundation.', link: 'Zum Video' },
        },
        threedLabel: '~/3d',
        threedTitle: 'Lieber die szenische Route?',
        threedText: 'Unsere Seite gibt es auch in 3D: ein Retro-Computer auf einem Schreibtisch, den du direkt im Browser erkunden kannst.',
        threedCta: '3D-Version öffnen',
        partnersKicker: '~/für-unternehmen',
        partnersTitle: 'Talente treffen. Wirkung zeigen.',
        partnersLead: 'Lernt engagierte Studierende von TUM, LMU und HM kennen – bei Events in euren Räumen.',
        partnersCta: 'Partner werden',
        partnersFormatsCta: 'Formate ansehen',
        partnersPhotoAlt: 'Mitglieder arbeiten beim Hackathon bei Picus Capital an ihren Projekten',
        partnersEventLabel: 'Unsere Event-Partner',
        partnersFormatsLabel: '~/formate',
        partnersFormatsTitle: 'Was wir mit Partnern machen.',
        partnersHostsLabel: 'Gastgeber',
        partnersHostsMore: 'weitere',
        partnersFormats: [
            { key: 'company', title: 'Company Events', text: 'Ein Abend bei euch: Talk oder Case Study, ein Blick hinter die Kulissen und Zeit zum Kennenlernen.', alt: 'Ein voller Saal bei einem Vortrag auf einem unserer Events' },
            { key: 'community', title: 'Community Events', text: 'Ein Charity-Mario-Kart-Turnier mit 100+ Anmeldungen, Poker Nights und mehr – locker, mit den richtigen Leuten im Raum.', alt: 'Zwei Mitglieder im Gespräch beim Community-Abend bei CHECK24' },
            { key: 'hackathon', title: 'Hackathons', text: 'Einen Tag lang bauen – bei euch im Büro, in gemischten Teams aus unseren Mitgliedern.', alt: 'Studierende programmieren beim Hackathon bei Picus Capital' },
        ],
        partnersWallLabel: '~/partner',
        partnersWallTitle: 'Wer uns schon unterstützt.',
        partnersTalentLabel: '~/talente',
        partnersTalentTitle: 'Wer bei uns baut.',
        partnersFigures: [
            { value: '80 %', label: 'MINT-Studiengänge' },
            { value: '10+', label: 'organisierte Events' },
        ],
        partnersUniLabel: 'Hochschule',
        partnersDegreeLabel: 'Studiengang',
        partnersUnis: { tum: 'TUM', lmu: 'LMU', other: 'Andere' },
        partnersDegrees: { cs: 'Informatik', is: 'Wirtschaftsinformatik', business: 'BWL & andere' },
        partnersTeamCta: 'Das Team ansehen',
        contactAsideTitle: 'Weitere Wege zu uns',
    },
    process: {
        kicker: 'So funktioniert es',
        heading: 'Wie wir mit NGOs arbeiten.',
        intro: 'Vom Erstgespräch bis zur fertigen Software in einem Semester.',
        steps: [
            {
                timing: 'Woche 0',
                title: 'Erstgespräch',
                text: 'Ihr erzählt uns von eurem Problem – 30 Minuten, kostenlos und unverbindlich.',
            },
            {
                timing: 'Woche 2',
                title: 'Klickbares Mock-up',
                text: 'Ein erster klickbarer Entwurf, den wir mit euch anpassen, bis er passt.',
            },
            {
                timing: 'Woche 8',
                title: 'Funktionierendes MVP',
                text: 'Die Kernfunktionen laufen – euer Team testet früh und steuert mit.',
            },
            {
                timing: 'Woche 12',
                title: 'Fertiges Produkt',
                text: 'Getestet, dokumentiert, übergeben – und wir bleiben für die Wartung an Bord.',
            },
        ],
    },
    projects: {
        title: 'Projekte', subtitle: 'Technologie für das Gemeinwohl',
        intro: 'Wir bauen Software für NGOs, die wirklich etwas verändert – von Studierendenteams, gemeinsam mit unseren Partnern.',
        viewAll: 'Alle Projekte ansehen',
        status: { active: 'Aktiv', completed: 'Abgeschlossen', recruiting: 'Team gesucht' },
    },
    projectDetail: {
        back: 'Alle Projekte', problem: 'Das Problem', approach: 'Unser Vorgehen',
        outcome: 'Was wir geliefert haben', impact: 'Wirkung', stack: 'Gebaut mit', links: 'Links',
        timeline: 'Ablauf', team: 'Das Team', partnerLabel: 'Partner', status: 'Status',
    },
    caseStudy: {
        chooseKicker: 'Zwei Perspektiven',
        chooseTitle: 'Wie möchten Sie es lesen?',
        technicalCardTitle: 'Technischer Deep-Dive',
        technicalCardText: 'Wie wir es gebaut haben – das Problem, unser Vorgehen und der Stack. Ideal, wenn du als Studierende:r übers Mitmachen nachdenkst.',
        impactCardTitle: 'Impact-Story',
        impactCardText: 'Was ein solches Projekt für Ihre Organisation bedeuten könnte. Ideal, wenn Sie als NGO eine Partnerschaft erwägen.',
        technicalLabel: 'Technischer Deep-Dive',
        impactLabel: 'Impact-Story',
        joinHeading: 'Lust, so etwas zu bauen?',
        joinText: 'Als Mitglied baust du genau solche Software: im Team, für einen echten Partner und für Menschen, die sie jeden Tag nutzen.',
        joinButton: 'Mitglied werden',
        challengeHeading: 'Die Herausforderung',
        solutionHeading: 'Was wir gebaut haben',
        resultsHeading: 'Die Wirkung',
        workingHeading: 'Zusammenarbeit mit uns',
        workingPoints: [
            'Kostenlos – finanziert durch unsere universitäre Anbindung und unsere Partner',
            'Geliefert in einem Semester von einem festen Studierendenteam',
            'Das Ergebnis gehört Ihnen – dokumentiert, übergeben, kein Lock-in',
        ],
        partnerLink: 'So funktioniert eine Partnerschaft',
        faqHeading: 'Fragen von NGOs',
        eyebrow: 'Fallstudie',
        teamLink: 'Das ganze Team kennenlernen',
        moreProjects: 'Alle Projekte ansehen',
        bookHeading: 'Haben Sie ein ähnliches Problem?',
        bookText: 'Erzählen Sie uns davon: Buchen Sie einen Termin, und wir schauen gemeinsam, ob wir helfen können.',
        pressLabel: 'Bekannt aus',
        pressRead: 'Artikel lesen',
        stepDone: 'erledigt',
        stepNow: 'läuft gerade',
        stepNext: 'als Nächstes',
        kickerProgress: '~/projektstand',
        kickerTeam: '~/team',
        kickerPress: '~/presse',
    },
    events: {
        kicker: '~/events', title: 'Events',
        intro: 'Firmenabende, Talks und Community-Abende in München. Manche sind offen für alle Studierenden, manche nur für Mitglieder.',
        heroAlt: 'Studierende jubeln beim Mario-Kart-Turnier bei CHECK24',
        heroCaption: 'Mario-Kart-Turnier bei CHECK24, August 2026',
        upcoming: 'Demnächst.', filterLabel: 'Events filtern',
        filters: { all: 'Alle', company: 'Firmenabende', talk: 'Talks', community: 'Community' },
        noneForFilter: 'In dieser Kategorie steht gerade nichts an.',
        pastKicker: '~/vergangene-events', past: 'Was wir bisher gemacht haben.',
        emptyTitle: 'Gerade steht nichts an',
        emptyText: 'Neue Events sind in Planung. Du hast eine Idee für eins? Lass uns reden.',
        emptyCta: 'Kontakt aufnehmen',
        nextUp: 'Als Nächstes', nextUpBadge: 'Nächstes',
        categories: { company: 'Firmenabend', talk: 'Talk', community: 'Community', series: 'Event-Reihe' },
        audience: { everyone: 'Offen', students: 'Offen', members: 'Mitglieder' },
        audienceFact: { everyone: 'Alle', students: 'Alle Studierenden', members: 'Nur Mitglieder' },
        evenings: '{n} Abende', evening: '1 Abend', spots: '{n} Plätze',
        status: {
            selectOpen: 'Bewerbung offen', signupOpen: 'Anmeldung offen', externalOpen: 'Anmeldung offen',
            soon: 'Öffnet bald',
            selectClosed: 'Bewerbung geschlossen', signupClosed: 'Anmeldung geschlossen',
            externalClosed: 'Anmeldung geschlossen',
            past: 'Rückblick online',
        },
        listStatus: { until: 'bis {date}', from: 'ab {date}', hearBack: 'Rückmeldung bis {date}' },
        applyUntil: 'Bewerben bis *{date}*', signupUntil: 'Anmelden bis *{date}*', hearBack: 'Rückmeldung bis *{date}*',
        noApplication: 'Keine Bewerbung nötig', confirmedNow: 'Platz *sofort* bestätigt',
        providerConfirms: '{provider} bestätigt deinen Platz sofort',
        opensSelect: 'Bewerbung ab *{date}*', opensSignup: 'Anmeldung ab *{date}*', opensExternal: 'Anmeldung ab *{date}*',
        cta: {
            apply: 'Bewerben →', signup: 'Anmelden →', details: 'Details →',
            applyNow: 'Jetzt bewerben', signupNow: 'Anmelden', recap: 'Rückblick →',
            recapPhotos: 'Rückblick und Fotos →',
        },
        register: { luma: 'Auf Luma anmelden ↗', 'google-forms': 'Über Google Forms anmelden ↗', other: 'Anmelden ↗' },
        providers: { luma: 'Luma', 'google-forms': 'Google Forms', other: '' },
        back: '← Alle Events',
        facts: { when: 'Wann', where: 'Wo', format: 'Format', who: 'Wer kann kommen' },
        via: 'über {provider}',
        expectKicker: { evening: '~/der-abend', day: '~/der-tag' },
        expectTitle: 'Was dich erwartet.', theEvening: 'Der Abend', theDay: 'Der Tag',
        goodFit: 'Passt zu dir, wenn du', program: 'Ablauf',
        registerKicker: '~/anmeldung', registerSelect: 'Bewirb dich für einen Platz.', registerSignup: 'Melde dich an.',
        nextSteps: 'Wie es weitergeht',
        recapKicker: '~/bisher', recapTitle: 'Es wird großartig.',
        recapLead: 'Glaub nicht nur uns. So sahen unsere letzten Abende aus.',
        recapTitlePast: 'Es war großartig.',
        recapLeadPast: 'Und so sahen unsere anderen Abende aus.',
        photosKicker: '~/fotos', photosTitle: 'So war es.',
        photosRegion: 'Fotos von vergangenen Events', prevPhotos: 'Vorherige Fotos', nextPhotos: 'Nächste Fotos',
        allPast: 'Alle vergangenen Events →', tookPlace: 'Hat am {date} stattgefunden.',
        formUnavailable: 'Das Formular konnte nicht geladen werden. Versuch es später noch einmal oder schreib an info@codingforchange.com.',
        metaTitle: 'Events – Coding for Change',
        metaDescription: 'Firmenabende, Talks, Hackathons und Community-Abende in München – manche offen für alle Studierenden, manche für Mitglieder.',
        manage: {
            metaTitle: 'Deine Anmeldung – Coding for Change',
            back: '← Zur Eventseite',
            kicker: 'Deine Anmeldung',
            sent: 'gesendet am {date}',
            titleIn: 'Hi {name}, du bist dabei.',
            titleWaitlist: 'Hi {name}, du stehst auf der Warteliste.',
            titleReview: 'Hi {name}, deine Bewerbung ist eingegangen.',
            titleRegistered: 'Hi {name}, du bist angemeldet.',
            leadIn: 'Du musst nichts weiter tun – bis bald!',
            leadWaitlist: 'Wir schreiben dir, wenn ein Platz frei wird.',
            leadReview: 'Du hörst bis *{date}* von uns.',
            leadDeciding: 'Wir schreiben dir, sobald entschieden ist.',
            cancelledTitle: 'Du hast dich abgemeldet.',
            cancelledLead: 'Danke, dass du Bescheid gibst – wir hoffen, dich bei einem anderen Event zu sehen.',
            overTitle: 'Das Event hat schon begonnen.',
            over: 'Abmelden geht hier nicht mehr. Fragen? Schreib uns an {email}.',
            badgeIn: 'Du bist dabei',
            badgeWaitlist: 'Warteliste',
            badgeReview: 'In Prüfung',
            badgeRegistered: 'Angemeldet',
            badgeCancelled: 'Abgemeldet am {date}',
            badgeOver: 'Hat begonnen',
            cancel: 'Vom Event abmelden',
            ask: 'Willst du dich wirklich abmelden?',
            askNote: 'Das lässt sich nicht rückgängig machen.',
            keep: 'Angemeldet bleiben',
            yesCancel: 'Ja, abmelden',
            saving: 'Wird gespeichert …',
            note: 'Bitte sag so früh wie möglich ab. Ab *{when}* – weniger als 36 Stunden vorher – gilt eine Absage als kurzfristig und kann dazu führen, dass wir dich für zukünftige Events sperren.',
            lateTitle: 'Das Event beginnt in weniger als 36 Stunden.',
            late: 'Eine Absage ist jetzt kurzfristig und kann dazu führen, dass wir dich für zukünftige Events sperren. Wenn du wirklich nicht kannst, sag bitte trotzdem ab – das ist besser, als einfach nicht zu kommen.',
            when: '{day} um {time} Uhr',
            error: 'Das hat nicht geklappt. Versuch es bitte noch einmal oder schreib uns an {email}.',
            invalidTitle: 'Dieser Link funktioniert nicht.',
            invalid: 'Nutz bitte den Link aus unserer E-Mail oder schreib uns an {email}.',
        },
    },
    team: {
        title: 'Die Menschen hinter Coding for Change', subtitle: '~/team',
        intro: 'Studierende von TUM, LMU und HM, die in ihrer Freizeit Software für gemeinnützige Organisationen bauen.',
        experienceTitle: 'Stationen unserer Mitglieder',
        advisersTitle: 'Beirat',
        joinTileHint: 'Wir wachsen – komm dazu',
        projectTeamsTitle: 'Projektteams',
        projectTeamsIntro: 'Wer was baut: ein Team pro NGO-Partner.',
        moreTitle: 'Weitere Mitglieder',
        moreText: 'Weitere Mitglieder entwickeln mit uns Software für NGOs, mit Stationen bei:',
        statMembers: 'Mitglieder',
        statNgos: 'NGO-Partner',
    },
    qa: {
        title: 'F&A', subtitle: 'Häufig Gestellte Fragen',
        intro: 'Hier finden Sie Antworten auf häufige Fragen zu Coding for Change.',
    },
    studentHome: {
        heroTitle: 'Entwickle Software für eine NGO. Noch dieses Semester.',
        heroLead:
            'Werde Teil eines Studierenden-Teams in München, liefere ein Produkt, das eine NGO wirklich nutzt, und lerne in zwei Monaten mehr als in jeder Vorlesung. Egal, was du studierst.',
        projectsSubtitle: 'Woran du arbeiten würdest',
        projectsTitle: 'Echte Produkte für echte Non-Profits',
        projectsIntro:
            'Jedes Projekt ist ein Produkt, das eine NGO im Alltag nutzt. Das haben frühere Teams gebaut.',
        ngoText:
            'Sie sind eine NGO mit einem Problem, das es zu lösen lohnt? Erzählen Sie uns davon – wir starten mit einem lockeren 30-Minuten-Gespräch, kostenlos und unverbindlich.',
        ngoCta: 'Partner werden',
        metaTitle: 'Mitmachen bei Coding for Change – Bewerbungen für Winter 2026/27 offen',
        metaDescription:
            'Entwickle Software für eine NGO – im Studierenden-Team in München. Bewerbungen für die Runde Winter 2026/27 sind bis 30. Oktober 2026 offen: etwa fünf Stunden pro Woche, jeder Studiengang.',
    },
    join: {
        title: 'Bau Software, die zählt',
        lead: 'Werde Teil einer Community ambitionierter Studierender, die echte Software für gemeinnützige Organisationen bauen\u00a0– und lern die Menschen und Unternehmen kennen, die Münchens Tech-Szene prägen.',
        howItWorks: 'So läuft’s ab',
        slides: {
            label: 'Momente von unseren Events',
            goTo: 'Foto {n} zeigen',
            items: {
                marioKart: {
                    caption: 'hier haben wir das CHECK24-Team im Mario-Kart-Turnier herausgefordert',
                    alt: 'Studierende feuern beim Mario-Kart-Turnier bei CHECK24 an',
                    posterAlt: 'Event-Poster: Mario-Kart-Turnier bei CHECK24',
                },
                hackathon: {
                    caption: 'hier haben wir ein Wochenende lang beim Mini-Hackathon gebaut',
                    alt: 'Mitglieder an einem langen Tisch beim Mini-Hackathon',
                },
                changemakerChat: {
                    caption: 'hier war der Ex-CEO der Welthungerhilfe bei unserem Chat zu Gast',
                    alt: 'Gesprächsrunde mit dem Ex-CEO der Welthungerhilfe im TUM Think Tank',
                    posterAlt: 'Event-Poster: Chat mit Till Wahnbaeck',
                },
            },
        },
        status: { upcoming: 'Offen ab 5. Okt.', open: 'Offen bis 30. Okt.', closed: 'Bewerbung geschlossen' },
        countdown: {
            opensIn: { one: 'morgen', other: 'in {n} Tagen' },
            closesIn: { one: 'letzter Tag', other: 'noch {n} Tage' },
        },
        cta: { upcoming: 'Benachrichtigen lassen', open: 'Jetzt bewerben', closed: 'Für die nächste Runde vormerken' },
        expect: {
            kicker: 'Was dich erwartet',
            heading: 'Mehr als ein Nebenprojekt',
            lead: 'Ein Semester bei uns heißt: echte Software bauen, Leute kennenlernen, die du nicht mehr missen willst, und Münchens Tech-Unternehmen von innen sehen.',
            items: {
                projects: {
                    title: 'Projektarbeit',
                    text: 'Bau im kleinen Team Software für eine gemeinnützige Organisation\u00a0– vom ersten Gespräch bis zum Launch.',
                    alt: 'Mitglieder stellen dem Team der Lebenshilfe München ihre App vor',
                },
                community: {
                    title: 'Community-Events',
                    text: 'Hackathons, Talks, Socials\u00a0– und ab und zu ein Mario-Kart-Turnier.',
                    alt: 'Mitglieder an einem langen Tisch hören einem Vortrag zu',
                },
                companies: {
                    title: 'Firmenbesuche',
                    text: 'Ein Blick hinter die Kulissen von Münchens Top-Tech-Unternehmen.',
                    alt: 'Ein voller Raum mit Studierenden bei einer Präsentation von Coding for Change',
                },
            },
        },
        ways: {
            kicker: 'So bringst du dich ein',
            heading: 'Zwei Wege, etwas zu bewegen',
            items: {
                projects: {
                    label: 'Projekte',
                    title: 'Bau Software, auf die sich Menschen verlassen',
                    text: 'Im kleinen Team nimmst du dir ein echtes Problem einer gemeinnützigen Organisation vor und machst daraus ein Produkt, das jeden Tag genutzt wird.',
                    points: [
                        'Team und Projekt passend zu deinen Skills',
                        'Rund fünf Stunden pro Woche\u00a0– inklusive Team-Meeting',
                        'Bisherige Partner: Lebenshilfe, Cycling Without Age, edunovo',
                    ],
                },
                taskForce: {
                    label: 'Task Force',
                    title: 'Führ den Club wie ein Startup',
                    text: 'Hinter jedem Projekt, jedem Event und jeder Partnerschaft steht die Task Force\u00a0– die Leute, die Coding for Change möglich machen.',
                    points: [
                        'Hol Top-Tech-Unternehmen an Bord und organisiere Hackathons',
                        'Finde NGOs und die Probleme, die sich zu lösen lohnen',
                        'Verantworte Recht und Finanzen eines eingetragenen Vereins',
                    ],
                },
            },
            contactLabel: 'Fragen? Melde dich!',
            contactLink: '{name} auf LinkedIn',
        },
        process: { kicker: 'Bewerbung', heading: 'In drei Schritten zum ersten Projekt' },
        showcase: {
            kicker: 'Was du bauen kannst',
            forNgo: 'für {ngo}',
            link: 'Zur Case Study',
            alt: '{title} auf Laptop und Handy',
        },
        steps: {
            apply: {
                timing: '5.–30. Okt. 2026',
                title: 'Bewerben',
                text: 'Ein paar Fragen zu dir und dein Lebenslauf.',
            },
            interview: {
                timing: '2.–8. Nov. 2026',
                title: 'Interview',
                text: 'Ein Gespräch und eine kleine praktische Challenge.',
            },
            admission: {
                timing: '9.–11. Nov. 2026',
                title: 'Du bist dabei',
                text: 'Lern beim New-Joiner-Event die anderen kennen und finde dein Team.',
            },
        },
        stepNow: 'Jetzt',
        closing: {
            heading: 'Dein erstes Projekt beginnt hier',
            text: {
                upcoming: 'Die Bewerbung startet am 5. Oktober. Trag dich ein\u00a0– wir sagen dir Bescheid, sobald das Formular online ist.',
                open: 'Bewerbungsschluss ist der 30. Oktober um 23:59 Uhr.',
                closed: 'Diese Runde ist vorbei. Trag dich ein und erfahre als Erste:r, wenn die Bewerbung wieder öffnet.',
            },
        },
        apply: {
            back: 'Alles zum Mitmachen',
            title: 'Bewirb dich für {round}',
            lead: {
                upcoming: 'Das Formular öffnet am 5. Oktober.',
                open: 'Nimm dir Zeit für deine Antworten\u00a0– und halte deinen Lebenslauf als PDF bereit.',
                closed: 'Die Bewerbung für diese Runde ist geschlossen.',
            },
            contact: 'Fragen zur Bewerbung? Schreib uns an {email}.',
            sectionAbout: 'Über dich',
            sectionApplication: 'Deine Bewerbung',
            draftNote:
                'Deine Antworten werden automatisch in diesem Browser gespeichert, du kannst also später weitermachen – bei uns kommt nichts an, bevor du das Formular abschickst.',
        },
        speedrun: {
            title: 'Speedrun deine Bewerbung',
            meta: '{round} · endet Sa, 31. Okt, 23:59',
            lead: 'Du skippst das Screening – kein Lebenslauf, keine langen Texte. Stattdessen lernen wir uns in einem entspannten, persönlichen Gespräch kennen.',
            success: 'Danke, {firstName}! Wir melden uns bis Sonntag, 1. November.',
            questions: {
                hours: 'Wie viel Zeit kannst du realistisch pro Woche investieren?',
                hoursOptions: {
                    under3: 'weniger als 3h',
                    from3to5: '3–5h',
                    from5to7: '5–7h',
                    over7: '7h+',
                },
            },
        },
        loadingForm: 'Formular wird geladen…',
        formUnavailable:
            'Das Bewerbungsformular ist derzeit nicht verfügbar. Bitte schreib uns direkt.',
        waitlistTitle: 'Bewerbungen sind derzeit geschlossen',
        waitlistLead:
            'Trag dich ein und erfahre als Erste:r, wenn die Bewerbungen wieder öffnen\u00a0– wir schreiben dir sofort, sobald es so weit ist.',
        upcomingTitle: 'Bewerbungen sind ab 5. Oktober möglich',
        upcomingLead:
            'Trag dich ein\u00a0– wir sagen dir Bescheid, sobald das Formular online ist.',
        waitlistEmailLabel: 'E-Mail:',
        waitlistEmailPlaceholder: 'du@beispiel.de',
        waitlistButton: 'Benachrichtigt mich',
        waitlistSubmitting: 'Wird eingetragen…',
        waitlistSuccess:
            'Du stehst auf der Liste! Wir schreiben dir, sobald die Bewerbung öffnet.',
        waitlistError:
            'Etwas ist schiefgelaufen. Bitte versuche es erneut oder schreib uns direkt.',
    },
    contact: {
        title: 'Kontakt',
        intro: 'Ob NGO auf der Suche nach jemandem, der ein kniffliges Problem mithilfe von Technologie löst, oder einfach neugierig auf unsere Arbeit – wir freuen uns, von Ihnen zu hören!',
        nameLabel: 'Ihr Name:', namePlaceholder: 'Name',
        emailLabel: 'E-Mail:', emailPlaceholder: 'E-Mail',
        orgLabel: 'Organisation/NGO (optional):', orgPlaceholder: 'Name der Organisation oder NGO',
        messageLabel: 'Nachricht:', messagePlaceholder: 'Nachricht',
        sendMessage: 'Nachricht senden',
        emailClientNote: 'Damit wird Ihr E-Mail-Programm geöffnet, um die Nachricht zu senden',
        requiredNote: '* = Pflichtfeld',
        submitting: 'Wird gesendet…',
        sendError:
            'Beim Senden Ihrer Nachricht ist etwas schiefgelaufen. Bitte versuchen Sie es erneut oder schreiben Sie uns direkt eine E-Mail.',
        loadingForm: 'Formular wird geladen…',
        formUnavailable:
            'Das Kontaktformular ist derzeit nicht verfügbar. Bitte schreiben Sie uns direkt eine E-Mail.',
        successFallback: 'Danke! Ihre Nachricht wurde gesendet.',
    },
    book: {
        title: 'Termin buchen',
        intro: 'Lieber sprechen? Wählen Sie einen passenden Slot und wir treffen uns dort.',
        fallback: 'Online-Buchung ist noch nicht eingerichtet — schreiben Sie uns und wir finden einen Termin.',
        openInNewTab: 'Buchungsseite öffnen',
        pickTime: 'Termin wählen',
    },
    talk: {
        ngoKicker: 'Für NGOs',
        ngoHeading: 'Ein Problem, das es zu lösen lohnt?',
        ngoText: 'Sie sind eine NGO und interessiert? Sprechen Sie mit uns – buchen Sie unten einen Termin und wir schauen, ob wir helfen können.',
        studentKicker: 'Für Studierende',
        studentHeading: 'Willst du etwas bewegen?',
        studentText: 'Du bist Studierende:r und brennst dafür, etwas zu bewirken? Egal welcher Hintergrund – bei Coding for Change ist etwas für dich dabei.',
        studentCta: 'Mitglied werden',
    },
    sponsors: {
        title: 'Partner', subtitle: 'Unsere Unterstützer',
        intro: 'Wir sind dankbar für die Unterstützung unserer Partner, die unsere Arbeit erst möglich machen. Interesse an einer Partnerschaft? Melden Sie sich bei uns!',
        tiers: { platinum: 'Platin', gold: 'Gold', silver: 'Silber', bronze: 'Bronze', partner: 'Partner' },
    },
    blog: {
        title: 'News', subtitle: 'Projekte, Erkenntnisse und Rückblicke unserer Teams',
        searchPlaceholder: 'Beiträge durchsuchen...', all: 'Alle',
        noPosts: 'Keine Beiträge gefunden.', back: 'Zurück zum Blog', notFound: 'Beitrag nicht gefunden.',
    },
    navbar: { title: 'Coding for Change', subtitle: 'Münchner Studierendenclub' },
    footer: {
        pages: 'Seiten', info: 'Informationen',
        home: 'Startseite', projects: 'Projekte', team: 'Team', blog: 'Blog',
        partners: 'Partner', join: 'Mitmachen', contact: 'Kontakt', qa: 'F&A', ngos: 'Für NGOs',
        events: 'Events', techtour: 'Munich TechTour',
        privacy: 'Datenschutz', imprint: 'Impressum', cookieSettings: 'Cookie-Einstellungen',
    },
    forms: {
        send: 'Absenden',
        submitting: 'Wird gesendet…',
        sendError:
            'Beim Senden ist etwas schiefgelaufen. Bitte versuche es erneut oder schreib uns direkt.',
        required: 'Pflichtfeld',
        successFallback: 'Danke! Wir haben deine Angaben erhalten.',
        chooseAtLeastOne: 'Bitte wähle mindestens eine Option.',
        opensNewTab: 'Öffnet in neuem Tab',
        linkedUnavailable: 'Dieser Teil des Formulars ist derzeit nicht verfügbar. Bitte schreib uns direkt.',
        otherPlaceholder: 'Bitte angeben',
        charCount: '{n} / {max} Zeichen',
        uploadChoose: 'PDF auswählen',
        uploadHint: 'PDF, max. 5 MB',
        uploading: 'Wird hochgeladen…',
        uploadRemove: 'Entfernen',
        uploadTooLarge: 'Die Datei ist zu groß. Das Limit sind 5 MB.',
        uploadWrongType: 'Bitte lade ein PDF hoch.',
        uploadFailed: 'Der Upload ist fehlgeschlagen. Bitte versuche es erneut.',
        photoChoose: 'Foto auswählen',
        photoHint: 'JPEG, PNG oder WebP, max. 5 MB',
        photoWrongType: 'Bitte lade ein Foto als JPEG, PNG, WebP oder GIF hoch.',
    },
    techtour: {
        statusOpen: 'Anmeldung offen',
        statusClosed: 'Anmeldung geschlossen',
        tbaCompany: 'Unternehmen wird noch bekannt gegeben',
        tentative: 'Vorläufig',
        formHeading: 'Für die TechTour anmelden',
        closedFallback:
            'Die Anmeldung für diese TechTour ist geschlossen. Folg uns auf LinkedIn, um von der nächsten zu erfahren.',
        formUnavailable:
            'Das Anmeldeformular ist derzeit nicht verfügbar. Bitte schreib uns direkt.',
        title: 'Munich Tech Tour',
        badgeOpen: 'Bewerbung offen',
        badgeClosed: 'Bewerbung geschlossen',
        kicker: 'Offene Eventreihe',
        city: 'München',
        lead: '{count} unabhängige Abende bei {count} Tech-Unternehmen – steig an jedem Stopp zu.',
        applyNote: 'Bewirb dich für einen Stopp oder alle {count}',
        until: 'bis {date}',
        numbers: ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'],
        applyCta: 'Jetzt bewerben',
        backToTour: 'Zurück zur Tour',
        hostsLabel: 'Gastgebende Unternehmen',
        routeLabel: 'Die Stopps',
        stop: 'Stopp {n}',
        stopApply: 'Für diesen Stopp bewerben',
        stopNote: 'Eigenes Event · offen für alle Studierenden',
        timeTba: 'Uhrzeit folgt',
        placeTba: 'Ort folgt',
        websiteLabel: 'Website von {company}',
        endKicker: 'Dein Stopp?',
        endTitle: 'Bewirb dich bis {date}',
        endText:
            'Such dir einen Stopp aus oder komm zu allen {count}. Jeder Abend ist ein eigenes Event, offen für alle Studierenden – egal, was du studierst.',
        draftSave: 'Speichern und später weitermachen',
        draftSaved: 'In diesem Browser gespeichert',
        draftRestored: 'Wir haben deine hier gespeicherten Antworten zurückgeholt.',
        draftClear: 'Gespeicherte Antworten löschen',
        draftCleared: 'Gespeicherte Antworten gelöscht.',
        draftNote:
            'Das Speichern legt deine Antworten nur in diesem Browser ab – bei uns kommt nichts an, bevor du das Formular abschickst.',
        stepApplyTitle: 'Bewerben',
        stepApplyText: 'bis {date}',
        stepConfirmTitle: 'Zusage bekommen',
        stepConfirmText: 'Antwort per E-Mail',
        stepJoinTitle: 'Dabei sein',
        stepJoinText: '{range}',
        sectionDetailsTitle: 'Über dich',
        attendAsk: 'Bitte kreuz nur die Abende an, an denen du wirklich dabei bist.',
    },
    techtourManage: {
        back: 'Munich Tech Tour',
        status: 'Dein Status',
        updated: 'aktualisiert am {date}',
        numbers: ['eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn'],
        hi: 'Hi {name}.',
        inOne: 'Hi {name}, du bist an einem Abend dabei.',
        inMany: 'Hi {name}, du bist an {n} Abenden dabei.',
        waitlisted: 'Hi {name}, du stehst auf der Warteliste.',
        received: 'Bewerbung eingegangen.',
        receivedLead: 'Danke, {name}. Die Firmen schauen sich die Bewerbungen gerade an.',
        dueOne: '{name} braucht vor dem Abend am {date} noch {steps} von dir.',
        dueMany: 'Für einige deiner Abende fehlen noch ein paar kurze Schritte von dir – siehe unten.',
        stepsOne: 'einen kurzen Schritt',
        stepsMany: '{n} kurze Schritte',
        restReview: 'Der Rest ist noch in Prüfung – wir schreiben dir, sobald entschieden ist.',
        restWaitlist: 'Für den Rest stehst du auf der Warteliste – wir schreiben dir, wenn ein Platz frei wird.',
        waitHint: 'Wir schreiben dir, wenn ein Platz frei wird.',
        reviewHint: 'Wir schreiben dir, sobald entschieden ist.',
        nothingElse: 'Du musst nichts weiter tun – bis bald!',
        closed: 'Deine Abende sind vorbei – hier gibt es nichts mehr zu ändern. Fragen? Schreib uns an {email}.',
        none: 'Hier steht für dich gerade nichts an. Fragen? Schreib uns an {email}.',
        allGone: 'Du hast für alle deine Abende abgesagt. Danke, dass du Bescheid gibst!',
        nextLabel: 'Du hörst von uns',
        nextValue: 'per E-Mail',
        nextNote: 'Eine E-Mail pro Abend: dabei, Warteliste oder diesmal nicht.',
        stepsLabel: 'Wo deine Bewerbung steht',
        stepApplied: 'Beworben',
        stepPick: 'Die Firmen wählen aus',
        stepNow: 'gerade jetzt',
        stepDecision: 'Entscheidung',
        stepEvenings: 'Deine Abende',
        pickedTitle: 'Deine gewählten Abende',
        badgeIn: 'Du bist dabei',
        badgeStepsOne: 'Du bist dabei · noch 1 Schritt',
        badgeSteps: 'Du bist dabei · noch {n} Schritte',
        badgeWaitlist: 'Warteliste',
        badgeReview: 'In Prüfung',
        badgeWithdrawn: 'Abgesagt am {date}',
        badgeOver: 'Vorbei',
        todosHeadOne: '{name} braucht das vor dem Abend von dir.',
        todosHead: '{name} braucht das vor dem Abend von dir.',
        todosDone: 'Alles erledigt – danke!',
        todoDoneOn: 'Erledigt am {date}',
        openLink: 'Link öffnen',
        confirmTodos: 'Bestätigen',
        todosSaved: 'Gespeichert – danke!',
        cancelSpot: 'Platz absagen',
        leaveWaitlist: 'Warteliste verlassen',
        withdraw: 'Absagen',
        askSpot: 'Deinen Platz bei {name} absagen?',
        askSpotNote: 'Er kann dann an jemanden von der Warteliste gehen. Das lässt sich nicht rückgängig machen.',
        ask: 'Für den Abend bei {name} absagen?',
        askNote: 'Das lässt sich nicht rückgängig machen.',
        keepSpot: 'Platz behalten',
        yesCancel: 'Ja, absagen',
        neverMind: 'Doch nicht',
        yesWithdraw: 'Ja, absagen',
        saving: 'Wird gespeichert …',
        saved: 'Erledigt – du hast für diesen Abend abgesagt. Danke, dass du Bescheid gibst!',
        error: 'Das hat nicht geklappt. Versuch es bitte noch einmal oder schreib uns an {email}.',
        helpTitle: 'Du kannst nicht?',
        helpText: 'Sag hier ab, bis zum Tag des Abends. Je früher, desto eher kann noch jemand von der Warteliste nachrücken.',
        helpContact: 'Fragen? Schreib uns an {email}.',
        appTitle: 'Deine Bewerbung',
        appSent: 'Gesendet am {date}',
        appPickedOne: '1 Abend gewählt',
        appPicked: '{n} Abende gewählt',
        appCv: 'Lebenslauf liegt vor',
        invalidTitle: 'Dieser Link funktioniert nicht.',
        invalid: 'Nutz bitte den Link aus unserer E-Mail oder schreib uns an {email}.',
        sampleTitle: 'Beispiel-Link',
        sample: 'Das ist der Beispiel-Link aus einer Test-Mail – alle Empfänger:innen sehen hier ihre eigene Anmeldung.',
    },
    onboarding: {
        liTitle: 'Auf LinkedIn teilen', liOptional: 'Optional', liPostTitle: 'Dein New-Joiner-Post',
        liLead: 'Erzähl deinem Netzwerk, dass du dabei bist. Das Bild entsteht hier mit deinem Foto und Namen; lade es herunter und häng es an einen LinkedIn-Post.',
        liName: 'Name', liLine1: 'Rolle', liLine1Default: 'New member at Coding for Change',
        liLine2: 'Studium (optional)', liLine2Placeholder: 'z. B. M.Sc. Informatics, TUM',
        liPhotoChoose: 'Foto auswählen', liPhotoChange: 'Anderes Foto verwenden', liDownloadPost: 'Post herunterladen',
        liPhotoNote: 'Das Bild entsteht in deinem Browser. Ein hier gewähltes Foto wird nicht hochgeladen.',
        liFailed: 'Die Vorlage konnte nicht geladen werden. Bitte lade die Seite neu.',
        liBannerTitle: 'Profilbanner', liBannerText: 'Setz es als Hintergrundbild deines LinkedIn-Profils.',
        liDownloadBanner: 'Banner herunterladen',
        hello: 'Willkommen, {name}', statProgress: 'Fortschritt', statSteps: '{done} von {total} Schritten erledigt',
        statSent: 'Gesendet', statOpen: 'Offen', statOn: 'am {date}', statFormHint: 'Fülle das Formular unten aus',
        statLeft: 'noch {n} offen', statAllDone: 'Alles erledigt',
        kicker: 'Coding for Change · Neue Mitglieder',
        title: 'Willkommen an Bord',
        signedInAs: 'Angemeldet als {email}',
        signOut: 'Abmelden',
        signingOut: 'Abmelden…',
        signedOutTitle: 'Dein Onboarding',
        signedOutLead:
            'Diese Seite ist für neue Mitglieder von Coding for Change. Melde dich mit deinem neuen @codingforchange.com-Konto an, dann siehst du dein Formular, deine To-dos und deine Dokumente.',
        signIn: 'Mit Google anmelden',
        signInNote: 'Deine Adresse und dein erstes Passwort stehen auf dem Zettel vom Vorstand. Probleme bei der Anmeldung? Schreib an {email}.',
        unavailable: 'Deine Onboarding-Seite lässt sich gerade nicht laden. Bitte versuch es gleich noch einmal oder schreib uns an {email}.',
        formTitle: 'Über dich',
        formLead:
            'Das geht an den Vorstand. Wenn du zustimmst, wird daraus auch dein Profil auf unserer Team-Seite, sobald der Vorstand es angesehen hat.',
        formSentOn: 'Gesendet am {date}. Du kannst es jederzeit noch einmal senden, um deine Angaben zu ändern.',
        formChange: 'Angaben ändern',
        formCancel: 'Abbrechen',
        formThanks: 'Danke, der Vorstand hat deine Angaben.',
        githubInvalid: 'Das ist kein GitHub-Benutzername. Erlaubt sind Buchstaben, Ziffern und einzelne Bindestriche, zum Beispiel octocat.',
        linkedinInvalid: 'Bitte füge den Link zu deinem LinkedIn-Profil ein, zum Beispiel https://www.linkedin.com/in/dein-name.',
        profileDraft: 'Dein Profil wartet auf den Vorstand. Es erscheint auf der Team-Seite, sobald er es veröffentlicht.',
        profileLive: 'Dein Profil ist auf der Team-Seite.',
        todosTitle: 'Deine To-dos',
        todosLead: 'Hak jedes ab, sobald es erledigt ist. Du kannst einen Haken auch wieder entfernen.',
        todoDoneOn: 'Erledigt am {date}',
        openLink: 'Link öffnen',
        todoError: 'Das wurde nicht gespeichert. Bitte versuch es noch einmal.',
        docsTitle: 'Deine Dokumente',
        docsLead: 'Bitte lies und unterschreib diese.',
        docsHint: 'Zum Unterschreiben öffnet sich unser Signatur-Dienst in einem neuen Tab. Wenn du fertig bist, komm zu diesem Tab zurück: Er aktualisiert sich von selbst.',
        signStart: 'Lesen und unterschreiben',
        signContinue: 'Weiter unterschreiben',
        signAgain: 'Noch einmal unterschreiben',
        signOpening: 'Wird geöffnet…',
        signError: 'Die Seite zum Unterschreiben ließ sich nicht öffnen. Bitte versuch es in ein paar Minuten noch einmal.',
        signUnavailable: 'Unterschreiben geht gerade nicht. Bitte versuch es später noch einmal oder schreib uns an {email}.',
        signBlocked: 'Dein Browser hat keinen neuen Tab geöffnet.',
        signOpenLink: 'Seite zum Unterschreiben öffnen',
        docStatus: {
            not_started: 'Noch nicht unterschrieben',
            pending: 'Begonnen',
            opened: 'Geöffnet',
            completed: 'Unterschrieben am {date}',
            declined: 'Abgelehnt',
            expired: 'Abgelaufen',
        },
        doneTitle: 'Auf deiner Seite ist alles erledigt. Danke!',
        doneText: 'Der Vorstand richtet noch ein paar Dinge für dich ein und meldet sich.',
        contact: 'Fragen? Schreib uns an {email}.',
    },
    techtourNda: {
        kicker: 'Tech Tour · McKinsey QuantumBlack',
        // Soft hyphen: on a phone the word breaks at the joint, nowhere else.
        title: 'Vertraulichkeits\u00ADerklärung',
        lead: 'McKinsey bittet alle, die zu seinem Tech-Tour-Abend kommen, diese Erklärung zur Kenntnis zu nehmen. Das bestätigst du mit dem Haken auf deiner eigenen Tech-Tour-Seite – dem Link aus unserer E-Mail.',
        versions: 'Lesen auf',
        german: 'Deutsch',
        english: 'Englisch (verbindlich)',
    },
    aboutPage: {
        valuesTitle: 'Worauf es uns ankommt',
        values: [
            { title: 'Echte Arbeit, echte Verantwortung', text: 'Keine Spielprojekte. Alles, was wir bauen, geht in Produktion und wird von echten Menschen genutzt.' },
            { title: 'Handwerk vor Anerkennung', text: 'Wir liefern Dinge, auf die wir stolz sind – dokumentiert, wartbar, sauber übergeben.' },
            { title: 'Offen für jede Disziplin', text: 'Gute Software braucht mehr als Entwickler:innen. Produkt, Design, Kommunikation und Operations prägen jedes Projekt.' },
            { title: 'Wirkung, auf die man zeigen kann', text: 'Erfolg misst sich daran, was sich für unsere Partner und die Menschen, die sie erreichen, verändert – nicht an Codezeilen.' },
        ],
    },
    partner: {
        kicker: '~/für-ngos',
        fallbackTitle: 'Was ist euer größtes Problem?',
        fallbackTitlePixel: 'größtes',
        fallbackLead: 'Lasst uns gemeinsam eine digitale Lösung finden – kostenlos.',
        about: 'Wir sind Studierende von TUM, LMU und HM. Als gemeinnütziger Verein entwickeln wir ehrenamtlich Software für NGOs – von der ersten Idee bis zum laufenden Betrieb.',
        talkCta: 'Erstgespräch buchen',
    },
    notFound: {
        kicker: 'Fehler 404',
        title: 'Diese Seite ist abhandengekommen',
        lead: 'Die gesuchte Seite existiert nicht oder wurde verschoben — es gibt aber noch viel zu entdecken. Wir bringen Sie zurück auf den richtigen Weg.',
        backHome: 'Zurück zur Startseite',
        helpfulLinks: 'Oder gehen Sie direkt weiter',
        projects: 'Unsere Projekte',
        ngos: 'Für NGOs',
        join: 'Mitmachen',
    },
};

export const translations: Record<Locale, Translations> = { en, de };
