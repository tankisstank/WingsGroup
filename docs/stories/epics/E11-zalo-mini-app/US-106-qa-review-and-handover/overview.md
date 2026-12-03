# US-106 — Kiểm thử Mini App và chuẩn bị hồ sơ xét duyệt

## Phạm vi hiện hành — user duyệt 14/11/2026

**Phase 1: catalog không giá và tư vấn OA.** AC trong overview này áp dụng thay các gate booking/payment cũ.

Nguồn: `source/strategy/zalo-phase1-catalog-2026-11-14/decision.md`. Không giá ở DTO, mô tả, ảnh/banner hoặc share; không đơn/giữ chỗ/thanh toán. Bản tối thiểu chỉ mở OA, không form/phone/customer history. Design/execplan/validation và discovery cũ có customer/quote/payment là lịch sử hoặc yêu cầu phase sau; không dùng chúng làm gate phase 1. Không coi đồng ý phạm vi là nghiệm thu hoặc ủy quyền phát hành. Proof ứng dụng giữ 0/0/0/0.


## Status

planned

## Lane

high-risk

## Product Contract

Là chủ sản phẩm và vận hành, tôi cần bằng chứng catalog không giá → tư vấn OA, an toàn nội dung/dữ liệu và hồ sơ đầy đủ trước khi quyết định nộp duyệt phase 1.

Chỉ lập backlog ngày 14/11/2026; chưa code/tạo tài khoản/nộp duyệt/phát hành. Plane: **Kế hoạch**, owner tracking mặc định `c0508g`. Ngày start/target **2026-11-14** là checkpoint soạn backlog, không phải deadline triển khai; timeline và nhân sự chờ duyệt.

## Relevant Product Docs

- `source/strategy/zalo-mini-app-2026-11-14/analysis.md`
- `source/strategy/zalo-mini-app-2026-11-14/audit-disposition.md`
- `docs/stories/epics/E11-zalo-mini-app/overview.md`
- `source/strategy/19 Kiến trúc đề xuất nội bộ WingsTravel Payload.md`

## Dependencies

Phase 1: US-097, US-098, US-099, US-100, US-105. US-101..104 không chặn release catalog/OA; phase 2 cần kế hoạch kiểm thử/release riêng.

Đây là thứ tự kỹ thuật trong docs, không tự gán reviewer/dependency trên Plane.

## Acceptance Criteria

- Kiểm thử hành trình thật trên iOS và Android
- Kiểm chứng bảo mật và regression website
- Đo hiệu suất và dự phòng vòng nộp lại
- Chuẩn bị hồ sơ và review trước release
- Bàn giao runbook và kiểm soát ủy quyền
- Gắn owner và bằng chứng cho mọi gate

## Acceptance Details

### AC1 — Kiểm thử hành trình thật trên iOS và Android

Chạy xem/lọc/chi tiết tour và promotion/hot/special → mở OA → quay lại trên Zalo iOS/Android thật, không xin phone/login. Kiểm back/deep link/mạng lỗi/OA lỗi; không rò giá trong text/media/share và không tuyên bố đã giữ chỗ.

### AC2 — Kiểm chứng bảo mật và regression website

Đạt kiểm thử public site/relation/locale isolation, draft/PII/secret, allowlist không giá, campaign hết hạn, thay nội dung CMS, cache và regression website còn nguyên giá. Customer/session/payment tests chuyển phase 2, không ghi giả là đã đạt.

### AC3 — Đo hiệu suất và dự phòng vòng nộp lại

Đo hiệu suất cold/warm và mạng đại diện theo ngưỡng Zalo kiểm tra lại; lưu số đo, thiết bị, phiên bản và kế hoạch sửa/nộp lại.

### AC4 — Chuẩn bị hồ sơ và review trước release

Hoàn thiện checklist chủ sở hữu/quyền/OA/privacy/điều khoản/nội dung không giá và Codex release review. Checklist Checkout/merchant chỉ cho phase 2. Xử lý findings phase 1 trước đóng story, không tự coi đã được Zalo duyệt.

### AC5 — Bàn giao runbook và kiểm soát ủy quyền

Bàn giao runbook biên tập/catalog/OA, giám sát/rollback và QR/OA entry plan; không có đối soát/hoàn tiền trong release này. Nộp duyệt/publish/deploy chỉ sau ủy quyền riêng.

### AC6 — Gắn owner và bằng chứng cho mọi gate

Ghi requirement→evidence→môi trường/ngày→owner→approver→blocker đúng phase 1; phase 2 được đánh dấu chưa triển khai, không xóa gate thanh toán tương lai hoặc đóng toàn Epic khi còn planned.

## Design Notes

Không đánh dấu Hoàn tất vì file nghiên cứu hoặc HTTP 200. Review trước đóng story và trước phát hành phải là Codex độc lập với đủ schema/API/test evidence. Với backend Oracle ARM64 phải theo runbooks hiện có, provenance/immutable image/native checks/performance gate; không restart shared services trong nhiệm vụ lập backlog này. Rollback frontend không rollback/xóa các giao dịch đã settle.

Chi tiết: `design.md`; thứ tự thực hiện: `execplan.md`; bằng chứng cần có: `validation.md`. Yêu cầu bổ sung từ review được ghi ở `audit-disposition.md`; AC ở overview là điều kiện nghiệm thu chính thức nếu design còn ở mức khung.

## Non-Goals

Không thay CMS, không tách app thương hiệu, không làm CRM đầy đủ/AI/eKYC/hộ chiếu; không deploy/publish hoặc gửi hồ sơ trong nhiệm vụ lập backlog này.

## Validation

- Thiết bị vật lý iOS/Android, webview Zalo, quyền từ chối, mạng chậm/mất mạng, cỡ chữ/screen reader.
- Provider sandbox end-to-end + PostgreSQL concurrency/restart/reconciliation; xác nhận giới hạn nếu sandbox khác production.
- Đọc log/evidence mới, API Plane/Harness vẫn Pending tới khi có proof thật; owner nghiệm thu riêng sau bàn giao.

## Evidence

Chỉ có tài liệu yêu cầu ngày 14/11/2026. Chưa có bằng chứng triển khai. Harness unit/integration/E2E/platform = **0/0/0/0**; không dùng review tài liệu hoặc sync Plane làm proof sản phẩm.
