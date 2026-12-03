import type { CollectionConfig } from 'payload';
import { contentAccess } from '../access/roles';
import { eventManageEndpoints } from '../endpoints/eventManage';
import { EVENT_TYPES, EVENT_TYPE_LABELS, slugify } from '../lib/eventDefaults';

/**
 * The events on /events and their own pages, /events/<slug>.
 *
 * Every event page is built from one template (components/showcase/EventPage
 * on the site): a head with the registration card and a square picture, the
 * key facts, "What to expect", the registration form when it runs on our
 * platform, and the "It's going to be awesome" slider with photos of past
 * events. Per event there are three switches – registration on our platform or
 * through an external link, the slider on or off, and an own page for events
 * with a design of their own (the Munich Tech Tour) – and the event type fills
 * in sensible defaults for the first two (lib/eventDefaults.ts).
 *
 * Whether an event is upcoming or past follows from its date; the page wording
 * around the content ("What to expect", "Good fit if you", …) lives in the
 * site's translation table, key `events`.
 */

/** https://… or a path on our site; empty is fine. */
const isLink = (value: unknown) => !value || /^(https?:\/\/|\/(?!\/))/i.test(String(value).trim());

type EventData = { registrationMode?: string; customDesign?: boolean; type?: string; imageKind?: string } | undefined;

const onPlatform = (data: unknown) => (data as EventData)?.registrationMode !== 'external';
const viaLink = (data: unknown) => (data as EventData)?.registrationMode === 'external';

const dateAndTime = {
  pickerAppearance: 'dayAndTime',
  timeFormat: 'HH:mm',
  timeIntervals: 15,
  displayFormat: 'd MMM yyyy, HH:mm',
} as const;

export const Events: CollectionConfig = {
  slug: 'events',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'startsAt', 'type', 'registrationMode'],
    description:
      'Every event on /events, with its own page at /events/<slug>. Upcoming or past follows from the date. Pick the type first: it fills in the defaults for registration and photos.',
  },
  defaultSort: '-startsAt',
  access: contentAccess,
  // A registrant's personal link, /api/events/manage (endpoints/eventManage.ts).
  // Here and not with the root endpoints: Payload sends every /api/events/…
  // request to this collection. No column, no migration.
  endpoints: eventManageEndpoints,
  hooks: {
    beforeValidate: [
      ({ data }) => {
        // The address follows the title unless someone set one.
        if (data && !data.slug && typeof data.title === 'string') data.slug = slugify(data.title);
        return data;
      },
    ],
  },
  fields: [
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      label: 'Address',
      validate: (value: unknown) =>
        typeof value === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)
          ? true
          : 'Lowercase letters, digits and hyphens only, e.g. "an-evening-at-manex-ai".',
      admin: {
        position: 'sidebar',
        description: 'The page is /events/<address>. Made from the title when left empty.',
      },
    },
    // Before the events template (Nov 2026) an event had a free-text date and
    // time and an "upcoming" tick. Nothing reads them any more. They stay,
    // hidden, so the previous version of the site can still read the table
    // while a deploy switches over; drop them in a later change.
    { name: 'date', type: 'text', admin: { hidden: true } },
    { name: 'time', type: 'text', admin: { hidden: true } },
    { name: 'isUpcoming', type: 'checkbox', defaultValue: true, admin: { hidden: true } },
    {
      // Nothing stored, nothing shown: applies the type's defaults when the
      // type is changed. Outside the tabs, so it also sees "Own page" switched
      // on (a tab's fields are only mounted while it is open).
      name: 'typeDefaults',
      type: 'ui',
      admin: {
        position: 'sidebar',
        components: { Field: '/components/events/EventTypeDefaults#EventTypeDefaults' },
      },
    },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Event',
          fields: [
            {
              name: 'title',
              type: 'text',
              required: true,
              localized: true,
              admin: { description: 'On the event page, and on /events unless there is a short title.' },
            },
            {
              name: 'shortTitle',
              type: 'text',
              localized: true,
              maxLength: 50,
              label: 'Short title for /events',
              admin: {
                description:
                  'Max. 50 characters, so every card on /events is one line and the same height. Empty = the title, cut after one line.',
              },
            },
            {
              name: 'type',
              type: 'select',
              required: true,
              defaultValue: 'company-evening',
              options: EVENT_TYPES.map((value) => ({ value, label: EVENT_TYPE_LABELS[value] })),
              admin: {
                description:
                  'Fills in the defaults: company evenings, hackathons and event series register on our platform, talks and community nights through an external link; the photo slider of past events is on except for hackathons and event series. Everything stays changeable.',
              },
            },
            {
              name: 'context',
              type: 'text',
              localized: true,
              label: 'Next to the type',
              admin: {
                description:
                  'Optional, shown after the type: "hosted by Manex AI", "Changemaker Chats", "Hackathon" → "Company evening · hosted by Manex AI".',
              },
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'startsAt',
                  type: 'date',
                  required: true,
                  label: 'Starts',
                  admin: { width: '50%', date: dateAndTime },
                },
                {
                  name: 'endsAt',
                  type: 'date',
                  label: 'Ends',
                  validate: (value: unknown, { data }: { data: unknown }) => {
                    const start = (data as { startsAt?: string } | undefined)?.startsAt;
                    if (!value || !start) return true;
                    return new Date(value as string).getTime() >= new Date(start).getTime()
                      ? true
                      : 'The end lies before the start.';
                  },
                  admin: {
                    width: '50%',
                    date: dateAndTime,
                    description:
                      'Optional: the end time ("10:00–20:00"), or the last day of an event over several days.',
                  },
                },
              ],
            },
            {
              name: 'dateText',
              type: 'text',
              localized: true,
              label: 'Date not fixed yet',
              admin: {
                description:
                  'Optional, e.g. "Spring 2027": shown instead of the date while it is not fixed. "Starts" still sets the order.',
              },
            },
            {
              name: 'sessions',
              type: 'number',
              min: 1,
              label: 'Evenings',
              admin: {
                condition: (data) => (data as EventData)?.type === 'series',
                description: 'How many evenings the series has ("4 evenings").',
              },
            },
            {
              name: 'location',
              type: 'text',
              required: true,
              localized: true,
              admin: { description: 'e.g. "Manex AI office, Munich".' },
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'audience',
                  type: 'radio',
                  required: true,
                  defaultValue: 'students',
                  label: 'Who can come',
                  options: [
                    { label: 'Everyone', value: 'everyone' },
                    { label: 'All students', value: 'students' },
                    { label: 'Members only', value: 'members' },
                  ],
                  admin: { width: '50%' },
                },
                {
                  name: 'spots',
                  type: 'number',
                  min: 1,
                  admin: { width: '50%', description: 'Optional, shown as "25 spots".' },
                },
              ],
            },
            {
              name: 'summary',
              type: 'textarea',
              localized: true,
              label: 'One line for the events list',
              admin: {
                description:
                  'Once it took place, on its card on /events after "Recap online": what it was about, in a few words, e.g. "we took on the CHECK24 team". Empty = just "Recap online".',
              },
            },
          ],
        },
        {
          label: 'Page',
          fields: [
            {
              name: 'description',
              type: 'textarea',
              required: true,
              localized: true,
              label: 'Intro',
              admin: { description: 'The lead under the title, one or two sentences.' },
            },
            {
              name: 'tagline',
              type: 'text',
              localized: true,
              label: 'Line under the title',
              admin: {
                description:
                  'Optional, e.g. a speaker\'s background: "Oxford PhD · Ex-CEO Welthungerhilfe · Founder of Impacc".',
              },
            },
            {
              name: 'format',
              type: 'text',
              localized: true,
              admin: { description: 'One of the key facts, e.g. "Talk, Q&A, pizza".' },
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'image',
                  type: 'upload',
                  relationTo: 'media',
                  label: 'Picture',
                  admin: {
                    width: '50%',
                    description:
                      "Square on the page, next to the title; also the picture of its row on /events. A photo here also appears in the slider at the end of other events' pages.",
                  },
                },
                {
                  name: 'imageKind',
                  type: 'radio',
                  defaultValue: 'photo',
                  label: 'The picture is',
                  options: [
                    { label: 'A poster', value: 'poster' },
                    { label: 'A logo (set on a card with the date)', value: 'logo' },
                    { label: 'A photo', value: 'photo' },
                  ],
                  admin: { width: '50%' },
                },
              ],
            },
            {
              name: 'imageCaption',
              type: 'text',
              localized: true,
              label: 'Photo caption',
              admin: {
                condition: (data) => (data as EventData)?.imageKind === 'photo',
                description: 'Optional, e.g. "Photo: hackathon for edunovo at Picus".',
              },
            },
            {
              name: 'about',
              type: 'textarea',
              localized: true,
              label: 'The evening',
              admin: {
                description: '"What to expect": a few sentences about the evening (for a hackathon: the day).',
              },
            },
            {
              name: 'goodFit',
              type: 'array',
              label: 'Good fit if you',
              labels: { singular: 'Point', plural: 'Points' },
              maxRows: 6,
              admin: {
                description: 'Each one completes "Good fit if you …", e.g. "study CS, data science, engineering or M&T".',
              },
              fields: [{ name: 'text', type: 'text', localized: true }],
            },
            {
              name: 'program',
              type: 'array',
              labels: { singular: 'Item', plural: 'Items' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'time', type: 'text', required: true, admin: { width: '25%', placeholder: '18:30' } },
                    { name: 'item', type: 'text', localized: true, admin: { width: '75%' } },
                  ],
                },
              ],
            },
            {
              name: 'recap',
              type: 'checkbox',
              defaultValue: true,
              label: 'Show photos of other events',
              admin: {
                description:
                  'A slider at the end of the page with photos of past events: "It\'s going to be awesome" before the event, "It was awesome" after it. Off by default for hackathons and event series.',
              },
            },
            {
              name: 'customDesign',
              type: 'checkbox',
              defaultValue: false,
              label: 'Own page (custom design)',
              admin: {
                description:
                  'For a bigger event with a page of its own, like the Munich Tech Tour: /events links there instead of to the template.',
              },
            },
            {
              name: 'customPage',
              type: 'text',
              label: 'Address of its page',
              validate: (value: unknown, { data }: { data: unknown }) => {
                if (!(data as EventData)?.customDesign) return true;
                if (!value) return 'Give the address of the event\'s own page, e.g. "/techtour".';
                return isLink(value) ? true : 'A path on our site ("/techtour") or a full address (https://…).';
              },
              admin: {
                condition: (data) => Boolean((data as EventData)?.customDesign),
                placeholder: '/techtour',
              },
            },
          ],
        },
        {
          label: 'Registration',
          fields: [
            {
              name: 'registrationMode',
              type: 'radio',
              required: true,
              defaultValue: 'platform',
              label: 'Registration',
              options: [
                { label: 'On our platform (a form on the page)', value: 'platform' },
                { label: 'External link (Luma, Google Forms, …)', value: 'external' },
              ],
            },
            {
              name: 'form',
              type: 'relationship',
              relationTo: 'forms',
              label: 'Registration form',
              admin: {
                condition: onPlatform,
                description:
                  'The form on the page, from Forms. Its questions (a CV upload, for example) and its confirmation email are set there. Empty = no registration on the page.',
              },
            },
            {
              name: 'provider',
              type: 'select',
              defaultValue: 'luma',
              options: [
                { label: 'Luma', value: 'luma' },
                { label: 'Google Forms', value: 'google-forms' },
                { label: 'Other', value: 'other' },
              ],
              admin: { condition: viaLink, description: 'Names the button: "Register on Luma ↗".' },
            },
            {
              name: 'link',
              type: 'group',
              label: 'Registration link',
              admin: { condition: viaLink },
              fields: [
                {
                  name: 'url',
                  type: 'text',
                  validate: (value: unknown) => (isLink(value) ? true : 'A full address (https://…).'),
                  admin: { placeholder: 'https://lu.ma/…' },
                },
                {
                  name: 'label',
                  type: 'text',
                  localized: true,
                  admin: { description: 'Optional: your own button text instead of "Register on Luma ↗".' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'opensAt',
                  type: 'date',
                  label: 'Opens',
                  admin: {
                    width: '33%',
                    date: dateAndTime,
                    description: 'Optional. Until then the event says "Opens soon".',
                  },
                },
                {
                  name: 'deadline',
                  type: 'date',
                  label: 'Apply until',
                  admin: {
                    width: '33%',
                    date: dateAndTime,
                    description: 'Optional. After it the form closes on its own.',
                  },
                },
                {
                  name: 'responseBy',
                  type: 'date',
                  label: 'People hear back by',
                  admin: {
                    width: '33%',
                    date: { pickerAppearance: 'dayOnly', displayFormat: 'd MMM yyyy' },
                    description: 'For a selection. Empty = a spot is confirmed right away.',
                  },
                },
              ],
            },
            {
              name: 'nextSteps',
              type: 'array',
              label: 'What happens next',
              labels: { singular: 'Step', plural: 'Steps' },
              admin: {
                condition: onPlatform,
                description:
                  'Next to the form, e.g. "Right away" – "Confirmation email", "By Fri, 15 Jan" – "Manex AI decides: in, waitlist or not this time". Only promise what really happens.',
              },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'when', type: 'text', localized: true, admin: { width: '35%', placeholder: 'Right away' } },
                    { name: 'text', type: 'text', localized: true, admin: { width: '65%' } },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: 'Photos',
          fields: [
            {
              name: 'gallery',
              type: 'array',
              label: 'Photos from this event',
              labels: { singular: 'Photo', plural: 'Photos' },
              admin: {
                description:
                  'Optional, for a bigger event like the Munich Tech Tour: once it took place, its page shows them under "How it went" instead of photos of other events. They also appear in the slider of other events. Wide, sharp shots of people in action, no close-ups.',
              },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'image', type: 'upload', relationTo: 'media', required: true, admin: { width: '50%' } },
                    {
                      name: 'caption',
                      type: 'text',
                      localized: true,
                      admin: {
                        width: '50%',
                        description: 'Optional, e.g. "Munich Tech Tour · Lio". Empty = the event\'s title.',
                      },
                    },
                  ],
                },
              ],
            },
            {
              name: 'logos',
              type: 'upload',
              relationTo: 'media',
              hasMany: true,
              label: 'Host logos',
              // Not shown since the cards on /events were redesigned (Dec 2026):
              // they name the hosts instead. Hidden rather than removed, so its
              // column survives; drop it with the legacy date fields.
              admin: {
                hidden: true,
                description:
                  'For an event series: the hosts\' logos, shown on its row on /events once it took place (up to four).',
              },
            },
          ],
        },
      ],
    },
  ],
};
