# US-096 design / ownership — 2026-11-11

## Final source contract — 14 November 2026,22:18ICT

Current c035a43c0c3fa00f50c2d6bfded6fbe94f92e05c,44paths on8054. Ledger
source-contract-final44.json SHAa1cd6d4d93ce0d97c32c4c3796f8e534cf39a41315a44a4e21f3d3bd6f9ee7cc.
Actual independent finalreview resolves residual ancestor breadcrumbP2,findings[]
for scoped correction; bounded source accepted, NOT release. All earlier candidate
headings below are historical. Source projection now reaches persisted ancestor
references before locale, with explicit server siteCode; syntheticHome and
already-public currentpath never reproject. SiteReview,parentsecurity,CMSLink,
RelatedPages,RichText/tenantprovider corrections retained. No schema/dependency/
rolled-backR4 changes. Exact source/package/gate plan in READINESS.md.

## Superseding source contract — 14 November 2026, 22:06 ICT

Current candidate14654b559c9acb818153ba31ef241cb92889fc49 on8054,42paths.
Ledger SHA552e8b465f2e183bc47d0417ca0e31c7d2c5816b08ea940e25a94da8df410f8a,
implementation artifacts deploy-readiness-20261114/source-contract-p2-final.json.
Earlier moving-base/old33path e64808f statements below are historical, not current.
No active external writer remains; bounded test task finished, integration owns
all candidate writes. Independent42path source re-review pending; no releaseGO.

Page roles remain storage-preserving: CMS /tour -> public /; CMS / -> public
/ve-wingsgo; separate /gioi-thieu and tour details unchanged. Projection must
reach public metadata/sitemaps/preview-ready identity and document-reference
callers, not literal URLs. Accepted independentP2s exposed SiteReview API and
CMSLink/RelatedPages gaps; fixed there and in additional RichText page-reference
consumer. Existing Providers now forwards server siteCode into SitePath context;
RelatedPages remains server rendered with explicit siteCode from both cmsPage
callers. Do not infer a tenant from browser pathname/domain or globally remap
literal '/', which is intentional catalog navigation. Keep authenticated parent
handshake origin/window/collection/ID/mode/site/locale checks unchanged.

Standalone office CLI preserves overrideLock:false and transaction guards. Fresh
realPG clone4locked rejections/unlockedapplyrollback pass. It skips Next-only
revalidation; coordinated runtime invalidation remains mandatory. Old8054 Group
predicate rejects new office, so data/cache compatibility must be restored with
candidate ops before reverting app; guarded rollback must stop on intervening
edits and must not restore a whole production database.

Read-only production current8054/previous2265/manifest47 confirmed21:32:57ICT.
Policy through15Nov23:59ICT is exact31796CriticalCH only; other WIP/clones retain
ownership. No US096 resource handoff or capacity proof, no newVPS action. See
READINESS.md for exact package/source, missing ARM64/backup/media/locale/cache/
performance gates and remaining sequence. No rolled-back R4 edits inherited.

## Current source contract — 13 November, 20:02 ICT

Lead owns all moving US096 writes after Peer recovery. Current variant is
US-only `production-candidate` based on8054e258, not the31966 intermediate.
Frozen33path contract SHA e64808f37f27fc4cdf3d44b2c5ed53cc12895e57a34e2152a2b946ccb26ad500
is undergoing independent read-only Codex consultation. Do not edit it while
the consultation reads it; reopen with a new manifest if a finding needs code.
Owner18:33 actual receipt again confirms8054 rollback; no release-slot handoff.

Office field validation and trusted publication predicate both accept exact
approved new office and legacy rollback, all other identity fields unchanged.
Group EN Footer uses that CMS field with its existing label, not a second
translated hardcoded old address. Lead explicitly owns the four new locale
cases in existing footer hotline regression; unrelated assertions retained.

Standalone PostgreSQL CLI cannot call Next-only revalidatePath: use existing
disableRevalidate context for those hooks, retain shared settings-cache hooks,
and require coordinated Next/runtime cache invalidation during release. Do not
turn this explicit remaining gate into a cache pass. Compare-and-stop uses
whole-layout pre/postimages; rollback restores the reviewed preimage only when
live layout equals exact postimage, so it cannot overwrite intervening edits.
No orphan/history deletion or bulk replacement. Fresh production inventory,
durable database backup/restore and live invalidation proof still required.

Human clarifies domain-assigned production does not need local /wingsgo alias.
Test public WingsGo via browser-only domain mapping to loopback; do not change
host routing or machine DNS to make an expected local alias404 pass.

## Superseding isolation decision — 13/11/2026

The release owner records production activation31966fe349a2dd98ca19aa93453fbfea35f5ec77
today10:01ICT, still under validation/rollback monitoring. Therefore8054 is no
longer assumed current. Lead created an independent candidate worktree at
us096-implementation-20261111/release-candidate from committed31966fe3. This
source is provisional until owner disposition; no competing VPS work is started.
Keep root db103f64 snapshot and unrelated dirty edits untouched.

Only reviewed US-096 hunks are ported. Preserve31966fe3's resolver transaction,
parallel lookup, authority, sanitized error diagnostics and expanded regression
coverage. Its committed route dependencies resolve the earlier missing-source
issue without copying other sessions' old untracked modules. Preserve the
parallel locale inventory branch; add source mapping only to page lookups.

Moving writes in this isolated candidate: routing Peer owns proxy, quicksearch,
publicTourRoute, locale fallback, existing publicTourRouting regression and three
dedicated redirect/resolver/form suites. Governance Peer owns governance hook,
office identity validator, corporate integration and two policy/office suites.
Lead owns every other candidate path, including the source-role helper,
renderer/navigation/SEO/cache and published-locale source regression. Peers do
not own root working copies, production, commits/index or one another's files.
They must return exact candidate/base/paths/hashes/proof/limits; no acceptance
from lifecycle status alone. Candidate Harness binary is intentionally absent;
operational matrix is read through root, not copied into release source.

Do not use the local-only SQLite CLI for production. The new release candidate
includes its pure address plan helper for tests, but does not copy the CLI's
old root-relative evidence path. Production still requires fresh read-only
inventory, reviewed settings14/16 plus contact186VI patch, durable preimage and
guarded updatedAt/transaction/rollback rehearsal on a disposable production-like
clone. No historical/orphan record rewrite. Owner handoff must reconcile actual
current/previous, retention revision/WIP disposition, installed policy/capacity,
monitor/clone resources and exclusive deploy.lock before US-096 operations.

An additional isolated Peer owns only scripts/us096-production-office.ts,
scripts/lib/us096ProductionOffice.ts and its dedicated unit suite in the new
candidate, plus production-office-preparation-20261113.md evidence. Accepted
historical inventory supplies exact target shape; fresh inventory remains a
required apply guard. Scope is PostgreSQL/Payload patch preparation and local
unit checks, NOT production, Docker, app build or actual DB mutation. Reuse the
existing CTA updater's row-lock/preimage/fsync/draft-conflict patterns. Lead owns
later disposable apply/noop/readback/rollback and production execution decision.

Routing contract is explicitly path `/tour` with HTTP status308, NOT a literal
`/tour308` route. Lead rejected an interim hunk/tests that misread shorthand;
no accidental passing tests authorize that behavior. Preserve generic `/tour308`
and reconcile only the existing exactGET/tour200 expectation. Dedicated fresh
proof and disposition are still required after the actual route fix.

## Decision

Final isolation route after rollback: the restored8054 baseline does NOT contain
the R4 resolver, VI-only locale policy, authoring locks or other109-file changes.
Production-candidate is a new worktree at8054; port US-096 hunks only. Its existing
CMS query/publication/locale machinery remains authoritative. Root catalog and
old-home alias map to preserved CMS records without importing the R4 resolver.
Keep published EN semantics: `/en/tour`308 goes to`/en`, and local alias retains
its locale; VI canonical host default omits redundant`/vi`. Quicksearch keeps
the same EN/VI and tenant choice while targeting catalog root. This supersedes
the intermediate31966 VI-only fallback assumption, NOT production locale data.
No EN publication/draft state is changed. Fresh inventory and browser proof
must confirm actual locales before release. Narrow security/governance diffs
stay retained; rolled-back unrelated fixes are not silently bundled.

### Recovery ownership — 13 November 2026 12:32 ICT

Superseding baseline at12:32:31ICT: release-owner SSH checkpoint verifies paired
rollback to8054e258 (previous2265).31966fe3 had five unresolved performance flags
and HOLD; no confirmed code cause. The31966-based local candidate is now an
intermediate integration artifact, NOT a release source. Lead will isolate only
US-096 deltas onto restored8054; do not implicitly redeploy rolled-back R4 hunks.
Preserve this candidate and its logs for comparison. Final base/current readback,
owner handoff, snapshot review and fresh gates are required before any cutover.

Routing Peer stopped with `tool_call_timeout`, without a complete candidate.
Lead reclaims its isolated candidate scope, retaining partial changes for
inspection rather than restarting or overwriting the production-base source.
Its literal `/tour308` hunk remains REJECTED. Governance's five-file snapshot
is ACCEPTED for source/local tests after hash comparison and explicit31-test
integration rerun; Peer relinquished those paths to Lead. The production office
preparation Peer still owns only its three script/unit paths; do not overlap.

Latest release-owner checkpoint12:25ICT records performance HOLD/NO_GO findings
and a pending rollback decision, not an executed rollback. Thus31966fe3 remains
only a provisional source base. No US-096 shared-resource operation is authorized
by an elapsed monitor deadline or by reading that checkpoint.

Keep Payload-first and all CMS document IDs, publication state, locales, media,
and curation unchanged. Render WingsGo public `/` from its existing `/tour`
record. Render its former `/` record at `/ve-wingsgo`, preserving the old dynamic
homepage sections (US-091 lowest price and US-094 departure policy). This avoids
moving shared/nonlocalized slugs or rewriting version history.

Local read-only inventory found existing `/gioi-thieu` (page 307), `/tour` (311),
and `/` (324) in `app/payload-tourplatform.db`. Therefore do NOT overwrite the
existing introduction. `/ve-wingsgo` is the reserved old-home alias, menu label
“Giới thiệu”; existing `/gioi-thieu` keeps its distinct existing content. No
second CMS page is created and no home content is duplicated. Deployment must
first confirm this reserved alias is free in the actual target inventory.

Public CMS inventory request was refused (403); local inventory is NOT proof of
production records. That historical local-only boundary was superseded by the
11 November production authorization below; target inventory remains mandatory.

## Contract

- Alias resolution applies only to `wings-go`. Query, renderer, SEO and locale
  inventory use the same source path. Public canonical/JSON-LD uses public path.
- Existing `/tour` page still owns curation/API pagination and remains editable.
- Exact `/tour` redirects 308 to `/`, with query intact; details untouched.
  Existing EN publication fallback remains VI, without adding EN content.
- Sitemap projects `/tour` to `/`, old `/` to `/ve-wingsgo`; emits neither a
  redirecting catalog URL nor duplicate aliases. Existing about is unchanged.
- CMS header/footer Home and Introduction navigation project to these public
  roles at render time, preserving all other links and site scopes.
- Catalog dependency invalidation also refreshes `/`; old-home edits refresh
  `/ve-wingsgo`. Existing settings invalidation covers address records.
- Address edits require all-site/locale inventory, narrow exact-field plan,
  preimage snapshot, conflicts rejected, and local rollback rehearsal.

## Ownership

- Lead: render/source-path helper, cmsPage, locale inventory, sitemap, header/
  footer navigation projection, cache invalidation, tests, isolated runtime,
  story/Harness/Plane and acceptance.
- Address Peer: `app/scripts/lib/us096OfficeAddress.ts`,
  `app/scripts/us096-office-address.ts`, dedicated unit test and `address/`
  evidence only. No shared database mutation without explicit fixture assignment.
- Routing Peer: `app/src/proxy.ts`, `WingsGoQuickSearchForm.tsx`, dedicated
  redirect/form tests. No renderer/data/docs changes.

Each write operation changes one file, <=~15KB. Preserve unrelated dirty work.
No new schema/dependency or unrelated mutation. Production operations are now
authorized only for US-096 after the release gates below, not by local acceptance.

## Acceptance boundary

Local implementation/proof does not satisfy production AC7. Keep production,
ARM64, real CMS inventory, performance and CDN cache checks explicitly pending.
A fresh independent consultation reviews exact candidate before closing/release.

## Production execution checkpoint — 2026-11-11

US-096 production deployment and necessary bounded CMS patches are authorized;
the earlier local-only restrictions are historical. Lead retains all application
and CMS write ownership. Read-only inventory must precede every production CMS
mutation; preserve other offices, legal identity, publication/media/history and
orphan versions. No inquiry/email/booking submission during verification.

Start candidate-contract.json SHA256 db103f64a31c6683aa824a11caf1a4095a4300d14f89021d0d4a972b055985c6
has 30/30 matching file hashes. It includes earlier dirty work and is NOT a clean
release bundle. Production source is 8054e258fb9dd622d262c342253457770ee5a864;
ancestor check against local HEAD failed. Source equivalence/US-only isolation
must be resolved before clean release build, not inferred from branch age.

Read-only preflight: current release-us094-8054e258, matching ARM64 app/ops
revision; disk86%, available7,031,107,584 bytes. Retention revision45 already has
a validated WIP owned by aa4be70e-preflight. Do not overwrite that WIP or stop
other sessions' containers. Coordinate its disposition and establish a peak
budget keeping max(5GiB,10%) free before build. No production mutation yet.

Independent scopes: fresh read-only Peer inspects all30 candidate paths and
necessary callers for consultation; separate source-equivalence Peer writes only
us096-implementation-20261111/source-equivalence.json and .md. No application
scope is delegated back to the old closed Peers. Lead owns production inventory,
release preparation, DB patch/rehearsal, browser evidence and tracking.
Reopen on hash mismatch, changed production/ownership, ambiguous data target,
missing provenance, storage/lock/retention conflict or a new security finding.

## Recovery / ownership — 2026-11-11

Both Peers stopped on provider usage limits without candidate handoffs. Their
partial work is NOT accepted. Lead reclaims all their scopes and verification.
The address Peer left no implementation files. Routing Peer also changed the
existing untracked `app/tests/unit/publicTourRouting.unit.spec.ts` outside its
brief. Lead explicitly takes ownership of this file for US-096: inspected change
separates GET `/tour` from the old 200 expectation and expects 308, as required
by the intentional catalog-role contract. Other paths/methods and no-lookup
security assertions remain. No unrelated routing expectation may be weakened.
Acceptance remains pending fresh full routing/form regression results.

## Recovery reconciliation / local CMS rehearsal

The delayed Address Peer response describes its historical 5-test partial
candidate, not the current files. Lead REJECTS that candidate for acceptance and
retains sole write ownership; no database turn is delegated back. Lead's current
office tests are 9/9, including the actual CMS legal-identity validator. The
Peer's `address-inventory.json` (16:38 ICT) scans persisted `pages/pages_*` and
finds no target text. Lead's Payload inventory additionally scans `draft:true`:
10 mentions are orphan `_pages_v` content with null parent/document IDs, not
persisted pages. Two refer to the same office in VI/EN; eight describe historical
Room 403 contact content. They remain quarantined, unchanged and unaccepted for
production; never guess IDs or change a different office.

Both inventories agree on 6 sites/6 settings: Group22 has the old travel office;
Go18 has a null CMS field and the legacy renderer fallback. Other four sites do
not use that address. The exact exceptions SHA256 reviewed for the **settings-only
disposable rehearsal** is
`2ee11ea6a697baad0bfe3ce90fbabadd735cc034e2ce4931a5e6d73cb11bb9fc`.
This acknowledgment does not resolve the orphan versions or production AC1.

Initial apply attempts failed safely before commit (no SQLite transaction by
default; then the existing CMS validator rejected the new office). The tool now
enables transactions only in its isolated adapter. The validator allows the exact
new office in addition to the old rollback value, retaining all other legal and
release-governance checks. At 17:47 ICT, local apply committed exactly 2 settings
fields and passed readback. Snapshot: `office-snapshot.json` under the evidence
directory. Production CMS is unchanged. Rollback/readback is the next serialized
database action; no broader text replacement is authorized.

## Rehearsal closeout / candidate disposition

At 18:29 ICT `office-rollback.log` records exit 0, exactly 2 fields restored
and `readbackVerified:true`. The disposable DB is now back to its old/null
addresses. Screenshots showing the new address were captured between apply
and rollback, not after rollback. Group footer screenshots use a local 404
surface with the shared footer; they do not prove the Group home page exists.

Lead also owns `app/src/fields/wingsGroupV3.ts` (exact office allowlist only)
and `app/src/collections/TourCurations/hooks.ts` (old-home alias invalidation),
with focused validator and revalidation regression tests. No schema was added.

ACCEPT the bounded routing change in the deterministic `candidate.json`
snapshot under `us096-implementation-20261111`: the existing public routing
test intentionally changes only GET `/tour` from 200 to 308; unchanged security,
other-method, host and detail-path tests remain in the fresh 207/207 unit run.
The quick-search component regression suite passes as part of 21/21 tests.
This accepts technical integration of the routing slice, not whole-story or
release acceptance. The original partial Peer candidate was superseded by
Lead recovery; sole ownership remains Lead.

REJECT whole-story release acceptance for this snapshot: two corporate-route
integration assertions fail, SQLite cannot prove PostgreSQL-only detail/EN
resolver workflows, production inventory/cache is unknown, and independent
Codex consultation stopped on HTTP 429. Do not weaken these gates or retry
the provider indefinitely. Lead owns the next integration diagnosis and a
disposable PostgreSQL proof; consultation resumes only when quota is restored.

## Projected resolver follow-up

Lead takes the additional narrow scope `app/src/tours/publicTourRoute.ts` and
new `app/tests/unit/us096ResolverPageRoles.unit.spec.ts`. The snapshot resolver
also needs the agreed public-to-CMS mapping for page lookup, localized
renderability, exact-ID preview and VI fallback. Otherwise EN introduction
queries a nonexistent CMS alias, and root checks the wrong source page.

Fresh reproduction: 5/6 dedicated tests failed before this fix; afterward all
6 and existing resolver/endpoint/security regressions pass. Expanded selection
is 15 files / 297 tests, exit0 (`acceptance-unit-projected.log`). The mapping is
applied only after unique trusted site resolution; scope, transaction deadlines,
preview ID/site/locale/public-path checks and detail identity stay unchanged.

Current deterministic code/test candidate is `candidate-projected.json`,
27 files, SHA256
`771c39621a3974b7321763b6c25045aaac4c640f3b99efa63e11583f049883ec`.
The earlier candidate/evidence remains historical; its browser/build checks
do not by themselves verify this resolver follow-up. Repeat fresh build and
PostgreSQL proof. Whole-story acceptance remains rejected pending the gates.

Follow-up checks completed: `build-projected.log` exit0;
`typecheck-projected-readback.log` exit0; `postgres-proof-verified.log` exit0
(6 real resolver decisions, exact-ID preview and persisted source readback).
Fresh browser `us096pg` renders synthetic structured detail desktop/mobile and
EN introduction fallback with retained query and distinct canonical. Lead
ACCEPTS the narrow projected-resolver fix in the 27-file snapshot above;
existing routing/security regressions pass, no access boundary was relaxed.
This does not close the corporate governance failures or production gates.

## Governance triage follow-up (Lead-owned)

The hook and existing corporate integration tests are unchanged against HEAD.
Commit `8980e234` broadened content approval for US-090; its contract permits
editor/site-manager branded content publication but explicitly retains policy
governance. The missing-VI test conflicts with this existing auto-approval rule
for a VI site-manager publish. Keep that failing assertion intact pending a
product-contract decision; do not silently revoke US-090 or weaken the test.

Lead owns a narrow correction in `validateWingsGroupV3Governance.ts` and a new
dedicated policy regression test: public policy content changes still require
super-admin review, including null-valued and shared-field changes. Ordinary
brand content approval and site/media/privacy checks must remain unchanged.
This restores the policy exception explicitly retained by US-090, not a new
permission model. Fresh integration/unit proof is required before acceptance.

Preview 503 diagnosis: the isolated `next start` runtime is production-mode
without `PREVIEW_PUBLIC_ORIGINS`. The existing allowlist intentionally rejects
localhost, ports and HTTP. Keep that fail-closed boundary; do not configure a
real external origin or submit a handoff outside the disposable environment.

### Triage disposition

Candidate `candidate-triage.json` (29 files), SHA256
`9e80cd5258d665aedf66f517a1ad6390d7593b46100cd0f2e5b6403b70b0a136`
supersedes the projected snapshot without discarding historical evidence.
Lead ACCEPTS the narrow policy correction: focused reproducer 8 fail/3 pass
becomes 11/11 pass; ordinary-content approval/draft and authorized controls
remain green. Corporate integration improves to 17/18; foundation 11/11.
The missing-VI integration assertion is unchanged and still fails. Human owns
the US-089/090 contract reconciliation; do not treat that failure as accepted.

Codex same-provider consultation now completed exit0. Lead REJECTS its P2 as
an active caller defect after fresh inspection and 23/23 caller regression:
the true renderability flag is used only for published-locale advertisement,
with new headers excluding preview cookies; the actual preview caller uses
false. Drafts must not become published alternates. No preview access behavior
was changed. Reopen if a new caller combines preview and that flag. Complete
finding/disposition/limits: `audit.md`. Whole-story acceptance remains REJECTED;
neither this bounded consultation nor passing unit tests authorize release.

### Human contract disposition

Human explicitly chose to retain US-090 ordinary-content approval and update
the obsolete regression with matching permission tests. This supersedes the
pending decision above. Lead owns the existing
`app/tests/int/wingsGroupCorporateRoutes.int.spec.ts` for this reconciliation.
Keep missing-VI rejection for guest VI/EN and editor/site-manager EN; add explicit
editor/site-manager VI status-only approval controls. Retain all other route,
policy, media, privacy and tenant assertions. No further permission expansion
or application behavior change is authorized by this test reconciliation.

### Final local candidate disposition

Lead ACCEPTS `candidate-contract.json`, 30 paths, SHA256
`db103f64a31c6683aa824a11caf1a4095a4300d14f89021d0d4a972b055985c6`
as the bounded local implementation/test candidate: unit332, component22,
corporate20+foundation11 integration all pass; typecheck and policy build exit0.
Full local CMS draft preview now visibly works through normal development
handoff on disposable PG; published source remains unchanged. Evidence and
cold-compilation failure are retained separately in `validation.md`.
The earlier unresolved integration and preview statements are historical.
Whole-story/release acceptance remains REJECTED pending the enumerated actual
target inventory, media/locale/cache and production release gates; no push,
deploy, publish or production CMS writes are authorized by technical acceptance.


