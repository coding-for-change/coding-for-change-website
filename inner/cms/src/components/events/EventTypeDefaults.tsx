'use client';
import { useEffect, useRef } from 'react';
import type { UIFieldClientComponent } from 'payload';
import { useField } from '@payloadcms/ui';
import { EVENT_TYPE_DEFAULTS, isEventType, type RegistrationMode } from '../../lib/eventDefaults';

/**
 * Shows nothing. When someone picks another event type, it sets that type's
 * defaults (lib/eventDefaults.ts): how people register and whether the photo
 * slider of past events is on. Switching on "Own page (custom design)" turns
 * the slider off. Both stay changeable by hand afterwards, and loading a saved
 * event changes nothing.
 */
export const EventTypeDefaults: UIFieldClientComponent = () => {
  const { value: type } = useField<string>({ path: 'type' });
  const { value: customDesign } = useField<boolean>({ path: 'customDesign' });
  const { setValue: setMode } = useField<RegistrationMode>({ path: 'registrationMode' });
  const { setValue: setRecap } = useField<boolean>({ path: 'recap' });

  const lastType = useRef(type);
  useEffect(() => {
    const was = lastType.current;
    lastType.current = type;
    if (!was || was === type || !isEventType(type)) return;
    const defaults = EVENT_TYPE_DEFAULTS[type];
    setMode(defaults.registrationMode);
    setRecap(defaults.recap);
  }, [type, setMode, setRecap]);

  const lastCustom = useRef(customDesign);
  useEffect(() => {
    const was = lastCustom.current;
    lastCustom.current = customDesign;
    if (customDesign === true && was === false) setRecap(false);
  }, [customDesign, setRecap]);

  return null;
};
