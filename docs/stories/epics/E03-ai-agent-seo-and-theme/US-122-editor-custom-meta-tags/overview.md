# US-122 — Cho editor thêm thẻ meta trong CMS Admin

## Trạng thái

`retired` trong Harness. Ngày 07/12/2026, chủ dự án rút yêu cầu cấp quyền thêm, sửa thẻ meta cho editor và xác nhận tính năng này dành riêng cho quản trị viên. US-122 dừng trước khi triển khai. Ngày trên Plane ghi nhận mốc tiếp nhận và hủy.

## Hiện trạng

- US-008 cung cấp metadata public theo site và locale. US-010 ghi nhận các trường SEO trong form biên tập.
- US-109 cung cấp mục **Mã nhúng tùy chỉnh** trong Site Settings cho role `super-admin`. Hotfix production `d3542493` ngày 08/12/2026 bổ sung hỗ trợ thẻ xác minh Impact với thuộc tính `value` trong `<head>`.

## Yêu cầu ban đầu đã rút

Là editor, tôi muốn tự thêm, sửa và gỡ thẻ meta ngoài các trường SEO có sẵn trong CMS Admin để cập nhật metadata của trang tôi phụ trách qua quy trình xuất bản hiện hành.

### Phạm vi đã đề xuất

Bắt đầu ở tab SEO của Pages, trong site và locale editor có quyền sửa. Cấu hình cấp site và mở rộng sang Posts là quyết định phạm vi riêng. Quyền quản lý script của US-109 giữ nguyên.

## Acceptance Criteria

- Quản lý thẻ meta trong tab SEO
- Kiểm soát dữ liệu và quyền lưu
- Kết xuất thẻ theo đúng bản xuất bản
- Giữ hành vi SEO hiện có

## Chi tiết tiêu chí đã hủy

- Editor quản lý cặp tên và nội dung cho locale đang biên tập. Form báo lỗi cho từng mục.
- Máy chủ kiểm tra quyền qua Admin và API, cô lập site và từ chối khóa bảo lưu, khóa trùng hoặc dữ liệu không hợp lệ. Nội dung được mã hóa an toàn khi kết xuất.
- HTML công khai có đúng thẻ trên trang, site và locale tương ứng. Sửa hoặc gỡ thẻ được phản ánh sau khi cập nhật cache. Bản nháp chỉ xuất hiện trong preview được cấp quyền.
- Metadata chuẩn từ US-008/US-010 tiếp tục hoạt động, kể cả trên trang cũ không có dữ liệu bổ sung.

## Tham chiếu

- [US-008](../US-008-metadata-canonical-and-sitemap-baseline.md)
- [US-010](../US-010-breadcrumbs-internal-linking-and-seo-fields.md)
- [US-109](../../E02-phase-1-multisite-platform/US-109-multisite-header-tracking-injection/overview.md)
