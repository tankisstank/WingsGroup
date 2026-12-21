# US-135 — Xây trang danh sách và chi tiết dự án tiêu biểu

## Status

planned

## Lane

normal

## Product Contract

Là khách đoàn, tôi muốn xem hành trình đã thực hiện rồi hỏi về chương trình tương tự.

## Acceptance Criteria

- Lập năm bản nháp theo tuyến và gắn nguồn từng ảnh
- Liên kết danh sách, chi tiết, hồ sơ và yêu cầu tại WingsPlus
- Chặn slug trùng và ẩn menu khi hết dự án đã xác thực

## Relevant Product Docs

[E15](../overview.md) · [Nguồn PDF](../pdf.md) · [Thiết kế](design.md) · [Kế hoạch](execplan.md)

## Validation

Thử danh sách rỗng, một và nhiều dự án, slug sai, bài thu hồi, điều hướng quay lại và chia sẻ URL. Kiểm tra ảnh minh họa có chú thích đúng.

Thử slug trùng, bài chỉ có ảnh minh họa, danh sách từ 0 lên 1 rồi nhiều bài và thu hồi bài cuối. Kiểm cả hai mẫu trong sitemap, canonical, hreflang và dữ liệu cấu trúc. Đường dẫn cũ không được lộ bản nháp.

[Phiếu kiểm chứng](validation.md)
