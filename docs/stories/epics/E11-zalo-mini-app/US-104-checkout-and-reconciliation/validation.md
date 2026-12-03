# US-104 — Validation

## Current Evidence

Ngày soạn yêu cầu **14/11/2026**; Harness `planned`, proof **unit=0, integration=0, e2e=0, platform=0**. Chưa thực thi chức năng US này. Checkpoint tài liệu/Plane không phải ngày hoàn thành hoặc bằng chứng chạy ứng dụng.

## Proof Strategy

Chỉ hoàn thành khi toàn bộ AC trong `overview.md` có bằng chứng đúng môi trường, nhánh lỗi và review. Không tự tạo lệnh test chưa tồn tại. Với story khảo sát/pháp lý, bằng chứng là artifact + owner/approver xác nhận, không giả lập thành test ứng dụng đã chạy.

## Test Plan

- Unit signature fixtures, state machine, duplicate event, amount/currency mismatch.
- Integration provider sandbox và PostgreSQL crash-between-write, concurrent duplicate, out-of-order, replay, delayed settlement/refund.
- E2E quote đủ điều kiện→Checkout→server verify→khách thấy kết quả; failure/cancel/pending và đối soát sau restart.
- Cùng idempotency key khác payload, timeout sau provider create, crash/retry, hai payment thành công một order; refund vượt số tiền, trùng hoặc pending.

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

Chưa bổ sung hoặc chạy lệnh triển khai US. Khi bắt đầu phải xác định các lệnh hiện có trong app và tên test cụ thể, lưu command + exit code + timestamp sau lần sửa cuối. Mọi lệnh verify bắt buộc phải exit 0 trước kết luận.

## Acceptance Evidence

Mẫu ghi: AC → bước thực hiện → kết quả quan sát → đường dẫn evidence → môi trường/phiên bản/thời gian → người kiểm → người duyệt → phần chưa kiểm. Với thao tác tài khoản/pháp lý/provider cần artifact và người xác nhận thật.

## Review

Review lập kế hoạch chung: `source/strategy/zalo-mini-app-2026-11-14/codex-consultation.md` và `audit-disposition.md`. Đây không thay review schema hay release sau implement. Mọi giới hạn chưa kiểm vẫn mở; không đánh dấu US hoàn tất do sync Plane thành công.

