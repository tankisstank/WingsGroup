# Lịch Việt Nam — phương án khối cơ quan nhà nước 2026–2027

## Phạm vi và xác nhận

Người dùng xác nhận trong hội thoại ngày04/11/2026: “xác nhận phương an khối cơ quan nhà nước”. Dữ liệu [calendar-vn-public-sector-2026-2027.json](calendar-vn-public-sector-2026-2027.json) là mảng `calendars` để ghép vào policy WingsGo hiện hữu, giữ nguyên routes/ID tour/ngưỡng. `confirmedBy` ghi đúng quyết định người dùng, không giả tên tài khoản CMS hay hai người phê duyệt. `confirmedAt` là thời điểm chuẩn bị dữ liệu sau xác nhận; không khai là thời điểm Bộ Nội vụ ký văn bản.

Dùng lịch nghỉ của khối nhà nước làm tham chiếu theo quyết định trên. Giữ AC3: loại mọi thứ Bảy/Chủ nhật, kể cả thứ Bảy được Nhà nước bố trí làm bù. Do vậy đây là lịch tính thời gian chuẩn bị US094, không phải công cụ tính công/lương pháp lý.

Mảng `holidays` chứa ngày lễ, kể cả lễ trùng cuối tuần; `substituteHolidays` chứa ngày nghỉ bù và ngày được nghỉ do hoán đổi. Không đưa các cuối tuần thường vào hai mảng; bộ đếm đã tự loại chúng.

## Ngày đã đối chiếu

| Dịp | 2026 | 2027 |
|---|---|---|
| Tết Dương lịch | Lễ01/01; nghỉ hoán đổi02/01 | Lễ01/01 |
| Tết Âm lịch | Lễ16–20/02 | Lễ04–08/02; bù09–10/02 |
| Giỗ Tổ Hùng Vương | Lễ26/04 (Chủ nhật); bù27/04 | Lễ16/04 (thứ Sáu) |
| Chiến thắng / Quốc tế Lao động | Lễ30/04 và01/05 | Lễ30/04 và01/05 (thứ Bảy); bù03/05 |
| Quốc khánh | Lễ01–02/09; nghỉ hoán đổi31/08 | Lễ02–03/09 |
| Ngày Văn hóa Việt Nam | Lễ24/11, không nghỉ thêm23/11 | Lễ24/11 theo ngày nghỉ hằng năm |

2026:12 ngày lễ +3 ngày nghỉ bù/hoán đổi. 2027:12 ngày lễ +3 ngày nghỉ bù. Lễ trùng cuối tuần không bị trừ hai lần. Ngày làm bù10/01 và22/08/2026 đều là thứ Bảy, không tính theo AC3. Không dùng đề xuất nghỉ4ngày21–24/11/2026: văn bản cuối duyệt1ngày24/11. Không dùng đề xuất Tết2027 nghỉ10ngày: thông báo cuối chọn04–10/02.

## Nguồn gốc

Các URL là tài liệu gốc hoặc bài công bố của cơ quan nhà nước; `sourceUrl` trong từng calendar chỉ là nguồn chính, cần giữ danh mục bổ sung này để audit đủ cả năm.

1. Bộ Nội vụ, Thông báo9441/TB-BNV ngày16/10/2025: Tết2026 lễ16–20/02; Quốc khánh01–02/09; hoán đổi31/08 sang22/08. Công bố: https://baochinhphu.vn/bo-noi-vu-thong-bao-lich-nghi-tet-am-lich-va-nghi-le-quoc-khanh-nam-2026-102251017095507785.htm
2. Thông báo hoán đổi Tết Dương lịch2026 theo12729/VPCP-KGVX ngày25/12/2025: nghỉ02/01, làm bù10/01. PDF: https://xdcs.cdnchinhphu.vn/446259493575335936/2025/12/25/1-cv-thong-bao-nghi-tet-duong-lich-2026-tr-1-17666367720451361846420.pdf
3. Giỗ Tổ2026 ngày26/04, nghỉ bù27/04 và30/04–01/05: https://xaydungchinhsach.chinhphu.vn/lich-nghi-le-gio-to-hung-vuong-30-4-1-5-quoc-khanh-2-9-nam-2026-119260222115822151.htm
4. Quốc hội, Nghị quyết28/2026/QH16 ngày24/04/2026, hiệu lực01/07/2026; Điều2 quy định24/11 hằng năm nghỉ hưởng lương. PDF: https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/4/nq28phattrienvanhoa.pdf
5. Văn phòng Chính phủ10065/VPCP-KGVX ngày02/10/2026: duyệt Tết2027 nghỉ7ngày, Quốc khánh4ngày, Văn hóa2026 nghỉ1ngày: https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/9/10065_vpcp-kgvx_02102026_1-signed.signed.pdf
6. Bộ Nội vụ11483/TB-BNV ngày09/10/2026: Tết2027 nghỉ04–10/02, Quốc khánh02–05/09 (lễ02–03/09): https://xaydungchinhsach.chinhphu.vn/de-xuat-2-phuong-an-nghi-tet-nguyen-dan-2027-tet-dinh-mui-11926080513033257.htm
7. Giỗ Tổ2027 ngày16/04 tức10/03 âm lịch, thông tin Bộ VHTTDL: https://dangcongsan.org.vn/bovhttdl/tin-tuc-hoat-dong/gio-to-hung-vuong-nam-2027-to-chuc-cac-hoat-dong-xuyen-suot-ca-nam.html
8. Bộ LĐTBXH giải thích Điều111–112: trùng nghỉ hằng tuần thì bù ngày làm việc kế tiếp. Từ01/05/2027 (thứ Bảy), kế tiếp03/05 (thứ Hai); đây là ngày suy ra từ quy tắc và lịch tuần, không giả có thông báo hoán đổi riêng: https://baochinhphu.vn/can-cu-xac-dinh-thoi-gian-lam-them-gio-102250116110252383.htm

## Áp dụng

Chỉ thay `calendars` trên policy đúng site WingsGo, snapshot giá trị cũ trước ghi, đọc lại và dừng khi có conflict. Không thay routes hay ghi dữ liệu tour. Hiện chỉ áp dụng/rehearsal database candidate riêng; chưa ghi CMS production. Kiểm tra thông báo điều chỉnh mới trước phát hành và cập nhật năm2028 khi có căn cứ; không suy diễn lịch Tết các năm khác.
