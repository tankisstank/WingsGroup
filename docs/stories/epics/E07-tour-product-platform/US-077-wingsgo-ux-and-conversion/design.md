# Design — US-077

## Constraints

- Payload là nguồn dữ liệu tour, departure, Page và lead; dùng collection,
  query, form-submissions queue và site-scope đang có.
- Không tạo collection CRM/booking hoặc dependency mới.
- Không đổi schema/API theo hướng phá vỡ submission cũ. Field mới là optional
  và client context phải được server resolve/validate.
- Chỉ render nội dung WingsGo ở site WingsGo; common components phải giữ nguyên
  hành vi WingsSide/WingsGroup.
- Mọi giá/chỗ cần dựa trên freshness (`verifiedAt`/`expiresAt`) và trạng thái
  departure. Không suy diễn “còn chỗ” hay giá.

## Data and Lead Contract

- `TourDepartures`: optional `originalPrice`, `loyaltyPoints`, `flightNumber`
  và `tourClass`; không thay `priceFrom`/giá hiện tại. Giá gốc phải lớn hơn giá
  ưu đãi mới được gạch ngang.
- `TourProducts`: quan hệ PDF itinerary có thể để trống; nếu có, chỉ chấp nhận
  media PDF và tải từ URL Payload hiện tại.
- Lead context chỉ cho phép các khóa cần thiết: `intent`, `tourId`, `tourSlug`,
  `departureId`, ngày khởi hành đã resolve, `discovery` và `source`. API xác
  minh site/tour/departure liên quan, trạng thái và dữ liệu public; không tin
  ngày/giá do browser tự gửi.
- Context được lưu trong `form-submissions` hiện tại và đưa qua queue/email
  hiện tại nếu task queue hỗ trợ; không đổi người nhận hoặc tự thêm webhook,
  Google Sheets hay SaaS mới.
- Form liên hệ hiện hữu và form ngắn trên trang tour WingsGo dùng chung API
  lưu tour/departure context. Chỉ hiển thị trường cần để liên hệ lại và consent
  nếu bắt buộc trên form ngắn. Tour và ngày được điền từ departure đã chọn.

## Rendering

- Reuse `TourItineraryDayDetails`, `ScheduleInteractiveDepartures`, query
  helpers và `wingsGoTourCatalog` hiện có.
- Homepage Hero tái sử dụng `getWingsGoFeaturedTours` từ Page `/tour`; hiển
  thị tối đa ba mini-card thương mại có thumbnail ảnh, badge ưu đãi (nếu có từ CMS),
  tiêu đề, ngày/hãng bay và giá nổi bật, có link về `/tour/[slug]` và nút CTA `/tour`.
- Ngay dưới Hero là khối `Lịch khởi hành sắp tới` (đổi tên từ "Tour đang mở bán")
  hiển thị 3 market cards (Hàn/Nhật/Trung) gắn với lịch bay gần nhất từ `tour-departures`.
- Tiếp theo là khối `🔥 Tour đang được quan tâm nhất` khôi phục lại Grid 4 `WingsGoTourCard`
  đầy đủ ảnh lớn 16:10, badge Hot/ưu đãi, thông tin thị trường, thời lượng, tóm tắt và
  giá mở bán rõ nét, giúp người dùng duyệt sâu mà không bị lặp tiêu đề "Tour đang mở bán".
- Thêm curation qua trường/block CMS tối thiểu, có lọc site và validate tối đa
  bốn tour trang chủ; không tạo nguồn giá trùng lặp.
- Khối lịch trang chủ chọn một departure kế tiếp cho từng thị trường, ưu tiên
  CMS `isFeatured`, sau đó tình trạng giới hạn chỗ và ngày gần nhất; ngày, hãng
  bay và giá mở bán phải lấy từ cùng một record. Mã chuyến bay (`flightNumber`)
  là tùy chọn và hiển thị khi đã có dữ liệu.
- Trạng thái fallback của khối lịch trang chủ: Khi một thị trường chưa có lịch mở
  bán hoàn tất, giao diện hiển thị thông điệp thân thiện với khách hàng "Lịch đang
  cập nhật" và dẫn hướng "Hỏi WingsGo" thay vì dùng thuật ngữ quản trị nội bộ
  "Chưa publish".
- Trang tour hiển thị giá theo tháng năm, không trộn các năm. Departure quá
  hạn/không xác minh sẽ không công bố giá hoặc chỗ.
- Nút “Giữ chỗ ngay” mở native `<dialog>` trên trang chi tiết khi khách bấm và
  truyền ID/ngữ cảnh đã chọn. Đóng dialog trả focus về CTA. Trạng thái thành
  công xác nhận đã nhận yêu cầu tư vấn và đội WingsGo sẽ liên hệ xác nhận chỗ.
- PDF button chỉ xuất hiện khi có PDF hợp lệ; thiếu file không chặn xuất bản
  tour hay nghiệm thu kỹ thuật.

## UI and Localization

- Dùng native date input, form controls hiện có và CSS responsive.
- Header giữ menu gọn trên viewport nhỏ; một hàng ở desktop rộng từ 1280px.
- Giữ locale VI/EN theo contract site hiện tại. Không hard-code locale switch
  href hoặc sửa copy chung của site khác.
- Cung cấp focus-visible, Escape/đóng dialog, label/error gắn với trường và
  layout không tràn ngang tại 390px.

## Open Implementation Decisions

- Trước khi đổi collection: kiểm tra field hiện hữu và schema đã đổi ở workspace;
  thêm migration chỉ khi Payload yêu cầu và rehearsal được rollback.
- Nếu curation đã có field CMS tương đương, tái sử dụng thay vì thêm field.
- Nếu queue/email không có hợp đồng truyền lead context an toàn, lưu context
  vào submission và chỉ bổ sung tối thiểu cho template hiện hữu.
