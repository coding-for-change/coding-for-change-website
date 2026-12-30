import { sql, type MigrateDownArgs, type MigrateUpArgs } from '@payloadcms/db-postgres';

/**
 * Data, no schema: the project teams of the /team page – who builds what, one
 * team per NGO partner – as listed by the board on 2026-12-01 ("Your project
 * team" slide). Team-groups of kind `project` (added by the migration before
 * this one), with each person's role on the project in both languages. Also
 * the department topics that came with them (DEPARTMENT_MEMBERS).
 *
 * Same rules as the departments (20261121_211500_team_departments): people are
 * matched by id *and* first name, so on any other database whoever is not that
 * person is skipped; a project team that already exists under the same English
 * name is reused (and made a project team); a person keeps the teams they are
 * in and gets the new one added, unless they are already in it. Departments
 * are only joined, never created: one that is not on the database is skipped.
 * Plain SQL, so a later schema change cannot break this on a fresh database.
 */

const PROJECT_TEAMS = [
  { key: 'lebenshilfe', order: 110, en: 'Lebenshilfe München', de: 'Lebenshilfe München' },
  { key: 'spaceEye', order: 120, en: 'Space-Eye', de: 'Space-Eye' },
  { key: 'vzBayern', order: 130, en: 'Verbraucherzentrale Bayern', de: 'Verbraucherzentrale Bayern' },
  { key: 'welthungerhilfe', order: 140, en: 'Welthungerhilfe', de: 'Welthungerhilfe' },
] as const;

type Key = (typeof PROJECT_TEAMS)[number]['key'];

const ROLES = {
  lead: { en: 'Project lead', de: 'Projektleitung' },
  fde: { en: 'Forward Deployed Engineer', de: 'Forward Deployed Engineer' },
  swe: { en: 'Software Engineer', de: 'Software Engineer' },
} as const;

/** [team id, first name, project team, role] */
const PEOPLE: [number, string, Key, keyof typeof ROLES][] = [
  [6, 'Alex', 'lebenshilfe', 'lead'],
  [18, 'Tristan', 'lebenshilfe', 'fde'],
  [30, 'Jimi', 'lebenshilfe', 'fde'],
  [20, 'Korbi', 'lebenshilfe', 'fde'],
  [41, 'Jasper', 'lebenshilfe', 'fde'],
  [26, 'Flavio', 'spaceEye', 'lead'],
  [32, 'Nikos', 'spaceEye', 'swe'],
  [37, 'Arthur', 'spaceEye', 'swe'],
  [34, 'Paul', 'spaceEye', 'swe'],
  [15, 'Genci', 'vzBayern', 'lead'],
  [7, 'Yemema', 'vzBayern', 'swe'],
  [29, 'Max', 'vzBayern', 'swe'],
  [31, 'Felix', 'vzBayern', 'swe'],
  [33, 'Khadiga', 'vzBayern', 'swe'],
  [14, 'Luis', 'welthungerhilfe', 'lead'],
  [23, 'Linus', 'welthungerhilfe', 'swe'],
  [22, 'Dustin', 'welthungerhilfe', 'swe'],
  [19, 'Mauritz', 'welthungerhilfe', 'swe'],
];

/** [team id, first name, department (English name), topic (en), topic (de)] */
const DEPARTMENT_MEMBERS: [number, string, string, string, string][] = [
  [35, 'Aaron', 'Marketing', 'Content', 'Content'],
];

type Db = MigrateUpArgs['db'];

const log = (payload: MigrateUpArgs['payload'], msg: string) => payload.logger.info(`[project teams] ${msg}`);

async function rows<T>(db: Db, query: ReturnType<typeof sql>): Promise<T[]> {
  return ((await db.execute(query)) as unknown as { rows: T[] }).rows;
}

/** Whether the profile with this id belongs to the person with this first name. */
async function isPerson(db: Db, id: number, first: string): Promise<boolean> {
  const found = await rows<{ id: number }>(
    db,
    sql`SELECT id FROM team WHERE id = ${id} AND split_part(btrim(name), ' ', 1) = ${first}`,
  );
  return found.length > 0;
}

/** The team-group with this English name. */
async function groupId(db: Db, en: string): Promise<number | null> {
  const [row] = await rows<{ id: number }>(
    db,
    sql`SELECT _parent_id AS id FROM team_groups_locales WHERE _locale = 'en' AND name = ${en} ORDER BY _parent_id LIMIT 1`,
  );
  return row?.id ?? null;
}

/**
 * Puts the person in the team with the topic in both languages, after the
 * teams they are already in (so it is the last row in their list in the
 * admin). False if they are not on this database or already in that team.
 */
async function assign(
  db: Db,
  payload: MigrateUpArgs['payload'],
  [id, first]: [number, string],
  team: number,
  role: { en: string; de: string },
): Promise<boolean> {
  if (!(await isPerson(db, id, first))) {
    log(payload, `skipped ${first} (#${id}): not on this database`);
    return false;
  }
  const already = await rows<{ id: string }>(
    db,
    sql`SELECT id FROM team_team_memberships WHERE _parent_id = ${id} AND team_id = ${team}`,
  );
  if (already.length > 0) {
    log(payload, `skipped ${first} (#${id}): already in this team`);
    return false;
  }
  const [row] = await rows<{ id: string }>(
    db,
    sql`INSERT INTO team_team_memberships (_order, _parent_id, id, team_id)
        SELECT coalesce(max(_order), 0) + 1, ${id}, substr(md5(random()::text || clock_timestamp()::text), 1, 24), ${team}
        FROM team_team_memberships WHERE _parent_id = ${id}
        RETURNING id`,
  );
  await db.execute(sql`
    INSERT INTO team_team_memberships_locales (role, _locale, _parent_id)
    VALUES (${role.en}, 'en', ${row.id}), (${role.de}, 'de', ${row.id})`);
  return true;
}

export async function up({ db, payload }: MigrateUpArgs): Promise<void> {
  const ids = {} as Record<Key, number>;
  for (const p of PROJECT_TEAMS) {
    const found = await groupId(db, p.en);
    if (found !== null) {
      await db.execute(sql`UPDATE team_groups SET kind = 'project' WHERE id = ${found}`);
      ids[p.key] = found;
      continue;
    }
    const [created] = await rows<{ id: number }>(
      db,
      sql`INSERT INTO team_groups (kind, "order") VALUES ('project', ${p.order}) RETURNING id`,
    );
    await db.execute(sql`
      INSERT INTO team_groups_locales (name, _locale, _parent_id)
      VALUES (${p.en}, 'en', ${created.id}), (${p.de}, 'de', ${created.id})`);
    ids[p.key] = created.id;
  }

  let assigned = 0;
  for (const [id, first, key, role] of PEOPLE) {
    if (await assign(db, payload, [id, first], ids[key], ROLES[role])) assigned += 1;
  }
  log(payload, `${PROJECT_TEAMS.length} project teams, ${assigned} of ${PEOPLE.length} people assigned`);

  let joined = 0;
  for (const [id, first, department, en, de] of DEPARTMENT_MEMBERS) {
    const team = await groupId(db, department);
    if (team === null) {
      log(payload, `skipped ${first} (#${id}): no ${department} department on this database`);
      continue;
    }
    if (await assign(db, payload, [id, first], team, { en, de })) joined += 1;
  }
  log(payload, `${joined} of ${DEPARTMENT_MEMBERS.length} department topics added`);
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  for (const [id, first, department] of DEPARTMENT_MEMBERS) {
    const team = await groupId(db, department);
    if (team === null || !(await isPerson(db, id, first))) continue;
    await db.execute(sql`DELETE FROM team_team_memberships WHERE _parent_id = ${id} AND team_id = ${team}`);
  }

  const ours = (await Promise.all(PROJECT_TEAMS.map((p) => groupId(db, p.en)))).filter(
    (id): id is number => id !== null,
  );
  if (ours.length === 0) return;
  const list = sql.join(
    ours.map((id) => sql`${id}`),
    sql`, `,
  );
  // Memberships first: their team_id is NOT NULL, so deleting a team that
  // still has members would fail on the ON DELETE SET NULL.
  await db.execute(sql`DELETE FROM team_team_memberships WHERE team_id IN (${list})`);
  await db.execute(sql`DELETE FROM team_groups WHERE id IN (${list})`);
}
