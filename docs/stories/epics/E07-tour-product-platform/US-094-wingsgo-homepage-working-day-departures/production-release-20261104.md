# US-094 — Bàn giao production 04/11/2026

## Kết quả hiện tại

**Đã bàn giao / Full**. Người dùng đã duyệt lịch theo khối cơ quan nhà nước và cho phép deploy production. Việc cơ quan nhà nước có thể ban hành thông báo bổ sung là công việc cập nhật thường kỳ của editor/admin, không phải blocker phát hành.

Release `release-us094-8054e258` kích hoạt lúc **2026-11-04T16:15:20Z / 23:15:20 ICT**. Source ứng dụng `8054e258fb9dd622d262c342253457770ee5a864`; base `e4e746146deef15f306bbb6ee34dccec420c715c`. Source production cũ `2265e13` là ancestor của candidate, không bị thay bằng một nhánh thiếu các sửa trước. Không push Git trong đợt này.

| Artefact | Định danh |
|---|---|
| App ARM64 | `sha256:341889507ecf5a9107989a2e043ab0d3bf0c8476a8325ab5796d9a438df91002` |
| Ops ARM64 | `sha256:8e081794f6b8e57ac14aa1282c9801ec1d5cc9f5e349ea3f93a9aba0be9871f3` |
| Release archive SHA256 | `e4ec3eedc7477cb08fd1b1ccf4e90eb95c441db42132a33d43d42d8df7e6846b` |
| Previous | `/home/ubuntu/wings-travel/releases/release-2265e13` |
| Previous app | `sha256:094fc62b35d00540d4f7a8b1decd5edff52f85aee1f337fd0df35f4cf2605404` |
| Previous ops | `sha256:76c1d0217f0c98d6f21d234b15bc6d272a95a2008b9750587eb7be36cb38865b` |

Các image app/ops đều được pin bằng digest; revision label của candidate khớp full source SHA. Sharp, libvips và libsql đã chạy thật trên VPS ARM64. `current` trỏ candidate, `previous` trỏ2265e13; database/Redis up và lead delivery configured.

## Nội dung đã áp dụng

- Migration nullable JSON `20261104_120000_homepage_departure_policy` đã applied; **53 migration đăng ký đều Yes, không pending**. Không chạy down trên production.
- Chỉ cập nhật `SiteSettings16.homepageDeparturePolicy` cho site2/WingsGo, gồm lịch2026–2027 và5 tuyến. Ngưỡng Hàn/Nhật/Trung14 ngày, Thái/Malaysia–Singapore7 ngày. Nhóm kết hợp dùng các published tour ID đã kiểm143/144/151/155/156/157.
- Snapshot, transaction/row lock, kiểm `updatedAt`, bảo toàn field/settings tenant khác và cache invalidation đều thực thi. Chạy lại trả `changed:false`; verify đạt trước khi kích hoạt app. Không sửa/publish tour, không ghi đè draft editor.
- Homepage VI/EN chỉ chọn đợt đủ ngày làm việc, ưu tiên featured rồi gần nhất. Khi không có đợt phù hợp, giữ thông báo và link lịch đầy đủ. EN chỉ dùng fallback VI cho dữ kiện còn thiếu của đúng departure/product/site đã publish; không ghi đè giá hay nội dung marketing.

## Kiểm chứng thực tế

Evidence gốc: `E:/repo/WingsTravel/us094-implementation-20261104/production-final/`.

| Kiểm tra/lệnh | Kết quả thật |
|---|---|
| Focused Vitest sau sửa EN |65/65, exit0; `../production/en-after-unit.log` |
| Scoped ESLint, AGY typecheck |exit0; AGY và root kiểm độc lập |
| `pnpm exec next build --webpack`, `pnpm run postbuild` |exit0 cho source8054; `build.log`, `postbuild.log` |
| `deploy/oracle/package-release.ps1` |exit0;38.8MB, không `.env`/media; `package.log` |
| Backup mã hóa + restore PostgreSQL thật |336 bảng khớp, representative/draft counts khớp; `backup.log` |
| Rehearsal migration/policy trên restore |apply → noop → verify → rollback → reapply đạt; `rehearsal.log` |
| Production migration/policy trước cutover |53 Yes; apply true → apply false → verify, cache invalidated; `migrate-production.log`, `policy-*-production.log` |
| Private ARM64 preview với restore và production DB |VI/EN1440/390, đúng ID/date/price, form và lịch đầy đủ đạt; `clone-browser-proof.json`, `preview-browser-proof.json` |
| Cutover có tự rollback khi health/semantic sai |exit0; VI/EN5 tuyến và đúng176/140/380; `cutover.log` |
| Browser public VI/EN1440/390 |4 views đạt, không tràn ngang/metadata leak/console errors; `production-browser-proof.json` và ảnh mới |
| CTA bàn phím và chuột thật |Giữ `departureId=176`, ngày2026-11-26 trong form; `production-mouse-proof.json` |
| Lịch đầy đủ |Vẫn có đợt sát ngày bị loại khỏi homepage; browser proof đạt |
| CMS authenticated sau deploy |Tour181 mở form, đúng title/published status và các tab; tab Lịch trình tải được, không error boundary. Settings16 có native JSON field và lịch2026/2027. `cms-tour181-proof.json`, `cms-settings16-proof.json`, snapshots/ảnh mới; không lưu/publish qua browser |

Tại thời điểm kiểm23:15–23:19 ICT: Hàn dep176/26-11/18.900.000đ, Nhật dep140/26-11/35.900.000đ, Thái dep380/02-12/9.090.000đ. Trung và Malaysia–Singapore hiện không có đợt đủ điều kiện; đây là trạng thái rỗng đúng dữ liệu, không thêm tour giả. Kết quả sẽ tự xét lại theo ngày Việt Nam và cấu hình mới.

Regression rộng trước đó171unit/98component, PostgreSQL up/down/up và REST ACL/editor/site-manager đã đạt; lịch sử giữ trong validation.md. Lỗi khởi tạo daemon browser public lần đầu gây timeout ở `set viewport` được giữ tại `production-browser-initial.log`; mở session trước rồi chạy lại đạt, không sửa ứng dụng. Kiểm tra CTA dùng tọa độ viewport và thao tác mouse down/up thật cũng đạt; vấn đề click của CLI không dẫn đến workaround trong app.

## Codex release gate

Review đầu nêu3P2 vận hành và1P3 thông báo thiếu lịch; tất cả đã xử lý. P3 có regression và independent GO. Preview957 phát hiện thiếu factual fallback EN, AGY sửa và independent code review8054 kết luận GO, không P1/P2/P3. Bản957 không được kích hoạt.

Final independent review session `01a1a750-98bd-7341-82c3-f82c9678bbbb`: **GO cho quy trình production có gate trên8054**, không actionable P1/P2/P3. Reviewer đã đọc đúng evidence cuối sau khi sửa nhầm đường dẫn folder lịch sử. Transcript `production-final/release-review-final.log`. Các bước còn tương lai lúc review (migration/policy/production-DB preview/cutover/public/CMS) nay đều có evidence thực thi ở bảng trên.

## Backup, rollback và giới hạn

Backup giữ trên VPS tại `shared/backups/release-us094-8054e258-e22654da-5d4d-4eb2-8797-2718277aa10b/`, archive SHA256 `2ee7ddc95802ce80aa5670e0f901366a693388ca0b146af68625b44dba24b7ed`; archive/key được bảo vệ, không đưa secrets vào repo.

App rollback dùng `PREVIOUS_RELEASE`, `PREVIOUS_IMAGE_ID` và `rollback-compose.yml` của release; chuyển symlink nguyên tử rồi recreate riêng app với image bất biến. Giữ cột additive. Rollback nội dung bằng `bash operations.sh rollback` chỉ khi policy vẫn khớp snapshot; nếu editor đã đổi thì dừng và đối chiếu, không ghi đè. Khi cần apply lại sau rollback phải lập snapshot mới vì `updatedAt` đã đổi. Xem operator-guide.md.

Không chạy lại toàn bộ repository suite, không gửi lead/call thật, không sửa hoặc publish tour production. Browser kiểm trên viewport desktop/mobile, không phải thiết bị vật lý. VPS còn khoảng714MB trống/99% sau khi dọn đúng extraction/container/volume/cache do đợt này tạo; cần theo dõi dung lượng. Không global prune, không xóa image đang dùng hoặc previous, media, backup hay dữ liệu của phiên khác.

Plane/Harness: US094 và10AC chuyển **Đã bàn giao / Full**, ownerc0508g, WingsGo/E07, start/target04-11-2026 là ngày triển khai/bàn giao thực tế. Lịch sử02-11 giữ nguyên; bàn giao không đồng nghĩa stakeholder đã nghiệm thu cuối. API readback ghi tại plane-production-verification.json sau sync.
