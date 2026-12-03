# US-099 — Xây giao diện Mini App và hành trình WingsGo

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

Là khách Zalo, tôi muốn mở một Mini App WingsGroup và đi ngay tới tìm tour WingsGo, không phải đăng nhập hay xin quyền trước khi xem.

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

- Xây shell chung với WingsGo chủ lực
- Cho xem public trước xin quyền
- Xử lý back, deep link và lỗi mạng
- Bảo đảm khả năng tiếp cận trên Zalo
- Hiển thị catalog không giá và CTA tư vấn OA

## Acceptance Details

### AC1 — Xây shell chung với WingsGo chủ lực

Xây shell React/TypeScript dùng SDK Zalo và ZaUI, điều hướng WingsGo chủ lực cùng bốn dịch vụ khác trong một app.

### AC2 — Cho xem public trước xin quyền

Cho phép xem nội dung trước đăng nhập hoặc cấp quyền; từ chối quyền vẫn duyệt tour và đọc điều kiện bình thường.

### AC3 — Xử lý back, deep link và lỗi mạng

Giữ trạng thái lọc khi quay lại, xử lý deep link sai, loading, rỗng, mạng lỗi và retry không tạo hành động trùng.

### AC4 — Bảo đảm khả năng tiếp cận trên Zalo

Bảo đảm safe area, cỡ chữ, tương phản, focus và trình đọc màn hình trên Zalo iOS/Android; không nhúng website để giả Mini App.

Theo quyết định ngày 22/11/2026, đợt nghiệm thu này bỏ qua kiểm thử Android và ca Zalo không mở được OA trên iPhone.

### AC5 — Hiển thị catalog không giá và CTA tư vấn OA

Theo quyết định user ngày 14/11/2026: phase 1 chỉ catalog và tư vấn OA, không giá kể cả mô tả/media/share, không booking/giữ chỗ/payment. Không có form, phone permission hoặc customer history trong bản tối thiểu. CTA mở OA đúng registry, có lỗi/fallback an toàn; không điều hướng web thanh toán.

## Design Notes

Frontend Zalo riêng, không thay theme/route website. API contract lấy từ US-097/100; khách vào từ QR/deep link chỉ nhận mã public đã kiểm tra, không token/PII trong URL. Chế độ thương mại do backend xác nhận, không chỉ ẩn nút ở UI. US-098 phải đủ quyền trước khi dùng tài khoản/app thật.

Chi tiết: `design.md`; thứ tự thực hiện: `execplan.md`; bằng chứng cần có: `validation.md`. Yêu cầu bổ sung từ review được ghi ở `audit-disposition.md`; AC ở overview là điều kiện nghiệm thu chính thức nếu design còn ở mức khung.

## Non-Goals

Không thay CMS, không tách app thương hiệu, không làm CRM đầy đủ/AI/eKYC/hộ chiếu; không deploy/publish hoặc gửi hồ sơ trong nhiệm vụ lập backlog này.

## Validation

- E2E vào từ trang đầu và deep link; back giữ filter; offline/timeout/empty/error recovery.
- Thử từ chối quyền, screen reader, touch target, cỡ chữ hệ thống, safe area hai nền tảng.
- Kiểm tra bundle không có secret và chế độ chưa đủ Checkout không lộ giá trong payload/UI.

## Evidence

Chỉ có tài liệu yêu cầu ngày 14/11/2026. Chưa có bằng chứng triển khai. Harness unit/integration/E2E/platform = **0/0/0/0**; không dùng review tài liệu hoặc sync Plane làm proof sản phẩm.
