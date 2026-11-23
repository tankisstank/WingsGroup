# US-096 — Local validation, 2026-11-11

<a id="r10-production"></a>
## Nghiệm thu production R10 — 19/11/2026, 14:01 ICT

[Readback sau cutover](r10-production-readback.json) ghi SHA `0fc02f521bd25eff633f4509716c1f9586d97046`, readiness đạt, 0 lần restart trong lượt kiểm và manifest revision 75. R7 `a719756f` là bản rollback. Đây là quan sát tại thời điểm bàn giao, không phải cam kết uptime.

Cả sáu tuyến (catalog WingsGo, home WingsGroup, chi tiết tour, lịch khởi hành, campaign Hàn Quốc, home WingsGo cũ) trả HTTP 200, đúng URL, tiêu đề và H1, không có dấu hiệu soft 404. Nội dung chính được đối chiếu giữa origin, public và mốc trước cutover, gồm giá/ngày trên các tuyến có dữ liệu đó. Không tạo lead/booking. Không đo B/Lighthouse cho R10; không kết luận hiệu năng hay nâng các cờ proof vì nghiệm thu này.

## Final verified source checkpoint — 14 November 2026,22:18ICT

Current c035a43c0c3fa00f50c2d6bfded6fbe94f92e05c,44paths on8054. Exact
independent response breadcrumb-review.md: residual ancestorP2 resolved,no new
P1/P2/P3,44/44closure. Bounded source correction accepted, NOT releaseGO.

Fresh final logs in implementation artifacts deploy-readiness-20261114:
regression-final44 314/314unit,30files; component-final44 54/54,5files;
integration-final44 34/34,3files (Payload mocks); breadcrumb-tsc0/ESLint0;
build-final44/postbuild-final44/package-final44 exit0. Final archive8ae037a8,
40,692,738B; fullSHA/CRC/required paths/noenv-DB-media/52linkclosure and actual
extraction in package-verification-final44.json and READINESS.md. No ARM64runtime.
RealPG synthetic clone4editorlock rejects preserve locks/data/versions and
unlockedapply/readback/rollback0,final0locks/0connections. No productionDB mutation.

Ancestors now project before locale using server site.code; synthetic Home and
current already-public path stay unchanged. Red6fail/2pass retained, green8new
cases inside31focusedtests. Other tests/source fixes and failure history below
remain historical. Old14654b55 package is superseded, not final release source.

Still unproved: productionbackuprestore,nativeexactimagepair,runtimecache/media/
VI-EN/site isolation/browser7AC,pairedperformance,coordinated code-data-cache
rollback. NoUS096slot/policy/capacityhandedover; latestproduction22:09 current8054,
previous2265,manifest47ready is baseline health only. Harnessproof0/0/0/0 remains.
## Superseding verification — 14 November 2026, 22:06 ICT

Exact candidate14654b559c9acb818153ba31ef241cb92889fc49,42paths on8054.
Read deploy-readiness-20261114/READINESS.md under implementation artifacts for
commands, hashes, source closure and operational gate plan. Historical tables
below do not represent this source or production acceptance.

| Fresh observed check | Result | Limitation |
| --- | --- | --- |
| Unit regression after P2 fixes |296/296,28files,exit0|Payload doubles, not production|
| Existing component regression |26/26,4files,exit0|Selected routes/components only|
| New SiteReview identity API |10/10,exit0|Actual handler, mocked auth/data; not browser handshake|
| New CMSLink/RelatedPages/RichText/provider SSR |28/28,exit0|VI/EN+tenant/literal/post regressions; not live navigation|
| Typecheck r3 |exit0|Earlier fixture typing failures retained|
| Webpack/postbuild/package after fixes |exit0|Windows, not nativeARM64|
| Archive |CRC/required paths/no env-DB-media/extraction pass|No images/runtime proof|
| Real PostgreSQL clone editor locks |4rejections preserve lock/data/version; unlocked apply/readback/rollback0 at15:05:17Z|Synthetic local DB only; no production backup/restore|
| Plane API bounded readback |exit0,7children,missing/dates/generic0|Pre-final-note sync; no product acceptance|

Initial QA report failed a fixed-November-departure fixture against real time.
Date-only clock now pinnedOct29 in nested real-path tests, restored afterward;
subsequent294unit passed before P2 fixes. Earlier fresh39components and31mocked
integration passed. Actual logs retained in deploy-readiness-20261114/qa.
PG first launch failed TS alias resolution before Payload initialization; explicit
candidate tsconfig corrected invocation, fresh r2 rehearsal fully passed.

Two actual independent P2 findings accepted and fixed; exact-source re-review
pending, not releaseGO. Old editor-lock bypass remains resolved with both
updates overrideLock:false and fresh realPG proof above. Runtime invalidation
remains unproved because standaloneCLI skips Next revalidatePath.

Production snapshot at21:32:57ICT/current8054/previous2265/manifest47 ready is
existing release health only. Policy is31796-only; noUS096 slot/handoff/capacity.
No ARM64pair/nativeSharp, fresh encrypted backup/restore, coordinated code/data/
cache rollback, real media/catalog/EN browser or matched performance PASS.
All7productionAC and Harness unit/integration/E2E/platform proof0 remain open.

## Superseding verification — 13 November 2026, 20:22 ICT

Lock-fix33path contract7688703cdc997392a5e147cac15e0a66442e26d8fa96b40f15c63077361c7047,
base8054e258. Independent re-review verified33/33hashes, exact two overrideLock
additions, P2 resolved/no new finding. Lead accepts bounded fix, NOT release.
Fresh post-fix unit23/23 in3files, exit0; tsc exit0 with timestamp/exit markers
in production-office-lock-typecheck-recorded-20261113.log,13:17:17–13:17:50UTC.
Real disposable PostgreSQL rehearsal exit0: four active editor-lock cases
(apply/rollback x settings14/page186) reject, preserve lock user/updatedAt,
full settings/page and version count; unlocked apply/readback/rollback pass.
Evidence: office-lock-rehearsal-20261113.mts and
production-office-lock-rehearsal-r3-20261113.log in implementation artifacts.
Earlier final96unit,23component,31integration and webpack build-r3/postbuild-r3
all exit0; build precedes operational CLI-only lock delta. No ARM64 proof implied.

Fresh final-build standalone browser uses disposable DB and browser-only domain
mapping. Go VI/EN and Group VI/EN footers show exact new office; registered
addresses preserved. Group contact186 VI leaf also shows new office. Applied
fresh plan b46f3dc06a3b6d78533955e3ae2b49bb2c5a9b622efb75ed0dd7698de8dc3643
with backup/readback exit0, then rollback/readback exit0 at13:20:39UTC. Images:
local-group-office-desktop-final-20261113.png,
local-group-office-mobile-en-final-20261113.png,
local-go-office-desktop-final-20261113.png,
local-go-office-mobile-final-20261113.png. Lead inspected Group desktop/mobile
and Go mobile images. Group390px scrollWidth390; Go390px scrollWidth375.
Browser console/errors empty in limited sessions. Group /en main is404 because
fixture has no published EN page: footer-only proof, NOT EN-page acceptance.
Catalog fixture has no tours/media: pagination/load-more/detail CTA/media still
unverified. Local /wingsgo404 expected with own domain; no workaround added.

Owner20:19ICT still working performance candidate, no US096 slot/lock/WIP/policy
handoff. No SSH/production mutation/deploy/push. Fresh production inventory,
alias vacancy, backup/restore, ARM64, warm-cache invalidation/site isolation,
media/locale/performance and all7AC remain open. All logs above live under
us096-implementation-20261111 unless explicitly story-relative.

## Superseding local checkpoint — 13 November 2026, 20:02 ICT

Candidate: `us096-implementation-20261111/production-candidate`, base8054e258;
33-path contract SHA e64808f37f27fc4cdf3d44b2c5ed53cc12895e57a34e2152a2b946ccb26ad500.
All artifact paths below are relative to `us096-implementation-20261111/`.

- `production-candidate-unit-final-20261113.log`:96/96,11files,exit0.
- `production-footer-locale-red-20261113.log`:17pass/1fail, Group EN ignored
  CMS office. Minimal EN Footer fix; registered-office/legal text untouched.
- `production-footer-locale-green-20261113.log`:23/23,3componentfiles,exit0.
- `production-office-publication-green-20261113.log`:23/23,3unitfiles,exit0;
  trusted settings support exact approved new address and legacy rollback only.
- `production-candidate-typecheck-final-20261113.log`:exit0,13:00:15UTC.
- Official `pnpm exec next build --webpack`:exit0,20staticroutes; then
  `pnpm run postbuild`:exit0. Both precede EN Footer fix, so not final proof.
  `production-candidate-build-r2-20261113.log`:exit1, own standalone native
  DLL locked on Windows. Stopped only that owned session; r3 running/pending.

Disposable PostgreSQL only (3 synthetic sites/3settings/4pages, not production
clone): bootstrap r4 created contact186/existingabout204/catalog208/home221
through real Payload hooks, then hung in adapter shutdown; interrupted owned
session after readback. Original failed bootstrap logs retained. Office CLI
plan now resolves depth0 relation IDs through sites, validates field/site plan
mapping, transactions/compare-and-stop, bounded SQL waits and postcommit
Payload readback. Artifacts `office-8054-disposable-plan.json` and backups.
Initial apply failed Next runtime invariant and rolled back (SQL verified).
`production-office-apply-r2-20261113.log`, `production-office-apply-noop-20261113.log`,
`production-office-rollback-20261113.log`, `production-office-rollback-noop-20261113.log`:
exit0 with readback. Stale-plan rejection exit1 on changed updatedAt is expected.
Next-path invalidation outside runtime is deliberately not claimed; live cache
invalidation remains required. No historical/orphan record deleted.

Browser uses agent-browser isolated session with browser-only DNS mapping
`wingsgo.vn -> 127.0.0.1`, port3096; no machine DNS/hosts changes. Human confirms
local `/wingsgo`404 is expected with production domain assignment; no routing
fix is needed for that observation. Domain root renders existing catalog208;
selection/search navigates `/?market=japan`; `/tour?market=japan&offset=20&source=us096`
arrives root with all query preserved, canonical `https://wingsgo.vn/`, robots
`noindex, follow`. `/ve-wingsgo` renders oldhome221 and its dynamic sections;
existing `/gioi-thieu` still renders separate204. No tour/media fixture exists,
so empty-state is not pagination/CTA/media acceptance. Browser error/console
commands returned no entries. Screenshots `local-domain-desktop-r2-20261113.png`,
`local-domain-mobile-20261113.png`, `local-old-home-mobile-20261113.png`.
Mobile390x844 has scrollWidth375/no horizontal overflow. Screenshots precede
final EN fix and show reverted legacy address after rollback, NOT new-address
acceptance. The first desktop screenshot was blank following an owned-session
close race; use r2, never count the blank artifact as UI proof.

Whole-candidate consultation dispatched/pending; source/runtime acceptance
still open. Owner18:33ICT receipt: R4 automatically rolled back to8054, ready,
NO_PASS/REVIEW_REQUIRED. Release-resource handoff absent. All7productionAC
remain unaccepted; Harness proof0/0/0/0. No US096 production write/deploy/push.

## Fresh isolated checks — 13 November 2026 (not production acceptance)

### Restored8054-based variant — fresh actual results

`production-candidate` HEAD8054e258fb9dd622d262c342253457770ee5a864;
ancestor check exit0. Physical offline frozen dependencies848 reused,exit0,
Node22.20.0/pnpm10.34.7. This variant does NOT include unrelated R4 source.
All following logs are under `us096-implementation-20261111/`:
- `production-candidate-unit-20261113.log`:87pass/1fail. Non-exact `/tour/`
  incorrectly redirected because existing segment helper normalized the slash.
  Fixed only the new predicate; no shared normalization/security change.
- `production-candidate-unit-r2-20261113.log`:92/92,9files,exit0,12:58:14ICT.
- `production-candidate-component-20261113.log`:6pass/1fail; inherited fixed
  November departure fixtures expired against real Date. See audit triage.
- `production-candidate-component-r2-20261113.log`:7/7,3files,exit0,13:02ICT.
  Frozen fixture Date only; unchanged three-card and pagination assertions.
- `production-candidate-integration-20261113.log`:31/31,2files,exit0,
  explicit `vitest.config.mts`,12:58:37ICT.
- `production-candidate-sitemap-20261113.log`:2/2,exit0,13:06ICT; actual
  sitemap handler output preserves published VI/EN, detail and existing about,
  projects catalog/home roles, omits redirect URL, keeps tenant/query guards.
- Typecheck exit0 at05:58:09UTC and06:08:18UTC; marker/log retained. A later
  final run has been launched but is not reported as complete until read back.

The31966 intermediate later typecheck failed on moving PG tooling TS1127/TS1434
at helper line100; reported to its owner. Not a failure of this8054 app variant,
nor evidence the PG tool is ready. New disposable container
`wt-us096-8054-20261113`, loopback5600, pinned PostgreSQL16 image74d436cb,
owned label/tmpfs/resource caps; readiness succeeded. Synthetic seed attempt is
pending, NOT apply/rollback proof. No other container/port/service is stopped.

Release-owner13:04 checkpoint says proposed R4 reactivation review NO_GO on
state binding; rollback8054 remains the last verified owner receipt. No stable
release-slot handoff or fresh US-096 production readback exists. Keep both source
variants and revalidate the chosen final source after owner disposition.

Latest12:37ICT: corrected routing recovery run completed98/98,5matchingfiles,
exit0 (`isolated-routing-recovery-20261113.log`); quicksearch component3/3,exit0
(`isolated-quicksearch-recovery-20261113.log`). Alias locale regression now passes.
Exact `/tour`308 preserves query/HEAD parity and `/tour308` remains unrelated.
Existing routing/security regressions remain; only obsolete exactGET/tour200
expectation was reconciled with the new redirect contract. Detail lookup denial,
host forgery, encoded paths, API and mutation boundaries remain tested.

These are intermediate31966-based checks: owner12:32:31ICT documents actual
production rollback to8054e258 after HOLD/five unresolved performance flags.
No confirmed code cause is assumed, but31966 is NOT an accepted release base.
Final US-096 source must be isolated onto restored production, reviewed and
retested. Do not relabel these results as final release proof.

Candidate: `us096-implementation-20261111/release-candidate`, provisional
base31966fe349a2dd98ca19aa93453fbfea35f5ec77. Root dirty work is preserved.
The release owner still owns production monitoring and release resources;
US-096 has neither taken them over nor deployed/mutated production.

New completed local runs (logs under `us096-implementation-20261111/`):
- `isolated-renderer-unit-20261113-approved.log`:35/35,4files,exit0.
- `isolated-components-20261113.log`:16/16,3files,exit0.
- `isolated-regression-20261113.log`:106/106,5matchingfiles,exit0.
- `governance-unit-isolation-20261113.log`:20/20,2files,exit0.
- `isolated-governance-integration-20261113.log`: explicit
  `vitest.config.mts`, corporate routes and v3 foundation,31/31,2files,exit0,
  start12:18:52ICT. Lead matched all5 governance hashes and ACCEPTED only
  that bounded source/local-test handoff; see audit.md.
- Typecheck exit0 observed04:46:16UTC, before subsequent moving changes;
  empty stdout did not create the requested Tee log. Final rerun still needed.
- `isolated-lead-eslint-20261113.log`:exit0,3warnings, no errors.

Failed/unknown results remain distinct:
- Initial Vitest sandbox config load failed `spawn EPERM` before tests;
  retained separately from the approved successful run.
- `isolated-source-inventory-unit-20261113.log`:24pass/1fail,exit1.
- `isolated-full-focused-unit-20261113.log`:356pass/1fail,357total,exit1.
  Both fail the strict alias locale-query regression while its routing-owned
  fallback is pending; do not weaken the test. Broad run used moving source.
- Interim routing implementation/test for literal `/tour308` was REJECTED.
  The required contract is exact `/tour` HTTP308 to `/`, preserving query.
  Tests of the wrong literal slug are not AC4 proof.
- New isolated candidate has no completed build/postbuild, disposable PG
  apply/rollback, browser, ARM64 or production/cache/performance proof yet.
  Old disposable DB container/listeners are absent; prior logs are historical.

All7 production ACs stay unaccepted, Harness proof0/0/0/0. New whole-candidate
consultation must use the final isolated snapshot, not the older30-path bundle.

## Production preparation — read-only evidence, not acceptance

Production US-096 execution is authorized after mandatory release gates.
Candidate db103f64 matches all30 hashes. No production CMS write, build,
cutover, push, policy renewal or cleanup has occurred for US-096.

Fresh SSH preflight16:06UTC: current release-us094-8054e258, source
8054e258fb9dd622d262c342253457770ee5a864; app sha256:341889507ecf5a9107989a2e043ab0d3bf0c8476a8325ab5796d9a438df91002
and ops sha256:8e081794f6b8e57ac14aa1282c9801ec1d5cc9f5e349ea3f93a9aba0be9871f3
both linuxARM64 with matching revision. App77b105cd startedNov9/restart0.
Available7,031,107,584B/disk86%; Docker cache6.187GB. Retention45 already has
another owned WIP; lock was available only at observation, not reserved for
US-096. Existing R4 policy/owner must be coordinated, not overwritten.

SQL transactions explicitly READ ONLY, statement timeout15–20s, rollback and
SSHexit0 at16:10–16:12UTC established:
- Six sites/settings; Group site1/settings14 old travelOffice, Go2/settings16
  null CMS travelOffice (actual public footer uses legacy fallback).
- Go home221 `/`, catalog208 `/tour`, existing about204 `/gioi-thieu`, published;
  bothVI/EN locale rows. Home hero media115, desktopvideo1385/mobile1386/poster1387
  for bothlocale rows. Alias /ve-wingsgo absent in persisted pages/version paths.
- 1093 page versions, zero null-parent or dangling-parent versions. The local
  SQLite orphan observation does NOT describe production.
- ActiveGroup/lien-he page186, VI content block6a91c80a0b29ad0032a6e912/columnc186
  contains same-office variant `Tầng 12, Tòa nhà Ngọc Khánh Plaza, Số 1 Phạm Huy Thông,
  phường Giảng Võ, quận Ba Đình, TP. Hà Nội.`. It needs a narrowly guarded current
  content patch in addition to settings; registered address/contact siblings stay.
- Eleven version-content and12 version-featuregrid mentions, attached to actual
  parents186/182/184, include historicRoom403. Keep historical records unchanged;
  inspect latest-version/public fallback before finalizing production patch.

Evidence root us096-implementation-20261111/: production-preflight.log,
production-schema-inventory.log, production-cms-inventory-readback.log,
production-address-schema.log, production-address-exceptions.log,
production-capacity.log, production-installed-policy.log. Initial attempted
SQL stdin invocation produced no output and is NOT inventory proof; corrected
invocation produced BEGIN/READONLY/actualrows/ROLLBACK and sshExit0.

Agent-browser0.27.0 actual public baseline: root oldhome, /tour current catalog,
Group home/contact loaded; home/catalog desktop1440x1000 andmobile390x844 PNGs,
DOM, source links and footer inspected. Contact DOM confirms activebody andfooter
botholdoffice; no inquiry/email/booking sent. Screenshots after viewport reset
sometimes show hero despite earlier scroll; only `group-footer-*-final.png` use
fresh DOM footer scroll. Raw DOM image lazy-loading state is not decode PASS.
These are baseline samples, NOT paired performance/production AC acceptance.
Whole-candidate source consultation found no new source finding; accepted only
for that bounded review, releaseNO-GO maintained (see audit.md).

## Current checkpoint — contract reconciled and local preview verified

Current candidate **30 paths**, `candidate-contract.json`, SHA256
`db103f64a31c6683aa824a11caf1a4095a4300d14f89021d0d4a972b055985c6`.
All 30 code/test file hashes matched after verification. Prior snapshots and
failures below remain historical. Base is unchanged; unrelated dirty work is
preserved and this is not a clean release bundle.

Human chose to retain US-090 ordinary-content approval. Lead reconciled the
obsolete corporate test actor fixture and added explicit editor/site-manager
VI approval controls. Missing-VI rejection still covers guest VI/EN and
editor/site-manager EN; all other governance assertions remain. No application
permission was expanded. Policy/legal reapproval remains super-admin-only.

Fresh results: **332/332 unit**, **22/22 component**, **31/31 integration**
(corporate20 + foundation11), all exit0. Typecheck rerun after the final test
change exit0. Build after the policy code fix exit0 (`build-policy.log`);
subsequent changes were tests/docs only. Lint hook and both unit follow-ups
exit0. The historical16/18 and17/18 failures were not erased or counted as pass.
See `audit.md` for the bounded Codex consultation and explicit P2 disposition.

### Actual editor-to-preview browser result

The production-mode local503 is a missing allowed HTTPS origin, correctly
fail-closed. No localhost/HTTP exception was added to production policy.
The normal development workflow was tested instead, against the same guarded
disposable PG database. Only our prior dev PID45212 was stopped after matching
it to `runtime.log`; unrelated processes were untouched. Local helper
`preview-local.mts` serves `127.0.0.1:31995`, development mode, DB push false,
remote mail/Redis/preview configuration cleared. Next custom server ignored
the attempted custom distDir; it uses normal `.next/dev`. The attempted second
dev start failed on the existing lock, preserved in `preview-local-runtime.log`.

Agent-browser synthetic-user login and observed CMS Preview link produced a
local GET initializer, POST handoff303 and `/wingsgo/ve-wingsgo` preview.
First cold compilation hit proxy ECONNRESET/30s and rendered Internal Server
Error (`preview-local-dom.json`); not a pass. After compilation, a fresh normal
handoff rendered the **actual edited draft title** and banner **Đang xem bản
nháp đã lưu**. No URL/token bypass, cookie injection, Publish or production
navigation was used. Evidence, all under `us096-implementation-20261111/`:

- `preview-local-final-dom.json`: edited title, draft banner and no overflow.
- `preview-draft-desktop.png`1440x1000 and `preview-draft-mobile.png`390x844:
  both visually inspected; draft banner and dynamic tour blocks remain visible.
- `preview-mobile-dom.json`: draftVisible/draftBanner true, width390,
  overflowfalse. Browser error readback empty for the final session; server
  compilation failure above remains separately recorded, not hidden.
- `preview-source-readback.json`: same id1/path `/`; draft=false query
  retains original published title, draft=true retains edited draft title.
  No publication occurred. The preview was a synthetic one-page fixture,
  not full media/locale or production CMS acceptance.

Lead ACCEPTS the bounded local code/test candidate and US-090 test
reconciliation. Whole-story/release acceptance remains withheld: production
inventory and orphan versions, alias vacancy on actual target, warm-cache,
complete media/locale lifecycle, whole-candidate release consultation and
ARM64/performance/rollback gates remain unverified. No push/deploy/publish or
production CMS write occurred. Next work requires those evidence/authority
inputs, not weakening the now-green local checks. Harness remains
in_progress/proof0/0/0/0; Plane remains Đang thực hiện/Pending, dates unchanged.

## Historical projected candidate and disposition

Current follow-up: **27-file** `candidate-projected.json`, SHA256
`771c39621a3974b7321763b6c25045aaac4c640f3b99efa63e11583f049883ec`.
It supersedes the initial 25-file snapshot below. Added trusted-site-gated
CMS-source mapping in `publicTourRoute.ts` for fallback/preview/renderability,
plus six dedicated regression tests. Reproduction was 5 failures/1 pass before
the fix (`resolver-roles-before.log`), then 6/6 and existing regressions passed.
Latest unit selection: **15 files/297 tests, exit0**
(`acceptance-unit-projected.log`). Fresh typecheck exit0
(`typecheck-projected-readback.log`) and build exit0 (`build-projected.log`).
All 27 source/test hashes verified after checks. Earlier browser captures
describe initial UI; the PG evidence below is after the resolver fix.

Latest component run: **4 files/22 tests pass, exit0**, 20:23 ICT,
`component-acceptance-final.log`: quick-search, catalog section, header hotlines
and tour curation. A preceding three-file selection passed10; earlier21 is
historical subset evidence with no file list in its terse log, not the current
selection. Corporate integration rerun at20:23 still **16 pass/2 fail**, exit1
(`integration-projected.log`), same two assertions147/646. Focused resolver lint
returned exit0 (`lint-projected-readback.log`, empty success output).

- Base: `e4e746146deef15f306bbb6ee34dccec420c715c`.
- Exact 25-file code/test snapshot: `us096-implementation-20261111/candidate.json`.
  SHA256: `e1116e2cbee13d6bb65576fbb2a40c0a6abbdb7b9b13ddb43ce615d775c39968`.
  This records full-file hashes, not ownership of pre-existing dirty changes.
- Lead owns every US-096 write scope following Peer quota failures. Delayed
  Address Peer 5/5 result is historical, REJECTED as current-candidate proof.
- ACCEPT bounded routing integration, including Lead-owned existing
  `publicTourRouting.unit.spec.ts`: only intentional GET `/tour` expectation
  changes from 200 to 308. Other methods, details, spoofed hosts and security
  checks remain. New unit regression: 207/207, component: 21/21.
- REJECT whole-story/release acceptance. Keep `in_progress`, proof `0/0/0/0`.
  Passing subsets do not establish all seven AC or production readiness.

## Seven-AC matrix

| AC | Observed local evidence | Remaining limit |
| --- | --- | --- |
| 1 CMS address | Six sites/settings inventoried. Exactly Group22 legal travelOffice and Go18 travelOfficeAddress applied, committed/read back, then rolled back/read back. Other legal/contact fields retained. | Production CMS read refused 403. Ten orphan version mentions quarantined; not silently rewritten. No claim of complete production coverage. |
| 2 Catalog root | Existing CMS catalog311 rendered at `/` without copying data/curation. Browser quick search Japan produces `/?market=japan`, six matching cards. Load-more grows all-tour region from six to eleven links through real catalog API. | Full detail/booking continuation not verified on PostgreSQL. Bare-localhost alias API resolves a different tenant; canonical-host local proxy used for pagination proof. |
| 3 Old home | CMS home324 rendered at `/ve-wingsgo`, keeping hero/media and dynamic lowest-price/departure sections. Existing about307 `/gioi-thieu` remains distinct. Preview identity and path projection covered by unit tests. PG synthetic source draft edited/reopened in real CMS, published title retained. | Actual catalog/media editor lifecycle and full preview handoff not proved; local preview destination503. Target inventory must confirm alias is free before deployment. |
| 4 URLs/navigation | Exact GET/HEAD catalog redirect covered; query preserved. Actual `/wingsgo/tour?market=japan&utm_source=us096` lands on root alias with both values. Mobile keyboard menu opens, Giới thiệu reaches old home; back/forward restores root/intro; logo returns root. | SQLite detail resolver fails closed 503. This is not a working end-to-end detail proof. |
| 5 SEO/locale | Root/intro canonical projection and sitemap regression pass. Filtered root browser DOM has canonical `https://wingsgo.vn/`, robots `noindex, follow`. Introduction canonical is distinct. PG synthetic EN fallback browser pass. No new EN publication. | SQLite503 is historical, not a pass; live hreflang/OG/structured data and actual-content PG locale matrix remain unaccepted. |
| 6 Cache/isolation | Dedicated page/curation invalidation tests plus existing cache isolation tests pass. Address tool uses normal CMS hooks; narrow site/preimage guards and snapshot rollback tested. | No Redis/CDN warm-cache workflow proof; other-site browser smoke incomplete. Hooks alone do not prove remote invalidation. |
| 7 Verification/release | Real desktop/mobile browser artifacts, typecheck, build, selected regression and transactional CMS rehearsal recorded below. | Two integration failures, quota-blocked independent consultation, PG/browser gaps, production/native ARM64/performance gates unresolved. No release authorized or performed. |

## CMS inventory and rehearsal

Evidence root: `us096-implementation-20261111/` (all paths below relative to it).

- Disposable file: `us096-local-test.db`, copied from local bootstrap DB.
  Initial local schema repair and nullable departure-policy column are fixture
  preparation only, not a new app migration or production change.
- `address-inventory.json` at 16:38 ICT: Peer's SQLite read-only scan of persisted
  `pages/pages_*`, no target text. Lead's `office-inventory.json` additionally
  uses Payload `draft:true`, revealing ten orphan `_pages_v` mentions with null
  parent/document ID: two same-office VI/EN, eight historical Room403 contacts.
  Different queries explain the counts; never guess record identity.
- Settings agree: six sites/six settings, two target fields. Go18 is null and
  uses legacy code fallback; materialize the CMS value, not just a seed change.
  Group22 travel office is separate from registered office. Four other sites
  have no target office. Fields are nonlocalized; other locale copy is untouched.
- Reviewed exception hash, **settings-only disposable** rehearsal:
  `2ee11ea6a697baad0bfe3ce90fbabadd735cc034e2ce4931a5e6d73cb11bb9fc`.
- Initial apply attempts safely failed: SQLite default had no transaction;
  then legal validator rejected new address. Tool enables transactions only
  in isolated adapter. Validator now allows exact new office alongside legacy
  rollback value; all other identity/governance checks remain.
- `office-apply-final.log`, 17:47 ICT: exit0, changed2, readbackVerified true.
- `office-rollback.log`, 18:29 ICT: exit0, changed2, readbackVerified true.
- `office-snapshot.json`: exact field preimages; failed-attempt snapshots kept
  separately. **Current disposable DB is restored to old/null addresses.**

Reproduction from `app/` (never use production configuration):

```powershell
$env:DATABASE_URL = 'file:E:/repo/WingsTravel/us096-implementation-20261111/us096-local-test.db'
$env:PAYLOAD_DB_PUSH = 'false'
$env:PAYLOAD_SKIP_LOCAL_SQLITE_REPAIR = 'true'
$env:PAYLOAD_SECRET = 'us096-local-only-disposable-secret-not-production'
$env:US096_DISPOSABLE_DATABASE = 'true'
$env:REDIS_URL = ''
pnpm exec tsx scripts/us096-office-address.ts inventory
```

Apply/rollback additionally require the exact reviewed exceptions hash in
`US096_REVIEWED_EXCEPTIONS_SHA256`. Apply intentionally refuses to overwrite an
existing snapshot (`wx`); retain evidence and use a new disposable rehearsal
instead of deleting safeguards. The tool refuses nonlocal/outside-root DBs.

## Commands and actual results

From `app/`:

| Command / suite | Actual result | Evidence |
| --- | --- | --- |
| `pnpm exec vitest run --config ./vitest.unit.config.mts` with 12 targeted files below | exit0, 12 files/207 tests pass, fresh run 19:09 ICT | `acceptance-unit-readback.log` (prior identical run `acceptance-unit.log`) |
| Component Vitest config: quick-search, catalog section, header hotlines | exit0, 3 files/21 tests pass | `component-final.log` |
| `pnpm exec tsc --noEmit` | exit0 after isolated adapter type fix | `typecheck-final-v3.log` (empty success output) |
| Targeted `pnpm exec eslint ...` | fresh exit0, two warnings/no errors | `lint-readback.log` (prior `lint-final.log`) |
| `pnpm exec tsx ../us096-implementation-20261111/build-local.mts` | exit0, Webpack compilation/typecheck/static20/20/traces completed | `build-webpack.log` |
| `pnpm exec vitest run --config ./vitest.config.mts tests/int/wingsGroupCorporateRoutes.int.spec.ts` | exit1, 16 pass/2 fail | `group-integration-rerun.log` |
| `git diff --check -- <US096 tracked paths and story>` | exit0; LF/CRLF warnings only | terminal readback |

Unit file set: `proxy`, `publicTourRouting`, `us096CatalogRedirect`,
`us096OfficeAddress`, `us096PageRoles`, `localPreviewRoute`,
`wingsGoTourSitemap`, `wingsGoLocalePolicy`, `cmsPageRouteGuard`,
`us096Revalidation`, `curationCacheIsolation`, `wingsGoTourCuration`
(all under `tests/unit/`, suffix `.unit.spec.ts`). Office suite is 9 tests,
not the delayed Peer's historical 5-test snapshot.

The build helper selected installed Next Webpack build API. Its attempted
custom distDir did not apply: actual build output is `app/.next`, not a separate
release bundle. Earlier failed helper attempts remain in build logs, not passes.
`next start` on port31996 served the browser proof but warns about standalone
configuration; this is not the production standalone/native runtime gate.
No app `verify` script or Harness `verify` subcommand exists; full repository
test/E2E suite has not passed and is not claimed.

### Integration findings (not hidden or waived)

1. `wingsGroupCorporateRoutes.int.spec.ts:147` expects publishing without VI
   review to reject; promise resolves. Current governance hook automatically
   adds approval for site-manager/editor in `isPublishing && canApproveContent`.
2. `:646` expects a site-manager policy mutation to reject with draft/super-admin
   requirement; it resolves. Current policy path lacks that expected restriction.

Both assertions exercise existing Pages governance, not the office allowlist.
No pre-change baseline was captured: do not label them proven pre-existing.
No test expectation or unrelated authorization logic was weakened. Lead owns
technical triage, preserving other work; any broader policy change needs its
own inspected scope before editing.

## Browser evidence and limitations

`agent-browser` used with task-local socket directory. Desktop1440x1000 and
mobile390x844 (some earlier Go captures are wider mobile). Images inspected:
catalog desktop, introduction desktop/mobile, Group footer desktop/mobile.
No horizontal overflow in recorded root/intro/filter DOM.

- `catalog-desktop.png`, `canonical-home-mobile.png`: catalog at root.
- `introduction-desktop.png`, `introduction-production-mobile.png`: preserved
  home/media. `introduction-dom.json`: dynamic tour sections and canonical.
- `quicksearch-japan-dom.json`, `quicksearch-japan-mobile.png`: actual search
  result URL, Japan cards and query noindex. Not a mocked router assertion.
- `pagination-after-dom.json`, `pagination-after-mobile.png`,
  `production-pagination-network.json`: eleven cards after real load-more,
  offset/cursor API fetch. Initial six cards recorded in browser snapshots.
- `redirect-filter.snapshot.txt`, `existing-about.snapshot.txt`: preserved
  query and distinct pre-existing about content.
- `address-applied-go-dom.json`, `group-address-dom.json`: new office while
  registered office/contact retained, captured before rollback.
- `group-footer-desktop.png`, `group-footer-mobile.png`: address visual proof
  on shared Group footer **with a local 404 body**, not a passing Group home.
- `production-browser-errors.json`, `production-browser-console.json`: clean
  session errors/messages empty at capture; older failed schema session logs
  are historical failures and remain separate. Detail prefetch server failures
  do not become a complete network pass because the console is empty.
- Detail and EN screenshots returned 503 due SQLite lacking PostgreSQL
  transaction/set_config resolver contract. Security boundary kept fail-closed.
- WingsSide smoke attempt opened an empty tab and screenshot command timed
  out with os10060; not a passing multisite browser result. No unrelated
  runtime was restarted or changed to make this check pass.
- Browser commands sometimes return exit0 with an embedded error or before
  navigation settles. Re-snapshot/DOM readback used; stale-ref and blank-tab
  attempts are not treated as successes.

## PostgreSQL follow-up (after projected resolver fix)

`postgres-proof-verified.log`: **exit0**, six real transactional resolver
decisions pass, exact-ID EN preview passes, persisted CMS source readback
passes. `postgres-proof.json` records IDs, decisions and timings (24–85ms in
the earlier identical assertion run; final timestamps/timings in JSON).
Checks: EN root→VI root; EN introduction→VI alias; VI root/intro localized
renderability; structured detail allowed; another site's same detail denied.
These are synthetic fixtures, not production content or full editor proof.

Local container `wings-us096-local`, ID prefix `15bd181e2c87`, story label
US-096, PostgreSQL16 Alpine image already installed (no pull), binds only
`127.0.0.1:5596`, 768MB/1CPU cap, tmpfs database. It contains only US096-created
records. Schema bootstrap succeeded on the first attempt before fixture
validation failed. Later schema introspection hit pool timeout; reused the
already-created schema with push=false. Failed fixture attempts (Windows
file-URL import, required Layout, required itineraryDays) are preserved in
logs. Only this verified task-owned DB was truncated between fixture fixes;
no shared database or other container was changed. An assertion-success run
kept a Node handle open and was stopped by verified PID; it is not counted as
exit0. The final run explicitly exits after Payload destroy and returned 0.

Reproduction from `app/`, empty initialized task database only:

```powershell
$env:DATABASE_URL = 'postgresql://us096:us096-disposable-only@127.0.0.1:5596/wings_us096_test'
$env:PAYLOAD_SECRET = 'us096-local-pg-only'
$env:PREVIEW_HANDOFF_SECRET = 'us096-local-pg-preview-only'
$env:PAYLOAD_DB_PUSH = 'false'
$env:LEAD_DELIVERY_REQUIRED = 'false'
pnpm exec tsx ../us096-implementation-20261111/postgres-proof.mts
```

For a brand-new empty database schema, use push=true and `--initialize` once.
Fixture refuses a nonempty sites table and any other DB URL/secret. It clears
SMTP/Redis/remote-preview environment keys before importing config. tmpfs data
will not survive stopping/recreating the container; evidence files persist.

Fresh built runtime on `127.0.0.1:31996` uses that isolated PG; existing local
host proxy32097 supplies `www.wingsgo.vn` without forged site-context headers.
Attempt to start a second proxy failed EADDRINUSE; existing proxy was retained,
not killed. Next start warns about standalone; native release gate still open.
Browser session `us096pg`:

- `postgres-detail.snapshot.txt`, `postgres-detail-desktop.png` and
  `postgres-detail-mobile.png`: actual structured detail renders title,
  itinerary/table-of-contents and inquiry CTA. Fixture intentionally has no
  media or departure, so this is routing/UI reachability proof only.
- `postgres-intro-en-dom.json`, `postgres-intro-en-mobile.png`: actual
  `/en/ve-wingsgo?utm_source=us096-pg` ends at
  `/ve-wingsgo?utm_source=us096-pg`; html lang VI, separate canonical, no
  horizontal overflow. Source remains CMS `/`, not a duplicated alias record.
- `postgres-browser-errors.json` and `postgres-browser-console.json`: empty
  errors/messages. No inquiry submitted or external message sent.

AC4/5 therefore have fresh PG resolver and synthetic browser coverage; their
earlier SQLite failures remain historical. The actual retained catalog's
full PG editor/cache/locale lifecycle and live production content are still
not established by these fixtures.

### Real CMS draft editing on the synthetic PG source

Session `us096editor` logged into local `127.0.0.1:31996/admin` with the
fixture-only user. Opened observed `/admin/collections/pages/1`; title changed
to `US096 retained introduction source — draft edit`, normal autosave ran.
Reopening the same record retained that draft title and CMS pathname `/`.
`editor-draft-reopen.png` and `.snapshot.txt` record the actual editor state.
`editor-public-draft-readback.json` compares authenticated read-only REST:

- draft=false: id1, path `/`, original title, status published;
- draft=true: same id/path, edited title, status draft.

No Publish button clicked. No production content or external account changed.
This proves local draft save/reopen and preservation of the published version
on one synthetic source; not the actual media/locale lifecycle of home324.
Preview handoff GET returned503 **“Preview destination is not configured for
this site”**, recorded in `editor-preview-status.json`; no handoff submitted,
no destination configuration changed to bypass the boundary. Unit/PG exact-ID
preview token tests pass, but full editor-to-public preview remains unverified.
The disposable PG now intentionally contains this unpublished draft.

## Consultation / production / next frontier

Historical Codex CLI attempt in `consultation.log` ended exit1 with HTTP429.
The follow-up on 11/11 now completed exit0 on the same provider/model:
`consultation-followup-valid.log`. Its bounded P2 and explicit Lead disposition
are recorded in `audit.md`; this is not whole-story release acceptance.

Ready downstream inputs: local code/tests, route-role contract, inventory,
exception quarantine, narrow CMS patch/rollback tool, browser artifacts. Next:
resolve the remaining US-089/090 approval-contract decision without weakening
the retained failing assertion; extend
the isolated PostgreSQL proof to actual catalog/media/locale/warm-cache and
an approved local editor preview destination; repeat
whole-candidate consultation before closure. Production release separately requires authorized
complete inventory, orphan-version decision, alias vacancy, warm-cache proof,
immutable release/ARM64/readiness/performance/rollback gates and Human release
permission. No production mutation, push, publish or deployment performed.

## Latest governance / consultation follow-up — 11/11/2026

Candidate `candidate-triage.json`: **29 paths**, SHA256
`9e80cd5258d665aedf66f517a1ad6390d7593b46100cd0f2e5b6403b70b0a136`.
All 29 on-disk hashes matched after tests. Base remains `e4e746146deef15f306bbb6ee34dccec420c715c`.
Adds only a policy-specific permission correction and focused policy/caller
regression coverage to the previous candidate. Earlier results remain history.

Actual fresh commands from `app/`:

- `pnpm exec vitest run --config ./vitest.unit.config.mts` with the 18-file
  US096/routing/office/cache/preview/corporate/locale selection:
  **332/332 pass**, exit0, `acceptance-unit-triage.log`.
- Dedicated policy test reproduced 8 fail/3 pass before the hook fix
  (`policy-before.log`), then **11/11 pass**. Ordinary brand-content publication,
  draft saving, super-admin policy approval and unchanged policy controls pass.
- `pnpm exec vitest run --config ./vitest.config.mts
  tests/int/wingsGroupCorporateRoutes.int.spec.ts
  tests/int/wingsGroupV3Foundation.int.spec.ts`: **28/29**, exit1,
  `governance-triage-integration.log`. Corporate17/18; foundation11/11.
  Existing policy assertion646 now passes. Existing assertion147 still fails:
  VI site-manager publish autoapproves under US-090. It was not changed.
- Four-file component selection repeated: **22/22 pass**, exit0,
  `component-policy.log`.
- `pnpm exec tsc --noEmit`: exit0 after the final caller regression;
  real Next build via `pnpm exec tsx ../us096-implementation-20261111/build-local.mts`:
  exit0, compiled/typechecked/static20/20, `build-policy.log`. As before, the
  installed build API writes `.next`; the helper's custom distDir is ignored.
- Targeted ESLint for hook and two follow-up tests: exit0, no warning/error.
- Caller-focused resolver/inventory/endpoint selection: **23/23 pass**, exit0,
  `consultation-caller-proof.log`. Published inventory creates cookie-free
  headers; actual preview lookup does not request published renderability.

Lead ACCEPTS the narrow policy correction and retains the earlier routing/
projection acceptance. Whole-story release acceptance remains REJECTED because
the integration gate, full production inventory/cache and release checks are
still open. Human owns the ordinary-content approval contract decision;
recommendation and return checkpoint are in `audit.md`. No test expectation
was loosened to obtain a pass, and no production action occurred.



## Local performance continuation — 17/11/2026 (partial, not release acceptance)

New isolated candidate at measured production SHA `dfe08a39e2137773950b681641c3bf2c72999104`:
`us096-performance-20261117/REPORT.md`, with source/test patch and raw evidence.
Market tiles now retain sanitized responsive media metadata and reuse ImageMedia.
Fresh 97 unit tests, 16 component tests, 7 PostgreSQL fixture assertions, typecheck,
scoped lint, webpack build and postbuild pass. One existing source-string scoping
assertion fails identically on clean baseline and candidate (11 pass / 1 fail).

Both old PG containers used tmpfs; their old data was absent. Only 5600 infrastructure
was reused, with a new backed-up fixture database. Real public 640px derivatives
exist and decode; their smaller asset sizes are not a browser/page performance result.
Local runtime launch was rejected by tool policy; no bypass or browser A/B attempted.
Representative six-route DB/media snapshot, tracing, TTFB/Lighthouse comparisons,
full behavior smoke and ARM64 acceptance remain open. Departures/variants were
already parallel at baseline, so no speculative TTFB/JS change was made.

Status, proof flags, dates and historical evidence remain unchanged. No VPS,
production CMS mutation, deployment, push or US-096 closure in this continuation.

## Image-only production release — 17/11/2026

Deployed source `fc40885a2bef9556a259123f92893714b373f8fe`, preserving exact current
production parent dfe08a39. Report:
`us096-performance-20261117/production-release-20261117/REPORT.md`.
User explicitly waived local server, browser A/B and predeploy performance gate
for this release; postdeploy measurements are diagnostic, not performance PASS.

Fresh frozen physical-dependency webpack/postbuild,97unit/16component tests pass.
Immutable ARM64 app/ops and paired old images passed native encode/decode. Backup
is encrypted with prior actual restore proof; dfe08a39 app/ops retained for code
rollback (no DB live overwrite). Independent Codex source approval, operational
O1-O4 fixes and archive manifest/config identity correction were reviewed before
activation. Initial preparation stopped safely before traffic; retry deployed.

Fresh six-route semantic/readiness checks pass;132 sequential origin GET include
12warmups/120measured, no HTTP/content failure. Twelve public Lighthouse13.5/
Chrome157 single-run JSON+HTML reports exit0. Catalog mobile LCP7.88s/TBT186ms/
transfer1.45MB; mobile LCP and old-homeTBT268ms remain concerns. No A/B or field-INP
claim. Browser verifies5 decoded market images, actual640AVIF for two large PNGs,
no original duplicate observed, Enter filter and load-more6to7; no observed JS errors.

Current image exact, restarts0/OOMfalse; paired rollback guard pass. Removed only
new owned VPS duplicate archives/upload scratch (~1.81GiB); no image/volume prune
or older-task deletion. Local encrypted backups/source/evidence retained. Private
Windows partial snapshot deletion was denied by policy and preserved without bypass.
Root dirty source not blindly merged/pushed; deployed commit retained on named branch.
Status/dates/proof flags unchanged; this release does not close US-096 or B/C work.
