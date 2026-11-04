# US-094 — Chọn lịch khởi hành trang chủ theo ngày làm việc

## Status

`in_progress` — bắt đầu triển khai candidate ngày **04/11/2026**; yêu cầu gốc lập ngày **02/11/2026**. Chưa phát hành production.

## Lane

`normal` cho yêu cầu gốc; triển khai có thêm JSON nullable trong SiteSettings và quyền editor giới hạn field. Hai checkpoint Codex độc lập đã rà thiết kế; nghiệm thu ứng dụng cần test, PostgreSQL rehearsal và browser preview.

## User Story

Là editor WingsGo, tôi muốn khối **“Lịch khởi hành sắp tới” trên trang chủ**
tự chọn đợt còn đủ thời gian chuẩn bị hồ sơ theo từng tuyến, đồng thời cho
phép ưu tiên đợt nổi bật, để khách được giới thiệu lịch phù hợp mà editor không
phải chọn lại mỗi ngày.

## Product Contract

### 1. Phạm vi hiển thị

- Áp dụng cho khối “Lịch khởi hành sắp tới” trên trang chủ WingsGo, ở VI và EN.
- Đợt sát ngày vẫn được xem trong lịch đầy đủ; khách vẫn liên hệ sale tư vấn.
- Đây là quy tắc lựa chọn để giới thiệu trên trang chủ. Yêu cầu này không thay
  đổi quyền gửi yêu cầu tư vấn hoặc quy tắc giữ chỗ ở các trang khác.
- Thời gian chuẩn bị là quy định nghiệp vụ của WingsGo, không phải cam kết
  thời gian cấp visa hoặc bảo đảm khách đủ điều kiện nhập cảnh.

### 2. Mốc chuẩn bị theo tuyến

| Nhóm tuyến ban đầu | Số ngày làm việc tối thiểu |
|---|---:|
| Malaysia, Singapore, Thái Lan | 7 |
| Các tuyến còn lại trong yêu cầu ban đầu | 14 |

Editor thiết lập được tuyến/nhóm tuyến và mốc chuẩn bị tương ứng. Danh sách
trên là cấu hình khởi đầu, không đóng phạm vi vào các quốc gia này. Có thể
bổ sung châu Âu, châu Mỹ hoặc tuyến khác với mốc riêng mà không đổi quy tắc
nghiệp vụ chung.

Với tuyến kết hợp nhiều quốc gia, editor đặt **một mốc chung cho cả tuyến**;
không tự suy ra bằng cách ghép tên tour hoặc lấy mốc từng nước.

“Tuyến/nhóm tuyến” ở đây là khái niệm nghiệp vụ; chưa quyết định nó tương ứng
với trường, collection hay thành phần giao diện nào trong hệ thống.

### 3. Đếm ngày làm việc

- Xác định ngày hiện tại và ngày khởi hành theo lịch Việt Nam.
- Chỉ đếm các ngày **nằm giữa** hai ngày này: không tính ngày hiện tại và
  không tính ngày khởi hành.
- Ngày được đếm phải là thứ Hai–thứ Sáu, không thuộc ngày lễ Việt Nam hoặc
  ngày nghỉ bù lễ trong lịch đã được xác nhận cho năm tương ứng.
- Một ngày đồng thời thuộc nhiều loại nghỉ chỉ bị loại một lần.
- Đợt đủ mốc khi số ngày đếm được **lớn hơn hoặc bằng** mốc của tuyến.
  Đủ đúng 7 hoặc 14 ngày được chọn; thiếu một ngày không được chọn.
- Thứ Bảy/Chủ nhật luôn bị loại theo yêu cầu đã chốt, kể cả có lịch làm bù.

### 4. Chọn đợt để giới thiệu

Trong mỗi tuyến/nhóm tuyến được giới thiệu:

1. Xét các đợt hiện đủ điều kiện hiển thị theo quy tắc công khai/thương mại
   hiện có của WingsGo; áp thêm điều kiện đủ thời gian chuẩn bị.
2. Nếu có đợt được editor đánh dấu nổi bật trong tập đủ điều kiện, chọn đợt
   có ngày khởi hành gần nhất trong nhóm nổi bật. Đợt nổi bật xa hơn vẫn được
   ưu tiên so với đợt thường gần hơn.
3. Nếu không có đợt nổi bật đủ điều kiện, chọn đợt đủ điều kiện gần nhất.
4. Cờ nổi bật không vượt qua mốc thời gian. Nhãn “sắp hết chỗ” không tạo ưu
   tiên cao hơn thứ tự nổi bật rồi gần nhất đã chốt.
5. Xét các đợt tiếp theo của cùng tour khi đợt gần nhất không đủ mốc; không
   loại cả tour chỉ vì đợt đầu không đủ điều kiện.
6. Nếu không có đợt đủ điều kiện, hiển thị thông báo và nút **“Xem toàn bộ
   lịch”**. Không lấy đợt sát ngày, lịch quá khứ hoặc đợt không hợp lệ để lấp chỗ.

### 5. Thay đổi theo ngày và theo editor

- Khi sang ngày mới theo lịch Việt Nam, lựa chọn được xét lại theo số ngày
  chuẩn bị còn lại, không cần editor lưu lại tour để kích hoạt.
- Khi editor thay mốc tuyến, cờ nổi bật hoặc lịch nghỉ đã xác nhận, kết quả
  được xét lại theo cấu hình hiện hành; việc công bố vẫn theo quyền hiện có.
- Ngày, hãng bay, giá/tình trạng công khai và ngữ cảnh liên hệ của thẻ lịch
  phải thuộc đúng đợt được chọn; không lấy giá của đợt khác ghép vào thẻ.

### 6. Trách nhiệm lịch nghỉ

Đơn vị vận hành phải chỉ định người cập nhật và người xác nhận lịch lễ/nghỉ
bù hằng năm, bao gồm các năm đi qua trong khoảng chuẩn bị. Chưa có cá nhân
cụ thể được chỉ định trong hội thoại. Lịch thực tế cần có nguồn đối chiếu
và được xác nhận trước khi dùng để vận hành.

Nếu lịch năm cần dùng còn thiếu/chưa được xác nhận, cách cảnh báo và xử lý
lựa chọn phải được chốt khi đánh giá giải pháp; không coi lịch thiếu là đã
được kiểm chứng. Đây là điểm còn mở về vận hành, không thay đổi quy tắc đếm.

## Current Behavior

Theo source đã đọc khi lập story: trang chủ dùng `WingsGoHomepageSections`
và `getPriorityMarketDeparture`; ưu tiên “sắp hết chỗ”, rồi nổi bật, rồi ngày.
Chưa có mốc chuẩn bị theo ngày làm việc. Trang chủ đang có các thẻ thị trường
cố định; yêu cầu cấu hình tuyến mới cần được đánh giá ở bước giải pháp.

`market` có Thái Lan riêng, Malaysia/Singapore chưa có key riêng. Story này
không quyết định mở enum market hay dùng cấu trúc cấu hình khác.

## Acceptance Criteria

- AC1: Chỉ áp dụng lựa chọn mới ở khối trang chủ WingsGo.
- AC2: Cấu hình mốc chuẩn bị cho tuyến và tuyến kết hợp.
- AC3: Đếm đúng ngày làm việc giữa hai ngày, loại ngày nghỉ.
- AC4: Chỉ giới thiệu đợt còn đủ mốc chuẩn bị của tuyến.
- AC5: Ưu tiên nổi bật đủ mốc, rồi chọn đợt gần nhất.
- AC6: Hiện thông báo và lối xem lịch khi không có đợt phù hợp.
- AC7: Tự xét lại khi sang ngày hoặc dữ liệu nghiệp vụ đổi.
- AC8: Giữ lịch sát ngày và luồng tư vấn trong lịch đầy đủ.
- AC9: Giữ đúng đợt, ngôn ngữ và phạm vi site khi hiển thị.
- AC10: Xác nhận lịch nghỉ và trách nhiệm cập nhật hằng năm.

## Chi tiết nghiệm thu

Mười tiêu chí trên được diễn giải bằng tình huống và bằng chứng mong đợi tại
[validation.md](validation.md). Hiện không tiêu chí nào có proof implementation.

## Relevant Product Docs

- [Tour Product Platform](../../../../product/tour-product-platform.md).
- [Tour Editorial Operations](../../../../product/tour-editorial-operations.md).
- [US-093 — lịch đầy đủ](../US-093-wingsgo-departure-schedule-v2/overview.md).
- [US-092 — catalog](../US-092-wingsgo-tour-catalog-v2/overview.md), chỉ tham
  chiếu để phân biệt dải “Sắp cất cánh” ngoài phạm vi yêu cầu này.

## Non-Goals

- Triển khai code, schema, migration, API hoặc thay đổi thiết kế CMS/UI.
- Áp mốc mới cho catalog “Sắp cất cánh”, trang lịch đầy đủ hoặc các site khác.
- Chặn tư vấn/đặt chỗ toàn hệ thống vì thiếu mốc chuẩn bị của khối trang chủ.
- Tự tra cứu điều kiện visa theo quốc tịch khách hoặc tự suy đoán tuyến từ tên tour.
- Chốt số thẻ, bố cục, cơ chế lưu cấu hình hay cách tích hợp lịch lễ.

## Theo dõi và bước tiếp theo

- Intake #175; Harness `planned`, bốn proof `0`; WingsGo/E07 trên Plane.
- Ngày 02/11/2026 là mốc lập yêu cầu, không phải deadline triển khai/nghiệm thu.
- Sau khi review story: đánh giá giải pháp, chốt các điểm vận hành còn mở và
  thực hiện consultation theo AGENTS nếu đề xuất thay schema/kiến trúc.
- Nếu nhiều đợt cùng loại ưu tiên và cùng ngày, tie-break cụ thể để bước giải
  pháp xác định; không đổi nguyên tắc ưu tiên ngày đã chốt.

## Quyết định triển khai — 04/11/2026

- Một JSON không localized `homepageDeparturePolicy` trong SiteSettings; native JSON editor, một cột PostgreSQL nullable, không tạo collection hay đổi market enum.
- Editor WingsGo được phân quyền hoặc admin/site-manager cập nhật và xác nhận lịch; editor chỉ sửa field chính sách trên record site của mình. Xác nhận là khai báo trách nhiệm vận hành, không phải luồng hai người phê duyệt được xác thực.
- Lịch 2026–2027 theo phương án khối cơ quan nhà nước đã được người dùng xác nhận ngày 04/11/2026, đối chiếu nguồn công khai và chỉ áp dụng vào candidate local; chưa dùng cho production. Lịch thiếu/chưa xác nhận vẫn làm khối homepage không chọn đợt và giữ liên kết lịch đầy đủ.
- Ưu tiên ID tour chỉ định trước market; tính lại mỗi request theo ngày Việt Nam và settings mới. Lịch đầy đủ/catalog giữ nguyên.
- Xem [operator-guide.md](operator-guide.md) để nhập cấu hình. Run và kiến trúc: `us094-implementation-20261104/plan.md`; chỉ candidate, chưa push/deploy.
