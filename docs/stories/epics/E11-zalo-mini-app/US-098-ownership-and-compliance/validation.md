# US-098 — Validation

## Current Evidence

Ngày soạn yêu cầu **14/11/2026**; Harness `in_progress`, proof **unit=0, integration=0, e2e=0, platform=0**. Đã lập identity register và checklist/điều khoản nháp; chưa nghiệm thu. Checkpoint tài liệu/Plane không phải ngày hoàn thành hoặc bằng chứng chạy ứng dụng.

## Proof Strategy

Chỉ hoàn thành khi toàn bộ AC trong `overview.md` có bằng chứng đúng môi trường, nhánh lỗi và review. Không tự tạo lệnh test chưa tồn tại. Với story khảo sát/pháp lý, bằng chứng là artifact + owner/approver xác nhận, không giả lập thành test ứng dụng đã chạy.

## Test Plan

- Review checklist với đại diện pháp nhân, vận hành OA và phụ trách pháp lý.
- Đối chiếu nguồn Zalo gốc và hồ sơ còn hiệu lực theo dịch vụ đang đăng ký.
- Kiểm tra repo/evidence không chứa khóa, hồ sơ định danh hay dữ liệu cá nhân.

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

Chưa chạy test ứng dụng vì scope hiện tại là hồ sơ tuân thủ. Khi bắt đầu phải xác định các lệnh hiện có trong app và tên test cụ thể, lưu command + exit code + timestamp sau lần sửa cuối. Mọi lệnh verify bắt buộc phải exit 0 trước kết luận.

## Acceptance Evidence

Mẫu ghi: AC → bước thực hiện → kết quả quan sát → đường dẫn evidence → môi trường/phiên bản/thời gian → người kiểm → người duyệt → phần chưa kiểm. Với thao tác tài khoản/pháp lý/provider cần artifact và người xác nhận thật.

## Review

Review lập kế hoạch chung: `source/strategy/zalo-mini-app-2026-11-14/codex-consultation.md` và `audit-disposition.md`. Đây không thay review schema hay release sau implement. Mọi giới hạn chưa kiểm vẫn mở; không đánh dấu US hoàn tất do sync Plane thành công.


## Execution evidence — 14/11/2026

- Source: `source/strategy/zalo-discovery-2026-11-14/compliance.md`; independent review `review.md`, Codex CLI exit 0.
- Pháp nhân/mã 0109983118 khớp public identity repo/website; không thay bản giấy phép. OA 4142059657526524531 được user xác nhận hoạt động/xác thực; chưa kiểm dashboard/admin/linkage. VNPay chỉ là provider được chọn, chưa có bằng chứng merchant.
- Đã lập checklist bàn giao, draft privacy/consent/terms và Checkout memo. Còn pháp lý/owner duyệt, retention, SLA, đầu mối có tên và mã hồ sơ thực. P2 privacy của review vẫn mở; không xuất bản placeholder.
- `node source/strategy/zalo-discovery-2026-11-14/plane-check.mjs --local-test`: exit 0. `PLANE_STORY_IDS=US-097,US-098`: `pnpm run plane:preview` và `pnpm run plane:sync:workitems` exit 0, patchedCount 14, missingCount 0. Readback cuối lưu tại thư mục discovery.
- Tài liệu VNPay sandbox timeout; không suy đoán signature/IPN. Không kiểm tính hiệu lực pháp lý, dashboard OA hoặc sandbox thanh toán. Không tạo tài khoản, nộp hồ sơ, deploy; proof ứng dụng vẫn 0/0/0/0 và story chưa hoàn tất.