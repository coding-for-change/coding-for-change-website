import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres';

/**
 * Data, no schema: splits the "Projects" department of /team in two, as the
 * board asked on 2026-12-01. The existing department becomes "Project
 * Execution" and keeps the project leads; "Project Management" is new and
 * takes whoever brings projects in and sees them through (MANAGERS).
 *
 * Same rules as 20261121_211500_team_departments: people are matched by id
 * *and* first name, so on any other database whoever is not that person is
 * skipped; a department that already exists is reused; a person that cannot
 * be saved is logged and skipped, because migrations run before `pnpm start`
 * and a data problem must not keep the CMS from booting.
 */

const PROJECTS = { en: 'Projects', de: 'Projekte', order: 30 };
const EXECUTION = { en: 'Project Execution', de: 'Projektumsetzung', order: 35 };
const MANAGEMENT = { en: 'Project Management', de: 'Projektmanagement', order: 30 };

/** [team id, first name, topic (en), topic (de)]; no topic shows their main role. */
const MANAGERS: [number, string, string | null, string | null][] = [
  [4, 'Tim', 'Project success', 'Project Success'],
  [7, 'Yemema', 'Project success', 'Project Success'],
  [39, 'Michael', null, null],
];

type Args = MigrateUpArgs | MigrateDownArgs;
type Locale = 'en' | 'de';
type Row = { id?: string | null; team: number; role?: string | null };

const log = (args: Args, msg: string) => args.payload.logger.info(`[team project split] ${msg}`);

const teamId = (team: unknown): number =>
  typeof team === 'object' && team !== null ? (team as { id: number }).id : (team as number);

/** The id of the department with this English name, if there is one. */
async function department({ payload, req }: Args, en: string): Promise<number | null> {
  const found = await payload.find({
    collection: 'team-groups',
    where: { name: { equals: en } },
    locale: 'en',
    limit: 1,
    depth: 0,
    req,
  });
  return found.docs[0]?.id ?? null;
}

async function rename({ payload, req }: Args, id: number, name: { en: string; de: string; order: number }) {
  await payload.update({ collection: 'team-groups', id, data: { name: name.en, order: name.order }, locale: 'en', depth: 0, req });
  await payload.update({ collection: 'team-groups', id, data: { name: name.de }, locale: 'de', depth: 0, req });
}

/** The profile with this id, if it belongs to the person with this first name. */
async function person({ payload, req }: Args, id: number, first: string) {
  const doc = await payload.findByID({ collection: 'team', id, depth: 0, locale: 'en', disableErrors: true, req });
  return doc && doc.name.trim().split(/\s+/)[0] === first ? doc : null;
}

/** Someone's departments with the topics in one language, without falling back to the other. */
async function rows({ payload, req }: Args, id: number, locale: Locale): Promise<Row[]> {
  const doc = await payload.findByID({ collection: 'team', id, depth: 0, locale, fallbackLocale: false, req });
  return (doc.teamMemberships ?? []).map((r) => ({ id: r.id, team: teamId(r.team), role: r.role ?? null }));
}

async function save({ payload, req }: Args, id: number, locale: Locale, teamMemberships: Row[]) {
  await payload.update({ collection: 'team', id, data: { teamMemberships }, locale, depth: 0, req });
}

/**
 * Moves someone's row in `from` to `to` (or adds a row in `to` if they have
 * none in `from`) and gives it the topic in both languages. The row keeps its
 * id, so whatever the other language holds stays on it.
 */
async function move(args: Args, id: number, from: number, to: number, en: string | null, de: string | null) {
  const current = await rows(args, id, 'en');
  const moved = current.some((r) => r.team === from);
  if (!moved && current.some((r) => r.team === to)) return false;
  const next = current.map((r) => (r.team === from ? { ...r, team: to, role: en ?? r.role } : r));
  if (!moved) next.push({ team: to, role: en });
  await save(args, id, 'en', next);
  if (de !== null) {
    const german = await rows(args, id, 'de');
    await save(args, id, 'de', german.map((r) => (r.team === to ? { ...r, role: de } : r)));
  }
  return true;
}

export async function up(args: MigrateUpArgs): Promise<void> {
  const { payload, req } = args;
  const execution = (await department(args, PROJECTS.en)) ?? (await department(args, EXECUTION.en));
  if (execution === null) {
    log(args, 'no Projects department on this database, nothing to split');
    return;
  }
  await rename(args, execution, EXECUTION);

  let management = await department(args, MANAGEMENT.en);
  if (management === null) {
    const created = await payload.create({
      collection: 'team-groups',
      data: { name: MANAGEMENT.en, order: MANAGEMENT.order },
      locale: 'en',
      depth: 0,
      req,
    });
    await payload.update({ collection: 'team-groups', id: created.id, data: { name: MANAGEMENT.de }, locale: 'de', depth: 0, req });
    management = created.id;
  }

  let moved = 0;
  for (const [id, first, en, de] of MANAGERS) {
    if (!(await person(args, id, first))) {
      log(args, `skipped ${first} (#${id}): not on this database`);
      continue;
    }
    try {
      if (await move(args, id, execution, management, en, de)) moved += 1;
    } catch (err) {
      payload.logger.warn(`[team project split] could not move ${first} (#${id}): ${(err as Error).message}`);
    }
  }
  log(args, `Projects is now ${EXECUTION.en} and ${MANAGEMENT.en}, ${moved} of ${MANAGERS.length} people moved`);
}

export async function down(args: MigrateDownArgs): Promise<void> {
  const { payload, req } = args;
  const execution = await department(args, EXECUTION.en);
  const management = await department(args, MANAGEMENT.en);
  if (execution === null) return;

  if (management !== null) {
    for (const [id, first] of MANAGERS) {
      if (!(await person(args, id, first))) continue;
      const current = await rows(args, id, 'en');
      if (!current.some((r) => r.team === management)) continue;
      await save(args, id, 'en', current.map((r) => (r.team === management ? { ...r, team: execution } : r)));
    }
    await payload.delete({ collection: 'team-groups', id: management, req });
  }
  await rename(args, execution, PROJECTS);
}
