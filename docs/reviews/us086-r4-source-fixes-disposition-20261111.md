# R4 source corrections and release disposition — 2026-11-11

Release remains **NO-GO**. The strict20:29ICT activation cutoff has passed; no
policy renewal, activation, WIP46 registration, image build or CMS write occurred.
The policy itself expires23:59ICT and still prohibits additional builds/evictions.

The measured aa4be70e checkout/image remains intact. Corrections are isolated in
`us-closure-20261111/tour-performance/review-fixes`, branch
`work/us086-r4-review-fixes-20261111`, based on aa4be70e. No commit/push performed.

| Finding | Correction | Current disposition |
|---|---|---|
| P2 authoring privileged discovery/locks before authorization | Evaluate collection write access before discovery; scope data/version reads; reject foreign requested sites and duplicate sources; require both draft/public scope; retain sorted locks, post-lock409 and bulk membership pinning | Independently reviewed source correction; realPG proof pending |
| P2 inherited TourCurations cross-site deletion | Existing manager/site access helper plus scoped single-ID authorization before Payload beforeDelete; preserve default/binding hooks | Independently reviewed source correction; realPG proof pending |
| P3 generic resolver logging | Sanitized allowlisted reasons, bounded request IDs, no raw errors; recognized causes precede fetch-only TypeError fallback; sanitize late-acquisition cleanup | Independently re-reviewed source correction |
| P1 performance and P2 public applicability | None verified | OPEN, blocks release |

Initial targeted auth review found two furtherP2 cases (hidden foreign draft and
curation beforeDelete ordering). Both were corrected and re-reviewed. Initial
logging review found TypeError incorrectly masking known causes; corrected and
re-reviewed. Do not cite initial unit passes alone as resolution.

Fresh validation in the isolated checkout:

- `pnpm exec vitest run --config vitest.unit.config.mts tests/unit/authoringConcurrency.unit.spec.ts tests/unit/authoringAuthorization.unit.spec.ts tests/unit/tourCurationDeleteAccess.unit.spec.ts tests/unit/wingsGoTourCuration.unit.spec.ts`:52tests/4files,exit0,20:54ICT.
- `pnpm exec vitest run --config vitest.unit.config.mts tests/unit/publicTourFailureLogging.unit.spec.ts tests/unit/publicTourRouting.unit.spec.ts tests/unit/publicTourRoutingResolver.unit.spec.ts tests/unit/publicTourRoutingEndpoint.unit.spec.ts tests/unit/proxy.unit.spec.ts`:182tests/5files,exit0,20:48ICT.
- `pnpm exec tsc --noEmit --incremental false`:exit0, latest typecheck-review-fixes-2116.log.
- Target ESLint exit0;7no-explicit-any warnings in authorization test fixtures.
- Independent auth re-review reran26tests and3bounded probes; independent logging
  re-review reran10tests and7bounded probes. Neither is release/runtime clearance.

Logs are retained under the checkout and its parent artifact directory. Final
independent verdicts are recorded alongside this file:
`us086-r4-release-audit-20261111.md`,
`us086-r4-source-auth-rereview-20261111.md`,
`us086-r4-resolver-rereview-20261111.md`.
Raw original CLI logs, including findings before correction, remain under
`us-closure-20261111/tour-performance/`.

The full-no-pool-phases collectors retained280GET/140LH with collector exits0,
but runner1: inherited diagnostic guard1800s expired18:26:29ICT. The whole cohort
is INVALID;1278files bound in invalid-cohort.json. No timeout/HTTPfailure/open-reset
cannot replace missing guard coverage. Public baseline barrier stayed closed.
Retain the old valid five-pair failure and every failed attempt; no favorable
subset, policy exception, absolute-SLO acceptance or performance fix is claimed.

Locked runtime receipt203013 actual13:30:13.207807Z: ready, current8054/previous2265,
manifest45/exacthashes, all three identities/starttimes/restart0/OOMfalse unchanged.
Reserve12526.792193s means activationReserveWindowOpen=false. No postcutover
acceptance exists because no cutover occurred. Backup/content freshness, complete
performance/public applicability and remaining nine-gate bindings remain open.

Harness query matrix2116 exits0: US056/075/077/086in_progress. Historicalimplemented
US087/092 does not establish new production acceptance. Preserve11WingSide
published/11draft/55sitemapURLs,64ENtour drafts, approvedEN307→VI and CMS66/7disabled.
Plane cutoff sync patched23/missing0; verified20:53ICT with missingDates0,
genericChildNames0,incorrectEpicParents0. Four US remain open; dates unchanged.

### PostgreSQL proof follow-up — 2026-11-11 22:07 ICT

The real shared-hook minimal-Payload/Postgres proof is now recorded with parent
CLI exit0, review-fixes/authoring-pg-proof-2202.log (15:03:20–15:03:21.454Z).
Denied anonymous/context/cross-site update/delete/restore403 without foreign lock
wait; bulk only assigned IDs; real own-site advisory wait then commit/write68ms;
teardown0fixtures/0transactions. This replaces pending status for this bounded
hook proof only, not full-app/curation runtime/E2E/performance acceptance.
Initial parent run hung after assertions due SDK listener socket; retainedexit-1.
Test CLI now asserts cleanup before finalresult/exit, disables type generation.
Owned local disposable container removed after identity/emptyDB verification;
no other local/VPS resource touched. Latest tsc-final2204exit0.

Fresh locked runtime220618 at15:06:18.953907Z: ready/current8054/previous2265,
manifest45/exacthashes/threeidentities/restart0/OOMfalse unchanged. Reserve6761s,
activation windowclosed, policy56692f6d unchanged/expiry23:59/no renewal. R4image
has none of source fixes. Performance/public/app acceptance and freshness gates
remain open; fourUS stay open. No deploy/build/CMS/WIP46/cleanup on VPS.
