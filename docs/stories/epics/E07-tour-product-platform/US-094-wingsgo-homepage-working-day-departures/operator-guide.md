# US-094 — hướng dẫn cấu hình production

Đã phát hành source8054e258 ngày04/11/2026; WingsGo settings16 đang dùng lịch2026–2027 đã duyệt. Editor/admin cập nhật khi có thông báo chính thức mới; không cần chờ thông báo tương lai để duy trì release hiện tại. Evidence và snapshot/rollback cụ thể: [production-release-20261104.md](production-release-20261104.md).

## Nơi nhập

CMS → **Cấu hình site** của **WingsGo** → `homepageDeparturePolicy`, dùng trình sửa JSON có sẵn. Editor được phân quyền site WingsGo hoặc admin/site-manager có thể cập nhật và xác nhận lịch nghỉ. Editor chỉ sửa chính sách này; các cấu hình site khác ở chế độ chỉ đọc. Editor không tạo hoặc xóa cấu hình site. Metadata trách nhiệm không công khai qua API. Không nhập mật khẩu hoặc liên hệ cá nhân nhạy cảm.

Chính sách chỉ áp dụng khối “Lịch khởi hành sắp tới” của homepage VI/EN. Trang lịch đầy đủ, catalog và quyền tư vấn giữ quy tắc hiện hữu.

## Tuyến

`version: 1`, mảng `routes` gồm:

| Thuộc tính | Cách dùng |
| --- | --- |
| key | Mã tuyến duy nhất, ổn định |
| labelVi / labelEn | Tên tuyến hiển thị VI/EN |
| minimumWorkingDays | Số nguyên ngày chuẩn bị: khởi đầu Malaysia/Singapore/Thái Lan7, tuyến khác14 |
| markets | Market hiện hữu, ví dụ japan/korea/china/thailand |
| tourProductIDs | ID số nguyên dương tour WingsGo lấy từ URL editor tour; chuỗi phải là thập phân chuẩn như123, không dùng011/11.0/11e0/0xB hoặc ID departure |

Malaysia/Singapore dùng ID tour khi chưa có market riêng. Tuyến mới có thể dùng market hiện hữu hoặc ID cụ thể, không cần đổi enum. Một tour gán bằng ID sẽ theo tuyến đó trước nhóm market. Không trùng key/market hoặc gán cùng tour vào hai tuyến. Tuyến nhiều nước dùng **một mốc chung**, không tự cộng hoặc suy ra từ tên tour.

Ví dụ dưới đây chỉ minh họa; phải thay123 bằng ID tour WingsGo thực tế:

```json
{
  "key": "combined-route",
  "labelVi": "Tuyến kết hợp",
  "labelEn": "Combined route",
  "minimumWorkingDays": 14,
  "markets": [],
  "tourProductIDs": [123]
}
```

## Lịch nghỉ và trách nhiệm

Mảng `calendars` gồm `year`, `holidays`, `substituteHolidays`, `sourceUrl`, `preparedBy`, `confirmedBy`, `confirmedAt`.

- Ngày nghỉ dùngYYYY-MM-DD, đúng năm khai báo. Không trùng phần tử năm; ngày trùng lễ/nghỉ bù chỉ loại một lần.
- Người chuẩn bị cập nhật đủ lễ/nghỉ bù; người được giao xác nhận đối chiếu nguồn, nhập nhãn trách nhiệm và thời điểm ISO đầy đủ có múi giờ, ví dụ `2026-11-04T19:00:00+07:00` hoặc `2026-11-04T12:00:00Z`; không dùng giờ24:00 hoặc datetime thiếu offset.
- Các nhãn là **tuyên bố vận hành trong quyền CMS**, không chứng minh hệ thống đã xác thực hai người phê duyệt.
- Có thể lưu thông tin còn chờ xác nhận, nhưng lịch đó chưa được dùng để chọn đợt trên homepage. Timestamp xác nhận trong tương lai không hợp lệ cho lựa chọn.
- Khoảng chuẩn bị qua năm cần đủ lịch đã xác nhận của các năm liên quan.
- Người dùng đã xác nhận phương án khối cơ quan nhà nước ngày 04/11/2026. Candidate có bundle nguồn công khai cho 2026–2027 tại `calendar-vn-public-sector-2026-2027.json`; `calendar-sources.md` ghi nguồn bổ sung, ngày nghỉ bù và các đề xuất bị loại. Đây là xác nhận lựa chọn vận hành của người dùng, không phải xác thực hai người hay thông báo chính thức mới. Chỉ đưa dữ liệu vào production sau backup, đối chiếu lại thông báo mới nhất và được cho phép phát hành.

## Kết quả và thời gian có hiệu lực

Đếm thứ Hai–thứ Sáu **nằm giữa** hôm nay và ngày đi theo giờ Việt Nam, loại hai đầu, cuối tuần/lễ/nghỉ bù. Không tính thứ Bảy dù có lịch làm bù. Đủ đúng mốc được chọn.

Lọc đủ điều kiện công khai và đủ mốc rồi ưu tiên **nổi bật → ngày gần nhất**. Nhãn sắp hết chỗ không vượt thứ tự này. Đợt đầu tour thiếu mốc thì xét đợt sau. Giá, hãng bay và CTA thuộc đúng đợt được chọn.

Thiếu lịch đã xác nhận hoặc không có đợt phù hợp: hiện thông báo và **Xem toàn bộ lịch**, không lấp bằng đợt sát ngày. Lựa chọn tính lại ở request mới sau khi cấu hình đã lưu hoặc sang ngày Việt Nam; tab đang mở cần reload. Không cần editor lưu lại tour để kích hoạt ngày mới.

## Đối chiếu khi vận hành

1. Lưu cấu hình bằng tài khoản đúng site, xử lý lỗi validation nếu có.
2. Mở homepage VI/EN, đối chiếu tuyến/ngày/giá/CTA.
3. Kiểm trường hợp thiếu năm/chưa xác nhận/không đủ mốc và đường xem toàn bộ lịch.
4. Kiểm đợt sát ngày vẫn ở lịch đầy đủ nếu đủ điều kiện công khai hiện hữu.
5. Đổi mốc/nổi bật/lịch nghỉ rồi reload để xác nhận kết quả mới.

Lưu chính sách không publish tour hoặc xác nhận tồn chỗ. Release cần migration, backup và kiểm ARM64 theo runbook; đợt04/11 đã hoàn tất các bước này trước activation.

## Áp dụng và rollback

1. Trước phát hành, backup PostgreSQL mã hóa và restore thử thành công, export riêng `homepageDeparturePolicy` từng site; ghi nhận giá trị cũ/hash và người sửa. Dùng bundle 2026–2027 đã được người dùng xác nhận, không dùng fixture QA.
2. Chạy migration đã đăng ký `20261104_120000_homepage_departure_policy` theo runbook VPS ARM64, kiểm cột nullable và cấu hình tenant khác không đổi. Trước cutover, dùng operations image đúng candidate nạp policy đầy đủ cho WingsGo qua Payload, so sánh snapshot dưới row lock; giữ routes đang có, dừng nếu editor đã sửa.
3. Xóa cache settings đúng tenant/locale sau commit, chạy candidate ARM64 với namespace cache riêng và đối chiếu VI/EN theo policy thật trước khi chuyển traffic. Nếu chọn sai đợt, metadata rò rỉ, lỗi CTA hoặc lịch đầy đủ bị ảnh hưởng thì không cutover; sau cutover kiểm lại cùng điều kiện và rollback image cũ nếu thất bại. Editor/admin tiếp tục quản lý lịch bằng CMS sau phát hành.
4. Rollback nội dung: đọc lại current policy, so với snapshot sau áp dụng để tránh ghi đè thay đổi editor; chỉ restore policy của đúng SiteSettings record sau khi xử lý conflict. Dữ liệu tour không nằm trong rollback này.
5. Rollback code: đưa code cũ vào trước; có thể giữ cột nullable. Chỉ chạy migration down sau backup policy, vì down xóa toàn bộ dữ liệu trong cột mới. Không chạy down khi code mới vẫn truy vấn cột.

Các đợt phát hành tiếp theo vẫn phải theo `docs/runbooks/oracle-vps-arm64-deployment.md`; build local riêng lẻ không thay bằng chứng Linux ARM64/production.
