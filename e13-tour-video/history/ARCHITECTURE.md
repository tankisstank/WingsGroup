# Kiến trúc video tour trên YouTube

Quyết định người dùng ngày 09/11/2026: YouTube là nơi lưu trữ và hiển thị video. Đây là bản thiết kế để review, không phải release hoặc quyền upload thực tế.

[Context](REPORT.md) · [Worker](WORKER-AND-DELIVERY.md) · [Thiết kế TUI](WORKER-TUI.md) · [YouTube delivery](DELIVERY.md) · [Review lịch sử](REVIEW.md).

## 1. Kiến trúc đích

```mermaid
flowchart LR
    CMS[Payload CMS hoặc import tour] --> Tx[Transaction nội dung và desired snapshot]
    Tx --> DB[(PostgreSQL: intent và attempts)]
    DB --> Worker[Worker video: claim tuần tự]
    TUI[TUI terminal cho người vận hành] --> Controller[Controller: xem và gửi lệnh có xác thực]
    Controller --> DB
    Worker --> Manifest[Trích nội dung và validate manifest]
    Manifest --> Remotion[Remotion renderer]
    Remotion --> Stage[Staging MP4 bền vững]
    Stage --> Upload[YouTube resumable upload private]
    Upload --> Monitor[Processing và release reconciliation]
    Monitor --> YouTube[YouTube video sẵn sàng theo policy]
    Monitor --> Pointer[CAS currentVideo và cache revalidate]
    Pointer --> Web[Trang tour theo site và locale]
    YouTube --> Player[YouTube embedded player]
    Web --> Player
```

CMS sở hữu nội dung, quyền publish và desired/current identity. Worker sở hữu pipeline render/upload/reconcile. YouTube sở hữu storage và phân phối playback; website không serve/proxy file MP4.

Pipeline giữ yêu cầu trước: địa điểm/phương tiện từ nội dung tour, không phụ thuộc giá/departure/calendar; autosave coalescing, generation và snapshot atomic; draft/published/site/locale/variant tách riêng. Source hiện hữu và các giới hạn ở REPORT.md vẫn áp dụng.

## 2. Thành phần và trách nhiệm

| Thành phần | Trách nhiệm | Không đảm nhiệm |
|---|---|---|
| Tour content change detector | Hash trường liên quan, dependency invalidation, ghi desired state cùng transaction | Không render/geocode/model/network Google trong save |
| Durable desired + attempt store | Input snapshot, generation, lease/token, audit/recovery | Không lưu token OAuth trong job |
| Worker controller + TUI | Xem queue/detail/log/preview, pause/resume, retry/regenerate/cancel/reconcile theo quyền; receipt chống lệnh trùng | Không dùng super-admin chung cho mọi site, không render trong TUI |
| Renderer | Template Remotion tin cậy, input manifest validated, MP4/checksum/cảnh | Không suy ra phương tiện từ routing service |
| YouTube adapter | Channel binding, upload checkpoint, polling, release/visibility reconcile | Không phát MP4 từ VPS, không sửa video kênh ngoài ownership |
| Frontend resolver/player | Chọn currentVideo published, embed an toàn, fallback và cache | Không nhận raw iframe HTML/token từ job |

Không buộc thêm Redis/BullMQ. Có thể chọn queue-native hoặc outbox riêng sau khi kiểm transaction/isolation Payload 3.84.1. Runner lead hiện gọi allQueues trong web; renderer không được trở thành task có thể bị runner đó claim. Đây là quyết định queue còn mở, không bị lựa chọn YouTube tự động giải quyết.

Theo yêu cầu bổ sung, pilot có TUI terminal theo [WORKER-TUI.md](WORKER-TUI.md). TUI/CLI dùng chung controller và quyền; mở/đóng giao diện không tự bật/dừng worker hay upload. Read model và command receipt thuộc control plane, có lifecycle độc lập renderer để vẫn xem backlog khi worker offline. Pause chỉ chặn claim mới; release theo policy và privacy recovery có trạng thái riêng, không ngầm cấp quyền public. Transport/thư viện chưa chốt; không thêm dashboard web.

## 3. Contract dữ liệu đề xuất

Tên dưới đây mô tả trách nhiệm, chưa chốt migration/collection:

- `VideoIdentity`: siteId, tourId, locale, fallbackPolicy, draft/published scope, stable variantId hoặc base.
- `DesiredVideo`: generation, sourceHash, snapshot nội dung và dependency versions, waitUntil, enabled. Một record/identity, không lưu mọi autosave vĩnh viễn.
- `VideoAttempt`: attemptId, desiredGeneration, manifestHash, template/settings version, leaseToken, stage, errors, timestamps, immutable input.
- `RenderArtifact`: staging locator, checksum, size, duration, scene timestamps, retention eligibility. Chỉ server/worker đọc.
- `YouTubeDelivery`: attemptId, connectionId, expectedChannelId, session URI bảo mật, videoId, upload/processing/release state, nextPollAt, lastError, ownership receipt.
- `CurrentVideo`: identity, source/manifest hash, videoId, channelId, published content reference, ready/availability state. Public view chỉ project field an toàn.
- `YouTubeConnection`: secret reference và policy theo site; không chứa plaintext token trong source/job/API công khai.

SourceHash quyết định cần xử lý; manifestHash quyết định có cần render lại. VideoId là remote identity, không thay cho hash hoặc generation. Generation/fencing quyết định ai được attach; serving currentVideo quyết định từ nội dung published hiện hành và quyền. Regenerate cùng nội dung không gỡ video hợp lệ đang phát.

**Nội dung hiệu lực của trang:** resolver hiện chọn variant active có displayPriority=0, rồi active đầu tiên; draft mới fallback variants[0]. Manifest phải lấy tour sau đúng phép merge này, riêng từng scope/site/locale. Không mặc định trang hiển thị chương trình base. Identity base/variant ổn định; trang chỉ lấy output của identity thực sự được chọn, hoặc base khi đã chứng minh cùng manifest và quyền. Không khớp thì giữ tuyến/ảnh.

Thêm serving eligibility gồm effectiveSourceHash, canonicalizerVersion, dependency versions, selectedVariantId và stale flag. Ghi chúng cùng transaction thay đổi nội dung; nếu chưa tính đủ thì stale fail-closed. Worker lưu mapping effectiveSourceHash→manifestHash khi validate. Resolver chỉ so eligibility/pointer đã lưu và quyền; không chạy AI, geocode, đọc bytes ảnh hoặc dựng manifest ở mỗi request. Canonicalizer dùng chung, có version; cần kiểm chứng parity khi implementation.

Đề xuất pilot: draft chỉ render/preview trong staging có xác thực, published mới upload YouTube. Đây là lựa chọn thiết kế cần chốt trước implementation, không phải quyết định thêm của người dùng. Không share remote ID giữa các identity hoặc draft/published; có thể reuse MP4 đã kiểm nếu snapshot/hash/quyền khớp nhưng published có attempt/receipt riêng.

## 4. Các stage và khả năng phục hồi

`pending → preparing → rendering → validating → uploading_private → processing → release_pending → ready`.

Nhánh: needs_input, needs_auth, retry_wait, delivery_unknown, failed, superseded, cancelled. Theo đề xuất pilot, draft kết thúc ở staging_ready sau validating; nhánh uploading_private chỉ cho published. Ready để nhúng chỉ cho published đã có policy.

MP4 render thành công checkpoint bền vững trước upload. Upload fail không render lại; processing chậm chỉ schedule polling, không giữ transaction hoặc render slot vô ích. Token refresh/quota có retry riêng. Job cũ không được attach sau generation mới. Lease expiry không tự cho phép render overlap: watchdog và xác nhận process tree cũ đã dừng là điều kiện takeover.

Chỉ một render subprocess toàn lane. Sau render, monitor I/O của job cũ có thể tiếp tục trong khi render job kế tiếp, với từng delivery có token/release fencing riêng; không hiểu “tuần tự” là giữ máy render idle hàng giờ khi YouTube xử lý. Nếu implementation đầu dùng một controller tuần tự toàn pipeline thì đúng nhưng throughput thấp; không được tuyên bố đã tối ưu khi chưa đo.

Không hứa exactly-once external calls. Session/videoId/publication intent là checkpoint để reconcile. Unknown outcome phải được giải quyết hoặc đưa review, không tạo request insert mới mù.

## 5. Lifecycle public

Snapshot/generation và serving eligibility chốt trong transaction của **mọi thao tác làm đổi nội dung hiệu lực**, worker chỉ thấy sau commit. Tour publish không phải đường duy nhất: DepartureVariants hiện không có versions/drafts; create/update/delete, status hoặc displayPriority có thể đổi ngay trang published. Phải cập nhật cả draft và published bị ảnh hưởng, copy bytes dữ liệu variant vào snapshot, không trông chờ revision/publish variant không tồn tại. Nếu chuyển variant sang tour khác phải invalidate cả tour cũ và mới. Media/brand/template cũng phải cập nhật dependency eligibility, không chờ save tour tiếp theo.

Trước release kiểm identity/quyền/content/generation/token/channel ownership, ghi release intent rồi đổi visibility theo cấu hình và kiểm lại. Publish khi mở nhiều locale phải xác minh phạm vi _status của Payload; snapshot mọi locale bị tác động, không giả định chỉ locale trong request đổi.

YouTube và DB không atomic: nếu tour đổi/unpublish giữa API call, attach bị chặn và remote visibility được reconcile về policy private cho lane-owned không còn references. Quyền reconcile này phải được cấu hình trước auto-release. Chưa có visibility policy thì fail-closed ở private, không coi bật worker là cấp phép public.

Player đọc currentVideo và giữ tuyến/ảnh fallback khi không có bản khớp hoặc video unavailable. Update pointer phải revalidate đúng site/locale/path và wrapper Pages; lỗi cache retry độc lập. Reconcile remote deleted/embedding disabled/credential issues không được biến thành render toàn catalog.

Đổi template/brand hàng loạt tạo backlog có rollout theo lô và trần render/upload/ngày, không upload cả catalog không giới hạn. Nội dung/quyền đổi luôn stale ngay. Chỉ thay mỹ thuật template có thể giữ video cũ nếu policy compatibility đã cấu hình rõ; mặc định chưa có policy thì stale. Không tự xóa video remote cũ; retention riêng phải được chốt.

## 6. Điểm tích hợp dự kiến trong dự án

- `app/src/collections/TourProducts.ts`: lifecycle hooks độc lập revalidate; bao phủ draft/publish/import/restore/schedule.
- `app/src/collections/DepartureVariants.ts`, Media và brand/template dependencies: invalidate effective manifest identity.
- `app/src/tours/authoring.ts`: giữ transaction/revision/role guards; gắn intent đúng req transaction, không network upload.
- `app/src/payload.config.ts` và operations runner: chứng minh isolation nếu chọn Payload Jobs.
- `app/src/tours/queries.ts`, `utils.ts`: effective content theo site/locale/variant, project currentVideo an toàn.
- `app/src/tours/StructuredPages.tsx`: YouTube player trong TourRouteVisualSection; không nhận URL tùy ý.
- Worker package/process riêng: Remotion, uploader, controller và secrets; không bundle browser/renderer vào web route.

Không đổi schema Media thành kho video chỉ vì trước đây xem xét VPS. Không tạo UI CMS quản lý video khi công cụ worker đã đáp ứng yêu cầu. Không triển khai ở lượt cập nhật thiết kế.

## 7. Quyết định đã chốt và còn mở

Đã chốt bởi người dùng: Remotion theo chặng, nội dung tour làm nguồn, tự ghi job khi thay đổi, worker xử lý tuần tự và quản lý job, YouTube storage/playback.

Còn mở trước implementation: queue-native hay outbox và đề xuất draft chỉ staging. Trước activation: channel và OAuth connection (khuyến nghị kênh riêng); published unlisted hay public; quyền ẩn video cũ/unpublish; vị trí máy render; rollout/trần upload; retention staging/snapshot/assets/video cũ; parser/model/geocoder và ngân sách. Những mục này không đảo ngược quyết định YouTube hoặc bắt editor tạo video thủ công.

Lượt này chỉ chỉnh tài liệu. [Claude review độc lập](docs/CLAUDE-REVIEW.md) đã hoàn tất; [xử lý finding](docs/CLAUDE-DISPOSITION.md) ghi các sửa sau review. Gate implementation/release nằm ở WORKER-AND-DELIVERY.md và DELIVERY.md; chưa có kết quả runtime mới.
