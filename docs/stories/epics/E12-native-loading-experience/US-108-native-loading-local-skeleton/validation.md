# US-108 · Baseline catalog ngày 27/11/2026

Đã đo bản gốc `78688054` bằng Chromium 158 trên Windows. Fixture PostgreSQL local dùng catalog bật ở trang chủ, dữ liệu khởi hành tương lai và hơn sáu sản phẩm đủ điều kiện để kiểm tra phân trang. Trình duyệt ánh xạ hostname WingsGo về loopback, chặn request bên ngoài và dùng request phân trang giả lập cho nhánh lỗi/retry.

| Thiết bị | Đường dẫn vào | Ngôn ngữ cuối | LCP (ms) | CLS | JS truyền (byte) |
| --- | --- | --- | ---: | ---: | ---: |
| Desktop 1440×900 | /tour | vi | 1144 | 0,000022 | 420040 |
| Desktop 1440×900 | /en/tour | vi | 604 | 0,000022 | 420040 |
| Mobile 390×844 | /tour | vi | 620 | 0 | 420040 |
| Mobile 390×844 | /en/tour | vi | 616 | 0 | 420040 |

Cả bốn lượt đều quan sát được đổi lọc nhanh, rỗng, tải thêm và quay lại trang. Bốn video WebM giải mã thành công bằng FFmpeg. Nhật ký từng lượt có thông báo console và tài nguyên bị chặn. Không ghi nhận ngoại lệ JavaScript không được xử lý. Mỗi số đo là một lượt lab.

Lệnh tái hiện trong worktree baseline là `node .us108-baseline/follow.mjs catalog-before seeded`, với server dùng fixture local. JSON, ảnh và video nằm tại `us108-109-20261127-run/baseline/.us108-baseline/evidence/catalog-before/`.

`/tour` trả 308 về trang chủ. `/en/tour` trả 308 về `/en`, sau đó 307 về trang tiếng Việt theo chính sách xuất bản hiện hành.

## Kết quả ngày 28/11/2026

Người dùng duyệt cả sáu SVG. Đã triển khai trên nhánh local `feature/us108-us109-local-20261127`, commit `34081a4c`. Header nằm ngoài Suspense. Một lần truy vấn catalog phục vụ hero, dải khởi hành và danh sách. Hero search, ô thị trường và bộ lọc dùng chung trạng thái điều hướng. Khi phục hồi từ kết quả rỗng, thao tác xóa lọc mở tài liệu mới tại tiêu đề danh sách.

Build production exit 0, 2.011 unit và 50 component tests đạt. Lệnh `node run.mjs approved-final-e2e 32108 all all` chạy Chromium với PostgreSQL riêng. Cả 28 kiểm tra trên bốn tổ hợp thiết bị và đường dẫn đều đạt. Đã quan sát skeleton khi truy vấn bị giữ khóa, cả trực tiếp và qua reverse proxy local, cùng các trạng thái đổi lọc nhanh, rỗng, phục hồi, lỗi tải thêm, thử lại, quay lại trang và reduced motion.

Release review có hai P2 về các điểm vào chưa chia sẻ trạng thái điều hướng và focus khi kết quả cũ bị gỡ. Đã xử lý bằng context chung, bảo toàn thao tác mở tab mới và phục hồi focus khi cần. Đã dành chỗ cho cụm thị trường theo P3. Ảnh kiểm chứng tại `us108-109-20261127-run/us108-browser/evidence/approved-final-e2e/visual-review.png`.

**Quyết định giữ story đang thực hiện.** Ba cặp đo local sau tối ưu ảnh chính cho median LCP baseline/candidate (ms): desktop VI 1444/1412, desktop từ đầu vào EN 588/812, mobile VI 520/808, mobile từ đầu vào EN 516/784. Ba trường hợp sau vượt ngưỡng điều tra. CLS và byte truyền trong ngưỡng. Lệnh so sánh hiệu năng exit 1. Dữ liệu gốc ở `us108-109-20261127-run/us108-browser/approved-final-paired-summary.json`. Chưa có catalog hiển thị tiếng Anh hoặc phép đo production ARM64. Chưa phát hành.

### Điều tra thời điểm hiển thị ảnh chính ngày 28/11/2026

Trong 5/6 lượt Chromium mobile trên bản trước tối ưu, ảnh chính đã tải xong nhưng vẫn nằm trong vùng HTML ẩn chờ React hiển thị. Dấu vết khung hình và thời điểm tải ảnh ở `us108-109-20261127-run/us108-browser/lcp-investigation/report.md`.

Commit local `5fc2974a` khởi động truy vấn catalog ngay khi xác định được trang và site, đồng thời thu hẹp dữ liệu quan hệ đọc từ Payload. Truy vấn tiếp tục dùng chung giữa hero, lịch khởi hành và danh sách. Chỉ tối ưu truy vấn vẫn còn 3/4 cấu hình vượt ngưỡng LCP.

Các thử nghiệm sau giữ nguyên sáu mẫu và cùng một ngưỡng so sánh. Với giới hạn chờ dữ liệu 100 ms, 2/4 cấu hình vượt ngưỡng LCP. Với 200 ms, chỉ mobile qua `/en/tour` còn vượt (424/716 ms). Ở 350 ms khi vẫn bọc nội dung đã sẵn sàng trong Suspense, cấu hình này vẫn vượt (432/732 ms). Các giá trị là trung vị bản gốc/bản thử qua ba cặp đo.

Commit local `296ef7f9` chỉ đặt Suspense quanh catalog còn đang tải. Khi dữ liệu đã sẵn sàng, trang trả nội dung thật ngay trong HTML. Giới hạn chờ là 350 ms kể từ khi bắt đầu truy vấn và bao gồm thời gian thực hiện các việc khác của trang.

| LCP trung vị (ms) | Bản gốc | Bản tích hợp |
|---|---:|---:|
| Desktop /tour | 1032 | 1100 |
| Desktop /en/tour | 488 | 500 |
| Mobile /tour | 440 | 424 |
| Mobile /en/tour | 456 | 452 |

`final.ps1 visible-1128` trả browser exit 0 và performance comparison exit 0. Cả bốn cấu hình đạt các ngưỡng LCP, CLS, TTFB, tổng byte truyền và JavaScript. Tổng cộng 28/28 kiểm tra Chromium đạt, gồm tải chậm trực tiếp và qua reverse proxy local. Build production thành công, 58/58 kiểm tra component đạt sau thay đổi cuối. Toàn bộ 2.015 unit test đã đạt ở bản 350 ms ngay trước khi điều chỉnh vị trí Suspense. Kiểm tra tích hợp Impact trên bảy đường dẫn local đạt, chặn request thật bằng mock.

Dữ liệu gốc ở `us108-109-20261127-run/us108-browser/visible-1128-paired-summary.json`, ảnh sáu trạng thái ở `us108-109-20261127-run/us108-browser/evidence/visible-1128-e2e/visual-review.png`, nhật ký tích hợp ở `us108-109-20261127-run/lcp-visible-impact.log`. Giữ story đang thực hiện. Hai đường dẫn thực tế đều hiển thị tiếng Việt. Proxy local đã được kiểm tra, production ARM64 chưa được đo.

## Kiểm tra trên ARM64 ngày 29/11/2026

Bản ghép `49616975` tách việc đọc quan hệ tour nổi bật khỏi lần đọc Page công khai của WingsGo. Với dữ liệu sao từ production, HTML chứa skeleton sau 3.092 ms. Truy vấn catalog được giải phóng ở 7.521 ms. Trước thay đổi, quan hệ trên Page #208 khiến skeleton chờ cùng truy vấn tour.

`node catalog.mjs arm64-49616975-final 35115 all all` đạt 28/28 trường hợp. Tám lần tải chậm xác nhận giao diện chờ trước khi giải phóng truy vấn, cả trực tiếp và qua proxy. Trình duyệt đầu vào mobile có thể đọc được DOM ba thẻ trước khi CSS áp dụng. Phép kiểm cuối đợi bố cục CSS rồi chụp ảnh trong lúc catalog còn chờ. Mỗi nhóm hiển thị một thẻ trên mobile và ba thẻ trên desktop. Hai đường dẫn vào đều hiển thị nội dung tiếng Việt theo cấu hình xuất bản. Kiểm tra hiệu năng và phát hành được theo dõi riêng.

[Bằng chứng Chromium](../../../../../us108-us109-us075-release-proof-20261128/evidence/arm64-49616975-final/) · [Thời điểm gửi HTML](../../../../../us108-us109-us075-release-proof-20261128/r2/stream-timing.log)

### Kiểm tra hồi quy focus ngày 29/11/2026

Với bản `4d8408f6`, khi giữ truy vấn lọc cuối trong PostgreSQL thử nghiệm, 3/4 cấu hình làm mất nút đang có focus sau khi kết quả cập nhật. Trên bản `7b0af131`, ranh giới Suspense được giữ khi dữ liệu chuyển giữa hai trạng thái. Cả 28/28 ca Chromium thông thường đạt trên ARM64. Bốn ca giữ truy vấn lọc cuối đều đạt, giữ đúng nút mùa đông và URL bộ lọc sau khi nhận kết quả. Loạt có chủ ý làm chậm sử dụng giới hạn quan sát 15 giây. Lượt đầu ở giới hạn 5 giây có một trường hợp hết giờ khi phản hồi RSC còn tải và focus vẫn trên nút. Giới hạn của 28 ca thông thường vẫn như trước.

[Kết quả Chromium](../../../../../us108-us109-us075-release-proof-20261128/r4/catalog.log) · [Tái hiện trước khi sửa](../../../../../us108-us109-us075-release-proof-20261128/r3/focus-filter-observed.log) · [Bốn ca sau khi sửa](../../../../../us108-us109-us075-release-proof-20261128/r4/focus-final.log)

### Kết quả phát hành chung ngày 29/11/2026

Bản `162be132` đã phục vụ khách trong cửa sổ kiểm tra, sau đó rollback về US-110. Cả 28 ca catalog và 4 ca lọc chậm đạt trên ARM64. Trong thời gian bản ghép phục vụ khách, bộ lọc Hàn Quốc trả sáu thẻ tour ở cả hai đường dẫn, bao gồm đầu vào EN chuyển về tiếng Việt. So với năm lượt trên US-110 ngay sau rollback, bản ghép có LCP trang chủ WingsGo cao hơn 407,8 ms ở 1440 px và 1.257,5 ms ở 390 px. TBT tại `/tour` ở 390 px cao hơn 85,5 ms. Cả hai image và trạng thái sẵn sàng của bản rollback đã được xác nhận. Story tiếp tục mở.

[So sánh sau rollback](../../../../../us108-us109-us075-release-proof-20261128/r5/rollback-comparison.json) · [Kiểm tra kỹ thuật trước phát hành](../../../../../us108-us109-us075-release-proof-20261128/r5/technical-preflight.json)

### Production ngày 30/11/2026

Bản `f10eb740` đã phục vụ traffic trong cửa sổ kiểm chứng. Bộ lọc Hàn Quốc hiển thị sáu thẻ tour từ cả `/tour` và `/en/tour`. CPU trên ARM64 giảm 39,4% so với US-110. Cả 11 URL đạt ngưỡng TTFB công khai. Lighthouse thu được 15/72 lượt trước khi lỗi ghi trace `NO_NAVSTART`; LCP trung vị WingsSide `/journeys` tại 1440 px tăng từ 2.535 lên 3.100 ms. Lúc 08:15 (UTC+7), VPS đã phục hồi cặp image US-110 `7e678ada`, readiness đạt, 0 lần khởi động lại. Kiểm tra lại Impact trên WingsSide và WingsGo khớp đối chứng. Story tiếp tục mở.

[Nhật ký triển khai và xác minh rollback](../../../../../release-public-performance-r3/artifacts/release-f10eb740/execute.log)

R4 ngày 30/11/2026 đã qua review độc lập, 74 lượt Lighthouse đối chứng, diễn tập khôi phục và kiểm tra catalog, CMS, Impact trên production. Sau 220 lần đo TTFB công khai, trung vị tại WingsSide `/vi/journeys` tăng từ 1.022,83 lên 1.133,62 ms, vượt trần 1.125,113 ms. Đã ngừng Lighthouse sau 3/74 lượt và rollback cả cặp image. Lúc 10:01 (UTC+7), US-110 `7e678ada` phục vụ trở lại, readiness đạt, 0 lần khởi động lại. Hành vi Impact trên WingsSide và WingsGo khớp đối chứng; manifest revision 168. Ba US tiếp tục mở.

[Kiểm chứng production R4 và biên bản rollback](../../../../../release-public-performance-r3/artifacts/release-f10eb740-r4/execute.log)

R5 ngày 30/11/2026 áp dụng ngoại lệ tối đa 8,507 ms cho TTFB trung vị công khai tại WingsSide `/vi/journeys` trên `f10eb740`. URL này đạt ngưỡng thông thường (1.079,605 → 1.176,045 ms). Trên `/journeys` tiếng Anh, 20 lượt đo cho trung vị 1.270,985 ms so với 1.107,905 ms trên US-110, vượt trần 1.218,696 ms. VPS đã rollback về cặp US-110, readiness đạt, không khởi động lại. Hai host đã qua kiểm tra Impact sau khôi phục, manifest revision 170. CMS trên bản ứng viên đã xác nhận tour #203 có hai Page #279 và #401 cùng URL và chặn tạo thêm trang. Story tiếp tục mở.

[Biên bản khôi phục R5](../../../../../release-public-performance-r3/artifacts/release-f10eb740-r5/recovery.log)


## Bàn giao production ngày 30/11/2026

Chromium ARM64 đạt 28/28 ca catalog và 4/4 ca giữ focus. Hai URL /tour và /en/tour cùng hiển thị tiếng Việt khi kiểm tra; chưa xác minh catalog render tiếng Anh. Chủ dự án xác nhận phát hành thành công và yêu cầu đóng US-108. [Biên bản bàn giao](../../../../releases/closure-554bedaa.md).
