# Tiếp tục đóng US-056 / US-075 / US-077 / US-086 — 06-11-2026

## Cập nhật cuối ngày 06/11/2026 — chưa cutover

R2 `aa4be70e`, app `09b62938`/ops `b2b9386e`: fresh84 Lighthouse hoàn tất, không network/runtime error; thêm5 cặp tour detail mobile để điều tra CLS, không flag/lỗi. Giữ cả94 raw reports hợp lệ và3 raw reports của batch lỗi ban đầu. Catalog mobile median LCP6225→4570ms/TBT475→300ms; CLS cao ban đầu có ở cả hai image, không tuyên bố đã sửa hoặc đạt budget tuyệt đối. Fresh280 TTFB và hai measurement guard exit0, identity/restart0 ổn định. Exact26 EN redirects và cấu hình compose/rollback parity đạt.

Capture sau backup16:42:59Z exit0:25 images/14 containers giữ nguyên, cache6.186.717.463B<6GiB, free6.558.863.360B; dự phòng peak1GiB còn margin116.412.416B trên floor5GiB. Không plaintext trong đúng bốn file backup. Local retention draft đối soát38 release references/sáu cặp superseded, giữ hot3 cũ/WIP pending-review; live manifest vẫnrev43. Finalizer chưa review được không có trong wrapper vận hành.

Codext hết quota khi review cuối, báo mở lại **00:30 ICT ngày07/11/2026**. Theo AGENTS.md, chưa được triển khai khi thiếu review độc lập hiệu năng/vận hành cuối và proof/manifest hợp lệ dưới lock. Production vẫn `8054e258`; chưa có public postchecks, chưa đóng US nào. Chi tiết mới: `docs/reviews/us-closure-production-20261106.md` và `us-closure-20261106/production-deploy-dc1d6e69/performance-r2-final-review.md`. Không thay đổi11 tour nháp hoặc bật executor CMS.

## Cập nhật deploy — 06/11/2026 22:18 ICT

Production vẫn `8054e258`, chưa cutover. Exact candidate R2 là `aa4be70eb0c8c64e3f24594ac4f11e2cef7e7034`, app `09b62938`/operations `b2b9386e` cùng source/native ARM64. Unit36, component9, TypeScript/build/native runtime/readiness đạt; gói aa4 đầu tiên thiếu libsql do packaging chồng postbuild bị loại, chỉ dùng gói R2 hoàn chỉnh.

Migration clone/live53/53 chỉ đọc và backup mã hóa/restore thật mới14:56Z exit0, giữ6 site/227 trang/150 tour/11 WingSide published+11 draft. Fresh280 alternating TTFB exit0; independent review đóng hai finding truy vấn thừa. Lịch+14,513ms (10/20 cặp chậm hơn), Group+39,424ms (15/20); chi phí guard còn lại không được quy hoàn toàn cho nhiễu hoặc gán số đo SQL cũ.

Fresh84 Lighthouse mẫu đang chạy: batch đầu giữ3 raw reports với baseline network502, không nghiệm thu; batch mới sau đóng browser clone/kiểm8 request song song200. Chưa có whole performance PASS. Exact22 cache cleanup exit0, mọi image và80 cache record trước được bảo vệ. Còn kiểm reserve1GiB/cache6GiB/manifest sau benchmark dưới lock, operational final review, cutover và public postchecks. Cảnh báo86% có remediation có giới hạn; retention completion vẫnOPEN, chưa archive/evict image mới.

CMS R2 cross-zone/mobile preview đạt; unsaved reload/auth retry timeout được giữ làm giới hạn, không tái gán proof lưu/reload806. Các executor66 leaf/7 boolean vẫn production-disabled. Không US nào được đóng. Bằng chứng chi tiết và finding nằm tại `docs/reviews/us-closure-production-20261106.md`; các kết quả lịch sử dưới đây giữ đúng source/môi trường ban đầu.

## Trạng thái và phạm vi

Cả bốn US tiếp tục `in_progress`; chưa xác nhận hoàn tất hoặc triển khai production trong đợt này. Bằng chứng dưới đây là kết quả mới trên môi trường PostgreSQL/Redis riêng và Next production standalone Windows x64. Không dùng kết quả local thay cho nghiệm thu ARM64/CDN/production.

Quyết định đã chốt được giữ nguyên:

- WingSide: giữ 11 tour published / 11 tour draft; 110 bản ghi locale vẫn cần bảo toàn. Phạm vi public là 55 URL tour theo 5 locale; 55 URL của tour nháp phải bị chặn. Không khôi phục xuất bản để đạt bộ đếm cũ.
- WingsGo: 16 đường dẫn EN canonical chưa hoàn chỉnh và 10 alias đã kiểm kê chuyển tạm 307 về VI tương ứng; không tự dịch điều khoản. Sitemap/hreflang/language switcher đồng bộ; preview EN được cấp quyền đúng document vẫn giữ nội dung EN.
- Không hỏi lại quyết định nội dung bốn locale/English đã duyệt. Hash toàn catalog lịch sử chưa giải thích được được giữ làm giới hạn provenance; review mới chỉ ràng buộc 48 leaf chính xác.

## Kết quả mới

| US | Đã làm và đã kiểm | Công việc còn lại trước đóng |
| --- | --- | --- |
| US-056 | Review độc lập chấp nhận đúng 48 leaf sửa nội dung; kiểm toàn bộ 22 tour/110 locale. Rehearsal PostgreSQL thật 15 gate: apply48, reapply0, rollback48, lỗi sau47 UPDATE rollback toàn bộ, stale/site/status/updatedAt/English/stable-ID và xung đột hai connection bị chặn. 11 draft không đổi. | Chốt adapter thực thi có version/hook/cache theo đường production hiện hữu; backup/restore và guarded apply/readback theo quy trình; kiểm 55 public/55 draft và Journeys sau sửa. |
| US-075 | Khóa PostgreSQL dùng chung cho CMS và authoring, bulk membership pinning, delete theo site, revision/selected-departure và committed-result handling. PG33/33 concurrency và6/6 fixture proof. Browser17/17 đạt Save/Preview/publish/gallery/freshness/quyền/responsive và HTTP301 thật. Fixture độc lập: wrapper published nhưng product draft GET/HEAD404 trước HTML; publish/warm rồi revoke vẫn404 không cần invalidation. | Review/release, final ARM64/performance gate và UAT production phù hợp; không thay đổi quyền publish Editor đã được US090 cho phép. |
| US-077 | 23 ca acceptance duy nhất đã đạt qua các lượt cuối:18 UI từ lượt tổng,4 homepage sau sửa fixture ảnh (có1 ca trùng),1 contact,1 API. Bao phủ1440/1024/768/390, keyboard/focus, lịch, PDF tải thật, thiếuPDF, hotline, lead202 lưu đúng site/tour/ngày đi; mismatch400 và legacy202. Homepage test theo đúng policy5 tuyến US094 production, không ép về3 thẻ cũ. | Kiểm lại các bề mặt ảnh sau thay responsive media; release/production QA và cập nhật proof cuối. Không gửi dữ liệu thử tới sales thật. |
| US-086 | EN fallback policy + metadata/sitemap/switcher; sửa nguồn link và projection catalog;18 leaf CMS được rehearsal trên10 bảng PostgreSQL thật: apply18/reapply0/rollback18, SQL-fault rollback và drift guards. Contact/News EN metadata, claim/FAQ có căn cứ, campaign archive và hotline được ràng buộc OLD/NEW. | Hoàn thiện responsive card/mini-card; controlled performance còn mở; content repair execution, crawl đầy đủ, schema/Rich Results và production evidence theo AC. |

### Lệnh và bằng chứng mới

Tất cả đường dẫn dưới đây tính từ repo root, thư mục `us-closure-20261106/`.

- `powershell -File .../build-candidate.ps1` chạy từ **main app/**: `pnpm run build` và postbuild exit0. Log `build-main-resume.log`. Tên script lịch sử không đổi nơi thực thi; candidate junction không được dùng cho Turbopack build.
- `pnpm exec vitest run --config ./vitest.unit.config.mts` với8 file routing/locale/authoring: **185/185, exit0**, `main-integrated-final-unit.log`,07:16:22. Lượt cũ `main-runtime-final-unit.log` có4 expected-Location cũ thất bại được giữ; đã tích hợp đúng test cho URL tuyệt đối và chạy lại.
- `run-us075.ps1 -Mode Browser`: **17/17, exit0**, `us075-browser-fixed.log`; fresh fixture `us075-20261105-13db7d0e` khớp PG6/6 `us075-proof-resume.log`.
- `run-us077.ps1 -Pattern 'TASK02|TASK06|TASK14|TASK13'`:18 pass/3 fail ảnh local còn thiếu. Sau phục hồi đúng ảnh seed, `-Pattern TASK06`: **4/4 exit0**, `us077-homepage-media-fixed.log`. Các test không bị skip hoặc bỏ kiểm naturalWidth.
- `run-us077.ps1 -Pattern 'TASK04 validated' -Contact`: **1/1 exit0**, `us077-contact-mail.log`; `-Pattern 'TASK04 API' -Contact`: **1/1 exit0**, `us077-api-mail.log`. Runtime bật delivery với Mailpit chỉ bind loopback, địa chỉ `.invalid`, không chạy worker gửi ra ngoài. Lượt503 trước đó là cấu hình `LEAD_DELIVERY_REQUIRED=false` chủ động chặn lead; không nới product guard để test qua.
- `node http-boundary-proof.mjs`: **16/16 exit0**, `http-boundary-proof.json` / `http-boundary-proof-final.log`: raw301,307, GET/HEAD, safe query/transport stripping, unknown/spoof tenant và unsigned endpoint. Native node:http được dùng vì fetch không giữ Host override như mong đợi. Lượt alias404 là đúng contract production từ chối local alias; không sửa trust boundary. Riêng fixture PostgreSQL local thêm Go.vn additionalDomain, giữ primary Go.local; `local-domain-fixture-proof.json`.
- Cold CMS login sau restart runtime mới: **200/authenticated,860ms**, `cold-cms-login-final.log`. Pool actual Payload max10 bị chiếm hết: acquire timeout5003ms, release và `payload.find(sites)` phục hồi; `public-route-payload-pool-proof.ts`, implementation report. 5s pool ceiling khác750ms SQL/read budget và1s transport timeout; không nhận là hard deadline toàn handler.
- `us075-draft-boundary-proof.mts`: **4/4 gate exit0**, `us075-draft-boundary-result.md` và machine JSON. Hai200 trước revoke chỉ chứng minh warmed route, không khẳng định cache HIT/CDN coverage.
- `node .../us056-db-rehearsal.cjs`: **15 gate exit0**, `us056-db-result.md` / `us056-db-proof.json`.12 bảng typed,21FK, omittedFKs=[]; mutation chỉ vào schema riêng. Không coi root fixture placeholders là full production clone hoặc localhost writer là production writer.
- `python .../us086-db-rehearse.py`: **exit0**, `us086-db-report.md` / `us086-db-proof.json`.10 bảng typed; FKs/indexes/triggers không được clone, đã ghi rõ. Không có public-table/production write.

## Findings và giới hạn đã đối soát

- Next normalize `Location` tương đối gây HTTP500: đổi URL tuyệt đối từ trusted request URL; browser301 và native307 đã đạt. Next có thể serialize lại Location cùng origin thành path trên wire.
- Global PG acquire200ms gây cold CMS500: thay bằng5s ceiling, giữ750ms read budget. Không dùng Promise.race giả cancellation.
- Encoded EN guard ảnh hưởng tenant khác: scope lại đúng WingsGo, regression test đạt. Encoded tour gate vẫn chặn trước decode/render.
- Concurrency/autosave, bulk late entrant và role-only delete đã sửa và có actual PG proof. P3 còn lại được nêu trong `us075-release-review-final.md`: variants chưa versioned, partial cache refresh warning, site-wide serialization; không tuyên bố đã thêm draft isolation cho variants.
- `routing-runtime-review.md`: không thấy P1/P2 security mới trong delta đã kiểm. Generic marketing redirect compatibility và giới hạn4 source paths cần disposition theo inventory thực tế; không mở global redirect fallback thiếu tenant provenance.
- Post67 hiện có title/body hướng dẫn lựa chọn dịch vụ chung; đoạn pháp lý cũ E14/E15 không còn trong export hiện tại. Không ghi đè bằng đoạn đoán, không bịa người rà soát/phê duyệt pháp lý.
- Lighthouse local đầu tiên có hero fixture404 và script Kaspersky chèn: **không hợp lệ để nghiệm thu budget**. Trace vẫn chỉ ra card tải rawPNG2,545,834B, là lỗi renderer đang sửa. Đã phục hồi asset/derivatives seed từ source repo; một số byte derivative hero khác metadata lịch sử, chỉ là fixture chẩn đoán. Phép đo tiếp theo chặn cùng pattern AV, nêu rõ điều kiện, không thay controlled ARM64 baseline/candidate.

## Gate còn mở

Không có production deploy/push/publish/content write trong đợt này. Chỉ đóng sau khi các AC áp dụng có bằng chứng mới; không hạ ngưỡng LCP/TBT hoặc tự coi HTTP200/code review là nghiệm thu. Performance ARM64 trước/sau, full inventory VI/EN, source/release provenance, backup/restore và production readback vẫn theo runbook hiện hành. Không bịa field CWV/GSC hay tổng phần trăm SEO.

## Followup trong cùng đợt — 07:46 ICT

- Scoped Plane preview4US/19children; sync-workitems patched23/missingCount0. API readback cuối `us-closure-20261106/plane-verification-final.log`: issues=[]; đúng4 project/Epic, đủ dates/owner, không generic child names. Sáu title US075 quá dài sau sync được rút gọn bằng scoped verifier; không đổi AC/dates. Plane plan không hỗ trợ Initiatives; Project/Epic/US vẫn sync bình thường.
- Harness E2E US075/077 cập nhật1 theo bằng chứng mới; cả4US vẫn in_progress. CLI chỉ chấp nhận0/1; lượt thửyes bị từ chối và không ghi dữ liệu.
- Hai lượt build responsive ban đầu thực sự FAIL: generated `Media.sizes?:{}` gây entry type{} rồinever. Sửa kiểm tra entries dạngunknown tại runtime theo pattern ImageMedia thay vì dựa khóa generated type. Bản mới unit75/75, component27/27; build production lại đang chạy. Không nhận hai compiler checks trước đó là production build pass.
- Independent media review xác minh API/public-media từ chối403 với governed asset chưa published: không có anonymous byte disclosure. Finding được sửa từ P1 giả định sang P2 ảnh trỏ tới denied path. Catalog thêm gate dùng existing publication validator trước cả URL-only fallback; tenant media unmanaged giữ public-on-upload. Không đổi global Media/schema/quyền.
- Read-only production version inventory00:37:52Z:8 affected tours có một latest mỗi tour (3published/5draft),6 pages latestpublished, không có relevant active lock ở thời điểm đọc. Metadata không phải full snapshot hoặc bảo đảm lock tương lai.
- Read-only redirect inventory phát hiện24 legacy /tour records;20 targetpublished/4draft. Cả24 thiếu old-slug TourProduct history vì `app/scripts/sync-legacy-tour-slugs.sql`08Oct đã rewrite lịch sử slug/path. Cần finite SQL-backed compatibility map ràng buộc site/product/wrapper và live301/custom/publication; không được tự mở global redirect trust. Source review đã chấp nhận contract failclosed, đang triển khai/test riêng.
- Read-only docker inspect xác minh app production chỉ mount public/media, không mount .next/cache. Chưa coi restart đơn thuần là invalidation; execution plan sẽ gắn fresh immutable release/cache state và site Redis refresh/readback, thay vì thêm endpoint quản trị không cần thiết.
- `node us-closure-20261106/us056-version-map.cjs`:48leaf/8docs offline selector assertions pass, stable-ID reorder/OLD drift/idempotent/inverse/status/English guards. Đây là mapping chuẩn bị, chưa phải Payload version/runtime rehearsal.

## Runtime/version/performance followup — 08:01 ICT

- Main guarded responsive build (`build-main-responsive-guarded.log`) finished TypeScript74s/static generation/postbuild, exit0. Latest running standalone uses that build.
- Affected public UI browser8/8 passed at1440/1024/768/390 (`us077-responsive-guarded.log`). Actual preferred-browser390 screenshot visually checked; hero loaded/eager/high, card currentSrc AVIF and no original Shanghai request in inspected resource entries. `responsive-browser-images.json`, `responsive-home-390.png`/`responsive-home-1256.png`.
- All26 EN policy paths actually307 to their expected VI targets; all26 targets200 with html lang=vi. Both actual sitemaps200, zero advertised fallback EN locations. `us086-locale-inventory.log`/proofJSON exit0. Authorized CMS mint→cross-domain POST303→EN200 browser proof and negative wrongID/site/locale/forged checks passed (`us086-preview-result.md`). Published preview lacked explicit noindex marker in this run; no draft-only/blocked-iframe claim.
- Actual Payload version rehearsal now PASS forUS05648base/11append andUS08618base/12append, zero-write/zero-append reapply, SQL22012 afterbase/duringversion rollback, append-only inverse and retained51→55history. Complete schema-normalized base/latest preservation plus actual draft false/true all-locale reads; owned fixtures cleaned. `us056-version-result.md`, `us086-version-report.md`, machine proofs.
- Independent status-pair finding fixed: all groups' base/latest statuses preflight before SQL; draftbase/latestpublished rejects. Actual negative fixture followed by fullUS056matrix PASS00:58:30Z; fullUS086afterguard PASS00:59:21Z. These helpers remain hard-guarded local-only, without release/operator/backup/restore/editor-document-lock/cache gates; not production writers.
- Local performance before/after3samples: median transfer3,643,942→1,252,046B (-65.64%); LCP7,572.93→7,781.64ms (+2.76%), TBT119→135ms, CLS0. No LCP improvement or ARM64 gate PASS. Full `us-closure-20261106/performance/RESULT.md` retains invalid prior samples with reasons and exact protocol.
- Legacy redirect delta review found3P2 (exact multi-hyphen inbound parsing, published-vs-draft source conflicts, duplicate target paths). Implementation and regression are in progress; earlier36/44unit passes did not cover these cases and do not close them.

## Final integrated local checks — 08:17 ICT

- Final main production build including raw tour fallback guard: pnpm run build, TypeScript and postbuild exit0 (`build-main-raw-guard-final.log`). Current own standalone PID97448 listens3196. Candidate/main routing source and tests8/8 match after newline normalization; initial byte-only comparison differed on CRLF, with no content diff.
- Main routing/locale/authoring9 files233/233 exit0 (`main-integrated-raw-guard-unit.log`), followed by latest actual renderer exclusion11/11 exit0 (`main-raw-render-exclusion-unit.log`). These runs overlap; do not add them as244 unique tests.
- Finite legacy actual PG proof22 mappings:18 redirects/4 draft denied;10 foreign/conflict/duplicate/history/revoke negatives. Default750ms budget, new exclusive database wings_legacy_test_20261106. Original DB and production writes0. Independent verifier exit0; baseline restored and retained. `legacy-pg-report.md` includes independent raw fallback source review. All three original P2 findings and raw unknown-uppercase/double-hyphen bypass addressed; generic unproven records remain denied.
- After final build, native HTTP16/16 exit0 (`http-boundary-raw-guard-final.log`) and dedicated raw slug GET/HEAD12/12 exit0 (`raw-tour-http-final.log`, checked01:12:47Z). No Location, private/no-store404 and empty HEAD. Includes actual inventoried excluded global redirect5/6 spellings. Login in this16-check run is not labeled a new cold-start benchmark despite the historical script label.
- Final all26 EN fallback plus actual rendered hreflang and both sitemap checks exit0 (`us086-locale-raw-guard-final.log`). Actual CMS mint/cross-domain preview9/9 exit0 (`us086-preview-raw-guard-final.log`); no new content writes.
- Actual CMS-versus-repair concurrency PASS01:08:05Z: advisory-lock waiter observed, stale repair rejected after CMS commit, other tenant save1959ms while blocked; timeout5040ms503 removes session/preserves ledger, same request/pool recovery and fresh48base/11append repair succeed. Owned cleanup verified (`us056-version-concurrency-proof.json`).
- Encoding followup did not solve LCP: native explicit gzip HTML40,252B versus browser uncompressed response; one explicit-header Lighthouse sample still7,846.55ms/182,919 document transfer bytes. Cause unproven; no assumption that production shares that behavior, no visual/font rewrite. Full diagnostic in performance/RESULT.md; matched three-run median LCP7,781.64ms remains open.
- Plane scoped sync4US/19children:23 patched, missingCount0. API readback01:14:20Z missingCount0/issues=[], correct project/Epic/dates/status and concise child names. Importer now defines seven concise US075 child titles, avoiding repeated API repair after each sync. Final Harness evidence remains in_progress for all4; no production deploy/content write.

### Exact remaining execution gates

Local verification above is complete for the stated scopes. Story closure is not claimed. Production content executor remains to be implemented/reviewed with explicit operator/release guards, current full base/latest snapshots and document-lock checks, real backup/restore, shared advisory locks, immutable release/cache handling, bounded apply and append-only rollback/readback. Local hard-guarded adapters must not be pointed at production. Then final immutable ARM64 before/after performance gate and actual production route/content/readiness checks must pass under the existing runbooks. Mobile LCP is still an observed local failure; full legal/editorial or field CWV/GSC acceptance is not fabricated.

## Production-based release preparation — November 6, 08:45 ICT

This section supersedes older statements that webpack packaging, full local suites, preview noindex, or a bounded local executor have not been implemented. Production execution and story closure remain unproved.

- Separate checkout `us-closure-20261106/release-candidate` directly inherits verified production revision `8054e258fb9dd622d262c342253457770ee5a864`. Application integration commit `275094934bff1b1689cacf1965962798b0eb5e4c`; subsequent documentation-only correction `88164d50` records lint warnings accurately. Working tree clean; production ancestor check exit0. No push or deploy.
- Physical independent dependencies installed offline with frozen lockfile. `pnpm run build -- --webpack` completed TypeScript/static generation/postbuild, exit0; `build-release-webpack.log`, Build ID `uOY74qOiFxu5S89ZkyrDB`. US094 production calendar/departure policy retained.
- Complete release unit suite: **189 files,1786/1786, exit0**, `release-full-unit-final.log`. Initial three failures were stale EN fixtures/expectations; fixes preserve cursor-reset IDs and verify strict EN publication. Complete component suite: **72 files,541/541, exit0**, `release-full-component.log`; jsdom media/navigation warnings retained. Scoped changed-source/test ESLint exit0 with **0 errors/148 warnings**, not warning-free (`release-scoped-eslint.log`). Generated types restored with the actual local PostgreSQL config after fixture tests; no schema change.
- Fresh standalone now serves the release build on owned localhost3196. Native HTTP16/16 and dedicated raw tour GET/HEAD12/12 pass; all26 EN policy URLs307 to their expected VI200/langvi targets, rendered hreflang and both sitemap checks pass. Logs end `-release-final.log`. These are actual HTTP/render checks, not syntax-only checks.
- Actual assigned-site CMS login, mint and cross-domain preview proof **10/10 exit0** (`us086-preview-release-final.log`, `us086-preview-http-result.json`,01:33:47Z). Authorized EN preview200 includes **X-Robots-Tag:noindex,nofollow and Cache-Control:private,no-store**. Anonymous VI lacks the preview header; wrong-ID/site/locale/forged grants are denied. This supersedes the earlier missing-marker finding. No content writes in this proof.
- `deploy/oracle/package-release.ps1` exit0. Archive40,737,897B/3652entries; SHA256 `397f735098a72158ebf9046d988aed9b44a44896fdd44180881c5422ec6495d2`. Zip integrity and independent extraction pass, Build ID matches, no secrets/database/public-media/nested zip. `package-integrity.json`, `package-extraction.json`, `package-release.log`. This is a Windows standalone package, not an immutable ARM64 image. Local media junctions were attached only after packaging for fixture rendering and are excluded from the archive.
- Bounded content executor now exists and has actual Payload/PostgreSQL rehearsal: **66 base leaves/23 version appends**, injected SQL fault atomic rollback, truthful committed-but-refresh-pending receipt, recovery/reapply0/0, inverse66/23 and full base/latest/history preservation. Actual lock/scheduled-publish/autosave/ambiguous-latest/clock/tamper guards tested. `content-release-report.md`, final machine proof and read-only verifier. It unconditionally rejects production **before connecting**; fake operator receipts cannot enable it. The previous instruction to implement a local executor is superseded, not the production gates.
- Independent `content-release-independent-review.md` accepts the reachable local scope with no blocking P1/P2. Deferred P2: read-only lock/job checks do not exclude a future nonparticipating editor/worker; real external exclusive maintenance remains mandatory. P3 proof hash completeness is being resolved separately. Do not turn production denial into a permission flag or describe the existing receipts as production backup/cache/maintenance proof.

### Remaining authorization and acceptance boundary

No production deploy, publish, content repair, cache purge, worker or sales notification has run. The next server-side work needs authorization under AGENTS.md's prohibition on automatic deployment: isolated ARM64 image/native tests and cloned-data baseline/candidate preview, real encrypted backup/restore, then independent review. Production cutover and bounded content writes require a concrete separately reviewed execution window. No immediate cutover is recommended: Windows mobile LCP remains7,781.64ms and exact-image ARM64 comparisons are absent. Public HTTPS baseline collection is read-only and cannot substitute for the paired ARM64 gate.


## Final projection fix and corrected release build — November 6, 09:05 ICT

- A real local release check exposed a 750 ms boundary failure: the previous identity projection caused Payload to hydrate unrelated nested arrays (170 SQL name references,49 aggregate expressions); PostgreSQL logged statement timeout and one locale request returned503. The fix recursively supplies empty projections for every omitted group/tab, including nested fields; it does not increase the deadline or bypass tenant/snapshot guards.
- Unit proof for nested group/tab arrays: **71/71 exit0** (`us-closure-20261106/projection-unit.log`). Read-only actual PG proof `projection-pg-proof-final.log/json` passed at02:04:10Z: old page identity SQL32977 bytes/49 aggregate expressions; corrected identity SQL196 bytes; ten `/en` resolves returned temporary redirect in24–39 ms; writes0; PG is owned database5592 and transaction read-only. Locale policy now **26/26 pass**, both sitemaps pass; native HTTP boundary **16/16 pass** after corrected build.
- Corrected webpack build uses the read-only verified production public build values (`https://wingsgroup.vn` and the configured public Turnstile site key), not localhost. New Build ID `grhXlHt4FJpQmPB0u2F_y`; source commit `f98fb3f7ee5d0e14e262af377a9839bf95ed60ef`, direct descendant of production8054e258. New package archive is 44,207,262 bytes/3652 entries, SHA256 `5be5a806c8ba29358b56d28cafa4a8e2d62fda9630ed8760883eaa7525b40a93`; listing/prohibited-entry checks pass. ARM64 native execution, immutable image IDs, backup/restore, paired performance and production cutover remain unperformed.
- The public baseline remains read-only:120/120 public GETs returned200 across six routes. WingsGo home median TTFB2577.36ms/p95 2657.69ms. Corrected Lighthouse batch is intentionally paused after11 raw samples while the application build fix was made; no final Lighthouse pass is claimed.
- This finding is resolved locally and must remain in the release review. The fixed build is an improved candidate, not deployment approval or story closure. No production data, cache, DNS, worker, email or content was changed.

## Verified public-environment package — November 6, 10:50 ICT

This section supersedes the preceding package/build identifiers. Inspection found that one direct build invocation omitted the public build environment: generated remote image patterns were empty. The final build uses `build-release.ps1`, which verifies the production image origin in generated configuration before succeeding. Earlier packages are not the final release input.

- Application source: `f98fb3f7ee5d0e14e262af377a9839bf95ed60ef`, descendant of production `8054e258`. `build-release-env-verified-final.log`: webpack, TypeScript and postbuild exit0, final guard `BUILD_PUBLIC_ENV_VERIFIED`. Build ID **`n8f2YRHKn99KLGfW2OwlU`**; generated image origin `https://wingsgroup.vn`.
- `package-release-env-verified-final.log`: exit0. Final archive **44,205,936 bytes / 3649 entries**, SHA256 **`7fb7cf961fbe0214472248791ec7ed44209d53b7b99886ab0b57a250268efd9a`**. `python us-closure-20261106/verify-release-package.py` exit0: CRC, canonical ZIP paths, required runtime files, prohibited-entry checks and actual independent extraction2972 files pass; extracted Build ID matches, compiled lead route contains the configured public Turnstile site key. Evidence: `package-verified-env-final.json/log`. These checks do not execute ARM64 binaries.
- Exact final runtime: native boundary **16/16**, raw tour GET/HEAD **12/12**, EN policy **26/26** with VI200/lang/hreflang and both sitemap checks pass. Logs: `http-boundary-env-verified-final.log`, `raw-tour-http-env-verified-final.log`, `us086-locale-env-verified-final.log`.
- Preview initially failed because the owned HTTPS proxy was stopped (`ECONNREFUSED`). Restarting that proxy, with no application change, produced fresh **10/10 exit0** in `us086-preview-env-verified-retry.log`: actual CMS mint, cross-domain EN preview, private/no-store/noindex and negative authorization cases. The failed run is retained.
- Fresh read-only Payload/PG proof at **03:43:45Z**: **10/10** default750ms resolutions in **23.66–43.47ms**, writes0; old identity query32,977 bytes/1117ms versus corrected196-byte site and521-byte localized-page identity queries. Legitimate localized-title joins are retained; unrelated home arrays are excluded. `projection-pg-labels-final.log`, `projection-pg-proof.json`, raw query evidence. The SQL contains170 repeated array-name references before the fix, not170 distinct arrays. Full1786 unit/541 component suites preceded this two-file delta; the focused71 tests cover the delta.
- Final local content rehearsal and hash-complete verifier pass:66 leaves/23 append-only versions, rollback/recovery/reapply/inverse and guards. `content-release-proof-final.json` SHA256 `707ef5f82d26db5f3b2c864d5c25bb1e5c492162135da61d5b1eb9d51700c38c`; freeze SHA256 `c01523bf0ca8c4519183a13f81e5b61e5a612693f0b337be5d46c9e6ae279201`. Independent local review resolved the proof hash P3; the production-disabled boundary and external exclusive-maintenance P2 remain.
- A fresh independent review of the projection delta and ARM64 preflight plan could not run: `codext` returned usage quota error, exit1 (`projection-preflight-review.log`). Earlier independent review does not cover this delta. No new independent approval, story closure or release GO is claimed.
- Read-only public Lighthouse collection resumes the accepted11 samples and retains the temporal pause plus earlier invalid runs. The120/120 public GET baseline and unchanged production source/image observation are retained; final Lighthouse results are recorded separately when complete.

All four stories remain in progress. No push, deploy, production content/cache/DNS/worker/email mutation has run. Remaining gates include independent review, authorized isolated ARM64/native/backup-restore/paired-performance work, complete SEO crawl/schema acceptance and actual production content/route/authoring/media readback.

## Completed public performance baseline — November 6, 10:58 ICT

- `run-public-lighthouse.ps1 -ResumeBatch 20261106-014248` **exit0**, final analyzer **exit0**: **36/36** accepted reports, twelve route/profile groups with three samples each. Actual configuration validation passes for every report; runtime errors0, warnings0, HTTP400+ network responses0, non200 image responses0. Earlier invalid runs are retained and excluded with protocol reasons.
- All six mobile groups fail median LCP2500ms and TBT200ms. Median LCP: Go home6.41s, Group home5.82s, detail5.46s, departures7.77s, campaign5.38s, catalog8.36s. Five desktop groups (all except catalog) and campaign mobile fail per-run CLS0.1. The complete medians/min/max, resource evidence and raw reports are in `us-closure-20261106/performance/public-baseline/RESULT.md` and `analysis-progress.json`; no budget relaxed or slow sample removed.
- `triage.md` records the worst CLS raw DOM nodes and attributed causes. Shifted Go main/hero alone does not establish a root cause. Do not infer that its large shift is caused by fonts from the separately attributed small navigation font shift. Catalog total transfer14.88MiB mobile/20.66MiB desktop needs exact-image resource investigation; total-byte-weight does not certify the critical-transfer subset.
- The accepted batch spans01:42:54Z–03:54:41Z with a recorded local build pause after11 reports and25 resumed reports afterward. Read-only source/image observation before resume03:43:27Z and after completion03:55:46Z confirms8054e258/image34188950/release-us094/restart0 unchanged. Final load0.26/0.46/0.31 and20,096,966,656B available. This is a real public observational baseline of the existing release, not immutable content throughout the interval or a controlled candidate/ARM64 comparison.
- Scoped Plane preview and workitem sync **exit0**:23 patched, missingCount0. API verification **03:50:19Z exit0**, missingCount0/issues=[]; correct projects/Epics/dates,19 concise children. US086's six children now reflect work underway. Existing plan cannot represent Initiatives; no Initiative linkage claimed.

Performance acceptance remains **FAIL/open**, and all four stories remain open. No production mutation was performed by these measurements.

## Fresh production SEO readback — November 6, 2026

- Reused serial crawler and assert-backed analyzer both **exit0**. Both query-free same-host queues exhausted: **WingsGroup49 URLs (48×200/1×404)** and **WingsGo183 URLs (98×200/85×404)**. Neither500-page cap reached. Compressed HTML, source links, headers, canonical, main text, hreflang and JSON-LD retained in `us-closure-20261106/seo-public-readback/`.
- Group48 sitemap URLs have no detected sitemap/metadata/hreflang/JSON parse findings in this scope. Its only raw404 is Cloudflare's email-protection URL; actual preferred-browser home check decodes `mailto:info@wingsgroup.vn`, no unresolved email elements. Dedicated browser checks of all nine linked email-source pages are retained separately; do not label a Cloudflare raw route alone as a customer failure.
- Go85 raw404s consist of **77 EN paths, seven VI content links and one Cloudflare email route**. Go98 sitemap locations have two canonical-alias findings and four associated absent hreflang return links; three EN campaign pages200 lack H1. JSON-LD parse failures0 on both sites. Exact URLs/referrers and limits are in `seo-public-readback/RESULT.md` and `summary.json`.
- These results are the existing production8054e258, not the candidate or post-repair acceptance. The26 approved page/legacy locale redirects and strict unpublished-tour denial must be rechecked against actual candidate links; do not publish64 English tours or add a global redirect to hide the existing EN404s. Seven VI source links still need approved content repair/readback.
- The crawler discovers833 Go query URLs but does not measure them; query/context-form and interactive coverage is not claimed complete. Schema URL/media availability, visible-content/entity checks and Google validation remain separate gates.
- Actual Google Rich Results Test for Group home failed twice with UI **Something went wrong**, including retry through the displayed TEST URL control. Snapshots retain both outcomes. This yields no Google validation result; it does not prove invalid page schema. No GSC/field metric or external acceptance is fabricated.
- Source checkout rechecked clean atf98fb3f7 with production ancestry exit0 and final archive hash unchanged (`release-source-final.log`). Updated candidate report lives outside the checkout at `release-candidate-final-report.md`. An explicit question awaits authorization only for isolated ARM64 image/native and encrypted backup/owned restore preparation; it grants no web start/cutover/content/cache action. No answer has been inferred.

Final email readback04:14:55Z: **9/9 exact source pages pass**, each has mailto and zero unresolved Cloudflare links/elements. Assert-backed verifier exit0 (`email-browser-verify-final.log`); no email/form sent. The first owned batch blocked on output capture; only inspected own driver76956 stopped, fresh retry completed and owned browser closed. Thus the two raw Cloudflare404s are not counted as broken customer email links on those measured pages; **84 Go content404s remain**. Google Rich Results still yielded no result.

No story is closed by this readback. The actual production failures, failed performance budgets and absent independent final-delta review remain visible.

## Production deployment authorized — 06/11/2026, intake185

User explicitly requested deployment; earlier pending authorization above is superseded. No gate waiver is inferred. Production remains8054e258 until gated cutover.

- Clean candidate `def921a42f2eee665c578046acfdf4acc9313c65`, descendant of production, includes reviewed locale/sitemap/CTA rendering fixes. Main dirty workspace preserved; only scoped fixes copied back.
- Independent reviews found and fixed bounded Page access, snapshot loss and stale Header grants. Final `review-def921-report.md` establishes no concrete remaining P1/P2/P3 in the delta, with independent Header probe; this is not operational approval.
- Actual isolated restored PostgreSQL: one raw Page SQL, exact requested locale without fallback, pool rejection100ms, layout-lock timeout328ms, sessions0/waiters0, reuse passed. Latest78/78 relevant unit,5/5 Header component, tsc0; prior136/18 covers unchanged adjacent files.
- Production build via `pnpm run build --webpack` and postbuild exit0. Default Turbopack cannot traverse local external media junction; no production media/config change made. Final package BuildID `ESY2G7ZdkGftLmVroaWGr`,44,203,788B/3649entries, SHA256 `2678c0c54706c1fcc46fda2a7b551f42ef156bb214ca23be454050c4482286ff`; integrity/extraction/prohibited-path checks pass.
- Encrypted PostgreSQL backup physically restored in separate owned PostgreSQL:6sites/227pages/150tours/54migrations, WingSide11published/11draft unchanged. Key remains protected on VPS, not in logs/Git.
- Exact final native app/operations build underway. Private paired previews use same clone/media, separate Redis namespaces, no SMTP/cron credentials, loopback-only ports. Semantic browser, paired performance, retention and rollback gates remain open.
- No live CMS apply. Frozen66-leaf executor and seven-toggle plan remain production-disabled. Keep11 WingSide drafts. Four US remain open; absolute performance budgets still fail on existing release.

Evidence directory: `us-closure-20261106/production-deploy-dc1d6e69/`. No production success claimed before actual cutover/readback.

## Operations follow-up — 06/11/2026 16:50 ICT

- Final app/ops native ARM64 and Sharp checks passed for exact def921a42 images.
- First84 paired Lighthouse samples complete; analysis INVESTIGATE, not PASS.
  Five-pair reruns retain every sample and the technical NO_NAVSTART failure.
  Completed desktop departures/campaign/catalog rerun groups are within the
  comparison thresholds; remaining groups and280 serial TTFB are pending.
- Independent operations reviews confirmed fixes for every concrete finding in
  cutover/wrapper/measurement/backup logic. Fresh proof self-check12/12 and unsafe
  migration environment guard4/4 pass. Effective compose config equals current
  runtime apart from immutable app image and unused build context.
- Migration source contains53 registered names. The54th restored DB row is the
  exact historic dev/batch-1 marker, ID7, created/updated29June2026. The verifier
  strictly checks that full marker and all53 names; it never changes/removes it.
  Final-image clone/live execution remains pending after performance measurement.
- Clone CMS proxy policy self-check9/9 and unsafe-start refusal pass. Review
  confirmed encoded jobs-path fix; clone editor remains scoped to Go/Group.
- Still no cutover, live CMS/schema/cache mutation, or story closure. The66leaf
  and7toggle production executors remain disabled. Keep11 WingSide tours draft.

Current audit and raw commands: `docs/reviews/us-closure-production-20261106.md`
and `us-closure-20261106/production-deploy-dc1d6e69/`.
