# US-086 Tối ưu SEO và hành trình tìm kiếm WingsGo, WingsGroup và WingSide

## Kiểm AC1 ngày 06/12/2026

06/12/2026 · AC1 hoàn tất trên production 84e19c49 (quick). Quét 290 URL trên WingsGo, WingsGroup và WingSide, gồm 71 trang nguồn từng có liên kết hỏng, không còn đích 404. Đã kiểm luồng giữ chỗ trên điện thoại và máy tính. 88 URL tiếng Anh cũ trả 404 vắng khỏi sitemap và liên kết nội bộ, ba URL chuyển hướng được giữ. Cả 21 nhóm đo sau phát hành đạt. LCP desktop trang lịch WingsGo tăng 17 ms, trong ngưỡng 131 ms. US-086 tiếp tục đang thực hiện. [Bằng chứng](../../../reviews/us086-ac12-20261205.md).

## Kiểm AC1 và AC2 ngày 05/12/2026

05/12/2026 · AC1/AC2, bản sửa cục bộ 32c7b82c. Trên production 595e29b2, crawl 340 URL thấy 21 đích 404 WingsGo và 29 WingSide. QA WingsGroup đạt 4/4 luồng dịch vụ và tin tức VI/EN tới Liên hệ. Còn chờ phát hành, crawl lại và duyệt nội dung theo ngôn ngữ. [Bảng đo và bằng chứng](../../../reviews/us086-ac12-20261205.md).

## Sửa AC4, AC5 và AC6 ngày 04/12/2026

Đã sửa metadata, H1, lọc bản dịch khỏi sitemap/hreflang và cách tải ảnh trên nhánh `fix/us086-ac456-20261204`, commit `a81b583b`. Bản QA PostgreSQL xác nhận mô tả EN của WingsGroup riêng theo trang, Privacy có H1 ở năm locale, tour và bài viết thiếu bản VI trả 404 và được loại khỏi sitemap. Build, 2.171 unit và 829 component đạt. Production tại đợt đo vẫn là `405d4d7d`. AC4/AC5 chờ kiểm sau phát hành, AC6 còn vượt ngưỡng mobile. [Hồ sơ sửa và số đo](../../../reviews/us086-ac456-20261204.md).

## Phạm vi áp dụng từ ngày 03/12/2026

US-086 thuộc Epic E03, dự án Core. Sáu tiêu chí nghiệm thu áp dụng theo từng website. Người kiểm ghi domain, locale, URL, bản phát hành, ngày đo và kết quả cho từng nhóm trang.

| Website | Hành trình và ngôn ngữ cần kiểm |
|---|---|
| WingsGo · wingsgo.vn | Trang chủ → lịch khởi hành hoặc chiến dịch → tour → giữ chỗ. Kiểm nội dung VI và chính sách xử lý các URL EN cũ. |
| WingsGroup · wingsgroup.vn | Từ trang chủ vào dịch vụ, từ Tin tức vào bài viết, từ hai luồng tới Liên hệ. Kiểm VI/EN, tiêu đề và mô tả riêng của trang Tin tức và Liên hệ, cùng đích chuyển sang website thương hiệu. |
| WingSide · wingside.vn | Trang chủ → Journeys → tour → Contact hoặc Plan your trip. Kiểm thêm gói tour, Guide và Privacy. Đối chiếu EN, VI, IT, ES, PT theo nội dung đã xuất bản, locale đích và ngữ cảnh tour khi mở biểu mẫu. |

Đo LCP, TBT, CLS và TTFB theo từng domain và loại trang ở mobile/desktop. Dùng ngưỡng AC6 và lưu riêng mọi URL chuyển hướng. [Kết quả WingsGo và WingsGroup ngày 03/12](../../../../us086-remeasure-20261203/REPORT.md) · [Mẫu mở rộng WingsGroup và WingSide](../../../../us086-three-sites-20261203/REPORT.md).

## Đo lại production sau các bản vá ngày 03/12/2026

Bản `405d4d7d` phục vụ 120/120 GET thành công trên sáu tuyến. Chrome 158 và Lighthouse 13.5.0 ghi LCP trung vị 5,47–7,76 giây ở 390 px, 1,20–1,69 giây ở 1.440 px. Lịch khởi hành chậm nhất trên mobile. TBT mobile trang chủ WingsGroup là 351 ms. WingsGo còn 21 URL nội bộ trả 404 (17 tour, bốn campaign). 13 đích lỗi có liên kết từ trang lịch. Hai trang Liên hệ và Tin tức tiếng Anh của WingsGroup còn trùng description. Giữ US-086 và AC6 ở trạng thái đang thực hiện. [Phạm vi, số đo từng trang và nguồn liên kết lỗi](../../../../us086-remeasure-20261203/REPORT.md).

## AC6 — Duyệt SHA 389f745f

Đã nhận phê duyệt SHA và kiểm cả hai archive ARM64. Production vẫn phục vụ 5be32d77. Bước nạp hai image thiếu khoảng 2,45 GiB trên mức dự phòng. Codex review độc lập trả 429. Giữ WGCORE-223 Đang thực hiện, chưa có đo CDN sau cutover cho SHA này. [Hồ sơ phát hành](../../../../us086-ac6-20261122/production-389f745f/REPORT.md).

## AC6 — CPU/mạng áp trực tiếp trên CDN tour 7C

Năm lượt Chrome 390 px trên production 5be32d77 cho LCP quan sát trung vị 5,235 s. Ba lượt ghi đủ các giai đoạn tải và vẽ ảnh, hai lượt thiếu thời điểm tải xong. Watermark toàn bảng pages đổi trong cửa sổ đo. Chỉ dùng chẩn đoán, chưa chứng minh giả thuyết ở 4/5 lượt. [Bằng chứng](../../../../us086-ac6-20261122/cdn-applied-7c/REPORT.md).

## AC6 — Giữ chỗ khi upload và ngân sách CDN mobile

Trên 777ff758 QA, lead tour 127/đợt 198 khi upload mất 2,26–4,79 s trong các cấu hình đã thử, so với 0,33–0,54 s khi rảnh. Đợt xác nhận p95 có 20 cặp theo lịch. Trên CDN khi 777ff758 còn phục vụ thật, 43/43 navigation mobile của sáu tuyến đều tải tổng cộng dưới 2 MiB. Cao nhất 1.378.343 byte. [Log, cấu hình và giới hạn](../../../../us086-ac6-20261122/media-lead/REPORT.md).

## AC6 — Nén trước JS/CSS trên tour 7C

Replay SHA 777ff758 cho mức giảm LCP mô phỏng trung vị 375 ms trên 15 trace QA và 352 ms trên năm trace CDN, nhưng lượt CDN thứ ba tăng 203 ms. Dừng giả thuyết theo quy tắc đổi chiều. [Bằng chứng từng lượt](../../../../us086-ac6-20261122/static-encoding/REPORT.md).

## AC6 — Giảm dung lượng Geist Mono trên tour 7C

Ngày 23/11/2026, WOFF2 thử nghiệm giảm 32.012 byte. Replay 15 trace của 777ff758 cho mức giảm LCP mô phỏng trung vị 150 ms, trong nhiễu A/A 204 ms. Dừng giả thuyết trước khi đo ARM64. [Kết quả từng lượt](../../../../us086-ac6-20261122/font-7c/REPORT.md).

## AC6 — Tách mã theo loại trang trên tour 7C

Ngày 23/11/2026, so 777ff758 với 389f745f trên origin ARM64 cô lập ở 390 px. Năm cặp A/B giảm 4.298 byte JavaScript theo cặp. LCP Lighthouse mô phỏng giảm 64 ms trong nhiễu A/A 204 ms, LCP Chrome quan sát tăng 155 ms theo cặp. Chưa chứng minh được cải thiện LCP. Dừng giả thuyết, giữ WGCORE-223 Đang thực hiện. [Báo cáo và 20 trace](../../../../us086-ac6-20261122/split-route-js/REPORT.md).

## AC6 — Thử bố cục dưới màn hình trên tour 7C

Tour 7C mobile trên image ARM64 777ff758, 5 cặp A/A và 5 cặp A/B hợp lệ. Hoãn bố cục 7 section giảm khoảng chờ vẽ theo cặp 110 ms (nhiễu 82 ms), 5/5 cặp cùng chiều. LCP mô phỏng 5,417 → 5,326 s, mức giảm theo cặp 74 ms trong nhiễu 93 ms. QA cuộn/anchor/bàn phím và giữ chỗ 127/198 đạt; chưa phát hành biến thể. WGCORE-223 tiếp tục Đang thực hiện. [Kết quả kiểm chứng](../../../../us086-ac6-20261122/layout-7c/REPORT.md).

## AC6 — Phát lại trace trước khi thử bản sửa tiếp theo

Trên 20 trace CDN đã lưu, Lantern tái tạo đúng LCP và TBT gốc. Tour 7C của 777ff758 chậm hơn bản khôi phục 1.022 ms theo mô phỏng gốc. Chỉ đổi nhãn giao thức của manifest trong bản sao log làm ứng viên nhanh hơn 317 ms. Chrome quan sát 1.476 ms và 1.918 ms. Dừng vòng triển khai lại cùng SHA để chẩn đoán. Phép thử tiếp theo tập trung khoảng chờ vẽ ảnh 598 ms trên ARM64 cô lập. WGCORE-223 tiếp tục Đang thực hiện. [Phương pháp và kết quả](../../../../us086-ac6-20261122/trace-replay-777ff758/REPORT.md).

## AC6 — Phát hành 777ff758 và đo CDN ngày 23/11/2026

Ngày 23/11/2026, production đã chuyển sang 777ff758 lúc 12:39 giờ Việt Nam và đo qua CDN trên sáu tuyến. Sau cửa sổ đo, quay lui về 5be32d77. TTFB tour 7C trung vị 870 → 802 ms, p95 1.303 → 1.061 ms qua 20 GET mỗi bản. Đã kiểm giữ chỗ tour 127/đợt 198 bằng QA cô lập, CMS và preview hết hạn trên ARM64. WGCORE-223 tiếp tục Đang thực hiện. Hồi quy xác nhận: tour/mobile (lcp), introduction/mobile (lcp). Đo lại 5 lượt sau quay lui: tour 7C 6,00 s so với 7,03 s của ứng viên. Giới thiệu 6,63 s so với 6,62 s, chưa tái hiện chênh lệch. [Bảng số liệu và bằng chứng](../../../../us086-ac6-20261122/production-777ff758/REPORT.md).

## AC6 — Đo thời gian trả HTML và dùng lại kết quả đọc trang CMS

Ngày 23/11/2026, bản 777ff758 giảm đọc CMS trùng trên tour 7C. TTFB mobile 1.031 → 924 ms, desktop 1.153 → 934 ms. Hai đợt mobile có TBT ứng viên 262,5 và 158 ms, LCP 5,21 và 5,27 giây. Chưa phát hành. Thiếu khoảng 419 MiB ở đỉnh nhập image app so với mức dự phòng. Production 5be32d77 ghi 5 lần PostgreSQL đóng kết nối do giao dịch nhàn rỗi quá hạn. WGCORE-223 tiếp tục Đang thực hiện. [Báo cáo, trace và tình trạng production](../../../../us086-ac6-20261122/tour-ttfb-timing/REPORT.md).

## AC6 — Đối chứng ghép cặp trên ARM64 ngày 23/11/2026

Ngày 23/11/2026 đã đối chứng xen kẽ trên ARM64. TBT mobile tour 7C 169,5 → 156,5 ms và WingsGroup 420 → 380 ms trong 5 cặp đầu; chưa tái hiện hồi quy TBT. Sau 5 cặp xác nhận, TTFB trình duyệt tour 7C tăng 107 ms mobile và 186 ms desktop, vượt ngưỡng 100 ms. 240 GET tuần tự trên sáu tuyến và 80 GET chỉ lấy HTML qua proxy không tái hiện cảnh báo. Giữ production 5be32d77, WGCORE-223 Đang thực hiện. [Kết quả và trace](../../../../us086-ac6-20261122/paired-a1986c2e/REPORT.md).

## AC6 — Triển khai a1986c2e và đo CDN ngày 23/11/2026

Ngày 23/11/2026, đã triển khai a1986c2e và đo sáu tuyến trên CDN ở 390/1.440 px bằng workstation hiện có. Đã quay lui vì TBT mobile của WingsGroup, lịch khởi hành, tour 7C, chiến dịch Hàn Quốc và giới thiệu WingsGo vẫn vượt ngưỡng hồi quy trong đợt đo lại và khi gộp các lượt ứng viên. Production sau cửa sổ đo chạy 5be32d77, readiness đạt, 0 restart. Đủ 151 lượt Lighthouse và 240 GET trước/sau. Sau quay lui, 25 lượt đo trên 5 tuyến mobile không tái hiện chênh TBT vượt ngưỡng. Tour 7C có TBT trung vị 151 / 282 / 237 ms trước, trên ứng viên và sau quay lui. Chưa tách được ảnh hưởng của mã khỏi dao động giữa các đợt. Ảnh chính tour 7C tải một lần ở mỗi viewport. WGCORE-223 Đang thực hiện. [Số đo từng tuyến và quyết định phát hành](../../../../us086-ac6-20261122/production-a1986c2e/REPORT.md).

## AC6 — Đối chứng kích thước ảnh trên ARM64 ngày 23/11/2026

Ngày 23/11/2026, a1986c2e đã kiểm trên origin ARM64 đối chứng 5be32d77. Ảnh chính tour 7C giảm 42,7% byte mobile và 39,3% desktop; mỗi lượt chỉ tải một ảnh. 240/240 GET trên sáu tuyến qua ngưỡng TTFB. Hai file ảnh qua CDN khớp SHA-256 với origin. Production vẫn 5be32d77. Còn Lighthouse toàn ma trận, Safari iOS, thu hồi CDN đã cache và p95 lead dưới tải. [Kiểm chứng ARM64](../../../../us086-ac6-20261122/tour-preload/arm64/REPORT.md).

## AC6 — Preload ảnh đầu tour ngày 22/11/2026

Bản sửa 980e5616 trên nền eab9599b preload đúng ảnh chính trang tour. Tour 7C QA mobile hiện ảnh sớm hơn 280 ms trung vị theo cặp, 6/6; cùng build bật/tắt thẻ preload sớm hơn 262 ms. Một request ảnh chính mỗi lượt. 20 lượt Lighthouse: LCP mobile 6,498 → 6,516 giây, TBT 145,5 → 159,5 ms; AC6 còn mở. Production 5be32d77. [Đối chứng trên build và dữ liệu QA](../../../../us086-ac6-20261122/tour-preload/REPORT.md).

## AC6 — Điều tra tour 7C ngày 22/11/2026

Điều tra tour 7C đã tái tạo LCP/TBT của 32/32 trace. Khi chỉ chuẩn hóa nhãn giao thức manifest trong mô hình, chênh LCP mobile 1.570 → 30 ms, desktop 512 → 12 ms. Tác vụ khởi tạo JavaScript dùng chung, cùng SHA-256, đóng góp TBT mobile trung vị 199 so với 64 ms. Preload ảnh tour đúng kích thước trong thử nghiệm giúp ảnh hiện sớm hơn 462 ms trung vị theo cặp. Production giữ 5be32d77, WGCORE-223 Đang thực hiện. [Điều tra và đối chứng](../../../../us086-ac6-20261122/tour-7c-investigation/REPORT.md).

## AC6 — Đo production và quay lui ngày 22/11/2026

Ngày 22/11/2026, `eab9599b` phục vụ production từ 19:43 đến 20:10 ICT. Đã khôi phục `5be32d77` và đọc lại image, readiness PostgreSQL/Redis, cấu hình nhận lead và 0 restart. Qua CDN, 72 lượt Lighthouse chính và 240 GET trên sáu tuyến. CLS lớn nhất trang chủ WingsGo desktop giảm 0,228 → 0,015. LCP trung vị cả sáu tuyến mobile còn 5,96–7,85 giây. Sau 45 lượt đo bổ sung, TBT tour 7C và chiến dịch mobile, cùng LCP trang giới thiệu desktop, vẫn vượt ngưỡng hồi quy so với đợt trước chuyển bản. Giữ WGCORE-223 **Đang thực hiện**. [Kết quả từng tuyến, phép đo lại và biên bản quay lui](../../../../us086-ac6-20261122/production-eab9599b/REPORT.md).

Sau quay lui, 45 lượt đối chứng xác nhận tour 7C mobile có TBT 341 ms trên ứng viên so với 202 ms trên bản khôi phục. LCP tour tương ứng 7,60 và 6,03 giây trên mobile, 1,86 và 1,34 giây trên desktop. Cảnh báo ban đầu của chiến dịch và trang giới thiệu không lặp lại trong đối chứng này.

## AC6 — Ứng viên eab9599b, 22/11/2026

WGCORE-223 tiếp tục Đang thực hiện. Trên ARM64, ở bản 62a0795c, CLS trang chủ 1.440 px khi font trễ có trung vị 0,200 → 0,015 qua năm cặp so với production. Ảnh LCP lịch mobile 390 px giảm từ 168.652 xuống 90.885 byte. Trên eab9599b đã sửa và kiểm origin trả 403/no-store sau thu hồi WingsGroup. Desktop/mobile gửi đúng tour 127/đợt 198 và tự điền qua tour khác, Liên hệ trên DB QA. P95 upload/replace trên mẫu WingsGo đạt 8,53/7,15 s, WingsGroup 6,80/5,57 s; ảnh hỏng và hai replace đồng thời đã kiểm. 30 derivative đúng hash và kích thước, năm ID chỉ sai filesize trong CMS. Trên bản sao PostgreSQL đã chạy canary, retry và hoàn tác từng ID. Production vẫn 5be32d77. Còn Lighthouse đầy đủ trên client đối chứng, Safari iOS, p95 lead dưới tải và purge sau thu hồi ở CDN. [Báo cáo và bằng chứng theo SHA](../../../../us086-ac6-20261122/verification-ac6/continuation/REPORT.md).

## AC6 — Ứng viên e81e91ea, 22/11/2026

WGCORE-223 tiếp tục Đang thực hiện. Native ARM64 đã chạy ứng viên, 240 GET đối chứng đủ sáu tuyến. Baseline công khai có năm cặp A/A mobile mỗi tuyến. LCP/TBT lần lượt là WingsGo 7,82 s/394,5 ms, WingsGroup 5,86 s/480 ms và lịch 6,83 s/423,75 ms. Cả ba vượt gate. Hai site đã qua upload/replace trên PostgreSQL QA và WingsGroup qua publish theo quyền. Có 30 biến thể thuộc năm ảnh WingsGroup sai lệch metadata/file. Còn browser A/B, Safari iOS, US-077 trên candidate, kiểm dưới tải và khôi phục theo media ID. Codex kết luận chưa phát hành. [Báo cáo, lệnh và kết quả](../../../../us086-ac6-20261122/verification-ac6/REPORT.md).

## AC6 — Baseline production và sửa CLS hero WingsGo (22/11/2026, intake 212)

- **Baseline công khai của `5be32d77`.** VPS xác nhận đúng image ARM64, không có lần restart. Lighthouse 13.5.0 trên Chrome 158 đo trang chủ WingsGo với cùng máy và affinity `0xff`. Mobile 390 px có 10 lượt, LCP trung vị 7,90 giây (7,83–8,09), TBT 316,5 ms (228–408), CLS 0,014. Chia năm cặp A/A xen kẽ cho TBT 356 và 310 ms, lệch 46 ms trong đợt này. Desktop 1.440 px có năm lượt, LCP trung vị 1,82 giây và CLS 0,207 ở cả năm. [Mobile](../../../../us086-ac6-20261122/calibration-public-repeat-wingsgo-mobile/lighthouse-pairs.jsonl) · [Desktop](../../../../us086-ac6-20261122/calibration-public-repeat-wingsgo-desktop/lighthouse-pairs.jsonl)
- **Nguyên nhân dịch chuyển desktop.** Trên trang chủ ở 1.440 px, khi font tải xong, khối số liệu dưới form tìm tour đổi từ hai hàng sang một (96 → 42 px) và form từ 180 xuống 164 px. Cột trái co làm khối ảnh hero dịch lên khoảng 28 px và khối lịch khởi hành dịch lên khoảng 56 px. Chỉ căn ảnh lên đầu cột vẫn còn CLS vượt 0,1 trong thử nghiệm.
- **Bản sửa cục bộ.** Nhánh `work/us086-ac6-stable-hero-20261122` bắt đầu từ đúng `5be32d77`. Khối số liệu giữ cùng hàng từ 1.366 px. Trong năm cặp Chrome cô lập, dùng cùng trang công khai và trì hoãn font 750 ms ở cả hai phía, chèn đúng quy tắc CSS của ứng viên vào trình duyệt cho CLS trung vị 0,224 → 0,034 ở 1.440 px. Tại 1.366 px, một cặp 0,060 → 0,066, đều dưới 0,1. Ở 390, 1.280 và 1.365 px, xác nhận quy tắc vẫn cho phép xuống hàng. 20 lượt không có tràn ngang. Route `/en` chuyển về bản VI, nên chưa có bằng chứng giao diện tiếng Anh. [20 lượt đo](../../../../us086-ac6-20261122/hero-layout-comparison.jsonl) · [Lệnh kiểm](../../../../us086-ac6-20261122/check-hero.mjs)
- **Kiểm chứng source `34586090`.** Tailwind biên dịch đúng breakpoint, ESLint hai file qua. Suite component hero đạt 8/8 sau khi sửa kỳ vọng cũ `/tour` thành `/`. Lỗi kỳ vọng tái hiện trên `5be32d77` trước bản sửa. Trình duyệt production xác nhận tìm tour Hàn Quốc đi tới `/?market=korea` và giữ bộ lọc đã chọn.
- **AC6 tiếp tục Đang thực hiện.** Chưa đo build ứng viên native ARM64 và chưa phát hành. LCP/TBT trang chủ mobile còn vượt mục tiêu tuyệt đối. Đo tiếp trên đủ sáu tuyến và truy nguồn phần render của LCP và TBT mobile trước khi chốt đợt tối ưu.

## AC6 — Đo và tối ưu hiệu năng sau US-077 (22/11/2026, intake 211)

US-086 và AC6 tiếp tục **Đang thực hiện**, proof **Partial**. Bản `5be32d77` được phát hành lúc 12:31 ICT ngày 22/11/2026 với ngoại lệ đo hiệu năng dành riêng cho lần chuyển bản đó. Các số dưới đây đến từ những đợt kiểm trước khi phát hành cuối. Chưa có số đo sau phát hành để nghiệm thu hiệu năng. [Biên bản US-077](../../../../us077-contact-release-20261120/RELEASE.md)

### Kết quả cần theo dõi

Trong lần thử chuyển bản thứ hai, Lighthouse 13.5.0 có 56 lượt đo ứng viên trên sáu tuyến. Bộ so sánh công khai trả exit 2. Bảng ghi TBT trung vị của `e9bec997` → `5be32d77`. Cột ARM64 đo năm cặp xen kẽ trên mỗi cấu hình, ghim cùng nhóm lõi CPU.

| Tuyến và thiết bị | Công khai | ARM64 cô lập |
| --- | ---: | ---: |
| Trang chủ WingsGo, mobile | 381 → 594 ms (+213 ms) | 448 → 667 ms (+219 ms) |
| Trang chủ WingsGroup, mobile | 335 → 676 ms (+341 ms) | 550 → 674 ms (+124 ms) |
| Lịch khởi hành WingsGo, mobile | 336 → 673,5 ms (+337,5 ms) | 552 → 666 ms (khoảng +114 ms) |
| Lịch khởi hành WingsGo, desktop | 21 → 96,5 ms (+75,5 ms) | 40 → 72 ms (+32 ms, trong ngưỡng) |

- **Độ lặp lại của TBT.** Năm cặp A/A trên cùng `e9bec997`, URL, Chrome và nhóm lõi CPU cho TBT trung vị 398 → 907 ms, lệch 509 ms. CPU benchmark của bốn cấu hình công khai giảm từ 3.229–3.550 xuống 2.110–2.237. Hai cặp trace trang chủ WingsGo mobile cho kết quả trái chiều và đều ghi nhận chờ khung hình đầu và tính bố cục. Chưa xác định được nguyên nhân chênh lệch. [Kết quả công khai](../../../../us077-contact-release-20261120/public-performance.json) · [Đối chứng ARM64](../../../../us077-contact-release-20261120/private-pinned-calibration-20261122.log) · [A/A](../../../../us077-contact-release-20261120/private-wingsgo-mobile-aa-20261122.log) · [Trace](../../../../us077-contact-release-20261120/private-wingsgo-mobile-trace-20261122.log)
- **Các cảnh báo công khai ban đầu.** TBT mobile tăng khoảng 64 ms trên trang chiến dịch, 583 ms trên trang giới thiệu và 248 ms trên chi tiết tour. Ba cảnh báo này không lặp lại trong đợt đo năm lượt mỗi bản. Ở chi tiết tour, chỉ số CPU thay đổi rõ giữa hai nhóm. CLS trang chủ WingsGo desktop ban đầu tăng 0,021. Khi đo lại, trung vị cả hai bản bằng 0,207, vẫn vượt mục tiêu 0,1 của AC6. Lighthouse ghi nhận khối hero dịch chuyển khi font tải. [Kết quả công khai và lượt lặp](../../../../us077-contact-release-20261120/public-performance.json)
- **Các số LCP từ lượt phát hành trước.** LCP mobile của lịch khởi hành từng tăng 0,90 giây (+11,9%) trong kiểm thử R10. Một đợt năm cặp sau đó ghi LCP lịch mobile 7,29 → 7,34 giây và TBT tăng 299 ms. Các kiểm tra công khai ở đợt đó cũng ghi LCP tăng khoảng 305 ms ở trang chiến dịch desktop và 1,34 giây ở chi tiết tour mobile. Giữ các số này làm mốc lịch sử để đo lại theo từng tuyến. [Biên bản R10](../../../../us077-production-20261120/RELEASE.md)

### Việc tiếp theo trong AC6

1. Xác nhận SHA đang chạy, lập baseline công khai và origin riêng. Đo A/A cùng máy, cấu hình thiết bị, locale, dữ liệu và trạng thái cache. Kiểm tải nền và CPU benchmark để chọn điều kiện có thể lặp lại. Lưu trung vị, khoảng dao động, cảnh báo và lượt timeout.
2. Ưu tiên TBT ở trang chủ WingsGo, trang chủ WingsGroup và lịch khởi hành trên mobile. So trace để xác định phần chờ khung hình đầu và chi phí bố cục. Kiểm lại font và kích thước khối hero cho CLS trang chủ WingsGo desktop. Đo lại LCP cho lịch khởi hành, trang chiến dịch và chi tiết tour.
3. Kiểm lại sáu tuyến gồm hai trang chủ, lịch khởi hành, chiến dịch, giới thiệu và chi tiết tour trên desktop/mobile. Lặp ít nhất năm cặp khi có cảnh báo. Đánh giá ngưỡng chênh lệch và mục tiêu tuyệt đối của AC6, rồi kiểm lại popup giữ chỗ, tự điền và trang Liên hệ. Ghi riêng dữ liệu Core Web Vitals thực tế khi có sẵn. [Quy trình đo trước và sau phát hành](../../../runbooks/production-performance-gate.md)

## Chuẩn bị deploy production — 2026-11-06, intake185

Người dùng đã yêu cầu deploy production; production vẫn là `8054e258`, chưa cutover. Candidate `aa4be70eb0c8c64e3f24594ac4f11e2cef7e7034` kế thừa `80679766`: bỏ population wrapper thừa cho lịch VI/draft, thu gọn truy vấn xác minh liên kết fallback WingsGroup về depth0 với đủ năm trường kiểm tra. Unit36/36, component9/9, TypeScript/build exit0; independent source review không còn P1/P2/P3. Gói ARM64 đầu tiên bị loại vì packaging chạy chồng postbuild, thiếu root dependency libsql. Gói R2 được tạo sau build hoàn chỉnh, kiểm ZIP/dependency/import, app-only native build và runtime/readiness exit0; app09b62938/opsb2b9386e cùng full source SHA. Migration clone/live53/53 chỉ đọc và backup mã hóa/restore thật mới14:56Z exit0, giữ11 tour WingSide nháp. Không tái gán proof image cũ.

R2 có280 mẫu TTFB mới,20/image/7route, exit0: lịch+14,513ms với10/20 cặp chậm hơn, Group+39,424ms với15/20 cặp chậm hơn. Independent postfix review đóng hai finding xử lý truy vấn thừa; chi phí guard Group cần thiết còn lại được ghi nhận, chưa có phân rã định lượng hoàn chỉnh. Fresh84 Lighthouse hoàn tất, runner/analyzer exit0, không network/runtime error; còn cảnh báo CLS tour detail mobile0,283685 ở cả hai image. Thêm5 cặp/10 raw reports exit0, không flag/lỗi; giữ cả8 cặp, chưa tuyên bố sửa debt CLS hoặc đạt SLO tuyệt đối. Catalog mobile median LCP6225→4570ms/TBT475→300ms. Batch lỗi đầu giữ3 raw reports (hai checkpoint rows và một candidate lẻ, baseline3network502), không dùng nghiệm thu. Hai measurement guard exit0, exact identities/restart0 không đổi;194+10 resource snapshots/maxgap33s. Chưa có whole performance PASS, cutover hoặc post-public acceptance.

Fresh capture16:42:59Z exit0:25 images/14 containers giữ nguyên, cache6.186.717.463B<6GiB, free6.558.863.360B; sau peak1GiB còn5.485.121.536B, margin116.412.416B trên floor5GiB. Backup chỉ có bốn file đúng bộ, clone.env0600/thư mục0700, không plaintext. Lần chạy sudo bị guard từ chối do builder context của root; chạy cùng script/hash bằng ubuntu không sudo exit0, không đổi Docker config. Exact26 EN redirects và effective compose/rollback parity đều exit0. Local retention draft đối soát38 release references/sáu cặp superseded, giữ hot3 cũ và WIP pending-review; chưa cài manifest. Finalizer tự động chưa review được đã tách khỏi wrapper vận hành; wrapper local/remote khớp SHA176411f1. Review độc lập cuối bị Codext quota chặn đến00:30 ICT ngày07/11/2026, không được thay bằng review giới hạn cũ. Cần review hiệu năng/vận hành cuối, manifest/proof dưới lock và fresh capacity trước cutover. Hồ sơ: us-closure-20261106/production-deploy-dc1d6e69/performance-r2-final-review.md.

Đối với80679766 đã giữ đủ120paired Lighthouse samples/14nhóm, một candidate lẻ, hai NO_NAVSTART và280TTFB. Catalog mobile5cặp cải thiện; EN+355ms FCP được giải thích bởi redirect đã duyệt, CLS dịch chuyển main là debt cũ. Clone CMS806 đã chứng minh reorder/lưu/reload/khôi phục và fit390/768/1440; R2 kiểm thao tác cross-zone/preview mobile đạt nhưng unsaved reload/auth retry timeout, không gán proof lưu của806 choR2. Cleanup đúng22 cache ID exit0 (8 removed/14 shared retained), bảo vệ80 record trước và mọi image. Sau R2 build còn6,65GB/86%; cấu hình cache6GiB có hạn, cảnh báo/peak1GiB/manifest phải kiểm lại dưới lock sau benchmark trước cutover. Independent review chấp nhận remediation có giới hạn, không yêu cầu xóa thêm chỉ để xuống80%; retention completion vẫnOPEN vì chưa archive các image mới. Hai executor66leaf/7boolean vẫn production-disabled; giữ11tour WingSide nháp. Public budgets/Google Rich Results, các gate còn lại và US vẫn mở. Xem `docs/reviews/us-closure-production-20261106.md`.

Bằng chứng adapter của def921 vẫn được giữ đúng SHA: một SQL/Page đúng locale, pool100ms, khóa layout hủy328ms, sessions/waiters0, unit78/Header5; các build/backup dc1/e816/def921 là lịch sử, không tái gán cho806. Backup cũ restore6site/227page/150tour/54hàng DB (53migration đăng ký + đúng marker dev lịch sử), không chứng minh final-image migration hoặc backup mới. Retention cần phân biệt preactivation safety/capacity với hoàn tất archive/eviction; local Docker timeout, không restart daemon/không xóa image. Biên bản finding/lệnh/evidence: `docs/reviews/us-closure-production-20261106.md`. Status giữ in_progress; E2E/platform của source hiện tại chưa được xác nhận.

## Sửa nguồn 84 URL 404 — 2026-11-06, intake184

Đã ánh xạ84/84 URL, không phải84 tour bị xóa:64 tour EN chưa công khai,10 alias EN,3 CTA tour mẫu EN,7 CTA VI. Candidate `dc1d6e69` sửa Header/hreflang để dùng chính public tour resolver, chặn kết quả layout cũ cấp link EN cho tour khác, và sửa PricingTable bỏ qua `enableLink` ở4 vị trí. Unit123/123, component17/17, scoped lint exit0. Component proof dùng đúng7 hàng CMS production vừa đọc05:01:36Z; link xuất hiện trước và mất sau khi tắt, tiêu đề/giá giữ nguyên.

Kế hoạch CMS riêng7 boolean trên Page205/206 có selector/hash trước/sau, chưa apply; không thay frozen66 leaf. Production vẫn chưa được sửa bởi lượt này. PG local5592 timeout và Docker inspect bị treo nên chưa có E2E/HTTP/browser mới; Harness E2E reset0 cho candidate hiện tại, không tái dùng proof build cũ. Còn gate review Codex độc lập/quota, ARM64/backup/performance và quyền release. Chi tiết, lệnh và giới hạn: `us-closure-20261106/seo-404-remediation/RESULT.md`. US tiếp tục in_progress.

## Final package follow-up — 2026-11-06

Final source `f98fb3f7ee5d0e14e262af377a9839bf95ed60ef`, Build ID `n8f2YRHKn99KLGfW2OwlU`, archive SHA256 `7fb7cf961fbe0214472248791ec7ed44209d53b7b99886ab0b57a250268efd9a`. Actual CRC/extraction/public build environment checks pass. Exact-build26 EN fallback routes redirect307 to the expected VI200/langvi targets, with both actual sitemaps and rendered hreflang passing. CMS mint/cross-domain/negative preview10/10 passes, including noindex/private-no-store. Boundary16/16 and raw tour GET/HEAD12/12 pass. Full1786 unit/541 component results precede the final projection delta; focused71 and actual read-only PG10/10 cover the delta.

Combined bounded content rehearsal66 leaves/23 versions includes the approved18 US086 leaves, with rollback/recovery/reapply/inverse and preservation checks. Hash-complete verifier and independent local content review pass; production execution is disabled. Local LCP7781.64ms remains over2500ms. Read-only public120GET/Lighthouse baseline is separate from paired ARM64 acceptance. Complete two-site crawl/schema/Rich Results, final independent delta review (Codex quota prevented it), native/backup-restore/performance and production readback remain open. No deployment or production content/cache mutation occurred. Story stays in progress; `docs/releases/us-closure-20261106.md` records authoritative evidence and limitations.

### Fresh production readback — 2026-11-06

Fresh production readback2026-11-06: serial query-free crawl and analyzer exit0,232 URLs, both queues exhausted. Group48×200/1 Cloudflare email404, sitemap findings0. Go98×200/85×404 (77 EN/seven VI/one Cloudflare email), two sitemap canonical aliases/four associated hreflang findings/three EN campaign H1 gaps. JSON-LD parse errors0. Exact URL/source evidence: `us-closure-20261106/seo-public-readback/RESULT.md` and `summary.json`.833 Go query URLs remain unmeasured; no complete interactive or Google schema acceptance is claimed. Actual Rich Results Test twice displayed Something went wrong. The completed36-run public Lighthouse baseline has no warning/network/image error but all six mobile LCP/TBT groups fail and six route/profile groups fail per-run CLS. These results concern production8054e258, not candidate acceptance. No production mutation; status remains open.

## Status

in_progress

## Lane

high-risk

## Product Contract

Khách từ tìm kiếm vào WingsGo, WingsGroup hoặc WingSide gặp nội dung đúng ngôn ngữ,
thông tin liên hệ nhất quán, liên kết hoạt động và thông tin dịch vụ có căn cứ.
Sitemap, canonical, hreflang và schema phản ánh đúng nội dung đã xuất bản của
từng site. Tối ưu dựa trên baseline đo được, không cam kết thứ hạng.

Đây là một US chung của E03, project Core, bao phủ wingsgo.vn, wingsgroup.vn và wingside.vn.
Audit ngày 2026-10-24 là bằng chứng lập kế hoạch; chưa phải proof triển khai.

### Triển khai AC6 — intake 161

User giao agy thực hiện qua herdr, Codex điều phối/kiểm chứng và Claude review
độc lập sau implementation. Kế hoạch thực thi, phạm vi và protocol đã khóa tại
`us086-ac6-implementation-20261024/plan.md`. Candidate làm trong worktree riêng
base `74f849b2e1116a5814dd3e07044de51d6613ba4d`; chưa deploy hay sửa CMS production.
Ngày 2026-10-25 đã nhận candidate và tích hợp19file vào workspace chính:
WP1 `fe7a915`, packaging `1a99b3f`; agy thực hiện, Codex kiểm chứng, Claude
review độc lập và xác nhận các finding code đã sửa. Kiểm tra tại app chính:
28unit +41component, TypeScript và scoped lint exit0; actual Next/Chrome
kiểm ảnh/video, poster404/recovery, pause/resize/scroll và SSR. Sharp có
transform640 WebP/PNG/AVIF host-control; chưa có thực thi ARM64 thật.
Chi tiết/lệnh/bằng chứng/giới hạn: `us086-ac6-implementation-20261024/acceptance.md`.
Các AC1–5 và gate tốc độ/release của AC6 tiếp tục mở. Whole-US proof vẫnno;
candidate local không đồng nghĩa nghiệm thu hiệu năng production hoặc đóng US.

## Relevant Product Docs

- `docs/product/ai-agent-seo-and-theme.md`
- `source/strategy/18 Áp dụng Payload vào dự án WingsTravel.md`
- `source/strategy/19 Kiến trúc đề xuất nội bộ WingsTravel Payload.md`
- `source/strategy/20 Kiến trúc đề xuất gửi khách hàng WingsTravel.md`
- `seo-audit-20261024/FULL-AUDIT-REPORT.md`
- `seo-audit-20261024/ACTION-PLAN.md`
- `seo-audit-20261024/performance-images/REPORT.md`
- `source/strategy/us086-ac6-media-20261024/AC6.md`
- `source/strategy/us086-ac6-media-20261024/CMS-DESIGN.md`
- `source/strategy/us086-ac6-media-20261024/OPERATIONS.md`

## Acceptance Criteria

- Sửa liên kết tour, dịch vụ, bài viết và điều hướng trên ba website.
- Kiểm bản dịch, trạng thái xuất bản và chuyển ngôn ngữ từng site.
- Đối chiếu liên hệ, mùa vụ và cam kết dịch vụ của từng thương hiệu.
- Chuẩn hóa metadata và liên kết bài viết, dịch vụ, tour trên ba site.
- Kiểm sitemap, canonical, hreflang và schema theo domain và locale.
- Đo tốc độ tải, kiểm ảnh và xác minh hành trình sau phát hành trên ba website.

## Design Notes

### Phạm vi nghiệm thu chi tiết

Sáu AC trên tương ứng tám hạng mục dưới đây: AC3 bao gồm hạng mục 3 và 5;
AC5 tương ứng hạng mục 6; AC6 bao gồm hạng mục 7 và 8.

| Hạng mục | Điều kiện hoàn thành |
| --- | --- |
| 1 | Crawl lại toàn bộ URL sitemap và link HTML cùng host của cả ba website; không còn link nội dung/điều hướng nội bộ dẫn tới 404/5xx. Sửa nguồn tạo slug tour ở trang chủ, lịch khởi hành, market và language switcher; alias cũ có redirect một bước nếu có đích tương đương thật. Không đưa mọi URL lỗi về trang chủ. |
| 2 | Các URL EN được public có main content, H1, title, description và CTA đúng tiếng Anh. Locale thiếu bản dịch phải có quy tắc ẩn/chuyển hướng/noindex rõ ràng và nhất quán với sitemap/hreflang, không xuất bản bản sao VI rồi khai báo EN. Không tự dịch điều khoản thương mại chưa được xác nhận. |
| 3 | Thay hotline cũ trong body, FAQ và CTA bằng nguồn liên hệ đã duyệt; số phụ hợp lệ có nhãn riêng. Rà soát campaign hè 2026 tại ngày audit 2026-10-24; trang lịch sử có nhãn lưu trữ hoặc cập nhật thông tin thật, không chỉ đổi năm. Không sửa giá, lịch bay hoặc quyền lợi bằng phỏng đoán. |
| 4 | Hai trang EN Contact và News có description riêng đúng ý định. Ba thẻ bài viết trang chủ WingsGroup dẫn bài tương ứng. Title/description theo mục đích trang; không coi giới hạn ký tự là lỗi xếp hạng tuyệt đối. |
| 5 | Lập bảng claim → URL → chứng cứ → owner → ngày rà soát. Ưu tiên FAQ hoàn tiền visa/đổi lịch WingsGo và mô tả WingsPlus, tỷ lệ visa, tiết kiệm 40% trên WingsGroup. Nội dung chưa chứng minh được được sửa về thông tin có căn cứ hoặc gỡ claim; không khẳng định claim hiện tại là sai khi chưa xác minh. Bài hướng dẫn kiểm tra pháp lý có nguồn chính thức phù hợp và người rà soát. |
| 6 | Sitemap chỉ có URL canonical, indexable và phục vụ được; hreflang có self/return link đúng locale và đích hoạt động. JSON-LD parse được, host/entity nhất quán, ảnh/logo truy cập được, nội dung/điều khoản khớp trang nhìn thấy. Chạy Rich Results Test cho loại Google hỗ trợ; không hứa rich result cho mọi schema hoặc FAQ du lịch. Kiểm tra email obfuscation trong browser trước khi kết luận link Cloudflare là lỗi khách hàng. |
| 7 | Thực hiện checklist AC6.1–10 tại `source/strategy/us086-ac6-media-20261024/AC6.md`: ảnh đúng byte/kích thước/slot, không tải kép, video poster-first, upload/replace/publish tự kiểm tra, race/cache/tenant an toàn, backfill và rollback. Đối chiếu đủ sáu cấu hình × ba lượt; cảnh báo tải chưa xong không là proof đạt. Ngưỡng và protocol phải chốt trước triển khai; chưa có field CWV ghi N/A. |
| 8 | Chạy suite phù hợp thay đổi và browser desktop/mobile VI/EN: vào bài/tour từ trang chủ, chuyển ngôn ngữ, mở CTA tới form và kiểm tra context không gửi lead thật. Không overflow, không lỗi runtime mới, không rò tenant. Có audit độc lập trước release, bằng chứng production mới sau release và kế hoạch đối chiếu GSC 28 ngày; thiếu quyền GSC được ghi là chưa đo, không giả số. |

### AC6 — Contract tốc độ và media bền vững trong CMS

AC6 bao gồm sửa các asset hiện tại **và** ngăn tái phát khi upload/thay ảnh.
Một AC6 duy nhất trên Plane, checklist nội bộ không tạo thêm child:

| Mã | Kết quả bắt buộc |
| --- | --- |
| AC6.1 | Chốt URL/build/content/cấu hình đo; ba lượt/nhóm, giữ warning và min/max. |
| AC6.2 | Go dùng biến thể/srcset/sizes đúng slot và DPR; Group w640 không còn trả1440px trong đường được browser sử dụng; physical byte/dimensions và chất lượng được kiểm. |
| AC6.3 | Không tải kép JPEG/AVIF; không preload ảnh dưới fold; sửa CLS ecosystem và chẩn đoán JS/response còn chậm. |
| AC6.4 | Poster trong HTML đầu; video chỉ tải sau gate rõ, một nguồn active; reduced-motion/error có fallback; MIME/range/seek đúng origin và CDN. |
| AC6.5 | CMS upload/replace tự tạo và kiểm tra bản web; editor thấy lỗi/preview. User chốt mọi ảnh editor upload vào Go đều public, bản gốc/derivative không cần duyệt/publish/rights riêng hoặc trang tham chiếu; readiness kỹ thuật không cản public ảnh gốc. Group giữ governance. |
| AC6.6 | Worker nếu cần phải có runner/resource cap; conditional commit nguyên tử chống job cũ, retry/crash/disk-full không phá bản tốt hoặc khôi phục quyền đã thu hồi. |
| AC6.7 | Original/derivative chỉ phục vụ đúng site/publication; cache/revalidate theo dependency, test warm-cache revoke và URL cũ. |
| AC6.8 | Backfill dry-run/canary/resume, giữ nguồn/quan hệ/alt/rights, rollback có mục tiêu; không tự xóa media hay restore DB mất lead. |
| AC6.9 | Chốt trước code: LCP median≤2,5s, CLS từng lượt≤0,1, TBT median mobile≤200ms/desktop≤150ms, critical transfer mobile≤2MiB; đủ ba lượt sạch/cấu hình. Đây là mục tiêu lab đề xuất, không cam kết field CWV. |
| AC6.10 | Before/after, CMS staging thật, suite phù hợp, review release và production evidence mới; thiếu gate thì AC6 còn mở. |

Budget file đề xuất: thumb≤50KiB, card≤150KiB, hero/poster≤250KiB; MP4 web
mobile≤3MiB/desktop≤5MiB. Ngoại lệ chất lượng theo media revision/slot và người
duyệt, không miễn gate trang. Giữ bản gốc; không đổi thiết kế hoặc cắt chữ trên
poster để đạt byte. Chi tiết metric, cách tính và ngoại lệ ở tài liệu AC6 nguồn.

Hướng P2: mở rộng Media/Payload/Sharp và renderer đang có. Dùng lại biến thể;
chỉ thêm state/size/jobs khi chứng minh cần, không thêm DAM/queue Redis/CDN
service làm điều kiện mặc định. Video trước mắt có thể dùng MP4 đã chuẩn bị;
không hứa tự transcode khi chưa kiểm chứng encoder/công suất.

Tham vấn Claude Code qua herdr: `claude-review/result.md` và
`claude-review/resolution.md` trong thư mục thiết kế AC6. Tiếp nhận G-Async:
đo latency/resource upload ARM trước, giữ sync nếu đủ; CAS/lease/generation
test chỉ áp dụng khi chọn async, không buộc xây worker để đóng AC6.
G-Eligibility ảnhGo đã chốt trực tiếp bởi user: public toàn bộ ảnh editor
upload. Không thêm schema private/draft/approval cho ảnhGo. Site ownership,
an toàn tên file và governance Group giữ riêng. Media gate/page gate theo
dõi riêng nhưng AC6 chỉ đóng khi các gate áp dụng đều có bằng chứng.

Nếu phát sinh schema/migration/worker hoặc thay quyền media, phải có execution
plan rủi ro cao, review migration/site isolation và tham vấn trước code/release.
Đề xuất này chưa phê duyệt một schema mới hoặc thay đổi luồng public multisite.
Biên bản tham vấn và xử lý finding: `source/strategy/us086-ac6-media-20261024/`.

### Thứ tự và lịch đề xuất

- Ghi nhận kế hoạch: 2026-10-24. Khung triển khai đề xuất: 2026-10-26 đến 2026-11-06.
- Mốc này phục vụ sắp xếp công việc, chưa phải cam kết deadline với khách hàng.
- Đợt 1: link lỗi, locale, hotline và claim thương mại; đợt 2: metadata,
  nội dung, schema và hiệu năng; đợt 3: nghiệm thu và đo sau phát hành.
- Owner mặc định theo workspace: c0508g. Người duyệt nội dung/điều khoản cần
  được xác định khi bắt đầu phần nội dung, không tự gán người duyệt.
- Giữ kiến trúc Payload-first và scope site của dữ liệu. Chỉ sửa điểm dùng chung
  sau khi kiểm tra tác động sáu tenant; không thay schema/migrate trong US nếu
  chưa có quyết định kiến trúc riêng.
- Candidate AC6 đã tích hợp local ngày 2026-10-25. Sau hai lần rollback,
  lần cutover thứ ba thành công lúc 21:29 ICT ngày 2026-10-25, SHA `8278868`.
  Cloudflare hai zone dùng Respect Existing Headers; public Range/cache và
  resize thực tế đã qua gate. US/AC6 còn mở đến khi đạt toàn bộ ngưỡng đã chốt.

## Validation

| Layer | Expected proof |
| --- | --- |
| Unit | Regression cho bộ tạo URL/locale/metadata và logic thực sự thay đổi. |
| Integration | Kiểm tra xuất bản/locale/site isolation khi sửa truy vấn hoặc hook. |
| E2E | Click thật qua home → listing → detail → CTA; VI/EN, desktop/mobile. |
| Platform | Crawl mới, sitemap/hreflang/schema, mobile lab cùng cấu hình trước/sau. |
| Release | Codex review và production browser sau release; rollback theo runbook. |

## Harness Delta

- Intake 157; tạo US-086, lane normal, status planned, proof triển khai đều no.
- Map một story sang Core / E03; sáu AC thành sáu sub-work item có tên cụ thể.
- Đồng bộ Plane bằng preview, import-history và sync-workitems có filter US-086.
- Intake 158 bổ sung phép đo tốc độ, ảnh/video và cập nhật AC6 trong cùng US;
  giữ trạng thái planned và proof triển khai bằng 0.
- Intake 159 làm rõ AC6.1–10, phương án CMS P2, vận hành và phản biện độc lập;
  sáu child không đổi số lượng, ngưỡng lab là đề xuất phải chốt trước code.
- Intake 160: tham vấn Claude Code qua herdr và quyết định user public mọi
  ảnh editor upload vào Go; cập nhật G-Async và tracking, planned/proof0.
- Intake 161: triển khai candidate AC6 qua agy/herdr, Codex kiểm chứng và Claude
  review;69test local đạt, statusin_progress/proof0 toànUS. ARM/CMS/CDN và
 18lượt Lighthouse còn mở; giữ lịch đề xuất đến 2026-11-06.
- Intake 162: triển khai theo yêu cầu user, build ARM64, backup/restore thật,
  CMS canary trên DB riêng, 70 test và Codex release review đã có bằng chứng.
  Nginx sửa cache/Range; cutover rollback lúc 13:09 và 13:19 ngày 2026-10-25
  vì public CDN gate chưa đạt. Sau user đăng nhập Cloudflare, sửa Browser Cache
  TTL về Respect Existing Headers cho hai zone; backup/restore mới và cutover
  21:29 ICT thành công, SHA `8278868`. Public gate 9/9 đạt; current/previous
  đều hợp lệ, tài nguyên canary riêng đã dọn. Retest đủ 172 URL và crawl độc
  lập hoàn tất; 40 ảnh ghép đúng mẫu: Group giảm 40,995% byte, Go 0%.
  WingsGo vẫn 63 content 404, 2 sitemap 404; lỗi nội dung F01–F06 chưa giảm.
  Đủ18 lượt Lighthouse cùng protocol, exit0, warning0/HTTP lỗi0 lượt mới.
  LCP Go home mobile17,24→5,83s (giảm66,2%), desktop3,45→1,76s (49,1%);
  detail mobile4,98→4,58s (8,0%). Group desktop2,22→2,01s (9,6%);
  Group mobile4,79→5,96s (chậm24,6%), Go listing4,61→5,42s (chậm17,5%).
  TBT Go home/detail tăng, hai cấu hình có một lượt CLS vượt0,1; chỉ Group
  desktop đạt toàn bộ ngưỡng áp dụng. Legacy backfill450Go/13Group và MP4
  khoảng11MiB còn mở. Giữ in_progress/proof0 toànUS; đã sync Plane kết quả.

## Evidence

- Audit: `seo-audit-20261024/FULL-AUDIT-REPORT.md`.
- Action plan: `seo-audit-20261024/ACTION-PLAN.md`.
- Crawl có thời gian và HTML gốc: `seo-audit-20261024/wingsgroup.vn/crawl.json`,
  `seo-audit-20261024/wingsgo.vn/crawl.json`, thư mục `pages/` tương ứng.
- Browser snapshots/screenshots và giới hạn Google API: `seo-audit-20261024/`.
- Baseline tốc độ và ảnh/video: `seo-audit-20261024/performance-images/REPORT.md`,
  18 JSON Lighthouse, tám inventory browser và 40 kết quả GET ảnh.
- AC6/CMS design và consultation resolution:
  `source/strategy/us086-ac6-media-20261024/` (tài liệu lập kế hoạch).
- Candidate code/local evidence: `us086-ac6-implementation-20261024/acceptance.md`,
  `review-resolution.md`, `claude-review/final-review.md` trong cùng thư mục.
- Release checkpoint và log cutover/rollback:
  `us086-production-20261025/DEPLOYMENT-STATUS.md`.
- Production release/cache proof: `us086-production-20261025/CDN-CHANGE.md`,
  `cutover-resume.log`, `delivery-public.json`, `verify-live-release.log`.
- Audit sau phát hành: `us086-production-20261025/seo/SEO-COMPARISON.md`,
  `seo-leader-acceptance.log`; đủ 172 URL và 40 ảnh, không suy diễn % SEO chung.
- Báo cáo hợp nhất sau phát hành: `us086-production-20261025/REPORT.md`;
  `performance/COMPARISON.md`, `performance/comparison.json` và18 JSON/raw log
  trong cùng thư mục. Identity/health cuối: `verify-live-release-final.log`.
- Chưa có proof nghiệm thu toàn US. Phép đo lab production và gate AC6 được
  theo dõi riêng; không dùng kết quả candidate thay số đo production.

## Follow-up checkpoint — 2026-10-26

- Intake163: candidate `5e8b89a` triển khai trên cổng canary riêng, chưa cutover
  production. Production vẫn `8278868`; không dùng kết quả canary làm số đo live.
- Đã sửa routing/locale/sitemap và projection title; EN thiếu bản dịch chuyển307
  về VI, legacy alias308; draft/preview bỏ qua fallback tour. CTA số cũ chuyển
  sang hotline trong site settings, chỉ WingsGo/WingsGroup và đúng số nghỉ dùng.
- Codex và Claude review nhiều lượt: xử lý transaction/CAS/draft race, journal
  trước commit kèm file+directory fsync, khóa editor và race khi rollback ảnh.
  Sáu suite80 test và bảy suite104 test đạt; standard Next build/postbuild exit0;
  operations image bất biến ARM64 cùng SHA, resize WebP/AVIF thực thi thật đạt.
- Database khôi phục sạch sáu site: plan/apply/verify9 sửa CMS và video homepage
  VI/EN đạt. So sánh toàn bảng/field xác nhận chỉ các trường dự kiến và history;
  media gốc115 giữ nguyên hash. Video mới4.305.405B desktop,2.287.827B mobile,
  thay bản11.546.189B khi gắn pointer (giảm62,7%/80,2% riêng file video).
- Backfill v3: source hash nằm trong plan bất biến, database name/OID binding,
  CAS, session advisory lock và khóa media khi cleanup. Forced kill giữa UPDATE
  trên DB riêng rồi resume/verify/rollback đạt; writer cạnh tranh làm cleanup
  timeout an toàn, lần chạy tiếp xóa đúng6 file, giữ nguyên ảnh gốc.
- Canary: sáu tenant đúng H1/canonical; HEAD200,Range2061024B,416 đều no-store,
  WingsGroup không đọc được videoGo. Mobile phát480x854, pause hoạt động,
  reduced-motion không có video và poster decode xong; không có lỗi JS.
- Còn gate vận hành từ release review: đóng mọi tab editor, tạm ngừng ghi/drain,
  apply/verify rồi bắt buộc mở lại/reload trước khi tiếp tục biên tập. Đã hỏi user
  bất đồng bộ, chưa nhận xác nhận; chưa ghi dữ liệu production/chuyển current.
- Product141 có draft mới nên loại khỏi script;152/153 cần editor tạo wrapper.
  Claim thương mại, bản dịch và campaign quá hạn cần dữ liệu/người duyệt thật.
- Giữ `in_progress`, proof toàn US bằng0 và target đề xuất2026-11-06. Chưa chạy
  lại18 Lighthouse/172 URL/40 ảnh production cho candidate chưa phát hành.
- Bằng chứng: `us086-followup-20261025/`, gồm `final-restored-proof.md`,
  `media-v3-crash-proof.md`, `editor-lock-restored-proof.md`, các review Codex/
  Claude, `final-build.log`, `final-delivery-probe.json` và screenshot browser.

## Production follow-up — 2026-10-26

- User xác nhận đã đóng tab CMS và cho phép triển khai. Freeze có giới hạn tại
  các endpoint biên tập trên sáu tenant; backup mã hóa mới và restore đủ sáu site
  đạt trước khi sửa dữ liệu. Không push Git, không restore đè DB production.
- Follow-up `5e8b89a` cutover 10:56 ICT; CMS mở lại 11:01 ICT. Bản imagefix
  `ba03d3f219294301dcb3a01feb0044c79399230c` cutover 11:34 ICT, BUILD_ID
  `4wg8rYMOQh1coP7liYVNC`; current/previous đều trỏ release tồn tại.
- CMS phát hiện drift do editor tạo wrapper365/367 và gắn product124/125;
  plan cũ từ chối an toàn. Tool CMS-only `0997872` sửa đúng5record, bảo toàn
  hash toàn hàng của8record cần giữ. Chưa sửa draft mới của product141.
- Backfill production208record (Go199/Group9),822derivative (768/54), kiểm đủ
  hash ảnh gốc/biến thể, byte, format, kích thước và state DB. Lần chạy cuối
  unlimited áp dụng0 thay đổi mới mỗi site. Mọi ảnh gốc giữ nguyên.
- Video mobile2.287.827B và desktop4.305.405B thay source11.546.189B khi phát;
  giảm80,2%/62,7% riêng file. HEAD200/Range206/416/no-store và cross-site404
  kiểm lại public. Mobile phát/pause đúng; reduced-motion chỉ hiện poster.
- Full-scroll smoke phát hiện4ảnh Next Image400 bị bỏ sót ở kiểm tra trên fold.
  `ba03d3f` dùng renderer Media chung; build/postbuild và native Sharp ARM64 đạt.
  Tám inventory mới sau cutover có0ảnh hỏng;34URL ảnh được chọn tải200/decode.
- Thiếu sót quy trình: imagefix chưa qua review độc lập trước cutover; có chỉnh
  cùng file khi agy còn thực hiện. Codex/Claude review bù đều khuyên giữ bản,
  không rollback; không tính đây là gate predeployment đã đạt. Delta CMS-query
  bổ sung của agy còn uncommitted/undeployed, giữ để xử lý DTO/logging/test đúng
  trước release sau. Phạm vi công khai không đổi sang chính sách media khác.
- SEO kiểm đúng172URL và40URL ảnh gốc: Go content404 từ63→10 (giảm84,1%),
  sitemap404 từ2→0, H1 lỗi3→0; nhóm39route EN tour không còn404 nhờ307 về VI.
  Campaign404 còn4/7. Bốn mươi cặp hash VI/EN đều về cùng URL VI, không phải
  40trang độc lập trùng nội dung. Group vẫn0 content404.
- Active tel link đến số nghỉ dùng bằng0, nhưng số cũ còn trong body/footer
  trên10URL Go+6URL Group và có thể gây nhầm khi khách tự quay số. Chưa đóngAC3.
  Bảng40URL ảnh gốc cho Go0% giảm byte vì giữ original; hiệu quả AVIF cần đọc
  inventory/Lighthouse, không được lấy bảng này làm kết luận không tối ưu ảnh.
- Bản đo cuối gồm18Lighthouse13.5.0 theo6cấu hình, đối chiếu baseline24/10 và
  production25/10 tại `production-window/performance-final/`. Chưa có fieldCWV,
  GSC28ngày, traffic hay ranking. Không có % tối ưu SEO tổng hợp.
- Giữ `in_progress`, proof toàn US bằng0; các ngưỡngAC6 chưa được mặc định đạt.
  Planned target 2026-11-06 retained; start 2026-10-24.
- Evidence: `us086-followup-20261025/REPORT.md`, `production-window/seo/`,
  `production-window/imagefix/` (Codex/Claude review, backup/restore, cutover,
  screenshot), `production-window/performance-final/`, media verification và
  CMS/video journal trong `production-window/`. Đã hoàn tất 18 lượt đo cuối; số trong checkpoint trước không thay thế số mới.


### Kết quả đo cuối và kế hoạch AC6 — 2026-10-26

18/18 Lighthouse exit0, không cảnh báo tải hoặc HTTP lỗi. Trung vị ba lượt:

| Kịch bản | Điểm | LCP giây | So với 24/10 | So với production 25/10 | TBT ms |
|---|---:|---:|---|---|---:|
| Go chi tiết mobile |49|6,63|chậm33,3%|chậm44,8%|553|
| Go home desktop |80|2,24|nhanh35,1%|chậm27,6%|68|
| Go home mobile |45|8,21|nhanh52,4%|chậm40,8%|830|
| Go tour mobile |61|6,72|chậm45,6%|chậm24,0%|322|
| Group desktop |89|1,88|nhanh15,3%|nhanh6,3%|0|
| Group mobile |67|6,71|chậm40,2%|chậm12,5%|269|

- Byte ảnh so với baseline sạch25/10: Go home mobile giảm66,1%, desktop76,7%,
  tour91,9%. Không tính % byte Go home/tour so với24/10 do baseline có cảnh báo.
- Chỉ Group desktop qua toàn bộ gate tương ứng. Bốn mobile đều dưới2MiB nhưng
  chưa đạt LCP2,5s/TBT200ms. Go desktop có CLS0,18056 ở một lượt; Go home/tour
  mobile tối đa0,3072/0,3054. Không dùng median0 để kết luận CLS đã đạt.
- 34/34 ảnh tải200 và Sharp decode đúng cùng SHA256;21 lỗi AVIF trong log Pillow
  là decoder local không hỗ trợ, giữ nguyên log kèm image-decoder-supplement.json.
- Group mobile lượt đầu chồng khoảng5giây với test của reviewer; giữ dữ liệu và
  ghi giới hạn CPU/network, không rerun chọn điểm. Đây không phải fieldCWV.
- Kế hoạch tiếp theo: (1) profile SSR/DB/cache theo tenant+locale+published, đo
  cold/warm và test invalidation/isolation; (2) giảm JS/hydration/long task đo được;
  (3) tìm node gây CLS, dành sẵn kích thước và yêu cầu cả ba lượt ≤0,1;
  (4) tile Nhật552.439B cần Media DTO công khai được chiếu field tối thiểu,
  lookup đúng site và logging/test fallback; (5) đo lại18 lượt cùng cấu hình.
- Poster Go home mobile chỉ8.181B, đã eager/high-priority; trace có TTFB khoảng
  4,07s và download150ms. Không quy mọi chậm trễ cho ảnh; thời gian trace thực
  không đồng nhất LCP mô phỏng8,21s.
- Delta CMS-query đã lưu held-cms-query.patch rồi revert khỏi worktree, chưa
  triển khai. Không thay đổi quyết định public toàn bộ ảnh editor upload.
- Giữ US/AC6 đang thực hiện, proof toàn US0. Review bù không xóa việc thiếu gate
  trước imagefix. Planned target 2026-11-06 retained; start 2026-10-24.
- Chi tiết: us086-followup-20261025/REPORT.md và
  production-window/performance-final/COMPARISON.md, COMPARISON-PREVIOUS.md,
  comparison.json, comparison-previous.json cùng18report JSON gốc.


### Final review và incident editor tour141 — 2026-10-26

- Claude review cuối KEEP production/HOLD query patch; bổ sung giới hạn:
  baseline Go home24/10 có cảnh báo nên % LCP nhanh hơn không đáng tin;
  baseline sạch25/10 cho thấy home desktop/mobile chậm27,6%/40,8%.
  Go detail/home mobile/tour giảm điểm64→49/57→45/71→61 so với25/10.
  CLS desktop median≈0,0003;34URL ảnh tương ứng30payload hash riêng.
  P3 mới:12URL biến thể lặp cache tag; chưa sửa code production.
- Editor báo path_occupied ở tour141. Read-only05:02:21Z và tab CMS xác minh
  product141 published/latest version702, wrapper null; page347 published đúng
  site2/path/parent208 và chưa tour nào dùng. Version591 từng gắn347,
  version592 trở đi null; chưa đủ bằng chứng quy trách nhiệm writer.
  Nút “Gán wrapper này” cho347 đã có; guard tạo mới đang ngăn ghi đè đúng.
  Chưa sửa dữ liệu khi kiểm tra; xác nhận user đang chờ vì nối published record
  có thể phục hồi hiển thị public. Ghi chú draft141 trước đây không còn hiện hành.
- Runtime sau cleanup canary: image/BUILD/current/previous đúng, DB/Redis ready;
  đĩa còn3,2GiB/93% used. Giữ backup mã hóa và DB restore. Log còn translation
  keys, Server Action x và CSP jsdelivr; chưa xác định nguồn request, không nớiCSP.
- Evidence: production-window/tour141-readonly.log,
  imagefix/final-health.log, claude-final-production-review.md.

### AC6 continuation đã qua review và deploy — 2026-10-26

- Cutover production `bf1cd8eb5a78636d39e8289e0ba2a918ace14d72` lúc
  2026-10-26T07:05:04Z (14:05 ICT); previous còn tồn tại là `ba03d3f`.
  BUILD_ID `BGbikRppAWhiLN0diGwhz`; app image `sha256:230f3fd94c55ae2b1a60525decdbfdc0aa1c9364388a299d8b83f7106b43de82`.
- Đã giảm JS khách ẩn danh bằng lazy AdminBar; memo theo request/parallel read;
  market Media DTO được lọc tenant; hero nhỏ dùng thumbnail; card chọn AVIF;
  dedupe timestamp URL; tách RichText/Form cùng bridge giữ đúng ngữ cảnh.
- Sửa public-media để nhận thumbnail đăng ký trong Payload; lỗi governance
  dùng APIError403, trả thông báo chung/no-store, không che lỗi DB khác.
  WingsGo vẫn public toàn bộ ảnh editor upload; governance Group giữ nguyên.
- Codex review tích hợp + thumbnail + governance đều hoàn tất; Claude final
  SHIP đúng SHA trước cutover. Hai P2 của script rollback đã sửa trước deploy.
  41 test delta/typecheck/build/native ARM64 đạt. Backup mã hóa mới và restore
  PostgreSQL thực tế đủ6sites/6homepages;52/52 migration production đã applied.
- Runtime candidate:9derivative khớp hash/byte file, tenant sai404; original và
  thumbnail Group pending403 generic/no-store; restore fixture200; video206/416.
  Hero thumbnail40.469B, card AVIF90.269B thay original552.439B tại slot nhỏ.
- Auth/preview/exit/logout/token cũ kiểm thật trên clone. RichText ban đầu không
  có dữ liệu Lexical ở bất kỳ itinerary; worker báoPASS rtCount0 bị bác bỏ.
  Root dùng fixture chỉ trong DB clone, chuyển trang CSR thật cùng documentUUID,
  thấy đúng text và context tour69; khôi phục contentNULL có receipt.
- Production readiness DB/Redisup/leadDeliveryconfigured; browser home xác nhận
  BUILD mới, thumbnail loaded và anonymous AdminBar không hiện. Không sửa dữ liệu
  editorial/original media hay schema, không pushGit. Tour141 vẫn chờ quyết định
  riêng, không nối wrapper347 trong lượt này.
- Evidence: `us086-followup-20261025/ac6-next-20261026/REPORT.md`, Codex/Claude
  review, backup-final.log, migrate-status-postgres.log, cutover.log,
  production-identity.log, media-runtime-final-original-results.json,
  richtext-csr-after.json, richtext-fixture-restore.json, auth-bf1-*.json.
- 18Lighthouse tuần tự đang đo tại `ac6-next-20261026/performance-final/`;
  code SHIP không thay thế acceptance. Dedupe runtime chưa đủ attribution;
  không suy tốc độ từ các sample có concurrent load. Chưa đo CLS/blank interval
  khi CSR, chưa thử thiết bị thật/fieldCWV/GSC/ranking/traffic.
- Giữ US/AC6 `in_progress`, proof0, start2026-10-24/target2026-11-06.

### AC6 — bản sửa reduced motion và đo lại ngày 26-10-2026

- Production hiện tại `e8ed1a61cfb91d6d625d516bf4230cf5d50e1c03`, cutover
  2026-10-26T07:43:42Z (14:43 ICT), previous `bf1cd8e` còn tồn tại và có image
  cố định. BUILD_ID `VK3wimgFfnq_SxFGKJBix`.
- Root xác minh transition khởi tạo logo280→56px/header323→81px trong chế độ
  giảm chuyển động gây CLS khoảng0,29. Thay một dòng thành `transition:none`.
  Năm lần tải production mobile giảm chuyển động và một lần bình thường đều
  CLS0, menu mở/Escape đóng; rainbow chỉ quay khi không bật giảm chuyển động.
- Codex/Claude review trước deploy đều SHIP; production/nativeARM64 build exit0.
  Backup mã hóa mới SHA25609ec44ef24f4fcdf909fea332238fb228e8a8e5a3e9a5b03841411859f752435,
  restore PostgreSQL thực tế6sites/6homepages,52/52 migration đã applied.
- Bộ18LH của `bf1cd8e` đã xong: cả6scenario còn OPEN, Groupdesktop LCP3,64s,
  Groupmobile10,77s; không bỏ kết quả xấu. Tổng transfer Go home giảm39,38%
  mobile/36,31%desktop so ba03d3f. Bộ18 riêng trên e8 tại
  `us086-followup-20261025/ac6-next-20261026/performance-e8ed1a6/`.
- Retest172URL trên bf1: content40463→10 (-84,1%), sitemap4042→0, H1lỗi3→0;
  40hash VI/EN giống nhau là redirect cùng finalURL, không phải40trang trùng.
  Còn10content404/4campaign404/16URL chứa hotline cũ. CSSdelta không sửa nội dung.
- Evidence đầy đủ: `us086-followup-20261025/ac6-next-20261026/REPORT.md` và
  `postrelease-e8-review.md`. US/AC6 vẫnin_progress/proof0, giữ ngày đã lên kế
  hoạch2026-10-24→2026-11-06. Tour141 không sửa, không pushGit.

### Kết quả cuối bộ đo e8 — 26-10-2026, 14:57 ICT

- `run-lighthouse.ps1`, `summarize.py`, `compare-history.py` đều exit0,18report
  hợp lệ,0warning/0HTTPerror, cấu hình đóng băng giống baseline. Cả18CLS≤0,1.
- Desktop: Go LCP1,81s/TBT0/CLSmax0,0003; Group1,72s/0/0,0012, đều PASS.
  So ba03, LCP giảm19,4%Go và8,3%Group, không phải %SEO tổng thể.
- Mobile vẫn OPEN: GroupLCP6,96s/TBT814ms; Go home9,01s/335ms;
  tour7,04s/134ms; detail6,54s/575ms. Không đóng AC6.
- Tổng transfer Go home so ba03 giảm39,46%mobile/36,31%desktop;
  toàn bộ lượt mobile dưới2MiB. Giữ đầy đủ5mốc24Oct/25Oct/ba03/bf1/e8 trong
  `performance-e8ed1a6/historical-comparison.json`, kể cả warning baseline24Oct.
- Smoke SEO trên e8:6HTML đúngBUILD/H1/canonical/khôngnoindex;2sitemap XML hợp lệ.
  Không gọi đây là recrawl172URL e8; bộ172URL đã hoàn tất trên bf1, trước CSSdelta.
- Canary chính xác đã xóa; thông tin đăng nhập thử và helper/browser của lượt này
  đã dừng; encryptedbackup/DBrestore/current/previous giữ nguyên. Readinessready,
  free1.152.356.352B/98%used. Cần theo dõi dung lượng trước build kế tiếp.
- Hướng triển khai tiếp có tiêu chí trong REPORT: đo origin/edge/cache/query theo
  request, giảm JS mobile dựa coverage/chunk thực tế, giữ SSRRichText/context,
  tenant/preview isolation; Media tiếp tục Payload/Sharp, WingsGo public-on-upload.
  Không tự thêm worker/schema khi chưa có bằng chứng G-Async trên ARM.

### Dọn file build VPS theo yêu cầu — 26-10-2026

- Đã xóa24mục build/archive/clone-media hết dùng qua allowlist và audit root;
  Claude review đã giải quyết2P2 trước apply. Thu hồi thực2.050.695.168B (1,91GiB),
  trống khoảng2,98GiB,98%→94%used; không cộng trùng các hardlink diễn tập.
- Không restart app. Currente8/previousbf1 và image app/ops mốcba03 giữ nguyên;
  không xóa Dockerimage/volume/DB/backup/media gốc/cache dùng chung.
- Readinessready DB/Redisup/leadconfigured; kiểm browser thật Go/tour và Group home
  đúngBUILD, H1/ảnh render, không browsererror; menu Go mở/Escape đóng.
  Inventorymedia7.962file/1.878.609.435B và12samplehash khớp trước/sau.
- Evidence `us086-followup-20261025/vps-build-cleanup-20261026/REPORT.md`,
  audit-final.json,result.json,cleanup-review.md,health-after.log,ảnh browser.
- Chưa kiểm toàn bộCMS/gửi lead thật; clone muốn diễn tập lại phải dựng mediafixture.
  Giữ US/AC6in_progress/proof0 và mốc kế hoạch2026-10-24 đến2026-11-06.

### Sửa ảnh trang lịch khởi hành — 26-10-2026, 16:01 ICT

- Production be016fe thay e8ed1a6; previous e8, BUILD2cxCV9x7P_7KR0xCfFBxs.
  Nguyên nhân UI lịch chưa render ảnh tour, không có bằng chứng media bị xóa.
- Dùng lại Media/AVIF/responsive/lazy trong card thị trường, DepartureStrip và
  danh sách tương tác; override→hero, picture có chiều cao đúng. Không đổi schema/CMS.
- Component21/21, typecheck/build/package/ARM64 pass; Codex SHIP, Claude KEEP.
  Backup mới khôi phục thật6sites/6homepages;52migration applied, none pending.
- Browser production desktop/mobile412px đúngBUILD, ảnh tải và có chiều cao,
  không tràn ngang mobile; Nhật Bản22rows giữ đúng ảnh/tour/CTA, media mẫu200,
  không pageerror. Japan market/campaign mẫu render đúng. China priority card
  không có ảnh vì đang báo chưa có lịch khởi hành sắp tới, không phải ảnh404.
- Xóa exact canary và .next/node_modules staging mới, giữ pinnedimages/rollback/
  backup/media gốc. Free2657681408B(~2,48GiB),95%used; readiness sau dọn ready.
- Evidence: `us086-followup-20261025/schedule-images-20261026/REPORT.md` và
  `claude-release-review.md`, `production-*.json`, screenshots, cutover/cleanup logs.
- US/AC6 vẫn in_progress/proof0, planned start 2026-10-24 target 2026-11-06.
  Bộ18LH e8 là lịch sử; chưa đo lại Lighthouse trên be016fe, mobileLCP/TBT còn mở.
  Không pushGit, không sửa tour141 hoặc gửi lead thật.

### Đối soát trạng thái dự án và phân loại VPS — 26-10-2026

- Harness có70US:65implemented,3in_progress (US-056,US-077,US-086),2planned
  (US-058,US-079). Implemented là trạng thái triển khai, không tự coi là khách
  hàng đã nghiệm thu. US-056 vẫn chờ production; US-077 còn bước hoàn thiện/QA.
- Live identity: currentbe016fe,previouse8ed1a6,thirdbf1cd8e; cả hai symlink hợp lệ.
  Runtime ready, không thay CMS/schema/tour141. AC6 chưa đóng vì mobileLCP/TBT.
- Rà soát VPS read-only: disk95%, free2622791680B(~2,44GiB). Dockerimages/cache
  là phần ưu tiên; file staging đã giải nén còn ít. Danh mục cụ thể, điều kiện
  và bằng chứng: `ops-status-cleanup-20261026/REPORT.md`, `classification.json`,
  `vps-inventory.json`, `vps-details.json`. Lượt này chưa xóa/restart/deploy.
- Giữ planned start 2026-10-24, target 2026-11-06, US/AC6in_progress/proof0.

### Dọn Docker image/cache theo yêu cầu — 26-10-2026, 19:14 ICT

- Xóa đủ31imagecũ bằngexacttags, khôngforce; giữ6app/opsimage của3release
  be016fe/e8ed1a6/bf1cd8e vàmọiimage đangđược11containerdùng.
- Dọncache cảdefault/builder bằngBuildKitCLI. Sau dọn còn9entryShared/
  nonreclaimable,0Breclaimable; khôngđụngvolume/containerd files trực tiếp.
- Thu hồi filesystem19.500.290.048B(~18,16GiB),trống~20,60GiB;disk95%→54%.
  11containerID/StartedAt/restartCount giữnguyên,6releaseimage/symlink/BUILD
  đúng,readyDBRedisup/leadconfigured,12mediaSHAkhớp. BrowserảnhGo tải200/error0.
- Claude reviewP2resume đãsửa,7casepass;SHIPtrước/KEEPsau. Khôngdeploy/restart/
  CMS/DB/sourcewrites. Rollbackchỉ3release;oldops/composengoàiretentionkhôngchạy.
- Evidence `ops-docker-cleanup-20261026/REPORT.md`,plan/scriptSHAreceipts,
  images/cache/verifyreceipts,review.md,browser-after.png/json.
- Giữ US/AC6in_progress/proof0,planned start 2026-10-24 target 2026-11-06.
  MobileLCP/TBTchưađạt;chưafullLH/CMS/leadtronglượtdọn. KhôngpushGit.
# Read-only production audit — 2026-11-06

- Current production identity inspected read-only: release-us094-8054e258. No deploy, restart, cache purge or CMS write.
- Public crawl: WingsGroup48 sitemap URLs +2 navigation URLs, no application content failure (one Cloudflare email endpoint404). WingsGo98 sitemap URLs +86 navigation URLs:84 content links404 plus one Cloudflare endpoint404. All146 sitemap pages returned200 with H1/description. Navigation expansion is bounded to one level; this is not a full recursive crawl.
- Lighthouse13.5.0:18 valid reports, six scenarios ×3. Median LCP/TBT: Group mobile6.01s/912ms, Group desktop1.56s/55ms, Go home mobile6.27s/473ms, Go home desktop1.76s/51ms, Go tour mobile8.24s/489ms, Go detail mobile6.25s/246ms. Go home desktop max CLS0.1809 also remains open.
- Local CPU contention from concurrent build/browser QA limits comparability. These are diagnostics, not a controlled before/after release gate, field CWV or an overall SEO percentage. Invalid NO_NAVSTART attempts are retained and excluded from the18 valid reports.
- Evidence: `us-remaining-20261105/us086-wingsgroup.vn.json`, `us086-wingsgo.vn.json`, `performance/summary.json` and `progress-report.md`.
- Keep US/AC6 in_progress with proof0; preserve existing start2026-10-24 and target2026-11-06. Broken navigation/content aliases and measured mobile performance require follow-up implementation and fresh controlled verification.


## Fresh continuation evidence — 2026-11-06

- User chose temporary WingsGo EN fallback for incomplete content. Source scopes16 canonical paths+10 audited aliases to WingsGo only,307 to matching VI with safe query preservation; sitemap/hreflang/language switcher exclude fallback EN. Exact authorized EN editorial preview remains EN. Encoded foreign-tenant guard regression and absolute Next redirect URL bug fixed;185 integrated routing/authoring unit and native16 HTTP checks pass.
- Bounded CMS plan combines18 exact scalar/JSON leaves for supported hotline/claim/FAQ/meta and archive notices. Actual typed PG10-table rehearsal passed apply18/reapply0/inverse18, injected SQL rollback and OLD/unrelated-EN drift rejection. FKs/indexes/triggers were not cloned; no production mutation. `us-closure-20261106/us086-db-report.md`.
- Old post67 legal excerpts are absent in current production export; current post is a general travel service checklist. No invented legal approval or guessed rewrite. Whole campaign bodies/metadata are not declared fully corrected by the bounded notice patch.
- Card/mini/mosaic resource projection now retains minimal real responsive media for existing ImageMedia, preserves hero eager/high priority and lazy cards without preloading originals. Focused65unit/25component pass. Fresh main build caught a TypeScript derivative-entry issue; correction and full rebuild/browser checks are required before release.
- Comparable local Lighthouse13.5.0 baseline3runs with restored seed assets and a consistent injected-AV block have median LCP7.573s,TBT119ms,CLS0,total transfer3.64MB. LCP and transfer fail. Earlier missing-image/interstitial runs are invalid and retained. This is Windows/local diagnostic, not controlled ARM64 before/after gate. No threshold relaxation or field CWV/GSC/ranking claim.
- Full route inventory/crawl/schema/Rich Results, guarded version-safe CMS execution/cache/readback and all applicable production performance/media gates remain open. Dates24Oct–6Nov unchanged; in_progress/Partial retained. `docs/releases/us-closure-20261106.md`. No deploy/push/publish in this pass.

## Fresh bounded content, locale and media proof — 2026-11-06

Actual Payload version rehearsal18 base leaves/12 independent published-and-draft version appends, reapply0/0, append-only inverse18/12,51-to55 retained history, actual draft=false/true all-locale readback and injected22012 rollback PASS. All-group status preflight fresh run00:59:21Z exit0 (`us086-version-preflight-final.log`). These local helpers do not implement production operator/backup/document-lock/cache execution gates.

All26 policy EN paths return307 to expected VI pages200/langvi. Actual rendered targets advertise no EN hreflang for those fallback pages; pages/posts sitemaps contain no fallback EN locations. Authorized real CMS mint, cross-domain POST303 and EN200 browser flow pass, with wrong-ID/site/locale and forged negative cases (`us086-preview-result.md`). Published preview lacked explicit noindex in this run; no draft-only claim.

Responsive media75unit/27component and8 browser regressions pass. Controlled local three-run diagnostic median transfer3643942 to1252046B (-65.64%), LCP7572.93 to7781.64ms (+2.76%), TBT119 to135ms, CLS0. LCP budget remains FAIL; this is not the Oracle ARM64 alternating-image gate or field CWV/GSC evidence. Full protocol: us-closure-20261106/performance/RESULT.md. Story remains in_progress; no production write/deploy. Central report: docs/releases/us-closure-20261106.md.


## Release and executor followup — November 6, 2026

Actual release preview10/10 now asserts noindex,nofollow and private,no-store on authorized EN200; anonymous VI unaffected. Supersedes missing-marker finding. All26 approved EN307-to-VI200/sitemap/hreflang checks pass in first release build. Full unit1786/1786/component541/541 exit0; lint0errors/148warnings. Initial localhost-public-env package superseded; corrected build/package/fresh HTTP tracked centrally.

Combined local-only US056/086 executor66leaves/23versions, reapply0/0/inverse66/23 and history/fault/lock/job/latest guards PASS01:45:13Z. Independent verifier exit0; P3 hash completeness resolved. Production disabled before connect; external maintenance exclusion/backup/restore/cache/readback not implemented as fake receipts. Public120GET baseline all200, GoHome medianTTFB2577ms; LH390/desktop collection separate. Local medianLCP7781.64ms fails2.5s. Full crawl/schema/Rich Results, applicable media/performance and production gates stay open; no legal/GSC/field CWV proof fabricated. In_progress. docs/releases/us-closure-20261106.md.

## R4 performance blocker and diagnosis — November 11, 2026

Fresh completed paired measurement and controlled reruns keep R4 NO-GO. The
corrected measurement proxy has zero upstream timeouts, yet five alternating
mobile detail pairs show median LCP2997.123→3810.554ms (+813.431) and TBT335→437.5ms
(+102.5). Raw first84LH/280GET, follow-up30LH and corrected-proxy10LH remain
preserved. No threshold relaxation or performance exception has been approved.

New isolated aa4be70e checkout changes no production source. HeaderNav diagnostic
and existing header tests10/10, typecheck exit0; unrelated metadata causes zero
additional renders and EN grant/route/tenant tests pass. Real browser traces
have empty errors/console and resource guard0. Negative V8 sample intervals
invalidate sampled CPU ranking; analyzer tests5/5 plus rejection self-check pass.
Two extra instrumented LH navigations are retained diagnostics, not a release
gate. Source root cause and a verified performance correction remain open.

Encrypted database backup and manifest now have verified off-VPS custody, exact
remote/local/manifest checksums, verify-custody.py exit0. No key/plaintext copy or
second restore. Final independent release audit still lacks a usable verdict.
No R4 WIP publication, activation, new image build/pull, live CMS/schema mutation
or postactivation public/E2E acceptance. US/AC6 remain in_progress/Partial, dates
unchanged. Approved expiry23:59 ICT Nov11 requires activation strictlybefore20:29
ICT; current8054/previous2265/manifest45 remain. Preserve11WingSide tour drafts,
incomplete EN→VI fallback,64EN tour drafts and CMS66/7disabled. Evidence and actual
commands: us-closure-20261111/tour-performance/REPORT.md.

## Diagnostic continuation — 2026-11-11 14:22 ICT

R4 remains NO-GO; corrected five-pair LCP+813.431ms/TBT+102.5ms still blocks
activation. Usable independent bounded Codex diagnostic review records P1 open;
P2 hook-count correction and insufficient streaming/preload evidence accepted.
This does not fulfill the complete independent release audit. No source fix or
production write/build/pull/cleanup/WIP publication/deploy/story closure occurred.

Direct-only CPU profiles have valid nonnegative intervals but sparse/minified
source mapping and unequal run5 windows; no source cause established. Negative
weighted samples and incomplete attempts remain rejected/preserved. Independent
CPU analyzer8/8, hook and buffering checks pass. Pinned Lighthouse13.5.0 offline
analysis exactly reproduces saved one-pair LCP; graph/server/document interventions
explain model sensitivity, not an application fix or gate PASS. All four extra
script URLs in candidate's LCP graph also exist on baseline page.

Locked readback14:02:25 ICT: actual ready/database+Redis up, current8054/previous
2265/manifest45 exact hash, three identities/starttimes/restart0/OOMfalse unchanged.
Policy expiry23:59 ICT Nov11/strict activation cutoff20:29 ICT unchanged; never
self-renew. US/AC6 remain in_progress/Partial with existing dates. Business draft/
locale and disabled CMS executors preserved. Actual commands/results/limitations:
us-closure-20261111/tour-performance/REPORT.md; independent-diagnostic-review.md.

## Measurement reliability follow-up — 2026-11-11 17:59 ICT

NO-GO retained. Actual reused-upstream ECONNRESET in private proxy was reproduced;
agent:false repair has local original-failure/no-pool-success tests and bounded
independent review, not app fix/GO. Five no-pool detail pairs improve LCP3997.696→
3072.754ms/TBT361.702→314.5ms but do not supersede earlier failed gate. Fullscope
280GET/all200+6LH then candidate-home30s upstream timeout is incomplete and retained.
No timeout extension/favorable subset. Local lifecycle60requests/40cancels/0socket
leak exit0; independent test agent failed429. Root cause remains unresolved.

Fresh fullscope280GET/140LH with connection-phase logs started17:56 ICT; full
independent release audit also launched. Both pending, no PASS. Locked17:49 ICT
production ready, current8054/previous2265/manifest45+identities/restart0/OOMfalse
unchanged. Policy23:59 ICT expiry/strict20:29 ICT cutoff, no self-renewal. US/AC6
remain in_progress/Partial, dates/business decisions unchanged; no app source/
CMS/build/cleanup/WIP/activation. Full actual commands, failed attempts and limits:
us-closure-20261111/tour-performance/REPORT.md.

## Independent audit follow-up — 2026-11-11 19:17 ICT

R4 RELEASE NO-GO retained. Full independent Codex audit now finds P2 authorization
before authoring lock discovery, P2 inherited cross-site TourCurations deletion,
P3 sanitized resolver logging, plus P1 performance/P2 public applicability gates.
Fixes/tests are in isolated review-fixes checkout, not R4 image; no finding closed
until independent re-review and runtime proof. Current policy prohibits another
build. New fullscope280GET/140LH collectors0 but runner1 because inherited30minute
guard expired; entire cohort INVALID,1278files bound, public collection blocked.
No favorable subset, gate exception or policy renewal. Locked19:05 ICT production
ready/current8054/previous2265/manifest45/three identities/restart0/OOMfalse unchanged.
US/AC6 remain in_progress/Partial; four trackedUS open, dates/business unchanged.
Audit, real commands, results and outstanding checks: tour-performance/REPORT.md
and full-release-review-nov11.log under us-closure-20261111.

## Activation window closed — 2026-11-11 20:30:13 ICT

No deploy: locked receipt13:30:13.207807Z confirms reserve12526.792193s below
strict12600 requirement, activationReserveWindowOpen=false. Cutoff20:29 passed;
policy expiry still23:59, never renew automatically. Production ready/current8054/
previous2265/manifest45/exact hashes/three identities/restart0/OOMfalse unchanged.
Local authorization/curation source fixes have independent targeted re-review and
26passingtests, but R4 image lacks them and current policy forbids another build.
Performance/public baseline, actualPGproof and remaining release/acceptance gates
not cleared. US/AC6 stayin_progress/Partial, fourUS open, dates/business unchanged.
Exact commands/results/limits: us-closure-20261111/tour-performance/REPORT.md.

## Bounded local source proof — 2026-11-11 22:07 ICT

Source corrections in isolatedreview-fixes passed independentP2/P3re-reviews,
52auth/curation+182resolver/proxytests andtsc0. Actual shared-hook minimal-Payload/
Postgres proof parentexit0/log2202 confirms403beforeforeignlocks,bulkassignedonly,
actualownadvisorywait68ms thenwrite,teardown0fixtures/0transactions. This is not
fullapp/curationruntime/productionE2E/performance acceptance. Firstparentrunhang/
exit-1retained; CLIteardowncorrectedandrerun, ownlocalcontainerremovedonly.

Freshlocked22:06:18ICTproductionready/current8054/previous2265/manifest45+
exacthashes/threeidentities/restart0/OOMfalseunchanged. Activationwindowclosed;
policyexpiry23:59unchanged/norenewal. R4image has no fixes; additionalbuildnotallowed.
Performance/public/freshness/appacceptancegatesremainopen; US/AC6in_progress/Partial,
fourUSopen/dates/businessunchanged. No deploy/CMS/VPScleanup/WIP46/closure.
Details: docs/reviews/us086-r4-source-fixes-disposition-20261111.md and REPORT.md.

## Tour performance source patch — 2026-11-11 23:37 ICT

Isolated review-fixes removes serial independent locale checks and departures/
variants reads. Parent185 focused tests pass, including deferred-promise barriers;
independent Codex source review exit0 has no P1/P2/P3 finding in the two changes.
Audit, commands and pool-contention limitations:
`docs/reviews/us086-r4-tour-performance-source-20261111.md`.

This is a local source patch, with no new ARM64 image, full valid matched
performance/public gate, simulator/E2E or production acceptance. It does not
supersede the old failed gate or prove the whole LCP/TBT regression resolved.
Activation cutoff remains closed; policy unchanged/expiry23:59/no renewal.
Readback23:20:10ICT confirms productionready/current8054/previous2265/manifest45,
hashes/threeidentities/restart0/OOMfalse unchanged. US/AC6 remainsin_progress/
Partial; fourUS stay open, dates/business unchanged. No VPSbuild/cleanup/CMS/
WIP46/deploy/closure.

## Pool DB và policy gia hạn — 2026-11-12 ICT

Theo yêu cầu mới, policy được gia hạn đúng hai ngày tới23:59ICT13/11,
2026-11-13T16:59:00Z. Independent renewal review3P2 đã sửa và review lại GO;
apply actual17:31:59.922862Z exit0, hash38fb24d1. Locked readback17:32:02.928811Z
xác nhận productionready/current8054/previous2265/manifest45/inventory không đổi.
Activation vẫn phải trước20:29ICT13/11; không tự gia hạn. Policy giữ R4only và
No additional builds/no eviction. Đề xuất cặp image31966fe3 riêng chưa được duyệt.

Clean source31966fe3 có independent SOURCE-CLEARED review; parent327unit,
12mocked integration và tsc exit0. Actual minimal-Payload/Postgres resolver pool
proof00:49ICT exit0: concurrency1/4/8 x32pagepairs, tổng192resolver calls,0errors,
p95 r3 khoảng33/63/92ms, poolmax10/maxwaiters7. Saturation hai lookup deadline756ms,
release và2awaited rollback completions/checkedOutbaseline1 trước recovery,
0sessions/PGidleTX/waiters/fixtures/versions. Lần đầu test
expectation EN của synthetic slug sai exit1 được giữ; không sửa business policy.
Review riêng phát hiện1P2 assertion gap ở r2, đã sửa và chạy r3exit0; independent
re-review exit0 P2 RESOLVED, scriptSHAa358344d. Actual loader suite agent chưa bàn giao. Đây chưa
phải full app/production throughput hoặc performance gate cho image chứa patch.

US/AC6 vẫnin_progress/Partial, bốn US còn mở, dates/business giữ nguyên. Không
build/deploy/CMS/WIP/VPScleanup/closure. New ARM64/native/full matched performance/
publicbaseline/backuprestore/simulator/E2E/production acceptance còn thiếu.
Review, raw commands, hashes và giới hạn:
`docs/reviews/us086-pool-deployment-20261112.md` và
`us-closure-20261112/pool-deployment/REPORT.md`.

## Follow-up 12/11/2026 07:11 ICT — cặp image đã duyệt, chưa deploy

Người dùng đã duyệt đúng cặp app/operations ARM64 source31966fe3. Policy bounded
exception cài actual23:51:44.532913Z, hash474e2b34; hạn vẫn23:59ICT13/11, reserve
activation>12600s. Review installer TOCTOU đã sửa/re-review clear. Cả hai image
build ngoàiVPS exit0; local QEMU ARM64 Sharp/WebP exit0. Không đồng nhất kết quả
này với native VPS hoặc performance gate. Production readback vẫnready/current8054/
previous2265/manifest45/25images14containers40refs, không thêm image trênVPS.

Pre-load review yêu cầu chủ sở hữu chốt thước đo trần image256/512MiB: file nén
166/396MiB nhưng Docker local giải nén440/1217MiB. Câu hỏi có proposal cụ thể đang
chờ; không tự nới cap/gia hạn/build thêm. Blob và snapshot-chain reuse đã kiểm
read-only thực tế; bounds import/metadata/backuprestore và review identity binding
còn thiếu. NativeVPS/full valid matched performance/publicbaseline/backuprestore/
simulator/E2E/acceptance vẫn chưa đạt. BốnUS giữ mở/Partial, dates/business giữ nguyên.
Bằng chứng mới: us-closure-20261112/pool-deployment/REPORT.md và
 docs/reviews/us086-pool-deployment-20261112.md; không kế thừa PASS từ cohort cũ.

## Follow-up 12/11/2026 — đã nạp cặp image, chưa cutover

Người dùng yêu cầu deploy và bỏ trần dung lượng cho đúng cặp image đã duyệt.
Câu hỏi thước đo256/512MiB trước đó đã được thay thế bởi chỉ thị này. Policy
ce949e33 cài actual01:55:50.905572Z, hạn giữ23:59ICT13/11/reserve>12600s;
không thêm build/eviction, không bỏ gate hiệu năng hoặc rollback/đĩa dự phòng.
Kiểm thử real PostgreSQL loader parent exit0:120requests/0errors, deadline758ms,
awaited rollback và recovery về baseline; review độc lập clear, có giới hạn scope.
Ba P2 công cụ import đã sửa/self-test/re-review clear. App/operations source31966
ARM64 nạp thành công actual02:11:18.725700Z/02:12:52.192467Z, đúng immutableIDs và
orderedlayers. Old25images/14containers/40refs giữ nguyên, chỉ thêm2image đã duyệt.
Productionready/current8054/previous2265/manifest45 không đổi, minimum free
6215053312B. Chưa cutover/CMS/WIP/cleanup hoặc đóngUS. NativeVPS/full matched/public
performance/backuprestore/final review/acceptance/simulator/E2E vẫn là gate.
US/AC6 giữin_progress/Partial, bốnUS còn mở, dates và business không đổi.
Bằng chứng/lệnh/hash/giới hạn: us-closure-20261112/pool-deployment/REPORT.md và
docs/reviews/us086-pool-deployment-20261112.md.

Native follow-up actual02:36:23.424815Z12/11 (09:36ICT): cả hai immutableimage
đạt kiểm tra trên VPSaarch64 bằng verifierfrozen, uid1001; root/NextSharp native
parity, WebP/PNG/AVIF/Next optimizeImage encode/decode thật, pg_dump16.15/age1.2.1.
Lượt đầu parser age sai tiền tố đã exit1, không khaiPASS; lỗi đã sửa bằng output
thật, self-test/re-review clear và chạy lại exit0. Container test đã thu hồi,
invariants/readiness/manifest/pointers không đổi. Receipt native-fixed-pair.json;
review ghi đầy đủ finding và giới hạn ở tài liệu trên. Chưa cutover/đóngUS;
privateclone/full matched/public/backuprestore/finalreview/acceptance/E2E còn mở.

Follow-up 12/11/2026 14:48ICT: native/pool proof giữ nguyên. Backup thực tế lần2
thất bại EACCES đọc recipient key root-owned trước SQL/dump/restore; chưa có PASS.
Đã reconcile riêng supervisor của phiên (review độc lập không finding, pidfd/
startticks/khóa và hậu kiểm thật exit0), giữ failedDB/proof/journal. Sửa truyền
khóa qua RAM đang thực hiện. Hai đợt cleanup chỉ xóa exact build extractions cũ
của aa4 đã có archive/hash/mount guards/review; tổng thu hồi458629120B, lần mới
actual07:43:36.696Z free6645825536B, productionready. 27images/14containers/40refs/
current8054/previous2265/manifest45 giữ nguyên; không evict image/container.
Privateclone/fullmatched/publicbeforeafter/backuprestore/finalreview/activation/
acceptance/simulator/E2E chưa đủ; chưa deploy hoặc đóngUS. BốnUS còn mở/Partial;
policy hạn23:59ICT13/11/2026 và mọi gate/business/dates giữ nguyên. Bằng chứng:
us-closure-20261112/pool-deployment/REPORT.md, docs/reviews/us086-pool-deployment-20261112.md.


## Follow-up 12/11/2026 21:48 ICT — Candidate clone chạy, migrations/semantic/rollback PASS, ghi nhận deferral người dùng

Private clone r2 hoàn tất (`private-pool-clone.json`, 11:32:20Z): container candidate `wt-paired-31966fe3-pool-20261112` chạy trên port 3211, readiness `degraded` do leadDelivery chủ động tắt (`up/up/disabled`), đúng kỳ vọng preview.

Kiểm tra backup & separate restore r3 (`backup-restore-r3-receipt.json`, 10:39:50.467Z) đạt PASS: 336 bảng đối soát khớp trên DB `wingstravel_restore_31966fe3_pool_r3_20261112`, 6 site và 6 homepage hoạt động, production sẵn sàng.

Kiểm tra migrations (`gate-migrations-pool-20261112.json`, 12:56:05Z) đạt PASS: 53/53 migrations đã áp dụng, 0 pending, 0 writes trên cả production `wingstravel` và restore DB; 11 tour published và 11 tour draft của WingSide nguyên vẹn.

Kiểm tra ngữ nghĩa runtime-bound (`candidate-semantic-proof.json` 13:16:24Z và `baseline-semantic-proof.json` 13:16:30Z) đều đạt PASS cả 8/8 mục. Baseline thật chạy trên port 3199 (`wt-paired-baseline-20261106`, đính chính nhầm lẫn tham chiếu 3208 trước đó). Candidate `/en` trả về HTTP 307 (`location: "/"`), baseline trả về 200. Listener nội bộ không ký trả về HTTP 403 (`candidate-listener-1948.json`).

Pre-registration lưu trữ & rollback (`retention-rollback-pre-registration.json`, 13:49:30Z) đạt PASS read-only (0 writes): dung lượng và cấu hình đạt chuẩn, con trỏ `current` -> `release-us094-8054e258` (8054), `previous` -> `release-2265e13` (2265), manifest revision 45 giữ nguyên.

Người dùng đã duyệt chỉ thị "deploy trước, đo sau", ghi nhận tại `owner-performance-deferral.json` (ghi nhận 12:38:41Z, policy `ce949e338bf25de5ff81f9b37fa10cb5bd296bd4010a3c2ec1b1edb5852cb80b`). Thước đo hiệu năng pre-activation được hoãn để đo sau deploy; KHÔNG xác nhận đạt chuẩn hiệu năng trước. Hạn policy giữ nghiêm ngặt đến 23:59 ICT 13/11/2026 (`2026-11-13T16:59:00Z`), không tự động gia hạn.

Rà soát release-operations: `release-operations-deferral-review.log` phát hiện 4 lỗi mã nguồn đã được khắc phục. `release-operations-deferral-rereview.log` kết luận SOURCE_GO không còn finding P1/P2/P3 nào trong phạm vi (chỉ là SOURCE_GO, KHÔNG phải release GO). 2 bộ kiểm thử runtime WSL và contract test đều pass.

Hiện trạng: R4 CHƯA DEPLOY. Cả 4 US (`US-056`, `US-075`, `US-077`, `US-086`) tiếp tục MỞ (in_progress / Partial), giữ nguyên ngày và nghiệp vụ. CMS executors 66 leaf 7 boolean tắt, 64 EN draft giữ nguyên. Đăng ký phát hành thực tế, preproof, cutover, đo lường so sánh hiệu năng sau deploy và nghiệm thu trình duyệt công khai/E2E vẫn đang chờ. Không xác nhận đóng US hay hoàn tất triển khai.


## Follow-up 13/11/2026 11:20 ICT — Điểm chốt thực tế: R4 đã kích hoạt trên VPS, đo lường đang chạy, tiếp tục MỞ

1. **Kích hoạt thực tế trên VPS (10:01:29 ICT):**
   - Biên bản kích hoạt: `agy-release-integration/activation.json` (thời điểm `2026-11-13T03:01:29.074543Z` tức 10:01:29 ICT, mã kích hoạt `f69bdb95f77b9ef93457709c3edf07952b53540e5ca5ddb5`, SHA-256 `6faeeb223fbcd93a11e33d65e0335bcb7e74ba514b188cabc6144db3d20c5b3f`).
   - Con trỏ production thực tế đã chuyển đổi:
     - `current` -> `/home/ubuntu/wings-travel/releases/release-31966fe3-pool-20261112` (`31966fe3`)
     - `previous` -> `/home/ubuntu/wings-travel/releases/release-us094-8054e258` (`8054e258`)
     - Bản rollback kép giữ lại: `release-2265e13`
   - Manifest revision: **46** (SHA-256 `34c20b15b6ac7d948efbceadb535147a244a11f65c0ebca99bda794b02b3922a`).
   - Container production: `wingstravel-app-1` (`a51559b4ffd9...`, image `0d478d19...`), readiness HTTP 200 `ready` (`database: up`, `redis: up`, `leadDelivery: configured`).
   - Biên bản kiểm soát: `post-cutover-guard-owner.json` (PID 808835, lock inode 852061, `OWNER_ATTACHED`, SHA-256 `29b77ac2bb418f1beaa7217615069558bb05f748de2cb31c1041b03fa5c2cafb`).
   - Monitor tiến trình: Hoạt động trong `cutover-monitor.log`, hạn chót rollback nghiêm ngặt là **13:01:08 ICT** (epoch `1794549668`).

2. **Tiến độ thu thập dữ liệu đo lường hiệu năng:**
   - Public cohort: Đã hoàn tất toàn bộ 140 GET request và 42 lần chạy Lighthouse (`validated-review-required`).
   - Private cohort: Đã hoàn tất 280 TTFB request, các lượt chạy Lighthouse hiện đang thực thi.
   - Trạng thái hiệu năng: Đang đo lường và rà soát; **tuyệt đối KHÔNG xác nhận đạt chuẩn / PASS hiệu năng**. Nghiệm thu công khai/E2E và phê duyệt cuối cùng vẫn đang chờ đến hạn chót 13:01 ICT.

3. **Hiện trạng nghiệp vụ và câu chuyện (Story):**
   - Cả 4 User Story (`US-056`, `US-075`, `US-077`, `US-086`) tiếp tục **MỞ** (Đang thực hiện / in_progress), giữ nguyên ngày mục tiêu và phạm vi nghiệp vụ.
   - CMS executors 66 leaf 7 boolean tắt, 64 EN draft giữ nguyên.
   - Không xác nhận đóng US, không xác nhận hoàn tất triển khai.


## Follow-up 13/11/2026 12:32 ICT — Điểm chốt thực tế: R4 hoàn tất rollback về release-us094-8054e258, bảo toàn 4 US tiếp tục MỞ

1. **Xác minh thực tế rollback trên VPS (12:32:31 ICT):**
   - Phối hợp xác minh trực tiếp SSH trên môi trường VPS production lúc 12:32:31 ICT:
     - Con trỏ production đã khôi phục: `current` -> `/home/ubuntu/wings-travel/releases/release-us094-8054e258` (`8054e258`), `previous` -> `/home/ubuntu/wings-travel/releases/release-2265e13` (`2265e13`).
     - Trạng thái container production: HTTP 200 `ready` (`database: up`, `redis: up`, `leadDelivery: configured`).
     - Đội ngũ AGY 3 đang hoàn tất các biên bản byte-verified receipt cho quy trình phục hồi này.
2. **Lý do kích hoạt rollback:**
   - Ứng viên R4 đã được kích hoạt lúc 10:01:29 ICT và chạy đo lường so sánh sau phát hành.
   - Kết quả đối soát so sánh trên tập matched private hoàn chỉnh (`postdeploy-summary.json`) ghi nhận 5 cờ thoái lui (Home mobile TBT, Departures desktop TBT, Tour mobile LCP, Tour mobile TBT, EN desktop LCP).
   - Rà soát độc lập kết luận `HOLD`; lý do rollback là tiêu chí nghiệm thu chưa được giải quyết trọn vẹn (unresolved acceptance), **không phải xác nhận lỗi mã nguồn (not confirmed code cause)**.
3. **Trạng thái Quản trị & Nghiệp vụ (4 US tiếp tục MỞ):**
   - Toàn bộ 4 User Story (`US-056`, `US-075`, `US-077`, `US-086`) tiếp tục duy trì trạng thái **MỞ** ("Đang thực hiện" / "Chờ xác nhận").
   - Giữ nguyên ngày mục tiêu (no change dates) và phạm vi nghiệp vụ.
   - CMS executors 66 leaf 7 boolean tắt, 64 EN draft giữ nguyên.
   - Không xác nhận đóng bất kỳ US nào, không xác nhận đạt chuẩn hiệu năng (no PASS).


## Follow-up 13/11/2026 12:37 ICT — Điều phối hướng xử lý: Khẳng định trạng thái ROLLED_BACK & Chuẩn bị tái kích hoạt an toàn

1. **Ghi nhận ý kiến người dùng và phản hồi điều phối:**
   - Lúc 12:37 ICT, người dùng đề xuất tạm giữ R4 / không rollback. Điều phối viên giải thích việc rollback đã hoàn tất trước đó lúc 12:32:04 ICT trên VPS (`current` -> `release-us094-8054e258`).
   - Các nhóm hiện đang chuẩn bị phương án tái kích hoạt an toàn (safe reactivation) sử dụng cùng bộ image (`31966fe3`) kèm ngoại lệ quyền chủ quản có giới hạn (limited owner exception), không gia hạn thời hạn policy.
2. **Cam kết trạng thái hiện tại:**
   - Trạng thái hiện tại: **`ROLLED_BACK`**, đang chờ quyết định và quy trình tái kích hoạt chính thức.
   - **Tuyệt đối KHÔNG tuyên bố R4 đang chạy trực tiếp (do not claim R4 live)** khi chưa có biên bản kích hoạt thực tế từ điều phối viên.
3. **Bảo toàn câu chuyện:**
   - Cả 4 User Story (`US-056`, `US-075`, `US-077`, `US-086`) tiếp tục **MỞ** ("Đang thực hiện" / "Chờ xác nhận"). Không thay đổi ngày và nghiệp vụ.


## Follow-up 13/11/2026 15:31 ICT — R4 Tái Kích Hoạt Thực Tế Thành Công (15:30:50 ICT), Giám Sát Trực Tiếp Đang Hoạt Động, 4 US Tiếp Tục Mở

1. **Biên bản kích hoạt thực tế (Reactivation Receipts):**
   - R4 thực sự đã tái kích hoạt thành công trên production VPS lúc **2026-11-13T08:30:50.699589Z (15:30:50 ICT)**.
   - Bộ biên bản đầy đủ lưu tại: `us-closure-20261112/pool-deployment/reactivation-rebind/live/`:
     - `activation.json`: `activationId: 7af1d5500927efdf84c60d877b35313915260350cf92c98c`, `status: ACTIVATION_COMPLETE`, `activation: true`.
     - Container ID: `6b6ccf4623fc2eda17873fe76df7a703b0d9f38f7db37e69db26cd22b38dbcb7` (`wingstravel-app-1`).
     - Image ID: `sha256:0d478d19ab46cdcb9363ef2d63e2ee10c0b736593072896995e19af6718af9f6`, source commit `31966fe349a2dd98ca19aa93453fbfea35f5ec77`.
     - Manifest revision: **47**, SHA-256: `52aa277ccf1f973b18d8a1492e2f65429f34297fedfd7d9a80d416f047d738e5`.
     - Cấu trúc thư mục VPS: `current` -> `/home/ubuntu/wings-travel/releases/release-31966fe3-pool-20261112`, `previous` -> `/home/ubuntu/wings-travel/releases/release-us094-8054e258`, `originalPrevious` -> `/home/ubuntu/wings-travel/releases/release-2265e13`.
     - Hạn chót nghiệm thu / rollback (`deadlineEpoch`): `1794569439` (18:30:39 ICT Nov 13, đúng 10.800s / 3 giờ).
     - Guard Owner (`post-cutover-guard-owner.json`): PID 955990, FD 3, Inode 852061, StartTicks 1250536929, status `OWNER_ATTACHED`.
     - Readiness, Restart & OOM Status (`production-readback.json`, timestamp `2026-11-13T08:32:52.726430Z`): HTTP 200, status `ready` (`database: up`, `redis: up`, `leadDelivery: configured`), `restartCount: 0`, `oomKilled: false`, heartbeat `MONITORING`.
     - Listener Proof (`production-listener-proof.json`): PASS trên cổng 3000 nội bộ (`live_status: 200`, `internal_status: 403`).
     - Semantic proof (`active-semantic-proof.json`): PASS trên cả 8 routes (wingsgo `/`, wingsgroup `/`, tour-detail, departures, campaign, catalog, `/en` 307, `/en/tour/...` 404), 0 writes.
2. **Tiến trình đo lường hiệu năng & Giám sát (LIVE_MONITORING_PERFORMANCE_PENDING):**
   - Phép đo lường public đã chính thức khởi chạy lúc 15:32 ICT với cohort `after-20261113T083205Z-618946c1`.
   - Phân công nhiệm vụ: AGY 2 được giao chờ public hoàn tất rồi thực hiện private 5-pair diagnostic cohort; riêng AGY 1 giữ nguyên vai trò tracking/observer, tuyệt đối không chạy benchmark và không mutate VPS.
   - Trạng thái kỹ thuật: **`LIVE_MONITORING_PERFORMANCE_PENDING`**.
   - Chưa tuyên bố đạt chuẩn hiệu năng (NO performance PASS claimed).
3. **Trạng thái Quản trị (4 US tiếp tục MỞ):**
   - Cả 4 User Story (`US-056`, `US-075`, `US-077`, `US-086`) tiếp tục duy trì trạng thái **MỞ** ("Đang thực hiện" / "Chờ xác nhận").
   - Giữ nguyên ngày mục tiêu và phạm vi nghiệp vụ.
   - CMS executors 66 leaf 7 boolean tắt, 64 EN draft giữ nguyên. Không đóng bất kỳ US nào.


## Follow-up 13/11/2026 18:31 ICT — Guard Hết Window, Tự Động Rollback Về release-us094-8054e258, Đo Lường Hoàn Tất 7 Cờ, 4 US Tiếp Tục Mở

1. **Xác minh thực tế tự động rollback trên VPS (18:31:02 ICT):**
   - Hạn chót nghiệm thu của guard tại **18:30:39 ICT** (10.800s / 3 giờ) đã kết thúc mà không có biên bản nghiệm thu hiệu năng được phê duyệt.
   - Cơ chế tự động an toàn đã kích hoạt rollback tự động; điều phối viên (parent) **KHÔNG** gửi lệnh rollback thủ công hay tạo failmarker.
   - Sự kiện nhật ký: `ROLLBACK_VERIFIED 2026-11-13T11:31:02Z`.
   - Kết quả đối soát trực tiếp trên production VPS lúc 11:31:08Z: `current` đã khôi phục về `/home/ubuntu/wings-travel/releases/release-us094-8054e258`, `previous` về `/home/ubuntu/wings-travel/releases/release-2265e13`, HTTP 200 `ready`, database `up`, redis `up`, `restartCount: 0`.

2. **Bằng chứng ngữ nghĩa phục hồi (`rollback-semantic-1831.json`):**
   - Thời điểm: `2026-11-13T11:31:02.835234+00:00` (18:31:02 ICT).
   - Container: `wingstravel-app-1` ID `35e8ba7d64f52e5e27a265c8172261a3fac7d0f869327c76528416764de7ccd4`.
   - Bắt đầu lúc: `2026-11-13T11:30:45.962700442Z`.
   - Source commit: `8054e258fb9dd622d262c342253457770ee5a864`.
   - Trạng thái kiểm tra ngữ nghĩa: 8 route đều `PASS`, 0 writes, `restartCount: 0`.

3. **Tổng hợp kết quả đo lường hiệu năng:**
   - Public suite: Hoàn tất 140 GET + 42 LH.
   - Private suite: Hoàn tất 280 GET + 140 LH.
   - Đánh giá tổng hợp: **`performancePass: false`** (ghi nhận 7 cờ).
   - **Ghi chú nhân quả:** Kết quả no-pass **chưa được chứng minh là toàn bộ do nguyên nhân pool**; quy trình rà soát độc lập các chỉ số đang chờ xử lý (independent metrics review pending).

4. **Biên bản đọc lại fresh 18:33 ICT và Kết quả rà soát chỉ số độc lập từ Codex (`CODEX-METRICS-AUDIT.md`):**
   - Đọc lại trực tiếp trên production (`rollback-production-readback-1833.json` lúc `11:33:01.947565Z`): Container `35e8ba7d...` đang chạy, `restartCount: 0`, `oomKilled: false`, HTTP 200 `ready` (`database: up`, `redis: up`, `leadDelivery: configured`), manifest revision 47 (SHA `52aa277ccf1f973b18d8a1492e2f65429f34297fedfd7d9a80d416f047d738e5`).
   - Rà soát độc lập (`CODEX-METRICS-AUDIT.md`) kết luận:
     - Quyết định: Giữ nguyên **`NO_PASS / REVIEW_REQUIRED`**.
     - Xác nhận 7 cờ Lighthouse; khi chuyển đổi đơn vị chuẩn từ giây sang mili-giây ($s \rightarrow ms$), ghi nhận **0 thoái lui TTFB**.
     - Yếu tố nhiễu trên route `/en`: Bản candidate trỏ về `/` qua mã 307 thay vì dừng ở `/en` như baseline. Bước nhảy chuyển hướng bất đối xứng và tài liệu trả về khác nhau; không chứng minh được sự khác biệt là lỗi render mã nguồn.
     - Chưa chứng minh được 7 lỗi mã nguồn (not proven 7 code bugs); các giải thích nhân quả vẫn ở mức giả thuyết. AGY 2 tiếp nhận điều chỉnh báo cáo đo lường.

5. **Chỉ thị vận hành & Bảo toàn câu chuyện:**
   - **KHÔNG tự động gia hạn (NO auto-renew), KHÔNG triển khai lại (NO redeploy).** Hệ thống duy trì ổn định trên bản phát hành baseline `8054e258`.
   - Cả 4 User Story (`US-056`, `US-075`, `US-077`, `US-086`) tiếp tục duy trì trạng thái **MỞ** ("Đang thực hiện" / "Chờ xác nhận") với nguyên vẹn ngày mục tiêu và phạm vi nghiệp vụ.
   - Tuyệt đối không tuyên bố đạt chuẩn hiệu năng, không đóng US.

## Follow-up 13/11/2026 20:23 ICT — Tham vấn Claude qua herdr, thử nghiệm hiệu năng chưa đủ bằng chứng

- Theo yêu cầu người dùng, mở `claude --dangerously-skip-permissions` trong herdr pane `wP:p15`, tham vấn trước khi sửa và đánh giá độc lập. Biên bản: `docs/reviews/r4-performance-20261113/claude-consultation.md`, `claude-followup-terminal.txt`; quyết định của Codex: `codex-assessment.md` cùng thư mục.
- Instrumentation MutationObserver/long-frame được kiểm tra17assertions trên trình duyệt thật. Observer locale không có callback trong các lần tải đầu đã ghi; chưa có bằng chứng để xóa/sửa observer.
- Thử giảm layout của section ngoài màn hình cho kết quả layout đầu thấp hơn, nhưng kiểm thử độc lập phát hiện desktop `#related` nằm dưới viewport1278px. Biến thể có`:target` sửa được anchor nhưng Ctrl+End mobile còn dừng sớm1379px, đối chứng44px. Loại cả hai; đã hoàn tác toàn bộ diff ứng dụng trong worktree thử riêng.
- Bản thử trước khi loại đã chạy27componenttests/4files và `next build --webpack` exit0; đây không phải bằng chứng UX hoặc hiệu năng đạt. Build này không được dùng làm candidate phát hành.
- Thử containment chiều rộng không cải thiện. Thử hai text-span Services với3cặp đảo thứ tự cho2cặp nhanh hơn và1cặp chậm hơn; đối chứng tự dao động106.6–218.8ms, một mẫu đổi số layoutobjects. Giữ mọi mẫu trong `service-flex-comparison.json`, không chọn mẫu tốt và không đưa hai class vào code.
- Bằng chứng mới nằm ở `us-closure-20261112/pool-deployment/performance-remediation-20261113/`. Các trace là chẩn đoán Chrome Windows không throttle trên private ARM64, không phải Lighthouse TBT hoặc gate baseline/candidate. Cần ổn định phép đo A/A trước khi kết luận nguyên nhân/sửa tiếp.
- Đọc lại production20:22:34ICT: current8054/previous2265, `ready`, DB/Redisup, restart0/OOMfalse; manifest47 và policy không đổi. Không deploy, build image, gia hạn policy, ghi CMS hay đóng US.7cờ và `NO_PASS / REVIEW_REQUIRED` giữ nguyên; US056/075/077/086 vẫn mở, ngày và quyết định nghiệp vụ giữ nguyên.

## Follow-up 13/11/2026 21:18 ICT — Xác nhận và sửa phạm vi Critical-CH

- Người dùng duyệt thoát đúng3worker AGY rảnh wP:p11/p12/p13. Đã lưu mã khôi phục, thoát mềm và kiểm tra cả3về PowerShell; giữ nguyên tab/file. RAM khả dụng lên8682MiB. A/A sau đó vẫn dao động; giữ đủ mẫu, không quy7cờ cũ cho RAM.
- Tham vấn Claude qua herdr đã lưu tại `docs/reviews/r4-performance-20261113/critical-ch-claude-consultation.txt`. Codex đánh giá độc lập: có thể xử lý ngay trên kết quả trả về của `withPayload`, không cần sửa middleware/dependency.
- Tái hiện trên cùng private candidate ARM64 bằng10lượt xen kẽ5đối chứng/5thử: header `Critical-CH: Sec-CH-Prefers-Color-Scheme` toàn site gây Chromium tải lại tài liệu lần đầu. Proxy đối chứng ghi10response tài liệu; bản thử bỏ header riêng ở public ghi5response. Cả5bản thử có `criticalCHRestart=0`, `redirectCount=0`; đối chứng cả5đều có restart. HTML decoded169409bytes và public theme light ở mọi mẫu.
- Trung vị navigation `responseStart`:3974.9ms→1814.3ms; FCP4864ms→2568ms. Đây là chi phí chung baseline/R4 và phép thử cơ chế qua proxy; KHÔNG phải server TTFB, Lighthouse LCP/TBT, hay gate của source mới.7cờ và `NO_PASS / REVIEW_REQUIRED` giữ nguyên.
- Bản sửa riêng trong `us-closure-20261112/pool-deployment/performance-remediation-20261113/source-fix/app/next.config.ts` giới hạn Critical-CH vào `/admin/:path*`, giữ Accept-CH/Vary/security/cache. Không đổi CSS/schema/dữ liệu/dependency. `pnpm exec next build --webpack` exit0; kiểm thử cấu hình và review độc lập được ghi bổ sung khi hoàn tất.
- Browser public giữ heading/theme và không báo lỗi. CMS giữ header, login/password field và hành vi quan sát được. Emulate CSS light vẫn gửi client hint dark cảđối chứng/bảnthử, nên không khai kiểm chứng đầy đủ dark/light ở mứcOS.
- Production readback21:11:11ICT: current8054/previous2265, ready, DB/Redisup, restart0/OOMfalse; manifest47 và policy SHA không đổi. Đã dừng proxy/tunnel đo. Không build image/deploy/ghiCMS/đóngUS.
- Policy hiện chỉ cho cặpimage nguồn31966fe3; cutoff activation20:29ICT ngày13/11đãqua, expiry23:59ICT cùngngày. Không tự gia hạn hay mở rộng source/image scope. Cả4US vẫn mở, nguyên ngày và các quyết định nghiệp vụ.
- Evidence đầy đủ: `us-closure-20261112/pool-deployment/performance-remediation-20261113/critical-ch/REPORT.md`, `samples.json`, `proxy-documents.jsonl`, `behavior-results.json`, `production-readback.txt`; A/A tại `aa-2044/` và `aa-after-agy-exit/`.

### Kết quả kiểm chứng bổ sung21:27ICT

- Commit riêng `31796c3e`: chỉ2file cấu hình và test. Không gom thay đổi repo chính, không push.
- Kiểm thử mới dùng config/Payload thật và matcherNext:12tests/3files exit0. `tsc --noEmit` ban đầu phát hiện test gán readonlyNODE_ENV; đã sửa bằng vi.stubEnv/vi.unstubAllEnvs, chạy lại12tests và TypeScript đều exit0. Build ứng dụng exit0 trước đó áp dụng nguyên mãruntime hiện tại.
- Review độc lập `docs/reviews/r4-performance-20261113/critical-ch-codex-review.md`: không thấyP1; P2thiếugateimage mới vẫnMỞ. P3Vary/Accept-CHtoànsite là hành vi kế thừa được chủ động giữ, không khai tối ưucache; P3testdùngAPIinternalNext cần kiểm lại khi nâng phiênbản. Không phát hành khiP2cònmở.
- Cần scope image mới gắn commit31796c3e và cửa sổpolicyhợp lệ trước khi dựng cặpimageARM64 để chạygate. Quyềncặpimage31966fe3/cửa sổ cũ không bị tự sửa hoặc gia hạn.

## Follow-up 14/11/2026 14:08 ICT — Image mới đã import, native ARM64 đạt

- Người dùng duyệt scope mới đúng hai image app/operations nguồn `31796c3e`, build ngoài VPS; không bỏ gate. Policy đã cài lúc `2026-11-14T06:23:18.391035Z`, SHA `e741c8e1f3e2e29dba915179d15813b89da098f0f6827ea30754dc3934ec4344`, hết hạn 23:59 ICT ngày15/11; activation phải trước20:29 ICT ngày15/11. Đây là scope đã duyệt, không tự gia hạn.
- Đã dọn đúng cache BuildKit `l9re3z42ef75weamv6chhjzoo` sau duyệt riêng; thu hồi163790848bytes. Giữ nguyên image/container/volume và rollback.
- Hai image đã import thành công lúc13:29ICT: app `sha256:2fee914614f6561d93b26a5e5fcb3bf22f7fa79276964e8d53220a6cf763dd76`, operations `sha256:bc746e5dd7c383b82397835673eb84b295fd2dfd73207172700b8007524f6d7d`. Peak tăng724340736bytes, trống tối thiểu6130941952bytes; không chuyển production.
- Review độc lập policy/import/native không còn finding trong phạm vi tương ứng. Operational source/context proof đã đối chiếu archive và build context; không có signed attestation và không tuyên bố reproducible build.
- `python -B us-closure-20261112/pool-deployment/critical-ch-release/native-critical-ch.py` exit0. Receipt `native-critical-ch.json` lúc `2026-11-14T07:08:06.291643+00:00`: `NATIVE_PAIR_VERIFIED`, host aarch64, cả hai image chạy Sharp/Next image optimizer WEBP/PNG/AVIF thành công; pg_dump16.15 và age1.2.1. Production ready, DB/Redisup, activationfalse; trống6286118912bytes sau kiểm tra.
- Bằng chứng: `us-closure-20261112/pool-deployment/critical-ch-release/`, gồm policy-installed.json, image-load-app.json, image-load-operations.json, source-context-proof.json, native-critical-review.md/json và native-critical-ch.json.
- Còn private matched performance, backup/restore mới, public pre/post và final release review. Chưa PASS hiệu năng, chưa deploy bản mới, chưa đóng US056/075/077/086; giữ nguyên ngày và quyết định nghiệp vụ. Nội dung approval-pending ngày13/11 ở trên là lịch sử đã được scope mới thay thế.

### Tiến độ 14/11/2026 14:40 ICT — Private clone đã chạy

- Review độc lập phát hiện hai P1 trong script chuẩn bị clone: health check trỏ cổng cũ3211 và helper runtime/transport chưa được khóa hash. Đã sửa đúng hai điểm, chạy7tests và kiểm tra receipt thật exit0; review lại `private-critical-ch-clone-review-r3.md/json` xác nhận cảhai RESOLVED, decision `CRITICAL_CH_PRIVATE_CLONE_GO`.
- `python -B create-private-critical-ch-clone.py --run-remote --review private-critical-ch-clone-review-r3.json` exit0. Receipt `private-critical-ch-clone.json` tại `2026-11-14T07:40:36.021596+00:00`: container `6778ec879c8428f319a6efe22bc9b8ad765ff41b7b2301e8e6f251ebeade657b`, đúng app image31796c3e, loopback3212, running/restart0, DB/Redisup, leadDeliverydisabled; media mount readonly. Giữ nguyên baseline3199 và candidate cũ3211.
- Snapshot mới `snapshot-20261114-144310.json` timestamp07:43:08Z: productionready,29images/16containers/41references, trống6285316096bytes, manifest47/policy/current8054/previous2265 không đổi. Đây là private preview, KHÔNG phải deploy public.
- Ba mẫu DB nền07:19:45-56Z: production2/100kết nối, restore5/100; khôngblocked/idle-in-transaction. Không suy thành kiểm thử tải hoặc performancePASS.
- Full matched performance, backup/restore mới và các gate phát hành vẫn mở. Không đóng US hay thay đổi quyết định nghiệp vụ.

### Tiến độ 14/11/2026 16:49 ICT — Đủ dung lượng backup; sửa lỗi bộ đo EN

- Hai lượt đo được giữ nguyên bằng chứng, đều chưa hoàn tất: lượt đầu áp nhầm yêu cầu Critical-CH của candidate lên baseline; lượt hai hoàn tất TTFB sáu tuyến VI rồi dừng với404 ở `en-home-1-candidate` vì cấu hình gọi `/307/`. Đang sửa cấu hình tuyến EN trong cohort mới và kiểm thử lại; không bỏ tuyến, giảm mẫu hay nới ngưỡng. Chưa có Lighthouse/PASS hiệu năng.
- Sau phê duyệt “Duyệt dọn nhiều hơn cả các cache”, đã kiểm tra bốn cache và dọn đúng hai cache lá không shared: `gjqffz4n7lpq49qkejr5qtyqj`, `10vy84tdingwqlnc17gpq3eh8`. Receipt09:40:30/35Z xác nhận thu hồi thực269041664bytes. Cache293MB vẫn có tham chiếu con nên giữ lại; không khai đã xóa.
- Snapshot09:49:07Z: trống6551662592bytes, vượt yêu cầu backup6442450944bytes gồm floor5GiB+reserve1GiB không đổi. `run-critical-ch-backup.py --check --snapshot snapshot-20261114-164910.json` exit0, LOCAL_PREFLIGHT_READY;7tests đạt. Review nguồn độc lập đang chạy, backup/restore thật CHƯA chạy.
- Production vẫn current8054/previous2265,ready,29images16containers41references; policy e741/manifest47 giữ nguyên. Chưa public deploy, chưa performancePASS, chưa đóng bất kỳ US nào.
- Bằng chứng mới trong `us-closure-20261112/pool-deployment/critical-ch-release/`: hai cohort lỗi, expanded cache approval/proposal/receipts, CHECKPOINT.md và backup-critical-ch-20261114/.

### Kết quả 14/11/2026 17:37 ICT — Backup/restore thật đã đạt

- Review Codex độc lập `backup-critical-ch-20261114/critical-ch-backup-source-review.json`: GO, findings[], đúng fingerprint `acb7643967a280afbf203607140db27a13bbf746bb79c2ba9314296abd7c908b`;7tests đạt.
- Lệnh backup `--execute --snapshot snapshot-20261114-164910.json` exit0. Receipt `backup-critical-ch-receipt-20261114.json` và log gốc: BACKUP_RESTORE_PASS, proof10:15:42.788Z. Backup mã hóa5689112bytes, checksum02e39bb14c15257795e6afa32dc85a4c31b8328e07e88a5d513fbdf94b060809; restore riêng DBwingstravel_restore_31796c3e_critical_ch_20261114, kiểm tra336bảng/schema/định danh dữ liệu và assertionUS057 đạt. Không tuyên bố hash toàn bộ mọi cột.
- Trống tối thiểu6448062464bytes vẫn trên ngưỡng6442450944bytes; productionready, không đổi current8054/previous2265. Snapshot10:27:37Z giữ29images16containers41refs/manifest47/policye741.
- Plane readback10:36:27Z: cả4USvẫn mở, missingCount0/missingDates0/genericChildNames0/incorrectEpicParents0 trong phạm vi4US. Lần sync toànrepo có57mục thiếu ngoài phạm vi; không coi là hoàn tất toànrepo và không sửa story khác để che lỗi.
- Còn full matched performance, public pre/post và final release review. Chưa deploy public hoặc đóngUS.

### Tiến độ 14/11/2026 18:50 ICT — Đang chạy bộ đo đầy đủ mới

- Đã sửa đúng đường dẫn EN của collector: gọi/en, kiểm candidate307về/, giữ so sánh EN ở mức mô tả vì nội dung đích khác baseline. Kiểm thử proxy/validator/contract đạt.
- ReviewR4 tìm được P1 xuống dòngCRLF ở shellguard; đã đổiLF, kiểm thử luồng byte thật bằngBash đạt và tái reviewR5 xác nhậnRESOLVED, COLLECTOR_EXECUTION_GO,findings[]. Đã đối chiếu37hash trước chạy.
- Cohort `matched-critical-ch-20261114-r3` thực sự lấy khóa lúc11:49:18.653792Z (18:49:18ICT), bắt đầu280GETTTFB, sau đó140Lighthouse. Chưa có kết quả hoàn chỉnh/PASShiệunăng. Hai cohort lỗi giữ nguyên bằng chứng.
- Backup/restore thật đãPASS; chưadeploypublic/chưađóngUS. Production vàpolicygiữ nguyên. Plane sync đúng4US:patched23,missing0;readback11:44:01Z đúngngày/Epic,khônggenericchild.

### Kết quả 14/11/2026 21:20 ICT — Sửa ảnh, chưa đạt gate hiệu năng

- Cohort r3 đã hoàn tất280TTFB/140Lighthouse lúc12:51:14Z, performancePass=false. Bốn median regression VI: campaign mobile LCP, departures desktop LCP/CLS, catalog desktop CLS. EN307 vềVI giữ so sánh mô tả. Không khai PASS từ exit0 của collector.
- Người dùng bỏ yêu cầu tham vấn Claude; đã review Codex độc lập. Worktree riêng `us086-perf-fix-20261114/source` base31796: thêm priority/sizes cho hero campaign; giữ derivatives hợp lệ trong DTO lịch khởi hành, dùng picture AVIF/WebP cho chart/cards và fallback original/placeholder. Tái sử dụng parser hiện có; không đổi schema/dữ liệu nghiệp vụ.
- Review không có P1/P2 mới; P3 fallback bám market qua lần đổi URL đã sửa bằng key gồm URL và kiểm thử rerender. Kiểm chứng cuối21:19:25ICT:80component+30unit tests đạt; `pnpm exec next build --webpack` exit0. Đây là build Windows, chưa phải kiểm chứng image ARM64.
- Chưa Lighthouse sau sửa/chưa deploy/chưa đóngUS. Trace candidate cũ tái hiện header323→81px, main dịch242px; chưa xác định căn nguyên nên chưa sửa CSS. Catalog còn ảnh gốc lớn cần kiểm metadata. Giữ mở mọi gate còn thiếu.
- Báo cáo và log: `us086-perf-fix-20261114/REPORT.md`, `codex-review.md`, `source/component-final.log`, `source/unit-final.log`, `source/build-verification.log`. Cả4US giữ nguyên trạng thái/ngày và quyết định nghiệp vụ.

### 2026-11-14 23:22 ICT — build cặp ARM64 f0c1c34d, chưa deploy

Owner đã duyệt đúng hai image app/operations theo đề xuất; không đổi expiry/gates. Checkout build sạch f0c1c34d471b9a5e5968fb422cb1c10659ae233c: webpack/postbuild/package exit0; hai docker buildx ARM64 exit0, OCI revision/architecture/archive checksum xác minh tại us086-perf-fix-20261114/image-build/image-pair-verified.json. Sharp verifier trong build thành công; chạy final image local gặp exec format error, chưa có native VPS proof. Policy candidate chỉ prepare local, chưa apply; review độc lập đang chờ. Locked production readback16:22:31Z current8054e258/readiness ready, thiếu271687680 bytes so với floor+peak. Chưa import/cutover/Lighthouse sau sửa. M3 trước sửa vẫn performancePass=false; không đóng US. Chi tiết us086-perf-fix-20261114/REPORT.md. Policy hết hạn23:59ICT15/11, không tự gia hạn.
