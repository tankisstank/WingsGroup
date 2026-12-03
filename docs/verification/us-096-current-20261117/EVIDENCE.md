# US-096 — Bằng chứng vận hành

## Tài nguyên nặng — mẫu mobile1, không phải median tài nguyên

### catalog
- `wingsgo.vn/media/Du lịch Nhật Bản mùa đông 2026.png`: 2785.57 KiB (Image).
- `wingsgo.vn/media/Poster du lịch Thái Lan rực rỡ.png`: 2757.90 KiB (Image).
- `wingsgo.vn/media/lucgiachuy.jpg`: 391.14 KiB (Image).
- Nguồn: [lighthouse\catalog-mobile-1.report.json](lighthouse\catalog-mobile-1.report.json).

### group
- `wingsgroup.vn/_next/static/chunks/1117-57fff7376b9c696f.js`: 112.11 KiB (Script).
- `wingsgroup.vn/media/1790561293168_565027226776182688_2955019981394502773_91c622033b0e0d2c24d93da25b829fa3-960.avif`: 72.89 KiB (Image).
- `wingsgroup.vn/media/1790561293168_565027226776182688_2955019981394502773_91c622033b0e0d2c24d93da25b829fa3-2-960.avif`: 72.16 KiB (Image).
- Nguồn: [lighthouse\group-mobile-1.report.json](lighthouse\group-mobile-1.report.json).

### tour
- `wingsgo.vn/media/HQt7-03-960.avif`: 124.03 KiB (Image).
- `wingsgo.vn/_next/static/chunks/1117-57fff7376b9c696f.js`: 112.21 KiB (Script).
- `wingsgo.vn/_next/static/media/39a5c75b28bf49bc.p.woff2`: 70.72 KiB (Font).
- Nguồn: [lighthouse\tour-mobile-1.report.json](lighthouse\tour-mobile-1.report.json).

### departures
- `wingsgo.vn/media/nuiphusimuathu-960.avif`: 149.44 KiB (Image).
- `wingsgo.vn/_next/static/chunks/1117-57fff7376b9c696f.js`: 111.45 KiB (Script).
- `wingsgo.vn/media/nuiphusimuathu-640.avif`: 89.45 KiB (Image).
- Nguồn: [lighthouse\departures-mobile-1.report.json](lighthouse\departures-mobile-1.report.json).

### campaign
- `wingsgo.vn/media/338651170296767688-7-960.avif`: 304.24 KiB (Image).
- `wingsgo.vn/_next/static/chunks/1117-57fff7376b9c696f.js`: 112.06 KiB (Script).
- `wingsgo.vn/_next/static/media/b5bb120f6fcabcb4-s.p.woff2`: 69.28 KiB (Font).
- Nguồn: [lighthouse\campaign-mobile-1.report.json](lighthouse\campaign-mobile-1.report.json).

### old-home
- `wingsgo.vn/_next/static/chunks/1117-57fff7376b9c696f.js`: 111.45 KiB (Script).
- `wingsgo.vn/media/nuiphusimuathu-640.avif`: 89.46 KiB (Image).
- `wingsgo.vn/_next/static/media/b5bb120f6fcabcb4-s.p.woff2`: 69.26 KiB (Font).
- Nguồn: [lighthouse\old-home-mobile-1.report.json](lighthouse\old-home-mobile-1.report.json).

## Tình trạng production và lỗi thu mẫu
- Source SHA: `dfe08a39e2137773950b681641c3bf2c72999104`.
- App: `sha256:efb2a9573058a5a9e6bdf034531f43a810f8b46ea31c95e22ff69a2438295132`; operations: `sha256:7b87e167313054ce3df6570059a3b495c9abb5124dbbd1cbbbdec17571c91cb3`.
- Current: `/home/ubuntu/wings-travel/releases/release-us096-dfe08a39-r9-20261117`; previous: `/home/ubuntu/wings-travel/releases/release-f0c1c34d-image-perf-20261114`.
- 32 snapshot; readiness/database/redis ổn; current/image/startTime không đổi, restart0/OOMfalse, không phát hiện build/restore/deploy trong monitor. [Raw giám sát](monitor-active.jsonl).
- App CPU sampled min/max: 0.00% / 63.35%; RAM app đầu/cuối: 131.6MiB / 23.41GiB / 254.2MiB / 23.41GiB. Free disk thấp nhất: 17,112,383,488 bytes. Đây là snapshot, không phải peak liên tục.
- Lock exclusive giữ trong cửa sổ đo, nhả sau snapshot cuối; browser session đã đóng; cleanup thư mục rỗng/file tạm bị policy chặn. Không tạo file benchmark trên VPS.
- Lần monitor đầu lỗi đọc RELEASE_SHA bằng ubuntu; giữ [log](monitor.jsonl), chạy lại read-only bằng quyền sudo hiện có. Không đổi permission production.
- Collector đầu dùng flag không được CLI hỗ trợ: Chrome160 thay vì157; giữ 7 report và log trong `rejected-chrome160/`. Dừng đúng cây process do lượt đo tạo; chạy lại từ đầu bằng CHROME_PATH. Không xem đây là mẫu production hợp lệ, không trộn thống kê.
- Lỗi Lighthouse trong bộ chuẩn: 0; lỗi TTFB gồm warmup: 0. Run có network request lỗi: 0. Chi tiết ở raw JSONL, kể cả mẫu lỗi.
- Plane chuẩn ban đầu lỗi `Unexpected end of JSON input`; probe xác nhận Rust Harness panic `Formatting argument out of range` cho JSON aggregate quá dài. Adapter task-local trả cùng dữ liệu qua JSON từng hàng; không sửa importer/native CLI. Xem log preview/sync và readback cuối riêng.
- Verifier Plane cũ dừng ở assertion địa chỉ trong mô tả; verifier task-local kiểm contract đúng phạm vi: project/Epic/US/7children, tên/trạng thái/ngày/owner/labels không đổi, evidence mới có trong mô tả.

## Lệnh tái lập và giới hạn
```powershell
python monitor.py
python settings.py
python preflight.py
python collect.py --self-test
python collect.py
python summarize.py
python verify.py
```
Runner không ghi đè report cũ; cần thư mục mới cho đợt mới. `verify.py` chỉ kiểm protocol/evidence, không chứng nhận tốc độ hay release gate.

Chưa kiểm: F0 paired regression, field INP/CWV, CMS đăng nhập, stress/full E2E, hiệu quả của bất kỳ tối ưu nào. Kết quả chỉ đại diện một máy/mạng trong cửa sổ này.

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

