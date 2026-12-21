# US-109: Cấu hình mã nhúng header và tracking script đa site trong CMS Admin

## Status

Phạm vi US-109 đã được chủ dự án nghiệm thu ngày 30/11/2026 trên bản `554bedaa`. Hotfix ngày 08/12/2026 đã được phát hành lên production ở bản `d3542493`, bổ sung hỗ trợ thẻ xác minh Impact dùng thuộc tính `value`. Xem [kiểm chứng production](validation.md#hotfix-xác-minh-impact-cho-wingsgroup-ngày-08122026).

Chỉ `super-admin` quản lý mục **Mã nhúng tùy chỉnh** trong Site Settings. Với WingsGroup, mở Site Settings #14, bật mã nhúng tùy chỉnh và tạo một mục riêng. Đặt **Name** là `impact-site-verification`, **Content** là `<meta name='impact-site-verification' value='MÃ_XÁC_MINH'>`, **Position** là `head`, **Scope** là `homepage-only` và bật **Is Active**. Dùng mã do Impact cấp, rồi kiểm tra HTML công khai của trang chủ sau khi lưu. Khi cần gỡ thẻ, tắt riêng mục đó.

Tại thời điểm kiểm chứng phát hành, thẻ chưa được lưu trong CMS production. Yêu cầu cấp quyền cho editor đã được rút trong [US-122](../../E03-ai-agent-seo-and-theme/US-122-editor-custom-meta-tags/overview.md).

### Lịch sử trước khi bàn giao

Bản sửa `c2cb42b6` đã đạt ngưỡng TBT ở cả bốn trang trên ARM64 riêng. Trong năm lượt trên trang lịch khởi hành 390 px, trung vị bản sửa là 164 ms và US-110 là 178 ms. Production giữ US-110. [Số đo từng trang](private-tbt-20261128.json).

Ngày 28/11/2026, lần triển khai thứ ba của US-109 và bản sửa tour 203 đã hoàn nguyên về US-110 `7e678ada`. Bản `bc8db04f` đã qua kiểm tra CMS và phạm vi tải Impact. TBT mobile còn vượt ngưỡng ở trang lịch khởi hành WingsGo khi so với phép đo sau hoàn nguyên. [Kết quả triển khai và hoàn nguyên](validation.md).

## Lane

high-risk — công năng chèn mã JavaScript tùy biến (`<head>` / `<body>` scripts) vào mã nguồn frontend có nguy cơ bảo mật cao (XSS, vi phạm CSP, ảnh hưởng hiệu năng và rò rỉ dữ liệu giữa các site). Bắt buộc kiểm soát chặt chẽ quyền hạn Super Admin, cô lập theo site và có quy trình rà soát bảo mật trước khi kích hoạt.

## User Story

Là quản trị viên hệ sinh thái (Super Admin), tôi muốn có thể cấu hình các đoạn mã theo dõi và mã nhúng bên thứ ba (Google Tag Manager, Impact Affiliate, Facebook Pixel, TikTok Pixel, verification meta...) trực tiếp trong CMS Admin theo từng site, để chủ động tích hợp dịch vụ đối tác mà không cần can thiệp mã nguồn Next.js và redeploy ứng dụng mỗi lần phát sinh yêu cầu.

## Product Contract

Ngày 20/11/2026, phát sinh yêu cầu đăng ký dịch vụ đối tác affiliate (Impact.com) yêu cầu dán mã script vào `<head>` của trang chủ `wingside.vn`. Giải pháp ngắn hạn (Phương án 1) đã được xử lý bằng quick fix trực tiếp trong code. Hồ sơ này chuẩn hóa giải pháp dài hạn (Phương án 2) thành tính năng chính thức trong CMS Admin.

### Ranh giới kiến trúc & Bảo mật

1. **Phân quyền truy cập nghiêm ngặt (Access Control)**:
   - Chỉ tài khoản có role `super-admin` mới được xem và chỉnh sửa nhóm trường mã nhúng tùy biến.
   - Các role `site-manager`, `editor`, `contributor` không có quyền chỉnh sửa hoặc ghi đè nhằm loại bỏ hoàn toàn nguy cơ chèn mã độc (Stored XSS).

2. **Cô lập theo tenant (Multisite Isolation)**:
   - Mã nhúng gắn với từng bản ghi `SiteSettings` (ràng buộc bằng `siteField`).
   - Frontend chỉ nạp mã nhúng thuộc về site được phân giải theo ngữ cảnh (`site.code`), tuyệt đối không nạp chéo sang các site khác trong hệ sinh thái (`wingsgroup.vn`, `wingsgo.vn`, `wingside.vn`, `wingsplus.vn`, `wingspass`, `wingscare`).

3. **Vị trí và phạm vi kết xuất (Injection Targets)**:
   - `Header Scripts`: Chèn vào thẻ `<head>` (dành cho script xác thực, affiliate tag, GTM head).
   - `Body Start Scripts`: Chèn ngay sau thẻ `<body>` mở (dành cho GTM noscript).
   - `Body End / Footer Scripts`: Chèn trước thẻ `</body>` đóng (dành cho live chat widget, tracking không chặn render).
   - Tùy chọn phạm vi: Cho phép chọn áp dụng "Toàn site" (All pages) hoặc "Chỉ trang chủ" (Homepage only).

4. **Quản trị an toàn (Safety & Kill Switch)**:
   - Mỗi cấu hình script có công tắc kích hoạt `isActive` (bật/tắt nhanh mà không cần xóa code).
   - Có công tắc tổng `enableCustomScripts` ở cấp độ site để ngắt khẩn cấp khi script bên thứ ba gặp sự cố.

## Tracking

- Project `core` / Nền tảng lõi WingsGroup; Epic `E02`.
- Module `E02 - Nền tảng multisite giai đoạn 1`; workstream `Platform`; label `feature`.
- Owner `c0508g`; reviewer và liên kết dependency Plane để trống vì chưa chỉ định.
- Harness `implemented`; Plane `Đã bàn giao`. Xem ma trận Harness và `validation.md` để theo dõi từng lớp kiểm chứng.
- Ngày checkpoint `2026-11-20`. Start/target trên Plane cùng ngày checkpoint phục vụ tracking.

## Acceptance Criteria

- **AC1 — Bổ sung nhóm trường quản lý script trong `SiteSettings`**:
  - Tạo group field `customCode` / `customScripts` trong `SiteSettings.ts`.
  - Hỗ trợ mảng các mục script gồm: `name` (tên mô tả), `location` (`head` | `body-start` | `body-end`), `scope` (`all` | `homepage-only`), `code` (nội dung script), `isActive` (boolean).
  - Có công tắc tổng `enableCustomScripts` ở cấp site.
- **AC2 — Phân quyền bảo mật Super Admin**:
  - Áp dụng `access.update` và `access.read` chỉ cấp phép cho `super-admin`.
  - Ẩn hoặc đặt read-only với các tài khoản role `editor` và `site-manager`.
- **AC3 — Kết xuất frontend đúng vị trí và ngữ cảnh**:
  - `RootLayout` (`app/src/app/(frontend)/layout.tsx`) đọc cấu hình script của site hiện tại từ `settings`.
  - Kết xuất mã an toàn bằng thẻ `<script>` hoặc Next.js `<Script>` theo đúng vị trí và phạm vi trang (`publicRoute === '/'` nếu chọn `homepage-only`).
- **AC4 — Bảo đảm cô lập đa site**:
  - Kiểm tra chứng minh script của `wingside.vn` không bao giờ xuất hiện trên HTML của `wingsgroup.vn` hay `wingsgo.vn`.
- **AC5 — Tương thích CSP & Hiệu năng**:
  - Không phá vỡ các header bảo mật (`applicationSecurityHeaders`).
  - Đảm bảo việc nạp script không gây lỗi hydration trong React/Next.js.
- **AC6 — Bằng chứng kiểm thử & Runbook khẩn cấp**:
  - Có unit test cho access control và layout script renderer.
  - Có hướng dẫn quy trình tắt script khẩn cấp khi script đối tác gây chậm hoặc xung đột trang.

## Validation Matrix

| Layer | Expected Proof |
| --- | --- |
| Unit | Kiểm tra quyền truy cập field trong `SiteSettings`, hàm lọc script theo `site` và `scope` (`homepage-only` vs `all`). |
| Integration | Truy vấn `getCurrentSiteSettings()` trả về danh sách script hợp lệ khi `enableCustomScripts: true`. |
| E2E | Kiểm tra trang chủ `wingside.vn` nạp đúng script cấu hình; các trang con hoặc site khác không bị dính mã. |
| Platform / Release | Rà soát CSP report, kiểm tra không xuất hiện lỗi console hoặc hydration mismatch. |

## Harness Delta

- Ghi nhận intake `change_request` / `US-109` vào Harness database.
- Cập nhật `docs/plane/manifest.json` cho work item `US-109`.
