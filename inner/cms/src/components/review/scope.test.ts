import { describe, expect, it } from 'vitest';
import type { FormDoc, Submission } from './model';
import {
  eventKeyOf,
  eventOf,
  eventsByForm,
  eventTitleOf,
  formLabel,
  linkedForm,
  scopeOfForm,
  scopeOfSegments,
  tabsOf,
  type EventRow,
} from './scope';

// The forms as they are in the CMS: the Manex AI evening registers through its own form.
const contact: FormDoc = { id: 1, title: 'Contact' };
const application: FormDoc = { id: 2, title: 'application' };
const techtour: FormDoc = { id: 3, title: 'techtour' };
const onboarding: FormDoc = { id: 4, title: 'onboarding' };
const manex: FormDoc = { id: 5, title: 'manex-fde-evening' };
const forms = [manex, onboarding, techtour, application, contact];

const manexEvening: EventRow = {
  id: 4,
  title: 'From Code to Factory Floor: Forward Deployed Engineering at Manex AI',
  shortTitle: 'Forward Deployed Engineering at Manex AI',
  startsAt: '2026-12-17T17:00:00.000Z',
  form: 5,
};
const events: EventRow[] = [
  manexEvening,
  { id: 1, title: 'Munich Tech Tour 2026', shortTitle: null, startsAt: '2026-11-09T16:00:00.000Z', form: null },
  { id: 2, title: 'Chat with Till Wahnbaeck', shortTitle: null, startsAt: '2026-09-10T16:30:00.000Z' },
];
const byForm = eventsByForm(events);

let next = 1;
const sub = (form: FormDoc, createdAt: string): Submission => ({ id: next++, form: form.id, createdAt });

describe('scopeOfSegments', () => {
  it('reads the view from the admin route segments', () => {
    expect(scopeOfSegments(['review'])).toBe('club');
    expect(scopeOfSegments(['event-applications'])).toBe('events');
    expect(scopeOfSegments('event-applications')).toBe('events');
  });

  it('falls back to the club view', () => {
    expect(scopeOfSegments(undefined)).toBe('club');
    expect(scopeOfSegments([])).toBe('club');
    expect(scopeOfSegments(['event-applications', 'x'])).toBe('club');
  });
});

describe('eventsByForm', () => {
  it('knows the forms events register through, and only those', () => {
    expect([...byForm.keys()]).toEqual([5]);
    expect(byForm.get(5)?.id).toBe(4);
  });

  it('takes the event starting last when several use one form, also with the form populated', () => {
    const map = eventsByForm([
      { id: 7, startsAt: '2027-01-14T17:00:00.000Z', form: { id: 9 } },
      { id: 8, startsAt: '2027-03-11T17:00:00.000Z', form: 9 },
      { id: 6, startsAt: '2026-10-01T17:00:00.000Z', form: 9 },
    ]);
    expect(map.get(9)?.id).toBe(8);
  });
});

describe('scopeOfForm', () => {
  it('puts the TechTour and the event forms under Event applications', () => {
    expect(scopeOfForm(techtour, byForm)).toBe('events');
    expect(scopeOfForm(manex, byForm)).toBe('events');
  });

  it('keeps every other form under Review applications', () => {
    for (const form of [application, contact, onboarding]) expect(scopeOfForm(form, byForm)).toBe('club');
  });

  it('finds the TechTour by its title, however it is written', () => {
    expect(scopeOfForm({ id: 3, title: ' TechTour ' }, new Map())).toBe('events');
  });
});

describe('the event of a form', () => {
  it('files an event form under its event', () => {
    expect(eventOf(manex, byForm)?.id).toBe(4);
    expect(eventKeyOf(manex, byForm)).toBe('event:4');
  });

  it('has none for the TechTour – its evenings are its own – nor for a club form', () => {
    const withTour = eventsByForm([...events, { id: 1, startsAt: '2026-11-09T16:00:00.000Z', form: 3 }]);
    expect(eventKeyOf(techtour, withTour)).toBeNull();
    expect(eventKeyOf(application, byForm)).toBeNull();
    expect(eventKeyOf(undefined, byForm)).toBeNull();
  });

  it('names the event by its title', () => {
    expect(eventTitleOf(manexEvening)).toBe('From Code to Factory Floor: Forward Deployed Engineering at Manex AI');
    expect(eventTitleOf({ id: 9, title: ' ', shortTitle: 'Short' })).toBe('Short');
    expect(eventTitleOf({ id: 9 })).toBe('Event 9');
  });
});

describe('formLabel', () => {
  it('names the tabs', () => {
    expect(formLabel(application, byForm)).toBe('Applications');
    expect(formLabel(techtour, byForm)).toBe('TechTour');
    expect(formLabel(manex, byForm)).toBe('Forward Deployed Engineering at Manex AI');
    expect(formLabel(contact, byForm)).toBe('Contact');
  });

  it('takes the title of an event without a short title', () => {
    const map = eventsByForm([{ ...manexEvening, shortTitle: null }]);
    expect(formLabel(manex, map)).toBe(manexEvening.title);
  });
});

describe('tabsOf', () => {
  const subs = [
    sub(contact, '2026-10-02T10:00:00.000Z'),
    sub(application, '2026-10-20T10:00:00.000Z'),
    sub(techtour, '2026-11-05T10:00:00.000Z'),
    sub(techtour, '2026-10-28T10:00:00.000Z'),
    sub(manex, '2026-12-01T10:00:00.000Z'),
  ];
  const titles = (list: FormDoc[]) => list.map((f) => f.title);

  it('shows the club forms: the application first, then the others with submissions, by title', () => {
    expect(titles(tabsOf('club', forms, subs, byForm))).toEqual(['application', 'Contact']);
  });

  it('shows the application before anything came in, but no other empty form', () => {
    expect(titles(tabsOf('club', forms, [], byForm))).toEqual(['application']);
  });

  it('shows the TechTour and the event forms, newest first, also without submissions', () => {
    expect(titles(tabsOf('events', forms, subs, byForm))).toEqual(['manex-fde-evening', 'techtour']);
    expect(titles(tabsOf('events', forms, [], byForm))).toEqual(['manex-fde-evening', 'techtour']);
  });

  it('orders the TechTour by its newest registration', () => {
    const later = [...subs, sub(techtour, '2026-12-20T10:00:00.000Z')];
    expect(titles(tabsOf('events', forms, later, byForm))).toEqual(['techtour', 'manex-fde-evening']);
  });

  it('orders the event forms by the start of their events', () => {
    const spring: FormDoc = { id: 6, title: 'spring-hackathon' };
    const map = eventsByForm([...events, { id: 5, startsAt: '2027-04-10T08:00:00.000Z', form: 6 }]);
    expect(titles(tabsOf('events', [...forms, spring], subs, map))).toEqual([
      'spring-hackathon',
      'manex-fde-evening',
      'techtour',
    ]);
  });

  it('never shows a form in both views', () => {
    const club = tabsOf('club', forms, subs, byForm);
    const event = tabsOf('events', forms, subs, byForm);
    expect(club.filter((f) => event.includes(f))).toEqual([]);
  });
});

describe('linkedForm', () => {
  const subs = [sub(techtour, '2026-11-05T10:00:00.000Z'), sub(manex, '2026-12-01T10:00:00.000Z')];
  const [tourReg, manexReg] = subs;

  it('opens the form of the submission linked', () => {
    expect(linkedForm(`?id=${tourReg.id}`, forms, subs)).toBe(techtour);
    expect(linkedForm(`?form=techtour&id=${manexReg.id}`, forms, subs)).toBe(manex);
  });

  it('opens the form named, whatever its case', () => {
    expect(linkedForm('?form=TechTour', forms, subs)).toBe(techtour);
    expect(linkedForm('?form=contact', forms, subs)).toBe(contact);
    expect(linkedForm('?form=techtour&id=99999', forms, subs)).toBe(techtour);
  });

  it('opens nothing in particular for an unknown or missing form', () => {
    expect(linkedForm('', forms, subs)).toBeUndefined();
    expect(linkedForm('?form=nope', forms, subs)).toBeUndefined();
  });
});
