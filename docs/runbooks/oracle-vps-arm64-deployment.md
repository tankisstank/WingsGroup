# Deploy production Oracle Cloud ARM64

Chuẩn bắt buộc cho WingsTravel; cập nhật ngày 01/12/2026. Runtime là Linux
ARM64/aarch64, Alpine musl, PostgreSQL và Redis. Windows x64 chỉ là máy chuẩn bị.
Không đổi schema, dependency, CDN hoặc nội dung CMS ngoài phạm vi release đã duyệt.

Tài liệu đi kèm:

- [Gate hiệu năng](production-performance-gate.md).
- [Dọn VPS an toàn](production-vps-cleanup.md).
- [Retention image: 2 bộ release và archive ngoài VPS](production-image-retention.md).
- [Media, cache và byte ranges](us086-ac6-media-operations.md).

## Điều kiện GO

Mỗi release phải lưu bằng chứng có thời gian, lệnh, exit code và kết quả thực:

| Gate | Bằng chứng bắt buộc |
|---|---|
| Nguồn mã | Full SHA, diff, clean candidate, kế thừa source đang production |
| Build | Lockfile cố định, dependencies riêng, webpack build và postbuild exit 0 |
| Package | Archive đầy đủ dependencies/static, không chứa secrets hoặc media |
| ARM64 | App/operations đúng architecture, revision; Sharp chạy thực trong image |
| Dữ liệu | Backup mã hóa, restore thử; migration và content rehearsal khi có thay đổi |
| Preview | Đúng tenant/locale, CMS edit, CTA và dữ liệu đúng; không có lỗi mới |
| Hiệu năng | Baseline và candidate cùng điều kiện, không có regression chưa xử lý |
| Review | Codex độc lập, tất cả P1/P2/P3 đã giải quyết và lưu biên bản |
| Rollback | Release + image cũ còn dùng được; rollback được kiểm chứng |
| Retention | Manifest `hotReleaseCount: 2` (current + previous) + ngoại lệ/WIP, archive/restore proof và dung lượng sau dọn |

Thiếu gate thì chưa cutover. HTTP 200, dung lượng zip hoặc agent báo done không
thay thế kiểm chứng. Không ghi Full/Đã bàn giao khi còn gate chưa qua.

## Bước 1 — Chốt nguồn và baseline production

1. Ghi `readlink -e current`, `readlink -e previous`, image ID, start time/restarts
   của `wingstravel-app-1`, app/ops image IDs và full source SHA của current.
   Đọc `RELEASE_SHA` hoặc `release-sha.txt`; đối chiếu OCI revision nếu có.
   Nếu provenance mâu thuẫn hoặc thiếu, xác minh trước khi làm tiếp.
2. Tạo worktree candidate mới từ commit đã chọn, giữ nguyên thay đổi chưa commit
   của phiên khác. Source candidate phải chứa source production: chạy
   `git merge-base --is-ancestor PROD_SHA HEAD`, kiểm tra exit 0. Trường hợp đã
   cherry-pick/rebase cần đối chiếu từng diff và có review chứng minh đủ các bản
   sửa đã phát hành; không coi branch chính luôn mới nhất. Revert phải được duyệt.
3. Lưu diff theo US, SHA lockfile, Node/pnpm theo manifest và Dockerfiles của chính
   candidate. Không lấy `.next`, `node_modules` hoặc operations image của release khác.
4. Thu baseline public và baseline ARM64 tương đương theo tài liệu hiệu năng,
   trước bất kỳ thay đổi dữ liệu/config nào; lưu mẫu nội dung cần giữ.
5. Kiểm tra `df -B1 /`, `df -i /`, Docker disk usage, RAM và tải máy. Sau khi tính
   đủ upload + giải nén + build layers + backup/restore, phải còn dự phòng ít nhất
   **max(5 GiB, 10% filesystem)**. Đây là chính sách dự phòng của dự án, không phải
   ước lượng peak build. Thiếu chỗ: dọn có kiểm soát hoặc build ARM64 ở máy phù hợp
   rồi chuyển image; không tiếp tục build khi đĩa gần đầy.

Trước build hoặc mutation trên VPS, giữ exclusive lock
`/home/ubuntu/wings-travel/shared/deploy.lock` bằng `flock -n` cho toàn bộ phiên
build → cutover → kiểm chứng → cleanup. Mọi deploy/cleanup phải dùng cùng lock;
không chỉ khóa riêng lúc đổi symlink. Nếu lock đang bận hoặc có build ngoài quy
trình đang chạy thì dừng. Không xóa lock file để vượt qua phiên đang giữ khóa.

Trước build đọc `shared/image-retention.json`; manifest thiếu/dở/mâu thuẫn thì
reconcile theo runbook retention. Giữ hai bộ app/ops được chỉ định (current + previous), mọi image có
container tham chiếu và hạ tầng. Không giữ vô hạn image chỉ vì còn metadata cũ.
Dùng >=80% là cảnh báo; >=90% dừng build/deploy, giải phóng có kiểm soát trước.
Tính peak của WIP + hot2 + mọi ngoại lệ chưa đủ cold proof + cache/backup; vẫn phải đạt dự phòng nêu trên.
Legacy hot3 chỉ được đọc để tương thích/chuyển tiếp; cài wrapper mới trước khi
parent đổi manifest atomic dưới cùng deploy lock theo runbook retention mục 8.

Mốc đối chiếu 04/11/2026: production source `8054e258fb9dd622d262c342253457770ee5a864`,
release `release-us094-8054e258`; chỉ là lịch sử, luôn đọc lại VPS trước release mới.

## Bước 2 — Build sạch trên Windows

Candidate cần `app/node_modules` vật lý riêng. Kiểm tra:

```powershell
Get-Item app/node_modules | Select-Object FullName, LinkType, Target
```

Nếu root này là junction/symlink tới repo khác: dừng; tạo dependencies riêng bằng
`pnpm install --frozen-lockfile` trong `app/`. Các symlink nội bộ pnpm là bình thường.
Không xóa junction bằng lệnh recursive hoặc đụng vào cây dependencies của phiên khác.
Chỉ dọn output cũ thuộc candidate sau khi xác minh absolute path.

Tại `app/`, dùng phiên bản Node/pnpm được repo quy định và build env đã đối chiếu
production (đặc biệt các biến `NEXT_PUBLIC_*`, tenant URL). Không nhúng production
credentials vào source, log hoặc Docker build args:

```powershell
pnpm install --frozen-lockfile
if ($LASTEXITCODE -ne 0) { throw 'Install failed' }
pnpm exec next build --webpack
if ($LASTEXITCODE -ne 0) { throw 'Build failed' }
pnpm run postbuild
if ($LASTEXITCODE -ne 0) { throw 'Postbuild failed' }
```

`pnpm exec next build` không tự chạy lifecycle postbuild; bước explicit trên là
bắt buộc. Không đổi sang Turbopack trong production path này khi chưa kiểm chứng
lại standalone/packaging. Chạy tests tập trung, typecheck, ESLint file thay đổi và
regression liên quan theo gate repo; lưu lệnh/exit code, không bỏ qua lỗi có sẵn.

## Bước 3 — Đóng gói và kiểm archive

Từ root **candidate**:

```powershell
powershell -ExecutionPolicy Bypass -File deploy/oracle/package-release.ps1
if ($LASTEXITCODE -ne 0) { throw 'Packaging failed' }
Get-FileHash deploy/oracle/release-clean.zip -Algorithm SHA256
tar.exe -tf deploy/oracle/release-clean.zip
if ($LASTEXITCODE -ne 0) { throw 'Archive listing failed' }
```

Script gọi `generate-symlinks.js`, tạo `relink.sh`, dùng `copy-release-tree.cjs`.
Copy helper bỏ qua junction: một zip tạo thành công vẫn có thể thiếu dependencies.
Kiểm manifest archive và giải nén thử vào thư mục mới của phiên này; xác nhận:

- `server.js`, `package.json`, `.next/BUILD_ID`, `.next/static`, traced server files.
- `node_modules/.pnpm`, package Next và các dependency mà server trace yêu cầu.
- `relink.sh`, `verify-sharp-arm64.cjs`, các assets public cần dùng.
- Không có `.env`, database, `public/media`, secret hoặc archive lồng nhau.
- Archive integrity/giải nén không lỗi; SHA256 trước và sau SCP giống nhau.

Không có kích thước zip cố định để kết luận hợp lệ. `public/media` phải mount từ
`/home/ubuntu/wings-travel/shared/data/media`, không copy vào image.

## Bước 4 — Tạo app/operations image bất biến

Dùng tên release duy nhất gắn full SHA và timestamp, không dùng `latest`.
Operations image build từ **cùng source candidate** và frozen lockfile:

```powershell
$releaseSourceSha = (git rev-parse HEAD).Trim()
$releaseName = 'release-' + $releaseSourceSha.Substring(0, 12) + '-' + (Get-Date -Format yyyyMMddHHmmss)
$operationsTag = 'wingstravel-ops:' + $releaseName
docker buildx build --platform linux/arm64 --build-arg WINGSTRAVEL_RELEASE_SHA=$releaseSourceSha --tag $operationsTag --output type=docker,dest=deploy/oracle/operations-image.tar -f deploy/oracle/Dockerfile.operations app
if ($LASTEXITCODE -ne 0) { throw 'Operations image build failed' }
```

Upload vào thư mục release mới đã xác minh dưới `releases/`: zip, operations tar,
Dockerfile.standalone, compose và full SHA. Kiểm SHA256, giải nén, chuẩn hóa CRLF
của shell script. Không ghi đè release đã tồn tại. Trong release directory trên VPS,
đặt `releaseName` và `releaseSourceSha` bằng giá trị đã xác minh, rồi:

```bash
set -eu
docker build --platform linux/arm64 \
  --label "org.opencontainers.image.revision=$releaseSourceSha" \
  -f Dockerfile.standalone -t "wingstravel-app:$releaseName" .
docker image inspect --format '{{.Id}}' "wingstravel-app:$releaseName" > APP_IMAGE_ID
docker load -i operations-image.tar
docker image inspect --format '{{.Id}}' "wingstravel-ops:$releaseName" > OPS_IMAGE_ID
```

Lưu immutable `sha256:...` IDs, source SHA và archive checksum. Kiểm **cả hai** image
bằng `docker image inspect`: OS=linux, Architecture=arm64, OCI revision=source SHA.
App image cần verifier lúc build và kiểm trong final image bằng cách bind read-only
`verify-sharp-arm64.cjs` vào `/app/verify-sharp-arm64.cjs` rồi chạy
`node /app/verify-sharp-arm64.cjs` với chính immutable ID. Script bị xóa sau build
nên không giả định còn sẵn trong final image. Kiểm Node platform/arch/libc và
`@libsql/linux-arm64-musl` nếu dependency/runtime path sử dụng libsql.

Verifier kiểm Sharp của root và Next context, phiên bản native theo manifest,
encode/decode ảnh thật. `generate-symlinks.js` cung cấp binary musl và tái lập link;
không ghim libvips `1.1.0` hay thêm `LD_LIBRARY_PATH` theo một bản cũ. Không sửa bằng
chmod 777. Kiểm ảnh thật qua handler và quyền media của uid runtime 1001.

## Bước 5 — Backup, migration và content

Trước thay đổi DB: backup PostgreSQL mã hóa, checksum, quyền hạn chế, restore vào
PostgreSQL riêng rồi xác minh schema/data. Giữ backup và key theo chính sách bảo mật;
không đưa key vào Git/log. Dùng operations image ID của candidate, mạng production,
protected env, `NODE_ENV=production`, `PAYLOAD_DB_PUSH=false`.

`shared/.env` có thể chỉ chứa `POSTGRES_*`: `--env-file` một mình không bảo đảm có
`DATABASE_URL`. Wrapper phải xác minh đúng DB/host, dựng DSN với credentials đã URL
encode mà không in ra log, và fail nếu thiếu env; không dùng SQLite fallback.
Theo wrapper đã review của release, chạy `pnpm payload migrate` rồi
`pnpm payload migrate:status`; đòi exit 0 và không còn pending. CLI có thể giữ Redis
connection: wrapper cần timeout hữu hạn và đóng kết nối/thoát rõ ràng; timeout là
trạng thái chưa rõ, không tự chạy lại mutation. Đọc log và DB status trước.

Thay đổi nội dung phải dry-run/snapshot, rehearsal apply → verify → noop → targeted
rollback trên DB riêng; production apply có guard giá trị cũ/updatedAt, dừng khi
editor thay đổi draft. Đúng site/locale, giữ tenant khác và invalidate cache theo
code. Không replace toàn document. Schema phải tương thích app cũ trong cutover;
không tự chạy down migration hoặc restore DB để rollback code.

## Bước 6 — Preview và review độc lập

Chạy exact app image trên cổng loopback riêng, không public port. Dùng Host/domain
thật cho tenant và locale VI/EN; `localhost` có thể render sai site. DB clone là mặc
định; nếu dùng DB production thì chỉ đọc, không cron/job/notification và không ghi
cache namespace chung. Dữ liệu preview phải tương đương baseline hiệu năng.

Dùng agent-browser: desktop và mobile 390px, ảnh load/decode, video/poster/range khi
liên quan, CTA bằng chuột/bàn phím, ngày/giá/tour đúng, không tràn ngang và không có
JS errors mới. Kiểm CMS native form tour 181, tab lịch, settings liên quan bằng
phiên được đăng nhập; không publish hoặc ghi dữ liệu để smoke test.

Chạy [gate hiệu năng](production-performance-gate.md) và Codex consultation theo
AGENTS.md. Lưu findings và bằng chứng mới sau sửa. Các bản ghi cũ chỉ là tham khảo.

## Bước 7 — Cutover và rollback

Dùng script release cụ thể đã được Codex review, không copy nguyên hằng số từ
release cũ. Mẫu đã dùng: `us094-implementation-20261104/production-final/cutover.sh`;
đây là artefact lịch sử, không phải script generic để chạy trực tiếp.

Sau khi hoàn tất preview/review, đăng ký một WIP đã validated/proof trong manifest.
Chạy activation qua `shared/with-retained-release.py --allow-validated-wip` theo
[entry point retention](production-image-retention.md#7-entry-point-có-kiểm-tra-ranh-giới),
khai báo đầy đủ target rollback còn hot. Wrapper giữ deploy.lock suốt child command;
không lấy lại cùng khóa trong child. Script lịch sử chỉ để tham khảo, không chạy
trực tiếp nếu tự lần tiếp PREVIOUS_RELEASE hoặc pull/build image ngoài boundary.

Script bắt buộc thực hiện trong một context đã xác minh:

1. Giữ deployment lock; đọc lại current/previous và running image ngay trước ghi.
   Nếu khác snapshot thì dừng. Xác minh release path thật nằm dưới `releases/`,
   compose tồn tại; image cũ đúng `APP_IMAGE_ID`, cả app/ops rollback inspect được.
2. Lưu `PREVIOUS_RELEASE`, `PREVIOUS_IMAGE_ID`, original current **và original
   previous**. Tạo pinned-compose và rollback-compose dùng immutable image ID.
3. Cài trap rollback, đặt cờ cutover **trước mutation đầu tiên**. Thay link nguyên tử
   (`ln -s` link tạm rồi `mv -T`); không unlink rồi tạo lại.
4. Compose project `wingstravel`, protected env, đúng compose + pinned override;
   chỉ `up -d --no-deps --no-build --pull never --force-recreate app`.
5. Trong cửa sổ rollback, kiểm image thật, readiness JSON status=ready,
   database/redis=up, leadDelivery=configured; kiểm semantic UI/public/CMS và
   hiệu năng sau cutover theo protocol. Chỉ hạ cờ khi tất cả gate đạt.
6. Nếu lỗi: khôi phục original current **và previous**, activate paired old release
   bằng rollback-compose, xác minh immutable image, readiness và semantic UI.
   Giữ schema additive; không restore DB làm mất lead vừa phát sinh. Rollback thất
   bại phải báo rõ và phục hồi thủ công có kiểm soát; không tuyên bố thành công.

## Bước 8 — Bàn giao và dọn sau phát hành

Ghi release/app/ops IDs, SHA, backup/restore, migration/content proofs, so sánh hiệu
năng, browser/console, rollback proof và Codex review. Đồng bộ Harness/Plane nếu có
thay đổi tracking; đọc lại API, không kế thừa Full từ lịch sử.

Sau khi các gate đạt mới [dọn VPS theo allowlist](production-vps-cleanup.md).
Áp dụng [retention image](production-image-retention.md): giữ đúng hai bộ app/ops
được chỉ định (current và previous), mọi container reference và hạ tầng.
Promotion ghi `hotReleaseCount: 2`; giữ new current + old current, bảo vệ record
bị đẩy ra cùng nguồn/IDs cho tới khi đủ cold verification.
Release ngoài hot2 phải archive mã hóa ngoài VPS, kiểm digest/load và có review
trước khi gỡ exact ID/tag; giữ nguyên metadata/compose và lịch sử PREVIOUS_RELEASE.
Manifest xác định boundary hữu hạn; ref cold không tạo nghĩa vụ giữ image local
vô hạn, nhưng thiếu phân loại/proof thì dừng, không suy từ tuổi/tag.

Mỗi release bắt buộc ghi inventory trước/sau, image count, archive proof, dung lượng
`df` thực, cache usage và revision manifest. Cache VPS có ngân sách mặc định 2 GiB;
dọn đúng builder/ID khi không build theo runbook. Chỉ kết thúc retention sau khi
WIP đã chốt và release dư được archive/evict hoặc có ngoại lệ rõ owner/lý do.
Không global prune; không xóa image rollback trước khi candidate qua gate.
Archive và key có vòng đời backup riêng, không tự xóa khi đủ hai release.

## Tham chiếu kỹ thuật

- Next standalone: https://nextjs.org/docs/app/api-reference/config/next-config-js/output
- Sharp platform/libc: https://sharp.pixelplumbing.com/install/
- Docker cache: https://docs.docker.com/reference/cli/docker/buildx/prune/
