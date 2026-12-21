# Kế hoạch kiểm chứng

| Lớp | Bằng chứng cần có |
| --- | --- |
| Unit | Kiểm tra tên, giới hạn nội dung, khóa bảo lưu và trùng; nội dung chứa ký tự đặc biệt vẫn là văn bản. |
| Integration | Editor đúng site và đúng phạm vi trang có thể lưu; từ chối ghi qua REST/GraphQL ngoài quyền. Kiểm tra dữ liệu cũ, locale và bản nháp. |
| E2E | Tài khoản editor thao tác qua tab SEO rồi xuất bản. Kiểm tra thêm, sửa, gỡ trong HTML công khai sau khi làm nóng cache, đối chiếu site và locale khác. |
| Platform | Kiểm chứng đầu ra HTML trên bản build production, metadata chuẩn, tương thích migration PostgreSQL nếu cần và rà soát trước phát hành. |

## Bằng chứng đến 07/12/2026

Chủ dự án rút yêu cầu ngày 07/12/2026. US-122 chưa triển khai nên các bước kiểm thử cho quyền editor đã dừng. Đối chiếu mã nguồn của bản bàn giao `554bedaa`: `siteCustomScripts.ts` dùng quyền `superAdminFieldAccess` và `siteSnippetMarkup.ts` chấp nhận verification meta ở `head`.
