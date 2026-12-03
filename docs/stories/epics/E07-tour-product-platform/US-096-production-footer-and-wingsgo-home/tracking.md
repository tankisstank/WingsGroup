# US-096 — Tracking implementation và yêu cầu

<a id="r10-handover"></a>
## Chốt bàn giao và dọn môi trường

Harness trace #413 ghi triển khai; #414 ghi chủ dự án chấp nhận bàn giao R10. Plane đã đọc lại US đúng Epic E07, `missingCount=0`; không đổi ngày. Nhánh GitHub `handoff/us096-r10` tại `843b511e` chứa hồ sơ và bundle tăng dần 11 commit (cần nền `f0c1c34d`); đây không phải SHA chạy production. Ref local `handoff/us096-r10-source` giữ đúng SHA production `0fc02f52`.

Đối soát sau dọn: bảy worktree còn lại đã gỡ đăng ký Git; năm thư mục dư từng bị chặn xóa nay đều không còn. Ledger có 169 tài nguyên, 0 mục chưa xử lý. Các ref `archive/us096/*` giữ mã thử nghiệm cần thiết; 23 file media và một ZIP giữ riêng tại `us096-optimize-execute-20261117/local-retained/`, đã đối chiếu checksum, không đưa lên GitHub. Không xóa backup hoặc bản rollback. Không còn việc tối ưu đang triển khai trong phạm vi bàn giao này.

## Final preparation checkpoint — 14/11/2026,22:18ICT

**SOURCE corrections accepted; RELEASE NOT_READY.** Current c035a43c0c3fa00f50c2d6bfded6fbe94f92e05c,
44paths on production8054. Ledger source-contract-final44.json SHAa1cd6d4d93ce0d97c32c4c3796f8e534cf39a41315a44a4e21f3d3bd6f9ee7cc.
Latest actual independent breadcrumb-review.md resolves residual ancestorP2,
no newP1/P2/P3,44/44sourceclosure. ACCEPT bounded corrections/review, NOT release.
Prior14654b55 and f4ea9bfb rejected as finalrelease; reports/history retained.

Fresh314unit/30files,54component/5files,34mocked integration/3files,tsc/ESLint,
webpack/postbuild/package0. RealPG newclone4lockedreject+unlockedapplyrollback0;
0remaining locks/connections. Finalzip8ae037a8b76ebe21fba0af39a9fd716b91a5b1f4cfc9e30e07ab715b24997649,
CRC/required paths/noenv-DB-media/52linkclosure/extraction pass. No ARM64 images.

Fresh22:09:39ICT current8054/previous2265/manifest47ready. Policy expires15Nov
23:59ICT but31796pair-only; noUS096resourcehandoff. Free6446911488B would miss
inherited peak+5GiB reserve by264019712B. Do not take idlelock/WIP/clones/ports/
DB/cache,renew/prune/import. All7productionAC still open,proof0/0/0/0. No deploy,
push or CMSproduction write. Remaining nativeARM64pair,backuprestore,code-data-cache
rollback,runtime/media/locale/site/browser/performance gates detailed in
us096-implementation-20261111/deploy-readiness-20261114/READINESS.md.
Final Plane sync/readback follows; no new deadline or acceptance implied.
## Superseding checkpoint — 14/11/2026, 22:06 ICT

US096 takeover preparation is **NOT_READY**, not production acceptance. Source
14654b559c9acb818153ba31ef241cb92889fc49 is two scoped commits on restored8054;
42path ledger source-contract-p2-final.json SHA256552e8b465f2e183bc47d0417ca0e31c7d2c5816b08ea940e25a94da8df410f8a.
Artifacts: us096-implementation-20261111/deploy-readiness-20261114/READINESS.md.
Prior33path/34path manifests and failed logs remain historical, not final release.

Independent actual review found twoP2: SiteReview public identity mismatch and
CMS document references opening the wrong projected record. ACCEPT findings,
REJECT f4ea9bfb release. Implemented projection in SiteReview, CMSLink,
RelatedPages/both callers and additional RichText page-reference caller; server
provider forwards tenant code. Auth/handshake checks, literal home/logo, posts,
other tenants and original CMS IDs/history retained. Independent exact42path
re-review pending; no acceptance inferred from implementation/test completion.

Fresh unit296/28files, component26/4files, new API10+document-link28, full tsc,
webpack and explicit postbuild/package exit0. Initial wall-clock fixture failure
and subsequent tsc fixture-typing failures retained; fixes do not weaken product
assertions. Earlier fresh39component/31mocked integration are bounded evidence.
Final archive7a717dfc96438845d6bc2668da72fe69cfbe8fe851994eee38f25ec6af8375f6,
CRC/required paths/no env-DB-media/extraction pass; no ARM64 image proof.
Fresh realPG synthetic clone rehearsal at15:05:17Z: four editor-lock apply/rollback
rejections preserve locks/data/versions; unlocked apply/readback/rollback exit0.
Original disposable DB retained unchanged; new clone retained rolled back.

Fresh production21:32:57ICT: current8054/previous2265,manifest47,ready/restarts0.
Read-only CMS inventory confirms6sites/settings, Go source221/208/about204,
alias free, Groupcontact186VI exception,1093versions no orphans/dangling.
Actual policy expires15Nov23:59ICT but only authorizes31796CriticalCH pair.
Related operational checkpoint21:20 and image proposal21:38 do not hand over
US096 lock/WIP/clone/port/DB/cache or approve its new images. Existing WIP31966
retained. Free6447611904B minus inherited1342177280B peak would breach5GiB floor
by263274496B. No resource takeover, pruning, policy renewal or production mutation.

Plane bounded readback at14:46:35Z recovered from prior429: correctWGO/E07,
owner/status/7children/dates; missingCount0/missingDates0/genericChildren0.
Final scoped sync follows this checkpoint. Harness in_progress proof0/0/0/0;
all7productionAC remain open. No new deadline, deploy/push/CMS production write.

## Superseding checkpoint — 13/11/2026, 20:18 ICT

20:22 follow-up: recorded tsc exit0,33/33hashes rechecked. New final-build browser
proof shows exact CMS office in Group/Go VI/EN footers and Group contact VI;
disposable patch rollback/readback exit0 at13:20:39UTC. Group EN main404 due
missing fixture translation remains a limitation, not a page acceptance.
Owner20:19 still working own performance scope, no release-resource handoff.

Plane scoped preview1story/7children and sync8patched/missing0 completed.
First readback failed because the revised progress note omitted the explicit
address (not a CMS/source failure). Restored exact address, Giới thiệu mapping
and no-deadline wording in US096 note; rerunning sync/readback without weakening
the verifier. Own standalone and two browser sessions stopped after evidence;
disposable DB retained rolled back with audit artifacts, no owner resources touched.

Final Plane result: corrected-note sync completed exit0,8patched/missingCount0
(plane-sync-lockfix-r2-20261113.log). Subsequent readback exited1 on HTTP429
(plane-readback-lockfix-r2-20261113.log), before complete remote assertions.
Do NOT claim final project/Epic/owner/status/date readback passed. No repeated
retry or provider change. Next tracking checkpoint must retry readback after
Plane rate-limit recovery, then sync this checkpoint as needed. This is Plane
API throttling, not Codex provider quota. No production acceptance implied.

Lead owns all writes. Restored8054 candidate now frozen as33paths in
production-candidate-contract-lockfix-20261113.json, SHA256
7688703cdc997392a5e147cac15e0a66442e26d8fa96b40f15c63077361c7047.
Independent whole-source review found P2 editor-lock bypass. Lead accepted
finding, rejected old e64808f release, added overrideLock:false to both CMS
updates, then real disposable PostgreSQL four-case apply/rollback lock rehearsal
passed: editor locks, complete settings/page and version counts preserved on
rejection; unlocked apply/readback/rollback also passed, exit0 at13:14:59UTC.
Fresh unit23/23,3files and actual tsc exit0. Silent tsc did not create its
intended log; rerun with timestamp/exit markers is being recorded explicitly.

Independent bounded re-review verifies33/33hashes and exact two-option delta,
P2 resolved/no new source-security finding. Lead ACCEPTS this bounded fix and
review, NOT release. Official build-r3/postbuild-r3 and integration31/31 have
actually completed exit0 (earlier pending wording below is historical). Build
precedes operational lock-only edit. Fresh domain browser continues locally;
no production mutation/deploy/push. All7productionAC and proof0/0/0/0 unchanged.

Still need existing owner resource/lock/WIP/policy/performance-slot handoff,
clean immutable packaging, fresh production inventory/backup, runtime/cache,
ARM64/media/locale/performance and production browser acceptance. No new
deadline, production acceptance, lock takeover or cleanup authorization inferred.

## Current checkpoint — 13/11/2026, 20:02 ICT

Supersedes older moving-base/Peer ownership statements below. Lead owns all
US096 write scopes; no Peer writer remains active. Current release source
candidate is separate `production-candidate` at8054e258,33path frozen contract
e64808f37f27fc4cdf3d44b2c5ed53cc12895e57a34e2152a2b946ccb26ad500.
Whole-source independent Codex consultation is pending on this exact snapshot.
Earlier root db103f64/31966 candidates and proof remain historical, not release.

Fresh actual results:96unit/11files,23component/3files, typecheck0. Approved
office no longer hides Group publication (red reproduced, green23/23). Group
EN Footer now reads CMS office (red17/18, green18/18 within23case selection),
keeps legal/registered identity and hotline regressions. Official webpack build
and postbuild exited0 before EN fix; rebuild first hit our own server DLLlock,
owned server stopped, fresh r3 build running. Integration final rerun pending.

Disposable PostgreSQL bootstrap created3sites/3settings/4pages using real CMS
hooks. Office plan/preimage, atomic apply/readback, apply no-op/readback,
rollback/readback and rollback no-op/readback exit0. Stale-plan apply rejects
changed updatedAt, expected exit1. Initial Next revalidatePath invariant rolled
back cleanly; externalCLI uses existing disableRevalidate context and explicitly
leaves runtime path invalidation as a production release gate. No production DB
write or deletion, including historical/orphan versions.

Domain-based local browser: root catalogs source208; search retains root query,
/tour redirect preserves query, oldhome221 remains /ve-wingsgo with dynamic
sections, existing204 /gioi-thieu preserved; mobile390 has no overflow. Synthetic
empty catalog/no media is not pagination/CTA/media acceptance. Local /wingsgo404
is expected with domain assignment (Human clarification); no routefix for it.
Screenshots/limits and failed logs are retained in validation/audit.

Owner18:33ICT actual receipt records automatic R4 rollback again to8054 after
guard expiry, ready, NO_PASS/REVIEW_REQUIRED with7LH flags. No US096 slot/lock/
WIP/policy/capacity/monitor handoff. Need owner to release or explicitly hand off
deploy.lock guard, current/previous/source receipt, retention manifest/WIP and
rollback image protection, private clones/ports/cache/DB measurement resources,
valid build/deploy policy plus enough performance-window/capacity. Do not clear
or steal these. Existing production authorization is retained, not re-requested.

Status in_progress; all7productionAC unaccepted, proof0/0/0/0. No deadline or
production delivery claim. Next: read final build/tests/consultation, dispose
findings, freeze clean release source; await owner handoff, fresh production
inventory/backups/runtime/cache/media/locale/ARM64/performance gates before
guarded release and production browser acceptance.

## Source isolation resumed — 13/11/2026

Superseding12:37ICT: release-owner actualSSH checkpoint12:32:31 confirms rollback
to8054e258/previous2265,ready, following HOLD/five unresolved performance flags.
31966-based candidate and its successful local checks are retained only as an
intermediate artifact. Lead must isolate US-096 alone onto restored production;
do not redeploy the rolled-back R4 source implicitly. Owner slot/policy handoff
still pending. No new US-096 production operation has occurred.

Routing scope reclaimed after Peer tool_call_timeout; Lead completed exact/tour
HTTP308, source-role resolver/preview mapping and aliasVI fallback. New runs:
98/98unit5files and3/3quicksearchcomponent,exit0. Previous alias failure is fixed;
old failed logs stay retained. Final source/runtime/release acceptance remains open.

Production source changed while US-096 was paused. The release owner's latest
checkpoint records activation of31966fe349a2dd98ca19aa93453fbfea35f5ec77 at
10:01ICT13November; monitoring/private performance is still open, rollback
deadline about13:01ICT. This is owner evidence, not a new US-096 live readback.
No takeover of its deploy.lock, retention/WIP, policies, clones, ports, images,
cache, DB or monitor. Requested an explicit owner checkpoint and release-slot
handoff before any conflicting VPS operation; deploy authority already exists.

Created a separate release-candidate worktree from31966fe3 under
us096-implementation-20261111, leaving root dirty work and other worktrees intact.
This base is provisional until the owner's live release disposition. Port only
US-096 hunks, preserving inherited resolver concurrency, transaction/authority
checks, sanitized failure logging and all extra routing/security regressions.
The three previously unmanifested routing dependencies now belong to the
committed base; do not import their older root working copies.

One Peer owns only isolated redirect/resolver/quicksearch/locale fallback and
their routing/form tests; another owns only isolated governance/office validator
and its policy/office/corporate regressions. Lead owns renderer/SEO/navigation/
invalidation, source closure, operational tools and acceptance. No old Peer scope
was restored. Governance's missing candidate Harness binary is not an app
dependency: use operational root Harness. Its initial no-change response was not
accepted as implementation; concrete outcome/prerequisite was reconciled.

Physical dependencies: offline install failed missing cached dnd-kit/core;
frozen-lockfile install then exit0,848packages, no dependency version change.
Fresh isolated renderer/preview/sitemap/cache unit35/35, component16/16 and
catalog/authoring/schedule/SEO regression106/106 across5matchingfiles exit0.
First sandbox Vitest spawn EPERM is retained; approved run passed. Typecheck
exit0 at04:46:16UTC. These are intermediate local checks, not final release proof.
Peer corporate run session67335 exit0/20tests is bounded integration evidence.
New configured policy/office units20/20 and Lead explicit integration run
corporate+foundation31/31,2files,exit0 completed13November. All5 governance
hashes match the handoff; Lead explicitly ACCEPTS that bounded local candidate
and acknowledges scope relinquishment. Full candidate acceptance remains open.
US-096 is not deployed; all7productionACs remain unaccepted, proof0/0/0/0.

New diagnostic focused run16files:356pass/1fail (357total), exit1. The failure
is the strict alias EN-query exclusion test while routing's alias fallback is
not yet ported; do not relax it. Exact diff inspection also found routing's
interim `/tour308` literal-path implementation/tests, a misread shorthand for
`/tour` with HTTP status308. Lead REJECTED that hunk and clarified the exact
story contract before acceptance. Passing tests aligned to the wrong slug are
not AC4 evidence. Await corrected routing snapshot, then rerun all relevant
regressions. No source-only or intermediate run marks an AC complete.

Root original contract remains30/30 hashes unchanged. Isolated sourcebase
ancestor check exit0, lockfile3db2b83b unchanged and node_modules is physical,
not a shared junction. Targeted Lead ESLint exit0, three retained warnings
(office helper any, inherited curation any and preview test unused timeout).
Old disposable PostgreSQL container/listeners are absent now, so previous PG
proof cannot be reused as a running fixture. Recreate only an owned disposable
environment after coordination with the active measurement; no other session
resource is stopped or recycled.

## Production preparation — 11/11/2026

13November12:32ICT follow-up: routing Peer errored `tool_call_timeout` before
handoff. Lead reclaims its isolated scope; no provider switch or retry loop.
Production office script/unit scope remains with its separate active Peer.
Owner12:25ICT checkpoint records performance HOLD/NO_GO and pending rollback;
US-096 must await actual release disposition/handoff, not assume31966 retained.
Scoped Plane preview exit0 (1story,7children), sync exit0 patched8/missing0.
Readback05:32:34UTC confirms WingsGo/E07,7namedchildren, active state/owner/labels,
missingDates0,genericChildren0,missingCount0. Dates remain requirements-authoring
checkpoint11November, not an agreed release deadline. No production AC is closed.

Production execution for US-096 is now authorized, superseding the earlier
local-only boundary. No release gate is waived; story remains in progress,
proof0/0/0/0. Candidate db103f64 still matches30/30 paths; no production mutation,
push or cutover has occurred. Read deployment/performance/cleanup/retention/media
runbooks; preserve unrelated work and all existing production resources.

Read-only VPS evidence at16:06UTC: current release-us094-8054e258, source
8054e258fb9dd622d262c342253457770ee5a864, app34188950 / ops8e081794 bothARM64
with matching revision. App restartCount0. Disk86%, available7,031,107,584B;
only ~1.66GB remains beyond the mandatory5GiB reserve, before peak allocation.
Retention revision45 already contains a validated WIP from another release.
Its owner must resolve that dependency before registering US-096; do not
overwrite its manifest or stop others' diagnostic/preview containers.

Production SHA is not ancestor of localHEAD (exit1); exact source equivalence
and US-only clean candidate are a release prerequisite. Fresh independent Peer
reviews the frozen30-path contract read-only; another Peer owns only the two
source-equivalence artifacts, not application or production changes. Lead keeps
all reclaimed scopes and production inventory/implementation ownership.
Return checkpoint: actual source comparison and WIP disposition, then clean
candidate build/whole-candidate findings, backup/restore/rollback and paired
performance before cutover. These are evidence gaps, not missing deploy consent.

Installed policy readback16:29:40UTC confirms SHA56692f6dc0c6121bb68375b08176a70a3e0f032f3807dff35df313ace224e865,
R4-only owner aa4be70e-preflight, no additional build/cleanup/eviction/automatic
renewal. Expiry23:59ICTNov11 is not its activation cutoff20:29ICT, already passed.
US-096 does not inherit that window or its1GiB peak allocation. Continue local
source isolation; before conflicting VPS operations require the existing owner's
checkpoint/handoff, WIP disposition, a reviewed US-096 slot/policy and capacity
budget, then exclusive shared/deploy.lock throughout the release workflow.

Whole-candidate read-only consultation completed: no new sourceP1/P2/P3 in the
30path snapshot. Lead ACCEPTS the bounded source report, REJECTS release
acceptance pending the gates (audit.md). Actual inventory confirms alias vacancy,
zero productionorphans and active Group/lien-he page186VI address variant beyond
settings; preserve23historicalmentions, no production mutation. New baseline
browser desktop/mobile root/catalog/contact evidence saved, not paired performance.

Source-equivalence Peer completed two scoped artifacts; Lead ACCEPTS negative
provenance/dependency evidence and REJECTS this dirty snapshot as a release bundle.
Base is ancestor of production, not reverse. Three unmanifested route dependencies
belong to preserved earlier work and are not automatically copied or reclaimed.
Lead owns the next isolated8054-descendant/US-only patch decision and new snapshot;
both fresh Peers relinquished their scopes. Their earlier-log references do not
supersede later local332/22/31/build-policy results, nor establish release proof.

Plane scoped preview initially failed querying Harness under sandbox; approved
retry exit0 (oneUS/sevenchildren). Sync exit0 patched8/missing0. Readback initially
failed429 and then correctly rejected a shortened description missing the exact
address. Restore the explicit address, Giới thiệu and deadline limitation in the
US096 manifest note, keeping verifier assertions unchanged; serialize final sync
and fresh readback. Earlier anticipated readback success was not established.
Outputs: us096-implementation-20261111/plane-*-production-prep*.log. Keep in
progress and dates unchanged. Production acceptance remains NO-GO pending owner slot,
closed clean source, DB/content rehearsal and all remaining release/runtime gates.

## Implementation local — 11/11/2026

### Checkpoint mới nhất — contract và preview local

- Candidate `candidate-contract.json`, **30 paths**, SHA256
  `db103f64a31c6683aa824a11caf1a4095a4300d14f89021d0d4a972b055985c6`.
  30 hash hiện tại khớp; không phải clean release bundle, giữ dirty work khác.
- Policy bypass được sửa hẹp, test tái hiện8fail/3pass →11/11pass.
  Human chọn giữ quyền US-090 và cập nhật regression cũ theo quyền tương ứng.
  Lead sở hữu test corporate hiện có: guest VI/EN và editor/site-manager EN
  vẫn bị chặn khi thiếu VI; thêm2 control editor/site-manager VI tự duyệt.
  Không mở quyền policy/legal hoặc giảm tenant/privacy/media coverage.
- Kết quả thật: unit18-file **332/332**, component **22/22**, integration
  corporate20+foundation11 **31/31**, exit0. Typecheck sau test cuối exit0;
  build sau policy code exit0, chỉ test/docs đổi sau đó. Log nằm trong evidence
  folder. Lỗi16/18,17/18 dưới đây là lịch sử đã xử lý, không bị xóa.
- Codex cùng provider/model đã tham vấn thành công exit0. Bounded P2 về
  preview+renderability được Lead REJECT là lỗi workflow hiện hữu sau kiểm tra
  callers: published inventory không truyền cookie, preview caller dùngfalse.
  23/23 caller regression pass; giữ limitation cho tổ hợp API chưa được dùng.
  Toàn bộ kết luận/disposition trong `audit.md`; chưa phải release audit toàn bộ.
- Browser development PG đã đi qua Preview link→POST handoff→alias, hiển thị
  draft title và banner đúng; ảnh desktop/mobile đã xem, mobile không overflow.
  Readback id1/path `/` xác nhận published vẫn cũ, draft mới, không Publish.
  Cold compilation ban đầu bị ECONNRESET/30s; sau warm-up và handoff mới pass.
  Production-mode local503 thiếu origin vẫn fail-closed, không nới allowlist.
- Lead ACCEPT bounded local candidate, chưa ACCEPT cả story/release.
  Harness in_progress/proof0/0/0/0, Plane Đang thực hiện/Pending. Không đặt
  deadline; không push/deploy/publish/ghi CMS production. Còn production
  inventory/orphan versions/alias vacancy/cache/media-locale/ARM64/performance
  và whole-candidate release consultation. Chi tiết mới nhất: `validation.md`.
- Plane preview và sync chỉ US-096 exit0, patched8/missing0;
  `plane-verification-contract.json` readback exit0: đúng WingsGo/E07,
  7children, Đang thực hiện, owner/labels/dates giữ nguyên,
  missingDates0/genericChildren0/missingCount0. Harness đã cập nhật evidence
  candidate db103f64. Không import structure/pages/history hoặc thay story khác.

### Follow-up resolver / PG — lịch sử trước checkpoint contract

- Rerun20:23 ICT: component4-file **22/22 pass**, exit0
  (`component-acceptance-final.log`), supersedes summary21 lịch sử; integration
  **16/18**, exit1, vẫn đúng hai assertions147/646 (`integration-projected.log`).
  Unit297/typecheck/build/PG proof giữ nguyên. Không có thay đổi source sau
  snapshot771c3962; hash27-file đã đối chiếu lại khớp.

- Candidate hiện tại: `candidate-projected.json`, 27 file, SHA256
  `771c39621a3974b7321763b6c25045aaac4c640f3b99efa63e11583f049883ec`.
  Giữ candidate25-file phía dưới như lịch sử, không dùng nó cho code mới.
- Bổ sung mapping CMS source trong snapshot resolver cho fallback/preview/
  renderability sau test tái hiện 5/6 fail. Regression mới **297/297**, 15 file,
  exit0; typecheck và build sau sửa đều exit0. Lead ACCEPT narrow resolver fix,
  giữ transaction/site/preview security. Chưa ACCEPT cả story/release.
- PG riêng `wings-us096-local`, localhost5596, tmpfs, không tải image mới;
  `postgres-proof-verified.log` exit0: 6 decisions, preview exact-ID và nguồn CMS
  readback pass. Browser PG detail desktop/mobile và EN intro→VI giữ query,
  canonical riêng, errors/console rỗng. Fixture tổng hợp không chứng minh
  catalog production/editor/warm-cache. SQLite503 trước đó là lịch sử riêng.
- Plane sync implementation exit0, patched8/missing0; readback
  `plane-verification-readback.json` xác nhận Đang thực hiện, E07/WingsGo,
  owner/labels, 7 task, missingDates0/genericChildren0. Lần readback đầu
  phát hiện mô tả thiếu nhãn Giới thiệu; đã bổ sung note và sync lại, không
  bỏ assertion. Đang sync note bổ sung candidate27/PG sau checkpoint này.
- Harness vẫn in_progress/proof0/0/0/0. Hai governance integration failures,
  consultation429 và các gate production còn mở; không đặt deadline.
- CMS browser PG bổ sung: đăng nhập user fixture, sửa title home nguồn id1,
  autosave draft rồi mở lại giữ title/path `/`. REST readback chứng minh bản
  published vẫn title cũ và draft mới cùng ID; không nhấn Publish. Bằng chứng
  `editor-draft-reopen.png`, `editor-public-draft-readback.json`. Preview GET
  trả503 “Preview destination is not configured for this site”; không bypass
  cấu hình hay gửi handoff ra production. Full preview/editor media/locale
  vẫn còn mở. PG disposable hiện có draft thử nghiệm chưa xuất bản.
- Sync/readback cuối sau checkpoint được lưu ở `plane-sync-final.log` và
  `plane-verification-final.json` trong evidence root. Chỉ coi kết quả cuối
  là pass sau khi command exit0 và đọc output; không suy ra pass từ lượt chạy.
- Runtime local hiện dùng PG fixture: app127.0.0.1:31996, host proxy32097;
  DB container US096 bind127.0.0.1:5596, tmpfs. Không phải production và không
  phải catalog dữ liệu thật. Không dừng container nếu còn cần giữ fixture;
  dừng sẽ mất dữ liệu tmpfs, còn script/evidence trên đĩa vẫn giữ.

- Human đã giao triển khai/kiểm chứng local; không cho push/deploy/publish hoặc
  ghi CMS production. Không đặt deadline. Mốc ngày bên dưới vẫn là ngày soạn yêu cầu.
- Harness intake #187 (implementation), trạng thái `in_progress`, proof
  `0/0/0/0`. Bốn số này không che bằng chứng subset: toàn story chưa nghiệm thu.
- Candidate base `e4e746146deef15f306bbb6ee34dccec420c715c`, 25 file/hash ở
  `us096-implementation-20261111/candidate.json`, SHA256
  `e1116e2cbee13d6bb65576fbb2a40c0a6abbdb7b9b13ddb43ce615d775c39968`.
  Dirty work có trước được giữ nguyên, không coi toàn bộ worktree là US-096.
- Quyết định: CMS `/tour` phục vụ `/`; CMS home cũ phục vụ `/ve-wingsgo`.
  Giữ trang `/gioi-thieu` đã tồn tại; exact `/tour` 308 giữ query, không bắt detail.
  Không tạo bản sao catalog/page hoặc đổi schema. Xem [design.md](design.md).
- Lead đã nhận lại toàn bộ scope khi hai Peer lỗi quota. REJECT candidate địa
  chỉ 5-test đến muộn vì không cùng snapshot. ACCEPT riêng routing slice sau
  đọc exact artifact và regression mới; ownership của test hiện có được ghi
  rõ, không nới routing/security coverage. Cả story vẫn chưa được nghiệm thu.
- Unit mới: `acceptance-unit-readback.log`, 19:09 ICT, exit0, **207/207**, 12 file.
  Component: `component-final.log`, exit0, **21/21**, 3 file. Typecheck exit0;
  build Webpack exit0 (`build-webpack.log`). Lint readback exit0, 2 warning,
  không error. `git diff --check` scope US-096 exit0, chỉ cảnh báo LF/CRLF.
- Integration corporate routes **16 pass/2 fail**, exit1: publication VI và
  policy mutation không reject như kỳ vọng. Không sửa test để làm xanh và
  chưa có baseline đủ chứng minh lỗi có trước. Chi tiết trong [validation.md](validation.md).
- CMS local: 6 site/6 settings; apply đúng 2 trường lúc 17:47 ICT, rollback
  lúc 18:29 ICT, cả hai exit0/readback true. DB disposable hiện về địa chỉ
  old/null. 10 mentions version mồ côi cách ly, không ghi đoán. Inventory
  production 403; không dùng inventory local như bằng chứng production.
- Agent-browser desktop/mobile có ảnh/DOM: catalog root, search Nhật Bản,
  load-more 6→11 thẻ, intro/media/khối động, menu keyboard, logo, back/forward,
  redirect query, canonical/noindex. Group address footer chụp trên surface
  local404, không chứng minh trang home Group hoạt động. Smoke WingsSide mở
  tab trắng/timeout nên chưa đạt. Detail/EN fail-closed503 trên SQLite; cần PG.
- Consultation CLI exit1/429. Không đổi provider hoặc retry vô hạn. Không có
  independent review pass. Production/ARM64/CDN/performance/editor lifecycle
  chưa kiểm. Quyết định: REJECT release acceptance, giữ đang thực hiện.
- Frontier do Lead giữ: triage hai integration failures, fixture PostgreSQL
  cô lập cho detail/EN/editor/cache; consultation khi quota hồi phục. Sau đó
  mới xét nghiệm thu, không tự phát hành. Evidence và reproduction đầy đủ tại
  [validation.md](validation.md).

Các checkpoint phía dưới là lịch sử **lập yêu cầu**, không mô tả trạng thái
implementation hiện tại. Kết quả Plane sau sync implementation ghi riêng ở
checkpoint mới, không thay bằng chứng readback cũ.

## Cập nhật phạm vi địa chỉ — 11/11/2026, 13:57 ICT

- Địa chỉ văn phòng được cập nhật qua CMS cho mọi trang/site đang dùng cùng
  địa chỉ, gồm WingsGroup, WingsGo và các site liên quan. Kiểm kê đủ bản ghi
  site/locale, giữ địa chỉ văn phòng khác; cache và rollback bao phủ toàn bộ
  bản ghi bị đổi. Phần đổi home/Giới thiệu vẫn chỉ áp dụng WingsGo.
- Sửa `overview.md` và riêng `proofStatusNote` của US-096 trong manifest;
  giữ nguyên ID, Epic, owner, ngày, trạng thái và bốn proof bằng 0. Giữ tên
  story hiện có để liên tục tracking; task địa chỉ đã đổi tên theo phạm vi mới.
- Preview giới hạn `PLANE_STORY_IDS=US-096`: exit 0, 1 story/7 task.
- `pnpm run plane:sync:workitems`: exit 0, `patchedCount=8`, `missingCount=0`.
- `verify-plane.mjs` không `--apply`: exit 0; API readback lúc
  `2026-11-11T06:57:06.586Z` xác nhận WGO-102 dưới E07, 7 task, owner/labels/
  trạng thái/ngày giữ nguyên; `missingDates=0`, `genericChildren=0`.
- GET riêng WGO-102 xác nhận mô tả có phạm vi mọi trang/site và bản ghi CMS
  theo site/locale, không còn giới hạn phần footer chỉ tác động WingsGroup.
- Kiểm tra nội dung: đủ 7 AC và không còn giới hạn phạm vi cũ;
  `git diff --check` exit 0 (cảnh báo LF/CRLF của manifest, không có lỗi).
- Plane không hỗ trợ Initiatives; các project archive được bỏ qua theo cơ
  chế hiện có. Không import structure/history/pages hoặc tạo task mới.
- Chỉ cập nhật tài liệu và Plane; không ghi CMS, sửa code ứng dụng, chạy test
  sản phẩm hoặc deploy. Các kết quả bên dưới là checkpoint lập yêu cầu trước
  khi mở rộng phạm vi địa chỉ.

## Kết quả ngày 11/11/2026

- Tạo một US mới, không sửa mã ứng dụng, CMS hoặc phát hành production.
- Nguồn: [overview.md](overview.md), 7 AC và [ảnh đầu vào](footer-before.png).
- Chỉ thêm mapping US-096 trong manifest đang có thay đổi từ các phiên khác;
  giữ nguyên phần dữ liệu hiện có và không chỉnh trạng thái US khác.
- Harness intake **#186**; story `US-096`, `planned`, proof `0/0/0/0`.
- Plane: **WingsGo / WGO-102**, US-096, parent Epic **E07**.
- Story ID: `5488e3b0-e99b-4c02-9146-10440941142a`.
- Project ID: `173b4ca7-5f3f-428f-a414-bcdf87064d22`.
- Owner story và 7 task con: `c0508g`; labels `content`, `feature`.
- Trạng thái story và 7 task con: **Đã lên kế hoạch**.
- Ngày bắt đầu/kết thúc đều **2026-11-11**: mốc lập yêu cầu, không phải
  deadline delivery. Chưa có lịch triển khai được duyệt.

## Lệnh và kết quả thật

Tại repo root:

- `scripts/harness.ps1 query matrix`: exit 0, đọc trạng thái trước khi tạo US.
- `scripts/harness.ps1 intake ... --story US-096`: intake #186.
- `scripts/harness.ps1 story add --id US-096 ...`: tạo story thành công.
- `scripts/harness.ps1 story update --id US-096 --status planned --unit 0 --integration 0 --e2e 0 --platform 0 ...`: thành công.
- Query SQL riêng US-096: `planned`, bốn proof đều `0`, đúng đường dẫn overview.
- Assert packet: đủ 7 AC, mọi tên task con dưới 80 ký tự, SHA256 ảnh copy khớp
  ảnh đính kèm gốc; exit 0.
- `git diff --check -- docs/plane/manifest.json`: exit 0, chỉ có cảnh báo LF/CRLF.

Tại `app/`, dùng `$env:PLANE_STORY_IDS = 'US-096'` để giới hạn story:

- `pnpm run plane:preview`: exit 0; `storyCount: 1`, `childTaskCount: 7`, đúng
  project WingsGo, Epic E07 và trạng thái Đã lên kế hoạch.
- `pnpm run plane:import:history`: tạo story và task con mới; các mục đã xuất
  hiện qua truy vấn API độc lập. Không chạy import toàn bộ lịch sử hoặc Pages.
- `pnpm run plane:sync:workitems`: exit 0;
  **patchedCount = 8, missingCount = 0**.
- `node ../docs/stories/epics/E07-tour-product-platform/US-096-production-footer-and-wingsgo-home/verify-plane.mjs --apply`:
  exit 0; bổ sung owner và labels cho đúng 8 item mới, rồi GET lại để assert.
- Chạy lại `verify-plane.mjs` không có `--apply`: kiểm chứng chỉ đọc, lưu
  [plane-verification.json](plane-verification.json).

Kiểm chứng API xác nhận: duy nhất 1 US-096, 7 task con, đúng parent E07,
đúng owner/labels/trạng thái/ngày, mô tả có địa chỉ và giới hạn ngày.
**missingDates = 0; genericChildren = 0; missingCount = 0**.

## Giới hạn và lỗi công cụ

- Plane plan không hỗ trợ Initiatives và endpoint work item types/custom
  properties. Script tiếp tục đồng bộ Project/Epic/US; parent E07 hiện hữu đã
  được xác minh bằng `external_id`, không giả định đã đọc được type Epic.
- WPLUS/WCARE/WPASS đã archive: importer báo bỏ qua như cơ chế hiện có.
- Công cụ web lỗi endpoint `404 no route for POST /v1/alpha/search`; đây không
  phải bằng chứng website lỗi. Chưa kiểm tra website live.
- Trace đầu dùng outcome `success` bị CHECK constraint từ chối; sửa thành
  giá trị được hỗ trợ `completed`, không sửa DB trực tiếp.
- Chưa chạy test/build ứng dụng, browser QA, kiểm tra performance hoặc deploy:
  lần này chỉ tạo yêu cầu. Toàn bộ proof sản phẩm vẫn bằng 0.
- `/gioi-thieu` và redirect `/tour` là phương án đề xuất, cần kiểm kê route/slug
  và ghi quyết định trước implementation. Không có thay đổi kiến trúc.


