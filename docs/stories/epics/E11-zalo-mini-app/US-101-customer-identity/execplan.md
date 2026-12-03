# US-101 — Exec Plan

## Goal

Là khách, tôi chỉ chia sẻ số điện thoại khi muốn liên hệ/đặt dịch vụ và chỉ có thể xem dữ liệu cá nhân của chính mình.

## Scope

Chỉ hành vi trong `overview.md`. Dùng lại nền Payload-first và nghiệp vụ đã có; không tự tách service, tạo Collection, viết CRM hoặc bổ sung dịch vụ ngoài US này.

Nhiệm vụ hiện tại là **soạn backlog**, không triển khai story. Phụ thuộc kỹ thuật: US-097, US-098. Timeline chưa được duyệt; ngày tracking 14/11/2026 không phải hạn bàn giao.

## Risk Classification

Lane `high-risk`. Các risk flag của initiative: auth, authorization/site/customer, data model, privacy/security, provider, API contract, webview/cross-platform, multi-domain. Cụ thể cần lưu ý: Phone token và phone number không được coi là bằng chứng đủ cho mọi identity/session claim; xác minh app/audience và định danh theo cơ chế Zalo được review trong US-097. Tránh tài khoản CMS cho khách, tránh overrideAccess bỏ ownership. Liên kết tài khoản website nếu có là phạm vi riêng với xác minh rõ ràng, không merge tự động.

Hard gate: không giảm xác thực/validation; không mở rộng quyền; không ghi dữ liệu thật hoặc thu tiền khi thiếu điều kiện.

## Work Phases

1. Đọc US-097 và bằng chứng phụ thuộc; kiểm tra code/callers/tests mới nhất trước sửa, vì backlog không chứng minh code lúc triển khai.
2. Chốt hợp đồng và các AC của `overview.md`; với schema/multisite phải có tham vấn Codex, lưu disposition, giải quyết finding trước code.
3. Chuẩn bị fixture hai khách/hai site và provider sandbox theo `validation.md`; xác định cách quan sát lỗi thật.
4. Triển khai lát cắt nhỏ nhất khi được chọn làm việc; giữ website tương thích, không đụng công việc đang dở khác.
5. Chạy hành trình thật cùng nhánh lỗi, đọc kết quả mới sau từng sửa; ghi môi trường, phiên bản, owner và giới hạn.
6. Review Codex trước đóng/release, cập nhật proof đúng phần thực sự đã kiểm; sync Plane theo skill hiện hành.

## Stop Conditions

- Không có dữ liệu/giấy tờ/provider/quyền cần thiết: ghi blocker cụ thể, không giả định đã có.
- Cần chuyển scope đặt dịch vụ sang tư vấn, tách app/service, đổi schema/kiến trúc hoặc giảm kiểm chứng: xin xác nhận trước.
- Khác biệt pháp nhân/quyền site hoặc xung đột worktree không thể giữ nguyên: dừng phần xung đột.
- Tạo tài khoản, cấu hình credential thật, nộp hồ sơ, mở thanh toán, deploy hoặc publish cần ủy quyền riêng; backlog này không cấp quyền thực hiện.

## Evidence Gate

Mỗi gate ghi requirement → evidence → environment/date → accountable owner → approver → unresolved blocker. Không coi review giấy, syntax, grep hay HTTP 200 là proof workflow. Rollback không được bỏ callback/đối soát/hoàn tiền của giao dịch đã tạo.

