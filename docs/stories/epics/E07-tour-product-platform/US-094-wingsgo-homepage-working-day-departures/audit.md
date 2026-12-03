# US-094 — Audit triển khai candidate 04/11/2026

Base `e4e746146deef15f306bbb6ee34dccec420c715c`, branch `work/us094-implementation-20261104`.
Run: `E:\repo\WingsTravel\us094-implementation-20261104`.
AGY pane `wP:p1` sửa ứng dụng; root sở hữu kiểm thử, tracking và nghiệm thu.
Không push/deploy hoặc ghi production trong đợt này.

## Tham vấn kiến trúc độc lập

| Mức | Finding | Xử lý / bằng chứng |
| --- | --- | --- |
| P2 | Metadata lịch nghỉ có thể công khai qua SiteSettings | Field read chỉ authenticated; policy chỉ dùng server; unit và HTTP anonymous không lộ metadata |
| P2 | Trùng năm hoặc ngày nghỉ ngoài năm gây chọn sai | Parser từ chối; unit xác nhận |
| P3 | JavaScript tự rollover ngày không có thật | Kiểm tra thành phần ngày trước chuyển lịch Việt Nam |
| P3 | Liệt kê lịch không giới hạn phạm vi | Query riêng theo site, public, assignment, horizon năm; count memo theo ngày; kiểm ở WP2 |
| P2 | ACL chỉ map field khai báo bỏ sót Payload-generated createdAt | Khai báo và khóa createdAt; HTTP hostile update bảo toàn ngày tạo |

Nguồn: `planning-review.log`, `editor-access-review.log` trong run. Codex đối chiếu installed Payload3.84.1, chạy hai assert self-check exit0 về field ACL trước hook và generated timestamps. Không coi tham vấn là proof UI.

## Root tìm khi kiểm triển khai

- Thiếu giới hạn đầu vào và nguồn/ngày xác nhận không hợp lệ: hai ca đỏ trước sửa (`domain-review2.log`), đạt sau sửa (`domain-review3.log`).
- ID số11 và chuỗi011 có thể trỏ cùng tour: ca đỏ (`wp1-independent.log`), đã sửa canonical/safe ID, bộ WP1 đạt34/34 (`wp1-independent2.log`).
- Các kiểm thử settings giữ nguyên hook cũ, partial update dùng site cũ, từ chối foreign product/site và ẩn metadata.

## PostgreSQL rehearsal

Container riêng `wings-us094-20261104-pg`, port55594, không dùng CMS production.

- Baseline52 migrations; `payload migrate` thêm duy nhất migration `20261104_120000_homepage_departure_policy`, exit0.
- `payload migrate:down` chỉ bỏ cột mới, còn52 migrations batch1; `payload migrate` thêm lại, cả hai exit0.
- Cấu hình cũ2 rows hash `7ce546b1cd4702e264157fb8c6066b85` giữ nguyên qua down/up; cột mới trở về null2rows.
- Tour3rows hash `1b51880bf52270dcad521a0a49a931a6`; departures5rows hash `51cd159e6530629847bb4c346c421564`, không đổi.
- Down làm mất dữ liệu chính sách trong cột mới theo thiết kế; cần snapshot field trước rollback nội dung/migration.

Logs: `leader/migration-up1.log`, `migration-down.log`, `migration-up2.log` và ba `migration-fingerprint-*.log`.

## Kiểm API thật

`node leader/boundary.mjs` → exit0, `leader/http-boundary2.log` lúc13:00:44Z:

- Editor lưu policy đúng site; native role được owner xác nhận “editor hoặc admin”.
- Gửi sửa site, siteName, hotline, branding, menu, createdAt: giữ nguyên các giá trị cũ.
- Chặn ghi chéo site hai chiều; chặn cấu hình non-WingsGo và ID tour tenant khác.
- Anonymous không đọc metadata; editor không create/delete SiteSettings.

Lần đầu trả423 vì record đang bị phiên manager test khóa; root tiếp quản chính record giả lập bằng UI, chạy lại đạt. Không bỏ qua cơ chế khóa hoặc áp dụng override production.

## Cổng còn phải hoàn thành

WP2 query/homepage integration, browser VI/EN desktop/mobile, lint/typecheck/build và Codex release review. Chưa có kết luận phát hành.

## Review phát hành vòng 1 — 04/11/2026

Codex độc lập: **NOT GO, hai P2, không P1** (`release-review.log`). Root chặn đóng candidate và giao lại đúng pane AGY:

1. Alias ID11.0/11e0/0xB được DB hiểu là11 nhưng parser xem khác, có thể gán sai tuyến. Chỉ chấp nhận positive serial integer hoặc chuỗi thập phân canonical an toàn.
2. confirmedAt thiếu timezone phụ thuộc Windows/VPS; giờ24:00 tự rollover. Yêu cầu ISO datetime có Z/offset và kiểm toàn bộ ngày/giờ/phút/giây; dùng cùng validator lúc lưu và xét xác nhận.

Root thêm10 ca (39 domain tổng); trước sửa6fail/33pass (`leader/release-regressions-before.log`). Chờ kiểm lại sau sửa và Codex vòng2.

## Kiểm browser bổ sung

- `leader/cms-editor-proof.json`: tài khoản editor dùng native JSON editor, đổi14→15 và Save; GET đọc lại15. Các field khác readonly. Không inject state ứng dụng.
- Anonymous homepage VI/EN tại1440 và390: chọndeparture3/tour1/2026-12-02/2345USD vàdeparture4/tour2/2026-11-16/700USD, đúng airline locale; không serialize nguồn/người xác nhận. Không tràn ngang.
- Query bắt đầu loại hết real product vì TourProducts.defaultPopulate không có site/_status: root quan sát API thật và màn hình rỗng, AGY sửa explicit populate trong query riêng; không nới điều kiện an toàn. Đã thêm regression.
- CTA EN mở form giả lập và tự điền đúng tour/ngày. Thiếu wrapper lịch/form lúc đầu gây404 trong fixture; root thêm đúng wrapper/form local, không sửa route ứng dụng.
- Full schedule giữ đợt09/11 với inquirydepartureId1; foreign tour không xuất hiện.
- Thiếu xác nhận lịch và ngưỡng366: không chọn đợt, mỗi tuyến có link lịch đầy đủ. Thêm nghỉ bù09/11 loại tuyến kết hợp vốn đủ đúng7ngày. Tắt nổi bậtdeparture3 chọndeparture2/30Nov. Reset lại đạt. Settings và departure hooks cập nhật sau request, không cache kết quả cũ.
- Logs và ảnh `leader/homepage-*`, `cta-form-en.*`, `full-schedule-near-control.*`. Console mới sau reload chỉ DevTools/HMR, `browser-errors-final.log` rỗng.
- Ba ảnh marketing tĩnh vắng trong fixture local (baseline, không thay code/media). Không coi kiểm fixture là proof nội dung production.

## Regression baseline

Vòng đầu unit160/161, component98/98. Ca catalog tạiwingsGoCatalog.unit.spec.ts:359 cũng đỏ trên main: fixture01Nov đã qua ngày chạy04Nov. Root cố định Date riêng ca đó tại25Oct, có afterEach trả đồng hồ thật; không đổi code catalog. Catalog sau sửa60/60. Bằng chứng `catalog-baseline.log`, `catalog-clock-fix.log`.

Build webpack lần1 exit0 trước hai sửa P2; phải build lại code cuối. Không tính log build cũ thay code mới.

## Release remediation outcome — 04/11/2026

AGY fixed both release P2 findings in the two domain modules. Canonical serial IDs now accept only safe positive integers or canonical decimal strings; aliases11.0/11e0/0xB/011/negative/junk are rejected. Confirmation requires a real ISO datetime with explicit Z/offset;24:00, minute/second60 and timezone-less timestamps are rejected. Ten independent release regressions added; all39 domain tests pass. Full root regression is171 unit +98 component, scoped lint clean, webpack build with TypeScript and postbuild exit0. Existing catalog expiry-dependent fixture clock is frozen only in that test;60 catalog cases pass, no catalog application behavior changed.

Final production-mode local HTTP ACL checks pass, including existing site-manager settings access and editor policy-only updates. Final anonymous browser VI1440/EN390 passes exact IDs/prices/date/airline/CTA, no metadata leakage or overflow. Existing localhost fallback is intentionally disabled in production; synthetic site's primaryDomain changed to us094.localhost for this check, with no app routing changes.

Codex follow-up review session01a1a6d0-584d-7b13-ad4d-73209475331e independently ran109 unit and4 component tests successfully but then hit provider usage limit before returning a verdict. The two original findings are resolved by code and independent root tests; **final Codex release GO remains pending**, so no story closure or deployment is authorized by this evidence. Logs: run/release-review2.log, leader/unit-final.log, component-final.log, build-final.log, postbuild-final.log, http-boundary-final.log, production-mode-*.log/png.

Calendar ownership decision is editor/admin, not a requirement for a new user collection or approval workflow. Real annual holiday source and confirmation remain pending; synthetic test data must never be imported to production.

## Codex resumed release verdict — 04/11/2026 21:31 ICT

Quota restored; resumed the same independent session01a1a6d0-584d-7b13-ad4d-73209475331e against clean candidate4146f8ccc996ee8d9bbde168a2b887663e35e3fe. Final verdict **GO — candidate/local technical readiness**, exit0; **no remaining P1/P2/P3 within remediation scope**. This supersedes the pending-review note above.

- Canonical serial IDs: safe positive integer/canonical decimal only; parser duplicate detection and selector identity share the same helper. Reviewer independently asserted11/"11" duplicate rejection and explicit-route selection.
- Confirmation: explicit timezone and real date/time required; parser and runtime share validation. UTC and Asia/Bangkok assertions both PASS, including aliases, rolled times, invalid offsets, equivalent instants and future confirmation.
- Catalog fixture clock remains scoped to the one Date-sensitive test with cleanup; no application catalog changes.
- Independent reviewer reran109 unit +4 component tests, all exit0; additional timezone assertions exit0. Root broader171 unit/98 component, lint/build/postbuild and browser/HTTP evidence remains applicable: application code unchanged since reviewed commit.

Full transcript `E:/repo/WingsTravel/us094-implementation-20261104/release-review-resumed.log`. No production changes, no new code fixes needed. Remaining operational acceptance is actual annual holiday source/calendar confirmation by editor/admin. ARM64 runtime and production application remain unverified; this verdict does not authorize deployment or claim Full delivery.

## Public-sector calendar confirmation — 04/11/2026

The user confirmed the Vietnam public-sector arrangement. The 2026–2027 source-backed bundle was applied only to the owned local PostgreSQL candidate. Routes, unrelated SiteSettings fields, and the other tenant remained unchanged; a repeat apply returned `noop`. Focused tests passed 58/58, and fresh browser checks passed at Vietnamese desktop1440 and English mobile390 with expected selections, localized CTA paths, no metadata leak, no horizontal overflow, and no console errors. Production CMS, ARM64 runtime, and deployment remain unverified.

## Production authorization and gate — 04/11/2026

User explicitly authorized production deployment and confirmed future holiday announcements are routine maintenance, not a blocker. Independent production review returned NO-GO pending three operational P2 prerequisites: policy/calendar before activation with cache invalidation and semantic VI/EN checks; encrypted production backup with actual restore and previous immutable image verification; exact ARM64 app/ops runtime evidence. One P3 found missing current-year calendars were explained as insufficient lead time after query returned no candidates. The selector now reports calendar-unconfirmed even for empty candidates and uncovered current year; regression assertions added. All prerequisites must be evidenced and independently reviewed before cutover. Transcript: run/leader/release-review-production.log.

### ARM64 preview finding — English factual fallback

Exact ARM64 image957936cb rendered Vietnamese selections176/140/380 correctly against the production restore, but the English section was empty. Root browser assertion failed with actual selected IDs[]; the data has untranslated airline fields and EN locale falls back to itself. This reproduces the same factual fallback concern already handled by the full-schedule implementation. AGY was assigned a bounded change to the US094 query only: strict EN reads, scoped same-departure VI fallback for missing airline/city/title, with no VI marketing or commerce overwrite. Root regression first failed on missing fallbackLocale:false and missing airline fallback. Production remained on2265e13; no cutover or production policy write occurred during this failure. Evidence production/preview-browser.log and production/en-before.log in the US094 run.

AGY implemented the bounded query fix. Root independently verified65/65 focused tests, including published/site/product guards for fallback, preservation of populated English facts/title, and no VI price/featured/marketing overwrite. The earlier image is superseded and must not be deployed; fresh build, native image checks and browser proof are required for the final source SHA. Evidence production/en-after-unit.log.

## Final release resolution — 04/11/2026

Final source8054e258 independently passed the English delta review; no P1/P2/P3. Final build/postbuild/package and native ARM64 app/ops verification passed. Encrypted fresh production backup restored336 tables with representative/draft counts matching; actual restore migration and policy apply/noop/verify/rollback/reapply passed. The operational threeP2 prerequisites are now closed by evidence, not assumptions. The missing-calendar P3 was independently regression-tested and resolved.

Independent final reviewer session01a1a750-98bd-7341-82c3-f82c9678bbbb returned **GO for the stated gated production sequence**, no actionable P1/P2/P3, on8054. Initial review invocation inspected the historical production folder by mistake; it was interrupted and resumed with the explicit absolute production-final directory. Final verdict/transcript: `E:/repo/WingsTravel/us094-implementation-20261104/production-final/release-review-final.log`. The superseded path is not used as release evidence.

All future execution gates listed by the reviewer subsequently passed: fresh52Yes/only intended migration pending; production migration53Yes; policy plan/apply/noop/verify with lock/conflict checks and cache invalidation; actual production-DB preview VI/EN1440/390; SHA-bound GO marker; atomic pinned cutover with health+VI/EN ID/date/price rollback checks; public browser and authenticated CMS tour181/settings16. Native mouse CTA and keyboard prefill both pass. Old957 candidate was never activated and its owned image/restore/preview were removed. Previous2265 app/ops and encrypted backups remain protected.

Current status **Đã bàn giao / Full**; user-approved annual calendar maintenance does not block this release. Known limit: VPS about714MB free/99%, monitor capacity; no unrelated cleanup or broad prune was performed. No full repository suite/physical-device/real-lead rerun. Complete concrete release record: [production-release-20261104.md](production-release-20261104.md).
