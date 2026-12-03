# Disposition tham vấn lập kế hoạch E11

Ngày: 14/11/2026. Nguồn: `codex-consultation.md`, review độc lập qua `codext exec`; CLI exit 0. Mức P1/P2/P3 trong review là mức rủi ro, khác tên bốn phương án kiến trúc.

Runtime phiên cha không cung cấp `spawn_agent`; dùng Codex CLI riêng để review độc lập theo Consultation Gate. Không giao quyền sửa app, tài khoản hay release; reviewer chỉ đọc hai tài liệu chỉ định. Phụ lục này giải quyết **thiếu sót trong kế hoạch**, không tuyên bố rủi ro triển khai đã được khắc phục bằng code.

## Kết luận kiến trúc

Ưu tiên phương án **adapter kênh Zalo quanh shared Payload queries/operations**. Không gọi nguyên API website khi chưa kiểm tra host/site/anti-abuse/projection; không tách service booking hoặc app theo brand trước discovery. Đây là baseline khảo sát US-097, không quyết định schema hay cổng thanh toán.

## Findings và xử lý

| Finding | Cập nhật nghiệm thu | Trạng thái lập backlog |
| --- | --- | --- |
| P1: isolation chưa đủ hợp đồng thực thi | US-097 AC6 mapping app/channel/site/brand/pháp nhân/customer/staff; US-100 AC6 cache partition/private response/elevated queries; US-101 AC4 negative ownership; US-102 AC3 triage; US-103/104 bind owner/site/quote/order | Đã đưa vào AC và test plan; triển khai chưa kiểm |
| P1: xác nhận nhân viên không giữ inventory | US-103 AC6 nguồn tồn chỗ và cơ chế bảo vệ sức chứa; nếu không giữ được phải công khai điều kiện xác nhận, ngoại lệ/hoàn; test hai khách + website/Mini App đồng thời | Đã đưa vào AC; cơ chế thật chờ discovery/owner nghiệp vụ |
| P1: payment attempt/refund chưa đủ | US-104 merchant/environment/order/amount/currency, idempotency key khác payload, nhiều attempt/order, refund idempotent có quyền và không vượt tiền hợp lệ; test timeout/crash/retry/late/duplicate/out-of-order | Đã đưa vào AC và test plan; chưa tích hợp provider |
| P2: vòng đời session | US-101 storage SDK, app restart/renew/logout/revoke, audience/app sai, không merge customer theo phone | Đã đưa vào AC/test plan; cơ chế SDK hiện hành chờ verify |
| P2: privacy liên thương hiệu | US-098 consent dịch vụ/marketing tách riêng, version/withdrawal/retention/ngoại lệ chứng từ; US-102 staff-only notes; US-105 giới hạn referral theo pháp nhân/role | Đã đưa vào AC; pháp lý và vận hành chưa ký xác nhận |
| P2: evidence owner/authority/rollback | Mọi execplan có requirement→evidence→environment/date→owner→approver→blocker; US-106 AC6 tiếp tục callback/đối soát/refund khi dừng thu mới | Đã đưa vào gate, không tự ủy quyền tài khoản/publish/deploy |
| P3: mapping/tracking và WingSide | E11 core, US-097..106 ổn định, planned/proof0; checkpoint 14/11 không phải deadline; US-098 xác nhận dịch vụ/pháp nhân, không lấy phân loại nội địa trong research làm chuẩn | Đã cập nhật yêu cầu; readback Plane được ghi ở tracking report |

Các finding lập kế hoạch được tiếp nhận thành tiêu chí bắt buộc, không waived và không hạ mức. Gate schema/release vẫn mở tới lần làm tương ứng; không đóng US triển khai trong lần tạo backlog.

## Evidence checklist dùng cho bước sau

| Gate | Evidence cần thu | Accountable owner / approver | Hiện trạng |
| --- | --- | --- | --- |
| G0 tích hợp | Nguồn thật, contract/mapping, state machine, phương án và estimate | Tech lead / chủ sản phẩm; danh tính cụ thể chốt tại 097 | Chưa thực hiện khảo sát đầy đủ |
| G1 doanh nghiệp | Pháp nhân, dịch vụ, thương hiệu, OA/permission, Checkout, privacy | Đại diện doanh nghiệp + pháp lý / người có thẩm quyền | Chưa xác nhận hồ sơ/tài khoản |
| G2 giao dịch | Ownership/site negative cases, cache, inventory/quote concurrency | Tech lead + vận hành tour / chủ sản phẩm | Chưa triển khai |
| G3 thu tiền | Sandbox, callback, attempt/refund, restart/recovery, reconciliation | Tích hợp thanh toán + kế toán / người duyệt mở thu | Chưa chọn provider/chưa thử |
| G4 release | Thiết bị thật, performance, regression, Codex review, runbook, ủy quyền | QA + vận hành / chủ sản phẩm/người ủy quyền release | Chưa phát triển/nộp duyệt |

Owner `c0508g` trên Plane chỉ là owner tracking mặc định, không thay các vai trò phê duyệt chưa được doanh nghiệp chỉ định.
