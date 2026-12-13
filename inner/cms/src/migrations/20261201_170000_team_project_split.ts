import { sql, type MigrateDownArgs, type MigrateUpArgs } from '@payloadcms/db-postgres';

/**
 * Data, no schema: splits the "Projects" department of /team in two, as the
 * board asked on 2026-12-01. The existing department becomes "Project
 * Execution" and keeps the project leads; "Project Management" is new and
 * takes whoever brings projects in and sees them through (MANAGERS).
 *
 * Same rules as 20261121_211500_team_departments: people are matched by id
 * *and* first name, so on any other database whoever is not that person is
 * skipped; a department that already exists is reused.
 *
 * Plain SQL against the tables as they are at this point of the chain, not the
 * Local API: the Local API reads and writes with today's config, so once a
 * later migration adds a column to team-groups (`kind`, 20261213_141341) it would
 * select that column here, before it exists, and a fresh database could no
 * longer be migrated. (Already applied in production on 2026-12-01; rewriting
 * it changes nothing there.)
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

type Db = MigrateUpArgs['db'];
type Name = { en: string; de: string; order: number };

const log = (payload: MigrateUpArgs['payload'], msg: string) => payload.logger.info(`[team project split] ${msg}`);

async function rows<T>(db: Db, query: ReturnType<typeof sql>): Promise<T[]> {
  return ((await db.execute(query)) as unknown as { rows: T[] }).rows;
}

/** The id of the department with this English name, if there is one. */
async function department(db: Db, en: string): Promise<number | null> {
  const [row] = await rows<{ id: number }>(
    db,
    sql`SELECT _parent_id AS id FROM team_groups_locales WHERE _locale = 'en' AND name = ${en} ORDER BY _parent_id LIMIT 1`,
  );
  return row?.id ?? null;
}

/** A department's name in one language, added if that language has none yet. */
const setName = (parent: number, locale: 'en' | 'de', name: string) => sql`
  INSERT INTO team_groups_locales (name, _locale, _parent_id) VALUES (${name}, ${locale}, ${parent})
  ON CONFLICT (_locale, _parent_id) DO UPDATE SET name = EXCLUDED.name`;

/** A membership's topic in one language, likewise. */
const setRole = (parent: string, locale: 'en' | 'de', role: string) => sql`
  INSERT INTO team_team_memberships_locales (role, _locale, _parent_id) VALUES (${role}, ${locale}, ${parent})
  ON CONFLICT (_locale, _parent_id) DO UPDATE SET role = EXCLUDED.role`;

async function rename(db: Db, id: number, name: Name) {
  await db.execute(sql`UPDATE team_groups SET "order" = ${name.order}, updated_at = now() WHERE id = ${id}`);
  await db.execute(setName(id, 'en', name.en));
  await db.execute(setName(id, 'de', name.de));
}

/** Whether the profile with this id belongs to the person with this first name. */
async function isPerson(db: Db, id: number, first: string): Promise<boolean> {
  const found = await rows<{ id: number }>(
    db,
    sql`SELECT id FROM team WHERE id = ${id} AND split_part(btrim(name), ' ', 1) = ${first}`,
  );
  return found.length > 0;
}

/** A new array row id, in the 24-hex form Payload gives its own. */
const rowId = () => sql`substr(md5(random()::text || clock_timestamp()::text), 1, 24)`;

/**
 * Moves someone's row in `from` to `to` (or adds a row in `to`, after their
 * others, if they have none in `from`) and gives it the topic in each language
 * that has one. A moved row keeps its id and so whatever topic it had.
 */
async function move(db: Db, id: number, from: number, to: number, en: string | null, de: string | null) {
  const moved = await rows<{ id: string }>(
    db,
    sql`UPDATE team_team_memberships SET team_id = ${to} WHERE _parent_id = ${id} AND team_id = ${from} RETURNING id`,
  );
  if (moved.length === 0) {
    const [already] = await rows<{ id: string }>(
      db,
      sql`SELECT id FROM team_team_memberships WHERE _parent_id = ${id} AND team_id = ${to} LIMIT 1`,
    );
    if (already) return false;
    moved.push(
      ...(await rows<{ id: string }>(
        db,
        sql`INSERT INTO team_team_memberships (_order, _parent_id, id, team_id)
            SELECT coalesce(max(_order), 0) + 1, ${id}, ${rowId()}, ${to}
            FROM team_team_memberships WHERE _parent_id = ${id}
            RETURNING id`,
      )),
    );
  }
  for (const row of moved) {
    if (en !== null) await db.execute(setRole(row.id, 'en', en));
    if (de !== null) await db.execute(setRole(row.id, 'de', de));
  }
  return true;
}

export async function up({ db, payload }: MigrateUpArgs): Promise<void> {
  const execution = (await department(db, PROJECTS.en)) ?? (await department(db, EXECUTION.en));
  if (execution === null) {
    log(payload, 'no Projects department on this database, nothing to split');
    return;
  }
  await rename(db, execution, EXECUTION);

  let management = await department(db, MANAGEMENT.en);
  if (management === null) {
    const [created] = await rows<{ id: number }>(
      db,
      sql`INSERT INTO team_groups ("order") VALUES (${MANAGEMENT.order}) RETURNING id`,
    );
    await db.execute(setName(created.id, 'en', MANAGEMENT.en));
    await db.execute(setName(created.id, 'de', MANAGEMENT.de));
    management = created.id;
  }

  let moved = 0;
  for (const [id, first, en, de] of MANAGERS) {
    if (!(await isPerson(db, id, first))) {
      log(payload, `skipped ${first} (#${id}): not on this database`);
      continue;
    }
    if (await move(db, id, execution, management, en, de)) moved += 1;
  }
  log(payload, `Projects is now ${EXECUTION.en} and ${MANAGEMENT.en}, ${moved} of ${MANAGERS.length} people moved`);
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  const execution = await department(db, EXECUTION.en);
  const management = await department(db, MANAGEMENT.en);
  if (execution === null) return;

  if (management !== null) {
    for (const [id, first] of MANAGERS) {
      if (!(await isPerson(db, id, first))) continue;
      await db.execute(
        sql`UPDATE team_team_memberships SET team_id = ${execution} WHERE _parent_id = ${id} AND team_id = ${management}`,
      );
    }
    await db.execute(sql`DELETE FROM team_groups WHERE id = ${management}`);
  }
  await rename(db, execution, PROJECTS);
}
