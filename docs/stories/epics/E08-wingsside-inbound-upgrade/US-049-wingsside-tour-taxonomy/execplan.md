# Exec Plan

## Extension approved 2026-12-15 — planned, high risk

1. Inventory current keys and references, including the three additions, drafts
   and versions. Review duplicate and locale conflicts with editors.
2. Add site-scoped catalog and optional relationships on PostgreSQL and SQLite.
   Seed stable keys idempotently and retain old values and provenance.
3. Implement CMS permissions and ordered stops, then enable dual-read discovery
   and invalidate dependent caches. Preserve the six curated Home slots.
4. Run the extension matrix in validation.md, rehearse rollback on a clone and
   review any new-only assignments before reverting to a legacy reader.
5. Record release evidence separately from the original batch.

## Original plan

## Goal

Create a governed taxonomy contract and classify the existing 22 WingSide
BestPrice tours without changing public Home rendering yet.

## Risk Classification

Lane: `high-risk` because the work changes shared `TourProducts`, generated
types, database schema and imported production-shaped content.

## Work Phases

1. Audit the 22 records and current schema on SQLite and PostgreSQL-shaped test data.
2. Finalize field shape and stable vocabulary.
3. Add migration, collection fields, access/filter behavior and generated types.
4. Create validator and dry-run backfill tooling.
5. Complete and approve `data-map.md`.
6. Apply locally, prove idempotence and test multisite isolation.
7. Run typecheck, unit, integration, migration smoke and build.
8. Update Harness/Plane proof; leave production frozen.

## Stop Conditions

- More or fewer than 22 target records resolve for the locked batch.
- A target wrapper belongs to another site.
- Taxonomy cannot be justified from itinerary/source evidence.
- Migration would delete or rewrite existing product content.
- Production apply is requested without backup and release approval.

## Handoff To US-050

US-050 may start UI wiring only after schema migration passes and the local
22-tour data set has no blocking taxonomy gaps.
