# Lưu giữ image production WingsTravel

Ngày: 05/11/2026. Tài liệu đồng hành cho runbook deploy Oracle ARM64 và cleanup.
Chính sách được người dùng phê duyệt ngày 05/11/2026; kết quả từng lần chạy phải có proof riêng.
Phạm vi: image app/operations và cache build; không deploy, restart, migration,
xóa media, dữ liệu, volume hoặc thư mục release.

## 1. Ba cặp hot và ranh giới rollback hữu hạn

- Giữ current + previous + một release thứ ba để phục hồi mã; chỉ gọi là rollback tương thích sau rehearsal DB. Release mới phải có cặp app/ops cùng full source SHA, đúng Linux ARM64 và immutable IDs.
  Không ghép app của release này với ops của release khác.
- Mốc dự kiến theo PLAN: `release-us094-8054e258`, `release-2265e13`,
  `release-931b7ea` (app ID đã sửa theo hồ sơ kiểm chứng). Luôn đọc lại exact IDs. Riêng app931-fixed cũ không có OCI revision; lưu ngoại lệ provenance lịch sử, không suy SHA hoặc tuyên bố tương thích hiện tại.
- Luôn giữ mọi image mà **bất kỳ container nào** tham chiếu, kể cả stopped,
  diagnostic và job; giữ mọi image hạ tầng bất kể chính sách ba cặp. Các ngoại lệ
  này được ghi rõ và có thể làm tổng image vượt ba cặp.
- `shared/image-retention.json` là manifest mới xác định ranh giới rollback:
  ba cặp hot được hỗ trợ cục bộ; cold cần quy trình khôi phục riêng. Thiếu hoặc
  mâu thuẫn manifest/proof thì giữ nguyên tài nguyên và dừng xóa.
- Giữ nguyên `APP_IMAGE_ID`, `OPS_IMAGE_ID`, `PREVIOUS_IMAGE_ID`,
  `PREVIOUS_RELEASE`, compose và metadata gốc. Chúng là lịch sử bất biến; không sửa
  để che tham chiếu thiếu, không diễn giải chuỗi `PREVIOUS_RELEASE` thành cam kết
  giữ vô hạn image cục bộ hoặc tự lần mãi qua cold để mở rộng tập bảo vệ.
- Kiểm kê toàn bộ tham chiếu lịch sử đã biết. Mọi ref thiếu phải có bản ghi riêng:
  release/file/field gốc, giá trị ref, trạng thái thiếu local/archive/provenance và
  lý do chưa chứng minh. Không bỏ qua ref lỗi hoặc gọi image đã thiếu trước đợt
  kiểm kê này là đã archive/khôi phục được. Ref chưa phân loại thì chặn xóa.

Khi được áp dụng, ranh giới trên thay quy tắc cũ “đi đến hết chuỗi rollback” và
“giữ image của mọi release” **chỉ đối với retention image** trong hai runbook.
Các bảo vệ dữ liệu, hạ tầng, container, metadata và gate phát hành vẫn bắt buộc.
Chỉ xóa image ngoài tập bảo vệ sau khi archive và review đạt; không xóa theo tuổi.

## 2. Archive cold ngoài VPS và bằng chứng khôi phục

1. Lập inventory theo full image ID, toàn bộ exact tags/aliases (kể cả `app-app`),
   release, app/ops pairing và full source SHA. Lưu OS/architecture/variant,
   OCI revision, config digest, RootFS DiffIDs và quan hệ layer; thiếu provenance
   phải ghi rõ, không tự gán SHA. Đối chiếu cả image không tag.
2. Dùng `docker save` với **exact tags đã kiểm**; image không tag dùng full ID.
   Chốt tag → ID trước và sau save, không dùng wildcard hoặc tag động. Stream qua
   gzip trực tiếp tới nơi lưu ngoài VPS có quyền truy cập hạn chế; không stage
   nguyên archive lên VPS. Không thêm env, secret, media hay DB; config image có thể chứa dữ liệu nhạy cảm cũ nên archive phải mã hóa và giới hạn ACL trước khi ghi.
3. Lưu SHA-256 của archive, kích thước, timestamp, inventory và metadata release
   gốc ở nơi hạn chế truy cập. Kiểm gzip/tar, đối chiếu mọi image config digest và
   digest nội dung từng layer, ánh xạ đầy đủ tới DiffIDs; chỉ listing tar chưa đủ.
4. Restore thử vào Docker biệt lập ngoài VPS. Kiểm trước để không ghi đè tag/ID
   hoặc tài nguyên sẵn có. Sau load, inspect từng exact ID, tags, source/platform
   và layers; chạy Node và kiểm package/import an toàn bằng entrypoint explicit ARM64 cô lập, network none, không
   production env/mounts. Nếu dùng giả lập phải ghi rõ, không coi là gate native
   ARM64. Chỉ dọn tài nguyên do phiên thử tạo sau khi lưu bằng chứng.
5. Lưu lệnh, exit code, log đã che dữ liệu nhạy cảm, thời gian, checksum và kết quả
   restore. Docker containerd dùng manifest/index digest làm image ID; classic
   image store dùng config digest. Khi khác backend, proof phải ánh xạ ID gốc
   qua OCI manifest đã kiểm hash tới config digest, rồi đối chiếu tags, platform
   và toàn bộ DiffIDs sau load; không ép hai loại digest bằng nhau. Proof phải
   phủ mọi ID trong allowlist. Chỉ khi đủ mới ghi
   `cold-verified`; lỗi hoặc chưa thử là `pending`/`failed`, tuyệt đối chưa xóa.

**Archive proof chứng minh thu hồi đúng image; không chứng minh code lịch sử
tương thích DB/config hiện tại.** Bootstrap cô lập cũng không thay rehearsal DB.
Giữ archive và proof đến khi có vòng đời backup độc lập được phê duyệt. Không tự
hết hạn theo số release, không tự xóa kho từ xa; xóa local image không cho phép
xóa archive. Ghi nơi lưu, người chịu trách nhiệm và cách truy cập phục hồi.

## 3. Khóa, manifest và giao dịch xóa

Giữ exclusive `flock -n` trên `/home/ubuntu/wings-travel/shared/deploy.lock`
trong suốt preflight → chốt manifest → xóa → kiểm chứng. Deploy, cleanup và
retention phải dùng cùng khóa; khóa bận thì dừng, không xóa lock file.

Preflight dưới khóa phải lấy inventory **mới**: current/previous, mọi container
và mounts, tags/IDs, metadata/hash, mẫu media, trạng thái service, dung lượng và
inode. Kiểm mọi builder liên quan bằng history mới và tiến trình build bên ngoài;
không build nào đang chạy. Kiểm lại history trước mỗi nhóm xóa và sau giao dịch.
Có overlap, metadata đổi hoặc trạng thái chưa rõ thì dừng, lập lại kế hoạch.

Manifest tối thiểu phải có revision, timestamp, snapshot/hash đầu vào, ranh giới
hot/cold, ba cặp hot với full SHA/IDs, ngoại lệ container/hạ tầng, toàn bộ ref thiếu,
inventory cold, vị trí archive, checksum/proof đã xác minh và transaction ID.
Không đánh dấu `cold-verified` chỉ vì upload hoặc save thành công.

- Lưu plan và allowlist **theo từng full ID**, kèm exact tags → ID, lý do,
  tập bảo vệ, proof và điều kiện dừng. Review Codex độc lập trước xóa; mọi finding
  P1/P2/P3 phải được xử lý, lưu biên bản. Không lấy bản nháp này làm proof review.
- Ghi receipt bền vững cho transaction: intent trước mutation, kết quả sau từng
  lệnh, full ID/tag, thời gian, exit code và lỗi. Flush/fsync receipt tại từng mốc;
  không đợi cuối phiên mới ghi. Ghi manifest tạm trên cùng filesystem, fsync file,
  atomic rename và fsync thư mục cha. Chốt manifest gắn SHA proof trước xóa;
  trạng thái xóa được cập nhật bằng revision nguyên tử tiếp theo.
- Trước **mỗi** lệnh, đối chiếu lại ID/tag, không consumer trong mọi container,
  không hạ tầng/hot và proof còn hợp lệ. Gỡ từng exact tag đã duyệt bằng
  `docker image rm EXACT_TAG`, mỗi lệnh một tag. Kiểm lại ID sau mỗi lần gỡ;
  khi cần xóa ID không tag, chỉ `docker image rm FULL_SHA256_ID` đã duyệt.
  Docker có thể vẫn giữ record không tag sau khi gỡ alias cuối dù stdout báo
  Deleted. Luôn kiểm `image ls -a` cùng inspect; chỉ cho phép bước tiếp theo
  xóa exact ID ứng viên đã archive, không consumer. Không coi stdout hoặc
  danh sách mặc định không có `-a` là chứng minh ID đã biến mất.
  Tag mới, ID lệch hoặc Docker từ chối thì dừng; không nới allowlist để đi tiếp.
- Không force xóa image; không global prune, `image prune -a`, volume prune,
  `system prune`, xóa thủ công `/var/lib/docker` hoặc xóa dữ liệu để đạt chỉ tiêu.

**Phiên bị ngắt:** nhận lại cùng khóa, đọc manifest revision và receipt rồi so với
Docker thực tế, archive checksum/proof, tags và consumers hiện tại. Intent không
có kết quả là trạng thái chưa rõ, không tự chạy lại. Phân biệt tag đã gỡ với ID
đã mất, ghi reconciliation bằng transaction/revision mới và lập allowlist còn lại.
Không suy “đã xóa thành công” chỉ từ ID missing. Sai lệch phải được giải thích;
chỉ tiếp tục khi tất cả guard được kiểm lại hoặc phục hồi có mục tiêu từ archive.

Sau xóa: so hot app/ops IDs, current/previous, containers/start/restarts/mounts,
metadata và mẫu media với snapshot; kiểm readiness đầy đủ, log mới, public/CMS
và ảnh thực theo runbook. Đo `df`/inode và Docker usage thực, không cộng image size
vì layer dùng chung. Lưu số đã xóa/giữ, lỗi và giới hạn kiểm chứng.

## 4. Khôi phục cold có kiểm soát

Xác minh quyền truy cập, SHA-256 và inventory archive trước load. Kiểm dung lượng,
tag collision, exact IDs và ARM64; giữ cùng deploy lock khi thao tác VPS. Load
image không phải cutover. Không chạy trực tiếp script release cũ: dùng quy trình
khôi phục được review với paths/env/compose hiện tại và cặp app/ops cùng source.

Revalidate code lịch sử trên DB clone đại diện schema/dữ liệu hiện tại, migrations
additive, tenant/locale, config, cache và nghiệp vụ; chạy native runtime/performance
và rollback gate. Chỉ sau bằng chứng mới được đưa cặp cold vào hot và dùng cho
rollback theo phê duyệt triển khai. Không restore live DB để quay code, không chạy
down migration mù, không làm mất lead mới. Không qua gate thì báo không tương thích,
giữ archive và chọn forward fix hoặc phương án được review riêng.

## 5. Gate dung lượng bắt buộc cho từng release

Không cần scheduler mới. Mỗi release phải thực hiện gate thủ công có biên bản,
lệnh, timestamp, exit code và người chịu trách nhiệm trong workflow deploy.

- **Trước build:** đo `df -B1`, inode, Docker usage; dự toán peak gồm ba cặp hot,
  các ngoại lệ, cặp app/ops WIP mới, upload/load, giải nén, build layers/cache và
  backup/restore đồng thời. Tính phần dung lượng tăng thêm có thể cùng tồn tại;
  không giả định xóa previous trước cutover hoặc layer sẽ luôn được chia sẻ.
  Dung lượng còn lại **sau peak dự toán** phải ≥ `max(5 GiB, 10% filesystem)`.
  Không đủ thì dừng, dọn theo allowlist hoặc build ngoài VPS theo runbook.
- **Ngưỡng vận hành:** dùng ≥80% cảnh báo và xử lý trước release; dùng ≥90% dừng
  build/deploy/cleanup không an toàn, chỉ xử lý giải phóng có kiểm soát. Dưới 90%
  vẫn phải đạt dự phòng sau peak; không coi ngưỡng phần trăm thay cho dự toán.
- **Sau validation thành công:** vẫn giữ shared lock, chốt current/previous và
  cặp thứ ba, ghi riêng bằng chứng tương thích, archive/verify rồi loại cặp cũ dư để duy trì hot3.
  WIP phải có owner, release/transaction ID và trạng thái; chỉ giữ khi có công
  việc đang được theo dõi, không để WIP vô chủ tích lũy. WIP thất bại cần chốt
  trạng thái và xử lý theo cùng allowlist, không tự biến thành hot thứ tư.
- **Cache:** ngân sách mặc định tối đa 2 GiB trên VPS, có thể cấu hình nhưng phải
  ghi giá trị, owner và dự toán peak. Chọn builder cụ thể; kiểm usage/history mới,
  không active build, chỉ record thuộc owner và reclaimable đã duyệt. Dọn từng
  cache ID theo runbook, không prune bừa mọi builder/cache. Nếu cache không thể
  về ngân sách an toàn thì dừng gate, ghi nguyên nhân và kế hoạch xử lý.
- Lưu dung lượng sau validation/retention, hot3 + WIP/ngoại lệ, cache thực và
  revision manifest. Chưa archive/reconcile/kiểm chứng xong thì gate còn mở;
  không ghi release hoàn tất về mặt retention.

## 6. Hồ sơ nghiệm thu

Một đợt retention phải có inventory trước/sau, allowlist/review, archive checksum
và restore proof theo ID, danh sách ref thiếu, manifest revisions, receipt fsynced,
reconciliation nếu có, history builder mới, kiểm service/media và dung lượng thực.
Tách rõ: đã làm / đã kiểm / chưa kiểm / còn lỗi / khác yêu cầu. Tài liệu chính sách không thay thế kết quả đo và proof cụ thể của mỗi lần chạy.

## 7. Entry point có kiểm tra ranh giới

Dùng `deploy/oracle/with-retained-release.py`, cài bản đã review tại
`shared/with-retained-release.py`. Wrapper lấy cùng deploy lock, từ chối manifest
đang dở, target cold/unknown, image thiếu/sai platform hoặc metadata ID lệch.

```bash
python3 shared/with-retained-release.py \
  --release RELEASE_NAME --rollback-target PREVIOUS_NAME \
  -- REVIEWED_COMMAND ARGUMENTS
```

Khai báo mọi rollback target mà command có thể activate. Không gọi script lịch sử
đọc tiếp PREVIOUS_RELEASE vượt boundary hoặc tự pull/build image thiếu. Command
đã review phải dùng immutable IDs, `--pull never`/`--pull=never` và không build.
Wrapper kiểm target đã khai báo, không sandbox được command tùy ý của root.
Không lồng command tự lấy deploy.lock lần hai; lock đã truyền cho child trong
suốt workflow. Gọi wrapper không có command chỉ là kiểm tra tại thời điểm chạy,
không bảo vệ mutation ở một lệnh độc lập phía sau.

Release mới: trước activation, đăng ký duy nhất `wipRelease` trong manifest với
name, appImageId, opsImageId, status=validated, owner và proofSha256 đã review.
Dùng `--allow-validated-wip --release NEW_NAME`; rollback-target vẫn phải hot.
Sau thành công giữ new current + old current + previous phù hợp; archive/retire
release rơi ngoài hot3 rồi cập nhật manifest atomic. Không đưa WIP chưa có proof
vào hot để vượt guard. Không tự chọn theo thời gian/tag mới nhất.

Hồ sơ đợt đầu: `vps-image-retention-20261105/` ở repo. Archive AES-256-GCM trong
`backups/retired-images.tar.gz.aesgcm`, key riêng `archive-key.bin`; proof và
quy trình phục hồi cụ thể nằm trong hồ sơ đợt đó. Đây là bản ngoài VPS, không phải
registry hay dịch vụ backup độc lập; bảo quản key và archive, không commit chúng.
