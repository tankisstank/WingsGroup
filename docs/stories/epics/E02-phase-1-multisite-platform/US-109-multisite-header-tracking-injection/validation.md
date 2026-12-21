# US-109 · Kiểm tra local ngày 27/11/2026

Bản triển khai nằm trong `us108-109-20261127-run/candidate`, nhánh `feature/us108-us109-local-20261127`, tách từ `78688054`. Các lệnh ghi dữ liệu chạy trên PostgreSQL thử nghiệm.

- `pnpm exec payload migrate` và `pnpm exec payload migrate:status` đã chạy thành công trên cơ sở dữ liệu trống. Trên dữ liệu có sẵn, WingSide nhận một snippet Impact cho trang chủ. Chạy lại giữ quyết định tắt hoặc xóa của người quản trị. Báo cáo tại `us108-109-20261127-run/migration-report.md`.
- `node us108-109-20261127-run/verify-impact.mjs` đã kiểm tra bảy đường dẫn trên bản build local với hostname trỏ về loopback. Trang chủ WingSide EN và VI mỗi trang có một request Impact và một cặp lệnh transformLinks/trackImpression. Hai trang con WingSide và ba đường dẫn WingsGo có số request bằng 0. Nhật ký gốc tại `us108-109-20261127-run/impact-pg-proof.log`.
- Release review phát hiện CMS redirect có thể đổi phạm vi snippet sau điều hướng mềm, và migration có thể chờ khóa làm chậm truy vấn cấu hình site. Bản sửa chuyển tài liệu khi đổi pathname trên site có snippet giới hạn ở trang chủ, đặt thời gian chờ khóa 2 giây và bỏ qua khóa độc quyền khi chạy lại migration đã hoàn tất. Đã kiểm tra lock contention trên PostgreSQL dùng riêng. Chi tiết tại `us108-109-20261127-run/review-retry.md` và `us108-109-20261127-run/review-fixes.md`.

Hướng dẫn tắt từng mục, tắt toàn site và rollback ứng dụng nằm trong `docs/runbooks/us109-site-custom-scripts.md` ở nhánh triển khai. Rollback ứng dụng sang bản cũ có thể khôi phục Impact trên WingsGo. Quyết định nghiệm thu và phát hành production còn mở.

## Kết quả cuối

- Nhánh local `feature/us108-us109-local-20261127`, commit `aa68b837`. Build production và TypeScript exit 0. Bộ unit đạt 2.011/2.011. Sau sửa quyền ghi, 18 kiểm thử liên quan chạy lại đạt và cả ba E2E US-109 đạt trong một lượt Chromium 5,8 phút với cấu hình Playwright của repo.
- E2E xác nhận phân quyền REST, GraphQL và CMS, preview draft/published, điều hướng, cô lập site, vị trí script và tắt cấu hình sau khi cache nóng. Chi tiết ở `us108-109-20261127-run/final-e2e.md`. Lỗi độc lập khi site-manager tạo SiteSettings thường liên quan giá trị governance mặc định, xem `us108-109-20261127-run/e2e-blocker.md`.
- Đo cặp local cho thấy catalog VI trong ngưỡng. WingSide Journeys EN vượt ngưỡng LCP ở lượt đầu. Đo lại riêng trên bản build cuối, 5 cặp cho mỗi thiết bị, tất cả trả 200 và đúng trang. Median desktop baseline/candidate là 672/600 ms, mobile 616/516 ms. Hiện tượng chậm ở lượt đầu không lặp lại trên bản cuối. Dữ liệu tại `us108-109-20261127-run/performance-local/journeys-final.jsonl`. Gate ARM64 production chưa được chạy.
## Production ngày 28/11/2026

Bản `bc8db04f` gồm US-109 và sửa giao diện tour 203. Trên bản này, CMS hiển thị hai trang #279 và #401 đang trùng đường dẫn. Kiểm tra trên bản sao PostgreSQL xác nhận giao diện chặn tạo thêm trang. Kiểm tra production chỉ đọc dữ liệu. Trên bảy đường dẫn kiểm tra, chỉ hai trang chủ WingSide VI và EN tải Impact, mỗi trang một lần.

Lần triển khai thứ hai đã hoàn nguyên về US-110 `7e678ada` sau khi đo lại năm lần trên từng cấu hình vượt ngưỡng. Ở chiều rộng 390 px, CLS trung vị của WingsGo campaign là 0,0280 và WingsGroup trang chủ là 0,0295, so với 0 trước phát hành. TBT của trang chủ WingSide là 155 ms, so với 87 ms. Trang lịch khởi hành WingsGo tăng khoảng 69 KB trên cả hai kích thước. Chủ dự án đã duyệt ngoại lệ LCP cho bản này. US-109 tiếp tục mở.

Sau hoàn nguyên, dịch vụ báo sẵn sàng với PostgreSQL và Redis, container có 0 lần khởi động lại. Migration PostgreSQL batch 32 được giữ lại. Xem [kết quả đo lại](../../../../../release-us109-tour203-proof-20261127/redeploy-r2/post-failure.json) và [kết quả kiểm tra CMS](../../../../../release-us109-tour203-proof-20261127/redeploy-r2/live-cms-smoke.json).

### Lần triển khai thứ ba

Chủ dự án đã duyệt thêm CLS trang chủ WingsGroup tại 390 px ở mức đã đo 0,0295. Trước khi chuyển traffic, đã thu 66 báo cáo Lighthouse và 180 lượt đọc trên US-110. Sau khi chuyển, đã kiểm tra lại CMS và Impact, thu 54 báo cáo Lighthouse, 180 lượt đọc thành công và 25 báo cáo đo lại. Bốn trang mobile còn vượt ngưỡng TBT. Hệ thống đã hoàn nguyên về US-110. Cả dữ liệu tour và hai trang liên quan đều được giữ nguyên.

Trên bản cũ vừa phục hồi, ba trong bốn trang có TBT cách bản ứng viên dưới 50 ms. Trang lịch khởi hành WingsGo còn chênh 83,5 ms, với trung vị 348,5 ms trên US-110 và 432 ms trên US-109. Điểm hiệu chuẩn CPU giữa các loạt đo cũng thay đổi. [Số đo, kết quả CMS và xác nhận rollback](production-rollback-20261128.json).


### Sửa TBT trên ARM64 riêng ngày 28/11/2026

Bản `c2cb42b6` giảm lần cập nhật đường dẫn sau hydration, tái sử dụng bộ định dạng giá và cho trình duyệt trì hoãn bố cục của các dòng lịch ngoài màn hình trên mobile. Bản build đã qua `next build --webpack` và `postbuild`. Bộ kiểm tra tập trung đạt 97/97 component và 46/46 unit. Review độc lập dải `bc8db04f..c2cb42b6` cho phép kiểm tra bản ứng viên, không có phát hiện P1/P2/P3.

Chrome ở 390 px xác nhận CSS được tải từ build, mở được dòng ngày khởi hành #178, cuộn tới liên kết và thu gọn lại. Lọc “Osaka” cho 9 trong 150 dòng; xóa bộ lọc khôi phục đủ 150. Ở 1024 px, trình duyệt dùng bố cục thông thường. Không ghi nhận lỗi JavaScript trong luồng kiểm tra. [Log thao tác](../../../../../release-us109-tour203-proof-20261127/redeploy-r3/perf-runtime/final-ui.log).

Môi trường đo dùng cùng dữ liệu thử và cùng trình duyệt, chạy luân phiên US-110, US-109 trước sửa và bản mới trên ARM64. Mỗi trung vị lấy từ năm lượt ở 390 px. Trên trang lịch khởi hành, TBT lần lượt là 178, 175,5 và 164 ms. Production tiếp tục chạy US-110.

Cả bốn trang đạt ngưỡng TBT của dự án. Ở trang chủ WingsGo, WingsGroup và WingSide /vi, trung vị bản sửa lần lượt là 114, 114,5 và 97 ms. US-110 lần lượt là 109, 133,5 và 92 ms. [Đối chứng và từng mẫu trong 60 lượt đo](private-tbt-20261128.json). Cần kiểm tra toàn bộ chỉ số trên bản phát hành trước khi nghiệm thu production.

## Kiểm tra bản ghép ARM64 ngày 29/11/2026

Trên bản `49616975`, trình duyệt xác nhận hai trang chủ WingSide gọi `transformLinks` và `trackImpression`. Năm đường dẫn đối chứng trên WingSide và WingsGo không gọi Impact. Với tour #203 trên bản sao dữ liệu, form chỉ ra hai Page #279 và #401 đã dùng đường dẫn, cho mở đúng từng Page và chặn tạo thêm. Migration custom scripts đã có ở batch 32 trên production. Lần kiểm tra dùng truy vấn chỉ đọc.

[Bảy đường dẫn](../../../../../us108-us109-us075-release-proof-20261128/r2/impact.log) · [Thao tác với tour 203](../../../../../us108-us109-us075-release-proof-20261128/r2/arm64-editor-proof.json)

### Kết quả phát hành chung ngày 29/11/2026

Bản `162be132` đã phục vụ khách trong cửa sổ kiểm tra, sau đó rollback về US-110. Trên production phạm vi Impact đạt ở bảy đường dẫn. Tour #203 hiển thị hai liên kết tới Page #279 và #401 và chặn tạo trùng. Phép kiểm không sửa nội dung thật. So với năm lượt trên US-110 ngay sau rollback, bản ghép có LCP trang chủ WingsGo cao hơn 407,8 ms ở 1440 px và 1.257,5 ms ở 390 px. TBT tại `/tour` ở 390 px cao hơn 85,5 ms. Cả hai image và trạng thái sẵn sàng của bản rollback đã được xác nhận. Story tiếp tục mở.

[So sánh sau rollback](../../../../../us108-us109-us075-release-proof-20261128/r5/rollback-comparison.json) · [Kiểm tra kỹ thuật trước phát hành](../../../../../us108-us109-us075-release-proof-20261128/r5/technical-preflight.json)

### Production ngày 30/11/2026

Bản `f10eb740` đã phục vụ traffic trong cửa sổ kiểm chứng. Bảy đường dẫn công khai đạt kiểm tra Impact. Admin và hai chế độ preview đều ghi nhận 0 bootstrap và 0 request Impact. Cả 11 URL đạt ngưỡng TTFB công khai. Lighthouse thu được 15/72 lượt trước khi lỗi ghi trace `NO_NAVSTART`; LCP trung vị WingsSide `/journeys` tại 1440 px tăng từ 2.535 lên 3.100 ms. Lúc 08:15 (UTC+7), VPS đã phục hồi cặp image US-110 `7e678ada`, readiness đạt, 0 lần khởi động lại. Kiểm tra lại Impact trên WingsSide và WingsGo khớp đối chứng. Story tiếp tục mở.

[Nhật ký triển khai và xác minh rollback](../../../../../release-public-performance-r3/artifacts/release-f10eb740/execute.log)

R4 ngày 30/11/2026 đã qua review độc lập, 74 lượt Lighthouse đối chứng, diễn tập khôi phục và kiểm tra catalog, CMS, Impact trên production. Sau 220 lần đo TTFB công khai, trung vị tại WingsSide `/vi/journeys` tăng từ 1.022,83 lên 1.133,62 ms, vượt trần 1.125,113 ms. Đã ngừng Lighthouse sau 3/74 lượt và rollback cả cặp image. Lúc 10:01 (UTC+7), US-110 `7e678ada` phục vụ trở lại, readiness đạt, 0 lần khởi động lại. Hành vi Impact trên WingsSide và WingsGo khớp đối chứng; manifest revision 168. Ba US tiếp tục mở.

[Kiểm chứng production R4 và biên bản rollback](../../../../../release-public-performance-r3/artifacts/release-f10eb740-r4/execute.log)

R5 ngày 30/11/2026 áp dụng ngoại lệ tối đa 8,507 ms cho TTFB trung vị công khai tại WingsSide `/vi/journeys` trên `f10eb740`. URL này đạt ngưỡng thông thường (1.079,605 → 1.176,045 ms). Trên `/journeys` tiếng Anh, 20 lượt đo cho trung vị 1.270,985 ms so với 1.107,905 ms trên US-110, vượt trần 1.218,696 ms. VPS đã rollback về cặp US-110, readiness đạt, không khởi động lại. Hai host đã qua kiểm tra Impact sau khôi phục, manifest revision 170. CMS trên bản ứng viên đã xác nhận tour #203 có hai Page #279 và #401 cùng URL và chặn tạo thêm trang. Story tiếp tục mở.

[Biên bản khôi phục R5](../../../../../release-public-performance-r3/artifacts/release-f10eb740-r5/recovery.log)


## Bàn giao production ngày 30/11/2026

Kiểm tra trước lần kích hoạt cuối ghi nhận Impact trên hai trang chủ WingSide EN/VI và vắng mặt ở năm tuyến đối chứng. Không chạy lại ma trận này lúc đóng US. Chủ dự án xác nhận phát hành thành công và yêu cầu đóng US-109. [Biên bản bàn giao](../../../../releases/closure-554bedaa.md).

## Hotfix xác minh Impact cho WingsGroup ngày 08/12/2026

- Production xác nhận `PRODUCTION_ACCEPTED` lúc 09:42:20 ICT cho release `release-us109-d354249358fa-20261208-lcp2000`, source `d354249358fa4791f7c62e185fb310f01204fdb6`. Bản rollback là `84e19c49`. Readiness `ready`, PostgreSQL và Redis `up`, lead delivery `configured`. Hotfix không có migration.
- Hotfix chấp nhận thuộc tính `value` có giá trị cho đúng tên `impact-site-verification` trong `<head>`. Quyền vẫn giới hạn ở `super-admin`. Unit, TypeScript, lint và E2E đã đạt trên bản ứng viên. Fixture image ARM64 đạt 6/6, xác nhận đúng thẻ trong HTML trang chủ WingsGroup, vắng ở trang con, WingsGo và hai chế độ preview.
- Hai lần phát hành đầu rollback sau kiểm tra hiệu năng công khai. Lần phát hành cuối thu 140 mẫu TTFB và 72 báo cáo Lighthouse, cả 14 lượt kiểm browser HTTPS đều đạt. LCP mô phỏng lịch khởi hành mobile từ 6.080 lên 7.434 ms, tăng 1.353 ms trong giới hạn +2.000 ms đã duyệt. Desktop tăng 388 ms trong ngoại lệ +495 ms đã duyệt trước đó. Các giới hạn còn lại giữ theo biên bản ngoại lệ. Herdr đã rà soát gói kích hoạt v9.
- Smoke production kiểm tra đúng build, trang đăng nhập Site Settings #14 và HTML công khai. Trang chủ WingsGroup có 0 thẻ Impact vì cấu hình chưa được lưu trong CMS production. Chưa thực hiện xác minh tên miền trong hệ thống Impact.

[Biên bản vận hành](../../../../../us109-impact-meta-value-20261207/artifacts/us109-impact-release/STATUS.md) · [Số đo công khai](../../../../../us109-impact-meta-value-20261207/artifacts/us109-impact-release-lcp-2000/public-final-comparison.json) · [Rà soát Herdr](../../../../../us109-impact-meta-value-20261207/artifacts/us109-impact-release-lcp-2000/herdr-activation-review-v9.md)
