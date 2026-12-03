## Kết quả lệnh và tracking cuối

| Lệnh | Kết quả thật |
|---|---|
| `python collect.py --self-test` | exit0; median, nearest-rank p95, missing values, bounded rerun rules |
| `python collect.py` — corrected CHROME_PATH | exit0; 56 JSON/HTML, 120 samples +12 warmups |
| `python verify.py` | exit0; 56 reports, 120GET, 12warmups, 32monitor samples; errors0; **không phải performance gate PASS** |
| `node harness-adapter.test.mjs` | exit0; adapter giữ đúng JSON story gốc, không mất Unicode/evidence |
| `pnpm run plane:preview` với adapter task-local, `PLANE_STORY_IDS=US-096` | exit0; 1story/7child |
| `pnpm run plane:sync:workitems` cùng điều kiện | exit0; patchedCount8, missingCount0 |
| `node verify-plane-readonly.mjs` | exit0; evidenceLinked=true, missingCount0/missingDates0/genericChildren0 |
| `flock -n .../shared/deploy.lock true` sau kết thúc | lock_probe_exit=0; lock đã nhả |

- Harness intake196; chỉ append evidence US-096, giữ nguyên evidence deploy cũ, `in_progress`, proof0/0/0/0, created_at và notes. [Trước](harness-before.json), [sau](harness-after.json).
- Plane: WingsGo/E07, US-096 và7task; tên/parent/state/start_date/target_date/owner/labels trước–sau giống nhau. Ngày11/11/2026 giữ nguyên; không đóng story, không import structure/pages/history. [Readback trước](plane-contract-before.json), [readback sau](plane-contract-after.json), [sync log](plane-sync-final.log).
- Preview/sync ban đầu thất bại do Rust table-format panic; không sửa repo CLI/importer. `HARNESS_RUST_CLI` chỉ đặt cho shell chạy sync, trỏ `harness-json.ps1` trong thư mục kết quả. [Probe](harness-panic-probe.log), [test](harness-adapter-test.log), [preview cuối](plane-preview-final.log).
- Không sửa app/API/schema/config production/CMS, không build/deploy/push. Các thay đổi có trước của phiên khác được giữ nguyên.

## Dọn sau đo — hoàn tất một phần

- Session `us096-current-20261117` đã đóng; collector và SSH monitor đã exit0; kiểm process không còn Chrome/Python có commandline thuộc task. Lock đã nhả, không tạo file benchmark trên VPS.
- Đã kiểm allowlist: `profiles/` và `rejected-chrome160/profiles/` không chứa file; `__pycache__/` có3file. `summary-in-progress.json` là bản thống kê tạm dư.
- Lệnh PowerShell xóa đúng các mục trên bị runtime từ chối **`blocked by policy`**, chưa thực thi. Không đổi công cụ để vượt chặn. Những thư mục rỗng/file tạm nhỏ này còn giữ; đây là phần cleanup chưa hoàn tất, không ảnh hưởng bộ mẫu đã kiểm.
- Giữ toàn bộ JSON/HTML Lighthouse (kể cả7report Chrome160 bị loại vì sai protocol), HTML/headers/timings TTFB, ảnh/DOM, cấu hình/version, scripts và báo cáo.

**Giới hạn:** không F0 paired gate, field INP/CWV, CMS đăng nhập, stress/full E2E hoặc kiểm chứng tối ưu. Hiệu năng chỉ đại diện máy/mạng đo này. Nhiễu còn lại và CLS outlier được giữ, không tự sửa hay rollback.
