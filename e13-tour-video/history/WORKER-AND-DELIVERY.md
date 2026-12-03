# Worker tự động và phân phối video tour

Cập nhật 09/11/2026 ICT. [Context và phạm vi](REPORT.md) · [Review](REVIEW.md).
Trạng thái: thiết kế đề xuất, chưa có worker/schema/video production được triển khai bởi công việc này.

## 1. Workflow được yêu cầu

```mermaid
flowchart TD
    Save[Lưu hoặc cập nhật tour] --> Diff[So nội dung liên quan]
    Diff -->|Không đổi| Keep[Giữ kết quả]
    Diff -->|Đổi| Persist[Lưu snapshot và yêu cầu bền vững]
    Persist --> Commit[Transaction commit]
    Commit --> Wait[Chờ worker bật và phiên bản ổn định]
    Wait --> Claim[Claim job tuần tự]
    Claim --> Manifest[Trích chặng và validate manifest]
    Manifest --> Render[Render và kiểm MP4]
    Render --> Delivery[Phân phối tới đích được chọn]
    Delivery --> Process[Chờ YouTube processing thành công]
    Process --> Fence[Kiểm lại identity và desired generation]
    Fence --> Attach[Gắn kết quả đúng scope và revalidate]
```

Worker có [TUI terminal](WORKER-TUI.md): queue/detail/log/preview, pause/resume, retry/regenerate/cancel/reconcile qua controller có xác thực. Không cần nút CMS; mở/đóng TUI không tạo job hoặc bật/tắt worker. Pause chặn claim mới, privacy recovery tiếp tục; preview không enqueue/upload.

Job được ghi khi worker tắt vẫn tồn tại trong DB. Không render trong save/autosave/Preview/publish transaction/request public. Worker tắt chỉ dừng lane video, không dừng lead notifications. Có thể tận dụng Payload Jobs [Y1], nhưng không đăng ký renderer rồi để consumer web `allQueues=true` chạy nó.

## 2. Khi nào cần tạo lại

| Thay đổi | Xử lý |
|---|---|
| Tên/brand/chữ thật sự xuất hiện trong video | Đánh dấu cần xử lý |
| Lịch trình, địa điểm, thứ tự chặng, phương tiện, điều kiện tham quan | Đánh dấu cần xử lý; đọc cả rich text/notes, không chỉ summary |
| Ảnh được chọn hoặc bytes/version ảnh đổi | Đánh dấu cần xử lý |
| Locale, kịch bản/phụ đề, template/map/font/settings | Đánh dấu cần xử lý |
| Chỉ đổi giá, tồn chỗ, lịch khởi hành hoặc SEO không xuất hiện trong video | Không render lại |
| Trạng thái job/output pointer | Không tự enqueue vòng lặp |
| Slug/path | Chỉ đổi metadata, trừ khi URL được in trong video |

Không loại bỏ mọi token ngày/giờ từ văn bản: giờ mô tả có thể mang ý nghĩa nội dung; yêu cầu là video không phụ thuộc dữ liệu departure, không được làm mất điều kiện chương trình.

Hai mức hash:

- sourceHash: canonical JSON các trường nội dung có liên quan, dependency versions và locale/fallback policy; không dùng toàn updatedAt hoặc buildAuthoringRevision có departures/wrapper.
- manifestHash: nội dung đã validate thực sự vẽ, asset checksum, font/map/template/prompt version và render settings. Chỉ reuse output có kiểm checksum, cùng security scope và không thiếu điều kiện mới; không dùng suy đoán semantic của model để bỏ qua thay đổi.

SourceHash đổi mới ghi work intent; manifestHash trùng có thể bỏ render sau khi worker đánh giá. Không lấy hash do client gửi làm sự thật. Save chỉ dùng Media id/version/checksum đã lưu, không đọc bytes ảnh; hash không đổi không ghi lại desired state.

Autosave interval 100 hiện có: vẫn ghi nhận desired generation nhưng coalesce theo tour/site/locale/scope/variant và chỉ claim khi nội dung đủ điều kiện + hết khoảng ổn định cấu hình. Publish có thể bỏ khoảng chờ sau commit. Chưa chốt số giây debounce khi chưa đo. Snapshot của attempt đã claim là bất biến; các cập nhật mới không sửa attempt đó. Job lỗi thời chờ được supersede với receipt, không render mọi autosave.

## 3. Tính bền vững và model đề xuất

Thông tin cần có, chưa quyết định thêm collection hay reuse collection jobs:

- workId/jobId, siteId, tourId, locale, scope draft/published, variantKey khi hành trình khác.
- desired generation tăng đơn điệu cho mỗi scope; sourceHash, manifestHash, template/settings version.
- snapshot nội dung bất biến + asset version/checksum/đường tải được phép.
- stage/state, attempt, createdAt, waitUntil/nextRetryAt, progress, lastError.
- lease owner/token/expiry và heartbeat.
- artifact staging checksum/path/duration/size; YouTube connection/channelId, session bảo mật, videoId, processing/release status và receipt.

MaxPerDoc 50 của TourProducts không bảo đảm giữ revision mãi khi worker tắt: phải copy input cần dùng vào job/snapshot hoặc có kho revision retention riêng. URL ảnh mutable cũng chưa đủ để tái lập: giữ asset version/copy bền vững hoặc phát hiện missing/mismatch và từ chối render.

Lưu work intent cùng transaction save, dùng cùng req/transaction nếu API Payload 3.84.1 hỗ trợ; phải chứng minh bằng rollback test trước khi chọn queue-native. Nếu không đủ, outbox transaction tối thiểu rồi reconcile idempotent. Không dùng after-commit fire-and-forget làm đường duy nhất. Nếu ghi intent thất bại thì rollback save; lỗi render/upload về sau không rollback tour đã lưu. Reconcile bổ sung để phát hiện job thiếu, không thay thế bảo đảm atomic.

Phải bao phủ create/update, import, restore, publish, scheduled publish và thay đổi Media/brand/template; kiểm đường ghi raw SQL nếu có công cụ vận hành ngoài hooks, không tuyên bố hook bao phủ tuyệt đối. Không nhét renderer vào revalidate hook vốn có thể bị skip bởi disableRevalidate. Tách cờ chống recursive video update khỏi cờ tắt cache revalidation.

## 4. Claim tuần tự và xử lý thay đổi trong lúc chạy

Một lease toàn lane chỉ cho một render job chạy tại một thời điểm, kể cả hai process bật nhầm. FIFO trong job đủ điều kiện, ưu tiên phiên bản desired mới; job needs_input/delayed không chặn toàn queue.

State machine chuẩn ở [kiến trúc §4](ARCHITECTURE.md#4-các-stage-và-khả-năng-phục-hồi), gồm upload/processing/release riêng; draft staging_ready theo đề xuất pilot. Stage và deliveryStatus riêng để upload_failed không biến thành render_failed.

- Claim nguyên tử và heartbeat; expired lease được recover. Mỗi claim cấp fencing token mới, finalize bằng compare-and-set token + generation hiện hành.
- Snapshot cũ hoàn tất không thay current pointer khi desired đã mới. Bao phủ ABA: nội dung A→B→A không đủ an toàn nếu chỉ so sourceHash; generation/attempt token vẫn phải khớp.
- Điểm công khai so published generation, không so draft mới nhất; draft đang sửa không vô hiệu video của bản published chưa đổi.
- Regenerate cùng nội dung tạo attempt mới + generation mới có audit reason; dedup không được chặn yêu cầu tạo lại hợp lệ. Giữ output đang hợp lệ cho tới khi có replacement trừ khi nội dung published đã đổi.
- Render/check/upload có checkpoint; worker restart tiếp tục từ stage đã xác nhận. MP4 còn nguyên thì retry upload, không render lại.
- Retry hữu hạn theo loại lỗi, backoff; lỗi dữ liệu → needs_input, lỗi quyền upload → cần sửa credential, không retry nóng.
- Dừng mềm sau checkpoint. Browser/FFmpeg subprocess phải được quản lý theo lease; worker mất lease không được upload/publish tiếp.

Concurrency nội bộ Remotion cần đo riêng.

## 5. Cô lập khỏi queue lead và quyền worker

Source runner `app/deploy/scripts/run-payload-jobs.sh` gọi `/api/payload-jobs/run?allQueues=true&limit=25` trong web process. Chỉ đặt tên queue video khác chưa cô lập được consumer.

Hai lựa chọn để review:

A. Queue Payload chuyên dụng + runner allowlist queue lead, handler video từ chối web runtime; renderer chỉ chạy worker riêng. jobs.access.run hiện cho CRON_SECRET/super-admin chạy chung, chưa có quyền theo queue. Phải chứng minh cả handler isolation lẫn rollback enqueue, kiểm regression lead/reconciliation/retention.
B. Work intent/outbox riêng chỉ worker video claim; không đăng ký video thành task chạy bởi endpoint allQueues hiện tại. Thêm schema nhưng giảm tương tác runner lead.

Ưu tiên A nếu chứng minh được consumer isolation và atomic enqueue trong phiên bản dự án; nếu không B. Đây là lựa chọn còn mở, không khẳng định đã có external worker.

Worker ngoài VPS không được nhận CRON_SECRET/super-admin chung chỉ để xem tour. Dùng identity/service credential có scope task/site; API claim/read asset/finalize xác thực phía server. Nếu worker chạy Local API có overrideAccess thì tự kiểm site/tour/locale/variant trên mọi thao tác, vì Local API mặc định không thay được trust boundary.

Không truyền mã TSX/URL tùy ý từ job: template tin cậy, asset allowlist, giới hạn file/time/network, phòng SSRF và không log token. Chưa chọn direct DB hay API hẹp cho worker remote. Token và private assets phải lưu ngoài repo; không mở DB public như một bước mặc định.

## 6. Draft/published, locale và variant

Saved draft có thể tự tạo job riêng tư. Autosave chưa hợp lệ thì pending/needs_input, không suy diễn đủ dữ liệu. Không bắt buộc duyệt video thủ công; bản published hợp lệ có thể được worker gắn tự động theo policy đã cấu hình.

Published intent lấy đúng published snapshot sau commit; không đọc findByID draft:true rồi công khai. Publish có thể reuse artifact draft nếu manifest và mọi quyền/identity khớp, nhưng phải tạo published receipt/generation riêng.

Site, locale và fallback policy tham gia identity. Không dùng ảnh/brand/cache của site khác. Xóa/unpublish tour hoặc revoke quyền phải chặn attach, vô hiệu public pointer và revalidate; artifact chưa dùng được giữ theo retention. Video đã public trên YouTube không tự biến private khi tour unpublish: cần policy quản lý remote video riêng, chưa được tự ý thay visibility/xóa.

Page-effective content theo đúng resolver: active displayPriority=0 → active đầu tiên → draft mới fallback variants[0], rồi mergeTourVariant. Thêm/xóa variant, status/displayPriority, rvo, itineraryDayOverrides, heroMediaOverride, summaryOverride và servicesOverride liên quan video phải invalidate. activeDepartures/departureCity/airline không tự làm nguồn nội dung video. Base video chỉ dùng nếu đã chứng minh cùng manifest và quyền; khác thì output riêng hoặc fallback. Identity stable variantId/base, không key theo ngày/giá. Pilot WingsGo VI.

Serving dùng effectiveSourceHash/canonicalizerVersion/dependency versions và stale flag đã lưu cùng transaction; worker ghi mapping sang manifestHash. Resolver chỉ so pointer/eligibility và quyền, không AI/geocode/đọc ảnh/dựng manifest mỗi request. Revalidate cả tour route và wrapper Pages. Template/brand rollout theo lô và trần upload; chỉ thay mỹ thuật được giữ video cũ khi policy compatibility rõ, nội dung/quyền đổi luôn stale.

## 7. VPS và YouTube: hai đích, chưa chốt

| Tiêu chí | VPS MP4 | YouTube |
|---|---|---|
| Giao diện | Native video/poster, tự kiểm soát | Iframe/YouTube Player, tùy biến giới hạn |
| Upload | Endpoint/SSH/object storage có xác thực | OAuth chủ kênh, token bảo mật [Y2] |
| Thay phiên bản | File bất biến theo hash + đổi pointer | Upload mới có ID/URL mới, không replace bytes ở URL cũ [Y3] |
| Phát | VPS chịu disk/I/O/egress/backup | Phân phối qua YouTube, có processing/availability checks [Y4] |
| Draft | Private storage + auth/signed access | Private; unlisted không phải kiểm soát truy cập [Y5] |
| Marketing | Tập trung trải nghiệm trang tour | Public có thể hiện trên kênh/search; unlisted không tương đương [Y5] |

Khuyến nghị pilot VPS-first vì dễ kiểm soát đầu ra; chưa có dữ liệu giá/tải để kết luận VPS rẻ hơn. Nếu chọn YouTube làm đích chính, vẫn giữ MP4 gốc có backup. Hybrid chỉ khi cần phân phối cả hai; không bắt buộc implement hai uploader ngay.

VPS: không lưu file trong container/image tạm. Upload tới staging file, kiểm checksum rồi atomic rename/commit storage, file immutable theo hash. Kiểm MIME/Range/206/seek/cache và permission thật; chưa chứng minh Media hiện hữu hỗ trợ private MP4. Signed URL phải ràng buộc scope và TTL; đường static public không được phục vụ draft. Gắn pointer đúng generation, revalidate public view sau attach; revalidation lỗi ghi trạng thái retry riêng, không render lại.

YouTube: lưu resumable session và videoId, reconcile trước resend khi network outcome không rõ [Y6]. Kiểm processingDetails/status/privacy/embeddable trước attach [Y4]. Không cam kết exactly-once upload; delivery có trạng thái unknown/reconcile để tránh tạo bản trùng. Đặt privacyStatus rõ ràng; private không dùng làm iframe công khai. Public/unlisted và notifySubscribers cần policy người vận hành, không suy ra từ việc bật worker. Lưu target channel ID theo site/policy và xác minh OAuth đúng kênh trước upload.

## 8. Chi phí, quota và tính khả dụng

Tra nguồn ngày 09/11/2026: videos.insert hiện ghi mặc định 100 calls/ngày, 1 đơn vị trong Video Uploads quota bucket [Y2]. Revision history 02/11/2026 bỏ hạn chế private-only đối với API project chưa xác minh và nêu default public nếu bỏ privacyStatus [Y7]. Hạn mức thực của project, OAuth eligibility và giới hạn channel vẫn cần kiểm trong account. Không dùng giả định quota cũ để chốt throughput.

VPS = render + lưu nhiều phiên bản + backup + egress + vận hành. YouTube giảm egress phát video từ VPS nếu dùng embed, nhưng không loại chi phí render/bản gốc/license. Ví dụ tính, không phải benchmark: 100 tour × 22 MB ≈ 2,2 GB một bản/tour; 10.000 lượt tải trọn file 22 MB ≈ 220 GB. Chưa có gói VPS, mức xem hoặc license eligibility để báo giá.

Playback native dùng poster, controls, preload metadata. YouTube có thêm request tới nền tảng ngoài; cần đánh giá quyền riêng tư/cookie và hành vi mobile khi thử thật. YouTube bị chặn/processing fail không được làm trang tour hỏng; giữ phần hành trình hiện hữu. Không hứa SLA của bên thứ ba.

## 9. Kiểm chứng trước triển khai/phát hành

- Chỉ thay departures: không render; sửa điều kiện trong rich text: intent đổi; ảnh đổi byte: dependency invalidate.
- Worker off, autosave liên tục, restart và maxPerDoc vượt 50: input job vẫn đúng, không render mọi phiên bản.
- Transaction rollback: không có orphan job; intent write fail: save không thành công âm thầm.
- Hai worker, lease expiry và ABA: không có duplicate attach; worker cũ mất lease không finalize.
- Draft/published/VI/EN/site/variant/unpublish: không lẫn nội dung hoặc lộ private assets.
- Render được nhưng upload/revalidate fail: retry đúng stage, không render lại.
- Test runner lead không claim video và lead tasks vẫn chạy bình thường.
- Kiểm tuyến/vehicle/conditional text; ffprobe/decode, playback/seek/mobile; CPU/RAM/latency web trên máy đích.

Chưa có PASS runtime; lượt này không đổi US/Harness/Plane hoặc deploy.

## Nguồn chính thức

[Y1] https://payloadcms.com/docs/jobs-queue/overview
Nguồn YouTube: [DELIVERY.md](DELIVERY.md); [xử lý review Claude](docs/CLAUDE-DISPOSITION.md).
