# US-075 — sửa lỗi sau UAT, ngày 04/11/2026

## Phạm vi và nguyên nhân

Candidate riêng `us075-remediation-20261104/candidate`, nhánh `work/us075-remediation-20261104`, base `38c1bd2bc907f63e27aca26024fa82a5be0af949`. AGY hiện hữu `wP:p1` sửa hai component; Codex điều phối, sở hữu regression tests, kiểm browser và tracking. Phiên US-093 được giữ nguyên. Không deploy/push hoặc ghi CMS production trong đợt này.

1. **Site bắt buộc không chọn được:** trạng thái picker chỉ suy từ `user.sites`, trong khi super-admin không cần assignment và API vẫn trả đủ site được đọc. Sửa trạng thái theo kết quả API; vai trò thường dùng giao giữa assignment và site API cho phép đọc. Chờ fetch xong mới prefill; không prefill tour hiện hữu hoặc readOnly. Chọn đúng ID gốc API, giữ kiểu số/chuỗi và phân biệt trạng thái đang tải/lỗi/rỗng. Quyền server không đổi.
2. **Lịch trình không dẫn tới ô lỗi:** tab có badge dính liền chữ, dòng lỗi còn collapsed và focus có thể chạy trước khi input hiển thị. Sửa regex tab; dùng Payload `SET_ROW_COLLAPSED` mở đúng dòng lỗi; ưu tiên lỗi field con; retry có giới hạn đến khi target hiển thị. Ngày đầu document mới tự mở sau hai giai đoạn ADD_ROW (`isLoading=true` rồi server fields), không đảo thao tác thu gọn chủ ý hay mở lại dòng tour cũ.
3. **Không chứng minh mất dữ liệu:** nhập đủ bằng UI, Save Draft rồi reload giữ cả hai ngày. Lỗi được xác nhận là chọn Site và phục hồi validation; không nới required hoặc nhập hộ nội dung production.

Không đổi schema, migration, dependency, API hoặc access policy.

## Kiểm chứng độc lập

Artefact gốc ở `us075-remediation-20261104/leader/`; báo cáo AGY ở `agy/wp1-report.*`, `wp2-report.*`, `wp3-report.*`.

| Kiểm tra | Kết quả / bằng chứng |
| --- | --- |
| Regression trước sửa Site | 4 fail / 7 pass, `site-regression-before.log` |
| Regression trước sửa lịch trình | 4 fail / 1 pass; phát hiện thêm manual collapse, async mount và loading placeholder qua review/browser |
| Ba finding review trước WP3 | 5 fail / 19 pass trong tests mới, `codex-findings-before.log` |
| `pnpm test:component tests/component/tour` | 10 files / 74 tests pass, `component-final-verified.log` |
| `pnpm test:unit tests/unit/tourAuthoring tests/unit/tourProductPreview tests/unit/tourItinerary tests/unit/siteAccess` | 5 files / 25 tests pass, `unit-final-verified.log`; filter siteAccess không khớp file, không tuyên bố kiểm server access mới |
| Browser trên PostgreSQL riêng | 52 migration đã áp dụng; tài khoản synthetic super-admin sites rỗng chọn WingsGo, editor một site thấy cố định, manager hai site chọn được cả hai |
| Browser first row | `itinerary-first-row-final.json/.png`: EN, ngày đầu hiển thị sau tải server; thay thế bằng chứng FAIL cũ `itinerary-first-row-after.json` |
| Browser lỗi ngày 2 | `itinerary-invalid-final.json/.png`: tab lịch trình active, dòng lỗi mở và focus thực tế `field-itineraryDays__1__dayNumber`, target visible |
| Browser Save/reload | `manager-draft-reload-final.json`: tour local #2, site2 WingSide, draft EN, đúng title/summary và hai ngày; tour local #1 WingsGo VI đã kiểm tương tự |
| Browser errors | `browser-errors-final.log` rỗng ở lần thu cuối; dev server có cảnh báo CSP font jsdelivr/translation ở môi trường local, không coi là kiểm mọi console production |

Cơ sở dữ liệu và tài khoản chỉ là fixture local. Seed runtime tạo dữ liệu thành công nhưng process destroy không thoát, root dừng process sở hữu; lệnh seed exit -1, không báo thành gate pass. Lần dev Turbopack đầu lỗi junction ngoài project; dùng dev/build webpack cho candidate có node_modules junction. Lần gọi test bằng mảng PowerShell bị gộp thành một filter nên không tìm file; đã chạy lại bằng filter thư mục, 74 tests thật pass.

## Codex review

- Vòng đầu BLOCKED: prefill trước xác nhận API, ID chuỗi bị Number() làm hỏng, hidden target bị đánh dấu handled. Root bổ sung regression rồi trả đúng AGY sửa.
- Mức P1 của prefill được giới hạn lại: chưa có bằng chứng bypass server; rủi ro đã chứng minh là UI gán site stale. String IDs là hợp đồng type, production hiện dùng numeric.
- Vòng delta `codex-delta-review.log`: **GO cho patch**, không có finding P1/P2/P3 mới trên exact source/tests cung cấp. Review không chạy tools/tests/browser; root thực hiện kiểm độc lập. Không dùng GO để nghiệm thu toàn US.

## Trạng thái và giới hạn

US-075 vẫn **Partial / in_progress / Chờ xác nhận**. AC1/AC4 đã có sửa và proof local; preview/publish, gallery/freshness/mobile, restricted-role production và rollback PostgreSQL toàn luồng vẫn cần UAT production. Không chuyển Full hoặc đóng các task con. US-005/081/088/095 đã được người dùng nghiệm thu, giữ nguyên Full/Hoàn tất, ngày và parent.

Rủi ro baseline production từ UAT trước (hash khác với nội dung nonfixture thay đổi, actor chưa xác định) vẫn riêng biệt; không rollback dữ liệu khách hàng để che khác biệt. Candidate chỉ thay hai component và tests/tracking; khi triển khai cần so lại HEAD production mới nhất, backup và gate ARM64 theo runbook.

## Gate cuối của candidate

- `pnpm exec next build --webpack`: exit **0**, compile/typecheck/static generation hoàn tất; `leader/build-final.log`. Build cảnh báo compile không có chi tiết thêm và Node experimental SQLite, không che hoặc coi là lỗi mới. Không có thay đổi schema từ build.
- `pnpm run postbuild`: exit **0**, chuẩn bị standalone; `leader/postbuild-final.log`. Đây là build Windows x64 để kiểm candidate, chưa phải image Oracle ARM64.
- ESLint toàn bộ hai source và ba test thay đổi: exit **0**, `leader/lint-final-verified.log`. Root đã sửa lint `no-this-alias` trong mock visibility của test rồi chạy lại 9 recovery tests exit0 (`recovery-lint-fix.log`). Không sửa app sau bản review/build.
- Vòng Codex delta exit **0**, GO patch, không finding P1/P2/P3 chưa xử lý. Full US-075 chưa được nghiệm thu.

## Tracking, lưu artefact và khôi phục môi trường kiểm thử

- Harness intake #181; US-075 vẫn `in_progress`, proof unit/integration/platform giữ 1 và e2e 0. Evidence lịch sử được nối lại từ snapshot trước, không thay nghiệm thu toàn US.
- Plane preview tương đương `plane:preview`, sync tương đương `plane:sync:workitems`, chạy qua wrapper chỉ nạp biến Plane từ main `.env` và đọc source/Harness candidate. Exit0; **patchedCount=8, missingCount=0**. Không import thêm task/schema/page.
- API readback `leader/plane-after.json` đối chiếu `plane-before.json`: đủ 5 US được bảo vệ và 30 task con; **0 thiếu ngày, 0 tên generic**, parent/name/owner/start/target không đổi. US075/E07/WingsGo và 7 con giữ Chờ xác nhận; US005/081/088/095 giữ Hoàn tất. Dịch vụ Plane không hỗ trợ Initiatives trên plan hiện tại, không ảnh hưởng liên kết Epic/US; các project đã archive được giữ nguyên.
- Dev server thuộc run đã dừng, không còn listener3195; browser session `us075-repair` đã đóng. Container fixture `wings-us075-remediation-20261104-pg` đã dừng và được giữ để review, khởi động lại bằng `docker start wings-us075-remediation-20261104-pg`. Các container/session/pane khác không đụng tới.
- Candidate/evidence được giữ. `test-run-cleanup.ps1` exit0, 4 resource không còn unresolved. Node_modules junction và `.env` chỉ có cấu hình synthetic local nằm ngoài commit; giữ để có thể tái hiện. AGY hiện hữu idle, không đóng pane người dùng.
- Hai thay đổi main có sẵn (`app/src/payload-types.ts`, snapshot groupDeparturesByMonth) không đưa vào candidate/commit.
