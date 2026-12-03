# Biên bản E13 cục bộ · 30/11/2026

Đã chạy từ thao tác sửa tour bằng Payload Local API đến MP4 trên Windows. Công việc thử nghiệm dùng PostgreSQL 17, Payload 3.84.1, Codex CLI 0.171.0 và Remotion 4.0.541. Người vận hành chọn nghiệm thu cục bộ, giữ tour Hàn Quốc thật ở `needs_input` và hoãn chọn kênh YouTube.

| Kiểm tra | Kết quả quan sát |
| --- | --- |
| Bảo toàn v5 | 23 tệp được lưu trong commit cục bộ `ccce4e0c53c8a5a112577fc4aa13e647f931c4c8`, nhánh `e13/reference-v5-20261130`. Git index của checkout có lock từ 27/11. Đã dùng index tạm riêng để lưu bản mẫu. |
| Kiểm tra bản gốc | `bun verify.ts` và `bun verify-captions.ts` exit 0 ở cả thư mục gốc và bản sao. Kiểm 909 mẫu chuyển động, 9 tuyến và 9 timeline phụ đề. FFmpeg giải mã đủ 2.160 frame. SHA-256 gốc `145E0A2A97D3040833F9435EC45222CCAE175633EEF6586E71B29D5FE5D00713`. |
| Dựng Nhật Bản | Dữ liệu biên tập v5 được chuyển thành props cho composition `WingsGoTour`. [MP4 9 cảnh](proof/japan-v5-pilot.mp4) dài 72 giây, H.264, 1280×720, 30 fps, 26.777.253 byte. SHA-256 `BB401F382A220D491C092ADB9822668AFFFD984D38F10171F7818ECF7D5C1CAC`. Bộ đo Windows ghi nhận working set cộng dồn của cây tiến trình cao nhất 3.854.987.264 byte qua 24 mẫu. |
| Đối chiếu hình ảnh | [Ảnh cùng frame 120, 1320 và 1800](proof/japan-comparison.jpg). Bên trái là video gốc, bên phải là phiên bản nhận props. Đã kiểm tra ảnh nền, bố cục, phụ đề, vị trí phương tiện và điểm đến. Camera, nhãn trên bản đồ và câu ghi chú kế tiếp có khác biệt. |
| Worker Windows | Một lần sửa tour thử bằng Payload đã tạo snapshot, worker nhận việc qua HTTP loopback, trích chặng Seoul–Busan, render, giải mã và báo hoàn tất. CLI preview trả đúng đường dẫn. [MP4 thử nghiệm](proof/worker-rail-fixture.mp4) dài 8 giây, 240 frame, SHA-256 `F04820BCBCD50601AA4E9B60AC507341F6546910E3D61298E9C43AD2FE42BC8B`. Bộ kiểm thử sử dụng HTTP adapter cục bộ gọi cùng controller PostgreSQL. |
| PostgreSQL và quyền | Migration up/down/up trên schema rỗng, rollback do hook ném lỗi, lưu trùng không tạo job, hai claimant chỉ có một lease, kết quả cũ bị từ chối, xác minh job lead bằng 0. Đã kiểm tra seed/replay, liên kết biến thể, xóa biến thể và xóa tour. Kiểm tra quyền duyệt riêng, đúng YouTube ID khi báo hoàn tất, và replay mã lệnh. |
| Đọc video | GET playback dùng PostgreSQL thật với site context thử. Bản riêng tư và sai digest trả `null`; bản đúng sau duyệt trả ID; thu hồi trả về `null`. Route kiểm soát từ chối yêu cầu thiếu bearer. |
| Trích chặng | Fixture Nhật Osaka–Kyoto–Tokyo và fixture Seoul–Busan có kết quả từ Codex thật; tra ngoại tuyến trong 1.762 bản ghi GeoNames. Ca thiếu căn cứ ra `needs_input`. [Quyết định cho tour Hàn Quốc](proof/korea-disposition.json). |
| Phân phối | Mô phỏng HTTP của YouTube: mất phản hồi sau byte cuối, đối soát lại đúng phiên, chỉ tạo một upload, kiểm tra kênh, đợi xử lý, chuyển private → unlisted theo quyền. |
| Vận hành terminal | Windows CLI và TUI chạy với worker thật. Năm màn hình chạy qua OpenSSH đến Linux container và đọc controller mô phỏng; exit 0. Đã sửa lỗi khi SSH đóng stdin sau nhiều lệnh. |

## Lệnh đã chạy

```powershell
bun verify.ts
bun verify-captions.ts
node --test e13-tour-video/manifest/validate.test.mjs e13-tour-video/delivery/youtube.test.mjs
# Từ app, đặt E13_TEST_DATABASE_URL và E13_TEST_LIVE_WORKER=1 trước khi chạy.
pnpm exec vitest run --config vitest.config.mts tests/int/e13TourVideo.pg.spec.ts
```

Hai bộ Node có 3 phép thử đạt. Lần chạy tích hợp lúc 18:13 ICT đạt sau 29,30 giây, bao gồm chỉnh giá tour, đổi giá/lịch khởi hành và tồn chỗ mà không tạo job bổ sung. `pnpm exec tsc --noEmit --incremental false` còn 14 lỗi thuộc thuộc tính `resource` ở WingsGoMarketTiles và các test catalog/market tiles ngoài E13.

Plane preview xác nhận 8 US với 4 mục con mỗi US. Lần đồng bộ trả `patchedCount=40`, `missingCount=0`. Lần đồng bộ lại sau khi cập nhật mô tả Epic gặp HTTP 524 ở truy vấn danh sách toàn dự án. Đã đối soát theo trường dữ liệu có giới hạn, cập nhật trạng thái Epic và đọc lại kết quả. [Bản đọc lại Plane](proof/plane-readback.json) xác nhận WGCORE-362 có đúng 8 US đang thực hiện, 32 mục con và 0 tên tiêu chí chung. Cả 40 mục giữ lịch trống theo quyết định chưa cam kết ngày giao.

## Phạm vi nghiệm thu

Bản Nhật 9 cảnh dùng dữ liệu biên tập đã có. Mức phủ trích xuất tự động với toàn văn tour Nhật khác với phép kiểm render đó. Bản Hàn Quốc 8 giây là fixture kỹ thuật riêng. Hồ sơ nghiệm thu này chưa xác nhận thao tác sửa trên CMS staging, quyền sử dụng ảnh cho phát hành, OAuth/kênh thật, phát YouTube trên trình duyệt khách hoặc triển khai production.

Rà soát ngày 30/11 xác định P2 ở worker khi mất lease trong bước trả kết quả và P3 ở lý do lỗi sau retry. Đã xử lý tại worker/controller và kiểm lại lý do hiển thị trong test PostgreSQL. Xem [review](local-review.md), [tham vấn kiến trúc](architecture-review.md) và [hướng dẫn vận hành](README.md). Các US tiếp tục ở trạng thái đang thực hiện, chưa cam kết ngày giao.
