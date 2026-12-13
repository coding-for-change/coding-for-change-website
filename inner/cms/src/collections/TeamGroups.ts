import { CollectionConfig } from 'payload';
import { contentAccess } from '../access/roles';

/**
 * Teams (groups) shown as rows on the Team page. Two kinds: departments (who
 * looks after what – Partnerships, Community, …) and project teams (who builds
 * what, one per NGO partner). People are assigned to these under each person in
 * the `team` collection (`teamMemberships`), with the role they hold there. The
 * page shows the departments first and the project teams in their own part
 * below them, each ordered by `order`. With no teams/assignments the page falls
 * back to one flat list.
 */
export const TeamGroups: CollectionConfig = {
  slug: 'team-groups',
  labels: { singular: 'Team', plural: 'Teams' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'kind', 'order'],
    description:
      'Rows of the Team page: departments and project teams. Assign people to a team under each person in "Team Members".',
  },
  access: contentAccess,
  fields: [
    { name: 'name', type: 'text', required: true, localized: true },
    {
      // Defaults to a department, so the teams that existed before this field
      // stay where they were.
      name: 'kind',
      type: 'select',
      required: true,
      defaultValue: 'department',
      options: [
        { label: 'Department', value: 'department' },
        { label: 'Project team', value: 'project' },
      ],
      admin: {
        position: 'sidebar',
        description:
          'Project teams (one per NGO partner, named after it) show under "Project teams", below the departments. The project lead shows first if their role starts with "Project lead" / "Projektleitung".',
      },
    },
    {
      name: 'logo',
      type: 'upload',
      relationTo: 'media',
      admin: { description: 'Optional logo shown above the team name (e.g. the NGO partner’s logo).' },
    },
    {
      name: 'order',
      type: 'number',
      required: true,
      defaultValue: 100,
      admin: { description: 'Lower shows first (e.g. 10, 20, 30 …), within departments and within project teams.' },
    },
  ],
};
