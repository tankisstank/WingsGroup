# Thiết kế US-123

Là người quản trị nhiều site, tôi muốn agent LLM tự hiểu câu hỏi và chọn đúng công cụ trong phạm vi site và quyền hiện tại.

- Hai endpoint chỉ đọc có tập action riêng. Cookie Admin trên kênh khách vẫn chỉ nhận dữ liệu công khai.
- Server chọn site public theo host; staff chọn site đã được xác thực. Payload Local API áp quyền hiện tại và overrideAccess:false.
- ID ngoài phạm vi và ID vắng trả cùng kết quả. Đổi site, hết phiên hoặc mất quyền không đọc lại được dữ liệu nội bộ.

[Hợp đồng API và luồng dữ liệu](../../../../../chatbot-design-20261209/docs/THIET-KE.md)
- Agent nhận câu hỏi tự nhiên và danh mục tool theo kênh. Server xác thực từng lời gọi, ràng buộc schema, số bước và site; chỉ server giữ thông tin kết nối.
