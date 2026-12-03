import { sql, type MigrateDownArgs, type MigrateUpArgs } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs) {
  await db.execute(sql`
    CREATE TABLE e13_video_jobs (
      id bigserial PRIMARY KEY,
      scope text NOT NULL,
      identity text NOT NULL,
      digest text NOT NULL,
      snapshot jsonb NOT NULL,
      state text NOT NULL DEFAULT 'queued',
      checkpoint jsonb NOT NULL DEFAULT '{}',
      lease_token uuid,
      lease_until timestamptz,
      video_id text,
      approved boolean NOT NULL DEFAULT false,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE UNIQUE INDEX e13_video_desired ON e13_video_jobs(scope)
      WHERE state <> 'superseded';
    CREATE INDEX e13_video_claim ON e13_video_jobs(state, created_at);
    CREATE TABLE e13_video_control (
      singleton boolean PRIMARY KEY CHECK(singleton),
      paused boolean NOT NULL DEFAULT false,
      last_worker_poll timestamptz
    );
    INSERT INTO e13_video_control(singleton) VALUES(true);
    CREATE TABLE e13_video_commands (
      role text NOT NULL,
      command_id text NOT NULL,
      request_hash text NOT NULL,
      result jsonb NOT NULL,
      PRIMARY KEY(role, command_id)
    );
  `)
}

export async function down({ db }: MigrateDownArgs) {
  // Preserve receipts and media provenance if the pilot has already run.
  await db.execute(sql`
    LOCK TABLE e13_video_jobs, e13_video_commands IN ACCESS EXCLUSIVE MODE;
    DO $$ BEGIN
      IF EXISTS (SELECT FROM e13_video_jobs) OR EXISTS (SELECT FROM e13_video_commands) THEN
        RAISE EXCEPTION 'Disable E13 and archive its job and command records before rollback';
      END IF;
    END $$;
    DROP TABLE e13_video_commands, e13_video_jobs, e13_video_control;
  `)
}
