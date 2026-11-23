# R4 audit verdict: RELEASE NO-GO

**Code verdict: changes required.** I found two reproducible authorization/availability defects below. The reviewed operations safeguards remain conditionally acceptable, but neither they nor favorable diagnostic measurements establish release clearance.

Read-only audit of **aa4be70eb0c8c64e3f24594ac4f11e2cef7e7034 against 8054e258**. No agents, SSH, writes, deployment, policy changes, or story closure. Required architecture/strategy documents, runbooks, checkpoints, implicated application code, operations, and exact WIP registration source were inspected.

References below use:
- **C:** supplied candidate checkout; application paths relative to C.
- **R:** `E:\repo\WingsTravel\us-closure-20261110\listener-fix-r4`
- **W:** `E:\repo\WingsTravel-us093\us-closure-20261110\listener-fix-r4\wip-registration\register-wip-r4-20261110.py`
- **P:** `E:\repo\WingsTravel\us-closure-20261111\tour-performance`

## Findings

### P1 — Performance clearance remains blocked

I independently verified **36 artifact hashes** and recalculated all ten raw reports in `R\paired-nov11-client-cancel\lighthouse`:

| Median | Baseline | Candidate | Regression |
|---|---:|---:|---:|
| LCP | 2997.123 ms | 3810.554 ms | **+813.431 ms** |
| TBT | 335 ms | 437.5 ms | **+102.5 ms** |

These reproduce the retained failed gate, not merely its report summary.

The `agent:false` detail-only cohort improves results under changed measurement conditions; it does not erase that failure. `full-no-pool/incomplete.json` explicitly records **280 GETs, only 6/140 Lighthouse reports, collector exit 1**, and an upstream warmup timeout. The separate `full-no-pool-phases` attempt remains underway/unaccepted; I neither waited nor interfered.

**Required:** complete, independently reconciled full-scope evidence under controlled conditions, including failed samples and timeout disposition. No source-cause or performance-exception clearance exists. Evidence: `P\REPORT.md:6–19,305–377`.

### P2 — New authoring locks execute before authorization

`app/src/tours/authoringLock.ts:77–110` discovers documents with `overrideAccess:true` and acquires their **site-wide** advisory locks without first checking the caller’s site/write authority.

The installed Payload implementation confirms ordering: `app/node_modules/payload/dist/collections/operations/updateByID.js:21–46` invokes `beforeOperation` **before** `access.update`. Bulk update follows the same ordering.

An in-memory execution of the actual transpiled hook reproduced four privileged reads and acquisition of `tour-authoring:site:2` for both an anonymous request and a legitimate site-1 editor targeting site 2. No database writes occurred.

Subsequent access checks still prevent the update; this is **unauthorized cross-tenant work and lock contention**, not demonstrated data disclosure. Broad predicates amplify the availability risk.

**Required:** authorize and scope lock discovery before privileged reads/locking, while preserving post-lock scope rechecks. Add denied anonymous/cross-site and bulk-request tests, including PostgreSQL contention coverage.

### P2 — Inherited cross-tenant TourCuration deletion remains possible

`app/src/collections/TourCurations.ts:20` still uses `contentDeleteAccess`; `app/src/access/roles.ts:62–63` checks role only, not assigned sites.

`app/src/collections/TourCurations/hooks.ts:118–157` checks default/page-binding protection using privileged reads but never ownership. Therefore a site-1 manager passes both guards for a site-2 **non-default, unbound** curation. Executing those actual guard functions in memory confirmed this; no deletion was attempted.

This defect already exists in the production baseline, but remains in the curation surface implicated by this release. The candidate fixes scoped deletion in four other collections, not this one.

**Required:** site-scoped deletion authorization and a cross-tenant regression test; retain default/binding protections.

### P2 — Public baseline applicability is not established

`R\evidence-binding-nov11\applicability-check.json:5,187–193` records `APPLICABILITY_UNPROVEN`, including content differences on home, departures, catalog, and EN home.

The exact supplied `public-before-r4-20261111b` directory contains scripts but **empty raw/Lighthouse directories and no completed collector/guard/bound-baseline receipts**. Its predecessor’s review explicitly says `BASELINE_INCOMPLETE`. Status/title checks cannot establish content equivalence.

**Required:** a complete guarded public cohort, or independently justified applicability binding with substantive content/media/data comparisons—not inherited PASS labels.

### P3 — Resolver failure diagnostics still discard useful cause information

`app/src/proxy.ts:381–384` and `app/src/app/(payload)/api/internal-public-tour-route/route.ts:25–32` collapse failures into generic unavailable/lookup-failed logs. Request IDs help correlation, but do not distinguish authentication rejection, connection failure, deadline expiry, or database failure.

This preserves the diagnostic limitation exposed by R3. **Required:** sanitized failure classification without logging signing headers, cookies, credentials, or private database details.

## Resolved findings and safeguards

- **R3 listener defect:** R4 compose explicitly sets `HOSTNAME=0.0.0.0`, retaining loopback-only host publishing. Listener verification checks actual connectivity, unauthorized resolver rejection, image, start time, restart count, and OOM state. This fixes the demonstrated configuration discrepancy; it cannot recover R3’s discarded exception.
- **Final-idle capacity/time races:** corrected in normal/recovery WIP paths (`W:578–591,742–753`) and activation (`R\operations\verify-cutover-proof.py:143–152`). Exact current source hashes match the November 11 pin review. Retained ARM64 logs show **60/60 WIP and 16/16 operations** tests—not newly rerun tests.
- **Race/cache handling:** authoring shares tenant locks, pins bulk membership, incorporates variants into revisions, and invalidates after commit. Resolver decisions use bounded, read-only repeatable-read transactions with late-acquisition cleanup; transport is no-store. Remaining load/contention and invalidation-failure behavior needs runtime proof.
- **Locale/preview:** signed purpose-bound loopback requests, exact preview document/site/path/locale checks, strict EN publication reads, and same-site wrapper checks were traced. No additional bypass was established. Header diagnostics do not prove production performance.
- **Migration/backward compatibility:** no migration, dependency-lockfile, or Next-config delta. Existing records show 53 applied migrations plus the exact legacy marker, pending zero. Rollback restores both pointers and immutable old image without restoring the live database.

## Evidence freshness and remaining gates

Fresh local hash checks passed **33/33** across source/review/test bindings, rehearsal artifacts, encrypted backup custody, migration log, native verifier, and operations/WIP identities.

Backup/restore actually dates to **November 10, 12:21Z**; migration inspection to **12:46Z**. Native execution at **20:44Z** proves app-image Sharp/Next/libsql behavior; operations-image coverage there is identity/platform inspection. Custody is not a second restore. Rollback evidence combines preserved R3 rollback and later semantic/readiness checks—not a new R4 rollback drill.

`git merge-base --is-ancestor 8054e258 aa4be70e` exited **0**; tracked working-tree diff is empty. The existing diagnostic Header test remains untracked. Build/unit/component/typecheck results are historical, except the already-recorded Header diagnostics; none were rerun here.

Before clearance: resolve/dispose findings, complete performance/public-baseline gates, establish backup/content freshness, bind all nine preproof gates and exact scripts, then perform separately authorized guarded registration/activation and activation-bound public/browser acceptance. **Force-recreate entails interruption risk; zero downtime is not proven.**

The last inspected production receipt is **November 11, 10:49:17Z**: current8054/previous2265, manifest45/hash22b9ac02…, readiness healthy. Policy56692f6d remains fixed: expiry **16:59Z**, activation strictly **before13:29Z /20:29ICT**, reserve **>12600 seconds**. Boundary assertions passed. **Never renew automatically.**

Preserve frozen rolled-back R3, 11 WingSide drafts/11 published/55 sitemap URLs, 64 EN tour drafts, approved EN307→VI fallback, disabled CMS66/7 executors, and open stories.

**Not checked anew:** live production, real PostgreSQL exploit/contention, browser acceptance, full suites, or ongoing rerun completion. No fixes applied; release and source findings remain unresolved.
