import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "form_submissions"
      ADD COLUMN IF NOT EXISTS "idempotency_key" varchar;
    CREATE UNIQUE INDEX IF NOT EXISTS "form_submissions_idempotency_key_idx"
      ON "form_submissions" USING btree ("idempotency_key");
  `)
}

// Retain request evidence on rollback. Pause intake rather than run a NULL-key writer.
export async function down(_args: MigrateDownArgs): Promise<void> {}
