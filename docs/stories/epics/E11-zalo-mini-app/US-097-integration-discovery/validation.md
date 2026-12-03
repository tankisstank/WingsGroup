# US-097 — Validation

## Current Evidence

Ngày soạn yêu cầu **14/11/2026**; Harness `in_progress`, proof **unit=0, integration=0, e2e=0, platform=0**. Đã thực hiện khảo sát local và soạn hợp đồng nháp; chưa nghiệm thu. Checkpoint tài liệu/Plane không phải ngày hoàn thành hoặc bằng chứng chạy ứng dụng.

## Proof Strategy

Chỉ hoàn thành khi toàn bộ AC trong `overview.md` có bằng chứng đúng môi trường, nhánh lỗi và review. Không tự tạo lệnh test chưa tồn tại. Với story khảo sát/pháp lý, bằng chứng là artifact + owner/approver xác nhận, không giả lập thành test ứng dụng đã chạy.

## Test Plan

- Đọc schema/API/query, route catalog/lead và triage đang dùng, che dữ liệu cá nhân trong evidence.
- Đối chiếu một tour/lịch/giá cùng nguồn giữa website và dự kiến Mini App; tài liệu nào chưa được chạy thật phải gắn nhãn.
- Reviewer độc lập xác nhận không có thiết kế vượt site/customer và không dùng Redis làm ledger.

| Layer | Expected proof khi triển khai |
| --- | --- |
| Unit | Parser/state/rule liên quan; không test chỉ lặp implementation |
| Integration | Dữ liệu/role/site + provider/DB sandbox phù hợp với scope; rollback fixture an toàn |
| E2E | Hành vi khách/nhân viên từ đầu đến cuối và deny/error/retry khi áp dụng |
| Platform | Webview Zalo iOS/Android thật, không dùng giả lập trình duyệt thay toàn bộ proof |
| Performance | Đo theo ngưỡng Zalo hiện hành và regression website; ghi thiết bị/mạng/version |
| Logs/Audit | Lỗi quan sát được, actor/state đúng, không secret/PII; đối soát/audit theo scope |
| Release | Codex review độc lập, disposition mọi finding, ủy quyền release riêng |

## Fixtures

Tối thiểu theo scope: hai khách A/B, hai site và nhân viên giới hạn site, draft/published tour, lịch/quote hết hạn, giá đổi phiên bản, token từ chối/hết hạn, payment pending/duplicate/out-of-order/refund. Dữ liệu giả trong môi trường riêng; không mượn hồ sơ khách production.

## Commands

Chưa chạy test ứng dụng vì scope hiện tại là discovery. Khi bắt đầu phải xác định các lệnh hiện có trong app và tên test cụ thể, lưu command + exit code + timestamp sau lần sửa cuối. Mọi lệnh verify bắt buộc phải exit 0 trước kết luận.

## Acceptance Evidence

Mẫu ghi: AC → bước thực hiện → kết quả quan sát → đường dẫn evidence → môi trường/phiên bản/thời gian → người kiểm → người duyệt → phần chưa kiểm. Với thao tác tài khoản/pháp lý/provider cần artifact và người xác nhận thật.

## Review

Review lập kế hoạch chung: `source/strategy/zalo-mini-app-2026-11-14/codex-consultation.md` và `audit-disposition.md`. Đây không thay review schema hay release sau implement. Mọi giới hạn chưa kiểm vẫn mở; không đánh dấu US hoàn tất do sync Plane thành công.


## Execution evidence — 14/11/2026

- Source: `source/strategy/zalo-discovery-2026-11-14/discovery.md`, `compliance.md`.
- Independent review: `review.md`, Codex CLI exit 0. Disposition nằm ở cuối hai tài liệu source; P1 sức chứa và P2 hồ sơ pháp lý vẫn mở; yêu cầu tenant/payment đã bổ sung ở mức contract, chưa test runtime.
- AC1: đã khảo sát schema/route local; chưa đối chiếu runtime. AC2: user xác nhận OA/CRM/VNPay; còn owner và bằng chứng merchant. AC3: đã so sánh P1–P4 và có review độc lập. AC4/6: draft contract/role matrix, chưa owner duyệt. AC5: estimate 78–127 ngày công mọi vai trò, chưa duyệt phân bổ/đơn giá/lịch.
- `node source/strategy/zalo-discovery-2026-11-14/plane-check.mjs --local-test`: exit 0; 2 mappings, 12 AC, kiểm scope/source và missing/duplicate guards. Không phải proof ứng dụng.
- `PLANE_STORY_IDS=US-097,US-098`: `pnpm run plane:preview` exit 0; `pnpm run plane:sync:workitems` exit 0, patchedCount 14, missingCount 0. Readback cuối lưu tại thư mục discovery.
- Không chạy unit/integration/E2E/platform cho app; không deploy hoặc nộp hồ sơ. Không đóng story.