import type { AdminViewServerProps } from 'payload';
import { DefaultTemplate } from '@payloadcms/next/templates';
import { Gutter } from '@payloadcms/ui';
import { redirect } from 'next/navigation';
import React from 'react';
import { hasAdminRole } from '../../access/roles';
import { ReviewWorkspace } from './ReviewWorkspace';
import { REVIEW_PATHS, scopeOfSegments } from './scope';

/**
 * The review workspace, registered twice as a custom admin view in
 * payload.config.ts: /admin/review ("Review applications", the club's forms)
 * and /admin/event-applications ("Event applications", the TechTour and the
 * events' forms). Which of the two it is comes from the path Payload matched –
 * the segments of its catch-all admin route (scope.ts).
 *
 * Root custom views skip Payload's auth gate, so this guards itself: no user →
 * bounce to the admin login, then back to the same view; a user below admin →
 * the dashboard (applications are the board's).
 */
export function ReviewView({ initPageResult, params, searchParams }: AdminViewServerProps) {
  const { locale, permissions, req, visibleEntities } = initPageResult;
  const {
    payload,
    payload: { config },
    user,
    i18n,
  } = req;

  const scope = scopeOfSegments(params?.segments);
  const adminRoute = config.routes.admin;
  if (!user) {
    redirect(`${adminRoute}${config.admin.routes.login}?redirect=${encodeURIComponent(`${adminRoute}${REVIEW_PATHS[scope]}`)}`);
  }
  if (!hasAdminRole(user)) redirect(adminRoute);

  return (
    <DefaultTemplate
      i18n={i18n}
      locale={locale}
      params={params}
      payload={payload}
      permissions={permissions}
      searchParams={searchParams}
      user={user ?? undefined}
      visibleEntities={visibleEntities}
    >
      <Gutter>
        {/* Keyed by the view and the tab a link opens it on (?form=…), so
            going from one view to the other, or following a link to another
            tab, starts afresh there. */}
        <ReviewWorkspace
          key={`${scope}:${String(searchParams?.form ?? '')}`}
          scope={scope}
          apiRoute={config.routes.api}
          adminRoute={adminRoute}
        />
      </Gutter>
    </DefaultTemplate>
  );
}
