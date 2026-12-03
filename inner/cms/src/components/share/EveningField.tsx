'use client';
import React, { useEffect, useRef, useState } from 'react';
import type { OptionObject, TextFieldClientComponent } from 'payload';
import { SelectInput, useConfig, useField, useFormFields } from '@payloadcms/ui';
import { eventOption } from '../../lib/share/evening';

type FormDoc = { id: number; fields?: { blockType: string; options?: { value: string; label?: string | null }[] | null }[] };
type EventDoc = {
  id: number;
  title?: string | null;
  shortTitle?: string | null;
  startsAt?: string | null;
  form?: number | { id: number } | null;
};

const day = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', weekday: 'short', day: 'numeric', month: 'short' });
const formOf = (e: EventDoc) => (typeof e.form === 'object' && e.form ? e.form.id : e.form);

/**
 * The "Evening or event" of a host share link: Payload's own select, listing
 * the registration form's evenings (the options of its multi-select), stored
 * as the option's key – and after them the events with a registration form of
 * their own, stored as `event:<id>` (lib/share/evening.ts); with a form set,
 * only the events using it. Opened from the review workspace with ?option=…,
 * it starts on that evening or event.
 */
export const EveningField: TextFieldClientComponent = ({ field, path: pathProp }) => {
  const path = pathProp ?? field.name;
  const { value, setValue, showError } = useField<string>({ path });
  const formValue = useFormFields(([fields]) => fields.form?.value) as number | { id: number } | undefined;
  const {
    config: {
      routes: { api },
    },
  } = useConfig();
  const [options, setOptions] = useState<OptionObject[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const formId = typeof formValue === 'object' && formValue ? formValue.id : formValue;
      const url = formId
        ? `${api}/forms/${formId}?depth=0&locale=en`
        : `${api}/forms?where[title][equals]=techtour&depth=0&locale=en&limit=1`;
      const [res, eventsRes] = await Promise.all([
        fetch(url, { credentials: 'include' }),
        fetch(`${api}/events?where[form][exists]=true&sort=-startsAt&depth=0&locale=en&limit=100`, {
          credentials: 'include',
        }),
      ]);
      const data = (await res.json()) as FormDoc & { docs?: FormDoc[] };
      const form = data.docs ? data.docs[0] : data;
      const group = form?.fields?.find((b) => b.blockType === 'checkboxGroup' && (b.options?.length ?? 0) > 0);
      const events = eventsRes.ok ? (((await eventsRes.json()) as { docs?: EventDoc[] }).docs ?? []) : [];
      const evenings = (group?.options ?? []).map((o) => ({ value: o.value, label: o.label || o.value }));
      const own = events
        .filter((e) => formOf(e) != null && (!formId || String(formOf(e)) === String(formId)))
        .map((e) => ({
          value: eventOption(e.id),
          label: [
            'Event',
            e.startsAt ? day.format(new Date(e.startsAt)).replace(/,/g, '') : null,
            e.shortTitle?.trim() || e.title?.trim() || `#${e.id}`,
          ]
            .filter(Boolean)
            .join(' · '),
        }));
      if (!cancelled) setOptions([...evenings, ...own]);
    })().catch(() => !cancelled && setOptions([]));
    return () => {
      cancelled = true;
    };
  }, [formValue, api]);

  // Opened with ?option=…: start on that evening – once, after the form has
  // loaded (an earlier value would be overwritten as the form initialises),
  // and never again once someone has changed it.
  const prefilled = useRef(false);
  useEffect(() => {
    if (prefilled.current || options === null) return;
    prefilled.current = true;
    const wanted = new URLSearchParams(window.location.search).get('option');
    if (!value && wanted && options.some((o) => o.value === wanted)) setValue(wanted);
  }, [options, value, setValue]);

  // A key the form no longer has still shows, so it can be seen and changed.
  const shown =
    value && options && !options.some((o) => o.value === value)
      ? [...options, { value, label: `${value} (no longer on the form)` }]
      : (options ?? []);

  return (
    <SelectInput
      path={path}
      name={path}
      label={field.label || 'Evening or event'}
      required={field.required}
      description={field.admin?.description as string | undefined}
      options={shown}
      value={value ?? ''}
      placeholder={options === null ? 'Loading the evenings…' : 'Pick the evening or event'}
      isClearable={false}
      showError={showError}
      onChange={(selected) => setValue(selected && !Array.isArray(selected) ? (selected as OptionObject).value : '')}
    />
  );
};
