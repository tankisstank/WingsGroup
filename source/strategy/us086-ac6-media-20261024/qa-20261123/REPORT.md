# AC6 · Tour 7C mobile và giữ chỗ khi CMS xử lý ảnh

**WGCORE-223 còn Đang thực hiện.** Kiểm trực tiếp ngày 23/11/2026 xác nhận production phục vụ `5be32d77`, readiness đạt và container có 0 restart. Image ARM64 `389f745f` có sẵn trên VPS. Dữ liệu trong bảng dưới là QA cô lập. [Readback production](production.json)

## Lead và CMS

Trên `777ff758` với libvips một luồng, đủ 20 cặp cùng watermark. Tất cả lead chậm hơn khi xử lý media. P95 từ lúc gửi POST tới khi nhận JSON 202 tăng từ 556,14 lên 2.774,41 ms (+398,87%, gate ≤20%). Upload p95 9,37 s và replace p95 8,60 s đều đạt ngân sách 15 s. RSS cao nhất của PID app bằng 17,18% giới hạn. Hai site dùng hai định dạng ảnh khác nhau. Dữ liệu chưa tách được chi phí CPU, hàng đợi libuv và DB. [20 cặp](p95-777ff758.json)

Trên `389f745f`, pilot dùng cùng proxy QA, Postgres/Redis clone và cặp tour 127/đợt 198. Cấu hình chia hai instance dành 0,5 CPU/600 MiB cho lead, 1 CPU/1.200 MiB cho CMS. Cấu hình chung dùng 1,5 CPU/1.800 MiB. Cùng số request submit/tra cứu trạng thái đã tới proxy, nhận đúng receipt, lưu hai khóa riêng; cả hai fixture đã dọn. Readiness QA báo DB/Redis up; SMTP và worker gửi thư bị tắt trong fixture.

| Một cặp pilot upload WingsGo | App chung | Tách lead/CMS |
| --- | ---: | ---: |
| Lead lúc rảnh | 557 ms | 1.405 ms |
| Lead khi upload | 2.468 ms | 551 ms |
| Upload | 9,12 s | 12,23 s |
| Tổng đỉnh RSS PID app / ngân sách app | 15,27% | 24,21% |

Lead đầu tiên trong cả hai nhánh pilot được gửi lúc rảnh. Kết quả tách instance có thể chịu ảnh hưởng khởi tạo lạnh. Phép xác nhận đảo thứ tự, so p95 tuyệt đối và tỉ lệ, dự kiến 20 nhóm cho mỗi cấu hình. Theo dõi riêng 10 upload và 10 replace. Pilot chưa đủ kết luận p95 hay duyệt thay đổi production. [Pilot](pilot-389f745f.json)

## Tour 7C mobile

Phát lại đủ 20 trace đã lưu của thí nghiệm chia JS, tái lập LCP mô phỏng gốc từng trace trong 0,01 ms. Năm trace `389f745f` có LCP Chrome quan sát trung vị 1.931 ms, LCP Lighthouse mô phỏng 5.220 ms, CLS từng lượt bằng 0. Nhiễu A/A của LCP mô phỏng là 204,38 ms.

Chỉ giảm byte truyền trong chunk `3841-70eb45bfc37afc36.js` theo 50.712 byte Lighthouse ước tính chưa dùng tạo mức giảm 300 ms theo trung vị cặp (từng lượt 300, 225, 300, 300, 225 ms). Đây là độ nhạy mô hình; các module dùng trong tương tác vẫn phải được giữ. Sau ánh xạ mã, thử riêng factory của trình duyệt lịch khởi hành: mức giảm ước tính theo gzip khoảng 14 KiB, LCP giảm 75, 75, 75, 150, 75 ms, dưới nhiễu A/A. **Chưa chứng minh được lợi ích của việc tách riêng module lịch.** Kết thúc giả thuyết này; chưa mở ma trận sáu tuyến. [Sàng lọc chunk](lcp-chunk.json) · [Đối chứng module lịch](lcp-schedule.json)

Kiểm trên CDN sau phát hành, Safari iOS thật và các bước còn lại của AC6.1–10 vẫn cần bằng chứng trên đúng SHA. Kết quả giữ chỗ không chứng minh gửi thư, thay thế đồng thời, phân quyền media, hủy cache hoặc khôi phục sau backfill.

## Kiểm ngày 24/11 trên master và production hiện hành

Rà soát độc lập bản `389f745f` so với `5be32d77` phát hiện P2 về thời gian cache ảnh WingsGroup và P3 về trạng thái CTA giữ chỗ khi giao ngày. Cả hai lỗi đã có ở bản nền. [Biên bản Codex](codex-release-review-389.md)

- `7fd2159c` dùng `no-store` cho lượt đọc ảnh WingsGroup, kể cả hồ sơ cũ có thể được đưa vào quản trị sau này. Test đọc đúng byte khi đã duyệt, thu hồi rồi đọc lại cùng URL nhận 403. Bản sao đã nằm trong cache trước khi phát hành cần kiểm và xử lý riêng.
- `a9fceb74` truyền mốc thời gian render từ máy chủ cho lần hydration đầu, rồi cập nhật theo giờ trình duyệt. Hai ca giao ngày UTC và giờ Việt Nam đều tái hiện lỗi trước khi sửa. Sau sửa, React giữ nguyên hàng chuyến trên DOM và cập nhật quyền giữ chỗ khi qua ngày kinh doanh. Chạy 37 component, 70 unit, TypeScript và `next build --webpack` trên Windows thành công. Log ở `us086-ac6-20261122/media-lead-isolation/review-*` và `tour-midnight-*`. Đang chờ bản ARM64 chứa hai sửa đổi và kiểm lại theo đúng SHA.
- Trên production `5be32d77`, hai tệp MP4 WingsGo có dung lượng 2.287.827 byte trên mobile và 4.305.405 byte trên desktop. Tám GET đoạn đầu và giữa tệp qua origin/CDN đều trả 206, đúng Content-Range, 256 byte và cùng SHA-256 cho từng đoạn. CDN báo BYPASS cả bốn lượt. [Kết quả Range](video-range-5be32d77.json)
- Kiểm kê quan hệ ảnh bìa tour, hero, poster và video của các trang đã xuất bản trong bản sao QA ghi nhận 89 tham chiếu WingsGo và 22 WingsGroup, tất cả đúng site. Trong 65 ảnh WingsGo có 33 thumbnail vượt 50 KiB. Năm ảnh WingsGroup đều đạt ngân sách thumbnail. Với media 1192, Chrome thực tải AVIF 960 px, 125.673 byte cho bìa tour 7C. Thử riêng thumbnail trên cùng nguồn với Sharp 0.34.2 cho PNG 165.074 byte và WebP 22.190 byte, cả hai giải mã thành 300 × 168 px có kênh alpha. Cần kiểm chất lượng và pipeline CMS trước khi backfill. [Danh sách media ID](hero-inventory.json)

Kiểm tiếp cả 33 thumbnail vượt ngân sách bằng pixel ảnh đang phục vụ. Ở quality 80, WebP đạt 29/33. Bốn ảnh dọc 300 × 450 px còn vượt ngưỡng là 1208, 1218, 1235 và 1258. Cố định nguồn theo SHA-256 và chỉ hạ quality xuống 72 đưa bốn ảnh về 43.778–48.494 byte. Kích thước và từng byte alpha khớp. Trong 33 nguồn thumbnail có 32 PNG và một JPEG. Chưa nghiệm thu độ rõ của chữ, chưa thay encoder CMS hoặc chạy backfill. [Kết quả hai lượt](hero-inventory.json)

WGCORE-223 tiếp tục Đang thực hiện. Bản sửa ở master local, production vẫn chạy `5be32d77`.

## 24/11 · Kiểm app `bfc24aa6` trên ARM64

Rà soát sau bản `a9fceb74` phát hiện cache Next Image cho ảnh có thể thu hồi, hộp thoại giữ chỗ WingsGo so ngày theo UTC, và dữ liệu chi tiết WingSide thiếu thời hạn xác minh giá. Ba commit `0769aa9f`, `235bb6a5` và `bfc24aa6` sửa các đường này và ảnh dự phòng trên tên miền chính thức. Kiểm ngày Việt Nam, giá thiếu, giá vừa hết hạn trong lúc hydration và năm URL CMS tuyệt đối. Bộ unit chọn lọc đạt 62/62. Bộ component chạy tuần tự đạt 44/44, sau đó hai suite ảnh và giá WingSide đạt 28/28 trên thay đổi cuối. Một ca phản hồi clipboard hết thời gian khi chạy song song, đạt khi chạy riêng và khi chạy tuần tự. [Ba lượt rà soát](review-to-bfc24aa6.md)

Build app và operations từ cùng source, đối chiếu SHA-256, kiến trúc, revision và từng layer. App đã nạp theo digest và kiểm AVIF bằng Sharp 0.34.2 trên CPU ARM64 thật. Origin QA dùng bản sao PostgreSQL loại dữ liệu lead/job, Redis riêng, mount media chỉ đọc. HTML tour 7C có ảnh bìa và khối giữ chỗ. Bốn lần đọc ảnh đã đối chiếu với đúng byte nguồn. Hai lượt WingsGroup đều trả `no-store`. Fixture đã dọn. Production vẫn phục vụ `5be32d77`, readiness đạt và số restart bằng 0. [Receipt artifact và origin](bfc24aa6-arm64.json)

Sau khi nạp app, VPS còn 465,9 MiB ngoài dự phòng. Riêng bước nạp operations ước cần 2.840,0 MiB, thiếu 2.374,1 MiB. Archive operations đang ở máy build. Còn kiểm CMS/US-077, p95, LCP/TBT/CLS đúng SHA, Safari iOS thật và CDN sau phát hành. Chưa chuyển traffic.

## 24/11 · Tour 7C và giữ chỗ trên bản bfc24aa6

**Tour 7C mobile trượt LCP và TBT trên origin QA ARM64.** Dùng hai image đã xác minh, quota mỗi app 1,5 CPU/1.800 MiB, cùng dữ liệu QA, Chrome 158 và Lighthouse 13.5.0 qua HTTP/2. Đủ 5 cặp A/A, 5 cặp A/B, 20 JSON và 20 HTML Lighthouse kèm trace và DevTools log. Phát lại tái lập LCP mô phỏng và TBT trong 0,01 ms ở cả 20 lượt. Không có request cùng site lỗi hay cảnh báo Lighthouse. Field CWV là N/A. [Số liệu từng lượt, kiểm chức năng và SHA-256 của hồ sơ gốc](tour-7c-bfc24aa6.json)

| Tour 7C ở 390 px | 389f745f | bfc24aa6 | Ngưỡng |
| --- | ---: | ---: | ---: |
| LCP Lighthouse mô phỏng, trung vị | 5.557 ms | 5.646 ms | ≤2.500 ms |
| LCP Chrome quan sát, trung vị | 2.859 ms | 3.091 ms | ≤2.500 ms |
| TBT trung vị | 397 ms | 421,5 ms | ≤200 ms |
| CLS cao nhất | 0,000237 | 0,000237 | ≤0,1 từng lượt |
| Tổng byte tải cao nhất | 811.838 | 813.115 | ≤2 MiB thiết yếu |
| TTFB của 20 GET tuần tự, trung vị / p95 | 767 / 890 ms | 758 / 910 ms | theo baseline |

LCP mô phỏng B chậm hơn ở cả năm cặp. Trung vị chênh lệch trong cặp là 114 ms, dưới nhiễu A/A 126 ms. Chưa chứng minh được cải thiện. Số liệu độc lập 20 GET dùng kết nối HTTP/2 ấm, tất cả trả 200. Lần làm ấm đầu tiên gặp 502 khi tunnel vừa khởi động. Sau khi kiểm readiness ở cả hai upstream, đã lấy đủ 20 mẫu hợp lệ cho mỗi bản.

Ảnh bìa thực tải là AVIF 640 px. Cùng phần tử ảnh trên B, ba trace gán lần vẽ LCP cho ảnh giữ chỗ SVG và hai trace gán cho AVIF. Đối chiếu vùng giữa ảnh với khung hình cuối trong filmstrip, khung hình đầu tiên thấy ảnh thật xuất hiện sau khi tải xong AVIF từ 546 tới 752 ms. Đây là thời điểm lấy mẫu. Phát lại chỉ giảm số byte của bảy bảng biến thể ảnh cho LCP mô phỏng giảm 150 ms ở năm lượt, bằng kết quả giả định bỏ toàn bộ Flight. Đối chứng độc lập cho thấy giảm 128 byte cũng đã làm mô hình nhảy 75–150 ms. Chưa chứng minh được hiệu quả thực tế của việc cắt các bảng ảnh. Chưa dùng kết quả này để đổi CMS hoặc mở rộng đo sáu tuyến.

Chromium kiểm cuộn tới lịch trình, mở và đóng hộp thoại đợt 198. Kiểm riêng trên chính `bfc24aa6` ở 390 và 1.440 px gửi hai yêu cầu giữ chỗ tour 127/đợt 198, cả hai nhận HTTP 202. DB QA có đúng hai lead. Tự điền sang tour 121 và trang Liên hệ đạt ở cả hai chiều rộng, không lỗi trang. DB/Redis tạm đã thu hồi, SMTP và worker gửi thư tắt trong fixture. Production vẫn chạy `5be32d77`. WGCORE-223 tiếp tục Đang thực hiện.

### Đối chứng ảnh giữ chỗ và kiểm tra CMS

Trên cùng image `bfc24aa6`, proxy QA thay đúng một thuộc tính CSS của bìa tour 7C. Khi tắt ảnh nền giữ chỗ, cả 5 trace B gán lần vẽ LCP cho AVIF. Khung hình có ảnh thật xuất hiện sớm hơn ở 2/5 cặp. Trung vị theo cặp chậm hơn 39 ms, trong nhiễu A/A 153 ms. LCP mô phỏng giảm 170 ms theo cặp, trong nhiễu A/A 231 ms. Phát lại đủ 20 trace. **Chưa chứng minh được ảnh thật hiện nhanh hơn.** Kết thúc giả thuyết này và giữ nguyên CSS. [Kết quả và khoảng thời gian từng khung hình](cover-background-bfc24aa6.json)

Trên CMS ARM64 cùng SHA, mỗi site có một editor QA tải ảnh PNG 1.600 × 900 px, thay ảnh và gửi hai yêu cầu thay đồng thời. Cả hai yêu cầu của từng site trả 200. Bản ghi cuối giữ nguyên ID, alt ứng với ảnh thắng. File gốc, thumbnail và đủ sáu WebP/AVIF giải mã đúng màu của cùng phiên bản, đúng kích thước và dung lượng khai báo. Khi thư mục media riêng trên RAM chuyển sang chỉ đọc, replace trả 500 trên cả hai site. Ảnh trước lỗi, ID và alt vẫn đọc đúng. Sau khôi phục quyền ghi, thay lại từ nguồn đầu và giải mã cả tám tệp đều đạt. App chạy `bfc24aa6`, công cụ tạo editor QA dùng operations `389f745f`. Ca kiểm này chưa kiểm publish/thu hồi theo quyền WingsGroup, tệp mồ côi, backfill trên media lịch sử hoặc CDN. [Receipt CMS và phương pháp kiểm](cms-integrity-bfc24aa6.json)

## 24/11 · Giữ chỗ dưới tải CMS và dry-run từ ảnh gốc

Trên ARM64 `389f745f`, đủ 20 nhóm đối chứng chung/tách tiến trình, mỗi cấu hình có 10 upload và 10 replace, chia đều cho hai site. Hai cấu hình cùng tổng ngân sách 1,5 CPU và 1.800 MiB. Cả 40 lượt có thời gian xử lý media chồng với yêu cầu lead. [Mẫu từng lượt và SHA-256](cms-20-pairs-389f745f.json)

| p95 | Chung tiến trình | Tách tiến trình |
| --- | ---: | ---: |
| Lead lúc rảnh | 536 ms | 1.325 ms |
| Lead trong lúc xử lý media | 2.940 ms | 1.370 ms |
| Mức tăng so với lúc rảnh | +448,98% | +3,36% |
| Upload / replace | 9,52 / 8,59 s | 12,19 / 11,01 s |
| RSS đỉnh của các PID app / hạn mức | 17,18% | 25,27% |

Tách tiến trình đạt các ngưỡng thời gian của phép đo này. Lead dưới tải nhanh hơn 53,41%, còn p95 lúc rảnh chậm hơn 147,46% so với cấu hình chung. Chưa có phép đo cấu hình này trên SHA sẽ phát hành.

Trên image ARM64 `bfc24aa6`, đối chiếu lại 73 media ID và 111 tham chiếu công khai trong DB QA với danh sách đã kiểm. Đọc 73 tệp gốc và kiểm 595 tên biến thể có trong metadata trên mount chỉ đọc. 33 thumbnail WingsGo được mã hóa trực tiếp từ ảnh gốc. WebP đạt 33/33 ở mức 50 KiB, giữ kích thước và alpha từng pixel. Tổng giảm từ 6.594.812 xuống 1.012.914 byte. Tệp mới chiếm 1.085.440 byte theo block 4 KiB, chưa gồm bản sao lưu và checkpoint. Phương án giữ MIME cũ đạt 17/33. Chất lượng thị giác và khả năng đọc URL cũ vẫn cần kiểm trước khi đổi con trỏ. [Kết quả theo từng ID, CDN và SHA-256](backfill-dry-run-bfc24aa6.json)

Canary WingsGo 1192 trên bản sao RAM giữ tên PNG và khôi phục đúng SHA-256 sau khi thay, nhưng bản PNG giảm màu làm đổi alpha ở 168 pixel. Cần loại cấu hình PNG này cho 1192. Canary WingsGroup 1100 có nguồn 1.086 × 1.448 px và giải mã được cả bốn tệp WebP/AVIF ngang 640 và 960 px. Hai slot 1.440 px trống phù hợp quy tắc giữ kích thước nguồn. Hai phép kiểm chưa thực hiện cập nhật con trỏ DB hoặc cache.

Media WingsGo 115 là video. Bốn JPEG cũ được khai báo cho thumbnail/square/small/medium đều thiếu trên đĩa và trả 404 qua CDN. MP4 gốc trả 206 đúng dải 256 byte. Trên năm URL theo locale đã kiểm, HTML ban đầu không dùng các JPEG này trong thuộc tính tải ảnh. Dữ liệu tuần tự hóa của trang /campaign vẫn chứa bốn tên file. Cần đối soát bản ghi video và cache trên staging trước khi backfill. Production vẫn ở `5be32d77`.

## 24/11 · Tải CSS trước HTML, URL thumbnail và thu hồi ảnh WingsGroup

**Tour 7C mobile vẫn trượt LCP và TBT.** Hai thí nghiệm dùng cùng image bfc24aa6, dữ liệu QA, Chrome 158, Lighthouse 13.5.0 và HTTP/2. Mỗi thí nghiệm đủ 5 cặp A/A và 5 cặp A/B xen kẽ ở 390 px. Phát lại đủ 40 trace, khớp LCP và TBT mô phỏng trong 0,01 ms. Kiểm Chromium ở mỗi cấu hình đạt cuộn đến lịch trình, điều hướng sang tour giữ chỗ và mở hộp thoại đợt 198.

| Biến thay đổi | LCP Chrome A → B | LCP mô phỏng A → B | TBT A → B | CLS cao nhất ở B |
| --- | ---: | ---: | ---: | ---: |
| Gửi HTTP 103 cho một stylesheet 50.150 byte | 2.952 → 2.707 ms | 5.676 → 5.158 ms | 412,5 → 345 ms | 0,000237 |
| Giữ HTTP 103, bỏ riêng Vary theo màu trên stylesheet | 2.646 → 2.695 ms | 5.261 → 5.257 ms | 336,5 → 348 ms | 0,000237 |

Trong thí nghiệm thứ nhất LCP giảm ở 5/5 cặp, nhưng kiểm thêm tại proxy thấy hai GET cho cùng tệp. BenchmarkIndex của Chrome cũng cao hơn ở B trong cả năm cặp. Trong thí nghiệm thứ hai, với Vary ban đầu, Chrome tải 50.150 byte trước HTML rồi gửi GET xác nhận sau HTML, nhận 304 và 0 byte body. Yêu cầu đầu chưa có client hint màu, yêu cầu sau có giá trị dark. Bỏ đúng token Vary trên CSS đưa về một GET sớm ở 5/5 cặp với cùng SHA-256 nội dung. LCP Chrome nhanh hơn ở 2/5 cặp, trung vị theo cặp chậm hơn 163 ms, trong nhiễu A/A 349 ms. LCP mô phỏng giảm 48 ms theo cặp, dưới nhiễu 190 ms. Đã chứng minh nguyên nhân GET thứ hai. **Chưa chứng minh được việc bỏ GET này cải thiện LCP.** Dừng giả thuyết, giữ cấu hình phát hành hiện có. Trong mô hình Lantern lạc quan, tác vụ CPU đánh giá chunk 3841 vẫn kết thúc đường tới LCP ở cả năm lượt B. Hai GET tour trên CDN production nhận 200, không quan sát thấy 103 và HTML không tham chiếu cùng hash CSS của bản QA. [HTTP 103, từng lượt và hash](css-early-hints-bfc24aa6.json) · [Vary, từng GET và chỉ số](css-hint-vary-bfc24aa6.json) · [Hash báo cáo và trace](css-hint-vary-raw-sha256.json)

Canary thumbnail 1192 dùng PostgreSQL riêng, media trên RAM và endpoint /media của image bfc24aa6. Đổi đúng bốn trường thumbnail sang WebP 22.190 byte: URL mới đọc đúng hai lượt, host khác trả 404, tour 121 giữ nguyên liên kết và locale/alt giữ nguyên. Chạy lại cùng điều kiện cập nhật tác động 0 dòng. URL PNG cũ trả 404 ngay cả khi tệp vẫn còn. Khôi phục theo từng mục đưa nguyên bản ghi về trạng thái đầu, URL cũ trả 200 đúng SHA-256 và URL mới trả 404. Chặn backfill kiểu đổi con trỏ cho đến khi bảo toàn được URL cũ. [Canary và rollback](thumbnail-pointer-1192-bfc24aa6.json)

WingsGroup 1098 trong bản sao QA có trạng thái published. Hai lượt đọc ở mỗi URL đều nhận 200/no-store. Sau khi super-admin thu hồi qua CMS, ảnh gốc, thumbnail và sáu biến thể đều trả 403/no-store. Bản bfc24aa6 từ chối thay đổi của editor nhưng trả nhầm 500. Sửa ở 00b1a46d và kiểm trên ARM64 với REST dispatcher của Payload: editor nhận 403, dữ liệu giữ nguyên; super-admin nhận 200 và tám URL bị chặn. Phép kiểm bản sửa dùng module đúng source trên operations 389f745f, các GET chạy trên app bfc24aa6. Hai bộ unit/integration liên quan đạt 20 và 11 ca. Còn kiểm quy trình publish lại, CDN và image bất biến đúng SHA phát hành. [Receipt trước và sau](cms-withdraw-1098.json)

## 24/11 · Khởi tạo JavaScript ở tour 7C

Trong năm trace tham chiếu, trung vị 89% thời gian của tác vụ mang tên chunk 3841 nằm trong RunMicrotasks. Năm lượt lấy mẫu CPU riêng cho thấy module hero HighImpact khởi tạo bộ định dạng ngày ngay cả khi hero đó vắng trong Flight của tour. Ở một lượt, cùng bộ định dạng khởi tạo trong tác vụ mang tên chunk 8168. Tên tệp của tác vụ không đủ để quy chi phí cho riêng component TourDetailPage.

Đối chứng tại origin bfc24aa6 chỉ đổi cách khởi tạo sớm 26 client reference vắng trong Flight. Các factory và quan hệ import vẫn có sẵn. Entry gzip là 373 byte ở A, 391 byte ở B. Đủ 5 cặp A/A và 5 cặp A/B, phát lại đúng cả 20 trace, kiểm cuộn tới lịch trình và mở giữ chỗ đợt 198 đạt ở hai bên. Lần đầu tunnel chưa sẵn sàng nên lỗi xảy ra trước HTML; sau khi hai cổng qua kiểm readiness mới bắt đầu đo.

| Tour 7C tại 390 px | A | B | Mức giảm trung vị theo cặp | Nhiễu A/A |
| --- | ---: | ---: | ---: | ---: |
| LCP Chrome | 2.903 ms | 2.982 ms | −249 ms | 129 ms |
| LCP Lighthouse | 5.681 ms | 5.610 ms | 137 ms | 131 ms |
| TBT | 423,5 ms | 407 ms | 2,5 ms | 129,5 ms |

TBT nhanh hơn ở 3/5 cặp và LCP Chrome nhanh hơn ở 2/5. CLS cao nhất ở B là 0,000237. **Chưa chứng minh được lợi ích thực tế.** Kết thúc giả thuyết này; chưa thay đổi entry của ứng dụng. [Profile, module, lượt đo và kiểm chức năng](tour-entry-init-bfc24aa6.json) · [SHA-256 của raw JSON/HTML/trace/DevTools log](tour-entry-init-raw-sha256.json)

## 24/11 · Video ở trang chiến dịch WingsGo

HTML production của /campaign tại 5be32d77 chứa thẻ video autoplay và source trỏ thẳng tới media 115 (11.546.189 byte). Trường kích thước còn ghi 1.122 × 1.402 trong khi video giải mã là 720 × 1.280. Các bản dựng cho trang chủ dùng cùng nội dung hình: kiểm khung đầu và năm mốc tiếp theo, thời lượng các bản lệch dưới 0,01 giây. Poster gần khung số 20 của bản gốc nhất, tại 1 giây. Clip mobile 2.287.827 byte, desktop 4.305.405 byte và poster 18.594 byte đều trong ngân sách. [Kích thước, SHA-256 và kết quả đối chiếu khung hình](campaign-video-assets.json)

Trên d24d782a, hero medium dùng các trường poster, desktopVideo và mobileVideo hiện có. Trong DB QA riêng, cấu hình trang 206, locale vi, lần lượt là media 1387, 1385 và 1386; quan hệ cũ tới 115 vẫn còn. Kiểm trên CPU ARM64 thật bằng toàn bộ lớp ứng dụng của đúng image, gắn vào tmpfs với các lớp OS và cấu hình runtime khớp baseline. Cách chạy này tránh ghi lớp mới vào kho image của VPS. App, DB, Redis và trình duyệt QA được thu hồi sau phép kiểm. [Receipt Chromium, thời điểm decode và request](campaign-video-d24d782a.json)

Sáu ca đạt. Tắt JS ở 390 px giữ poster trong HTML và không tải MP4. Chế độ bình thường ở 390/1.440 px chỉ tải một nguồn đúng viewport sau decode và idle, phát/tạm dừng qua bàn phím và tua được. Reduced motion và SaveData giữ poster đến khi người dùng bấm Phát. Đổi viewport đi rồi quay về yêu cầu thao tác mới. Khi mô phỏng từ chối play(), video ẩn, poster hiện, thao tác bàn phím tiếp theo phát được. Di chuyển ra khỏi viewport hoặc mô phỏng tín hiệu tab ẩn đã tháo nguồn. SaveData, từ chối play() và tín hiệu tab ẩn là điều kiện giả lập; giải mã, phát, tua và tương tác dùng Chromium thật. Safari iOS vẫn cần kiểm trên thiết bị.

Rà soát 44b8c261 phát hiện poster sai loại, tái sử dụng lựa chọn phát thủ công và tải khi hero ngoài khung nhìn. Các lần sửa sau bổ sung lọc MIME lúc lưu, bảo vệ dữ liệu cũ khi render, thu hồi lựa chọn phát khi đổi nguồn/chính sách và kiểm diện tích thực tại idle. Ở d24d782a, hai bộ component đạt 32 ca; rà soát độc lập tái kiểm các P2 và không còn phát hiện trong phạm vi AC6.4 đó. [Biên bản rà soát](campaign-video-review-d24d782a.md)

Kiểm riêng qua REST của app d24d782a với bản sao CMS. Chọn MP4 làm poster bị từ chối 400 tại hero.video.poster. Editor lưu nháp 200 và trang công khai vẫn giữ bản cũ. Site-manager xuất bản 200, lần GET công khai đầu tiên đã có poster mới. Rollback 200, lần GET tiếp theo trở về trạng thái cũ. Giữ nguyên hero tiếng Anh, nội dung rich text tiếng Việt và quan hệ nguồn 115. Chưa thay nội dung production. [Receipt CMS, image và dung lượng](release-cms-d24d782a.json)

## 24/11 · Gate ứng viên d24d782a trên tour 7C

**Chưa thể chuyển production.** A là bfc24aa6, B là d24d782a. Chạy app từ hai lớp ứng dụng riêng trên RAM, cùng các lớp OS ARM64, dữ liệu QA, quota 1,5 CPU/1.800 MiB, HTTP/2, Chrome 158 và Lighthouse 13.5.0. Đủ 5 cặp A/A, 5 cặp A/B xen kẽ và 20 GET tuần tự mỗi bên; không có cảnh báo Lighthouse hoặc request cùng site lỗi. Kiểm cuộn, điều hướng sang tour đặt chỗ và mở hộp thoại đợt 198 ở hai bên. Phát lại tái lập 20 LCP và TBT trong 0,01 ms. [Mẫu đo và TTFB](tour-7c-d24d782a.json) · [SHA-256 raw JSON, HTML, trace và DevTools](tour-7c-d24d782a-raw-sha256.json)

| Tour 7C, 390 px | A | B | Ngưỡng tuyệt đối |
| --- | ---: | ---: | ---: |
| LCP Chrome trung vị | 3.006 ms | 2.945 ms | ≤2.500 ms |
| LCP Lighthouse trung vị | 5.430 ms | 5.739 ms | ≤2.500 ms |
| TBT trung vị | 546,5 ms | 445 ms | ≤200 ms |
| CLS B cao nhất | | 0,000237 | ≤0,1 mỗi lượt |
| Tổng byte B cao nhất | | 813.794 | ≤2.097.152 byte thiết yếu |
| TTFB median / p95, 20 GET | 768 / 837 ms | 748 / 844 ms | so baseline |

TBT giảm ở 4/5 cặp, trung vị chênh lệch theo cặp 69 ms so với nhiễu A/A 63 ms. LCP Lighthouse chậm hơn ở cả 5 cặp; trung vị chênh lệch 72 ms trong nhiễu A/A 189 ms. Mức tăng giữa hai trung vị LCP mô phỏng khoảng 5,7%, dưới ngưỡng hồi quy của runbook. Gate tuyệt đối LCP và TBT vẫn trượt. Field CWV là N/A.

Đã build image app và operations cùng revision d24d782a, xác minh nhãn ARM64, digest lớp và SHA-256 archive. Tại lần kiểm dung lượng, VPS còn 458,7 MiB trên dự phòng; đỉnh dự kiến 783,2 MiB cho app hoặc 3.527,2 MiB cho cả bộ. QA dùng tmpfs, không nạp hai image mới vào kho Docker production. Production tiếp tục 5be32d77. Còn gate sáu tuyến trên bản đủ điều kiện, Safari iOS thật, release/CDN, luồng US-077 đầy đủ và các mục CMS/backfill chưa nghiệm thu.
