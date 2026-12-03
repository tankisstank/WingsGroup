import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TYPE "public"."enum_pages_hero_presentation" ADD VALUE IF NOT EXISTS 'vertical-video-split';
    ALTER TYPE "public"."enum_pages_hero_presentation" ADD VALUE IF NOT EXISTS 'device-mockup-split';
    ALTER TYPE "public"."enum_pages_hero_presentation" ADD VALUE IF NOT EXISTS 'ambient-video-split';
    ALTER TYPE "public"."enum__pages_v_version_hero_presentation" ADD VALUE IF NOT EXISTS 'vertical-video-split';
    ALTER TYPE "public"."enum__pages_v_version_hero_presentation" ADD VALUE IF NOT EXISTS 'device-mockup-split';
    ALTER TYPE "public"."enum__pages_v_version_hero_presentation" ADD VALUE IF NOT EXISTS 'ambient-video-split';
    ALTER TYPE "public"."enum_hero_presentation_presets_base_template" ADD VALUE IF NOT EXISTS 'vertical-video-split';
    ALTER TYPE "public"."enum_hero_presentation_presets_base_template" ADD VALUE IF NOT EXISTS 'device-mockup-split';
    ALTER TYPE "public"."enum_hero_presentation_presets_base_template" ADD VALUE IF NOT EXISTS 'ambient-video-split';
  `)
}

export async function down(_args: MigrateDownArgs): Promise<void> {
  // Keep enum labels so rolling back the application preserves published pages and versions.
}
