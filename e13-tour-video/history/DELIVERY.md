# YouTube — lưu trữ và hiển thị video tour

Cập nhật 09/11/2026 ICT. [Context](REPORT.md) · [Kiến trúc](ARCHITECTURE.md) · [Worker](WORKER-AND-DELIVERY.md).

## 1. Quyết định và phạm vi

Người dùng đã chọn YouTube làm nơi lưu trữ và hiển thị video. Website nhúng YouTube Player; không xây phương án phát MP4 từ VPS hoặc hybrid trong phạm vi này. Bảng so sánh VPS/YouTube trước đây đã được thay bằng thiết kế đích đã chọn.

Worker vẫn render MP4 trên máy render và giữ file staging bền vững để retry; đây không phải kho video phục vụ khách hàng. Sau upload/processing/ghi receipt thành công, file staging được dọn theo retention vận hành. Không bắt buộc xây kho MP4 dài hạn trên VPS. Khi cần tái dựng sau khi staging hết hạn, dùng snapshot/assets/template đã giữ; nếu dependency mất phải báo không thể tái lập, không tự dựng từ tour mới nhất. Backup bản gốc dài hạn là nhu cầu riêng chưa được yêu cầu.

Chọn YouTube không đồng nghĩa cho phép upload thực tế hoặc tự đặt public cho mọi video ngay trong lượt thiết kế. Channel, OAuth và visibility policy phải được cấu hình trước activation.

## 2. Vòng đời một video

1. Claim snapshot đúng scope/generation và render tuần tự. Đề xuất pilot cần chốt: draft chỉ preview staging có xác thực; các bước upload dưới đây chỉ cho published.
2. Kiểm MP4, checksum, duration và captions. Checkpoint file staging bền vững.
3. Lập delivery record, xác nhận OAuth channelId khớp site policy, kiểm generation/lease trước network call.
4. Tạo resumable upload với privacyStatus=private rõ ràng. Lưu session URI bảo mật trước gửi bytes; lưu videoId ngay khi biết [Y1,Y2].
5. Poll videos.list theo lịch backoff có giới hạn, lấy status/processingDetails bằng quyền của chủ kênh; không đồng nhất upload completed với processing succeeded [Y3].
6. Không attach video trước khi processing hoàn tất. Draft preview không đưa remote ID lên public API; pilot không upload draft.
7. Published: xác thực published generation, fencing token, quyền tour/site/locale/variant và ownership của video; ghi release intent. Chỉ khi configured visibility policy được bật mới chuyển unlisted/public và embeddable.
8. Kiểm processing/status/visibility/embeddable, compare-and-set currentVideo rồi revalidate đúng trang. Mạng không rõ kết quả chuyển reconcile, không upload lại mù.

Đổi visibility bằng videos.update phải read-modify-write: owner đọc status mới nhất, chỉ giữ các field writable được API hỗ trợ, áp privacy policy rồi gửi lại status cần bảo toàn, kiểm embeddable và visibility sau ghi [Y6]. Không gửi mù chỉ privacyStatus, cũng không copy read-only fields từ response. Serialize release/reconcile trong lane; ghi audit và phát hiện drift do chủ kênh sửa, không hứa khóa được thao tác bên ngoài.

YouTube mỗi upload có ID/URL mới, không thay file của URL cũ [Y4]. Pointer trong CMS đổi sau khi bản mới sẵn sàng. Regenerate cùng nội dung vẫn giữ bản đang phát hợp lệ trong lúc chờ; nếu published content đã đổi thì giữ tuyến/ảnh hiện hữu làm fallback thay vì trình bày video cũ như chương trình mới.

## 3. Visibility và video cũ

Private không phát như iframe công khai. Unlisted xem được bởi ai có link, không phải bảo vệ draft [Y5].

Đề xuất pilot: draft chỉ staging; published upload private rồi chuyển unlisted để nhúng web, public chỉ bật khi chủ kênh chọn phân phối công khai. Đây là đề xuất cấu hình, chưa phải quyết định người dùng về visibility/draft. Không dùng API default; đặt privacyStatus và notifySubscribers rõ ràng, đề xuất notifySubscribers=false để tránh thông báo cho mỗi lần tạo lại [Y1].

Worker chỉ được quản lý remote video do lane này tạo và đã có receipt ownership. Không sửa/xóa video có sẵn trên kênh. Unpublish/delete/revoke: chặn frontend pointer ngay; enqueue reconcile đưa video lane-owned không còn published references về private theo policy được phê duyệt. Không auto-delete video. Khi thay phiên bản, chỉ private bản cũ sau khi bản mới attach và không còn tham chiếu published hợp lệ; nếu reuse cùng video giữa draft/published thì phải kiểm reference, không để thao tác draft ẩn video published.

Release visibility và transaction DB không atomic. Giữ publication intent, kiểm trước/sau thao tác, reconcile khi generation đổi hoặc response mất; default fail-closed nếu chưa có quyền thu hồi visibility. Không hứa video public chưa từng bị ai nhìn thấy/chia sẻ trước khi thu hồi. Nếu chưa chốt policy/credential thì worker dừng ở private/upload-ready, không tự công khai.

## 4. OAuth và quyền kênh

Chủ kênh cấp OAuth; worker cần token offline lưu mã hóa ngoài repo, không đưa vào job payload/log. youtube.upload không đủ cho videos.update; method này chấp nhận youtube/youtube.force-ssl/youtubepartner [Y1,Y6]. Đề xuất đánh giá youtube.force-ssl cho bộ thao tác cần dùng; đây vẫn là quyền rộng trên kênh, không phải scope chỉ video lane-owned. Kiểm ownership là ràng buộc phần mềm. Khuyến nghị kênh/Brand Account riêng theo site hoặc nhóm site được owner chọn, giảm phạm vi ảnh hưởng token; dùng kênh nào vẫn còn mở. Không dùng API key hoặc service account thay quyền chủ kênh.

Cấu hình theo site: connectionId, expectedChannelId, enabled, allowed locale/site, publishedVisibility, notification policy. Token dùng chung không tự cho phép mọi site publish vào cùng kênh; site-to-channel mapping có thể nhiều site cùng kênh nếu owner cấu hình rõ. Khi account/token hết hạn/revoked hoặc channel không khớp: needs_auth, bảo toàn session/artifact, không retry nóng.

Dữ liệu session URI và token chỉ worker/backend được đọc; công cụ show job phải redact. Scope identity và validation nằm phía backend, không tin channelId/videoId do client tùy ý gửi.

## 5. Hiển thị trên tour

TourRouteVisualSection nhận view model chứa provider=youtube, videoId, title và trạng thái khả dụng đã kiểm. Dùng iframe hoặc IFrame Player API với host/embed path cố định; không nhận raw HTML embed từ job [Y7].

Click-to-load hoặc lazy load, không autoplay mặc định; title dễ hiểu, controls, fullscreen, focus/keyboard và kích thước responsive theo yêu cầu player. Tôn trọng player/branding, không hứa ẩn quảng cáo hoặc recommendation. Không lấy URL stream từ YouTube để phát bằng native video hoặc proxy về VPS.

Frontend chỉ nhận videoId khớp page-effective content sau chọn/merge variant và security scope. So eligibility/hash đã lưu theo ARCHITECTURE §3; không dựng lại manifest hoặc gọi Google mỗi request. Không gửi OAuth, upload URL, private draft ID hay toàn job ra public API. Player lỗi/deleted/embedding disabled: giữ nội dung tuyến/ảnh và thông báo. Worker reconcile khả dụng định kỳ/on-demand. CAS pointer phải revalidate tour route lẫn wrapper Pages đúng site/locale.

Nếu cần nhảy tới chặng, lưu scene timestamps trong manifest; pilot chưa bắt buộc thêm controls ngày/chặng. Cookie/privacy integration với website cần kiểm thực tế; không gọi privacy-enhanced mode là không dùng dữ liệu người xem.

## 6. Retry, retention và chi phí

Resumable upload hỗ trợ tiếp tục sau lỗi mạng [Y2]. Lưu checkpoint upload session, videoId, stage, lastCheckedAt và lỗi. Mất response thì hỏi trạng thái session trước (PUT rỗng, Content-Range: bytes */size), xử lý bytes đã nhận hoặc response completed. Session không còn/không đủ bằng chứng thì delivery_unknown, reconcile/manual-review sau giới hạn; không insert mới mù, không cam kết exactly-once. Không tìm bằng title rồi nhận nhầm video kênh.

Processing poll có nextPollAt, deadline và retry hữu hạn; không giữ transaction/CPU render trong khi đợi. Một lane render tuần tự, monitor/reconcile chỉ làm I/O cho job đã có remote ID; không mở render thứ hai ngoài lane. Cleanup staging chỉ sau receipt durable + policy đủ điều kiện; không xóa file của job failed/unknown còn cần recovery.

Đọc docs ngày 09/11/2026: videos.insert ghi bucket Video Uploads mặc định 100 calls/ngày, cost 1 [Y1]; videos.update 50 units [Y6]. Project thực tế và giới hạn tài khoản phải kiểm riêng. Lỗi quota chờ kỳ phù hợp, không đổi project để lách hạn mức. Poll/update cũng tiêu quota, cần dự toán throughput.

Thay template/brand không upload cả catalog ngay: ghi backlog có eligibility/rollout theo lô, trần render/upload/ngày cấu hình trước activation, hiển thị tiến độ ở công cụ worker. Nội dung/quyền đổi thì stale ngay; thay mỹ thuật chỉ giữ output cũ nếu policy compatibility rõ. Retention video remote đã private là lựa chọn riêng; không auto-delete.

Chi phí còn: máy render, staging/recovery, bản snapshot/assets, Remotion license và vận hành OAuth/queue; không tính egress phát MP4 ở VPS như thiết kế cũ. Chưa có số tour/lượt thay đổi/cấu hình để báo tổng giá.

## 7. Gate trước activation

- OAuth đúng kênh, scopes/refresh/revocation, token không lộ; channel binding theo site.
- Asset rights cleared: allowlist ảnh/icon/font/map và bằng chứng license phù hợp phân phối YouTube. Thiếu quyền thì chặn upload. Chốt selfDeclaredMadeForKids/containsSyntheticMedia theo nội dung thực tế và policy kênh [Y3], không đoán các cờ hoặc mặc định sai để vượt gate.
- Chốt draft staging-only, rollout/trần upload và retention; visibility vẫn do owner cấu hình.
- Upload private thật; processing hoàn tất, embed và mobile/keyboard hoạt động.
- Mất response insert/visibility update: reconcile không tạo video trùng mù.
- Tour đổi/unpublish lúc upload hoặc release: stale không attach, privacy được reconcile.
- Regenerate cùng nội dung giữ currentVideo; draft không private nhầm video published dùng chung.
- Quota/poll deadline, missing remote/deleted/blocked embed và staging cleanup không phá recovery.

Chưa chạy các gate này; không upload hay đổi visibility trong lượt thiết kế.

## Nguồn chính thức

[Y1] https://developers.google.com/youtube/data/reference/rest/v3/videos/insert
[Y2] https://developers.google.com/youtube/data/guides/using_resumable_upload_protocol
[Y3] https://developers.google.com/youtube/data/reference/rest/v3/videos
[Y4] https://support.google.com/youtube/answer/55770
[Y5] https://support.google.com/youtube/answer/157177
[Y6] https://developers.google.com/youtube/data/reference/rest/v3/videos/update
[Y7] https://developers.google.com/youtube/player_parameters
