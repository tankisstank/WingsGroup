# US-108: Tích hợp loading Next.js và skeleton local

## Status

Đã bàn giao ngày 30/11/2026 theo xác nhận của chủ dự án. Production chạy ‘554bedaa’. Chromium ARM64 đạt 28/28 ca catalog và 4/4 ca giữ focus. Hai URL /tour và /en/tour cùng hiển thị tiếng Việt khi kiểm tra; chưa xác minh catalog render tiếng Anh.

### Lịch sử trước khi bàn giao

Đang thực hiện. Ngày 28/11/2026 người dùng đã duyệt cả sáu mẫu tại `us108-skeleton-design/`: mở lần đầu, đổi bộ lọc và tải thêm cho desktop 1440 px và mobile 390 px. Triển khai pilot trên catalog WingsGo. Xem [kết quả kiểm tra](validation.md).

## Lane

normal — hồ sơ yêu cầu cho UI loading, không đổi schema, auth, provider hoặc
luồng dữ liệu multisite. Trước implementation phải kiểm kê code/callers và
phân loại lại nếu phạm vi thực tế chạm hard gate; không dùng lane này để
bỏ qua security hoặc release review.

## User Story

Là khách truy cập các website trong hệ sinh thái WingsGroup, tôi muốn nhận
phản hồi chờ tải rõ ràng và ổn định trong khi nội dung đang được lấy, để biết
hệ thống đang xử lý mà không nhầm với trang rỗng, lỗi hoặc dữ liệu đã cập nhật.

## Product Contract

Ngày 16/11/2026, người dùng chấp thuận hướng Next.js native + skeleton local
theo kiểu shadcn và yêu cầu tạo US/Epic. Người dùng tự thiết kế skeleton và
sẽ cung cấp riêng khi được yêu cầu. Chấp thuận này không bao gồm code app,
thiết kế hộ người dùng hoặc triển khai production trong nhiệm vụ tạo hồ sơ.

## Tracking

- Project `core` / Nền tảng lõi WingsGroup; Epic `E12`.
- Module `Theme & Branding`; workstream `Platform`; label `feature`.
- Owner `c0508g`; reviewer và liên kết dependency Plane để trống vì chưa chỉ định.
- Harness `planned`; Plane `Kế hoạch`; proof `unit/integration/e2e/platform = 0/0/0/0`.
- Ngày checkpoint `2026-11-16`; chưa có start hoặc deadline triển khai được duyệt.
  Start/target trên Plane cùng ngày checkpoint chỉ phục vụ tracking.
- Giới hạn Plane đã quan sát: Epic native/work-item types trả HTTP 402.
  Công cụ repo nhóm US bằng Module fallback `epic-module:E12`, không phải
  quan hệ parent Epic native; xem phần giới hạn trong overview E12.

## Scope

- Kiểm kê trạng thái loading đang có và chọn lát cắt đầu tiên theo thiết kế
  người dùng cung cấp; danh sách tour là ứng viên, chưa phải scope mặc định.
- Tận dụng `loading.tsx` cho route segment và `Suspense` cho vùng async phù hợp;
  không dùng blanket wrapper quanh toàn trang hoặc ép mọi trang có skeleton.
- Dùng component skeleton local và CSS/token hiện hữu; dùng chung primitive
  khi thực sự cần, còn hình dạng cụ thể theo thiết kế. Không bắt buộc dùng
  shadcn CLI, không cài cả shadcn hoặc thêm package skeleton/capture DOM.
- Không đổi public data contract, site/locale resolution, quyền truy cập,
  draft/preview, cache/revalidation, metadata và cơ chế not-found hiện tại.
- Khi cập nhật bộ lọc, không mặc định xóa nội dung cũ. Nếu thiết kế chốt giữ
  dữ liệu cũ thì phải báo trạng thái đang cập nhật, không mô tả đó là kết quả mới.

## Design Input — User-Owned

Trước khi làm UI, yêu cầu người dùng cung cấp:

- Site, route, section và loại component cần áp dụng; ưu tiên rollout đầu tiên.
- Thiết kế desktop/mobile, breakpoint và tỉ lệ ảnh/kích thước vùng giữ chỗ.
- Token màu/bo góc/spacing theo site và các trạng thái theme được áp dụng.
- Animation hoặc static; reduced motion; chuyển loading sang content/error/empty.
- Biến thể locale và nội dung dài; hành vi khi đổi bộ lọc hoặc điều hướng nếu có.

Không tự suy diễn phần thiết kế thiếu. Có thể rà soát kỹ thuật read-only khi
chuẩn bị, nhưng chưa triển khai giao diện hoặc chốt fidelity khi chưa nhận
đủ thiết kế và danh sách màn hình được duyệt. Chưa tạo blocker/dependency
Plane hoặc hẹn thời gian giao thay người dùng.

## Acceptance Criteria

- Chốt thiết kế đầu vào và ma trận màn hình áp dụng.
- Tích hợp loading native đúng ranh giới dữ liệu.
- Hiển thị skeleton local đúng thiết kế và token site.
- Phân biệt loading, content, empty và error chính xác.
- Bảo toàn site, locale, SEO và hành vi hiện hữu.
- Đáp ứng accessibility và reduced motion.
- Kiểm chứng responsive, hydration và hiệu năng thực tế.
- Hoàn tất bằng chứng và review trước nghiệm thu.

## Acceptance Details

1. Ghi link/phiên bản thiết kế do người dùng cung cấp, site/route/section,
   breakpoint, locale, các trạng thái và phạm vi rollout; làm rõ mọi đầu vào
   thiếu trước khi code UI. Thiết kế không thuộc phần việc tự thực hiện của agent.
2. Với mỗi vùng trong ma trận, skeleton chỉ xuất hiện khi dữ liệu tương ứng
   thực sự chờ; ranh giới `loading.tsx` / `Suspense` bao được thao tác async
   thực tế. Vùng đã sẵn sàng không bị che lại không cần thiết; không thêm delay
   giả và không đổi Server Component thành Client Component hàng loạt.
3. Component local bám thiết kế, layout và token của site, giữ chỗ phù hợp
   cho nội dung/ảnh. Không dùng Boneyard, JSON capture hoặc thêm thư viện
   skeleton. Nếu không đủ thông tin thiết kế thì ghi thiếu, không tự chọn thay.
4. Nội dung đã tải thay skeleton; kết quả rỗng hiển thị empty state, lỗi hiển
   thị error/retry theo hợp đồng hiện hữu, không loading vô hạn. Thử đổi lọc
   nhanh và quay lại trang để bảo đảm phản hồi cũ không bị trình bày thành
   kết quả mới; ca không áp dụng phải ghi N/A và lý do.
5. Kiểm tra đúng site và locale, không lộ nội dung tenant/draft khác, không
   đổi quyền, metadata, not-found và cache policy để phục vụ skeleton.
   Không trì hoãn nội dung chính đã sẵn sàng hoặc thay nó bằng placeholder.
6. Skeleton trang trí không trở thành nội dung/focus target cho assistive
   technology; vùng pending có thông báo phù hợp, không spam thông báo từng
   bone, giữ keyboard/focus và tôn trọng prefers-reduced-motion.
7. Có browser proof mới cho desktop/mobile, locale đại diện và tải chậm;
   console không có hydration mismatch do thay đổi này. Ghi before/after CLS,
   LCP và bundle với cùng điều kiện đo, không tuyên bố tăng tốc chỉ vì có
   placeholder; điều tra mọi regression theo gate hiện hữu. Nếu dùng streaming
   self-hosted, xác minh end-to-end qua proxy ở môi trường được phép.
8. Test/commands phù hợp và build exit 0, lưu ảnh/log mới sau lần sửa cuối;
   release review Codex và disposition finding theo quy tắc repo trước khi
   đóng story hoặc phát hành. Proof còn thiếu thì không đánh dấu Full/Hoàn tất.

## Design Notes

- API/tables/migrations: không thay đổi.
- Queries: tái sử dụng luồng dữ liệu đang có; xác định boundary từ code thật.
- UI: Next.js native loading + component local kiểu shadcn; thiết kế user-owned.
- Đây là bổ sung UI trong kiến trúc đã chốt, không đề xuất kiến trúc dữ liệu mới.
  Nếu inspection cho thấy phải đổi data flow/core schema thì dừng, phân loại
  lại và thực hiện consultation gate trước khi code.

## Relevant Product Docs

- `source/strategy/19 Kiến trúc đề xuất nội bộ WingsTravel Payload.md`
- `source/strategy/20 Kiến trúc đề xuất gửi khách hàng WingsTravel.md`
- `source/strategy/18 Áp dụng Payload vào dự án WingsTravel.md`
- `docs/stories/epics/E12-native-loading-experience/overview.md`
- `docs/runbooks/production-performance-gate.md` khi chuẩn bị phát hành.

## Validation

| Layer | Expected proof — chưa chạy |
| --- | --- |
| Unit/component | Trạng thái loading/content/empty/error, DOM semantics và animation policy của phần thay đổi |
| Integration | Boundary với query/site/locale hiện hữu; không thay cache/auth contract |
| E2E | Browser tải chậm, tải xong, lỗi/rỗng, đổi lọc nếu có và điều hướng; desktop/mobile + locale đại diện |
| Platform | Production build, hydration console, reduced motion, ảnh mới và đo performance; proxy streaming nếu áp dụng |
| Release | Codex review, xử lý finding và các gate phát hành hiện hữu; cần quyền deploy riêng |

## Non-Goals

Không thiết kế skeleton, tạo design system mới, editor CMS, cài thư viện
skeleton, đổi schema/cache/hạ tầng, triển khai đồng loạt mọi site, publish,
deploy hoặc push trong nhiệm vụ tạo US/Epic.

## Harness Delta

Đăng ký US-108/E12, mapping Plane và tám task con mang tên theo acceptance
criteria. Không đổi status/proof của story khác hoặc dùng kiểm tra tracking
thay cho bằng chứng ứng dụng.

## Evidence

Đã ghi baseline trình duyệt ngày 27/11/2026 và nhận xác nhận duyệt sáu mẫu ngày 28/11/2026. Bằng chứng triển khai và các giới hạn kiểm thử được ghi trong validation.md.
