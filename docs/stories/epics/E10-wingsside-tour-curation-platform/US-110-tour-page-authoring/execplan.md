# US-110 · Kế hoạch triển khai luồng biên tập trang tour WingSide

**Hồ sơ ngày 26/11/2026.** Chủ trì theo dõi: c0508g. Phạm vi là bảy tiêu chí trong [hợp đồng US-110](overview.md), thuộc dự án WingSide. Epic E10 có quyết định đóng backlog cũ ngày 31/10; US-079 tiếp tục là hồ sơ lịch sử. Không cần khôi phục console curation để thực hiện US-110.

## Điểm xuất phát

Trong lần đối chiếu 45 Page, 11 wrapper đã published, có đúng pathname và đúng liên kết nhưng Tour Product 73–83 còn draft. Ngược lại, Tour 194 từng có wrapper published sai pathname. Trạng thái trên form cần phân biệt hai trường hợp này. Page cha 278 ở trạng thái draft trong khi 12 tour con vẫn mở được. Kiểm đúng quan hệ cha và đường dẫn của cha, không buộc xuất bản cha.

Các điểm sửa dự kiến trong app/src gồm collections/TourProducts.ts, components/TourAuthoring/TourSlugField.tsx và collections/Pages/hooks/syncPagePathname.ts. Hook pathname đang có thay đổi cục bộ, cần đọc diff và chạy test hiện có trước khi sửa tiếp. tours/authoring.ts giới hạn nghiệp vụ provision/publish cho WingsGo. Dùng lại hàm thuần phù hợp và giữ giới hạn site của endpoint. Dùng tours/publicTourRoute.ts và app/(frontend)/cmsPage.tsx làm đối chứng cho điều kiện hiển thị.

## Trình tự và điểm bàn giao

| Bước | Việc cần làm | Điều kiện chuyển bước |
| --- | --- | --- |
| 1 · Chốt hành vi hiện tại | Tạo fixture WingSide tiếng Anh, một tour mới chưa lưu, một tour cũ có wrapper, một site đối chứng. Chụp form và ghi URL trước sửa. Thử tạo Page qua drawer Payload để kiểm tra khả năng truyền giá trị mặc định, nhận ID khi lưu và quay lại form. | Lặp lại được lỗi pathname cũ, phân biệt được tour draft với Page draft, ghi nhận URL cũ đang hoạt động. |
| 2 · Chuẩn hóa lưu và xuất bản (AC3, 5, 6) | Dùng slug tour làm đầu vào tạo pathname của wrapper. Với Page thường và wrapper cũ có slug nội bộ khác slug tour, giữ quy tắc hiện hành khi sửa nội dung. Khi editor chủ động đổi slug tour, giữ ID wrapper và lưu thay đổi URL của hai bản ghi nhất quán. Kiểm lại trạng thái, site, đúng cha Tours, pathname và xung đột ở server ngay lúc xuất bản. Trả lỗi gắn với trường. | Unit và integration đạt cho tạo mới, đổi slug, payload giữ pathname cũ, PATCH thiếu parent, trùng slug/path, wrapper đã thuộc tour khác, Page nháp và thiếu quyền. |
| 3 · Hoàn thiện form (AC1–4, 6) | Đặt Site → Slug tour → Trang tour trên website. Nút tạo mở drawer với tiêu đề theo locale, site, cha Tours và slug từ giá trị trên form. Chọn cha bằng site và pathname /tour, xử lý rõ trường hợp thiếu hoặc có nhiều kết quả. Điền sẵn layout tối thiểu hợp lệ nếu cấu hình Page yêu cầu. Hiển thị URL chỉ đọc. Lưu Page trả ID về trường liên kết; hủy giữ nguyên form. Cho chọn Page sẵn có trong phạm vi quyền. | Editor nhập nội dung chưa lưu, hủy rồi mở lại, tạo Page và sửa tiếp mà dữ liệu còn nguyên. Tạo bằng locale en vượt validation title/layout. Hai trạng thái Page và Tour hiển thị riêng. |
| 4 · Kiểm luồng hoàn chỉnh (AC5–7) | Dùng editor trên môi trường thử nghiệm để tạo, sửa, lưu nháp và xuất bản. Kiểm nạp lại theo ID, lỗi có hành động khắc phục và link sau xuất bản. Dùng hai phiên editor đổi cùng slug để kiểm tra tranh chấp. | Ẩn danh thấy đúng H1 và lịch trình của fixture; chỉ một thao tác thắng khi trùng URL. Lưu thất bại giữa chừng không làm hỏng URL đang phục vụ. Đối chứng Page thường, WingsGo và tour WingSide cũ vẫn đạt. |

Ưu tiên drawer có sẵn vì editor phải giữ được tour chưa lưu. Nếu drawer chuẩn không truyền đủ giá trị hoặc callback, chỉ tùy biến trường wrapper trên WingSide. Tự lưu tour khi bấm dấu cộng sẽ thay đổi ý nghĩa của thao tác hủy; một wizard riêng sẽ nhân đôi luồng tạo Page. Dự trù 3–5 ngày công cho một người gồm kiểm thử, tính từ khi có môi trường thử nghiệm và tài khoản editor. Đây là ước lượng, chưa chốt lịch phát hành.

## Quy tắc dữ liệu và phục hồi

- Lưu nháp tour thiếu wrapper vẫn hợp lệ. Tạo Page nháp là thao tác rõ ràng của editor; nếu sau đó bỏ form tour, Page còn ở trạng thái nháp và có thể chọn lại. Chặn bấm lưu lặp và kiểm tra xung đột cả ở server.
- Đổi slug của tour đã công khai chỉ cập nhật URL công khai khi xuất bản thành công. Trước khi triển khai, đối chiếu chính sách redirect hiện hành trên WingSide, xác định URL cũ dự kiến trả gì và ghi thành test. Thử lỗi sau lần ghi đầu, retry và kiểm tra cache cả URL cũ/mới. Ưu tiên transaction sẵn có cho thao tác ghi liên quan trên PostgreSQL.
- Dùng tài khoản editor giới hạn site để kiểm tra đọc/chọn/sửa. Chỉ trả link xung đột nếu editor có quyền đọc. Tạo dữ liệu bằng locale thực tế của form. Không dùng ID site, ID cha hoặc tên miền cố định làm logic.
- Nếu hồi quy trước phát hành, hoàn nguyên thay đổi ứng dụng trên môi trường thử nghiệm và đối chiếu lại bản published theo fixture. Việc xuất bản 11 tour nháp, sửa Page 398/399 hoặc cập nhật hàng loạt dữ liệu thật nằm ngoài story.

## Kiểm chứng và hồ sơ phát hành

Chạy từ app/ theo thứ tự: pnpm run test:unit, pnpm run test:component, pnpm run test:int, pnpm run test:e2e. Bắt đầu bằng các bộ syncPagePathname, tourAuthoring và authoringConcurrency hiện có. Bổ sung ca PostgreSQL hai phiên và E2E vai editor WingSide. Lưu kết quả, ảnh form, ID fixture, phản hồi lỗi và URL/H1 sau xuất bản vào validation.md khi thực hiện. Chỉ cập nhật proof sau khi có kết quả. Trước khi đóng story hoặc đưa lên staging/production, thực hiện release review theo quy trình repo.

## Trạng thái tham vấn

Đã gửi yêu cầu phản biện độc lập bằng codext exec ở chế độ chỉ đọc. Model mặc định trả model_not_found; hai lần thử với model thay thế trả HTTP 429. Chưa có kết luận phản biện. Thực hiện lại tại điểm chốt trước khi code phần ghi hai bản và thay đổi điều kiện publish.
