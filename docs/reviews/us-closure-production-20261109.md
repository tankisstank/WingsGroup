# R2 production release review — 9 November 2026

Source: `aa4be70eb0c8c64e3f24594ac4f11e2cef7e7034`.
Immutable ARM64 app: `sha256:09b62938aac2b7013d6f36fcab1828172968b14725a90a6bca0531d5fc8bb65e`.
Operations: `sha256:b2b9386ea304bbf12ec3fc97bb37f63e277ad0c469f99fafbd919bedb17dd852`.
Evidence directory: `us-closure-20261106/production-deploy-dc1d6e69/`.

## Actual checkpoint at 16:05 UTC / 23:05 ICT

Production remains release8054, previous2265, original app container/start/restart0.
No activation, WIP publication or replacement of the live preflight proof/policy has occurred.
Four unfinished stories remain open. Keep 11 WingSide tours in draft; do not enable the 66 leaf / 7 boolean CMS executors.

## Independent consultation and concrete dispositions

- `review-release-renewal-20261109.log`: actual independent Codext consultation completed. Retain all image/container protections, unchanged 6GiB cache/1GiB peak/5GiB floor, no further builds or evictions. Conditional renewal shortened to **22:00 UTC November9 / 05:00 ICT November10**, with matching timezone-aware deadlines on six exceptions and WIP. The new policy remains staged pending final release disposition and guarded installation.
- `review-release-delta-20261109b.log`: actual independent Codext audit exit0. Its baseline attribution, older-clone content coverage and stale-preproof findings are addressed below; actual final preproof verification and WIP publication remain execution prerequisites.
- `review-content-disposition-20261109b.log`: an additional Codext invocation stopped with quota error, actual exit1. Its partial analysis is not approval.
- A separate native Codex auditor is checking the bounded current evidence and new validation modules. Its final verdict is pending at this checkpoint.

### Public baseline attribution

Original morning Nov9 baseline: 42 LH / 140 GET, 492 retained artifact hashes. Its missing concurrent guard remains explicit; endpoint comparison cannot prove continuous config, database, readiness or media stability.

Actual data changed later: published WingsGo page396 / tour192, slug `giac-mo-mua-dong-tho-nhi-ky-tk`; catalog46→47 journeys/20→21 tours, and departures baseline95 / older candidate clone93 / live99. Catalog artwork changed Merlion Park→BTS. `content-delta-20261109b.json`, `public-edge-comparison-20261109b.json` and `media-delta-20261109b.json` record this scope. Home and EN public edge visible main/images/scripts match the retained baseline; group/detail remain equivalent and campaign uses the previously retained whitespace variant. ctime is metadata change time, not creation proof.

Only the two affected routes were refreshed:

- Lighthouse cohort **d**: 12 reports, actual collector exit0, no runtime/network errors; full raw intervals 15:29:00–15:33:45Z. Durable guard d completed 15:28:46–15:45:55Z, exit0, 33 resource samples, maximum gap33s, fixed identities/restart0.
- TTFB cohort **f**: 40 GET plus2 fingerprints, all200, actual collector exit0; collection 15:51:18–15:54:01Z. Strict PowerShell native error preference enabled. Durable guard e completed 15:46:28–15:54:31Z, exit0,16 samples, maximum gap33s, fixed identities/restart0.
- `python -B E:/repo/WingsTravel-us093/us-closure-20261109/public-baseline-review/verify-public-delta-20261109b.py public-before-delta-20261109d public-before-delta-20261109f 20261109d 20261109e`: actual exit0,12LH/42transfers/147raw hashes/zero violations. Frozen report SHA `1559e43b3e3e0f2ca01c954138f9a5a9f7714207ade6c4da39b5b195a6adbf86`.
- `python -B .../bind-public-baseline-20261109b.py`: actual exit0, original and new raw hashes verified. Logical current baseline42LH/140GET = retained30LH/100GET for five routes plus fresh12LH/40GET for two. All superseded raw data remains retained. Final explicit rejection-context addition gives baseline SHA `7fc56d7d39f84a7ec16ee6dbafc77872a9ea9d538400e7a5adbe43c3d48dfe02`,651 artifacts.

Rejected attempts remain preserved: b Lighthouse interstitial error; c SSH monitoring interruption and incorrect collector expected-count20; d TTFB has40x200/exit0 but operator stopped its guard early; e TTFB failed curl56/HTTP000/catalog15 with missing body and exit1. These are not selected or called PASS. No TLS bypass, CDN purge or cachebuster was introduced. Separate guard windows are not described as one continuous run. Guards check identities/resources/disk, not continuous wholeDB/config/content stability.

### Backup, migrations, content and rollback

- Fresh encrypted backup at14:36:35Z; actual isolated restore command exit0 at14:36:47Z. Source/restored identities match:6sites/228pages/150tours/11published11draft WingSide/54migration rows. Encrypted archive5,688,909B, SHA `40e5701d741d0cfec57abe60dfc2ce8811ce9d9cc23a7a4afbf86ef361153785`. Archive and matching sidecar copied offVPS; actual checksum comparison passes. No new key custody action is claimed.
- Independently reviewed cleanup dropped only this task's isolated `wingstravel_restore_aa4be70e_20261109b` after restore/custody completion, no FORCE/session termination. Actual exit0,92,930,048B reclaimed. Protected databases, media, images and services unchanged; readiness ready. Encrypted backup and restore proof remain intact.
- Fresh final migration inspection actual exit0:53/53 required applied, pending0/writes0; exact historical development row retained. Older clone227/live228 is disclosed, not migration parity failure.
- Fresh `verify-active.py` candidate3208 and baseline3000 each actual exit0 at14:50Z. Existing private26 redirect and CMS simulator evidence retained with limits: R2 persisted CMS save was not tested; earlier reload CLI timeout and eventual unsaved discard remain explicit.
- New tour browser baseline on current8054 at15:56Z: actual title/H1/canonical, main image loaded, six departure IDs429–434 and CTA URLs observed. Desktop1350x900 screenshot retained; browser errors empty. Some gallery images remain lazy, not declared fully tested.
- Candidate's older clone does not contain page396. Postactivation must immediately verify the new tour/detail/assets/catalog inclusion/all six departure links and CTA target prefilling using the live database; confirmed regression triggers existing bounded rollback. No form submission/live CMS writes.
- Source/native/private relative performance approvals remain scoped to immutable images and their measured limits. No new absolute SLO, field INP or US086 budget acceptance is implied. Rollback retains exact8054/2265 and all images; no deliberate production rollback/recreate drill claimed.

### Retention publication and execution gates

Fresh inventory14:52Z:25images/14containers/cache6,186,717,463B; free6,523,490,304B minus1GiB peak leaves5,449,748,480B, margin81,039,360B above5GiB floor. Fresh under-lock checks remain mandatory; the snapshot cannot authorize later disk drift.

WIP P2 fixes: timezone-aware absolute deadline equality for all7 records, owner equality, renewed expiry recheck after durable intent, drift rejection and directory-sync recovery. Windows11tests and actual Linux11tests each exit0. Linux fixture publications are not live registration. Frozen WIP b SHA `60839084e6dfbf926f713e35001a4a6ed7dc79aa53ca954184858789f682cce7` matches remote installed copy.

Live manifest remains raw rev43/SHA `08668dfff2197e8ccde566e8c86ab6fca05bb41b369163a441ef8b3c9ff46406`, WIP null. New draft44 and policy22Z are staged. Preflight still must bind actual9 gates plus7 installed operation files, public protocol and complete baseline, then pass the existing verifier. WIP publication must be expected43SHA under shared lock with fresh invariants/reserve/26env parity/deadline>12600seconds, atomic/fsync/receipt/readback.

Only reviewed retained-release wrapper and hash-bound cutover may activate. Run durable log/exit capture so SSH interruption cannot kill observation. Acceptance requires actual42publicLH/140GET/26redirects, semantic browser/live readiness, independent delta disposition, exact activation/container/start/protocol/baseline bindings, `CUTOVER_ACCEPTED` and wrapper exit0. `CUTOVER_READY_MONITORING` alone is not success. Existing bounded rollback applies to confirmed regressions/errors. After accepted deployment, manually reconcile hot3R2/8054/2265, protected931/nonrollback exception, WIP null/all25 retained/automatic traversal false; retention completion remains OPEN.

## Validation modules

`analyze-public-post-20261109b.py --self-test`: actual exit0 after trust-check fixes, arithmetic20median/nearest-rank p95/incomplete rejection. Missing-baseline CLI fixture actual exit1/INVALID at16:03:55Z. The analyzer validates raw complete HTML/wire metrics/exact sample sets/config/errors/timestamps and retains flags for independent disposition; it cannot produce deployment approval. Actual postactivation data is not collected yet.

## Actual production attempt and verified rollback — 2026-11-09 16:18Z

- Independent native review completed: Conditional GO; installer P1/P2 resolved with explicit guards, full pointer/manifest checks and normal/optimized negative tests. Full consultation is archived in `docs/reviews/us-closure-independent-release-20261109b.md`.
- Final nine-gate preflight SHA256 `1a6b589b6a147003f0dab3e67219c3cc18fe7218f2f801b2a8dbb3aa2454d268`; actual `verify-cutover-proof.py ... pre` exit0 (`PROOF_BINDING_PASS pre`). Reviewed policy and proof installation both exit0, preserving predecessors.
- Actual WIP publication exit0 at16:14:38Z: revision44, manifest SHA256 `7dc5817e12a4997202929523ecfbc1bce0c75cdf48eab5f144cd9968bde1b17f`; durable receipt separately binds unchanged preflight SHA. This is metadata publication, not deployment success.
- Current production catalog pagination exposed the new Turkey tour, its loaded image and correct detail link; click reached the expected canonical detail. Fresh JSON/screenshot evidence retained.
- Reviewed wrapper launched16:15:24Z; candidate container started16:15:35Z. Immediate semantic verification failed with HTTP503 for `/tour/ha-noi-seoul-nami-everland-thu-vien-sach-hai-tao-7c`; no postactivation PASS was published.
- Automatic rollback completed `ROLLBACK_VERIFIED 2026-11-09T16:15:58Z`. Wrapper actual exit1. Baseline semantic readback passed all six VI routes, EN homepage200 and unpublished EN tour404. Readiness database/Redis up and lead delivery configured.
- At16:18:11Z production is image8054 `sha256:341889507ecf5a9107989a2e043ab0d3bf0c8476a8325ab5796d9a438df91002`, container `98c121d648f2c42d4a0e6c4e8ed2c686b5f5b62d59874e6a978cd0e4b7e45e29`, running/restart0. Current8054 and previous2265 restored. Candidate activation/log evidence retained, no marker removal or blind retry.
- Deployment is FAILED/ROLLED BACK, all affected story statuses remain open. Public post42LH/140GET was not started because immediate origin semantic gate failed.
- Investigation: proxy returns fail-closed503 on resolver failure; transport budget1000ms and signed endpoint initialization/read budget750ms are observed source facts. Cold initialization/budget exhaustion is a hypothesis, not a proven root cause. Candidate container was replaced by automatic rollback before its app logs were saved. AGY is running isolated diagnostic tests; a scoped clone reproduction/log capture is under independent review. Do not weaken routing authorization or budgets to bypass the failure.

### Isolated cold-clone diagnostic — 2026-11-09 16:29Z

`env -u PYTHONOPTIMIZE python3 -B reproduce-cold-clone-20261109b.py` completed actual exit0 on the VPS. Exact owned R2 clone was restarted under the shared lock with its isolated database temporarily set read-only; a new connection verified the setting. Durable sanitized logs started before requests. Readiness/home/group and all five Seoul tour requests returned200 after the expected initial listener connection-reset while starting. DML counters remained exactly `167641|1553|31`; original database settings were restored and the clone restarted to release read-only sessions. Production container/pointers remained unchanged. Clone startup identity is now superseded; the historical measurement guard identity must not be reused as a fresh precheck.

This did not reproduce the production503. It does not rule out load, live-data, or startup interactions. The next diagnostic is an independently reviewed restore of the existing encrypted228-page backup into a new isolated DB with a non-superuser SELECT-only app role, media read-only, no external network and no production activation.

At23:36:09 ICT, parent independently ran `pnpm test:unit tests/unit/publicTourRoutingEndpoint.unit.spec.ts tests/unit/publicTourRoutingResolver.unit.spec.ts` from `app/`: actual exit0, 2 files/84 tests passed, duration2.04s. These mocked unit checks establish resolver/endpoint behavior; they do not establish the cause of the production503.

Plane preview/sync completed exit0, patched7, missingCount0. `node --env-file=app/.env us-remaining-20261105/verify-plane.mjs` completed exit0 at16:19:41Z: missingCount0/issues[], correct project/Epic mappings for all4 US and19 children. No US was closed.

### Fresh restored-snapshot diagnostic D — 2026-11-09 16:47Z

Actual detached command: `env -u PYTHONOPTIMIZE python3 -B reproduce-fresh-snapshot-20261109d.py`; durable subprocess exit0. The pinned app/operations images restored the existing Nov9 encrypted backup into a new isolated database (6 sites/228 pages/150 tours). A SELECT-only non-superuser role, read-only database, internal network, inspected DNS, read-only media and 1GiB app cap were verified. SMTP was disabled; readiness was degraded with database/Redis up, so this is not production readiness parity.

Production-order GETs ran inside the exact owned app container: readiness, WingsGo home, group home, Seoul3/3 and Turkey3/3 returned200 after initial listener startup refusal. These are failure-reproduction samples, not semantic E2E or release acceptance. The host-published3210 probe remained refused (errno111); earlier C never reached tours and is inconclusive. D therefore used the internal listener127.0.0.1:3000 and recorded that scope explicitly.

DML counters stayed `166655|2094|1`. Both owned transient containers, database OID97214, diagnostic role and private env file were removed. Cleanup completed16:47:00Z; free space6,522,036,224B; production and paired clone identities unchanged. Parent independently checked downloaded transcript, durable exit0, exact sample counts and cleanup records; `fresh-diagnostic-summary-20261109d.json` binds the three raw artifacts. Transcript SHA256 `fe2694c7146f300d0a99627d533fd0abc16295981761bf792751ad209717762f`.

The503 remains unreproduced and root cause unconfirmed. The clone signing secret differs from production, and isolated DB/Redis have no live load/connection-pool parity. Production Postgres logs16:15:20–16:16:00Z contain no ERROR/FATAL/WARNING lines; this negative observation does not exclude database or transport failure. No resolver budgets, production source/config, or frozen release artifacts were changed. No additional build, production retry, or story closure was performed. Independent failure review remains NO-GO for another activation pending diagnosis and reviewed evidence retention before rollback.

### Exact readiness/order diagnostic E — 2026-11-10 00:06 ICT

Independent E source audit: conditional GO for isolated diagnostic only, archived in `docs/reviews/us-closure-failure-isolated-review-20261110.md` (SHA256 `0e6c43bc6d70a70f5516e7cb4a8fff81e51b24072ebef8848437784a7c0257df`). Production identity checks were strengthened to compare Id/Image/StartedAt/RestartCount. Frozen activation scripts and historical review hashes remain unchanged.

A material D gap was SMTP configuration: Payload configuration awaits Nodemailer transport verification; D disabled this entire path. E mounted a loopback-only SMTP stub in the owned app container using dummy credentials and invalid diagnostic Turnstile keys. It accepts EHLO/AUTH verification and refuses all MAIL/RCPT/DATA delivery commands. There was no production SMTP probe or message sent.

Actual detached command `env -u PYTHONOPTIMIZE python3 -B reproduce-fresh-snapshot-20261109e.py` exited0. Readiness was exactly ready/database up/Redis up/leadDelivery configured. The exact installed verifier order ran without deliberate inter-route sleeps: six VI routes passed main/H1/content-marker/canonical/no-published-EN checks; EN homepage307 and unpublished EN tour404 passed. New Turkey detail then passed the same semantic checks. SMTP AUTH marker was observed, with no transport verification error or delivery attempt. These GETs used per-request Docker exec, whose overhead differs from direct production verification.

Restored counts6/228/150 and DML unchanged; protected app log SHA256 `eb9b5c7eb8e86bda4197eaa33c6309bb597c26625063e5e3a53e8e34ce6c790b` was retained before cleanup. Exact owned app/restore containers, DB OID107133, role and env were removed; cleanup00:06:11 ICT, free6,521,425,920B, production unchanged. Downloaded durable exit/log/transcript were independently checked and bound by `fresh-diagnostic-summary-20261109e.json`. Transcript SHA256 `1f2aee374d921bd8002cd83146c80ff7a4f4bdb26a8ca3138f649f482d915696`.

The503 is still not reproduced. SMTP startup timing is a hypothesis, not a proven historical cause. Stub SMTP, copied clone signing secret, isolated DB/Redis, absent live contention and1GiB memory cap prevent a production-parity conclusion. Production remains NO-GO for another activation until an independent new-release disposition; this is neither production acceptance nor story closure.

At00:09:49 ICT, fresh baseline semantic readback exited0 and passed six VI routes/EN home200/unpublished EN tour404. Production remains8054, container98c121d6, original StartedAt16:15:41Z/restart0, current8054/previous2265. Several visible-main hashes differ from the Nov9 preflight after calendar rollover; do not reuse an old performance baseline as unchanged-content proof for a later activation. The retention policy deadline remains05:00 ICT November10 (22:00 UTC November9); no automatic renewal was made.


### Instrumented R3 preparation — 2026-11-10 01:18 ICT

Production remains the verified rollback release8054 (current8054/previous2265); R3 has not activated. New root `release-aa4be70e-r3-instrumented-20261110` reuses the immutable aa4be70e app09b629/OPSb2b938 pair with no build or production content write.

Fresh single-cohort baseline completed42 Lighthouse reports,140 GET samples and7 fingerprints. Both collectors and continuous identity/resource guard exited0. Independent raw validation checked493 hashed artifacts, complete guarded request intervals, raw arithmetic/config/HTML and all three protected application identities. Baseline `public-baseline-complete-bound-20261110.json` SHA256 `3c1b6180ae9787367f96c3026ba3345dc771b9845013128e94782509ea4eb933`; it is neither absolute SLO nor field INP acceptance.

Fresh pinned-OPS backup/restore exited0 at00:52:09 ICT; source/restored6sites/228pages/150tours/11 WingSide published/11draft/54migration rows matched. Eight custody files were hash-verified off VPS; encrypted backup SHA256 `f4c63140bcacf733fb903016a2508552a94416e2c01e0b80787f1a6a6c556834`. Exact own scratch DB OID117249, exited backup container5807be and clone env were removed after independent cleanup review; other resources/pointers remained unchanged and readiness ready. Fresh inventory has39release records/25images/14containers, cache6,186,717,463B and projected reserve margin70,303,744B after1GiB peak.

Actual fresh migration inspection passed53/53 on live and clone with pending0/writes0. Fresh candidate/baseline origin semantic checks passed; private clone227pages differs from live228, so postactivation Turkey/catalog/departure checks remain required. Actual readonly R3 compose parity passed26 environment variables, pinned image, loopback3000 port and media mount.

Independent audit found assertion optimization bypass and missing transport/durable proof handling; both verifiers now use explicit exceptions and exact8script binding. Actual Linux verifier regression passed5 checks; failed-candidate capture16/16 and rollback-capture6/6 passed including hung descendant termination, fsync failure and rollback continuation. Latest R3 WIP suite passed26/26 on Linux. The revision44 manifest is still installed; final independent WIP/release audit and under-lock publication remain prerequisites. Approved remediation remains22:00Z November9 (05:00ICT November10), with >12600seconds required at publication and cutover; no self-renewal, eviction or archive-completion claim. All four stories remain open.

### R3 activation window missed — 2026-11-10 02:07 ICT

Actual read-only production check at 2026-11-09T19:07:26.840903Z exited 0. Evidence: `us-closure-20261106/production-deploy-dc1d6e69/production-hold-r3-20261110.json`. Current remains release-us094-8054e258, previous release-2265e13, exact rollback container98c121d6 running with restartCount0 and unchanged StartedAt. Readiness is ready: database/Redis up, leadDelivery configured. Free disk6,511,128,576 bytes. Manifest remains revision44/SHA2567dc5817e12a4997202929523ecfbc1bce0c75cdf48eab5f144cd9968bde1b17f. All five R3 registration/attempt/activation/acceptance markers are absent; no deployment or WIP publication occurred.

The approved expiry remains 2026-11-09T22:00:00Z (05:00 ICT November10). Remaining10,353 seconds is below the mandatory >12,600 seconds reserve; activation cutoff01:30 ICT has passed. Do not promote draft gates to PASS, register revision45, activate R3, or self-renew policy. A newly approved release window and fresh required prechecks are prerequisites for another attempt.

Independent sequence disposition accepts the non-circular order (verified immutable preproof, separate WIP receipt, guarded wrapper), but does not approve activation. The independent WIP closure review is missing: the assigned audit agent ended with usage-limit error before producing its final verdict. Earlier findings have implementation/test evidence (Linux26/26 plus actual compose parity); these do not replace independent GO. Preserve frozen reports and draft proof files. Remaining work: independent WIP closure, approved window/policy, final nine-gate preproof verification, atomic WIP publication, guarded activation, then fresh public post42 Lighthouse/140 GET/redirect/browser acceptance. US-056/075/077/086 remain open; historical 503 cause remains unconfirmed.

Plane hold-status sync completed: `PLANE_STORY_IDS=US-086 pnpm run plane:preview` and `pnpm run plane:sync:workitems` both exited0; patched7/missingCount0. `node --env-file=app/.env us-remaining-20261105/verify-plane.mjs` exited0 and verified all four US/Epic mappings. Logs: `plane-preview-r3-hold-20261110.log`, `plane-sync-r3-hold-20261110.log`, `plane-verify-r3-hold-20261110.log` in the evidence root. Post analyzer self-test exited0 (`SELF_TEST_PASS arithmetic20median/nearestp95/incomplete-and-path-rejected`); this is not a postproduction acceptance run. Plane plan does not support Initiatives; existing Project/Epic/US synchronization succeeded.

### R3 actual activation failed; listener defect reproduced — 2026-11-10

The independently reviewed renewal was installed, final preproof verified PASS, and atomic WIP registration completed at revision45 (manifest SHA25622b9ac02dd8e719862ea5a06e80a03a3bb82d18138c076bdfca348e31a9d39c8). These supersede the earlier revision44/no-attempt status only as operational history; they do not prove release acceptance.

One guarded R3 activation recreated candidate5811b8c63938. Readiness and two homepage checks passed, but Seoul returned503 at06:35:40 ICT, request9aee3a2d-41af-406b-9e2b-aa10a6564e14. Diagnostic capture completed successfully before removal (613-byte untruncated log; restart0/OOMfalse). Automated rollback was verified at06:35:58 ICT. Actual command log, receipt and three captured artifacts are retained under `us-closure-20261106/production-deploy-dc1d6e69/r3-failure-20261110/`. No activation/postacceptance proof was produced. Preserve the R3 attempt marker and never retry this release.

Fresh read-only production check at07:43:48 ICT confirmed current8054/previous2265, production container77b105cda922 running/restart0/OOMfalse, database/Redis up and leadDelivery configured. Protected candidate59df15c59635, baselineaebda1b49428, restore3eb0cfcfaa8f and Redisb2c1a99e565c remain running.

The prior26-variable parity check omitted HOSTNAME. Production's standalone server binds its Docker hostname: container-local127.0.0.1 health/live fails ECONNREFUSED, while hostname access returns200. Candidate clone explicitly sets HOSTNAME=0.0.0.0 and localhost works. At08:01:26 ICT, two temporary containers using the exact09b629 immutable image reproduced failure without the override and success with it; combined assertion exited0 with EXACT_IMAGE_LISTENER_REPRO_PASS. No production credentials, mounts, host ports or content writes were used. This proves a listener configuration defect consistent with R3's immediate503. The bare proxy catch discarded the historical exception, so its precise cause is not retrospectively observable.

The proposed correction adds only HOSTNAME:0.0.0.0 to source compose and a separate R4 preparation directory `us-closure-20261110/listener-fix-r4/`; host publishing remains127.0.0.1:3000:3000. Independent Codex review and a fail-closed listener/parity guard are in progress. R3 frozen artifacts are unchanged. R4 requires its own identity, binding, WIP transaction and fresh applicable gates; no inherited R3 PASS counts as R4 acceptance. Policy expires14:00 ICT, with strict activation cutoff before10:30 ICT on10November2026; no automatic renewal. US-056/075/077/086 remain open; CMS executors remain disabled and business draft/locale decisions unchanged.

### R4 renewal and remaining blockers — 2026-11-10 13:50 ICT

Owner explicitly approved expiry 2026-11-10T11:00:00Z (18:00 ICT); strict >12600-second reserve requires activation before 14:30 ICT. Approved local policy SHA25640a9606dc1685d1e29ad8bd2119f5cd8e84d7c4e2f816d353452663905fc935a is not installed; no automatic further renewal or cleanup is authorized.

Independent review confirmed the two operations P2 fixes: final disk/inode/peak sample after slow checks, final clock check, and rejection of inherited Compose interpolation variables/COMPOSE overrides. Actual ARM64 command `python3 -B /home/ubuntu/wings-travel/r4-listener-tests-20261110/test-r4-listener-gates.py -v` exited0, 16/16 PASS, including real Bash failure/rollback sandbox cases. Log: us-closure-20261110/listener-fix-r4/r4-operations-tests-arm64-final.log.

Actual ARM64 WIP suite exited0, 54/54 PASS, but independent fault injection still reproduced two P2 failures in normal/recovery publication: capacity or deadline can change during the final idle scan. AGY is fixing both with final disk and clock checks and regression cases; 54 passing tests do not establish WIP GO. Review: us-closure-20261110/listener-fix-r4/r4-final-code-cleanup-review.md.

Fresh read-only production check 2026-11-10T06:50:11Z: current release-us094-8054e258, readiness ready/database+Redis up/lead delivery configured, manifest revision45 SHA25622b9ac02dd8e719862ea5a06e80a03a3bb82d18138c076bdfca348e31a9d39c8, R4 activation-attempt absent. Available6391242752B is51208192B below mandatory6442450944B floor+peak reserve. No production switch, WIP publication or cleanup occurred.

Concrete cleanup proposal is pending separate owner approval: exactly two owned R2 input archives,105162747B nominal total, off-VPS hashes/integrity verified. Preserve all release directories, evidence/config/markers, images/containers/volumes and rollback targets. Proposal us-closure-20261110/listener-fix-r4/r2-input-archives-cleanup-proposal.json; policy/runbook prohibit further cleanup without separate approval and reviewed amendment. Reclaimed capacity is not guaranteed and does not establish backup/restore headroom. R4 backup/restore/migration/baseline applicability, complete preproof and final independent GO remain outstanding. US-056/075/077/086 remain open; 11 WingSide tours stay draft and incomplete WingsGo EN keeps VI fallback.

### R4 WIP findings resolved — 2026-11-10 14:17 ICT

AGY final transaction SHA2568e5ae8c66938c8ace4fc35822d2db4a1b5fa047d7a9fc46dbb617dd2391db1c5 and test SHA2565ec23dff6692e93c508e143374d90be7bd995c3541f1fa708f0766a75efd8717 add final fresh disk/full peak/inode checks and real clock after the last history scan in both normal and recovery paths. Actual parent-run ARM64 `python3 -B /home/ubuntu/wings-travel/r4-listener-tests-20261110/test-register-wip-r4-20261110.py -v` exited0:58/58 PASS, including4 final-idle disk/time regressions. Log r4-wip-tests-arm64-final58.log in the R4 evidence directory.

Independent Codex targeted re-review exited0, confirmed exact hashes,58 tests and5 additional disk-boundary checks, and granted code conditionalGO with no remaining reproducible finding in that scope. Review us-closure-20261110/listener-fix-r4/r4-wip-final58-review.md. This supersedes the two WIP P2 implementation blockers above, not the activation NO-GO: capacity remains short, separate cleanup approval is pending, full R4 preproof/backup-restore/migration/baseline applicability and release GO are missing. No production cleanup, WIP publication or activation occurred; all4US remain open.

### Sufficient archive cleanup completed — 2026-11-10 16:36 ICT

The owner explicitly authorized cleanup (“hãy dọn đủ để deploy”). Reviewed cleanup-only plan5367f269 permits14 exact owned input archives in7 Nov6 preflight releases, nominal732481698B. All files had off-VPS custody, matching SHA256 and archive integrity verification. Independent Codex found a parent-path replacement race; pinned directory descriptors and relative unlink resolved it. Final independent reviews grant cleanup GO only. Real ARM64 suite34/34 and final dry-run passed against exact executor SHA256aedfb2bbf96b2f302776df5abf4c55667a80e8b8c6c0714f431628ecc7f68584 before mutation.

Actual `python3 -B /home/ubuntu/wings-travel/cleanup-archives-r4-20261110/cleanup-owned-archives.py --execute` exited0 at16:19:14 ICT, durable complete receipt PASS. Removed exactly14 archives; actual available gain732344320B. Free7108427776B exceeds floor5GiB plus peak1GiB by665976832B and also meets the extra512MiB buffer target. No images, build cache, containers, volumes, database, media, extracted source, config, historical proofs or rollback targets were deleted.

Fresh postcheck exited0 at16:36:09 ICT:14 archive paths absent,14 per-file completion receipts, all protected invariants identical to before and completion snapshots. Current8054/previous2265, manifest revision45/SHA25622b9ac02dd8e719862ea5a06e80a03a3bb82d18138c076bdfca348e31a9d39c8,25images/14containers unchanged. Readiness ready/database+Redis up/leadDelivery configured;9,350 media files and8 sampled hashes unchanged (not full-media integrity). Fresh free7108022272B/free inodes5011983.

This resolves the capacity blocker for the reviewed1GiB peak; it is not activation or story acceptance. R4 WIP remains unpublished and activation unrun. Expiry18:00 ICT November10 remains unchanged, requiring activation strictly before14:30 ICT; a newly approved expiry is required before activation. Full fresh R4 backup-restore/migration/baseline applicability, nine-gate preproof and independent release GO remain outstanding. All4US remain open;11 WingSide tours remain draft, incomplete WingsGo EN keeps the approved VI fallback. No new browser/E2E/performance acceptance was run for this archive-only cleanup.

Evidence: us-closure-20261110/listener-fix-r4/{archive-cleanup-tests-arm64.log,archive-cleanup-final-dry-run.log,archive-cleanup-final-review.md,archive-cleanup-race-fix-review.md,archive-cleanup-execution.log,archive-cleanup-intent.json,archive-cleanup-complete.json,archive-cleanup-postcheck.json}. All one-shot cleanup intents remain preserved; never retry the cleanup blindly.

### Superseding checkpoint — 2026-11-11 04:03 ICT

Owner-approved expiry is now23:59 ICT Nov11 (16:59Z), installed through the
independently reviewed renewal installer after21/21 actual ARM64 tests.
Activation must be strictly before20:29 ICT. WIP60/60 and operations16/16 ARM64
tests passed. Actual encrypted backup/isolated restore and read-only clone/live
migration checks passed; new native ARM64 Sharp/Next/libsql execution exited0.
Fresh source ancestry/cleanliness/file/review hash checks passed. No source suite
rerun is claimed. A local pending-review WIP draft passed the actual validator
in memory; production manifest45 and current8054/previous2265 remain unchanged.

The first Nov11 public applicability envelope was rejected for a bad timestamp
and status/title-only comparison claiming content equivalence. AGY is correcting
its owned module. Historical paired runtime start times changed; fresh paired
280serial GETs then84LH collection began04:00:30 ICT under deploy.lock, using
existing read-only clones and the same pinned conditions. Results are in
us-closure-20261110/listener-fix-r4/paired-nov11/; collection is still running,
not an accepted performance gate. Independent policy delta/final release review,
preproof, WIP registration, activation and actual public/browser acceptance are
still pending. US-056/075/077/086 remain open; no production CMS/schema writes.
Full commands, evidence and limits: us-closure-20261110/listener-fix-r4/checkpoint-20261111.md.

### Superseding release decision — 2026-11-11 11:51 ICT

R4 remains NO-GO. Fresh paired280GET/84LH, follow-up30LH and corrected-proxy10LH
completed with raw evidence retained. The corrected proxy cancels upstream work
on client close; its five alternating detail mobile pairs still regress:
LCP2997.123→3810.554ms and TBT335→437.5ms. Collector and guard exit0, no upstream
timeouts. Earlier cohorts are retained without claiming identical proxy behavior.
No performance exception, WIP publication, R4 attempt or activation is approved
by these measurements. Expiry23:59 ICT/cutoff strictlybefore20:29 ICT unchanged.

An isolated aa4be70e checkout adds only diagnostic component coverage: existing
plus new HeaderNav10/10 and tsc noEmit exit0. Unrelated head mutations cause zero
extra commits; grant revocation/recovery, stale route and WingSide checks pass.
Two real browser traces have empty console/errors and guard0, but V8 negative
intervals reject sampled CPU attribution. Independent analyzer5/5 unit tests and
a negative-interval rejection self-check pass. Two instrumented LH navigations
retain DevTools/trace/Lantern data; they are diagnostic, not a replacement gate.
Source root cause and performance correction remain unresolved.

The encrypted5688906B backup plus298B manifest now have verified off-VPS custody
matching fresh remote and manifest hashes. No encryption key/clone.env/plaintext
was copied; the existing real restore proof is preserved, no second restore.
The full independent audit remains incomplete: its earlier CLI exit0 produced
only notes_mode=on, which is not GO. Public baselineb stays HOLD. No public
postactivation/E2E acceptance or new production source/CMS/schema change.

Current8054/previous2265/manifest45 and all fourUS stay unchanged/open. Preserve
11WingSide drafts/55sitemap URLs, approved incomplete EN→VI fallback,64EN tour
drafts and disabled CMS66leaf/7boolean executors. Full actual commands and
limitations: us-closure-20261111/tour-performance/REPORT.md; custody receipt:
us-closure-20261110/listener-fix-r4/backup-custody-nov11/custody-verified.json.

### Bounded diagnostic review disposition — 2026-11-11 14:20 ICT

Independent Codex CLI completed exit0 with a usable diagnostic review at
us-closure-20261111/tour-performance/independent-diagnostic-review.md. This is
not the full predeployment audit. P1 actual corrected five-pair regression stays
open/blocking. P2 hook totals202/15 were corrected to196/9 dehydrated plus6/6
populated; these do not measure actual function executions or render CPU cost.
P2 streaming/preload experiments are accepted as insufficient evidence for a fix.
No speculative Header, image preload or framework dependency change was made.

Valid direct-only CPU run3/run5 does not establish an app source cause; run5
windows differ. Negative intervals invalidate run2 weighted timings; incomplete
run1/run4 retained. CPU analyzer independent8/8 tests, hook and buffering checks
exit0. Exact offline Lighthouse13.5.0 reproduction and in-memory interventions
explain one saved pair's simulated difference; graph-ablation script URLs also
exist on baseline page. This is no source correction, rerun gate or performance
exception. A separate bounded review of these new offline scripts is pending.

Fresh locked readback07:02:25.169212Z confirms actual ready/database+Redis up,
current8054/previous2265/manifest45 exact hash and all three relevant identities/
starttimes/running/restart0/OOMfalse unchanged. No production change or activation.
Policy23:59 ICT Nov11, strict cutoff20:29 ICT and prohibition on automatic renewal
remain unchanged. US-056/075/077/086 stay open; full release audit and all remaining
release/acceptance gates still required. Detailed raw paths/commands/limitations:
us-closure-20261111/tour-performance/REPORT.md, latest14:18 checkpoint.

### Superseding review state — 2026-11-11 17:59 ICT

Release NO-GO retained. Additional bounded independent proxy review completed
with P1 insufficient release evidence, P2 reset origin unresolved, P3 stale pending
status now corrected. It supports agent:false only in private measurement proxy
after actual open-downstream reused-socket ECONNRESET; no application fix or
permission to replace the old failed gate. New five no-pool detail pairs improve
but are diagnostic only. Fullscope280GET/all200+6LH then warmup30s timeout is
incomplete and all retained, no favorable subset. Local lifecycle60requests/
40cancels/0socket leak exit0; independent test agent failed429. No timeout increase.

One new fullscope280GET/140LH rerun started17:56 ICT with connection-phase logs
and failure-time direct probe; still pending. A full independent Codex release
audit of app diff, operations, WIP and runtime-evidence gaps is running; no verdict
yet, no full-audit completion claim. Locked17:49 ICT readback ready/current8054/
previous2265/manifest45/exact hashes and three container identities/restart0/
OOMfalse unchanged. Fixed expiry23:59 ICT/strict activation cutoff20:29 ICT,
no automatic renewal. FourUS open; no new source/CMS/build/cleanup/WIP/activation.
Findings/evidence/commands: us-closure-20261111/tour-performance/REPORT.md.

### Superseding release audit — 2026-11-11 19:17 ICT

Independent full CLI audit completed with substantive RELEASE NO-GO / changes
required verdict, in us-closure-20261111/tour-performance/full-release-review-nov11.log.
New source findings: P2 authoring beforeOperation reads/locks before authority;
P2 inherited unscoped TourCurations delete; P3 resolver sanitized cause logging.
P1 performance and P2 public baseline applicability remain open, alongside fresh
backup/content/migration/proof binding and activation-bound acceptance. No finding
closed from documentation alone. Corrections/tests are isolated in review-fixes,
not the immutable R4 image; additional builds remain prohibited by current policy.

Full-no-pool-phases collectors280GET/140LH exit0, runner1: guard inherited1800s
limit and expired11:26:29Z. Cohort INVALID in full,1278files bound, no favorable
subset; public barrier closed. Fresh19:05:10 ICT locked readback ready/current8054/
previous2265/manifest45/exact hashes/three identities/restart0/OOMfalse unchanged.
Policy unchanged56692f6d, expiry23:59/activation strictlybefore20:29/no automatic
renewal. No release/CMS/build/cleanup/WIP mutation or story closure. Exact current
fix/test limitations and commands: us-closure-20261111/tour-performance/REPORT.md.

### Activation reserve cutoff passed — 2026-11-11 20:30:13 ICT

Production-state-readback-203013.json actual13:30:13.207807Z confirms reserve
12526.792193s, activationReserveWindowOpen=false. Window CLOSED; no activation
or self-renewal. Policy remains56692f6d, expiry23:59ICT distinct from cutoff.
Actual ready/current8054/previous2265/manifest45 and3container identities/images/
starttimes/restart0/OOMfalse unchanged. Source-only fixes have targeted independent
P2re-review/26tests, not release clearance. R4 immutable image lacks fixes and
current policy prohibits builds; full performance/public,PGproof and remaining
release/acceptance gates open. FourUS remain open, business/dates unchanged.
Current source/test caveats and raw commands: tour-performance/REPORT.md.

### Final local verification follow-up — 2026-11-11 22:07 ICT

Actual minimal-Payload/Postgres shared-hook proof is now recorded with parent
exit0/logreview-fixes/authoring-pg-proof-2202.log:403denial withoutforeignlockwait,
bulkassignedonly,ownwriteradvisorywait68ms thencommit,teardown0fixture/0transaction.
Firstparentrunhungafterassertionsandwasstopped/exit-1; retained, nofullPASSclaim.
TestCLIcleanup/exit correctedandrerun0. Focused52+182tests andtsc-final2204exit0,
boundedindependentP2/P3source re-reviews complete. Thisisnotfullapp/curationruntime/
E2E/performanceacceptance. R4image lacks fixes; currentpolicyprohibitsnewbuild.

Freshlocked220618at15:06:18.953907Z ready/current8054/previous2265/manifest45+
exacthashes/threeidentities/restart0/OOMfalseunchanged. Activationwindowclosed,
reserve6761s,policy56692f6d/expiry23:59unchanged/norenewal. Performance/public/
freshness/appacceptance stillopen. FourUS open; noCMS/VPScleanup/build/WIP/activate.
Fullfindings/disposition: docs/reviews/us086-r4-source-fixes-disposition-20261111.md.

## Follow-up policy/pool DB — 2026-11-12 01:00 ICT

FourUS056/075/077/086 stay open; RELEASE NO-GO. Explicit owner two-day policy
renewal installed/reviewed, hash38fb24d1 expiry23:59ICT13/11, strict activation
before20:29ICT13/11/no auto renewal; R4only/No additional builds/no eviction kept.
New source31966fe3 clean/scoped,327unit+12mocked integration/tsc0 and source review
cleared. Bounded actual minimal-schema resolver/Postgres pool r3 exit0,96pairs/
192calls at1/4/8,0errors; saturated2lookups reject756ms,2awaited actual rollback
completions then checkedOutbaseline1/recovery/clean teardown. Review1P2 proof gap
fixed and independently re-reviewed RESOLVED; no fullapp/production throughput GO.
Latest locked actual17:56:37.284389Z ready/current8054/previous2265/manifest45/
policy38fb24d1/inventory exact unchanged. Additional2image scope proposal pending
explicit approval; no build/WIP/CMS/VPScleanup/deploy/closure. Native/new image/
full matched performance/public/freshness/E2E acceptance still absent. Commands,
findings/disposition/hashes/raw logs: docs/reviews/us086-pool-deployment-20261112.md
and us-closure-20261112/pool-deployment/REPORT.md.
