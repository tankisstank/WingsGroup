# Thiết kế dự kiến

Phương án mở quyền cho editor đã được rút ngày 07/12/2026.

- Dùng dữ liệu cấu trúc gồm tên thẻ và nội dung trong luồng SEO của trang. Kiểu thuộc tính được hỗ trợ, quy tắc chuẩn hóa tên và danh sách khóa dành riêng cần được chốt trước khi viết code. Không nhận HTML thô, thuộc tính điều khiển trình duyệt hoặc JavaScript.
- Dùng quyền sửa trang, tenant, locale và quy trình draft/publish hiện hành. Áp dụng cùng quy tắc ghi cho Admin, REST và GraphQL.
- Bổ sung thẻ vào luồng tạo metadata public của CMS. Xác minh vị trí trong tài liệu HTML đối với trình thu thập cần đọc phần head, cũng như việc làm mới metadata sau khi xuất bản.
- Chốt cách lưu, tương thích dữ liệu cũ và migration sau tham vấn Codex theo quy định repo. Chưa phê duyệt schema hoặc triển khai kỹ thuật.
