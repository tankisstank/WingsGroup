# US-107 — Kế hoạch thực hiện

## Goal

Cung cấp kết luận có thể truy vết cho các luồng thu thập email đang công khai
trên WingsGroup và WingsGo production. Hiện tại chỉ tạo và đăng ký US.

## Scope

Trong phạm vi: kiểm kê entry point, lập checklist, kiểm validation/consent,
đối chiếu lưu lead và thư thực nhận, UX, cô lập site, báo cáo finding.

Ngoài phạm vi: code tính năng, đổi schema/cấu hình email, chạy UAT ngay trong
tác vụ tạo US, deploy/push, gửi marketing hoặc xử lý dữ liệu khách thật.

## Risk Classification

- Lane: `high-risk` cho công việc kiểm thử được mô tả, không phải code change.
- Flags: audit/privacy, external email delivery, multi-domain, weak proof.
- Hard gates: PII, quyền đọc lead/inbox và gửi email ra hệ thống thật.
- Không đề xuất kiến trúc/schema mới; chưa đóng story hay phát hành, nên chưa
  kích hoạt consultation gate cho architecture/release. Trước khi đóng US phải
  có independent Codex review, lưu finding/disposition theo quy tắc repo.

## Work Phases

1. Tạo packet, Harness planned/proof 0 và Plane US cùng tám task AC.
2. Trước khi chạy: xác nhận production domains/release, form/locale inventory,
   owner, inbox QA, quyền đọc, khung giờ, allowlist và ngân sách gửi.
3. Kiểm tra âm tính/đối kháng, mô phỏng delivery lỗi và gửi lặp ở môi trường
   cô lập bằng dữ liệu QA. Không đổi các gate hiện hữu.
4. Chạy walkthrough production read-only và happy-path được phép, đối chiếu
   UI → lưu lead → email thực nhận; verdict riêng từng site/nhánh.
5. Báo cáo lỗi, liên kết scope khắc phục riêng, retest bằng evidence mới.
6. Independent Codex review và owner nghiệm thu; chỉ cập nhật proof tương ứng
   với thứ thực sự đã kiểm. Đồng bộ Harness/Plane, không tự đánh dấu Full.

## Stop Conditions

Dừng bước có tác động nếu thiếu quyền gửi/đọc, inbox không được kiểm soát,
domain/site không xác định, có thể chạm lead thật hoặc ca test cần thay đổi
dịch vụ production. Ghi Blocked cho ca đó và tiếp tục phần read-only được phép.

Chưa có deadline được duyệt. Ngày `2026-11-16` trên tracking là checkpoint tạo
US; không tự dịch ngày hoặc tạo cam kết UAT từ ngày này.
