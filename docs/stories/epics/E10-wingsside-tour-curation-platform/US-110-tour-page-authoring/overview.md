# US-110 — Đơn giản hóa việc tạo và sửa trang tour WingSide

## Status

implemented · E10 · WingSide · tiếp nhận ngày 26/11/2026, nghiệm thu production ngày 27/11/2026 trên bản 7e678ada.

[Kế hoạch triển khai và kiểm thử theo bảy tiêu chí](execplan.md)

## Lane

normal · Change request. Luồng biên tập và điều kiện xuất bản hiện hữu. Dùng quan hệ Tour Product → Page, quyền theo site và quy ước URL hiện hành.

## Product Contract

Là editor WingSide, tôi muốn nhập đường dẫn một lần, tạo hoặc chọn trang ngay trên form tour và nhìn thấy URL khách sẽ mở, để có thể tự lưu nháp, chỉnh sửa và xuất bản mà không phải hỏi cách liên kết hai bản ghi.

## Bối cảnh

Editor Tour 194 gặp lỗi lúc xuất bản rồi mới tìm thấy ô Trang tour trên website ở phía dưới form. Nút + mở form Page và yêu cầu nhập lại thông tin. Ngày 23 và 26/11/2026, lịch sử Page 398 ghi nhận slug đúng nhưng pathname vẫn mang đường dẫn tour Osaka dù editor đã xuất bản lại. Page 399 thay thế có đúng slug nhưng ban đầu thiếu tiền tố /tour/. Tour 194 hoạt động sau khi sửa pathname Page 399 và xuất bản hai bản ghi. Page 398 đã được gỡ xuất bản. Dùng tình huống này làm mẫu cho dữ liệu kiểm thử riêng.

## Acceptance Criteria

- Đặt Slug tour và Trang tour trên website ngay dưới Site.
- Điền sẵn trang mới từ tour đang nhập.
- Hiển thị một URL từ site, trang cha và slug.
- Trở về đúng tour sau khi tạo hoặc hủy.
- Sửa tour hiện có mà vẫn dùng đúng trang liên kết.
- Báo lỗi xuất bản ngay tại ô Trang tour trên website.
- Mở được trang chi tiết sau khi xuất bản.

## Chi tiết nghiệm thu theo thứ tự trên

1. Khi chưa có Page, hiển thị hướng dẫn và nút “Tạo trang cho tour này”. Editor vẫn lưu được bản nháp.
2. Nút tạo lấy tiêu đề theo ngôn ngữ đang sửa, slug và Site từ form hiện tại, chọn trang cha Tours của chính site đó, kể cả khi tour chưa lưu.
3. Editor chỉnh slug một nơi và thấy URL đầy đủ ở chế độ chỉ đọc. Khi lưu, server tính pathname theo dữ liệu mới dù form còn gửi pathname cũ.
4. Lưu Page sẽ chọn đúng Page vừa tạo và hiện trạng thái nháp hoặc đã xuất bản. Hủy sẽ giữ nguyên lựa chọn trước đó. Cả hai luồng giữ dữ liệu tour đang nhập.
5. Khi đổi slug, editor thấy URL mới và kết quả sau khi xuất bản. Nếu trùng slug hoặc pathname, báo tại trường liên quan, cho mở bản ghi xung đột trong phạm vi quyền và giữ dữ liệu đang sửa.
6. Phân biệt thiếu Page, Page nháp, sai site, sai trang cha và sai pathname. Hiển thị URL dự kiến và URL hiện tại khi có quyền xem, kèm thao tác tạo, chọn lại hoặc mở Page để sửa.
7. Tour và Page đều published, cùng site, liên kết đúng ID. Link trên form dẫn tới /tour/<slug> trả HTTP 200 khi mở ẩn danh và hiển thị đúng tiêu đề, lịch trình của tour.

## Relevant Product Docs

- [Vận hành biên tập tour](../../../../product/tour-editorial-operations.md)
- [Nền tảng sản phẩm tour](../../../../product/tour-product-platform.md)
- [US-075 — Tạo tour và preview bản nháp](../../E07-tour-product-platform/US-075-tour-authoring-and-preview-integrity/overview.md)

## Validation

| Lớp | Bằng chứng cần thu khi triển khai |
| --- | --- |
| Unit | Đổi slug với pathname cũ còn trong payload. Đối chiếu URL hiển thị và pathname chuẩn. |
| Integration | Lưu nháp thiếu Page, thử từng lỗi xuất bản, thử trùng URL, xác minh cùng site và đúng trang cha. Kiểm tra Page thường và site khác vẫn dùng quy tắc sẵn có. |
| E2E | Đăng nhập vai trò editor, nhập tour tiếng Anh, hủy rồi tạo Page từ form, quay lại, lưu và sửa slug. Kiểm cả trường hợp chọn Page có sẵn. |
| Platform | Mở link ẩn danh sau xuất bản, kiểm HTTP 200, H1 và lịch trình của đúng fixture. |

## Evidence

Kết quả PostgreSQL, kiểm thử form và các bước nghiệm thu còn mở được ghi trong [validation.md](validation.md). Tour 194 là dữ liệu đối chiếu sự cố.
