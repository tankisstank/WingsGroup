# US-098 — Chuẩn bị chủ sở hữu và hồ sơ tuân thủ Zalo

## Phạm vi hiện hành — user duyệt 14/11/2026

**Phase 1: catalog không giá và tư vấn OA.** AC trong overview này áp dụng thay các gate booking/payment cũ.

Nguồn: `source/strategy/zalo-phase1-catalog-2026-11-14/decision.md`. Không giá ở DTO, mô tả, ảnh/banner hoặc share; không đơn/giữ chỗ/thanh toán. Bản tối thiểu chỉ mở OA, không form/phone/customer history. Design/execplan/validation và discovery cũ có customer/quote/payment là lịch sử hoặc yêu cầu phase sau; không dùng chúng làm gate phase 1. Không coi đồng ý phạm vi là nghiệm thu hoặc ủy quyền phát hành. Proof ứng dụng giữ 0/0/0/0.


## Status

in_progress

## Lane

high-risk

## Product Contract

Là người phụ trách doanh nghiệp, tôi cần xác định pháp nhân, quyền thương hiệu và hồ sơ để Mini App chung có thể xin quyền, xét duyệt đúng dịch vụ.

Đã bắt đầu chuẩn bị hồ sơ ngày 14/11/2026; chưa code/tạo tài khoản/nộp duyệt/phát hành. Plane: **Đang thực hiện**, owner tracking mặc định `c0508g`. Ngày start/target **2026-11-14** là checkpoint soạn backlog, không phải deadline triển khai; timeline và nhân sự chờ duyệt.

## Relevant Product Docs

- `source/strategy/zalo-mini-app-2026-11-14/analysis.md`
- `source/strategy/zalo-mini-app-2026-11-14/audit-disposition.md`
- `docs/stories/epics/E11-zalo-mini-app/overview.md`
- `source/strategy/19 Kiến trúc đề xuất nội bộ WingsTravel Payload.md`

## Dependencies

US-097

Đây là thứ tự kỹ thuật trong docs, không tự gán reviewer/dependency trên Plane.

## Acceptance Criteria

- Xác nhận pháp nhân, thương hiệu và dịch vụ
- Kiểm tra OA và thẩm quyền quản trị
- Chốt phạm vi tư vấn không giá và không Checkout
- Soạn hồ sơ privacy và điều khoản
- Kiểm kê hồ sơ, quyền và chi phí
- Tách consent dịch vụ và marketing

## Acceptance Details

### AC1 — Xác nhận pháp nhân, thương hiệu và dịch vụ

Xác nhận pháp nhân đứng tên, quyền dùng các thương hiệu và giấy phép đúng dịch vụ thực tế; không đồng nhất WingSide inbound với nội địa.

### AC2 — Kiểm tra OA và thẩm quyền quản trị

Kiểm tra OA đã xác thực, quyền quản trị, liên kết Mini App và nhu cầu cấp quyền; tạo tài khoản hoặc nộp hồ sơ chỉ khi được ủy quyền.

### AC3 — Chốt phạm vi tư vấn không giá và không Checkout

Ghi nhận user duyệt phase 1 không giá/đơn/giữ chỗ/thanh toán; rà nội dung và quyền cần thiết cho catalog/OA. Checkout/VNPay/merchant để phase 2, không là gate phase 1. Không mặc định được miễn hồ sơ hoặc đã được Zalo chấp thuận.

### AC4 — Soạn hồ sơ privacy và điều khoản

Soạn điều khoản, privacy và consent theo pháp nhân, mục đích, chia sẻ thương hiệu, retention/xóa; pháp lý xác nhận quy định áp dụng.

### AC5 — Kiểm kê hồ sơ, quyền và chi phí

Lập checklist hồ sơ, quyền, phí và hạn mức OA với nguồn/ngày kiểm tra; thiếu hồ sơ không được biến thành cam kết ngày phát hành.

### AC6 — Tách consent dịch vụ và marketing

Tách tư vấn do khách chủ động qua OA khỏi marketing; thông báo đúng dữ liệu thực xử lý, bên nhận, retention/quyền khách và contact do pháp lý duyệt. Phase 1 không xin phone/thu hồ sơ/form hoặc tự gửi tin; cơ chế consent có phiên bản cho form/marketing chuyển phase sau nếu được triển khai.

## Design Notes

Chỉ lưu trạng thái/xác nhận và liên kết kho bảo mật, không commit CCCD, giấy phép chứa PII hoặc secret. Các quyền doanh nghiệp/OA/Checkout phải có owner được chỉ định. Không suy diễn quan hệ giữa các văn bản pháp luật từ báo cáo nghiên cứu; cần đơn vị pháp lý xác nhận. Không thu hộ chiếu/eKYC trong MVP.

Chi tiết: `design.md`; thứ tự thực hiện: `execplan.md`; bằng chứng cần có: `validation.md`. Yêu cầu bổ sung từ review được ghi ở `audit-disposition.md`; AC ở overview là điều kiện nghiệm thu chính thức nếu design còn ở mức khung.

## Non-Goals

Không thay CMS, không tách app thương hiệu, không làm CRM đầy đủ/AI/eKYC/hộ chiếu; không deploy/publish hoặc gửi hồ sơ trong nhiệm vụ lập backlog này.

## Validation

- Review checklist với đại diện pháp nhân, vận hành OA và phụ trách pháp lý.
- Đối chiếu nguồn Zalo gốc và hồ sơ còn hiệu lực theo dịch vụ đang đăng ký.
- Kiểm tra repo/evidence không chứa khóa, hồ sơ định danh hay dữ liệu cá nhân.

## Evidence

Đã có identity register, checklist hồ sơ, bản nháp privacy/điều khoản và review độc lập tại source/strategy/zalo-discovery-2026-11-14/. Chưa có đủ hồ sơ thật hoặc phê duyệt pháp lý. Harness unit/integration/E2E/platform = **0/0/0/0**; không dùng review tài liệu hoặc sync Plane làm proof sản phẩm.


## Discovery execution — 14/11/2026

User đã xác nhận pháp nhân theo WingsGroup, OA 4142059657526524531 đã xác thực/hoạt động, chưa CRM/booking (email/Excel), chọn VNPay. Đã khảo sát local và soạn discovery + compliance tại source/strategy/zalo-discovery-2026-11-14/. Phần Evidence/backlog phía trên là lịch sử trước khi bắt đầu. Hiện Đang thực hiện, chưa nghiệm thu, proof ứng dụng vẫn 0. Chờ hồ sơ pháp lý thực, merchant/mode Checkout, owner vận hành và phê duyệt hợp đồng/dự toán. Không tạo tài khoản/nộp hồ sơ/deploy.
