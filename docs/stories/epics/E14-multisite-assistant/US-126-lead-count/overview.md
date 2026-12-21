# US-126 — Đếm lead được giao và mở đúng danh sách trong CMS

## Status

in_progress

## Lane

high-risk

## Product Contract

Là nhân viên, tôi muốn biết số lead mới và chưa phân loại được giao cho tôi để mở đúng danh sách xử lý.

## Acceptance Criteria

- Hiểu câu hỏi về lead và hỏi lại khi bộ lọc còn mơ hồ
- Đối chiếu số đếm với danh sách cùng bộ lọc
- Phân biệt tồn hiện tại với lead nhận hôm nay

## Relevant Product Docs

[Epic E14](../overview.md) · [Thiết kế chi tiết](../../../../../chatbot-design-20261209/docs/THIET-KE.md)

## Validation

Hai preset new và trạng thái trống dùng cùng site và assignedTo từ phiên. Loại lead chưa giao, của đồng nghiệp và trạng thái no_answer khỏi hai nhóm. Đếm và URL dùng cùng định nghĩa preset. Thẻ chỉ có số, nhãn, thời điểm và link; lỗi truy vấn không biến thành số 0. Ngày nhận dùng createdAt và múi giờ vận hành đã xác nhận. Kiểm tra biên nửa đêm cùng bản ghi cũ trên SQLite và PostgreSQL.

Nhân viên mô tả nhu cầu bằng tiếng Việt, agent chọn preset hoặc hỏi lại bằng ngôn ngữ nghiệp vụ. Server dựng số đếm và link CMS trực tiếp, không gửi bản ghi hoặc số đếm sang model.

16/12/2026 · fb8e33d2 · Đã đối chiếu số lead mới và chưa phân loại với đúng từng dòng trong hai danh sách lọc trên CMS. Cần kiểm tra lại mốc chuyển ngày với dữ liệu thử nghiệm mới. Xem [biên bản kiểm thử](validation.md).
