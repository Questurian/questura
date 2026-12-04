import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// The Instagram links global (/ig page). Trimmed by hand to its own tables:
// the generator also re-created audio_clips/audio_listens and listicle pick
// columns that earlier hand-written migrations already added (their snapshot
// was missing them), and live already has those.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  CREATE TABLE "instagram_links_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"reel_url" varchar
  );
  CREATE TABLE "instagram_links" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  CREATE TABLE "instagram_links_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"articles_id" integer,
  	"single_type_listicles_id" integer,
  	"listicle_itineraries_id" integer
  );
  ALTER TABLE "instagram_links_links" ADD CONSTRAINT "instagram_links_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."instagram_links"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "instagram_links_rels" ADD CONSTRAINT "instagram_links_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."instagram_links"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "instagram_links_rels" ADD CONSTRAINT "instagram_links_rels_articles_fk" FOREIGN KEY ("articles_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "instagram_links_rels" ADD CONSTRAINT "instagram_links_rels_single_type_listicles_fk" FOREIGN KEY ("single_type_listicles_id") REFERENCES "public"."single_type_listicles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "instagram_links_rels" ADD CONSTRAINT "instagram_links_rels_listicle_itineraries_fk" FOREIGN KEY ("listicle_itineraries_id") REFERENCES "public"."listicle_itineraries"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "instagram_links_links_order_idx" ON "instagram_links_links" USING btree ("_order");
  CREATE INDEX "instagram_links_links_parent_id_idx" ON "instagram_links_links" USING btree ("_parent_id");
  CREATE INDEX "instagram_links_rels_order_idx" ON "instagram_links_rels" USING btree ("order");
  CREATE INDEX "instagram_links_rels_parent_idx" ON "instagram_links_rels" USING btree ("parent_id");
  CREATE INDEX "instagram_links_rels_path_idx" ON "instagram_links_rels" USING btree ("path");
  CREATE INDEX "instagram_links_rels_articles_id_idx" ON "instagram_links_rels" USING btree ("articles_id");
  CREATE INDEX "instagram_links_rels_single_type_listicles_id_idx" ON "instagram_links_rels" USING btree ("single_type_listicles_id");
  CREATE INDEX "instagram_links_rels_listicle_itineraries_id_idx" ON "instagram_links_rels" USING btree ("listicle_itineraries_id");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  DROP TABLE "instagram_links_links" CASCADE;
  DROP TABLE "instagram_links_rels" CASCADE;
  DROP TABLE "instagram_links" CASCADE;
  `)
}
