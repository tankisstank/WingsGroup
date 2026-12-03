# Restored-source independent consultation

## Bounded lock-fix re-review and Lead disposition

Reviewer response on manifest7688703c,13November2026:

> P2 resolved in the lock-fix candidate; no new source/security finding in this bounded delta. Manifest and33/33 file hashes match. Removing exactly the two overrideLock:false additions reproduces the prior source hash.
>
> The PostgreSQL rehearsal adequately covers the reported defect: four locked apply/rollback attempts reject, preserve the editor lock and CMS/version-count state; unlocked apply/rollback complete with readback. The supplied typecheck log is absent, so I cannot independently confirm that reported result.
>
> Production handoff, runtime/cache invalidation, ARM64/performance and seven-AC acceptance gates remain open. No files changed or tests executed.

Lead ACCEPTS bounded P2 resolution/re-review, not release. The missing log
observation is correct: silent tsc produced no Tee file. Fresh recorded rerun
production-office-lock-typecheck-recorded-20261113.log contains start13:17:17UTC,
TYPECHECK_EXIT=0,end13:17:50UTC. Release remains rejected/pending gates.

## Original whole-source review

Reviewer: 0bd3d7b5-563c-4b4f-9a19-adda9ca61c33. Exact response preserved below.

**US-096 consultation: 1 P2 finding. Not release approval.**

### Candidate identity
- Candidate: `E:/repo/WingsTravel/us096-implementation-20261111/production-candidate`
- HEAD/base: `8054e258fb9dd622d262c342253457770ee5a864`.
- Contract SHA256 matched `e64808f37f27fc4cdf3d44b2c5ed53cc12895e57a34e2152a2b946ccb26ad500`.
- **33/33 file hashes matched before inspection and again at audit end.**
- Read shared protocol, repository instructions and mandatory docs. `docs/WORKSPACE_PROTOCOL.md` was absent. Graph returned `empty_graph`; no indexing performed.

### P2 — office CLI bypasses and deletes another editor’s CMS lock
**Locations:** candidate-relative `app/scripts/us096-production-office.ts:189` and `:207`.

Both settings and page `payload.update` calls omit `overrideLock`. The installed Payload implementation defaults `overrideLock = true` in `app/node_modules/payload/dist/utilities/checkDocumentLockStatus.js:3`; it skips the other-user lock rejection and deletes matching lock records at lines 66–72.

**Trigger/consequence:** an editor has contact page 186 open with an active lock but has not yet saved a differing draft. The draft comparison at CLI lines 195–202 passes. Apply or rollback then ignores and removes that editor’s lock while publishing the office patch. The database row lock does not substitute for this CMS editing lock. This changes editor-owned operational state outside the promised two settings fields plus one contact leaf, permitting stale editor work to compete with the patch.

**Minimal fix:** pass `overrideLock: false` on both update calls. Add a focused check with a live other-user lock: apply/rollback must reject, preserve the lock, and roll back all owned CMS changes.

This is a source-established finding; I did not execute the conflicting-editor scenario.

### Other audited areas
No additional substantiated P1/P2/P3 finding in the inspected candidate:
- WingsGo source/public mappings, exact `/tour` redirect, query preservation and unchanged detail routes.
- Published locale inventory, preview path/document binding, sitemap projection and added cache-hook surfaces.
- Approved-office trust predicate retains governed Group routes; EN footer reads CMS office data.
- Ordinary editor/site-manager approval remains; policy changes retain the super-admin gate.
- Office plan digest/identity checks, narrow leaf patch, stale preimages, transactional writes and no-op readback.

The CLI correctly avoids attempting rollback **after a confirmed commit** when readback fails. However, such a failure still requires operator reconciliation: exit 1 must not be interpreted as proof that nothing committed. `void payload.destroy()` followed by explicit process exit is not evidence of completed cleanup.

### Evidence and remaining gates
Read-only commands used: `Get-FileHash`, `git rev-parse HEAD`, `git diff/status`, targeted source reads/searches, and `scripts/harness.ps1 query matrix`. Hash checks and Harness query exited 0.

Existing logs—not fresh runs by this reviewer—show:
- `production-candidate-unit-final-20261113.log`: **96/96**, 11 files, 19:58:42.
- `production-footer-locale-green-20261113.log`: **23/23**, 3 files, 19:55:38.
- Disposable PostgreSQL apply/no-op/rollback/readback outputs; stale-plan rejection reports changed `updatedAt`.
- Older webpack/postbuild completion exists; inspected build-r3 log contains only build startup. The located typecheck logs do not establish the newly reported fresh typecheck against this exact final contract.

Before release: resolve P2; obtain final candidate-bound build/postbuild/typecheck proof; complete coordinated runtime/cache invalidation, ARM64/provenance/backup and performance gates; obtain explicit resource handoff and production-domain browser/CMS verification. Owner doc records **November 13, 2026, 18:31 ICT automatic rollback to 8054**, `NO_PASS` with seven performance flags—not seven proven code bugs. All seven US-096 AC remain unaccepted; production alias 404 is not a defect.

**No files changed, no subagents, no SSH/DB/browser/build/test execution or production acceptance. Risk remains at release gates and the active-editor lock bypass above.**
