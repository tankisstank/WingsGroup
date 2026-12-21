# US-137 — Nghiệm thu điều hướng, hồ sơ và luồng tư vấn trên sáu site

## Status

planned

## Lane

high-risk

## Product Contract

Là người phụ trách nghiệm thu, tôi cần bằng chứng khách từ từng site có thể sang mọi site còn lại và đọc đúng hồ sơ.

## Acceptance Criteria

- Kiểm 120 ca cơ sở và 25 cặp ngôn ngữ WingSide với năm đích
- Kiểm dữ liệu web, ảnh, bản tải và chứng nhận trên mọi bề mặt
- Kiểm hồi quy CTA, hiệu năng, SEO và cô lập dữ liệu từng site

## Relevant Product Docs

[E15](../overview.md) · [Nguồn PDF](../pdf.md) · [Thiết kế](design.md) · [Kế hoạch](execplan.md)

## Validation

Ghi bằng chứng theo thiết bị và phiên bản. Chạy cổng hiệu năng của repo, thử rollback từng khối và xác nhận cache. Rà soát Codex trước đóng US hoặc phát hành. Chạy lại từng ca lỗi sau sửa.

Kiểm tay ở 320–390 px, tắt JS, Back, cache nóng và 4 tổ hợp đồng ý. Thử vòng đời HTML, PDF và dự án trên sáu host. Soát SEO cả bảy mẫu. Rà thời gian sửa và chạy lại trước mốc cuối, tính ngày nghỉ 01/01/2027.

[Phiếu kiểm chứng](validation.md)
