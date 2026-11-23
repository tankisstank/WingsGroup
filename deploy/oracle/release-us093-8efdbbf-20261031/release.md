# Production deployment — release-us093-8efdbbf

## Kết quả

- Đã triển khai ngày 31/10/2026 lúc khoảng 09:38 ICT (02:38 UTC).
- Source: `8efdbbf74bef99dad68c478b74699e5ea73bf3bd`.
- `current`: `/home/ubuntu/wings-travel/releases/release-us093-8efdbbf`.
- `previous` và `current/PREVIOUS_RELEASE`: `/home/ubuntu/wings-travel/releases/release-us093-8fc1217`.
- App image: `sha256:3acc4453df1e9ba985e449edcaff520ff568cfbe0033acb7d5b221abfe195149`.
- Ops image: `sha256:13c723d91ee97c9d2841b9e2f504a5b5fe64d55a27ecfa1224dfb4c57d2c9c85`; ARM64, revision label khớp source.
- Không sửa code app, không commit/push. Thay đổi repo chỉ gồm bằng chứng và thông tin delivery của US-093.

## Lệnh và kết quả thật

| Lệnh / kiểm tra | Kết quả |
| --- | --- |
| `git status --short`, `git rev-parse HEAD` trước build | Repo sạch; HEAD đúng candidate |
| SSH preflight: current, image, readiness, disk, PostgreSQL migration names | Release cũ 8fc1217 healthy; image khớp; 11 GB trống; 52/52 migration applied |
| `pnpm run build` | Exit 0; compile thành công, 20/20 trang tĩnh, standalone được chuẩn bị |
| `pnpm exec tsc --noEmit --incremental false` | Exit 0 |
| `pnpm run lint` | Exit 0; 0 error, 484 warning |
| `pnpm run test:unit` | Exit 0; 173 file, 1465/1465 test |
| `pnpm run test:component` lần đầu | Exit 1; 487 pass, 1 test WingSide timeout 5000 ms khi chạy cùng build/unit |
| `pnpm run test:component --maxWorkers=2` | Exit 0; 66 file, 488/488 test; không sửa test |
| Codex CLI consultation | Diff app không có finding chặn. P2 runbook giải nén đã được xử lý trong lần chạy; xem `codex-review.md` |
| PowerShell `deploy/oracle/package-release.ps1`, Windows system tar | ZIP hợp lệ, 35.135.848 byte / 33,51 MiB, 3848 entry, fonts có, media không có |
| SHA-256 ZIP sau SCP | Khớp `939bb8bb1c8e3f377496e934593e16306323a2637244477101278b78ce57d64b` |
| `docker buildx build --platform linux/arm64 … -f deploy/oracle/Dockerfile.operations app` | Exit 0; candidate ops image có revision đúng |
| VPS `unzip -oq release-clean.zip < /dev/null` | Exit 0, không hỏi ghi đè `relink.sh` |
| VPS `docker build -f Dockerfile.standalone -t wingstravel-app:release-us093-8efdbbf .` | Exit 0; native Sharp của app/Next và WebP/PNG/AVIF pass trên ARM64 |
| Candidate ops `node scripts/postgres-backup.mjs` | Backup mã hóa mới thành công |
| Candidate ops `node scripts/postgres-restore-drill.mjs` trên DB tạm | Exit 0; checksum đúng, 6 site hoạt động / 6 homepage published; DB tạm đã xóa |
| Candidate ops `pnpm payload migrate` | Dừng tại prompt mất dữ liệu do dòng `dev` cũ; không xác nhận, chỉ dừng container ops của phiên này |
| Candidate ops `pnpm payload migrate:status` | Exit 0; 52 `Yes`, 0 pending. Không reset schema hoặc xóa dòng `dev` |
| Script Bước 7 runbook (`cutover.sh`) | Exit 0; symlink thay nguyên tử, image pin bằng digest, readiness đạt; bản cũ giữ để rollback |
| Readiness 09:45 ICT | `ready`; database/redis `up`, leadDelivery `configured`; restart count 0; còn khoảng 10 GB |

Direct ops containers cần `DATABASE_URL` từ runtime đang hoạt động, vì shared env chỉ có các biến PostgreSQL dùng bởi Compose. Giá trị được truyền kín, không in ra log. Lần backup đầu thiếu biến này đã fail trước khi tạo backup; chạy lại với runtime URL thành công.

Backup được giữ tại `current/recovery/` trên VPS; không tải database hoặc khóa giải mã về repo. Checksum backup và restore evidence được gắn với candidate trong `release-evidence.json`. Chỉ xóa hai archive operations-image do phiên này tạo sau khi image load/verify thành công; không prune image hoặc release cũ.

## Kiểm chứng người dùng trên production

- `agent-browser` mở VI và EN thật. Ảnh nền biểu đồ tải đúng; 8 cột tháng có dữ liệu; footer cập nhật ngày 30/10/2026; cao điểm tháng 11/2026 với 83 đợt.
- VI và EN cùng 211 CTA / 49 tour. Click tháng 11 cập nhật `month=2026-11` và `aria-pressed=true`.
- VI: không tràn ngang ở 360, 390, 768, 1024, 1440. EN: không tràn ngang ở 390; ảnh desktop 1440 đúng. Không browser error hoặc console error.
- Ảnh: `production-vi-1440.png`, `production-vi-390.png`, `production-en-1440.png`, `production-en-390.png`.
- HTTP smoke WingsGo `/`, `/tour`, `/en/tour`, `/lien-he`, WingSide và WingsGroup: 200. URL lọc VI market=korea và EN airline=VN: 200, `noindex, follow`.
- Log sau deploy không có lỗi ứng dụng. Có cảnh báo SQLite experimental và một slow snapshot EN 1506 ms / 211 đợt; đây là telemetry của ngưỡng 1500 ms hiện có.

## Plane và Harness

- Intake #172; story US-093 giữ trạng thái `implemented`; cập nhật bằng chứng deployment mới.
- `PLANE_STORY_IDS=US-093 pnpm run plane:preview`: exit 0; 1 story / 6 task con.
- `pnpm run plane:sync:workitems`: exit 0; `patchedCount=7`, `missingCount=0`.
- API kiểm lại: project WingsGo; parent E07 đúng; 6 task con; thiếu ngày 0; tên task chung chung 0; note chứa release mới.
- US-093 vẫn `Chờ xác nhận`; start 30/10/2026, target 04/11/2026. Không tự nhận stakeholder đã nghiệm thu.
- Plane API danh mục work item type trả HTTP 402. E07 hiện có type ID và quan hệ parent đã kiểm trực tiếp; không tra lại được tên type. Initiative cũng bị giới hạn gói; project/Epic/US sync vẫn thành công.
- Giữ nguyên tên/dates task con do nguồn và bộ sync hiện tại tạo; chưa chuẩn hóa tên dài trong phạm vi deploy.
- Harness backlog #10 ghi lại lỗi hướng dẫn giải nén, DATABASE_URL và migration dev prompt để sửa quy trình sau.

## Chưa kiểm / rủi ro còn lại

Không chạy lại integration/E2E suite, JS-off, thay nội dung CMS để thử invalidation hoặc gửi lead/email thật trên production trong lần deploy bổ sung này. Bằng chứng lịch sử không được tính là lần chạy mới. Dòng migration `dev` cũ vẫn tồn tại: không tự động xác nhận prompt reset trong các lần deploy sau. Không có thay đổi schema mới trong release này.
