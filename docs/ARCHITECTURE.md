# Architecture

## Implemented architecture — October 31, 2026

WingsGroup uses a Payload-first multisite application in `app/`. This records
the existing architecture; it introduces no new architecture decision.

- Next.js 16.2.6, React 19.2.6, and Payload 3.84.1 share one codebase.
- Payload collections, access rules, hooks, localization, drafts, and media are
  the content core. Public routing and queries resolve the current site and
  enforce site ownership of content and relations.
- PostgreSQL is the staging/production database. SQLite is for local bootstrap
  and development. Redis supports shared cache/KV and operational services.
- `app/src/app/` contains frontend, CMS, and API routes; `collections/` contains
  collection definitions; `tours/` contains tour queries, view models, and UI;
  `utilities/` contains shared site and runtime helpers; `lead-capture/`
  contains lead handling; `migrations/` registers versioned schema changes.
- Production runs Linux ARM64 containers on Oracle. The Next standalone app
  image and source/dependency operations image are separate, bound to the same
  source candidate, and pinned by immutable image IDs. Media is mounted from
  shared storage and excluded from release archives.
- Current release: `release-us093-8efdbbf`; previous:
  `release-us093-8fc1217`. US-093 changes the WingsGo departure schedule and
  chart, with no new database migration. See its
  [release evidence](../deploy/oracle/release-us093-8efdbbf-20261031/release.md).

Strategy remains defined by `source/strategy/18`, `19`, and `20`; see the full
filenames in `AGENTS.md`. Product contracts live in `docs/product/`, delivery
proof in story validation and Harness, and customer tracking in Plane.

## Discovery Before Shape

Before proposing implementation shape, identify:

- Product surfaces: browser, mobile, desktop, CLI, API, worker, or service.
- Runtime stack: language, framework, database, queues, providers, and hosting.
- Core domains: the product concepts that deserve stable names and contracts.
- Boundary inputs: user input, API requests, webhooks, jobs, files, credentials,
  provider payloads, and environment configuration.
- Validation ladder: the smallest checks that can prove the selected stack.

Record stack choices in `docs/decisions/` when they meaningfully constrain
future work.

## Default Layering

```text
domain
  <- application
      <- infrastructure
          <- interface
              <- app surfaces
```

## Reference layering template

The example below describes separation of responsibilities. It is not the
current directory tree or a requirement to move the existing Payload code.

```text
app/
  domain/
    entities/
    value-objects/
    repositories/
    services/

  application/
    commands/
    queries/
    handlers/

  infrastructure/
    database/
    logging/
    notifications/

  interface/
    controllers/
    dto/
    presenters/
    routes/
    middlewares/

surfaces/
  browser/
  mobile/
  desktop/
  cli/
```

This is a thinking template, not a scaffold. Create real folders only when a
story enters implementation and the selected stack needs them.

## Dependency Rule

Inner layers must not depend on outer layers.

| Layer | May depend on | Must not depend on |
| --- | --- | --- |
| domain | nothing project-external except tiny pure utilities | framework, database, UI, provider, process/env |
| application | domain | framework, UI, provider, database concrete clients |
| infrastructure | domain, application | interface controllers or UI |
| interface | all backend layers | UI state or platform shell assumptions |
| app surfaces | API contracts and app-facing clients | domain internals directly |

## Parse-First Boundary Rule

Unknown data must be parsed at boundaries before it enters inner code.

Boundaries include:

- HTTP request bodies, params, and query strings.
- Session payloads and identity claims.
- Environment variables.
- Database rows returned from external clients.
- Platform shell payloads.
- Deep links, tokens, and signed URLs.
- Provider webhooks, events, and async payloads.

Target flow:

```text
unknown input
  -> parser
  -> typed DTO or command
  -> application use case
  -> domain object/value object
```

Inner layers should work with meaningful product types such as `UserId`,
`AccountId`, `WorkspaceId`, `Role`, `DateRange`, or domain-specific IDs,
rather than repeatedly validating raw strings.

## Command/Query Boundary

If the product has both reads and writes, keep command/query separation clear at
the code level even when the storage layer is simple:

- Commands mutate state and own audit side effects.
- Queries read state and format for consumers.
- Shared domain rules live in domain/application, not controllers.

## Observability Contract

The logging contract uses canonical JSON records with these fields where
applicable; production readiness and lead services already emit structured
operational records:

- timestamp
- level
- request_id
- user_id when known
- action
- duration_ms
- status_code
- message

Audit logs are product records. Application logs are operational records. Do not
use one as a substitute for the other.
