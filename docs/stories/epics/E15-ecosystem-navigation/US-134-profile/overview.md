# US-134 — Bổ sung trang hồ sơ năng lực và bản PDF tải xuống

## Status

planned

## Lane

high-risk

## Product Contract

Là người mua dịch vụ doanh nghiệp, tôi muốn đọc nhanh hồ sơ trên điện thoại và tải bản đã cập nhật để chia sẻ.

## Acceptance Criteria

- Đọc được hồ sơ trên điện thoại khi trình xem PDF bị tắt
- Xuất PDF theo bản web đã duyệt và soát OCR trước khi cho tải
- Mở hồ sơ từ sáu site và ẩn nút tải khi tệp chưa sẵn sàng

## Relevant Product Docs

[E15](../overview.md) · [Nguồn PDF](../pdf.md) · [Thiết kế](design.md) · [Kế hoạch](execplan.md)

## Validation

So nội dung tệp bằng trích chữ và xem từng trang đã render. Kiểm tra chữ trong ảnh, metadata, email và số điện thoại. Thay tệp rồi thử tải qua cache cũ.

Trích chữ, chạy OCR và xem từng trang để phát hiện địa chỉ, hotline, email cũ và chứng nhận sai chủ thể. Thử đổi phiên bản, kiểm header, URL và nội dung tải từ cache nóng. Thử thu hồi riêng tệp rồi thu hồi HTML.

[Phiếu kiểm chứng](validation.md)
