# Documentation Map

This directory holds the WingsGroup project harness, implemented product
contracts, story evidence, deployment runbooks, and Plane mappings.

## Main Files

- `HARNESS.md`: how humans and agents collaborate.
- `FEATURE_INTAKE.md`: how prompts become tiny, normal, or high-risk work.
- `ARCHITECTURE.md`: current Payload-first architecture and boundary rules.
- `TEST_MATRIX.md`: legacy proof map; current proof status is queried with
  `scripts/harness query matrix`.
- `HARNESS_BACKLOG.md`: legacy improvement list; current improvement records
  are stored with `scripts/harness backlog`.
- `GLOSSARY.md`: shared terms.

## Folders

- `product/`: current product contracts derived from `source/strategy/`.
- `stories/`: feature packets and backlog.
- `decisions/`: durable decisions and tradeoffs.
- `handover/`: customer-facing handover package templates and phase-delivery docs.
- `demo/`: concrete walkthroughs that show how the harness transforms input
  into agent-ready work.
- `templates/`: reusable spec-intake, story, plan, decision, and validation
  formats.
- `runbooks/`: production operations, including Oracle ARM64 deployment.
- `plane/`: customer tracking mappings and documentation sources.

## Current State

As of October 31, 2026, the app is implemented under `app/` and deployed on
Oracle ARM64 as `release-us093-8efdbbf`. The previous release,
`release-us093-8fc1217`, is retained for rollback. Production was rechecked at
10:35 ICT: readiness ready, database/Redis up, restart count 0.

Start from:

- [US-093 overview](stories/epics/E07-tour-product-platform/US-093-wingsgo-departure-schedule-v2/overview.md): delivered behavior and acceptance criteria.
- [US-093 validation](stories/epics/E07-tour-product-platform/US-093-wingsgo-departure-schedule-v2/validation.md): dated proof, release history, and checks not repeated.
- [Release record](../deploy/oracle/release-us093-8efdbbf-20261031/release.md): immutable images, backup/restore, cutover, and browser results.
- [Oracle runbook](runbooks/oracle-vps-arm64-deployment.md): packaging, schema gates, cutover, and rollback.

Use `./scripts/harness.ps1 query matrix` for current proof and `query backlog`
for open operational improvements. Deployment evidence does not imply customer
acceptance or completion of unrelated stories.
