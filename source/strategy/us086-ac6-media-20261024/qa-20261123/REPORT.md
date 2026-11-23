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
