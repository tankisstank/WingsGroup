# Dọn VPS production an toàn

Dùng sau [quy trình deploy](oracle-vps-arm64-deployment.md), hoặc khi người dùng
ủy quyền dọn riêng. Không chạy lại deploy/migration để dọn ổ đĩa.

## 1. Kiểm kê và đóng phạm vi

Lưu UTC timestamp, `df -B1 /`, `df -i /`, `docker system df -v`, container IDs,
commands, trạng thái/restarts/start time, mounts, image IDs và volume labels.
Không dump env, credentials, token hoặc nguyên log có dữ liệu khách hàng.

Đọc current/previous, APP_IMAGE_ID, OPS_IMAGE_ID, PREVIOUS_RELEASE và
PREVIOUS_IMAGE_ID của mọi release, cùng compose và mọi container kể cả stopped.
Áp dụng [retention image đã duyệt](production-image-retention.md): đúng hai bộ app/ops
hot chỉ định (current + previous, `hotReleaseCount: 2`) + mọi container reference
+ image hạ tầng luôn được giữ. Mọi record bị đẩy ra vẫn là exception được bảo vệ
cho tới khi có cold archive/restore proof và allowlist cho phép gỡ, không tự xóa.
Legacy hot3 chỉ để đọc tương thích/chuyển tiếp; parent cài wrapper mới trước khi
ghi manifest hot2 atomic dưới deploy.lock (runbook retention mục 8).

Nếu chưa có manifest hợp lệ, giữ quy tắc bảo thủ cũ: bảo vệ mọi image được metadata
tham chiếu và đi hết chuỗi rollback current/previous. Không tự giảm tập bảo vệ.
Khi manifest đã qua archive/review gate, ref của release cold là lịch sử, chỉ phục
hồi từ archive trước khi activate; không mở rộng hot vô hạn theo PREVIOUS_RELEASE.
Giữ metadata gốc, không sửa/xóa ID để che ref thiếu. Ref unknown/missing chưa phân
loại hoặc manifest transaction dở thì dừng. Đọc toàn bộ metadata để phát hiện sai
lệch, không chỉ current/previous; các image đã thiếu từ trước phải ghi riêng.

**Không xóa:** DB/Redis volumes, media gốc/derivatives, shared env, encrypted
backup/key, compose/IDs/release scripts, audit evidence, tunnel/proxy, builder đang
hoạt động, current/previous hoặc image rollback hot. Image cold chỉ được evict sau archive/restore proof và review theo manifest. Không coi
volume không attach, file cũ hoặc container tên ngẫu nhiên là rác.

Tạo allowlist cụ thể (absolute path hoặc full Docker ID), lý do, kích thước,
điều kiện kiểm tra trước xóa và danh sách bảo vệ. Lưu plan trước mutation.
Không dùng glob rộng hoặc `find ... -mtime ... -delete`.

## 2. Container chẩn đoán hoặc job cũ

Mỗi container phải kiểm:

1. Image/revision, command, bind mounts và nguồn script đúng release.
   Kiểm `HostConfig.AutoRemove`: container tạo bằng `--rm` sẽ tự biến mất sau
   khi exit và có thể xóa anonymous volumes. Chưa rõ volume ownership thì giữ lại.
2. Đọc script, xác định chỉ đọc hay có mutation/job lặp/timer/background worker.
3. Log đã che secrets, tiến trình thực (`docker top`), CPU/RAM, quan sát lặp lại.
   Nếu có ghi dữ liệu: xác minh kết quả giao dịch bằng query chỉ đọc và kiểm tra
   transaction/session PostgreSQL, không chỉ dựa dòng log cuối hoặc CPU bằng 0.
4. Chỉ dừng khi đã chứng minh one-shot hoàn tất và không còn công việc; container
   giữ Node/Redis connection sau khi script xong không được coi là service cần giữ.
   Trạng thái chưa rõ thì để lại và ghi lý do; không gửi kill để thử xem có sao không.
5. Lưu metadata/log cần thiết trước xóa, không lưu secret. Recheck ID và command
   ngay trước `docker kill --signal SIGTERM FULL_ID`, rồi chờ/inspect có hạn.
   Không dùng `docker stop` vì có fallback SIGKILL. Nếu chưa exit thì điều tra
   signal forwarding tới tiến trình con đã xác minh; không dùng SIGKILL.
6. Chỉ `docker rm FULL_ID` khi đã exited và đã lưu bằng chứng. Không dùng `-v`.
   Với AutoRemove, lưu log/metadata trước signal, thu Docker events kill/die/destroy
   và exit code sau đó; `inspect` báo không tồn tại phải khớp events của đúng ID,
   không được coi missing container là bằng chứng thành công tự thân.
   Không xóa image/volume liên quan nếu còn retention hoặc mục đích chưa rõ.

Không tắt job ongoing, kể cả đã chạy nhiều ngày. Không gửi lại script mutation để
kiểm tra hoặc làm nó tự kết thúc.

## 3. Cache, image và file build

### Cache build

Chọn đúng builder bằng `docker buildx ls`; lưu `docker buildx du --verbose` cho
builder đó. Không có build đang chạy, chỉ chọn record Reclaimable=true. Dùng
`docker buildx --builder NAME prune --filter 'id=EXACT_ID' --force` cho từng ID đã
kiểm; đọc lại output/exit code, không coi thông báo reclaimed là dữ liệu ứng dụng.
Cache shared với image có thể chỉ mất metadata, số byte cộng tay không phải dung
lượng thực thu hồi. Đo lại `df` sau từng nhóm. Không prune builder đang chạy job.
Giữ exclusive `shared/deploy.lock` cùng deploy workflow trong suốt mutation;
kiểm `docker buildx --builder NAME history ls --format json` trước prune và mỗi
nhóm, dừng nếu có build chưa completed. Kiểm cả build ngoài quy trình; lock chỉ
có tác dụng khi các bên cùng tuân thủ. Lưu history trước/sau để phát hiện overlap.

### Images

Chỉ `docker image rm FULL_SHA256_ID` cho image allowlist không container/hot
rollback nào dùng; image có ref lịch sử cold phải có archive được xác minh và
manifest boundary/review trước khi evict. Không `--force`; nếu Docker từ chối thì đọc nguyên nhân và giữ
lại. Ghi intent fsync trước lệnh và receipt sau lệnh; giữ deploy.lock từ manifest
publication đến verification. Image nhiều tag cần xử lý từng tag đã ghi nhận rồi kiểm lại ID, không gỡ tag
service hoặc rollback. Không dùng `docker image prune -a`. Phiên ngắt phải reconcile tags/IDs/receipts
và archive proof trước khi tiếp tục, không coi ID missing là đã thành công.
Không chạy script release lịch sử trực tiếp qua boundary; activation dùng wrapper
`shared/with-retained-release.py` với mọi rollback target được khai báo.

### File

Chỉ xóa exact archive đã đối chiếu image load/checksum, hoặc extraction tạm đã
chứng minh không phải bind mount và không cần tái tạo release/rollback. Có bản
source/archive bảo quản cần thiết, image runtime/operations inspect được.

Trên Linux: xác minh resolved path dưới đúng release root, không phải symlink;
không đi theo symlink con, không vượt filesystem/mount. File tên giống backup
vẫn phải phân loại, không suy từ extension. Giữ release folder và audit metadata.
Trên Windows: kiểm resolved absolute path rồi dùng native PowerShell
`Remove-Item -LiteralPath` trong cùng shell; không nối đường dẫn vào shell khác.

**Cấm:** `docker system prune -af --volumes`, `docker volume prune`, global prune,
xóa `/var/lib/docker` thủ công, truncate app log khi chưa lưu bằng chứng, và xóa
media/backup để đạt chỉ tiêu dung lượng.

## 4. Kiểm chứng sau dọn

- So current/previous, immutable app/ops IDs, container ID/start/restarts và mounts
  với trước dọn; app/DB/Redis/proxy không được restart ngoài phạm vi được duyệt.
- Kiểm readiness JSON đầy đủ; DB/Redis khỏe; đọc log mới có timestamp sau dọn.
- Media: số file và checksum mẫu xác định trước phải giữ nguyên; checksum mẫu
  không thay thế full integrity audit, ghi rõ giới hạn.
- agent-browser mở public đúng tenant, ảnh decode, CTA và trang CMS native đã đăng
  nhập; lưu screenshot/console mới. Không dùng HTTP 200 làm nghiệm thu duy nhất.
- `df -B1`, Docker usage trước/sau; báo dung lượng thực tăng, không cộng image size
  vì shared layers. Ghi số container/image/cache/path đã xóa và phần giữ lại.

Nếu tracking/US thay đổi thì sync Plane theo skill, không đóng story hiệu năng
chỉ vì dọn được ổ đĩa. Thiếu bằng chứng thì báo rõ chưa kiểm, không ghi đạt.

Tham khảo: https://docs.docker.com/engine/manage-resources/pruning/
