import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_team_groups_kind" AS ENUM('department', 'project');
  ALTER TABLE "team_groups" ADD COLUMN "kind" "enum_team_groups_kind" DEFAULT 'department' NOT NULL;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "team_groups" DROP COLUMN "kind";
  DROP TYPE "public"."enum_team_groups_kind";`)
}
