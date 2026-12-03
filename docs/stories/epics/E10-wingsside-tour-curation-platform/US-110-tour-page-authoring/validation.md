# US-110 · Nghiệm thu WingSide ngày 27/11/2026

## Kết quả trên PostgreSQL thử nghiệm

| Tiêu chí | Kết quả |
| --- | --- |
| Thứ tự Site, slug và Trang | Kiểm thử component xác nhận thứ tự. Editor lưu được Tour chưa chọn Page. |
| Tạo Page từ Tour chưa lưu | Editor tạo Tour tiếng Anh, hủy drawer rồi mở lại. Drawer nhận đúng locale, site, trang cha và preset. |
| URL dự kiến và pathname | Unit test bao phủ pathname cũ, PATCH thiếu parent và wrapper cũ có slug nội bộ khác slug Tour. |
| Lưu hoặc hủy | Sau khi lưu, form nhận đúng Page ID. Khi hủy, form giữ nội dung Tour và Page đã chọn. Bản nháp Page vẫn chọn được khi bỏ form. |
| Đổi slug | Trước khi xuất bản, URL cũ vẫn trả 200. Sau khi xuất bản, URL cũ trả 301 tới URL mới. Tour 8 vẫn dùng Page 11. |
| Xung đột, phân quyền và rollback | Bộ PostgreSQL có 15 ca nghiệp vụ và 9 ca kiểm tra DB đích, gồm Page bị sửa sau khi xem, chọn sai site, thiếu quyền, rollback sau lần ghi đầu và thử lại sau commit. |
| Khách truy cập | Đọc HTTP ẩn danh sau đổi slug cho kết quả 200, đúng H1 tiếng Anh và lịch trình. E2E kiểm thêm Page thường, WingsGo, cha Tours nháp và sửa pathname cũ. |

Bằng chứng gồm [log E2E](e2e.log), [dữ liệu đối chứng](fixture-baseline.json), [ảnh sau xuất bản](editor-published.png), [ảnh sau đổi slug](editor-renamed.png) và [kết quả HTTP trước/sau](http-readback.json).

## Lệnh và kết quả

Từ thư mục app, các bộ tập trung đạt 94/94 unit, 15/15 component, 24/24 PostgreSQL và 11/11 E2E. Lệnh PostgreSQL dùng database riêng và US110_PG_TEST=true.

- pnpm run test:unit với bốn file kiểm thử US-110
- pnpm run test:component tests/component/wingSideWrapperField.component.spec.tsx
- pnpm exec vitest run --config vitest.config.mts tests/int/wingSidePublish.pg.spec.ts
- pnpm exec playwright test tests/e2e/us110-tour-authoring.e2e.spec.ts (Chromium, 3,3 phút)

Trên checkout phát triển còn thay đổi ngoài US-110, test:unit ghi nhận 8 lỗi WingsGo, test:component ghi nhận 13 lỗi ở Hero, retail departure và RichText. test:int dừng ở lead submission replay (429, kỳ vọng 202). test:e2e dừng ở điều hướng WingsGroup trên màn hình 390 px sau 13 ca đạt. Chưa kết luận nguyên nhân các lỗi này trên bản phát hành.

## Kiến trúc và phát hành

Tham vấn kiến trúc yêu cầu khóa transaction theo site, bảo vệ namespace redirect toàn cục, kiểm tra quyền và revision từng tài liệu và làm mới cache sau commit. Redirect tham chiếu Page ID. [Review đầu](release-review-df40ee20.md) phát hiện sau 50 phiên bản, việc sửa nội dung có thể bị chặn. Bản sửa lưu đúng site, Page, Tour và URL nguồn trong bảng PostgreSQL payload_kv có sẵn, cùng transaction tạo redirect. [PostgreSQL thật](pg-redirect-pruning.log) đã xóa phiên bản cũ, xuất bản lại và đọc cả hai URL cũ thành công. [Review sau sửa](release-review-35ff81a1.md) kết luận GO cho phần mã. Redirect cũ thiếu cả chứng cứ mới và lịch sử hợp lệ vẫn bị chặn.

## Production · chế độ quick

Ứng viên 7e678ada74380be93ea91ea0f88e255755a12a7d kế thừa production a25e81a1faca623f197159c796fe7c407c5db4a9. Commit sau review chỉ bổ sung kiểu Where cho truy vấn trong test. Build webpack, postbuild và đóng gói đã hoàn tất. App và operations được build Linux ARM64 từ cùng SHA. Đã phục hồi backup mã hóa vào PostgreSQL cô lập trên VPS, xác nhận 229 Page, 152 Tour và 56 dòng lịch sử migration. Preview dùng Redis riêng, media chỉ đọc và tắt gửi lead. Đích rollback là bộ app/operations của a25e81a1. Đã chuyển production lúc 11:48 ICT ngày 27/11 và hoàn nguyên về a25e81a1 lúc 12:09 ICT cùng ngày. Harness và Plane giữ trạng thái đang rà soát.

### Kiểm tra đúng bản ứng viên

- Bộ unit toàn ứng dụng trên worktree sạch đạt 2.085/2.085. Bộ component đạt 682/684. Chạy riêng hai ca VideoBackgroundHero trên base a25e81a1 tái hiện đúng hai lỗi về hit-testing và video poster.
- Image ARM64 bất biến của app là sha256:bdbf8aeac5e1edf4c0f7ca434dbe052d49788e48718672432a285f8553acc04c. Image operations là sha256:132dbd24ca2749de7d14fde894d1bac7b8a53a9b6e75e6c083f9bfeceaca7d30. Cả hai có OCI revision 7e678ada74380be93ea91ea0f88e255755a12a7d.
- Sharp đã encode/decode trên VPS từ image app cuối. Operations đọc migration status trên DB phục hồi và không có migration chờ. Backup kiểm SHA256 trước khi phục hồi. Media được mount chỉ đọc.
- Đăng nhập CMS trên bản sao dữ liệu riêng bằng tài khoản editor có quyền WingSide và WingsGo. Tour 62 hiển thị URL đang công khai và nút xuất bản Tour + Trang. Tour 181 hiển thị lịch khởi hành số 411 và bộ điều khiển WingsGo. Trên trang ẩn danh, đã kiểm H1, mục lịch trình, ảnh tải thực và chiều ngang ở 390 px và desktop.
- Hai lỗi thao tác rollback trong bản nháp script kích hoạt đã được sửa. Review độc lập sau sửa kết luận GO cho phần mã. Self-test trên Windows/VPS và xác minh flock fd 3 trên VPS đều đạt.

### Đo trước khi chuyển production

Đã lưu 54 báo cáo Lighthouse và 180 mẫu TTFB của production trước khi chuyển bản. Trên VPS ARM64, mỗi đường dẫn có 20 lượt đọc sau khi làm nóng cho mỗi image. Cả chín đường dẫn đều nằm trong ngưỡng chênh lệch TTFB. Với /journeys EN ở 390 px, năm cặp đầu cho TBT 195,5 → 267,5 ms. Đo độc lập năm cặp nữa với thứ tự đảo ngược cho kết quả 229,5 → 236 ms. Đã giữ cả hai loạt số liệu.

### Kết quả production và rollback

Đã kiểm đủ 18 tổ hợp route/viewport trên hai image ARM64, gồm 136 báo cáo Lighthouse với các lượt đo lại. Sau khi triển khai, cả 180 lượt đọc TTFB công khai trả 200 và nằm trong ngưỡng. CMS production hiển thị đúng chức năng WingSide trên Tour 62 và lịch khởi hành 411 trên Tour 181. Trang Tour 62 hiển thị H1, ảnh và lịch trình khi mở ẩn danh. [Bằng chứng production](production-smoke.json).

Trong 54 báo cáo Lighthouse công khai sau khi chuyển bản, chỉ tổ hợp WingsGo /lich-khoi-hanh ở 390 px vượt ngưỡng LCP. Trung vị trước triển khai là 6,229 giây, sau triển khai là 7,594 giây, và năm lần đo lại là 7,451 giây (+19,62%). Quy trình đã rollback cả cặp image và khôi phục con trỏ current/previous. App cũ báo ready, PostgreSQL/Redis hoạt động, gửi lead được cấu hình và container có 0 lần restart. Đã kiểm trang lịch, ảnh và bố cục 390 px sau rollback. Năm lần đo trên bản cũ sau rollback cho LCP 7,720 giây. Số đo ngoài CDN vượt ngưỡng đã chốt, nhưng chưa xác định được code US-110 là nguyên nhân. [Mẫu trước, sau và sau rollback](production-performance-hold.json).

Sau lần triển khai đầu, US-110 ở trạng thái đang rà soát và production chạy a25e81a1. Đã thu hồi 6 container preview, mạng riêng và khoảng 601 MiB bản upload trùng. Cặp image ứng viên nằm trong danh sách được bảo vệ và backup mã hóa được giữ cho phục hồi.

## Nghiệm thu production ngày 27/11/2026

Lúc 12:45 ICT, VPS xác nhận release-us110-7e678ada-20261127-r2 ở trạng thái active. Container chạy đúng image đã thẩm định, số lần restart bằng 0, và bản a25e81a1 được giữ làm đích rollback. Đã xác nhận CMS Tour 62, lịch 411 của Tour 181 và trang công khai trên điện thoại. Bảy tiêu chí đã đạt.

Đã đo 54 báo cáo Lighthouse và 180 mẫu TTFB. LCP trung vị trang lịch WingsGo ở 390 px là 7,324 giây so với mốc 6,229 giây (+17,57%). Chủ dự án chấp thuận ngoại lệ này cho US-110. Hai cảnh báo TBT và bốn cảnh báo TTFB nằm trong ngưỡng khi đo lại. [Biên nhận và kết quả theo từng chỉ số](production-redeploy.json).
