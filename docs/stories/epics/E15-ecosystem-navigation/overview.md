# E15 — Kết nối sáu website và giới thiệu năng lực WingsGroup

Khách vào từ mọi trang có thể sang WingsGroup và các dịch vụ trong tối đa hai thao tác. Tận dụng ảnh và nội dung hồ sơ Đôi Cánh Việt, ưu tiên web live khi khác biệt. Lịch dự kiến để lập kế hoạch, chờ xác nhận ngày giao.

Intake #238 ngày 13/12/2026 · high-risk · planned · WGCORE. Kế thừa [E09](../E09-wingsgroup-v3-public-experience/overview.md) về giao diện, đích công khai và quyền media. [Bảng khai thác PDF và xử lý sai lệch](pdf.md).

Intake #239 ngày 14/12/2026 áp dụng [phản biện AGY và Devin](../../../reviews/e15-20261214/phan-bien.md) vào US-129–137. Các tiêu chí sau là điều kiện nghiệm thu dự kiến.

## Mốc và thứ tự thực hiện

Giả định thiết kế và biên tập có thể làm song song. Mốc cuối là kiểm thử. Quyết định phát hành thuộc đợt riêng. Ngày 18/12/2026, dùng kết quả kiểm kê quyền ảnh và tiến độ 14 khung để rà lại lịch US-134–137. Tính ngày nghỉ 01/01/2027 và dành thời gian sửa, kiểm thử thủ công, chạy lại các ca lỗi.

| US | Kết quả | Bắt đầu | Kết thúc dự kiến | Sau US |
|---|---|---|---|---|
| [US-129](US-129-sources/overview.md) | Chốt dữ liệu công khai và đích đến của sáu thương hiệu | 2026-12-14 | 2026-12-15 | — |
| [US-130](US-130-assets/overview.md) | Kiểm kê và tuyển chọn ảnh, nội dung hồ sơ Đôi Cánh Việt | 2026-12-14 | 2026-12-18 | — |
| [US-131](US-131-ux/overview.md) | Thiết kế điều hướng và bảy mẫu trang WingsGroup | 2026-12-16 | 2026-12-18 | 129 |
| [US-132](US-132-navigation/overview.md) | Kết nối sáu site bằng bộ chọn và chân trang chung | 2026-12-21 | 2026-12-24 | 129, 131 |
| [US-133](US-133-corporate/overview.md) | Nâng cấp bốn trang doanh nghiệp hiện có của WingsGroup | 2026-12-21 | 2026-12-25 | 129, 130, 131 |
| [US-134](US-134-profile/overview.md) | Bổ sung trang hồ sơ năng lực và bản PDF tải xuống | 2026-12-28 | 2026-12-31 | 129, 130, 131, 133 |
| [US-135](US-135-projects/overview.md) | Xây trang danh sách và chi tiết dự án tiêu biểu | 2026-12-28 | 2027-01-05 | 129, 130, 131, 133 |
| [US-136](US-136-referrals/overview.md) | Gợi ý dịch vụ liên quan và đo lượt chuyển giữa các site | 2027-01-06 | 2027-01-08 | 132, 134, 135 |
| [US-137](US-137-uat/overview.md) | Nghiệm thu điều hướng, hồ sơ và luồng tư vấn trên sáu site | 2027-01-11 | 2027-01-13 | 132, 133, 134, 135, 136 |

- Ưu tiên 1. Chốt bảng nguồn, mẫu điều hướng và 30 hướng chuyển. Chạy thử US-132 độc lập với tiến độ xét duyệt ảnh.
- Ưu tiên 2. Biên tập bốn trang cũ và ba mẫu mới, kiểm tra hồ sơ tải xuống cùng bản web. Chỉ bật liên kết khi đích đã xuất bản.
- Ưu tiên 3. Gợi ý dịch vụ theo ngữ cảnh, kiểm tra đo lường và nghiệm thu tổng thể.

## Điểm vào và luồng chuyển

Khảo sát 13/12/2026 thấy trang chủ Group có liên kết đến năm thương hiệu. Trên năm trang chủ dịch vụ và mẫu trang sâu đã kiểm tra, thiếu chiều ngược và chiều ngang.

| Site | Host công khai | Trang sâu mẫu | Gợi ý sau hành động chính |
|---|---|---|---|
| WingsGroup | wingsgroup.vn | /nang-luc-dich-vu | Hồ sơ và tư vấn đoàn WingsPlus |
| WingsGo | wingsgo.vn | /tour/ha-noi-seoul-nami-lotte-world-truot-tuyet-hai-dau-thu-vien-sach-vna-bay-trua-ve-toi | WingsPass và WingsCare, thay một thẻ bằng WingsPlus nếu khách đi đoàn |
| WingSide | wingside.vn | /about-us | Dịch vụ sân bay WingsPass |
| WingsPlus | wingsplus.vn | /mice | Hồ sơ và dự án WingsGroup |
| WingsPass | wingspass.wingsgroup.vn | /bang-gia | Quyền lợi WingsCare |
| WingsCare | wingscare.wingsgroup.vn | /quyen-loi | Tour WingsGo khi khách đang lên kế hoạch, ẩn trong luồng yêu cầu bồi thường |

**Máy tính** — Đặt liên kết WingsGroup và nút Hệ sinh thái cạnh điều hướng hiện hành. Mở bảng gồm logo, tên, một dòng dịch vụ và dấu đang xem. Logo site vẫn về trang chủ nội bộ. Footer có năm liên kết trực tiếp và chỉ hiện Hồ sơ năng lực khi trang HTML đã xuất bản.

**Điện thoại** — Đặt một nút Hệ sinh thái trên thanh đầu trang, ngoài menu nội bộ. Trên năm site dịch vụ, đặt WingsGroup đầu bảng chọn và ghi nhãn ngôn ngữ từng đích. Chạm đích lần hai đi thẳng, tránh lồng menu. Có nút đóng, hỗ trợ Esc, giữ vị trí khi quay lại. Dùng cùng tab với liên kết web. Kiểm tra vùng chạm và xung đột thanh gọi nhanh.

**Ngôn ngữ** — Giữ locale nếu URL đích đã xuất bản. Nếu thiếu, ghi rõ ngôn ngữ đích trước khi chuyển, ưu tiên EN cho khách quốc tế khi có, sau đó dùng bản mặc định hợp lệ. Thử WingSide VI/EN/IT/ES/PT và các locale được bật từng site. Đích ngừng hoạt động phải được ẩn, ghi lỗi thiếu chiều khi nghiệm thu.

## Bảy mẫu cần thiết kế

| Mẫu | Thứ tự nội dung và hành động | Nguồn PDF |
|---|---|---|
| Nâng cấp / | Ảnh chủ đạo, Khám phá dịch vụ và Xem hồ sơ, 5 thẻ, pháp nhân, năng lực, dự án, liên hệ | 1, 4–5, 7, 12, 15 |
| Nâng cấp /ve-wingsgroup | Quan hệ VietWings và các thương hiệu, thư ngỏ, đội ngũ, giấy phép có chứng cứ, liên hệ | 3–5, 7, 13–16 |
| Nâng cấp /he-sinh-thai | Chọn theo nhu cầu, 5 thẻ kèm mô tả và nút đi thẳng, lối về hồ sơ | 4–6 |
| Nâng cấp /nang-luc-dich-vu | Duy trì quy trình bốn bước đang live, minh họa vận hành, MICE, dự án, tư vấn | 6–7, 12–15 |
| Mới /ho-so-nang-luc | Tóm tắt HTML, mục lục neo, phạm vi, năng lực, dẫn chứng, bản tải có phiên bản, hỏi đoàn | 1–16 |
| Mới /du-an-tieu-bieu | Lưới ảnh, tên tuyến, loại chương trình, chi tiết và liên hệ. Chưa có dự án đủ căn cứ thì ẩn mục | 8–12 |
| Mới /du-an-tieu-bieu/[slug] | Ảnh, bối cảnh, lịch trình, tổ chức, kết quả có nguồn, thư viện, CTA sang /request-proposal trên WingsPlus | 8–12 |

Mỗi mẫu có bản desktop và mobile. Kiểm tra xung đột slug trước khi tạo. Giữ menu nội bộ và URL đang có. Đặt dự án và hồ sơ dưới mục Năng lực. Đưa chứng nhận vào phần giới thiệu và gắn ảnh hoạt động vào từng hồ sơ phù hợp.

## Điều kiện triển khai và nghiệm thu

- Dùng khả năng sẵn có của Pages, Posts, Media và đích công khai E09. Giữ siteField, quyền và lọc bản xuất bản theo site. Chỉ dùng URL công khai đã kiểm tra. Tách cache theo site và locale, thử đổi đích và thu hồi nội dung. Tham vấn trước quyết định kiến trúc hoặc đổi luồng dữ liệu.
- Kiểm 6 × 5 × 2 thiết bị × 2 điểm vào = 120 ca bộ chọn. Mỗi ca vào thẳng URL nguồn và đến đúng host hợp lệ trong tối đa hai thao tác. Kiểm riêng footer, trang chiến dịch, nội dung đa ngôn ngữ, form và các mẫu mới. Chuẩn bị tự động hóa từ US-132. Ngoài ma trận cơ sở, kiểm thêm 25 cặp gồm năm ngôn ngữ WingSide × năm đích. Đo thời gian loại liên kết cũ trên sáu host theo giới hạn cache được ghi trước khi triển khai.
- Gợi ý theo tuyến hoặc trường CMS rõ nghĩa. Ẩn thẻ nếu thiếu tín hiệu hoặc trong luồng bồi thường. Đo riêng theo đồng ý tại từng site, kiểm bốn tổ hợp nguồn và đích. Đợt đầu để trống quy kết liên miền, loại mã nối phiên khỏi URL.
- Tách trạng thái HTML, tệp PDF và danh sách dự án. Ẩn mọi liên kết tới trang nháp. Nếu tệp thiếu hoặc lệch phiên bản thì chỉ cho đọc web. Ẩn cả menu và thẻ dự án khi hết bài xác thực. Kiểm xuất bản và thu hồi độc lập từng phần.
- Trên bảy mẫu, kiểm canonical theo URL công khai, hreflang đối ứng cho bản dịch đã xuất bản, sitemap và dữ liệu cấu trúc phù hợp. Loại URL nháp và URL đã thu hồi khỏi các danh sách này. PDF có URL phiên bản và HTTP Link canonical về HTML.
- Đối chiếu tất cả ảnh và trường thông tin với [bảng nguồn](pdf.md). Chặn công bố riêng phần thiếu chứng cứ. Lưu bằng chứng, kết quả rà soát độc lập và thử quay lại phiên bản trước theo từng US trước khi đóng.
