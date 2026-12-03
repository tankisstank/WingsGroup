# Bảo trì WingsGroup ngày 23/11/2026

## Kết quả catalog WingsGo

Tám PR #10–#17 đã vào `master` tại `0103aade`. Ngày 23/11/2026, hai file test catalog trên đúng commit này đạt 70/77. Một ca featured tour và sáu ca phân trang dùng fixture khởi hành từ 01–14/11/2026. Bộ lọc loại các chuyến đã qua.

Bản sửa `2b7183a1` trên nhánh local `work/catalog-harness-20261123` cố định `Date` tại 29/10/2026 UTC rồi khôi phục đồng hồ thật sau test. Diff chỉ chạm hai file test.

| Lệnh chạy trong `app/` | Kết quả sau sửa |
|---|---|
| `pnpm install --frozen-lockfile` | Exit 0, Node 22.20.0, pnpm 10.34.7 |
| `pnpm exec vitest run --config vitest.unit.config.mts tests/unit/wingsGoCatalog.unit.spec.ts tests/unit/wingsGoTourCatalogEndpoint.unit.spec.ts` | 77/77 đạt |
| `pnpm lint` | Exit 0, 501 cảnh báo giống mốc trước sửa |
| `pnpm build` | Exit 0, hoàn tất postbuild standalone |
| `pnpm test:unit` | 176/176 file, 1.490/1.490 test đạt |

## Worktree và nhánh giao

Trước khi tạo hai worktree bảo trì, `git worktree list --porcelain` ghi nhận 44 worktree. Trong đó, 28 worktree có thay đổi local hoặc file untracked. Với phần đã commit, `git merge-tree` cho 31 worktree gộp sạch và 13 có xung đột. So với hai mốc `55c5b0f7` và `0103aade`, danh sách file xung đột của từng worktree giống nhau.

| Phần việc | Cách tiếp tục |
|---|---|
| `master` local `0ad5e424` | Có 3 commit riêng, thiếu 12 commit so với GitHub và có 99 file tracked đang sửa tại thời điểm kiểm kê. Tích hợp phần đã chọn trên nhánh riêng. |
| US-077 và US-086 | Cập nhật nhánh dùng để giao trước vòng kiểm thử phát hành. Với US-086, `work/us086-request-page-read` đã chứa các commit stable hero và tour preload. |
| Hai worktree US-057 cũ | Nếu tiếp tục dùng, xử lý các xung đột lịch sử, gồm `wingsSideJourneys.component.spec.tsx`. Giữ các assertion URL và `router.replace`. |
| Baseline, rollback, release-source | Giữ SHA đã đo hoặc phát hành để tái lập kết quả. |

## PR #8 và Multica

Xung đột `app/package.json` đã có từ trước tám PR. Nhánh local `work/multica-pr8-sync-20261123` gộp head PR `f6e47f07` với `0103aade` tại `8ac3f149`. Cả 99 script cũ giữ nguyên câu lệnh. `multica:history:apply` gọi importer hiện tại. Writer của PR dùng `multica:history:dry-run` và `multica:history:sandbox:apply`. Trên GitHub, PR vẫn ở head cũ và còn xung đột.

Hai test writer đạt. Dry-run trên dữ liệu giả xác nhận 7 dự án, 8 Epic, 57 story và 189 tiêu chí. Lệnh sandbox từ chối workspace khác và từ chối khi thiếu opt-in. Các lần kiểm thử không ghi Multica.

`pnpm run multica:verify` thất bại trên cả master và nhánh PR khi dùng cùng bản sao Harness. Rust CLI báo `Formatting argument out of range` khi in kết quả SQL gộp JSON khiến importer nhận đầu ra trống. Bản sao có 93 story, 79 story khớp manifest và manifest có 10 Epic. Cần xác định nguồn lịch sử đã duyệt cho hợp đồng 57 story và 8 Epic.

## Hồ sơ Harness

Intake #214. Trace #428 ghi việc đối chiếu worktree và PR #8. Trace #430 ghi bản sửa catalog và kết quả toàn bộ unit test. Backlog #12 theo dõi lỗi CLI, #13 theo dõi nguồn lịch sử WIN-8 và #14 ghi đề xuất quét dead code hằng tuần. Chưa thiết lập lịch tự động. Đây là hồ sơ bảo trì nội bộ, không thay đổi trạng thái giao hàng US-092.
