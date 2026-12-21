# US-049 — WingSide tour taxonomy, destinations and routes

## Phạm vi mở rộng được duyệt ngày 15/12/2026

Admin WingSide có thể thêm điểm đến và tạo tuyến nhiều chặng trong CMS.
Sau lần triển khai tính năng, mỗi lần cập nhật danh mục chỉ cần xuất bản trong CMS.
US-049 ngày 16/12/2026 đã hoàn thành kiểm thử cục bộ trên us049-integration tại 9ec5d4e8. Đạt 88 unit, 11 integration và 15 ca Chrome gồm Home chạy lại. Đã kiểm tra PostgreSQL, Redis và sửa đồng thời. Hồi quy toàn dự án còn lỗi. Phần mở rộng chưa triển khai production.
Bằng chứng ngày 24/07/2026 thuộc đợt phân loại 22 tour.

## Acceptance Criteria

- Quản lý điểm đến WingSide trong CMS theo quyền Admin
- Tạo tên đa ngôn ngữ, slug ổn định, ảnh và mô tả điểm đến
- Tạo tuyến tour bằng cách chọn và sắp xếp các điểm dừng
- Chọn điểm đến mới khi biên tập tour WingSide
- Đồng bộ điểm đến đã xuất bản với Destinations và Journeys
- Ẩn điểm đến an toàn và bảo toàn các tuyến đang dùng
- Kiểm tra phân quyền theo site và tương thích dữ liệu cũ

## Điều kiện nghiệm thu phần mở rộng

1. Super Admin quản lý danh mục và tuyến của WingSide. Site Manager chỉ quản lý
   site được gán. Editor được chọn điểm đến đã xuất bản khi sửa tour được phép,
   còn thao tác quản lý danh mục và cấu trúc tuyến yêu cầu quyền quản trị.
2. Tên và mô tả hỗ trợ EN, VI, IT, ES, PT với quy tắc fallback hiện có. Tự sinh
   slug duy nhất theo site khi tạo, giữ khóa khi đổi tên. Cho phép chọn ảnh
   hợp lệ cùng site, sắp xếp hiển thị, lưu nháp và xuất bản.
3. Trong form tour, Admin tạo, sửa, ẩn và kéo thả thứ tự các chặng. Tuyến có
   ít nhất hai điểm dừng khi xuất bản. Hà Nội → Hạ Long → Hà Nội phải hiển thị
   đúng cả ba chặng sau khi lưu, mở lại và xuất bản.
4. Admin có thể chọn Nha Trang, Thái Nguyên, Pù Luông và điểm vừa tạo. Tour chỉ
   có điểm mới vẫn lưu được và đủ điều kiện lọc nếu đáp ứng các điều kiện khác.
5. Sau xuất bản, liên kết trên Destinations mở Journeys với bộ lọc tương ứng.
   Kết quả chỉ gồm tour công khai đúng site và điểm đến, mỗi tour xuất hiện
   một lần. Khi chưa có tour, hiển thị trạng thái trống đúng ngôn ngữ.
6. Ẩn hoặc đổi thứ tự cập nhật cả danh sách và bộ lọc sau khi làm mới trang.
   Nếu có tuyến đang dùng, hiển thị các tour phụ thuộc và yêu cầu thay thế
   trước khi ẩn điểm. Chặn xóa điểm có tham chiếu. Ẩn tuyến chỉ ẩn phần
   trình bày hành trình, giữ các chặng để khôi phục.
7. Kiểm cả CMS và API với tài khoản khác site, kể cả gửi ID trực tiếp.
   Giữ URL cũ, phân loại 22 tour, sáu thẻ Home, bản nháp và lịch sử phiên bản.
   Không suy thứ tự chặng từ danh sách tag.

## Wave 1 — delivered 2026-07-24

## Current Behavior

The 22 published WingSide BestPrice imports have structured tour detail data,
but `TourProducts` has only a broad `market` value for discovery grouping. It
does not expose governed destination or travel-style taxonomy, so Home and hub
pages cannot select real tours by Hanoi, Ha Long, Luxury, Family, or the other
approved categories.

## Target Behavior

WingSide tour products have controlled, site-aware destination and travel-style
classification. The imported 22-tour batch is backfilled through a reviewed,
idempotent mapping and becomes queryable without parsing titles at runtime.

## User Story

As a WingSide content editor, I want every imported tour classified by its real
destinations and travel styles so that I can filter, select, and feature tours
consistently across Home and discovery pages.

## Original acceptance criteria

1. `TourProducts` supports multiple controlled destination and travel-style keys.
2. Stable keys are stored independently from localized display labels.
3. The fields are editable in Payload and visible in useful admin columns or filters.
4. The 22 BestPrice records receive a reviewed mapping; no record is classified
   by frontend title matching.
5. Every eligible tour has at least one destination and one travel style.
6. Dry-run reports planned changes, missing records, conflicts and exceptions.
7. Apply is site- and batch-scoped, rollback-safe and idempotent.
8. PostgreSQL migration/CRUD and multisite isolation tests pass.
9. No WingsGo or non-WingSide `TourProduct` changes.
10. Production is not mutated as part of story implementation without a separate
    approved deploy plan.

## Affected Users

- WingSide content editors and planners.
- Developers wiring Home and hub discovery.
- Reviewers validating the 22 imported tours.

## Dependencies

- US-045 BestPrice 22 import baseline.
- Existing `TourProducts` and wrapper-page contracts.
- Editorial review of `data-map.md` before apply.

## Non-Goals

- Home card rendering; owned by US-050.
- Generic free-form tags.
- AI classification at public request time.
- Importing additional suppliers or tours.

## Implementation Status

Schema, generated types, tenant-scoped query helper, additive PostgreSQL
migration, SQLite bootstrap parity, reviewed technical map, guarded
dry-run/apply/rollback tooling and automated proof are implemented and
released to production.

Editorial and PM sign-off on mapping revision `us-049-v1-20260724` was
received from the project owner on 2026-07-24. The approved plan was applied
to the local WingSide database and then to production through the separately
approved deployment plan.

Production release `e451cb03a4ad5b961895470b854a97aa4c1381f6` applied the
additive taxonomy migrations and the signed 22-record plan on 2026-07-24.
The apply report verified state `after`; the post-apply dry-run reports
`changed=0`, `unchanged=22`, with zero missing mappings, missing records,
conflicts or exceptions. Direct PostgreSQL proof confirms 22 distinct source
records, 22 reviewed provenance entries, 58 destination relations, 35
travel-style relations, no missing classification and no duplicate source ID.
The encrypted pre-deploy backup, prior release and prior app image remain the
rollback points.
