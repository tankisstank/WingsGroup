# Validation — thay đổi phạm vi E11, 14/11/2026

## Đã làm

- Ghi quyết định user: phase 1 catalog/promotion/hot/special không giá và mở OA. Không giá trong mô tả/media/share, không giữ chỗ/thanh toán. Identity/form và automation để sau.
- Cập nhật E11, 10 overview US-097..106, AC bị ảnh hưởng, nguồn discovery cũ có nhãn lịch sử, Harness evidence và manifest proof notes. Không đổi IDs, trạng thái nghiệm thu, ngày checkpoint hoặc taxonomy Phase chung.
- Review Codex độc lập exit 0; P2 mapping/versioned approval/cache/media/legal giữ thành gate trước nghiệm thu trong decision.md. Không có release audit hoặc code ứng dụng.

## Lệnh và kết quả

- `node source/strategy/zalo-phase1-catalog-2026-11-14/plane-check.mjs --local-test`: exit 0; 10 mappings, 60 AC, đúng nguồn/ID, duplicate/missing guards và HTML escaping.
- Tại app, `PLANE_STORY_IDS=US-097,US-098,US-099,US-100,US-101,US-102,US-103,US-104,US-105,US-106`: `pnpm run plane:preview` exit 0 (10 US/60 AC); `pnpm run plane:sync:workitems` exit 0, patchedCount 70, missingCount 0. Rate limit có retry; không bỏ qua lỗi.
- `plane-check.mjs --restore-details`: đã PATCH mô tả Epic và 60 AC, nhưng readback ban đầu exit 1 vì Plane đổi CRLF cuối file Epic thành LF. Đã đọc lại actual/expected, chỉ chuẩn hóa newline trong phép so sánh, không bỏ kiểm nội dung.
- `node source/strategy/zalo-phase1-catalog-2026-11-14/plane-check.mjs`: đọc mới, exit 0 lúc 2026-11-14T06:57:15.559Z. `plane-readback.json`: 10 US + 60 AC, đúng parent E11, owner, tên, trạng thái, ngày và toàn bộ AC/note phân kỳ; Epic khớp nội dung source sau chuẩn hóa newline. missingCount/missingDates/genericChildNames đều 0.
- `git diff --check -- docs/plane/manifest.json`: exit 0; cảnh báo LF/CRLF của Git, không lỗi whitespace.
- Harness readback: US-097/098 in_progress; US-099..106 planned; proof vẫn 0. Intake #189, trace #361 ghi quá trình.

## Giới hạn

Không chạy app/unit/integration/E2E/Zalo device, không kiểm mapping CMS thực tế, dashboard OA hoặc hồ sơ pháp lý. Không tạo tài khoản/nộp duyệt/deploy. Không đóng story/đánh dấu acceptance. Plane vẫn dùng logical Epic; không đổi gói. Cần định nghĩa và kiểm chứng thu hồi nội dung/media/share cache, owner và hồ sơ thật trước nghiệm thu phase 1. Dự toán phase 1 chưa chốt.

Nếu chạy lại stock sync E11, chạy scoped restore và readback ở thư mục này; script verifier cũ trong các thư mục lịch sử không phản ánh đủ scope mới.
