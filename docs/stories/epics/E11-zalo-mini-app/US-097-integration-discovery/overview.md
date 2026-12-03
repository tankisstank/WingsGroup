# US-097 — Khảo sát nền tảng và chốt tích hợp Mini App

## Phạm vi hiện hành — user duyệt 14/11/2026

**Phase 1: catalog không giá và tư vấn OA.** AC trong overview này áp dụng thay các gate booking/payment cũ.

Nguồn: `source/strategy/zalo-phase1-catalog-2026-11-14/decision.md`. Không giá ở DTO, mô tả, ảnh/banner hoặc share; không đơn/giữ chỗ/thanh toán. Bản tối thiểu chỉ mở OA, không form/phone/customer history. Design/execplan/validation và discovery cũ có customer/quote/payment là lịch sử hoặc yêu cầu phase sau; không dùng chúng làm gate phase 1. Không coi đồng ý phạm vi là nghiệm thu hoặc ủy quyền phát hành. Proof ứng dụng giữ 0/0/0/0.


## Status

in_progress

## Lane

high-risk

## Product Contract

Là chủ sản phẩm, tôi cần chốt nguồn catalog/promotion/hot/special và hành trình tư vấn OA không giá, dùng lại CMS, không đặt dịch vụ trong phase 1.

Đã bắt đầu discovery ngày 14/11/2026; chưa code/tạo tài khoản/nộp duyệt/phát hành. Plane: **Đang thực hiện**, owner tracking mặc định `c0508g`. Ngày start/target **2026-11-14** là checkpoint soạn backlog, không phải deadline triển khai; timeline và nhân sự chờ duyệt.

## Relevant Product Docs

- `source/strategy/zalo-mini-app-2026-11-14/analysis.md`
- `source/strategy/zalo-mini-app-2026-11-14/audit-disposition.md`
- `docs/stories/epics/E11-zalo-mini-app/overview.md`
- `source/strategy/19 Kiến trúc đề xuất nội bộ WingsTravel Payload.md`

## Dependencies

Không có US mới đi trước; dùng nghiên cứu và repo hiện có.

Đây là thứ tự kỹ thuật trong docs, không tự gán reviewer/dependency trên Plane.

## Acceptance Criteria

- Khảo sát nguồn CMS, API, tour, lịch và giá
- Xác minh CRM, tồn chỗ, thanh toán và OA
- So sánh phương án và review tích hợp
- Chốt hợp đồng dữ liệu và trạng thái nghiệp vụ
- Lập dự toán có giả định và chờ duyệt lịch
- Chốt quyền theo kênh, site và pháp nhân

## Acceptance Details

### AC1 — Khảo sát nguồn CMS, API, tour, lịch và giá

Kiểm kê CMS, API, tour, lịch và giá bằng bằng chứng đọc thật; phân biệt mã local, staging và production.

### AC2 — Xác minh CRM, tồn chỗ, thanh toán và OA

Ghi nhận vận hành thủ công, OA và người phụ trách nội dung/tư vấn; merchant, booking và giữ chỗ chuyển phase 2, không chặn phase 1. Chưa xác minh quyền OA bằng dashboard phải ghi rõ.

### AC3 — So sánh phương án và review tích hợp

So sánh dùng lại API, adapter dùng chung nghiệp vụ, service booking và app riêng; lưu review Codex trước chốt kiến trúc.

### AC4 — Chốt hợp đồng dữ liệu và trạng thái nghiệp vụ

Chốt contract public channel/site/locale cho catalog và CMS promotion/hot/special, không giá ở DTO/text/media/share; hành trình xem tour → mở OA, không tạo request/order. Contract customer/quote/payment cũ để phase sau; không thêm schema khi chưa cần.

### AC5 — Lập dự toán có giả định và chờ duyệt lịch

Lập lại dự toán catalog/tư vấn với giả định biên tập nội dung, nhân sự, hồ sơ và OA; không dùng estimate booking/payment cũ hoặc trừ cơ học. Chỉ cam kết lịch khi chủ sản phẩm phê duyệt.

### AC6 — Chốt quyền theo kênh, site và pháp nhân

Chốt ma trận app/channel–site–brand–pháp nhân–editor/OA owner, quyền nội dung public và quan hệ CMS. Identity/customer records chưa triển khai; không lấy host/CORS làm bằng chứng quyền.

## Design Notes

Ưu tiên adapter kênh quanh shared queries Payload thay vì scrape website hoặc API CMS mở rộng quyền. Phải kiểm tra getCurrentSite/proxy của catalog và trust boundary lead hiện có. Nội dung, inventory và payment ledger có chủ nguồn khác nhau; ghi rõ nơi authoritative. Không biến nghiên cứu này thành CRM đầy đủ.

Chi tiết: `design.md`; thứ tự thực hiện: `execplan.md`; bằng chứng cần có: `validation.md`. Yêu cầu bổ sung từ review được ghi ở `audit-disposition.md`; AC ở overview là điều kiện nghiệm thu chính thức nếu design còn ở mức khung.

## Non-Goals

Không thay CMS, không tách app thương hiệu, không làm CRM đầy đủ/AI/eKYC/hộ chiếu; không deploy/publish hoặc gửi hồ sơ trong nhiệm vụ lập backlog này.

## Validation

- Đọc schema/API/query, route catalog/lead và triage đang dùng, che dữ liệu cá nhân trong evidence.
- Đối chiếu một tour/lịch/giá cùng nguồn giữa website và dự kiến Mini App; tài liệu nào chưa được chạy thật phải gắn nhãn.
- Reviewer độc lập xác nhận không có thiết kế vượt site/customer và không dùng Redis làm ledger.

## Evidence

Đã có khảo sát mã local, xác nhận của user, bản hợp đồng nháp và review độc lập tại source/strategy/zalo-discovery-2026-11-14/. Chưa nghiệm thu hoặc kiểm thử runtime. Harness unit/integration/E2E/platform = **0/0/0/0**; không dùng review tài liệu hoặc sync Plane làm proof sản phẩm.


## Discovery execution — 14/11/2026

User đã xác nhận pháp nhân theo WingsGroup, OA 4142059657526524531 đã xác thực/hoạt động, chưa CRM/booking (email/Excel), chọn VNPay. Đã khảo sát local và soạn discovery + compliance tại source/strategy/zalo-discovery-2026-11-14/. Phần Evidence/backlog phía trên là lịch sử trước khi bắt đầu. Hiện Đang thực hiện, chưa nghiệm thu, proof ứng dụng vẫn 0. Chờ hồ sơ pháp lý thực, merchant/mode Checkout, owner vận hành và phê duyệt hợp đồng/dự toán. Không tạo tài khoản/nộp hồ sơ/deploy.
