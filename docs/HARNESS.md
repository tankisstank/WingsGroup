# Harness

Harness is the operational layer for the implemented WingsGroup multisite
application. It records intake, story proof, decisions, traces, and follow-up
work while product contracts and source strategy remain in Markdown.

The app is what users touch. The harness is what agents touch.

## Mental Model

```text
------------------+
| Human intent    |
+------------------+
         |
         v
+------------------+
| Feature intake   |
+------------------+
         |
         v
+------------------+
| Story packet     |
+------------------+
         |
         v
+------------------+
| Agent work loop  |
+------------------+
         |
         v
+------------------+
| Product delta    |
+------------------+
         |
         v
+------------------+
| Validation proof |
+------------------+
         |
         v
+------------------+
| Harness delta    |
+------------------+
         |
         v
+------------------+
| Next intent      |
+------------------+
```

Every task has two possible outputs:

1. Product delta: app code, tests, API shape, data model, or product docs.
2. Harness delta: docs, templates, validation expectations, backlog items, or
   decision records that make the next task easier.

## Current project scope — October 31, 2026

- The application lives in `app/`: Next.js + Payload, PostgreSQL in production,
  SQLite for local bootstrap, and Redis support. See `ARCHITECTURE.md`.
- Product contracts, story packets, decisions, and real test configurations
  exist. The Rust CLI stores operational records in the local Harness database.
- Oracle ARM64 production is running `release-us093-8efdbbf`, with
  `release-us093-8fc1217` retained for rollback. Readiness was rechecked at
  10:35 ICT: ready, database/Redis up, restart count 0.
- US-093 has been delivered to production. Automated E2E proof remains `0` in
  Harness; manual production browser proof is recorded separately. Do not set
  a proof flag from an unrun suite or infer customer acceptance from deployment.
- On October 31, the owner retired US-058 and US-079 as superseded backlog,
  explicitly allowing closure without an identified successor. Both use
  `retired` in Harness and `Đã hủy` in Plane; original test flags remain `0`.
  Totals at the October 31 closure checkpoint: 69 implemented, 5 in progress,
  2 retired, 0 planned.
  See [closure evidence](reviews/2026-10-31-us058-us079-retirement.md).
- The dated [release record](../deploy/oracle/release-us093-8efdbbf-20261031/release.md)
  and [story validation](stories/epics/E07-tour-product-platform/US-093-wingsgo-departure-schedule-v2/validation.md)
  distinguish new checks from historical integration evidence and untested flows.
- Use `./scripts/harness.ps1` on Windows (`scripts/harness.cmd` is a wrapper).
  Its stable repo-local binary is the operational entrypoint; never edit the
  Harness SQLite database directly to bypass the CLI.

## US-094 requirements checkpoint — 2026-11-02

The canonical US-094 packet lives in this main repository at
[`docs/stories/epics/E07-tour-product-platform/US-094-wingsgo-homepage-working-day-departures/overview.md`](stories/epics/E07-tour-product-platform/US-094-wingsgo-homepage-working-day-departures/overview.md).
It defines homepage departure selection using 14/7 working days, excluding
both endpoint dates, weekends, Vietnamese holidays and substitute holidays.
This is requirements authoring only: status `planned`, all four implementation
proof flags `0`. November 2 is the authoring checkpoint, not a delivery deadline.

The main repository and `WingsTravel-us093` currently hard-link the same Harness
database. Do not import or create a duplicate US-094 record when transferring
the documents. Intake #175 and trace #347 remain valid historical records.
See the story's [tracking record](stories/epics/E07-tour-product-platform/US-094-wingsgo-homepage-working-day-departures/tracking.md).

## Durable Layer

Policy documents describe how to work. The durable layer stores what happened.

Operational data — intake classifications, story status, decision outcomes,
backlog items, and execution traces — lives in a SQLite database (`harness.db`)
managed by the Rust Harness CLI at `scripts/bin/harness-cli`. Agents and humans
should use that binary for Harness work. The database is local to each project
instance and `.gitignore`d. The schema is version-controlled under
`scripts/schema/`.

This separation keeps policy docs stable and human-readable while giving agents
a structured, queryable record of operational state. It also prepares the
harness for future observability and automated evolution without adding more
markdown files.

Initialize the database if it does not exist:

```bash
scripts/bin/harness-cli init
```

Common commands:

```bash
scripts/bin/harness-cli intake  --type <type> --summary <text> --lane <lane>
scripts/bin/harness-cli story   add --id <id> --title <text> --lane <lane>
scripts/bin/harness-cli story   update --id <id> --status <status>
scripts/bin/harness-cli trace   --summary <text> --outcome <outcome>
scripts/bin/harness-cli query   matrix
scripts/bin/harness-cli query   backlog
scripts/bin/harness-cli query   stats
```

## Source Hierarchy

```text
User-provided spec or prompt
  input material for first buildout or future changes

docs/product/*
  current product contract derived from accepted input

docs/stories/*
  story-sized work packets and historical evidence

scripts/bin/harness-cli query matrix
  behavior-to-proof control panel backed by the durable layer

docs/decisions/*
  why the contract changed
```

## Plane Work-Item Contract

Plane is the customer-facing tracking layer. Every new or updated work item
must follow these rules:

- Keep the title under 80 characters and use a concise verb + object form.
- Put acceptance criteria, reproduction steps, context, evidence, and detailed
  scope in the description.
- Keep a reference such as `US-042` or `UAT-11` in the title when it improves
  traceability; otherwise store it in the description or the `Mã story` custom
  property.
- Set one owner when ownership is known. For the current WingsGroup workspace,
  use `c0508g` as the default owner unless the user specifies another person.
  Leave reviewer and dependency unset unless explicitly provided.
- Use the standard labels when applicable: `bug`, `feature`, `content`,
  `infra`, `uat`, and `blocked`. These are project-scoped labels and should be
  created in each relevant project.

Label selection follows the work content: `uat` for UAT/testing/QA, `infra`
for deployment, hosting, data, operations, or security, `content` for
content/copy/media/seed work, `bug` for defects, fixes, or remediation, and
`feature` for ordinary product capability work. Add `blocked` only when the
item is in `Tắc nghẽn` or records an external blocker. During cleanup, replace
stale labels instead of accumulating contradictory labels.

### Module and Epic boundaries

- Module is a technical/domain filter: SEO, localization, infrastructure, and
  similar areas.
- Epic is a strategic objective with scope, timeline, and progress tracking,
  such as E01-E08.
- Do not create a Module and Epic with the same name. Use the native Epic work
  item as the primary container; keep a Module only for a distinct technical
  domain or a necessary legacy fallback.

### State decision table

| State | Meaning |
| --- | --- |
| `Kế hoạch` | Idea without a concrete plan |
| `Đã lên kế hoạch` | Planned with a timeline, not started |
| `Tiếp nhận` | Assigned and being prepared |
| `Đang thực hiện` | Active implementation |
| `Đang rà soát` | Review or QA |
| `Chờ xác nhận` | Waiting for stakeholder approval |
| `Tắc nghẽn` | Blocked by a dependency or external issue |
| `Đã bàn giao` | Delivered to client or staging |
| `Hoàn tất` | Done and accepted |
| `Đã hủy` | Cancelled |

For overdue items, inspect proof and child items before changing state. Do not
hide lateness by changing state without evidence. If no work has started and no
approved replacement target exists, record the blocker and request a revised
target date.

Before implementation, product docs describe intent. After implementation,
product docs plus executable tests become the living contract.

## Spec Lifecycle

Harness v0 starts without a tracked project spec. When the human provides a
specification, treat it as input material, not as a permanent operating manual.
Use it to populate product docs, story packets, architecture decisions, and
validation expectations during the first buildout.

After the specification has been decomposed, do not keep extending it as the
living product plan. Ongoing work should update the smaller product docs,
stories, durable proof records, and decision records.

Ongoing work should enter the harness as one of these input types:

- New spec: a project specification that needs to become product docs and
  initial story candidates.
- Spec slice: a selected behavior from the provided spec.
- Change request: a bounded behavior change, bug fix, or product refinement.
- New initiative: a larger product area that needs multiple stories.
- Maintenance request: dependency, architecture, performance, security, or
  operational work.
- Harness improvement: a process, template, proof, or agent-instruction change.

The spec-to-work loop is:

```text
human intent or supplied spec
  -> classify input type
  -> update or create product contract
  -> create story packet or initiative notes when needed
  -> define validation proof
  -> implement or document the blocker
  -> update product docs, stories, durable proof records, and decisions
  -> capture harness friction
```

Large product areas should use scoped initiative notes instead of a second
monolithic specification. An initiative should explain the goal, affected
product docs, candidate stories, validation shape, open decisions, and exit
criteria. If initiative work becomes a repeated pattern, add a template or
record the proposal with `scripts/bin/harness-cli backlog add`.

## Growth Rule

The harness grows from friction.

When an agent is confused, repeats manual reasoning, needs a new validation
command, discovers a missing rule, or sees a recurring failure pattern, it must
either improve the harness directly or record the friction:

```bash
scripts/bin/harness-cli backlog add --title "<short name>" --pain "<what was hard>"
```

The `harness_friction` field on traces also captures per-task friction so
patterns can be queried later:

```bash
scripts/bin/harness-cli query friction
```

## Task Loop

For every task:

1. Classify the request with `docs/FEATURE_INTAKE.md`.
2. Record the classification with `scripts/bin/harness-cli intake`.
3. Locate the affected product docs and story files.
4. Check proof status with `scripts/bin/harness-cli query matrix`.
5. Work only inside the selected lane: tiny, normal, or high-risk.
6. Before finishing, ask whether product truth, validation expectations,
   architecture rules, repeated failure patterns, or next-agent instructions
   changed.
7. Record a trace with `scripts/bin/harness-cli trace`.
8. If harness friction was found, either fix it directly or record it with
   `scripts/bin/harness-cli backlog add`.

## Harness Change Policy

Agents may update directly:

- Story status and evidence via `scripts/bin/harness-cli story update`.
- Test matrix rows via `scripts/bin/harness-cli story add` and
  `scripts/bin/harness-cli story update`.
- Links from story packets to product docs.
- Validation notes and reports.
- Small clarifications tied to the current task.
- Intake records, traces, and backlog items via `scripts/bin/harness-cli`.

Agents should ask for human confirmation before:

- Changing architecture direction.
- Removing validation requirements.
- Changing the source-of-truth hierarchy.
- Changing risk classification rules.
- Replacing the feature workflow.

## Done Definition

A task is done only when:

- The requested change is completed or the blocker is documented.
- Relevant docs, stories, and test matrix entries remain current.
- Validation commands were run when they exist.
- A trace has been recorded with `scripts/bin/harness-cli trace`.
- Missing harness capabilities were recorded with
  `scripts/bin/harness-cli backlog add`.
- The final response says what changed and what was not attempted.

## Available validation commands

Run app checks from `app/`; confirm `package.json` when choosing a gate:

| Command | Proof |
| --- | --- |
| `pnpm run lint` | ESLint |
| `pnpm exec tsc --noEmit --incremental false` | TypeScript |
| `pnpm run test:unit` | Vitest unit suite |
| `pnpm run test:component` | Vitest component suite |
| `pnpm run test:int` | Integration runner |
| `pnpm run test:e2e` | Committed browser E2E runner |
| `pnpm run build` | Production build and standalone preparation |

`validate:quick`, `test:integration`, `test:platform`, and `test:release` are
not package script names in the current app. Platform/release proof uses the
relevant story gates, ARM64 native verifier, readiness, logs, and real browser
checks in the Oracle runbook. Record exact commands, exit codes, and timestamps.

On candidate `8efdbbf`, unit passed 1465/1465 and component passed 488/488 after
rerunning with `--maxWorkers=2` to resolve a concurrent-run timeout. Build,
TypeScript, and lint passed. Those are October 31 release results; a later docs
update does not constitute another test run.

For CLI records, proof flags use `0` or `1`; trace outcomes are `completed`,
`blocked`, `partial`, or `failed`. Query matrix after updates because CLI
validation errors can be printed without a nonzero shell exit code.

## US-094 implementation checkpoint — 2026-11-04

Candidate branch work/us094-implementation-20261104 starts at e4e74614; main dirty changes preserved. Harness intake182, existing AGY wP:p1 implemented, root independently tested. Status in_progress / customer Đang rà soát / Partial; AC10 awaits real annual calendar/source confirmation by editor/admin. Root171 unit/98 component, scoped lint, build including TypeScript/postbuild, isolated PostgreSQL up/down/up, HTTP roles/tenant and anonymous VI/EN browser preview pass. First independent Codex release2P2 resolved with regressions; final re-review interrupted by usage limit, no GO claimed. No push/deploy/production CMS writes. Source docs/stories/epics/E07-tour-product-platform/US-094-wingsgo-homepage-working-day-departures/; run evidence E:/repo/WingsTravel/us094-implementation-20261104/. This checkpoint does not change historical delivered stories.

### US-094 resumed review — 2026-11-04

Codex final review resumed after quota recovery: GO for candidate/local technical readiness at4146f8cc, no remaining P1/P2/P3 in remediation scope; reviewer109unit/4component and UTC/Bangkok assertions exit0. This resolves the quota-related pending-review checkpoint above. App unchanged; root171unit/98component/build/postbuild/browser evidence retained. Story in_progress / Plane Đang rà soát / Partial, AC10 pending actual annual calendar/source confirmation by editor/admin. No production changes or Full-delivery claim. Transcript us094-implementation-20261104/release-review-resumed.log.
