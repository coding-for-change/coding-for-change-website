import { sql, type MigrateDownArgs, type MigrateUpArgs } from '@payloadcms/db-postgres';

/**
 * Data, no schema: the departments of the redesigned /team page (team-groups)
 * and who looks after what in each (teamMemberships), as agreed with the board
 * on 2026-11-21. Also publishes Niklas's profile, which waited unpublished for
 * the new page.
 *
 * People are matched by id *and* first name, so on any other database (a fresh
 * dev DB, a restored backup) whoever is not that person is skipped instead of
 * getting someone else's topic. A department that already exists under the
 * same English name is reused, and anyone who already has memberships keeps
 * them.
 *
 * Plain SQL against the tables as they are at this point of the chain, not the
 * Local API: the Local API writes with today's config, so once a later
 * migration adds a column (team-groups `kind`, 20261213_141341) it would try to
 * write that column here, before it exists, and a fresh database could no
 * longer be migrated. Only Niklas's publishing goes through the Local API,
 * because the Team hooks make his photo public with it – and only when he is on
 * this database, which a fresh one never is. (Already applied in production on
 * 2026-11-21; rewriting it changes nothing there.)
 */

const DEPARTMENTS = [
  { key: 'partnerships', order: 20, en: 'Events & Partnerships', de: 'Events & Partnerships' },
  { key: 'projects', order: 30, en: 'Projects', de: 'Projekte' },
  { key: 'community', order: 40, en: 'Community', de: 'Community' },
  { key: 'marketing', order: 50, en: 'Marketing', de: 'Marketing' },
  { key: 'operations', order: 60, en: 'Operations', de: 'Operations' },
] as const;

type Key = (typeof DEPARTMENTS)[number]['key'];

/** [team id, first name, department, topic (en), topic (de)] */
const PEOPLE: [number, string, Key, string, string][] = [
  [17, 'Tom', 'partnerships', 'Lead · Quants', 'Leitung · Quants'],
  [21, 'Louis', 'partnerships', 'Big Tech', 'Big Tech'],
  [16, 'Tien', 'partnerships', 'Consulting', 'Consulting'],
  [28, 'Alicia', 'partnerships', 'Start-ups & VCs', 'Start-ups & VCs'],
  [4, 'Tim', 'projects', 'Project success', 'Project Success'],
  [10, 'Richard', 'projects', 'Project lead', 'Projektleitung'],
  [14, 'Luis', 'projects', 'Project lead', 'Projektleitung'],
  [15, 'Genci', 'projects', 'Project lead', 'Projektleitung'],
  [26, 'Flavio', 'projects', 'Project lead', 'Projektleitung'],
  [1, 'David', 'community', 'Lead', 'Leitung'],
  [27, 'Fabian', 'community', 'Company events', 'Company Events'],
  [38, 'Niklas', 'community', 'Special events', 'Special Events'],
  [25, 'Max', 'community', 'Community events', 'Community Events'],
  [6, 'Alex', 'marketing', 'Lead', 'Leitung'],
  [24, 'Constantin', 'marketing', 'Content', 'Content'],
  [2, 'Jakob', 'operations', 'Lead', 'Leitung'],
];

const NIKLAS = 38;

type Db = MigrateUpArgs['db'];

const log = (payload: MigrateUpArgs['payload'], msg: string) => payload.logger.info(`[team departments] ${msg}`);

async function rows<T>(db: Db, query: ReturnType<typeof sql>): Promise<T[]> {
  return ((await db.execute(query)) as unknown as { rows: T[] }).rows;
}

/** The profile with this id, if it belongs to the person with this first name. */
async function person(db: Db, id: number, first: string) {
  const [doc] = await rows<{ id: number; published: boolean | null; memberships: number }>(
    db,
    sql`SELECT t.id, t.published,
          (SELECT count(*)::int FROM team_team_memberships m WHERE m._parent_id = t.id) AS memberships
        FROM team t
        WHERE t.id = ${id} AND split_part(btrim(t.name), ' ', 1) = ${first}`,
  );
  return doc ?? null;
}

/** The department with this English name. */
async function departmentId(db: Db, en: string): Promise<number | null> {
  const [row] = await rows<{ id: number }>(
    db,
    sql`SELECT _parent_id AS id FROM team_groups_locales WHERE _locale = 'en' AND name = ${en} ORDER BY _parent_id LIMIT 1`,
  );
  return row?.id ?? null;
}

/** A new array row id, in the 24-hex form Payload gives its own. */
const rowId = () => sql`substr(md5(random()::text || clock_timestamp()::text), 1, 24)`;

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  const ids = {} as Record<Key, number>;
  for (const d of DEPARTMENTS) {
    const found = await departmentId(db, d.en);
    if (found !== null) {
      ids[d.key] = found;
      continue;
    }
    const [created] = await rows<{ id: number }>(
      db,
      sql`INSERT INTO team_groups ("order") VALUES (${d.order}) RETURNING id`,
    );
    await db.execute(sql`
      INSERT INTO team_groups_locales (name, _locale, _parent_id)
      VALUES (${d.en}, 'en', ${created.id}), (${d.de}, 'de', ${created.id})`);
    ids[d.key] = created.id;
  }

  let assigned = 0;
  for (const [id, first, key, en, de] of PEOPLE) {
    const doc = await person(db, id, first);
    if (!doc) {
      log(payload, `skipped ${first} (#${id}): not on this database`);
      continue;
    }
    if (doc.memberships > 0) {
      log(payload, `skipped ${first} (#${id}): already in a department`);
      continue;
    }
    const [row] = await rows<{ id: string }>(
      db,
      sql`INSERT INTO team_team_memberships (_order, _parent_id, id, team_id)
          VALUES (1, ${id}, ${rowId()}, ${ids[key]}) RETURNING id`,
    );
    await db.execute(sql`
      INSERT INTO team_team_memberships_locales (role, _locale, _parent_id)
      VALUES (${en}, 'en', ${row.id}), (${de}, 'de', ${row.id})`);
    assigned += 1;
  }
  log(payload, `${DEPARTMENTS.length} departments, ${assigned} of ${PEOPLE.length} people assigned`);

  const niklas = await person(db, NIKLAS, 'Niklas');
  if (niklas && niklas.published === false) {
    await payload.update({ collection: 'team', id: NIKLAS, data: { published: true }, depth: 0, req });
    log(payload, 'published Niklas');
  }
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  const ours = (await Promise.all(DEPARTMENTS.map((d) => departmentId(db, d.en)))).filter(
    (id): id is number => id !== null,
  );
  if (ours.length > 0) {
    const list = sql.join(
      ours.map((id) => sql`${id}`),
      sql`, `,
    );
    // Memberships first: their team_id is NOT NULL, so deleting a department
    // that still has members would fail on the ON DELETE SET NULL.
    await db.execute(sql`DELETE FROM team_team_memberships WHERE team_id IN (${list})`);
    await db.execute(sql`DELETE FROM team_groups WHERE id IN (${list})`);
  }

  const niklas = await person(db, NIKLAS, 'Niklas');
  if (niklas?.published) await payload.update({ collection: 'team', id: NIKLAS, data: { published: false }, depth: 0, req });
}
