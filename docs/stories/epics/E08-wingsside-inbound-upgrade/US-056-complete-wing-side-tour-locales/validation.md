# US-056 Validation

## Audit Baseline — 2026-07-29

Production strict API audit (`fallbackLocale: false`) found:

| Locale | Tour title | Summary | Route/CTA/meta | Itinerary title/route/summary | Includes |
| --- | ---: | ---: | ---: | ---: | ---: |
| EN | 22/22 | 22/22 | 22/22 | 116/116 | 331/331 |
| VI | 0/22 | 0/22 | 0/22 | 0/116 | 0/331 |
| ES | 0/22 | 0/22 | 0/22 | 0/116 | 0/331 |
| IT | 0/22 | 0/22 | 0/22 | 0/116 | 0/331 |
| PT | 0/22 | 0/22 | 0/22 | 0/116 | 0/331 |

The 22 localized wrapper Pages retain translated title and metadata in all
four target locales. The checked-in approved editorial catalog passes its
focused localization/production tests `9/9`.

Browser inspection confirms:

- VI, ES, IT and PT Journeys cards use English tour titles and summaries.
- VI shows `Gia theo yeu cau` and
  `Gia cuoi cung duoc xac nhan truoc khi giu cho`.
- PT shows `Preco sob consulta` and
  `O preco final e confirmado antes de qualquer bloqueio`.
- ES renders `1 DÍAS`; IT renders `1 GIORNI`; PT renders `1 DIAS`.
- The VI Tour Detail sample has localized shell labels but an empty H1 and
  missing localized product sections.

## Proof Strategy

The story is complete only when content-source validation, PostgreSQL
restoration proof, application tests and public production browser checks all
agree. HTTP 200, route count or English fallback is not sufficient evidence.

## Test Plan

| Layer | Cases |
| --- | --- |
| Unit | Catalog checksum, required fields, English-leak detection, VI/PT accents, locale singular/plural |
| Integration | Strict Payload locale reads; Page/TourProduct write and rollback; taxonomy-only update preserves all target locale checksums |
| E2E | Five Journeys routes; all 110 Tour Detail locale routes; non-empty localized sections; no English sentence leakage |
| Platform | PostgreSQL backup/restore drill; signed plan dry-run/apply/verify/idempotence/rollback; canary and production smoke |
| Performance | Locale projection does not introduce unbounded per-card queries; listing response remains within release baseline |
| Logs/Audit | Machine-readable before/after field counts, checksums, mutation totals and blocked promotion reasons |

## Fixtures

- Exact 22 published WingSide BestPrice TourProducts.
- Exact 22 same-site wrapper Pages.
- English source manifest and accepted `vi`, `es`, `it`, `pt` editorial JSON.
- Representative tours: one-day Mekong, four-day Central Vietnam and a
  long multi-region itinerary.
- Taxonomy-only update fixture that must preserve localized editorial rows.

## Planned Commands

```text
pnpm exec vitest run <focused US-056 unit tests> --config ./vitest.unit.config.mts
pnpm exec vitest run <focused US-056 integration tests> --config ./vitest.config.mts
pnpm run test:e2e:wingsside:tour-locales
pnpm run import:wingsside:tour-editorial:prod:plan
pnpm run import:wingsside:tour-editorial:prod:apply
pnpm run import:wingsside:tour-editorial:prod:verify
```

Production commands must include the existing explicit environment, release,
operator, plan and backup guards. Exact invocations and artifact paths are
added only after the implementation is prepared.

## Release Gates

1. Source catalog and checksums pass.
2. Current broken state fails the new strict validator.
3. PostgreSQL rehearsal proves apply, verify, idempotence and rollback.
4. Encrypted production backup and restore drill pass.
5. Production apply restores all 88 translated tour-locale pairs.
6. API audit reports complete required fields and zero English leakage.
7. Browser E2E and representative visual checks pass across five locales.
8. Canonical, hreflang, responsive layout and console checks pass.

## Acceptance Evidence

Prepared locally and on disposable PostgreSQL:

- Approved normalized English baseline: 22 tours, 129 inclusions, 202 exclusions.
- Target catalogs: VI/IT/ES/PT each contain 22 tours, 129 inclusions and 202 exclusions.
- Strict catalog findings: 0.
- Focused automated suite: 4 files, 19 tests passed.
- Fresh migration and schema assertion: 4 tables, 10 enums, 10 foreign keys, 2 unique locale indexes.
- Rehearsal seed: 22 tours, 22 wrappers, 5 locales.
- Canary apply: 4 updated, 106 unchanged; strict verify checked 88.
- Full apply after canary: 84 updated, 26 unchanged; strict verify checked 88.
- Idempotent re-apply: 0 updated, 110 unchanged (22 English + 88 locale entries).
- Rollback: 88 locale entries updated back to the signed before state; 22 English entries unchanged.

The 2026-07-29 production-attempt report records the backup, production apply
and strict verification. Current direct strict API and complete browser-matrix
evidence still need to be rechecked after the remaining UI copy fix is released.

The three independent-review blockers are implemented and covered by the
rehearsal: signed English commercial-array mutation, enforced encrypted
backup/checksum/restore-drill evidence in the write CLI, and a parent full-plan
checksum embedded in the canary plan and required during promotion/rollback.

## Production UI spot-check — 2026-09-25

Read-only browser checks against `https://wingside.vn` found:

- Journeys pages in `en`, `vi`, `es`, `it` and `pt` returned rendered content,
  the expected localized heading, and a total of 22 journeys. Eight cards are
  initially rendered; the load-more interaction was not exhaustively checked.
- The `central-vietnam-adventure-4-days` detail route rendered a localized H1,
  summary and itinerary headings in `vi`, `es`, `it` and `pt`.
- A one-day card exposed the remaining copy defect: `1 DÍAS`, `1 GIORNI` and
  `1 DIAS` instead of singular units. The Vietnamese and Portuguese on-request
  price labels also lacked diacritics.
- The correction handles singular/plural day and night units across all five
  locales and fixes `Giá ...` / `Preço ...`. Component regression is 19/19,
  focused editorial unit tests are 24/24, TypeScript, targeted ESLint and
  `git diff --check` pass. The app-only production release is recorded below.
- A direct unauthenticated request to the production Payload API returned
  HTTP 403, so this session could not independently repeat the strict locale
  data audit. A batch check of all 110 detail URLs did not finish and is not
  counted as evidence.

The 2026-07-29 `production-attempt` report records the encrypted backup and
restore drill, production full apply, strict verification `88/88`, idempotent
re-apply `0/110`, rollback rehearsal, and representative public route checks.
Those recorded results are not a substitute for the still-missing current
strict API report, complete 110-route browser matrix and five-locale editorial
sign-off. US-056 remains `in_progress`.

## Production copy-fix release — 2026-09-25

- Source commit: `4d2ade77820089565e6e8a12a6ad15b9cc79716e`, pushed on
  `release/us056-wingside-locale-display-20260925`.
- Artifact: `wingside-us056-locale-4d2ade7-20260925T135732Z.tar.gz`,
  SHA-256 `7dca228c23d514e07460ff5a004b7a0b0ee1cc76ba0817a00db04a664fe42361`.
- Production release: `/home/ubuntu/wings-travel/releases/wingside-us056-locale-4d2ade7-20260925T135732Z`.
  ARM64 image SHA-256:
  `3b87bb64b4eefb5245b900081aaaddd8ebc98a637388a5fef74b621593f449b1`.
- Rollback image retained as
  `wingstravel-app:rollback-before-us056-locale-20260925T135732Z` (previous
  image `sha256:e540df4de79164ee883ede7b17eb921a48a2452a191352377dcd3f3d88b5dcca`).
- Production ARM64 build passed TypeScript and static generation `20/20`;
  source component test passed `19/19`; targeted ESLint and `tsc --noEmit`
  passed.
- App-only rollout succeeded. No Payload migration, CMS content write or Redis
  flush was performed. PostgreSQL container
  `ab500698a619dea4c99d03602bc2268dce64b1c59d1aee2368ccb7dad71d8944` and Redis
  container `b59a6251dcfd200a9dc9f2358c1b9df87145449bbec04163e800669e3f7aee6c`
  remained unchanged. Local `/api/health/live` and `/api/health/ready` returned
  `200`; health endpoints on all six production domains returned `200`.
- Public browser checks in `en`, `vi`, `es`, `it` and `pt` each showed 22
  Journeys. One-day and two-day/one-night cards now use correct singular forms
  (for example, `1 DÍA / 0 NOCHES`, `1 GIORNO / 0 NOTTI`, `1 NGÀY / 0 ĐÊM`);
  no browser page errors or console errors were reported.

## Production strict audit and complete route matrix — 2026-09-25

- The existing read-only `audit-multisite-locale-content.ts` validator was run
  against the production PostgreSQL database through an SSH tunnel, with
  `fallbackLocale=false` and `overrideAccess=true`. No CMS write, migration,
  seed, cache flush or publication occurred.
- The `wing-side` slice passed with `220` rows and zero blockers: `44` rows in
  each of `en`, `vi`, `it`, `es` and `pt`; zero missing, fallback-approved,
  mixed-language, placeholder or editorial-review rows for this site. The
  whole-system report had 19 findings on other sites and those were excluded
  from the US-056 result.
- The existing production E2E matrix
  `wingsside-tour-locale-matrix.e2e.spec.ts` passed `1/1` in `3.0m` against
  `https://wingside.vn`: exactly `110/110` unique detail URLs, `22` tours ×
  `5` locales, all HTTP 200, with matching `html lang`, canonical and full
  reciprocal hreflang metadata.
- The earlier anonymous HTTP API `403` is therefore an access-control result,
  not a content failure; the authenticated server-side read-only audit is now
  the strict API evidence for WingSide.
- Still open: five-locale editorial sign-off and explicit external metrics
  acknowledgement. Keep US-056 `in_progress` / Plane `Chờ xác nhận` until
  those stakeholder gates are recorded.

## Published scope confirmed — 2026-11-06

- User explicitly confirmed: keep the 11 unpublished tours as drafts. No production CMS write or publication was performed.
- Read-only production PostgreSQL audit found tour IDs 62–72 published and 73–83 draft (changed 2026-10-30 UTC). Published wrappers for draft tours still exist; direct legacy detail URLs currently render empty site chrome with HTTP 200. This remains an open delivery defect, not evidence that draft tours should be published.
- The route gate now accepts an explicit `WINGSSIDE_EXPECTED_PUBLISHED_TOURS` count, retaining the historical default 22. With the approved count 11, `WINGSSIDE_FULL_TOUR_LOCALE_GATE=true WINGSSIDE_EXPECTED_PUBLISHED_TOURS=11 PLAYWRIGHT_BASE_URL=https://wingside.vn PLAYWRIGHT_DISABLE_WEB_SERVER=true pnpm exec playwright test tests/e2e/wingsside-tour-locale-matrix.e2e.spec.ts --reporter=line` exited 0: 1/1 test, 55 unique URLs, 11 tours × 5 locales, canonical/lang/reciprocal hreflang passed.
- Evidence: `us-remaining-20261105/us056-approved-e2e.log`, `production-tour-audit.log`, `us056-public-matrix.json`, `us056-missing-detail.png`. The earlier 110-URL assertion failure is retained as historical evidence and is superseded only for the approved published inventory.
- Keep in_progress / Chờ xác nhận. Five-locale editorial sign-off and external metrics acknowledgement remain outstanding. No stakeholder acceptance is inferred from the technical gate.

## Approved inventory and bounded repair — 2026-11-06

- User explicitly retains11 tours draft. Approved current inventory is11published/11draft,110locale records preserved,55 localized public routes and55 intentional draft denials. Historical22published/110public expectations are superseded; do not republish to satisfy old counters.
- Existing four-language and English editorial decisions persist. Independent `us-closure-20261106/us056-release-review.md` accepts the exact48-leaf repair; an unexplained historic catalog hash is a provenance caveat, not another editorial approval. External metrics acknowledgment is not introduced as an extra AC.
- Complete production read-only export covers22 tours/110locales and stable arrays. Actual typed PostgreSQL rehearsal15gates passed:48apply,0reapply,48inverse, atomic fault after47updates, OLD/site/status/updatedAt/English/stable-parent rejection and actual two-connection lock conflict.12tables/all21FKs, no omitted FKs; no production/public-table writes. `us056-db-result.md` and `us056-db-proof.json`.
- Existing full importer cannot safely execute this repair: it requires22published and disables versions. Normal Payload update can merge a pending draft into publication. The bounded version-aware adapter must preserve unrelated pending drafts, append history without eviction and prove draft/public readback before execution.
- Fresh read-only version inventory found exactly one latest version per each8 affected product,5 latest drafts/3published, and no relevant document lock at2026-11-06T00:37:52Z. This metadata is not a full snapshot or later-lock guarantee. `production-version-inventory-readonly.txt`.
- Cache refresh, backup/restore, guarded execution and55public/55draft/Journeys checks remain open. No repeated language approval requested; no production write/deploy. In_progress/Partial retained; `docs/releases/us-closure-20261106.md`.

## Fresh Payload version and CMS concurrency proof — 2026-11-06

Supersedes the prior pending-local-version-adapter note. Actual Payload/PG rehearsal:48 base leaf writes/11 version appends, reapply0/0, append-only inverse48/11, independent published/latest draft content preserved with full history and status checks. All-group status preflight rejects unsupported draft-base/published-latest before SQL. Fresh proof completed00:58:30Z, exit0 (`us056-version-preflight-final.log`, `us056-version-proof.json`).

Actual CMS hooks hold the shared site lock: a repair waiter is observed in PostgreSQL, then rejects its stale ledger after the CMS commit. Another tenant saves while blocked. Timeout5040ms produces503, removes session, preserves ledger, and allows same-request/pool reuse plus fresh48/11 repair. Owned cleanup verified; final01:08:05Z PASS (`us056-version-concurrency-proof.json`). No production writes. Local-only helper is not an authorized production executor. Eleven tours remain draft;55 published locale routes is the approved target. Production backup/restore, execution/cache and55/55 final readback remain open; story remains in_progress. Central evidence: docs/releases/us-closure-20261106.md.


## Bounded executor freeze — November 6, 2026

Fresh actual Payload/PG combined US056/086 rehearsal01:45:13Z:66 base leaves/23 version appends, SQL fault rollback, committed refresh-pending receipt, recovery/reapply0/0, inverse66/23; public/draft/history preserved. Real lock/job/autosave/latest/clock/tamper guards tested. Final proof SHA256707ef5f82d26db5f3b2c864d5c25bb1e5c492162135da61d5b1eb9d51700c38c; independent read-only verifier exit0, P3 helper/mapping hash finding resolved. This supersedes the missing-local-executor note. Production remains disabled before connection; external maintenance exclusion, actual backup/restore, ARM64/cache and final55public/55draft/Journeys readback remain open.11 tours stay draft, no repeated editorial/metrics approval. In_progress/Partial, no production writes. Details: us-closure-20261106/content-release-report.md and docs/releases/us-closure-20261106.md.
# Final package follow-up — 2026-11-06

Final application source `f98fb3f7ee5d0e14e262af377a9839bf95ed60ef`, Build ID `n8f2YRHKn99KLGfW2OwlU`, archive SHA256 `7fb7cf961fbe0214472248791ec7ed44209d53b7b99886ab0b57a250268efd9a`. Actual extraction/CRC/public build environment and exact-build HTTP proofs pass. Focused projection71/71 and actual read-only PG10/10 supplement, rather than replace, the earlier full suites. See `docs/releases/us-closure-20261106.md` for authoritative logs and scope.

The final bounded local Payload rehearsal66 leaves/23 versions covers this story's48 approved leaves plus US08618. Recovery/reapply0/0, fault rollback and inverse pass; hash-complete verifier and independent local review resolve the proof-hash P3. Production remains unconditionally disabled. Keep11 tours draft and the55 public/55 denied locale-route target. No production content/cache write occurred. Independent review of the final application delta is absent because Codex returned quota error; actual production repair/readback and ARM64/release gates remain open. Story remains in progress.

