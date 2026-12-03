# US-100 — Cấp API tour và lịch dùng chung với website

## Phạm vi hiện hành — user duyệt 14/11/2026

**Phase 1: catalog không giá và tư vấn OA.** AC trong overview này áp dụng thay các gate booking/payment cũ.

Nguồn: `source/strategy/zalo-phase1-catalog-2026-11-14/decision.md`. Không giá ở DTO, mô tả, ảnh/banner hoặc share; không đơn/giữ chỗ/thanh toán. Bản tối thiểu chỉ mở OA, không form/phone/customer history. Design/execplan/validation và discovery cũ có customer/quote/payment là lịch sử hoặc yêu cầu phase sau; không dùng chúng làm gate phase 1. Không coi đồng ý phạm vi là nghiệm thu hoặc ủy quyền phát hành. Proof ứng dụng giữ 0/0/0/0.


## Status

in_progress

Đã bàn giao bản Development `zdev-a2a31c8e` ngày 23/11/2026. Xem phạm vi và bằng chứng trong `validation.md`.

Ngày 20/11/2026 đã kiểm luồng Payload → catalog → giao diện trên PostgreSQL local. Xem `validation.md`. Phần mô tả ngày 14/11 là mốc lập kế hoạch trước triển khai.

## Lane

high-risk

## Product Contract

Là khách Mini App, tôi cần tìm tour theo điểm đến/ngày đi, xem chương trình, promotion, tour hot/đặc biệt từ CMS chung website nhưng không có giá hoặc cam kết giữ chỗ.

Chỉ lập backlog ngày 14/11/2026; chưa code/tạo tài khoản/nộp duyệt/phát hành. Plane: **Kế hoạch**, owner tracking mặc định `c0508g`. Ngày start/target **2026-11-14** là checkpoint soạn backlog, không phải deadline triển khai; timeline và nhân sự chờ duyệt.

## Relevant Product Docs

- `source/strategy/zalo-mini-app-2026-11-14/analysis.md`
- `source/strategy/zalo-mini-app-2026-11-14/audit-disposition.md`
- `docs/stories/epics/E11-zalo-mini-app/overview.md`
- `source/strategy/19 Kiến trúc đề xuất nội bộ WingsTravel Payload.md`

## Dependencies

US-097

Đây là thứ tự kỹ thuật trong docs, không tự gán reviewer/dependency trên Plane.

## Acceptance Criteria

- Dùng chung nguồn tour và lịch website
- Cấp bộ lọc và chi tiết tour công khai
- Kiểm tra tenant, quan hệ và locale
- Loại giá khỏi API khi chưa đủ Checkout
- Kiểm chứng freshness và invalidation
- Phân vùng cache và bảo vệ dữ liệu riêng

## Acceptance Details

### AC1 — Dùng chung nguồn tour và lịch website

Tái sử dụng nguồn tour/lịch và nghiệp vụ catalog đã kiểm tra; xác minh mapping promotion, tour hot/đặc biệt với settings CMS hiện có, giữ lựa chọn/thứ tự/hiệu lực và published/site scope. Không nhân bản nguồn tour hoặc hardcode danh sách; ghi rõ mapping chưa chứng minh.

### AC2 — Cấp bộ lọc và chi tiết tour công khai

Lọc điểm đến, ngày khởi hành, phân trang và xem chi tiết chương trình, bao gồm/không gồm, điều kiện đổi hủy; chỉ nội dung được phép công khai.

### AC3 — Kiểm tra tenant, quan hệ và locale

Áp dụng tenant phía server, kiểm tra quan hệ tour–lịch và locale; giả host, site hoặc ID không làm lộ draft hay nội dung site khác.

### AC4 — Loại giá khỏi API khi chưa đủ Checkout

Phase 1 luôn loại giá khỏi public DTO và mọi nội dung Mini App: card/lịch/biến thể/rich text/ảnh/banner/caption/alt/share. Media hoặc nội dung tự do chưa được duyệt cho kênh phải loại khỏi projection hoặc dùng bản phù hợp đã duyệt; không chỉ CSS/regex và không sửa giá website. Không fallback sang nội dung website có giá.

### AC5 — Kiểm chứng freshness và invalidation

Quy định freshness/invalidation theo site/channel/locale; kiểm CMS publish/unpublish/đổi lịch/thứ tự/hot/special/campaign hết hạn, cache/nguồn lỗi và nội dung giá mới. Mini App không rò giá, website vẫn giữ đúng giá/nội dung/hành vi cũ.

### AC6 — Phân vùng cache và bảo vệ dữ liệu riêng

Phân vùng cache theo site/channel/locale, không cache public dữ liệu riêng; truy vấn nâng quyền vẫn giữ quyền tương đương và kiểm tra mọi relation.

## Design Notes

GET website /api/wingsgo/tour-catalog là điểm tham chiếu, không mặc định dùng trực tiếp vì phụ thuộc host và page configuration. Adapter xác định channel và site theo cấu hình trusted; CORS h5.zdn.vn chỉ kiểm soát trình duyệt, không chứng minh app. Public DTO allowlist, không mở quyền CMS REST toàn cục, không trả PII. Giá hiển thị không chứng minh còn chỗ; tạo quote luôn đọc lại authoritative state.

Chi tiết: `design.md`; thứ tự thực hiện: `execplan.md`; bằng chứng cần có: `validation.md`. Yêu cầu bổ sung từ review được ghi ở `audit-disposition.md`; AC ở overview là điều kiện nghiệm thu chính thức nếu design còn ở mức khung.

## Non-Goals

Không thay CMS, không tách app thương hiệu, không làm CRM đầy đủ/AI/eKYC/hộ chiếu; không deploy/publish hoặc gửi hồ sơ trong nhiệm vụ lập backlog này.

## Validation

- Unit parser filter/cursor/date/locale; contract projection ở hai trạng thái Checkout.
- Integration PostgreSQL fixture hai site, draft/published, lịch quá hạn, rich text có giá, foreign relation và stale cache.
- E2E đổi dữ liệu tại nguồn rồi đọc lại cả website/Mini App; không lỗi hồi quy contract catalog website.

## Evidence

Chỉ có tài liệu yêu cầu ngày 14/11/2026. Chưa có bằng chứng triển khai. Harness unit/integration/E2E/platform = **0/0/0/0**; không dùng review tài liệu hoặc sync Plane làm proof sản phẩm.
