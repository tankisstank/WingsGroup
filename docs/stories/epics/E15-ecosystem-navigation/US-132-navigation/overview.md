# US-132 — Kết nối sáu site bằng bộ chọn và chân trang chung

## Status

planned

## Lane

high-risk

## Product Contract

Là khách truy cập, tôi muốn sang WingsGroup hoặc bất kỳ site dịch vụ nào trong tối đa hai thao tác.

## Acceptance Criteria

- Cho phép chọn trực tiếp năm đích trên mọi mẫu trang công khai
- Kiểm ngôn ngữ dự phòng và cập nhật đích trên cả sáu site
- Kiểm tra bàn phím, nút quay lại và liên kết khi tắt JavaScript

## Relevant Product Docs

[E15](../overview.md) · [Nguồn PDF](../pdf.md) · [Thiết kế](design.md) · [Kế hoạch](execplan.md)

## Validation

Thử URL sâu, tên miền lạ, đích bị ẩn, bản nháp và cache nóng xen kẽ site. Đóng bằng Esc trả focus. Kiểm tra bộ chọn không che CTA hoặc làm dịch bố cục.

Chuẩn bị tự động hóa 120 ca từ US-132. Làm nóng cache sáu host, đổi URL, thu hồi bản dịch rồi ẩn đích. Đo thời gian tới khi mọi bộ chọn, footer và thẻ hết URL cũ so với giới hạn đã duyệt. Thử khôi phục, Back qua bfcache, Esc và tắt JS.

[Phiếu kiểm chứng](validation.md)
