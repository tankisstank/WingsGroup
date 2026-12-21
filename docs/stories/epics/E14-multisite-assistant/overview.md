# E14 — Triển khai trợ lý tra cứu tour và hỗ trợ vận hành CMS

Chatbot dùng LLM ngay từ MVP. Người dùng hỏi tự nhiên; agent hiểu ngữ cảnh và tự chọn công cụ chỉ đọc. Server xác thực site và quyền, giữ khóa và tham số API. Chưa ấn định ngày giao.

[Thiết kế đã đối chiếu mã nguồn](../../../../chatbot-design-20261209/docs/THIET-KE.md) · [Biên bản phản biện](../../../../chatbot-design-20261209/docs/PHAN-BIEN.md)

## Phạm vi nghiệm thu

- [US-123 — Tách quyền trợ lý công khai và trợ lý trong Admin](US-123-assistant-access/overview.md)
- [US-124 — Trả lời khách về tour, dịch vụ và chính sách](US-124-tour-assistance/overview.md)
- [US-125 — Hướng dẫn thao tác CMS và tra trạng thái tour](US-125-admin-help/overview.md)
- [US-126 — Đếm lead được giao và mở đúng danh sách trong CMS](US-126-lead-count/overview.md)
- [US-127 — Giới hạn lạm dụng và bảo vệ nội dung hội thoại](US-127-privacy-limits/overview.md)
- [US-128 — Nghiệm thu trợ lý trên hai site trước khi mở pilot](US-128-pilot-acceptance/overview.md)

## Mở rộng theo P3 ngày 18/12/2026

Super Admin quản lý cấu hình riêng theo site và kênh. PostgreSQL lưu hội thoại đã mã hóa trong 90 ngày từ cuối phiên. Redis giữ ngữ cảnh 15 phút. Nhân viên duyệt bản nháp và xuất bản riêng, kinh doanh xác nhận chỗ thủ công.

- [US-138 — Xây trung tâm quản trị AI](US-138-assistant-center/overview.md)
- [US-139 — Cấu hình AI theo website](US-139-assistant-settings/overview.md)
- [US-140 — Quản lý model và ngân sách](US-140-assistant-budget/overview.md)
- [US-141 — Lưu và xem toàn bộ hội thoại](US-141-assistant-history/overview.md)
- [US-142 — Thống kê hoạt động AI](US-142-assistant-usage/overview.md)
- [US-143 — Quản lý prompt](US-143-assistant-prompts/overview.md)
- [US-144 — Quản lý kho kiến thức](US-144-assistant-knowledge/overview.md)
- [US-145 — Đánh giá và tối ưu AI](US-145-assistant-quality/overview.md)
- [US-146 — Giám sát và ngắt khẩn cấp](US-146-assistant-health/overview.md)
- [US-147 — Tích hợp chatbot nổi toàn website](US-147-assistant-widget/overview.md)
- [US-148 — Tìm kiếm và tư vấn lựa chọn tour](US-148-assistant-search/overview.md)
- [US-149 — Hỗ trợ đa ngôn ngữ](US-149-assistant-locales/overview.md)
- [US-150 — Tạo lead trực tiếp từ chat](US-150-assistant-lead/overview.md)
- [US-151 — Chuyển tiếp cho nhân viên](US-151-assistant-handoff/overview.md)
- [US-152 — Thu thập phản hồi khách hàng](US-152-assistant-feedback/overview.md)
- [US-153 — Mở rộng trợ lý trên các màn hình CMS](US-153-assistant-context/overview.md)
- [US-154 — Đề xuất chỉnh sửa nội dung tour](US-154-assistant-proposal/overview.md)
- [US-155 — Duyệt thay đổi do AI đề xuất](US-155-assistant-approval/overview.md)
- [US-156 — Hỗ trợ quản lý lead theo nhóm](US-156-assistant-team/overview.md)
- [US-157 — Tiếp nhận yêu cầu đặt tour trong chat](US-157-assistant-booking/overview.md)
- [US-158 — Quản lý xác nhận chỗ trong CMS](US-158-assistant-confirmation/overview.md)
- [US-159 — Theo dõi kết quả yêu cầu](US-159-assistant-tracking/overview.md)
- [US-160 — Nghiệm thu E14 mở rộng](US-160-assistant-acceptance/overview.md)
