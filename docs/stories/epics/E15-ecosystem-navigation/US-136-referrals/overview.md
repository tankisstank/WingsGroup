# US-136 — Gợi ý dịch vụ liên quan và đo lượt chuyển giữa các site

## Status

planned

## Lane

high-risk

## Product Contract

Là khách đã chọn hành trình, tôi muốn tìm thêm dịch vụ phù hợp ngay tại trang đang đọc.

## Acceptance Criteria

- Hiện đúng dịch vụ theo ngữ cảnh và bỏ đích trùng hoặc ẩn
- Đo riêng từng site theo bốn tổ hợp đồng ý của khách
- Giữ liên kết hoạt động khi từ chối theo dõi hoặc chặn script

## Relevant Product Docs

[E15](../overview.md) · [Nguồn PDF](../pdf.md) · [Thiết kế](design.md) · [Kế hoạch](execplan.md)

## Validation

Kiểm một thao tác sinh tối đa một sự kiện tương ứng. Kiểm tra payload và URL không chứa dữ liệu form, query riêng tư hoặc mã phiên. So sánh CTA chính trước và sau.

Thử nguồn/đích cùng đồng ý, chỉ nguồn, chỉ đích và cả hai từ chối. Quan sát request và URL. Mỗi site chỉ gửi sự kiện được phép một lần, form lỗi không tính thành công. Liên kết vẫn dùng được ở cả bốn ca.

[Phiếu kiểm chứng](validation.md)
