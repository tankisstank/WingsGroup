# US-125 — Hướng dẫn thao tác CMS và tra trạng thái tour

## Status

in_progress

## Lane

high-risk

## Product Contract

Là editor hoặc nhân viên, tôi muốn biết cách cấu hình, thêm hoặc sửa tour và kiểm tra trạng thái tour mình được xem.

## Acceptance Criteria

- Tìm hướng dẫn đã duyệt và mở đúng màn hình CMS
- Mở trợ lý trong CMS và hỏi trạng thái tour đang sửa
- Hỏi lại khi thiếu ngữ cảnh hoặc chưa có hướng dẫn

## Relevant Product Docs

[Epic E14](../overview.md) · [Thiết kế chi tiết](../../../../../chatbot-design-20261209/docs/THIET-KE.md)

## Validation

Trả bước có sẵn, ngày rà soát và link đúng quyền từ danh mục cấu hình, tour và lead; việc ghi diễn ra qua CMS. Tra số liệu và trạng thái tour bằng danh tính hiện tại, đúng site; trường nào chưa có nguồn thì ghi rõ. Câu không dấu hoặc có nhiều cách hiểu dẫn đến lựa chọn; giao diện dùng được bằng bàn phím và báo lỗi dễ nhận biết.

Từ màn hình sửa tour, hỏi “Tour này đã xuất bản chưa?”; agent tự chọn công cụ, hiển thị trạng thái và thời điểm. Đổi tour hoặc site phải truy vấn lại theo quyền.

16/12/2026 · fb8e33d2 · Biên tập viên đã tra trạng thái xuất bản và mở đúng bản ghi tour từ trợ lý CMS trên Chrome. Cần nghiệm thu đầy đủ các tình huống hướng dẫn và thay đổi quyền. Xem [biên bản kiểm thử](validation.md).
