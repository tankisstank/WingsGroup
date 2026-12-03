## Verdict

**Both previous P2 findings are addressed in the inspected working-tree source over HEAD `aa4be70e`. No actionable residual P1/P2/P3 found within this targeted scope.** This is not release clearance.

### 1. Draft/public authorization — addressed

`app/src/tours/authoringLock.ts:96–159`

- Scoped single-ID discovery requires the ID in both views; a foreign counterpart produces **403 before locking**.
- Scoped bulk discovery rechecks its initial union by ID, independently of the original mutable predicate. Site locks are rebuilt from retained documents.
- Post-lock loss of an authorized counterpart produces **409**.
- Super-admin and explicit trusted override retain union discovery and both-site locking.

### 2. Curation delete ordering — addressed

`app/src/collections/TourCurations.ts:20–33`

tokens used
401,689
The scoped, ID-only lookup returns `false` for an inaccessible ID before privileged deletion guards run. Installed **Payload 3.84.1** confirms `executeAccess` precedes `beforeDelete`; a false result throws 403 immediately. Bulk deletion retains its scoped `Where`, while super-admin and explicit override semantics remain intact. Default/binding hooks are unchanged.

The regression at `app/tests/unit/tourCurationDeleteAccess.unit.spec.ts:66–84` invokes the actual exported `deleteByIDOperation`: foreign ID 99 returns **403**, with neither `beforeDelete` nor `findByID` called.

## Independent verification

From `app/`:

```text
pnpm exec vitest run --config ./vitest.unit.config.mts --no-cache tests/unit/authoringConcurrency.unit.spec.ts tests/unit/authoringAuthorization.unit.spec.ts tests/unit/tourCurationDeleteAccess.unit.spec.ts
```

**26 tests passed across 3 files; exit 0**, November 11, 2026, **20:03:34 ICT**.

An additional source-loaded `node --input-type=module -` harness passed **three in-memory cases, exit 0**: differing bulk predicates across states, removal of foreign counterparts without retaining their site locks, and two-site union locking for super-admin/explicit override. These are mocked checks, not database proof.

Not checked: fresh tsc, real PostgreSQL/runtime, resolver diagnostics, full suite, build or performance; no edits, spawning, SSH, deployment or policy changes.
Risk remains unchanged: R4 lacks these fixes; performance/public remain **NO-GO**. November 11 activation cutoff **20:29 ICT**, expiry **23:59 ICT**, with no automatic renewal.
