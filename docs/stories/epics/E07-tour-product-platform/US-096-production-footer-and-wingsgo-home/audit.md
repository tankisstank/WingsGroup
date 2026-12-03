# US-096 — consultation and governance triage

## Final source disposition — 14 November 2026,22:18ICT

Actual response breadcrumb-review.md reviews committed c035a43c0c3fa00f50c2d6bfded6fbe94f92e05c,
44paths: residual breadcrumbP2 resolved,no newP1/P2/P3 in scope,44/44closure.
ACCEPT bounded source fixes/review; do NOT accept release or7productionAC.
SiteReview mismatch and named document-link consumers resolved in preceding
review; remaining ancestor references now project with servertenant before
locale. Synthetic literal Home/current publicpath preserved; sole caller fixed.
Actual red6fail/2pass retained, green8cases plus23preview/API cases31/31.
Final314unit54component34mocked integration,tsc/ESLint/build/postbuild/package0.
Final44contract a1cd6d4d,archive8ae037a8,fullhashes/logs in READINESS.md.

ReleaseNO_GO remains operational/runtime: exactARM64pair/native,backuprestore,
resourcehandoff/capacity,cache/multisite/media/locale/browser/performance and
code-data-cache rollback. No finding, mock test or baselineHTTPready waives them.
Both previousreviewreports/rejectedpackages preserved; no production mutation.

## Superseding source review disposition — 14 November 2026, 22:06 ICT

Actual independent response: implementation artifacts deploy-readiness-20261114/
release-review.md. Reviewed34path f4ea9bfb, found twoP2, noP1/P3. ACCEPT both
findings and REJECT that snapshot/package for release; report retained unchanged.

| Finding | Disposition and correction | Evidence / remaining gate |
| --- | --- | --- |
|P2-1 SiteReview parent expects persisted old path, child reports projected public path|Map API canonical identity before locale/site prefix; retain ID/auth/site/collection/source-window/origin/mode checks|Actual handler10tests; exact42path independent re-review pending; no browser handshake proof|
|P2-2 CMS page references open wrong document after home role projection|Map page references in CMSLink and RelatedPages, pass site.code in both server callers. Additional RichText page-reference consumer reuses CMSLink. Existing provider forwards tenant context|28SSR regressions for VI/EN, tenant, literal home, posts, richtext children/newTab/custom sanitization; no production reference inventory/browser claim|

Candidate14654b559c9acb818153ba31ef241cb92889fc49,42paths, full8054 ancestry.
New ledger552e8b465f2e183bc47d0417ca0e31c7d2c5816b08ea940e25a94da8df410f8a.
CRLF raw working hashes and canonical Git blob IDs explicitly separate. Tracked
generated relink/types flags are byte representation only, no semantic diff.
No R4 rolled-back changes/dependencies/schema inherited. New test task delivered
actual38pass; accepted bounded tests, not fullvalidation. Parent tsc detected
partial Page fixture typing, supplied complete fixture fields, fresh tsc0 and
38tests0. No red test was captured for these two source findings; source tracing
in independent response is the reproduction. Prior clock failure retained.

Old P2 editor lock is source-resolved: both updates overrideLock:false. Fresh
PostgreSQL synthetic clone rehearsal at15:05:17Z confirms4locked rejects and
unlocked apply/rollback; original local DB not changed. Readback follows commit:
an exit1 after commit is NOT evidence of rollback; reconcile before retry.

Release stillNO_GO: native exact ARM64pair, backup/restore, image/content/cache
rollback, runtime invalidation/media/locale/site isolation/performance and7AC
production remain open. Baseline8054 rejects new Group office value; rollback
must coordinate guarded CMS preimages with app/cache, not only revert image or
restore whole DB. Existing31796policy/WIP/resources are not US096 handoff.
No VPS mutation/cleanup/renewal/deploy/push or production CMS changes performed.

## CMS editor-lock consultation disposition — 13 November 2026, 20:16 ICT

20:22 follow-up: bounded independent re-review verifies33/33hashes, P2 resolved,
no new source/security finding. Lead ACCEPTS bounded fix/review, NOT release.
Fresh recorded tsc log now contains explicit exit0 at13:17:50UTC; original
silent log was absent, as reviewer correctly noted. Final-build domain browser
shows new office in four Group/Go VI/EN footers and Group VI contact; Group EN
fixture page itself404, not locale-page acceptance. Disposable browser patch
rolled back with Payload readback exit0 at13:20:39UTC. Owner20:19 still working
performance scope; no resource handoff. See latest validation for image paths.

Independent restored-source consultation verified33/33 hashes for e64808f and
found P2: office CLI default overrideLock bypassed/deleted another editor's CMS
lock. Lead ACCEPTS finding and REJECTS that snapshot for release. Full response:
consultation-restored-source-20261113.md. Lead retains all source write ownership.

Minimal fix adds overrideLock:false to both site-settings and pages updates;
no access/governance test weakened. New33path manifest
production-candidate-contract-lockfix-20261113.json SHA256
7688703cdc997392a5e147cac15e0a66442e26d8fa96b40f15c63077361c7047;
exactly that one source file differs from e64808f, two option additions only.

Fresh real disposable PostgreSQL rehearsal uses a real editor and four active
other-user lock cases: apply/rollback x settings14/page186. All four rejected,
preserved lock identity/user/updatedAt, complete settings/page images and page
version count. Unlocked apply and rollback then readback passed, overall exit0
at13:14:59UTC. Source/log: office-lock-rehearsal-20261113.mts and
production-office-lock-rehearsal-r3-20261113.log in implementation artifacts.
Initial sandbox spawn EPERM and missing explicit tsconfig logs retained as
failed attempts, not CMS outcomes. Fixture ends rolled back to old office;
owned editor remains in disposable DB, no unrelated or production resource touched.
Fresh unit23/23 in3files and typecheck exit0 after lock fix; diff-check exit0.

Earlier final96unit/23component/31integration and webpack build-r3/postbuild-r3
actually exited0; build completed13:06:20UTC before operational lock-only edit.
These are bounded local results, not production acceptance. Bounded independent
re-review on new manifest is pending. Cleanup completion is not proven by
void payload.destroy/process exit; postcommit readback failure needs operator
reconciliation, not an assumption of rollback. Runtime/cache, media/locale,
ARM64, owner handoff, fresh production inventory/backups and performance remain
release gates; all7productionAC unaccepted.

## New blocking address/publication finding — 13 November 2026

Lead found the settings validator accepts the new office but
`hasTrustedWingsGroupSettings` still required the legacy constant. Actual red
publication regression returned hidden instead of approved after the address
change (`production-office-publication-red-20261113.log`:2pass/1fail,exit1).
This would hide governed WingsGroup routes after an otherwise valid CMS patch.
Treat as a blocking release finding, not a waived production limitation.

Lead owns corporateRoutes.ts and dedicated office-publication regression.
Both isolated variants now accept exactly the approved new travelOffice or
legacy rollback value in the trusted-settings predicate; legal entity,
registered office and every other identity comparison remain unchanged.
Fresh combined publication/policy/office regression passed23/23,3files,exit0
(`production-office-publication-green-20261113.log`). Lead accepts this bounded
fix and regression, not a release. New source remains subject to consultation.

### Restored8054 candidate follow-up — 13 November, 20:02 ICT

Lead found another real AC1 locale exception: Group EN Footer hardcoded the
legacy floor while VI read CMS. New four-case Group/Go VI/EN regression was
red17pass/1fail. Footer EN now reads the same CMS office with its existing
English label; registered-office translation/legal fields are unchanged.
Fresh footer/search/catalog component selection23/23,3files,exit0. Scope of
the existing footer hotline test is explicitly owned by Lead; all hotline,
email/navigation assertions remain. Latest units96/96,11files,exit0;
typecheck0 at13:00:15UTC. No weakening of publication or security controls.

The standalone CMS CLI initially failed `revalidatePath` outside Next runtime;
SQL readback confirmed transaction rollback, all office preimages unchanged.
Use the existing disableRevalidate context for Next-only hooks, retaining
SiteSettings shared-cache hooks. This does NOT prove distributed/live cache
invalidation: coordinated runtime/release invalidation remains a hard gate.
Synthetic loopback PostgreSQL rehearsal then passed apply/readback, apply
no-op/readback, rollback/readback and rollback no-op/readback, exit0. Reusing
the stale original plan correctly rejected page updatedAt mismatch, exit1.
No production mutation. Plan/preimage SHA c000978d7b7063e2d8f7777c28b456927c1a5a5c11abb11f99de66f12f913ec2.

Candidate contract `production-candidate-contract-20261113.json`:33paths,
SHA e64808f37f27fc4cdf3d44b2c5ed53cc12895e57a34e2152a2b946ccb26ad500,
base8054e258. Fresh independent read-only Codex consultation dispatched on
that exact snapshot with the same provider. No result/acceptance inferred.
Official webpack build/postbuild had exit0 before EN fix. Rerun initially
failed EPERM unlinking a DLL held by our own standalone server; server was
stopped through its owned session and a new build is running, not yet pass.

Owner durable18:33ICT receipt confirms automatic rollback again to8054e258
after the R4 guard expired18:30:39; NO_PASS/REVIEW_REQUIRED,7LH flags,0TTFB
regressions after unit correction. Do not infer seven application bugs.
Release slot/deploy.lock/WIP/policy/capacity/monitor handoff remains absent.
No US096 VPS resource was taken over. Latest owner work continues independently.

Office tooling Peer errored `upstream_recovery_failed` without a complete
handoff. Lead reclaims its three script/unit paths, preserves partial work;
no candidate acceptance or DB apply is inferred. Known depth0 site relation,
plan field mapping and postcommit readback findings remain to close in source
and real disposable rehearsal. No provider switch or repeated retry.

## Isolated governance disposition — 13 November 2026

### Restored-baseline source and fixture triage

Separate `production-candidate` worktree at8054e258 excludes the109-file R4
changes, including its absent-on8054 resolver and VI-only publication policy.
US-096 mapping uses8054's existing CMS/locale machinery. EN redirect preserves
`/en`; no CMS EN publication state changes. The prior31966 checks remain only
intermediate proof, not proof for this8054 variant or release.

Fresh8054 variant: units92/92,9files,exit0; explicit corporate/foundation
integration31/31,2files,exit0; typecheckExit0 at05:58:09UTC. First unit run
87pass/1fail exposed non-exact `/tour/` normalization. Lead fixed only the new
predicate to retain raw trailing segments; fresh92-test rerun passed, assertions
unchanged. Logs `production-candidate-unit[-r2]-20261113.log`.

Component first run6pass/1fail: fixed November1–14 departure fixtures aged
against November13 wall clock, leaving one eligible hero instead of three.
Catalog component and its fixture were both unchanged8054 blobs, not a US-096
renderer regression. Lead owns this existing test and pins Date to October29
for those fixed fixtures, restoring real Date afterward; three-card/cursor
assertions stay intact. Application date/selection policy is not changed.
Fresh rerun is required and not assumed passed from test launch.

Owner12:37ICT checkpoint records proposed R4 same-image reactivation still
pending; no actual activation receipt. Keep both isolated US-096 variants,
await final owner current/previous receipt and slot. Do not switch a shared
resource, infer live source or declare baseline stable from proposals.

Lead ACCEPTS the five-file governance/office-validator candidate on base
31966fe349a2dd98ca19aa93453fbfea35f5ec77, bounded to source and local tests.
Fresh SHA-256 comparison matched all five hashes in
`us096-implementation-20261111/governance-isolation-20261113.md`.
Peer relinquished scope; Lead now owns those five paths. Disposition sent to Peer.

Configured policy/office unit run: two files,20/20,exit0. Lead's new explicit
integration config run at12:18:52ICT: corporate routes plus v3 foundation,
two files,31/31,exit0; evidence `isolated-governance-integration-20261113.log`.
Human's US-090 decision is preserved: ordinary VI approval by editor or
site-manager remains allowed; guest/EN and policy/legal approval restrictions
are retained and covered. No weakening of governance to obtain a green result.

This does not accept the moving routing candidate, production office tooling,
whole story or release. Interim literal `/tour308` code/tests were REJECTED:
the contract is exact `/tour` with HTTP308, not a new `/tour308` route.
Corrected routing regression, production-base handoff, fresh inventory, guarded
DB rehearsal, runtime/performance/browser and final consultation gates remain.

## Whole-candidate source consultation — production preparation

Independent Codex Peer reviewed frozen candidate-contract.json SHA256
db103f64a31c6683aa824a11caf1a4095a4300d14f89021d0d4a972b055985c6,
base e4e746146deef15f306bbb6ee34dccec420c715c. Verified30/30 file hashes,
read all30 paths and necessary route/render/locale/SEO/cache/address/governance
callers/tests. Read-only: no test/build/browser/SSH or file modifications.

Result: no new P1/P2/P3 source finding in the inspected candidate. Explicit
release NO-GO because source provenance/isolation, actual inventory, ARM64,
cache/performance and release evidence remain mandatory. Lead ACCEPTS this
bounded whole-candidate source consultation and REJECTS using it as release
acceptance. A clean release descendant/diff and operations must be reviewed
again if source changes; source review does not prove deployed behavior.

Inventory finding disposition: later read-only production evidence confirms
alias /ve-wingsgo vacant and1093 versions have no null/dangling parent.
Unlike the SQLite fixture, actual home/catalog/about IDs are221/208/204,
Group/Go settings14/16. The active Group contact page186 VI contains another
same-office address variant, beyond the two settings. Twenty-three historical
version mentions are retained unchanged; no blanket version rewrite is allowed.
Source-equivalence, guarded current-content patch/rehearsal and all runtime
gates stay open. Production has not been mutated or deployed for US-096.

### Source-equivalence disposition

Lead ACCEPTS source-equivalence.json/.md as negative provenance evidence,
not a release candidate. Base is ancestor of production, not the reverse;
two contract paths contain intervening production changes (cmsPage and
WingsGoHomepageSections). All16 production-present paths differ from current;
14 contract paths are absent at production. Thirty full hashes do not close
the source dependency graph: publicTourRoute imports publicTourRoutePath,
publicTourRouteTransport and publicTourLegacyRoutes outside the contract.
Those preserved, other-session modules are NOT copied/reclaimed automatically.

Lead REJECTS using the full dirty files as US-only release source. Next technical
route is an isolated8054 descendant preserving every production change, applying
only US-096 page-role/redirect/SEO/cache/address changes, or an exact accepted
prerequisite source snapshot. Reopen the30-path contract/review after that step.
No stage/commit/worktree/package/build or production changes were made by Peer.

The report's earlier build/typecheck failures are historical, not the latest
local results. acceptance-unit-triage.log332 and governance-contract-integration
31 pass; build-policy.log is the later successful local build. Empty tsc output
alone proves nothing; its exit0 was captured by the prior command/tool result.
None substitutes clean-release build/postbuild or production behavior checks.

Actual installed R4 policy readback16:29UTC matches56692f6d; its no-new-build/
cleanup/eviction, existingWIP owner and closed20:29ICTactivation cutoff remain.
US-096 deployment authority does not transfer that WIP/resource ownership or
waive storage/release gates. Await explicit owner handoff/slot reconciliation
before conflicting VPS operations; continue isolated source preparation only.

## Consultation record — 2026-11-11

Codex CLI read-only consultation completed, exit0, same provider `openai`, model
`gpt-6.1-sol`, reasoning medium. Session
`01a1cadf-f604-7691-b09b-c9d81be5d9a9`. No writes, agents or production access.
Full CLI transcript: `us096-implementation-20261111/consultation-followup-valid.log`.
The earlier HTTP429 transcript remains historical, not the current result.
An initial follow-up command had invalid built-in-provider retry overrides and
failed before inference; those arguments were removed, with no provider change.

The exact inspected current artifacts were page-role mapping, snapshot resolver,
policy hook and the new policy regression test, plus US-096 design and US-090.
Review preceded the final caller regression; no production/release approval was
requested or granted. Cache invalidation and token implementation were outside
that bounded review, so it is not a whole-story release audit.

## Complete consultation conclusions

- **P2:** renderability captures the published page identity before verifying a
  preview. With `requireRenderablePage=true`, a draft-only preview becomes
  notFound; existing draft content is checked against published content.
  Recommendation: carry preview ID/mode into renderability and add a draft-only
  regression. Reviewer explicitly had not inspected whether callers combine
  preview and the flag.
- No other confirmed P1/P2/P3 in the four-file boundary.
- WingsGo projection remains site-specific; exact preview ID/site/locale/path
  constraints remain present.
- Policy reapproval is super-admin-only; ordinary brand approval remains open
  to editor/site-manager; null/shared changes invalidate the relevant markers.
- Keep the old missing-VI integration assertion pending contract reconciliation;
  do not revoke US-090 approval or weaken policy/tests.
- Static inspection only. No tests, writes, agent spawning or production access.
  Archived CodeGraph candidates were discarded in favor of current files.

## Lead disposition of P2

**REJECT as an active workflow defect; retain the combined-call limitation.**
Fresh caller inspection establishes:

1. `pageLocaleInventory.ts:19` is the only application caller passing `true`.
   It advertises **published** tour locales and builds new headers containing
   host/path only, deliberately excluding preview cookies.
2. `internal-public-tour-route/route.ts:23` carries the signed preview request
   with the default `false`; preview therefore does not enter that branch.
3. Existing `wingsGoTourLocaleInventory.unit.spec.ts` asserts cookie absence
   and the true flag. Added resolver regression demonstrates the same valid
   draft token is allowed for preview but cannot advertise a draft-only page
   as published. Fresh caller/endpoint selection: **23/23**, exit0.

Do not feed draft renderability into public locale advertisement to satisfy an
unsupported API combination. No resolver access behavior was changed for this
finding. Reopen if a real caller needs both preview cookies and the true flag;
Lead must then define the separate preview-renderability contract and test exact
draft ID/site/locale/source identity. This disposition is not whole-story release
acceptance or a claim that every possible API combination supports preview.

## Governance failures

The hook and corporate integration test were clean against HEAD before this
follow-up. Commit `8980e234` introduced US-090 autoapproval for editor/site-manager.
US-090 explicitly retains policy approval/governance.

- **Policy bypass corrected:** role expansion now excludes policy routes.
  Existing privacy/site/media checks are unchanged. Dedicated test reproduced
  **8 failures / 3 passes** before correction, then **11/11 pass**. Existing
  policy rejection assertion now passes; draft save, authorized super-admin,
  unchanged publication and ordinary brand publish remain covered.
- **Missing-VI assertion, initial conflict:** VI status-only publish by site-manager
  currently approves VI under US-090, while the older test expects rejection.
  Do not alter that assertion to report green or globally revoke US-090.
  Product decision owner: Human; Lead recommends retaining the accepted US-090
  ordinary-content approval contract and reconciling the old regression with
  explicit allowed/denied VI/EN controls after that decision. Return checkpoint:
  Human contract disposition, before whole-story acceptance.
- Fresh integration: corporate **17/18**, foundation **11/11**, combined
  **28/29**, exit1. This remains a failed gate, not a pass.

### Human decision and fresh regression

Human chose **retain US-090 ordinary-content approval and update the old
regression with the corresponding permission tests**. Lead therefore changed
only the obsolete actor fixture, not the missing-VI rejection expectations:
guest VI/EN and editor/site-manager EN still receive the public400 error;
new editor/site-manager VI status-only approval controls require the VI marker
and assert EN remains unapproved. All previous policy/tenant/privacy/media
assertions are retained. The pending decision above is now resolved.

Fresh command, same two integration files: **31/31 pass**, exit0,
`governance-contract-integration.log` (corporate20/20; foundation11/11).
This supersedes the historical 28/29 result without hiding the earlier failure.
Lead ACCEPTS this exact test reconciliation as implementing the chosen contract,
not weakening security to manufacture a pass. No application permission was
expanded; the policy correction remains in place.

## Candidate and authority

Final follow-up code/test snapshot: `candidate-contract.json`, 30 paths,
SHA256 `db103f64a31c6683aa824a11caf1a4095a4300d14f89021d0d4a972b055985c6`.
Full-file hashes include preserved earlier work, not a clean release bundle.
Lead owns the policy hook, dedicated test, resolver caller regression and
the explicitly reconciled existing corporate integration test.
No old Peer ownership was restored. Whole-story release acceptance remains
withheld; production CMS inventory/cache/ARM64/performance remain unverified.


