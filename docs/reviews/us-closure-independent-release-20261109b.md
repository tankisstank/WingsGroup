# Release-native audit — 2026-11-09b

## Verdict

**CONDITIONAL GO for the reviewed guarded-activation sequence; activation is still blocked at this snapshot.** The candidate and evidence are ready for final proof assembly, but the wrapper must remain blocked until the final nine-gate proof verifies successfully, the under-lock prechecks pass, and the actual WIP publication emits its receipt. This audit does not authorize deployment.

## Evidence checked

- Candidate source: `aa4be70eb0c8c64e3f24594ac4f11e2cef7e7034`; app image `sha256:09b62938...8bb65e`; operations image `sha256:b2b9386e...dd852`; pinned rollback is `release-us094-8054e258` with the old app image. The reviewed operations proof records `linux/arm64` and the expected source label.
- Fresh encrypted backup: `backup-custody-verified-20261109b.json` is `PASS`; 5,688,909 bytes, SHA-256 `40e5701d741d0cfec57abe60dfc2ce8811ce9d9cc23a7a4afbf86ef361153785`; `backup-identity-20261109b.json` reports 228 pages in both source and isolated restore. No repeat restore is required merely because time elapsed.
- Hash checks: all declared hashes in the three supplied gate files and their concrete references matched. The final merged baseline `public-baseline-complete-bound-20261109b.json` is SHA-256 `7fc56d7d39f84a7ec16ee6dbafc77872a9ea9d538400e7a5adbe43c3d48dfe02`; 651/651 declared raw artifacts matched, with zero missing or mismatched files.
- Fresh public subset: review SHA-256 `1559e43b3e3e0f2ca01c954138f9a5a9f7714207ade6c4da39b5b195a6adbf86`, `PASS`, 12 Lighthouse reports, 42 transfers (40 GET samples plus two fingerprints), 147 artifacts, no violations, and both guard exit receipts zero. The merged arithmetic is 42 Lighthouse / 140 GET. The selected TTFB-f cohort is used; the failed eTTFB attempt (`curl56`, HTTP 000, catalog sample 15, exit 1) is retained and excluded.
- Guard evidence: `public-delta-guards-20261109b.json` is `PASS`; LH guard 33 samples and TTFB guard 16 samples, both maximum gap 33 seconds, both exit code 0. Its scope is container identity/restarts, disk, and resources; it makes no continuous DB/config claim.
- Retention policy: raw JSON contains seven `reviewDeadline` values, all exactly `2026-11-09T22:00:00Z`. The plan remains `DRAFT_NOT_INSTALLED`, `retentionCompletion: OPEN`, WIP `pending-review`, and WIP `proofSha256: null`; predecessor manifest revision is 43. The Linux WIP log reports 11 tests `OK`, but its registered/recovered records are test fixtures, not actual publication.
- Installer review: `install-preflight-artifact-20261109b.py` current SHA-256 is `d532c46ece232393db937bc2c075fc7e618f52ae4bb60fe1cc7d41780c9f50ee`. The corrected source uses explicit `require` exceptions, exact resolved `current`/`previous` targets with symlink checks, manifest SHA/revision 43/WIP-null/transaction-complete checks, and durable readback. It was not executed in this audit.

## Findings and dispositions

### P1 — Activation prerequisites are pending execution (BLOCKS THE WRAPPER, NOT THIS REVIEW)

The final operations artifact, hash-bound nine-gate pre-proof, and actual WIP receipt have not been produced. The existing `pre-cutover-proof.json` is dated November 7, 2026 and binds the older evidence. The November 7 operational review explicitly treats these as pending execution prerequisites, so their absence does not invalidate this conditional audit; it does block the wrapper. Do not activate on gate labels alone.

The reviewed order is: assemble the actual nine-PASS proof and require the existing verifier to exit 0; perform the fresh under-lock identity, pointer, metadata, protected-resource, expiry, and capacity checks; publish WIP against predecessor revision 43/SHA `08668dfff2197e8ccde566e8c86ab6fca05bb41b369163a441ef8b3c9ff46406`, binding the actual final-proof SHA into that publication; then retain the atomic/fsync/readback receipt and invoke the reviewed wrapper. The receipt is a separate execution artifact and must not be inserted retroactively into the pre-proof, which would create a circular dependency.

The 11 Linux tests validate registration logic and failure handling, but they do not publish WIP. `register-wip-20261109b.py` runs the pre-proof verifier before reading and checking the proof status, gate count, source, and image IDs (lines 173–180); this confirms the non-circular order. Keep activation blocked until the actual receipt and post-publication evidence exist.

### P2 — Old clone content gap needs bounded runtime checks, but is not a standalone blocker

The old clone has 227 pages versus 228 in live production, 46 versus 47 journeys, 20 versus 21 tours, and 93 versus 99 departures. The gap alone does not prove migration failure: the live DB is the source of truth, the fresh isolated restore matches 228 pages, activation performs no new DB migration/restore, and the pinned rollback app is immutable and data-free. Existing rollback evidence is sufficient for a bounded activation decision, although no deliberate production rollback drill was run.

The exact minimum checks before treating this gap as bounded are:

1. Request `/tour/giac-mo-mua-dong-tho-nhi-ky-tk` on the activation candidate: HTTP 200, expected H1/canonical, `<main>`, no 404 fallback, and no failed referenced asset requests. Record the route response and the loaded asset status/hash evidence.
2. Prove catalog inclusion for slug `giac-mo-mua-dong-tho-nhi-ky-tk` in the actual catalog output/path users use. The 20 fresh catalog bodies are valid HTML with no 404, but contain zero mentions of this slug; inclusion is therefore not demonstrated by the supplied raw catalog cohort. If the catalog intentionally paginates or filters it out, record that expected behavior and test the configured listing path that should contain it.
3. Request `/lich-khoi-hanh` and verify the six live departures for `tourId=192` (`429` through `434`) have correct dates and CTA query targets. Validate each target route returns the expected non-error response with its query intact. The 20 fresh departure bodies consistently contain the new slug, 12 `tourId=192` mentions, and all six departure IDs with no 404 fallback; the browser log confirms the six CTA URLs and no browser errors.
4. Bind these postchecks and their hashes into the final review. If any check fails, keep the release blocked or use the existing bounded rollback wrapper; do not write to the DB.

### P2 — Final public baseline is valid evidence, not blanket performance approval

The two affected routes now have a complete guarded subset and the other five routes remain retained after content-coherence review. The merged baseline explicitly records mixed collection windows, separate LH/TTFB guards, and no whole-baseline concurrent DB/config claim. Treat `BASELINE_VALIDATED_BEFORE_ACTIVATION` as evidence assembly only. The operations review must explicitly dispose metric deltas and accept these limits before activation; do not require a whole private 144-LH/280-GET recollection solely because time elapsed.

### P2 — Gate labels are broader than readiness predicates

`gate-semantic-20261109b.json` is a technical semantic PASS whose own limits say the candidate clone is not content-parity evidence and postactivation checks remain required. `gate-retention-20261109b.json` is a prepared PASS while retention is OPEN and WIP is not installed. The final operations gate must treat these as evidence with blocking conditions and require the verified final proof plus the actual WIP receipt before allowing the wrapper to run.

### P3 — Analyzer limitations are acceptable if kept out of authorization

`analyze-public-post-20261109b.py` self-tests median/p95 arithmetic and rejects an incomplete cohort. The strengthened version also checks complete HTML wrappers, wire byte/time consistency, finite timings, completed Lighthouse windows, and exact sample IDs; its negative missing-baseline test exits `INVALID` as expected. It still does not prove live readiness, continuous guard coverage, browser behavior, or release authorization. The binder's 651-artifact hash check passed. Keep these limits in the final proof.

### P2 — Installer source review passed; execution receipt remains required

The corrected installer no longer relies on `assert` for its safety boundary. It requires non-optimized `python3 -B`, checks exact resolved `current`/`previous` release paths and symlink identity, verifies the expected manifest SHA plus revision 43/WIP-null/transaction-complete state under the lock, and preserves the hardlink, fsync, atomic replace, and readback checks. Source review disposition is **PASS**. It still has no execution receipt here; run the exact reviewed command and retain its self-test/install output before the wrapper is considered runnable.

## Required final sequence

1. Close the catalog-inclusion/runtime asset check and retain the six departure CTA checks.
2. Assemble the actual hash-bound nine-PASS proof with the final baseline and operational files; run the existing verifier and require exit 0.
3. Under the shared lock, recheck current/previous identities, pointer and manifest state, predecessor revision 43, WIP-null/transaction state, expiry, protected resources, and fresh capacity/readiness.
4. Publish WIP against predecessor revision 43 and the actual final-proof SHA using the reviewed atomic/fsync/readback procedure; retain the resulting receipt as a separate artifact.
5. Invoke only the reviewed wrapper/cutover command with exact `8054`/`2265` boundaries, then complete the bounded observation and post-gates before the `22:00Z` expiry.

Checked read-only; no deployment, SSH, registration, or source changes were performed.
