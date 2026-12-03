# Giao diện terminal cho worker video

Thiết kế ngày 09/11/2026. [Kiến trúc](ARCHITECTURE.md) · [Workflow](WORKER-AND-DELIVERY.md) · [YouTube](DELIVERY.md).

## 1. Phạm vi và nguyên tắc

Bổ sung theo yêu cầu người dùng: worker phải có giao diện để vận hành. Chọn **TUI terminal cho pilot**, cùng command service với CLI; không yêu cầu xây dashboard web hay giao diện tạo video trong CMS. Đây là thiết kế, chưa có chương trình chạy được.

TUI quản lý job đã được lưu tự động khi nội dung tour đổi. Mở TUI không bật xử lý, tạo job hoặc upload. Đóng TUI không giết worker. Worker/controller chạy độc lập; TUI là client xem và gửi lệnh có xác thực. Khi chưa có worker online, vẫn xem backlog/receipt từ control plane, nhưng không báo đang render.

Các màn hình dùng cùng identity site/tour/locale/draft-published/stable variant và state machine của ARCHITECTURE §3–4. Không suy ra chặng, phương tiện hay ưu tiên variant từ lịch khởi hành. Không sửa tour/snapshot đã claim ngay trong terminal; lỗi nội dung dẫn về bản tour/variant nguồn, sửa rồi tự tạo desired generation mới.

## 2. Bố cục và điều hướng

```text
WingsTravel Video | env: staging | site: WingsGo | locale: vi
Worker: ONLINE | Render lane: PAUSED | Auto-release: NOT CONFIGURED
Heartbeat: 3s ago | Data: LIVE | Channel: Tours / ...x9

[1 Hang doi] [2 Dang chay] [3 Can xu ly] [4 Ket qua] [5 He thong]
Tim: /________________  Scope: published  State: all  Variant: all

Tour / Identity          Gen  Trang thai          Tien do      Cho
> Nhat Ban 6N5D / v17     12   rendering           420/2160f    --
  Han Quoc 5N4D / base     4   retry_wait          upload      02m
  Thai Lan 4N3D / v21      8   needs_input         thieu mode --

Render: 1 dang chay | Cho render: 7 | YouTube processing: 2
Can xu ly: 1 | Upload hom nay: 3 / tran cau hinh 20

Enter Chi tiet | / Tim | f Loc | p Tam dung/tiep tuc | ? Tro giup
q Dong giao dien
```

Số liệu/tên ở wireframe chỉ minh họa, không phải cấu hình đã chốt hoặc dữ liệu thật. Hiển thị tiếng Việt có dấu khi terminal hỗ trợ; trạng thái luôn có chữ, không chỉ dùng màu.

| Màn hình | Nội dung và hành động chính |
|---|---|
| Hàng đợi | Desired mới nhất mỗi identity, eligible/waitUntil, job đang đợi, lý do chưa chạy; tìm tour, lọc site/locale/scope/state/variant |
| Đang chạy | Một render hiện hành; danh sách upload/processing/reconcile I/O riêng, không coi nhiều monitor là nhiều render |
| Cần xử lý | needs_input, needs_auth, delivery_unknown, failed; lỗi cuối, bước xử lý tiếp và quyền cần có |
| Kết quả | currentVideo và lịch sử attempts; phân biệt đang phục vụ, stale, superseded, staging_ready, ready; mở preview/YouTube khi được phép |
| Hệ thống | Worker heartbeat/version, admission, release policy, queue lag, staging dung lượng/retention, quota đã biết, channel binding và tình trạng credential |

Mặc định chỉ hiện site được cấp quyền; đổi bộ lọc không mở rộng quyền. Thanh environment/site/scope luôn hiện để tránh thao tác nhầm. Chế độ tổng hợp nhiều site nếu được phép vẫn bắt chọn một identity cụ thể trước mutation; pilot không bulk retry/regenerate.

Tạo video lần đầu: từ hàng đợi mở bộ chọn tour được cấp quyền, chọn locale/scope và effective variant. Backend dùng cùng canonicalizer/change detector để chốt snapshot/desired nguyên tử; nếu đã có intent cùng nội dung thì trả record hiện có. Không đòi phải có video/job cũ, không nhận JSON chương trình tự nhập để vượt nguồn tour. Xác nhận tạo lần đầu cũng nêu rõ published có thể tự upload/release theo policy khi worker bật.

Phím: ↑/↓ hoặc j/k chọn dòng; Enter chi tiết; Tab chuyển panel; Esc quay lại/hủy hộp thoại; / tìm; f lọc; ? trợ giúp; q thoát màn hình/TUI. Trong ô nhập, ký tự không kích hoạt shortcut. Ctrl+C thoát TUI an toàn; xác nhận nếu còn lệnh chưa biết kết quả, không tự gửi lại hoặc dừng worker.

Terminal nhỏ hơn 100×28 chuyển danh sách một cột, chi tiết thành trang riêng, vẫn xem/lọc/thao tác được; không cắt identity hoặc cảnh báo quyền. Cập nhật dữ liệu giữ dòng chọn theo identity/attemptId, không theo số thứ tự khi queue thay đổi.

## 3. Chi tiết một job

```text
Nhat Ban 6N5D | WingsGo / vi / published / variant:v17
Desired gen: 12 | Attempt: a-83 / gen 12 | Serving: old video STALE
Stage: rendering | Started: 13:20 ICT | Elapsed: 00:18

[Tong quan] [Noi dung] [Tien trinh] [Log] [Video/YouTube] [Lich su]

Nguon: tour + featured variant v17 | sourceHash: 8b2... | manifest: c41...
Ly do: itineraryDayOverrides ngay 3 doi phuong tien
Render: 420 / 2160 frames | ETA: dang tinh | CPU/RAM: neu co telemetry
YouTube: chua upload | Snapshot: immutable | Lease: healthy

[v Preview] [r Retry] [g Tao lai] [c Huy attempt] [b Quay lai]
```

- **Tổng quan:** tour/variant nguồn, lý do enqueue, desired/attempt generation, selected variant của trang, worker owner và lease health; không lộ lease token.
- **Nội dung:** chương trình hiệu lực đã snapshot, chặng/phương tiện/điều kiện/ảnh và nguồn trích; diff trường liên quan so với video hiện hành, chỉ dữ liệu người vận hành được đọc.
- **Tiến trình:** stage, frame đã render/tổng frame nếu renderer báo; upload bytes/tổng bytes nếu biết. Processing YouTube hiển thị trạng thái + lần kiểm/nextPollAt, không dựng phần trăm giả. ETA chỉ khi có đủ phép đo, không trộn các stage thành phần trăm tổng không có cơ sở.
- **Log:** theo attempt, thời gian/timezone, severity, mã lỗi và bước retry; lọc/tạm dừng cuộn, tải phần cũ theo cursor, không nạp cả log vào RAM. Redact token/session URI/private asset URL; chuỗi lỗi phải loại terminal control/escape sequences trước hiển thị.
- **Video/YouTube:** preview staging, checksum/size/duration, channel/videoId được phép xem, privacy/processing/embeddable, receipt, current/stale và cache revalidation. Channel/quota không xác định phải ghi unknown cùng lần cập nhật, không bịa số provider còn lại.
- **Lịch sử:** ai/commandId/lý do, source/manifest version, retry/regenerate/cancel, kết quả attach và supersede; xem attempt cũ không biến nó thành current.

Preview là mở staging được bảo vệ hoặc YouTube qua trình duyệt sau phím v; terminal không phát video inline. Máy remote có thể cấp URL preview ngắn hạn đúng quyền, không in URL có chữ ký ra log/export. Không có preview khả dụng thì hiện lý do/retention, không tự render lại. Mở YouTube không đổi privacy để ép xem được.

## 4. Hành động, điều kiện và hiệu ứng

| Hành động | Điều kiện | Hiệu ứng |
|---|---|---|
| Bật xử lý | Worker online, quyền operate, cấu hình hợp lệ | Cho phép claim công việc eligible; không tự cấp quyền release |
| Tạm dừng xử lý | Quyền operate | Chặn claim mới; attempt hiện tại hoàn tất tới checkpoint an toàn rồi nhường lane. Monitor và privacy recovery tiếp tục |
| Retry | Job có lỗi retryable, generation còn hiệu lực, quyền operate | Tiếp tục từ checkpoint bền vững; upload fail còn MP4 thì không render lại |
| Tạo lần đầu | Tour được phép đọc, snapshot hợp lệ, quyền operate | Bảo đảm desired/intent tồn tại từ nguồn hiện hành; không nhân đôi job đã có |
| Tạo lại | Quyền operate, chọn identity/lý do, desired hiện hành hợp lệ | Backend tăng generation và tạo attempt theo snapshot hiện hành; giữ video đang phục vụ nếu còn khớp nội dung |
| Hủy attempt | Attempt chưa terminal, quyền operate | Gửi cancellation request; chỉ hiện cancelled sau worker ACK/cleanup. Không xóa tour/currentVideo hoặc xóa YouTube |
| Đối soát | delivery_unknown hoặc sai lệch có receipt | Kiểm session/remote ownership/status và publication intent; không insert mới mù |
| Preview/mở kết quả | Quyền đọc đúng scope/assets | Chỉ xem; không enqueue/upload/release |
| Xem kết nối/chẩn đoán | Quyền tương ứng | Channel ID, policy, needs_auth và hướng dẫn kết nối an toàn; không hiện token |

Retry không phải force regenerate. Attempt superseded không được retry để attach nội dung cũ: dẫn sang desired hiện hành. needs_input hiển thị nguồn cần sửa; không có nút “bỏ validate”. needs_auth yêu cầu kết nối lại đúng channel rồi retry. delivery_unknown chỉ đối soát; hết hạn vẫn chưa rõ thì giữ cần xử lý, không cho retry insert thông thường.

Hủy phải lưu quyết định dừng tự retry của generation đó, tránh worker lập tức tạo attempt thay thế. Nội dung nguồn đổi tạo generation mới theo policy bình thường; tạo lại thủ công cũng được nhưng có lý do và kiểm generation. Hủy không thu hồi API call đã gửi: worker vẫn ghi receipt/đối soát và xử lý remote theo ownership/policy, không attach kết quả bị hủy.

Tạo lại/hủy hiển thị hộp xác nhận gồm environment/site/tour/locale/scope/variant, generation và tác động; bắt nhập lý do. Backend kiểm lại expected generation, quyền và trạng thái tại thời điểm nhận lệnh; nếu stale thì trả conflict và yêu cầu đọc lại. Double key/network retry dùng commandId, không tạo hai attempts.

Nút bị khóa phải có lý do cụ thể: thiếu quyền, chưa có policy, worker offline, snapshot thiếu, attempt lỗi thời. Không cung cấp “publish ngay”, sửa visibility tùy ý hay xóa remote trong pilot. Worker tự release theo policy đã cấu hình sau checks; thiếu policy hiển thị release_pending/blocked reason, không bắt editor duyệt từng video.

**Pause khác stop:** pause là admission control, không cắt ngang external call. Nếu đang upload/processing/release thì tác vụ đã nhận có thể tiếp tục tới checkpoint; TUI phải báo rõ. Dừng service thuộc supervisor vận hành, không nút kill trực tiếp từ TUI. Mất heartbeat chỉ báo OFFLINE/UNKNOWN, không tự giành lease hoặc coi subprocess đã chết. Tắt admission không tắt privacy reconciliation cần thu hồi video lỗi thời.

## 5. Ranh giới kỹ thuật và bảo mật

```text
TUI / CLI
   -> Worker controller: read models + authenticated commands
      -> durable command receipt / desired state / attempts
      -> worker render lane + delivery monitor
```

Không thêm một dịch vụ web dashboard. Worker controller đã có trong ARCHITECTURE là nơi thực thi quyền; TUI/CLI dùng chung use cases và read model. Controller dùng queue A hoặc outbox B sau khi chốt, UI không phụ thuộc tên collection/SQL hoặc quyền DB trực tiếp. Transport local/remote phải được chốt cùng triển khai; remote đi qua API nội bộ có xác thực/TLS, không mở DB hoặc endpoint thao tác công khai chỉ để chạy TUI.

Contract đề xuất, chưa phải route/command hiện hữu:

- Read: list identities/attempts với filter + cursor; job detail; bounded logs; lane/worker health; connection/policy summary; authorized preview.
- Command: resume/pause admission; ensure desired lần đầu; retry; regenerate; cancel; reconcile. Input gồm commandId, identity, expectedGeneration (hoặc expected absent khi chưa có), attemptId khi có và reason. Actor/quyền xác định từ credential server-side, không tin actorId client.
- Reply: accepted + receiptId hoặc conflict/forbidden/unavailable; accepted không đồng nghĩa completed. Read model chứa lastUpdatedAt, stage progress và blockedReason, không chứa secrets.
- Disconnect: giữ dữ liệu cuối với nhãn STALE, khóa mutation tới khi reconnect và refresh. Lệnh mất response phải hỏi receipt theo commandId; không gửi commandId mới. TUI reconnect không tự đổi lane state.
- Backend enforce site/locale/scope trên từng read/command; capability view/operate/configure được ánh xạ vào quyền dự án khi implementation, không tự tạo bộ role thay thế Payload. Không dùng CRON_SECRET/super-admin chung cho TUI.

TUI chỉ xem tình trạng cấu hình. OAuth/channel/visibility/budgets do người có quyền configure thiết lập qua cơ chế vận hành đã xác thực; không nhập refresh token vào ô terminal hoặc lưu bằng history. Luồng OAuth dùng browser trên máy người vận hành, không yêu cầu paste token vào log/job. Chưa chốt transport hoặc thư viện TUI ở giai đoạn tài liệu; không thêm dependency chỉ để làm wireframe.

## 6. Cách khởi chạy dự kiến và nghiệm thu

Tên lệnh là contract minh họa, **chưa cài đặt**:

```text
wings-video worker run --profile staging
wings-video tui --profile staging --site wingsgo
```

Worker run dùng cấu hình admission bền vững; khởi động không tự bật lane bị pause hoặc tự cấp quyền public. TUI hỗ trợ tiếp tục phiên xem khi reconnect; bộ lọc có thể lưu local nhưng không lưu token/preview URL. Không bắt phải mở TUI để worker tiếp tục xử lý.

Gate khi implementation: chạy thật trong PowerShell/Windows Terminal và terminal SSH/Linux; dùng bàn phím ở màn hình nhỏ; chứng minh mở/đóng TUI không tạo job/dừng worker; pause/online/offline không tạo render chồng lấn; retry upload không render lại; regenerate không làm mất current hợp lệ; stale generation/double key/mất response không tạo duplicate command; không lộ draft/cross-site/secrets; dữ liệu lỗi không inject terminal escape; quota/processing unknown không có tiến độ giả. Chưa chạy các gate này trong lượt thiết kế.
