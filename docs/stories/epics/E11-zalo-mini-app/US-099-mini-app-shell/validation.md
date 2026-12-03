# US-099 — Validation

## Current Evidence

### iPhone trả mã xác thực -1401 · 23/11/2026

Từ 19:27:29 đến 19:27:38 giờ Việt Nam, bốn lần chạm **Nhắn tư vấn tour này** cho tour-192, đợt 431 đều ghi `chat_tap` rồi `chat_error` với mã `-1401`. Cả bốn lượt đều thiếu `chat_ack`. API vẫn trả đúng tour Thổ Nhĩ Kỳ ngày 26/11/2026.

Đối chiếu ID từ trang khởi chạy của Zalo, Mini App 584810977049997269 dùng Zalo App 4276162831407118291. Khi kiểm tra lúc 19:32, Zalo for Developers hiển thị **WingsGo · Chưa kích hoạt** và ghi rõ ứng dụng chưa phục vụ người dùng bên ngoài. SDK 2.54.0 cần access token để mở chat; SDK cũng quy lỗi thiếu mã OAuth hoặc trao đổi token thất bại về nhóm `-1401`. Nhật ký lần bấm chỉ lưu mã số nên chưa phân biệt được thông điệp chi tiết của SDK. [Bảng lỗi Zalo](https://docs.zaloplatforms.com/docs/MA/api/errorCode) · [Quy tắc lấy access token](https://docs.zaloplatforms.com/docs/MA/api/user/user-information/getAccessToken).

Người dùng đã cho phép kích hoạt WingsGo và xác nhận dùng email, số điện thoại đang công bố trên website. Đã lưu thông tin liên hệ và dùng biểu tượng WingsGo 512 × 512 trùng tệp đang phục vụ tại WingsGo.vn theo yêu cầu của cổng quản trị. Lúc 19:48 ngày 23/11/2026, cổng báo **Kích hoạt ứng dụng thành công**. Sau khi tải lại trang cài đặt, công tắc vẫn bật, trạng thái **Đang hoạt động** và cả hai trường liên hệ khớp. Dùng lại QR `zdev-9de3fb55`, đóng phiên cũ rồi mở lại. Ca nghiệm thu là tour-192 đợt 431 ngày 26/11/2026; cần xác nhận tin nháp có sẵn trên iPhone trước khi dán.

### Bản nháp OA hai chạm · 23/11/2026

Đã phát hành Development `zdev-9de3fb55`. Chạm **Nhắn tư vấn tour này** gọi thẳng `openChat` với tên tour, ngày đi, mã tour và mã đợt. SDK báo lỗi thì hiển thị tùy chọn sao chép. Khách quay lại từ ô chat trống có thể mở trợ giúp để sao chép và mở trang OA. Khách hủy thì trở lại nút tư vấn. Safari vẫn dùng liên kết OA và thao tác sao chép đã kiểm trên iPhone.

Đã kiểm build bằng Vite, luồng Edge với hai đợt cùng ngày và hai bài kiểm giao diện web. WebKit với SDK thật và cầu nối mô phỏng kiểm tin nháp tour-119, đợt 148, ngày 24/11/2026, giữ đợt khi tải lại và chỉ sao chép khi khách chọn dự phòng. Đã kiểm API Tailscale nhận đúng loại sự kiện, lưu mã tour/đợt cùng mã lượt bấm và từ chối trường ngoài danh sách. Tin thực nhận tại OA, bản nháp hiển thị trong Zalo trên iPhone thật và tỷ lệ chuyển đổi vẫn cần đối soát.

[Biên nhận Development](../../../../../us099-zalo-oa-ux-20261123/zalo-receipt.json) · [QR](../../../../../us099-zalo-oa-ux-20261123/WingsGo-zdev-9de3fb55.png) · [Bài kiểm bản nháp](../../../../../us099-zalo-oa-ux-20261123/check-native.mjs)

### Kết quả iPhone thật và UX tư vấn · 23/11/2026

Với bản Development `zdev-1635b6b9`, người dùng xác nhận trên iPhone đã sao chép thông tin tour và chuyển sang đúng OA WingSgroup. Ô soạn tin trống khi hội thoại mở, khách phải dán thủ công. Đã ghi nhận thao tác mở OA đạt trên thiết bị thật. Tiêu chí điền sẵn đúng tour và đợt khởi hành còn mở. Chưa xác định lệnh SDK nào dẫn đến màn hình khách thấy và chưa đo tỷ lệ chuyển đổi.

[Đối chiếu tài liệu chính thức của Zalo và đề xuất cho WingsGo](../../../../../us099-zalo-oa-ux-20261123/research.md)

### Tư vấn bên trong Zalo · 23/11/2026

Người dùng xác nhận trình duyệt mở đúng OA 4142059657526524531 nhưng chạm nút tư vấn trong Zalo chưa mở được OA. Bản **zdev-1635b6b9** sao chép bản nháp trước khi mở chat. Khi SDK từ chối, Mini App yêu cầu Zalo mở trang OA qua `openWebview`. Khách có thể dùng liên kết **Nhắn tin trực tiếp với WingSgroup** nếu vẫn ở màn hình tour.

Đã kiểm tra public ID của OA và liên kết mà nút **Nhắn tin** trên trang OA iPhone dùng. Kiểm `node us099-zalo-native-oa-20261123/check-native.mjs zdev-1635b6b9` exit 0. WebKit dùng SDK thật, dữ liệu thực và phản hồi iOS mô phỏng cho bốn trường hợp. Ca có phiên chat gọi `action.open.chat` đúng OA và bản nháp tour-119 đợt 148. Ca thiếu phiên chat gọi `action.open.inapp` đúng URL, trang OA có nút **Nhắn tin**. Ca webview bị từ chối trả mã lỗi. Ca chat không phản hồi vẫn có liên kết nhắn tin trực tiếp. Đã đối chiếu gói với CDN Zalo và giải mã QR. Kết quả iPhone thật cho bản này còn mở.

[Biên nhận Development](../../../../../us099-zalo-native-oa-20261123/zalo-receipt.json) · [QR iPhone](../../../../../us099-zalo-native-oa-20261123/WingsGo-zdev-1635b6b9.png)

### Đường Safari vào đúng v2 · 23/11/2026

Người dùng tiếp tục gặp “Chưa mở được kênh tư vấn WingsGo” và xác nhận màn hình thiếu mục “Mở OA bằng liên kết”. Hai bundle cũ lưu trong repo chứa thông báo đó. Trang khởi chạy H5 trả entry `index.Qe204pr4.module.js` khi kiểm từ trình duyệt ngoài Zalo với tham số Development. Entry của bản sửa là `index.BmjRMmtk.module.js`. Chưa xác định cách Zalo trên điện thoại này chọn phiên bản.

Đã mở đường Safari trên cùng máy Development và đối chiếu các tệp JavaScript, CSS với CDN Zalo. Chạy `node us099-zalo-oa-hotfix-20261123/check-oa.mjs us099-zalo-oa-hotfix-20261123/www zdev-72777fa5 --safari-live` từ gốc repo. WebKit 26.4 đến trang OA **Wingsgroup - Vietwings Travel** trong cùng tab, sao chép thông tin tour-119 và quay lại đúng đợt 148, Vietnam Airlines. Lệnh exit 0. Đã kiểm phản hồi 404 cho tệp ngoài danh sách phục vụ. Việc mở chat trong ứng dụng Zalo trên iPhone của người dùng còn chờ xác nhận. [Mở bản Safari](https://quyt-lenovo.taild819fc.ts.net/wingsgo-v2/).

### Sửa nút tư vấn trên iPhone · 23/11/2026

Đã phát hành **zdev-72777fa5** lên Zalo Development. Trong bản trước, khi SDK gặp lỗi thì khách chỉ có thể thử lại. Bản sửa mở chat kèm thông tin tour qua SDK nếu có cầu nối Zalo. Safari hiển thị ngay nút **Sao chép và mở OA WingSgroup**. Khi SDK từ chối, bản nháp và liên kết OA cũng hiện ra. Trong lúc chờ SDK, khách có thể chọn **Mở OA bằng liên kết**.

Đã chạy `check-oa.mjs` với cả hai bộ asset tải từ CDN Zalo. WebKit 26.4 cấu hình iPhone 13 tái hiện lỗi cũ, sau đó kiểm bản mới trong Safari và khi mô phỏng phiên Zalo thiếu quyền truy cập chat. Hai lượt mở đúng trang công khai **Wingsgroup - Vietwings Travel** trong cùng tab. Thao tác sao chép lấy đúng nội dung tour-119, mã đợt 148 ngày 24/11/2026, Vietnam Airlines. Quay lại vẫn chọn đúng đợt. Kiểm native thành công bằng SDK giả lập cho hai đợt cùng ngày trong `shell-check.mjs`. Các lệnh đều exit 0. QR giải mã lại trùng liên kết do Zalo cấp. Đang chờ kiểm tra bản này trong ứng dụng Zalo trên iPhone thật.

[Biên nhận Development](../../../../../us099-zalo-oa-hotfix-20261123/zalo-receipt.json) · [QR mới](../../../../../us099-zalo-oa-hotfix-20261123/WingsGo-v2-zdev-72777fa5.png) · [Kiểm thử WebKit](../../../../../us099-zalo-oa-hotfix-20261123/check-oa.mjs)

### Bàn giao Zalo Development v2 · 23/11/2026

Đã upload WingsGo v2 lên Zalo Development, phiên bản **zdev-8eb108ba**. Gói đã kiểm dùng API HTTPS Tailscale với nguồn WingsGo.vn công khai. Edge 390×844 chạy chính gói Development, kiểm hai tab, Nhật Bản, mở tour-119 và chọn đúng đợt 148 ngày 24/11/2026 của Vietnam Airlines. Kiểm tại ranh giới SDK xác nhận nội dung tư vấn khớp đợt đã chọn; xác nhận tin nhắn trên iPhone thật cho bản mới còn mở.

[QR bản v2](../../../../../us099-100-v2-development-20261123/WingsGo-v2-zdev-8eb108ba.png) · [Kết quả đối chiếu](../../../../../us099-100-v2-development-20261123/parity.json) · [Biên nhận Zalo](../../../../../us099-100-v2-development-20261123/zalo-receipt.json)

### Nội dung tư vấn chuyển sang OA · 23/11/2026

Người dùng xác nhận Safari trên iPhone đã mở đúng OA WingSgroup và báo thiếu thông tin tour trong cuộc trò chuyện. Bản web Tailscale hiện cho chọn ngày nếu tour có nhiều lịch. Nút **Sao chép và mở OA WingSgroup** chuẩn bị tên, mã tour, thị trường, thời lượng và ngày đã chọn. Khách dán và gửi trong Zalo. Khi Safari từ chối sao chép, giao diện giữ nội dung có thể chọn thủ công và liên kết mở OA.

Đã chạy WebKit 26.4 với cấu hình iPhone 13 trên bản Tailscale. Thao tác chạm từ tour-119 kích hoạt sao chép đúng hành trình Osaka–Tokyo, Nhật Bản, 6 ngày 5 đêm, ngày 24/11/2026 và tới trang OA Wingsgroup - Vietwings Travel trong cùng tab. `node --test zalo-phase1-implementation/ui/interaction.test.mjs` đạt cả 2 bài, gồm đổi ngày, chưa chọn ngày, clipboard bị từ chối và điều hướng về đúng tour. Cần xác nhận thao tác dán/gửi mới trên iPhone thật.

Shell v2 local dùng `openChat({type:'oa', id, message})`. `node us099-100-v2-20261123/shell-check.mjs` chạy trên bundle đã build, kiểm tham số tại ranh giới SDK với hai đợt cùng ngày, mã 31 và 32, ngày về, thành phố và hãng bay khác nhau. QR zdev-a2a31c8e hiện chưa chứa thay đổi này.

### Mở OA trên Safari · 23/11/2026

Người dùng báo chạm “Hỏi WingsGo qua Zalo OA” trên Safari iOS hiện thông báo chặn cửa sổ. Đã tái hiện trên bản web Tailscale với WebKit 26.4, cấu hình iPhone 13 và popup bị chặn. Bản sửa dùng liên kết HTTPS trực tiếp tới OA theo cấu hình. Sau khi build lại, chạm liên kết từ tour-119 trên cùng địa chỉ Tailscale mở trang công khai “Wingsgroup - Vietwings Travel”, HTTP 200, trong cùng một tab; Quay lại về đúng tour-119. Kiểm tra chạy bằng WebKit trên Windows; mở cuộc trò chuyện trong ứng dụng Zalo trên iPhone thật còn chờ xác nhận.

Lệnh build `node zalo-phase1-implementation/ui/build.mjs` và `node --test zalo-phase1-implementation/ui/interaction.test.mjs` đều exit 0. Hai bài kiểm thử đạt, gồm điều hướng trực tiếp khi popup bị chặn và OA ID lấy từ cấu hình.

### Bộ lọc outbound · 23/11/2026

Bản web qua Tailscale đã đổi ô Điểm đến thành Thị trường điểm đến. Kiểm tra trình duyệt hiển thị Tuyến khác, Hàn Quốc, Nhật Bản, Trung Quốc, Thái Lan; chọn Nhật Bản đã tải trang kết quả. QR Zalo vẫn mở zdev-a2a31c8e, chứa menu nội địa cũ. V2 chưa chuyển Development hoặc kiểm trên iPhone.

### Development v2 · 23/11/2026

V2 đã build local: Tìm tour, Lịch khởi hành, đọc từng ngày và chọn đúng mã đợt. Edge 390×844 đã kiểm Nhật Bản/tháng, trang tiếp, lỗi/thử lại và quay lại đúng vị trí. Chờ nguồn Payload khớp website để chuyển Development và quét QR v2 trên iPhone. QR đang phục vụ zdev-a2a31c8e; kết quả OA trên iPhone thuộc bản này.

`node us099-100-v2-20261123/shell-check.mjs` kiểm shell đã build với API mô phỏng. Edge với PostgreSQL fixture cũng đã xác nhận ngày 15/03, đợt 3, mã đợt cạnh OA và Back trước khi dọn fixture. Bản mới chưa có QR hoặc bằng chứng iPhone. Android và nhánh lỗi OA tiếp tục được miễn.

[Đối chiếu và hướng dẫn iPhone](../../../../../us099-100-v2-20261123/handover.md) · [Kiểm kê nội dung](../../../../../us099-100-v2-20261123/content-report.md) · [Kết quả cổng nghiệm thu](../../../../../us099-100-v2-20261123/comparison.json)

Ngày 23/11/2026 đã chuyển API của bản Development zdev-a2a31c8e từ hai tour mẫu sang catalog công khai WingsGo.vn. Đối chiếu qua Tailscale khớp 41/41 mã, tên, thứ tự và thời lượng, cùng 133 cặp tour–ngày. Gói giao diện đã mở tour Dubai tour-152 trong trình duyệt; tour mẫu tour-2 trả 404. Chạy `node verify-website-catalog.mjs https://quyt-lenovo.taild819fc.ts.net` tại `zalo-phase1-implementation/` để đối chiếu lại.

Đã bàn giao bản Development `zdev-a2a31c8e` ngày 23/11/2026. Người dùng đã mở bản thử trên iPhone và xác nhận OA WingSgroup. Liên kết vào tour-2 và bộ lọc sau khi quay lại đã kiểm trên trình duyệt. Android và ca mở OA thất bại được miễn trong đợt này.

Ngày 22/11/2026, người dùng mở bản Development `zdev-a2a31c8e` trên iPhone và xác nhận nút tư vấn mở cuộc trò chuyện với OA hiển thị tên **WingSgroup**. Theo quyết định ngày 22/11/2026, đợt nghiệm thu này bỏ qua kiểm thử Android và ca Zalo không mở được OA trên iPhone.

**20/11/2026 · nghiệm thu local** — UI local lọc theo nhãn Huế hoặc Đà Nẵng, ngày Việt Nam và trang kế tiếp. Tải lại sau khi đổi ngày và quay lại bộ lọc đạt trên Edge. Shell SDK/ZaUI build được, mở liên kết chi tiết và có nút thử lại khi SDK không mở được OA. Còn kiểm Zalo iOS/Android thật.

Lệnh tái hiện, dữ liệu và cổng local nằm trong [README catalog](../../../../../zalo-phase1-implementation/README.md). Các ghi chú ngày 14/11 bên dưới là baseline.

Ngày soạn yêu cầu **14/11/2026**; Harness `planned`, proof **unit=0, integration=0, e2e=0, platform=0**. Chưa thực thi chức năng US này. Checkpoint tài liệu/Plane không phải ngày hoàn thành hoặc bằng chứng chạy ứng dụng.

## Proof Strategy

Chỉ hoàn thành khi toàn bộ AC trong `overview.md` có bằng chứng đúng môi trường, nhánh lỗi và review. Không tự tạo lệnh test chưa tồn tại. Với story khảo sát/pháp lý, bằng chứng là artifact + owner/approver xác nhận, không giả lập thành test ứng dụng đã chạy.

## Test Plan

- E2E vào từ trang đầu và deep link; back giữ filter; offline/timeout/empty/error recovery.
- Thử từ chối quyền, screen reader, touch target, cỡ chữ hệ thống, safe area trên iPhone.
- Kiểm tra bundle không có secret và chế độ chưa đủ Checkout không lộ giá trong payload/UI.

| Layer | Expected proof khi triển khai |
| --- | --- |
| Unit | Parser/state/rule liên quan; không test chỉ lặp implementation |
| Integration | Dữ liệu/role/site + provider/DB sandbox phù hợp với scope; rollback fixture an toàn |
| E2E | Hành vi khách/nhân viên từ đầu đến cuối và deny/error/retry khi áp dụng |
| Platform | Webview Zalo trên iPhone thật trong đợt nghiệm thu này |
| Performance | Đo theo ngưỡng Zalo hiện hành và regression website; ghi thiết bị/mạng/version |
| Logs/Audit | Lỗi quan sát được, actor/state đúng, không secret/PII; đối soát/audit theo scope |
| Release | Codex review độc lập, disposition mọi finding, ủy quyền release riêng |

## Fixtures

Tối thiểu theo scope: hai khách A/B, hai site và nhân viên giới hạn site, draft/published tour, lịch/quote hết hạn, giá đổi phiên bản, token từ chối/hết hạn, payment pending/duplicate/out-of-order/refund. Dữ liệu giả trong môi trường riêng; không mượn hồ sơ khách production.

## Commands

Chưa bổ sung hoặc chạy lệnh triển khai US. Khi bắt đầu phải xác định các lệnh hiện có trong app và tên test cụ thể, lưu command + exit code + timestamp sau lần sửa cuối. Mọi lệnh verify bắt buộc phải exit 0 trước kết luận.

## Acceptance Evidence

Mẫu ghi: AC → bước thực hiện → kết quả quan sát → đường dẫn evidence → môi trường/phiên bản/thời gian → người kiểm → người duyệt → phần chưa kiểm. Với thao tác tài khoản/pháp lý/provider cần artifact và người xác nhận thật.

## Review

Review lập kế hoạch chung: `source/strategy/zalo-mini-app-2026-11-14/codex-consultation.md` và `audit-disposition.md`. Đây không thay review schema hay release sau implement. Mọi giới hạn chưa kiểm vẫn mở; không đánh dấu US hoàn tất do sync Plane thành công.



## UAT VPS và QR Development · 23/11/2026

UAT VPS https://miniapp-uat.wingsgroup.vn/ và Zalo Development zdev-c181120a. Đối chiếu 41 tour, 239 ngày lịch trình, 133 đợt có trang công khai, 0 lỗi. Đã kiểm tra bộ lọc, ảnh, đợt đã chọn và bản nháp OA trên trình duyệt. Chờ người kiểm thử xác nhận ô chat trên Zalo iPhone qua 4G. [Mở bằng Zalo](https://zalo.me/s/584810977049997269/?env=DEVELOPMENT&version=zdev-c181120a).
