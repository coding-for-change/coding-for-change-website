import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * The events template (collections/Events.ts): new fields, new event types.
 *
 * Generated, then edited by hand in three places so it also runs over events
 * saved in the old shape (production had none when this was written):
 * old types are mapped onto the new ones, and the new required columns
 * `slug` and `starts_at` are added empty, filled ("event-<id>", the creation
 * time) and only then made NOT NULL. The old `date`, `time` and `is_upcoming`
 * columns stay (only `date`/`time` lose NOT NULL), so the previous version of
 * the site keeps working on this schema until a deploy has switched over.
 */
export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_events_audience" AS ENUM('everyone', 'students', 'members');
  CREATE TYPE "public"."enum_events_image_kind" AS ENUM('poster', 'logo', 'photo');
  CREATE TYPE "public"."enum_events_registration_mode" AS ENUM('platform', 'external');
  CREATE TYPE "public"."enum_events_provider" AS ENUM('luma', 'google-forms', 'other');
  CREATE TABLE "events_good_fit" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "events_good_fit_locales" (
  	"text" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "events_program" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"time" varchar NOT NULL
  );
  
  CREATE TABLE "events_program_locales" (
  	"item" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "events_next_steps" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "events_next_steps_locales" (
  	"when" varchar,
  	"text" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "events_gallery" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"image_id" integer NOT NULL
  );
  
  CREATE TABLE "events_gallery_locales" (
  	"caption" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "events_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"media_id" integer
  );
  
  ALTER TABLE "events" ALTER COLUMN "type" SET DATA TYPE text;
  ALTER TABLE "events" ALTER COLUMN "type" SET DEFAULT 'company-evening'::text;
  DROP TYPE "public"."enum_events_type";
  CREATE TYPE "public"."enum_events_type" AS ENUM('company-evening', 'talk', 'hackathon', 'community', 'series');
  ALTER TABLE "events" ALTER COLUMN "type" SET DEFAULT 'company-evening'::"public"."enum_events_type";
  ALTER TABLE "events" ALTER COLUMN "type" SET DATA TYPE "public"."enum_events_type" USING (CASE "type" WHEN 'Hackathon' THEN 'hackathon' WHEN 'Info-session' THEN 'talk' WHEN 'Workshop' THEN 'community' WHEN 'Social' THEN 'community' ELSE "type" END)::"public"."enum_events_type";
  ALTER TABLE "events" ALTER COLUMN "date" DROP NOT NULL;
  ALTER TABLE "events" ALTER COLUMN "time" DROP NOT NULL;
  ALTER TABLE "events" ADD COLUMN "slug" varchar;
  UPDATE "events" SET "slug" = 'event-' || "id" WHERE "slug" IS NULL;
  ALTER TABLE "events" ALTER COLUMN "slug" SET NOT NULL;
  ALTER TABLE "events" ADD COLUMN "starts_at" timestamp(3) with time zone;
  UPDATE "events" SET "starts_at" = "created_at" WHERE "starts_at" IS NULL;
  ALTER TABLE "events" ALTER COLUMN "starts_at" SET NOT NULL;
  ALTER TABLE "events" ADD COLUMN "ends_at" timestamp(3) with time zone;
  ALTER TABLE "events" ADD COLUMN "sessions" numeric;
  ALTER TABLE "events" ADD COLUMN "audience" "enum_events_audience" DEFAULT 'students' NOT NULL;
  ALTER TABLE "events" ADD COLUMN "spots" numeric;
  ALTER TABLE "events" ADD COLUMN "image_id" integer;
  ALTER TABLE "events" ADD COLUMN "image_kind" "enum_events_image_kind" DEFAULT 'photo';
  ALTER TABLE "events" ADD COLUMN "recap" boolean DEFAULT true;
  ALTER TABLE "events" ADD COLUMN "custom_design" boolean DEFAULT false;
  ALTER TABLE "events" ADD COLUMN "custom_page" varchar;
  ALTER TABLE "events" ADD COLUMN "registration_mode" "enum_events_registration_mode" DEFAULT 'platform' NOT NULL;
  ALTER TABLE "events" ADD COLUMN "form_id" integer;
  ALTER TABLE "events" ADD COLUMN "provider" "enum_events_provider" DEFAULT 'luma';
  ALTER TABLE "events" ADD COLUMN "opens_at" timestamp(3) with time zone;
  ALTER TABLE "events" ADD COLUMN "deadline" timestamp(3) with time zone;
  ALTER TABLE "events" ADD COLUMN "response_by" timestamp(3) with time zone;
  ALTER TABLE "events_locales" ADD COLUMN "context" varchar;
  ALTER TABLE "events_locales" ADD COLUMN "date_text" varchar;
  ALTER TABLE "events_locales" ADD COLUMN "summary" varchar;
  ALTER TABLE "events_locales" ADD COLUMN "tagline" varchar;
  ALTER TABLE "events_locales" ADD COLUMN "format" varchar;
  ALTER TABLE "events_locales" ADD COLUMN "image_caption" varchar;
  ALTER TABLE "events_locales" ADD COLUMN "about" varchar;
  ALTER TABLE "events_good_fit" ADD CONSTRAINT "events_good_fit_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "events_good_fit_locales" ADD CONSTRAINT "events_good_fit_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."events_good_fit"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "events_program" ADD CONSTRAINT "events_program_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "events_program_locales" ADD CONSTRAINT "events_program_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."events_program"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "events_next_steps" ADD CONSTRAINT "events_next_steps_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "events_next_steps_locales" ADD CONSTRAINT "events_next_steps_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."events_next_steps"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "events_gallery" ADD CONSTRAINT "events_gallery_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "events_gallery" ADD CONSTRAINT "events_gallery_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "events_gallery_locales" ADD CONSTRAINT "events_gallery_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."events_gallery"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "events_rels" ADD CONSTRAINT "events_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "events_rels" ADD CONSTRAINT "events_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "events_good_fit_order_idx" ON "events_good_fit" USING btree ("_order");
  CREATE INDEX "events_good_fit_parent_id_idx" ON "events_good_fit" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "events_good_fit_locales_locale_parent_id_unique" ON "events_good_fit_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "events_program_order_idx" ON "events_program" USING btree ("_order");
  CREATE INDEX "events_program_parent_id_idx" ON "events_program" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "events_program_locales_locale_parent_id_unique" ON "events_program_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "events_next_steps_order_idx" ON "events_next_steps" USING btree ("_order");
  CREATE INDEX "events_next_steps_parent_id_idx" ON "events_next_steps" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "events_next_steps_locales_locale_parent_id_unique" ON "events_next_steps_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "events_gallery_order_idx" ON "events_gallery" USING btree ("_order");
  CREATE INDEX "events_gallery_parent_id_idx" ON "events_gallery" USING btree ("_parent_id");
  CREATE INDEX "events_gallery_image_idx" ON "events_gallery" USING btree ("image_id");
  CREATE UNIQUE INDEX "events_gallery_locales_locale_parent_id_unique" ON "events_gallery_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "events_rels_order_idx" ON "events_rels" USING btree ("order");
  CREATE INDEX "events_rels_parent_idx" ON "events_rels" USING btree ("parent_id");
  CREATE INDEX "events_rels_path_idx" ON "events_rels" USING btree ("path");
  CREATE INDEX "events_rels_media_id_idx" ON "events_rels" USING btree ("media_id");
  ALTER TABLE "events" ADD CONSTRAINT "events_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "events" ADD CONSTRAINT "events_form_id_forms_id_fk" FOREIGN KEY ("form_id") REFERENCES "public"."forms"("id") ON DELETE set null ON UPDATE no action;
  CREATE UNIQUE INDEX "events_slug_idx" ON "events" USING btree ("slug");
  CREATE INDEX "events_image_idx" ON "events" USING btree ("image_id");
  CREATE INDEX "events_form_idx" ON "events" USING btree ("form_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "events_good_fit" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "events_good_fit_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "events_program" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "events_program_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "events_next_steps" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "events_next_steps_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "events_gallery" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "events_gallery_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "events_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "events_good_fit" CASCADE;
  DROP TABLE "events_good_fit_locales" CASCADE;
  DROP TABLE "events_program" CASCADE;
  DROP TABLE "events_program_locales" CASCADE;
  DROP TABLE "events_next_steps" CASCADE;
  DROP TABLE "events_next_steps_locales" CASCADE;
  DROP TABLE "events_gallery" CASCADE;
  DROP TABLE "events_gallery_locales" CASCADE;
  DROP TABLE "events_rels" CASCADE;
  ALTER TABLE "events" DROP CONSTRAINT "events_image_id_media_id_fk";
  
  ALTER TABLE "events" DROP CONSTRAINT "events_form_id_forms_id_fk";

  ALTER TABLE "events" ALTER COLUMN "type" DROP DEFAULT;
  ALTER TABLE "events" ALTER COLUMN "type" SET DATA TYPE text;
  DROP TYPE "public"."enum_events_type";
  CREATE TYPE "public"."enum_events_type" AS ENUM('Hackathon', 'Workshop', 'Info-session', 'Social');
  ALTER TABLE "events" ALTER COLUMN "type" SET DATA TYPE "public"."enum_events_type" USING (CASE "type" WHEN 'hackathon' THEN 'Hackathon' WHEN 'talk' THEN 'Info-session' ELSE 'Social' END)::"public"."enum_events_type";
  DROP INDEX "events_slug_idx";
  DROP INDEX "events_image_idx";
  DROP INDEX "events_form_idx";
  UPDATE "events" SET "date" = to_char("starts_at" AT TIME ZONE 'Europe/Berlin', 'YYYY-MM-DD') WHERE "date" IS NULL;
  UPDATE "events" SET "time" = to_char("starts_at" AT TIME ZONE 'Europe/Berlin', 'HH24:MI') WHERE "time" IS NULL;
  ALTER TABLE "events" ALTER COLUMN "date" SET NOT NULL;
  ALTER TABLE "events" ALTER COLUMN "time" SET NOT NULL;
  ALTER TABLE "events" DROP COLUMN "slug";
  ALTER TABLE "events" DROP COLUMN "starts_at";
  ALTER TABLE "events" DROP COLUMN "ends_at";
  ALTER TABLE "events" DROP COLUMN "sessions";
  ALTER TABLE "events" DROP COLUMN "audience";
  ALTER TABLE "events" DROP COLUMN "spots";
  ALTER TABLE "events" DROP COLUMN "image_id";
  ALTER TABLE "events" DROP COLUMN "image_kind";
  ALTER TABLE "events" DROP COLUMN "recap";
  ALTER TABLE "events" DROP COLUMN "custom_design";
  ALTER TABLE "events" DROP COLUMN "custom_page";
  ALTER TABLE "events" DROP COLUMN "registration_mode";
  ALTER TABLE "events" DROP COLUMN "form_id";
  ALTER TABLE "events" DROP COLUMN "provider";
  ALTER TABLE "events" DROP COLUMN "opens_at";
  ALTER TABLE "events" DROP COLUMN "deadline";
  ALTER TABLE "events" DROP COLUMN "response_by";
  ALTER TABLE "events_locales" DROP COLUMN "context";
  ALTER TABLE "events_locales" DROP COLUMN "date_text";
  ALTER TABLE "events_locales" DROP COLUMN "summary";
  ALTER TABLE "events_locales" DROP COLUMN "tagline";
  ALTER TABLE "events_locales" DROP COLUMN "format";
  ALTER TABLE "events_locales" DROP COLUMN "image_caption";
  ALTER TABLE "events_locales" DROP COLUMN "about";
  DROP TYPE "public"."enum_events_audience";
  DROP TYPE "public"."enum_events_image_kind";
  DROP TYPE "public"."enum_events_registration_mode";
  DROP TYPE "public"."enum_events_provider";`)
}
