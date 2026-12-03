# Đối soát tài liệu, Harness và Plane — 31/10/2026

## Trạng thái đã xác minh

- Production: `release-us093-8efdbbf`, candidate `8efdbbf74bef99dad68c478b74699e5ea73bf3bd`, cutover 09:38 ICT. Rollback giữ `release-us093-8fc1217`.
- Kiểm tra chỉ đọc lúc **10:35:22 ICT**: current/previous đúng, container dùng app image `sha256:3acc4453df1e9ba985e449edcaff520ff568cfbe0033acb7d5b221abfe195149`, running, restart 0. `/api/health/ready`: ready, database/Redis up, leadDelivery configured; còn khoảng 10 GB đĩa. Đây là thời điểm kiểm tra, không phải cam kết trạng thái tương lai.
- Harness US-093: `implemented`, unit/integration/platform `1`, E2E `0`, revision 6. Integration 39/39 là bằng chứng lịch sử, không phải chạy lại trong đợt tài liệu.
- Plane: **Đã bàn giao**, chưa ghi nhận stakeholder nghiệm thu; không đổi proof thành Full.

## Đã cập nhật

- README và docs index dẫn tới ứng dụng, release, runbook và bằng chứng mới.
- Architecture mô tả Next.js/Payload hiện có, PostgreSQL staging/production, Redis, multisite và hai image app/ops ARM64 bất biến. Các chiến lược nguồn 18/19/20 giữ vai trò tài liệu kiến trúc gốc.
- Harness guide bỏ trạng thái cũ “chưa có app/test”, ghi các lệnh thực có trong package và cách ghi proof/trace bằng CLI PowerShell.
- US-093 overview, design, execplan, validation phân biệt baseline/kế hoạch lịch sử với kết quả đang chạy; bổ sung hợp đồng biểu đồ của `8efdbbf`, proof mới và phần chưa kiểm.
- Oracle runbook sửa Windows system tar/ZIP, loại upload `relink.sh` dư, giải nén không hỏi ghi đè, immutable image ID, truyền kín runtime DATABASE_URL, migration status trước ghi và điều kiện dừng với legacy `dev`. Giữ backup/restore trước cutover và rollback nguyên tử.
- Plane importer giữ đủ AC và ưu tiên cặp ngày mapping rõ ràng ở mọi caller. Mapping US-093 có 7 tên task ngắn, giữ tiêu chí đầy đủ trong description, cửa sổ delivery chung 30–31/10/2026. Không suy ra ngày làm việc riêng từng AC từ số thứ tự task.

## Lệnh và kết quả thật

| Lệnh / kiểm tra | Kết quả |
|---|---|
| `node --test app/scripts/plane-import.test.mjs` | Exit 0, 5/5: AC7, ngày mapping, child override, fallback cũ, từ chối target trước start |
| `pnpm exec eslint scripts/plane-import.mjs scripts/plane-import.test.mjs` từ app | Exit 0 |
| Kiểm snippet runbook qua phiên Codex được giao riêng file | Bash syntax 5/5; PowerShell parser 5/5; xem `runbook-update-report.md` |
| `PLANE_STORY_IDS=US-093 pnpm run plane:preview` từ app | Exit 0; 1 story / 7 child, Đã bàn giao |
| `pnpm run plane:import:history` với cùng bộ lọc | Exit 0; bổ sung AC7 idempotent vào story đã tồn tại |
| `pnpm run plane:sync:workitems` với cùng bộ lọc | Exit 0; patchedCount 8, missingCount 0 |
| GET Plane project, work-items và states lúc 10:48:31 ICT, kèm assertions | Exit 0; WingsGo → E07 → US-093 → 7 AC; tất cả Đã bàn giao, start 30/10, target 31/10; thiếu ngày 0, tên chung chung 0, tên dài ≥80 ký tự 0 |
| `./scripts/harness.ps1 story update ...` rồi query SQL theo US-093 | `implemented`, proof 1/1/0/1, revision 6 |
| `./scripts/harness.ps1 backlog close --id 10 --status implemented ...` rồi query | Backlog #10 implemented; outcome dẫn tới runbook/report |
| `./scripts/harness.ps1 trace --intake 173 --story US-093 --outcome completed ...` | Trace #345; tiếp nối deployment intake #172 / trace #344 |

API proof: [plane-docs-verification.json](plane-docs-verification.json). Bản này thay thế trạng thái Plane 6 task/ngày tháng 11 trong `plane-verification.json` và mục Plane của `release.md`; hai bản cũ giữ nguyên như lịch sử lần deploy.

Harness DB được cập nhật qua CLI, không sửa SQLite trực tiếp. Không có thay đổi project/Epic schema hoặc Plane Pages nên không chạy import structure/pages. Bộ lọc US-093 giới hạn đồng bộ story; importer vẫn duy trì grouping E07 theo mapping hiện hành.

## Chưa kiểm và giới hạn

- Không chạy lại full build, unit/component/integration/E2E ứng dụng cho đợt tài liệu; các kết quả release 1465 unit / 488 component giữ đúng ngày chạy cũ. Chỉ kiểm mới helper vận hành, lint và đồng bộ/API.
- Không deploy thêm, không sửa dữ liệu CMS/schema, không gửi lead/email production và không commit/push.
- Plane hiện không hỗ trợ Initiative và endpoint work item types từng trả HTTP 402. Đã kiểm trực tiếp E07 type ID và parent relation; chưa tra lại được tên type qua endpoint bị giới hạn.
- Legacy migration `dev` vẫn còn; runbook yêu cầu dừng nếu pending/không rõ và cấm xác nhận reset mất dữ liệu.
