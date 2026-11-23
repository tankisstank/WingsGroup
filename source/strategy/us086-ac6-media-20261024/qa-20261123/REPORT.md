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
