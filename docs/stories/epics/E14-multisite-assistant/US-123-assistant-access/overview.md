# US-123 — Tách quyền trợ lý công khai và trợ lý trong Admin

## Status

in_progress

## Lane

high-risk

## Product Contract

Là người quản trị nhiều site, tôi muốn agent LLM tự hiểu câu hỏi và chọn đúng công cụ trong phạm vi site và quyền hiện tại.

## Acceptance Criteria

- Cho agent LLM tự chọn công cụ đúng kênh và kiểm quyền mỗi lần
- Khóa site theo host tin cậy và kiểm lại quyền ở từng lượt
- Từ chối truy vấn sai schema và bảo vệ dữ liệu khi thu hồi quyền

## Relevant Product Docs

[Epic E14](../overview.md) · [Thiết kế chi tiết](../../../../../chatbot-design-20261209/docs/THIET-KE.md)

## Validation

Hai endpoint chỉ đọc có tập action riêng. Cookie Admin trên kênh khách vẫn chỉ nhận dữ liệu công khai. Server chọn site public theo host; staff chọn site đã được xác thực. Payload Local API áp quyền hiện tại và overrideAccess:false. ID ngoài phạm vi và ID vắng trả cùng kết quả. Đổi site, hết phiên hoặc mất quyền không đọc lại được dữ liệu nội bộ.

Agent nhận câu hỏi tự nhiên và danh mục tool theo kênh. Server xác thực từng lời gọi, ràng buộc schema, số bước và site; chỉ server giữ thông tin kết nối.

16/12/2026 · fb8e33d2 · Đã kiểm tra giới hạn tần suất trước khi xác thực trên website và CMS. Yêu cầu thiếu IP tin cậy hoặc sai nguồn bị từ chối. Cần kiểm tra lại vòng đời quyền trên bản nghiệm thu. Xem [biên bản kiểm thử](validation.md).
