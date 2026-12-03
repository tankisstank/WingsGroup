## Kết luận review độc lập US097/098
**Sẵn sàng để duyệt hướng discovery có điều kiện; chưa đủ đóng Story, nộp hồ sơ hoặc mở thanh toán.** Chỉ đọc `discovery.md` và `compliance.md`; đây không phải release audit.

### P1 — Gate bắt buộc trước thanh toán
- **Chưa chốt bảo vệ sức chứa khi vận hành Excel/email.** Atomic payment intent chỉ bảo vệ trạng thái trong hệ thống, không giữ được chỗ ở nguồn thủ công. Cần quyết định nguồn xác nhận duy nhất, người chịu trách nhiệm, hạn giữ chỗ và xử lý cạnh tranh giữa website/Mini App/Excel. Hai tài liệu đã nhận diện đúng và mặc định khóa thanh toán; đây là blocker tương lai, không phải bằng chứng lỗi triển khai.

### P2 — Cần bổ sung trước duyệt contract/implementation
- **Tenant/customer:** hướng server-verified identity, DTO allowlist và seller snapshot hợp lý. Cần ghi rõ ánh xạ app/channel → site được phép ở server; khóa identity bằng app + user; kiểm customer **và** site trên mọi read/write/list cùng relation. Bổ sung kiểm thử truy cập chéo khách/site, giả site và session hết hạn/thu hồi.
- **Payment/refund:** đã tách paid khỏi confirmed và dự kiến idempotency đúng hướng. Còn thiếu quy tắc chuyển trạng thái khi callback trễ/đảo thứ tự, payment `unknown`, hủy đồng thời thanh toán và nhiều refund đang pending. Hạn mức hoàn phải tính cả khoản hoàn đã được giữ cho yêu cầu đang xử lý để tránh hoàn vượt tiền.
- **Privacy/legal:** placeholder được đánh dấu trung thực, chưa thể xuất bản. Cần owner, hạn xử lý và bằng chứng duyệt cho từng mục: vai trò các bên, mục đích/cơ sở xử lý, retention, quyền dữ liệu, sự cố, nơi xử lý và điều khoản hoàn/khiếu nại. Không coi checkbox dịch vụ là kết luận đủ cơ sở pháp lý cho mọi xử lý.
- **Estimate:** tổng **78–127 ngày công** khớp các hạng mục. Cần tách effort theo vai trò để tránh tính hai lần thiết kế/QA; nêu tác động của lựa chọn giữ chỗ, Checkout mode và phạm vi đối soát/refund. Chưa có cơ sở cam kết lịch hoặc giá.

### P3 — Làm rõ quyết định và bằng chứng
- **P2 adapter** là baseline hợp lý theo bối cảnh đã cung cấp; P1 có thể tái dùng phần public an toàn, không nên hiểu là cấm mọi API website. P3/P4 chưa có nhu cầu chứng minh để mở rộng.
- Phân biệt xác nhận của user, khảo sát repo, thử runtime và phê duyệt bên ngoài khá rõ. Các phát biểu về nguồn Zalo/ngày cập nhật, timeout VNPay và code là **ghi nhận của tài liệu**, chưa được tôi xác minh độc lập. Review này cung cấp ý kiến cho AC3, không tự chứng minh toàn bộ AC3 hay hoàn tất US.

**Không chỉnh file, chạy ứng dụng, spawn agent hoặc truy cập tài khoản/nguồn ngoài. Rủi ro còn mở: sức chứa thủ công, contract bảo mật/thanh toán và bằng chứng pháp lý/merchant chưa hoàn tất.**