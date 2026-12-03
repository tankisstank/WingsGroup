# Gate hiệu năng trước/sau production deploy

Áp dụng cùng [runbook ARM64](oracle-vps-arm64-deployment.md). Mục tiêu: phát hiện
regression thật so với bản đang chạy; không dùng một điểm Lighthouse để tuyên bố
nhanh hơn. Quy trình này không thay thế các budget/SLO và QA thiết bị còn mở ở US-086.

## 1. Chốt mẫu và điều kiện

Trước thay đổi code/data/config, lưu full SHA, immutable image ID, thời gian và
trạng thái production, route/locale, bộ dữ liệu và giá trị UI mong đợi.

Tối thiểu 6 route đại diện: homepage WingsGo, homepage WingsGroup, tour detail,
lịch/danh sách tour, campaign và route nặng nhất chịu ảnh hưởng; dùng URL thật đã
kiểm kê. Đo VI/EN khi thay đổi locale, desktop và mobile 390px tách biệt. Ghi rõ
route nào không tồn tại/không liên quan và route thay thế. CMS form là kiểm tra bổ
sung khi thay đổi admin; không đưa cookie/token vào báo cáo công khai.

So sánh baseline image đang production và exact candidate image trên cùng ARM64,
qua cùng proxy, Host, data snapshot và cache policy. Có thể luân phiên chạy hai
private preview trên cùng cổng/host mapping; không chạy benchmark nặng đồng thời
với production. Clone baseline cũng phải read-only jobs/notifications và namespace
Redis riêng. Cổng private không mở Internet. Không so baseline qua public CDN với
candidate qua localhost rồi coi chênh lệch là do code.

Giữ cố định browser/Chrome/Lighthouse version, CPU/network throttling, viewport,
location và cookie state. Cold profile/storage mỗi lần, ghi riêng cold browser và
warm server/CDN. Không `FLUSHALL`, purge toàn CDN hoặc dọn cache live để làm số đẹp.
Đo origin và public CDN thành hai chuỗi riêng; lưu cache headers để giải thích.

## 2. Chạy có đối chứng

- Tối thiểu 3 cặp xen kẽ baseline/candidate cho từng route/profile; đổi thứ tự
  A/B ở cặp kế tiếp. Lưu raw JSON/HTML Lighthouse và cấu hình, không chỉ screenshot.
- Ghi median LCP, CLS, TBT, FCP, transferred JS/total bytes. TBT là lab proxy;
  không tuyên bố đã đo INP thực địa từ một lượt Lighthouse.
- Với TTFB: 20 GET tuần tự/route (concurrency 1) mỗi image trong cùng điều kiện
  warm server; lưu từng mẫu, median và p95, code/cache headers và thời điểm.
  Mẫu timeout/5xx là lỗi, không loại khỏi kết quả để cải thiện median.
- Dùng phiên bản công cụ đã cài/pin của dự án; nếu cần Lighthouse CLI ngoài repo,
  ghi chính xác version/flags. Không chạy `npx ...@latest` làm thay đổi phép đo.
- agent-browser phục vụ thao tác/ảnh/console và có `vitals`; lưu version cùng
  output. Vitals một lần không thay thế protocol nhiều cặp.
- Ghi CPU/RAM/restarts, free disk, tải nền và lỗi app trong thời gian đo. Dừng đo
  khi có tác vụ khác làm nhiễu, không dừng dịch vụ khác để ép benchmark đạt.

Bảng kết quả phải chứa baseline/candidate, từng mẫu, median, delta tuyệt đối/% và
kết luận riêng cho từng route/profile. Không lấy desktop bù cho mobile.

## 3. Quyết định GO / NO-GO

Các ngưỡng dưới đây là ngưỡng điều tra nhiễu của dự án, không phải quyền cho phép
ứng dụng chậm đi và không phải số đo đã đạt của một release:

| Chỉ số | Bắt buộc điều tra/rerun nếu candidate xấu hơn |
|---|---|
| Median LCP hoặc TTFB | Hơn max(10% baseline, 100 ms) |
| Median TBT | Hơn max(10% baseline, 50 ms) |
| CLS | Vượt 0,1 hoặc tăng hơn 0,02 |
| Transferred JS / total bytes | Tăng hơn 5% nếu không có thay đổi nội dung đã duyệt |
| Errors/restarts/ảnh vỡ | Bất kỳ lỗi mới nào |

Chênh lệch nhỏ nhưng lặp lại ổn định cũng phải giải thích. Borderline/nhiễu: chạy
lại ít nhất 5 cặp trong điều kiện đã sửa và xem từng mẫu; không chọn run tốt nhất.
Regression đã xác nhận phải sửa trước deploy, hoặc có ngoại lệ người dùng chấp
thuận rõ ràng với impact và rollback trigger. Không có baseline tương đương thì
chưa qua gate. Baseline kém không xóa các budget/SLO tuyệt đối đang chưa đạt.

## 4. Sau cutover

Trước deploy phải ấn định cửa sổ theo dõi đủ cho cả protocol (không timeout ngắn
hơn thời gian benchmark). Giữ lock/các artefact rollback đến khi gate kết thúc.

Lặp lại public protocol với cùng route/profile/version/location/cache policy,
đối chiếu baseline public thu trước cutover. Kiểm HTML/CTA/ảnh thực để phát hiện
trang lỗi trả 200 hoặc fallback làm số đo nhẹ giả. Nếu confirmed regression/lỗi
mới thì chạy paired rollback trong context release, xác minh image/readiness/UI
và đo lại. Mất điều kiện đối chứng thì không ghi PASS; giữ release ở trạng thái
đang rà soát, quyết định rollback trong cửa sổ đã thống nhất.

Lưu kết quả cùng release và nêu chính xác các phép đo chưa làm. Không gán bằng
chứng hiệu năng hồi tố cho US-094 hay release cũ chỉ vì health/browser đã qua.

Tham khảo: https://developer.chrome.com/docs/lighthouse/performance/performance-scoring
