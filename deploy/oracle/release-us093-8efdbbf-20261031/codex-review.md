# Independent predeployment audit

**Date:** October 31, 2026  
**Candidate:** `8efdbbf74bef99dad68c478b74699e5ea73bf3bd`  
**Deployed baseline:** `8fc1217`

## Verdict

**NO-GO for deployment using the runbook verbatim.** One existing P2 operational finding remains.

**The application diff has no identified release-blocking code findings.** Deployment can proceed once the extraction issue below is addressed and the parent’s candidate build/test gates pass.

## Findings

### P2-1 — Release extraction still encounters a known overwrite conflict

**Locations:**

- [Deployment runbook:73](/E:/repo/WingsTravel-us093/docs/runbooks/oracle-vps-arm64-deployment.md:73)
- [Deployment runbook:82](/E:/repo/WingsTravel-us093/docs/runbooks/oracle-vps-arm64-deployment.md:82)
- [Packaging script:22](/E:/repo/WingsTravel-us093/deploy/oracle/package-release.ps1:22)

The package includes `relink.sh`, while the upload command also places `relink.sh` directly in the release directory. The subsequent `unzip -q release-clean.zip` therefore encounters an existing file and requests an overwrite decision.

This is a confirmed operational failure, not a hypothetical one: [validation.md:331](/E:/repo/WingsTravel-us093/docs/stories/epics/E07-tour-product-platform/US-093-wingsgo-departure-schedule-v2/validation.md:331) records the previous deployment stopping at this exact conflict and requiring manual recovery.

**Impact:** unattended release preparation can block or abort. It occurs before cutover, so following the documented sequence preserves the running release.

**Required resolution:** remove the redundant upload, or use explicit noninteractive overwrite behavior such as `unzip -oq release-clean.zip < /dev/null`, deleting the archive only after successful extraction.

**Classification:** inherited runbook defect; not introduced by this candidate.

**P1:** none identified.  
**Additional P2/P3 in the application diff:** none identified.

## Audit coverage

| Area | Assessment |
|---|---|
| Race conditions | New calculations use request-local data and pure client derivation. No new asynchronous mutation, shared mutable state, or database write path. Existing pagination consistency under concurrent CMS edits is unchanged. |
| Stale reads/cache | Backdrop and totals derive from the same snapshot. No new cache, cache key, or invalidation path. Previous dynamic-render/cache evidence remains applicable; it is historical evidence, not a fresh candidate verification. |
| Migration safety | No migration, collection, package manifest, or lockfile changes in the compared range. `chartBackdrop` is an application DTO addition. |
| Site isolation | Backdrop selection uses `toursMap`, after product ownership/publication checks and media ownership validation. The existing URL policy remains unchanged. See [wingsGoSchedule.ts:485](/E:/repo/WingsTravel-us093/app/src/tours/wingsGoSchedule.ts:485), [media validation:61](/E:/repo/WingsTravel-us093/app/src/tours/wingsGoSchedule.ts:61), and [backdrop selection:648](/E:/repo/WingsTravel-us093/app/src/tours/wingsGoSchedule.ts:648). |
| Image/backdrop safety | The background is decorative, `aria-hidden`, and cannot intercept pointer input. Missing/failed images leave the card background available. No server-side image fetch was introduced. URL quotes are encoded before CSS interpolation. |
| Chart filtering | Visibility uses whole-snapshot totals; facet counts continue applying every filter except month. Globally empty months collapse, filter-empty months remain disabled, and a selected empty month remains represented. |
| Accessibility | Native buttons, accessible month/count labels, pressed state, keyboard handlers, focus styling, and reduced-motion rules remain. The verification date is passed to the chart when suppressed in the hero. |
| Production disruption | No new runtime dependency, startup requirement, endpoint, or schema change. Existing immutable-image, readiness, rollback, and media-exclusion safeguards remain applicable. The extraction defect above must be handled. |

## Previous consultation disposition

The prior review covered `5ed5a1a`, not this candidate. Its findings resolution was read and applied.

The documented mobile primary-CTA fix, baseline test/type fixes, slow-query logging, cache/JavaScript-disabled evidence, selector scoping, and AC-matrix updates are already in the deployed baseline. This diff does not reverse those changes. The documented secondary-link/FAB overlap remains an existing accepted limitation.

## Evidence and boundaries

Read-only commands completed successfully:

- `git rev-parse HEAD` — matched the requested candidate, including the final check.
- `git diff --stat 8fc1217..HEAD -- app/src app/tests` — **11 files, 226 insertions, 19 deletions**.
- Full requested source/test diff and deployment runbook inspected.
- Migration/collection/dependency diff query — empty.
- Final working-tree comparison for all reviewed files — empty; reviewed content still matched HEAD.

Other generated files changed concurrently during review; they were not modified by this reviewer and are outside this committed-diff assessment.

**Not checked:** builds, tests, live browser behavior, ARM64 artifacts, SSH, or production state, as requested.  
**Remaining risk:** parent verification must cover this exact candidate; the documented extraction conflict must be resolved before deployment.