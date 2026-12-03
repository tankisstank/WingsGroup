# E11 — Chốt giai đoạn 1: catalog không giá và tư vấn OA

Ngày 14/11/2026. Người dùng đồng ý phương án không hiển thị giá, kể cả mô tả/hình ảnh, và dùng Liên hệ/Tư vấn. Đây là thay đổi phạm vi được chấp thuận, không phải tự cắt scope hoặc bằng chứng Zalo đã duyệt.

## Phạm vi được chốt

- Một Mini App WingsGroup, WingsGo là hành trình chính; dùng cùng nguồn nội dung Payload với website. Không đổi CMS, schema lõi, site hoặc frontend website trong tác vụ này.
- Xem danh sách/chi tiết/chương trình/điều kiện tour; lọc điểm đến và ngày khởi hành khi có dữ liệu hợp lệ. Ngày dự kiến không phải cam kết còn chỗ.
- Hiển thị promotion, tour hot và tour đặc biệt theo lựa chọn/thứ tự/hiệu lực trong CMS hiện có, sau khi xác minh mapping. Không hardcode danh sách hoặc tự giả định tên field; không tạo CMS song song.
- Không giá trong card, chi tiết, mô tả, rich text, ảnh/banner, caption/alt text, nội dung chia sẻ hoặc dữ liệu API Mini App. Không giá gạch ngang, đặt cọc hoặc khuyến mãi quy đổi thành số tiền. Promotion chỉ dùng nội dung giới thiệu được duyệt phù hợp kênh.
- CTA: **Nhận tư vấn qua OA**, **Liên hệ nhận báo giá theo ngày khởi hành và số khách**. OA từ registry chung: ID chuỗi `4142059657526524531`, Wingsgroup - Vietwings Travel.
- Bản tối thiểu chỉ mở OA để khách chủ động trao đổi. Không thêm form, tài khoản khách, xin số điện thoại, lịch sử yêu cầu hoặc tin nhắn tự động vào phase 1; những chức năng đó vẫn giữ trong backlog sau, không bị xóa.
- Trang giới thiệu các dịch vụ hệ sinh thái và hướng dẫn chuẩn bị dùng nội dung đã được duyệt; không tự mở booking dịch vụ khác.

## Không thuộc giai đoạn 1

Giá công khai, báo giá/đơn hàng trong Mini App, giữ chỗ, đặt cọc, Checkout SDK, VNPay, callback, ledger, đối soát và refund. Không dùng link/QR web thanh toán làm đường vòng. VNPay vẫn là lựa chọn cho phase 2, chưa xác nhận merchant.

Không phải làm các phần trên rồi ẩn nút. Giai đoạn 1 không xây các capability thương mại. Phase 2 phải có quyết định triển khai riêng, kiểm lại điều kiện Zalo/provider, sức chứa, pháp lý và review schema; không tự bật khi có merchant.

## Kiểm soát nội dung dùng chung

Website giữ nguyên dữ liệu/giá hiện có. Mini App nhận public DTO allowlist theo site/channel/locale, không dựa vào CSS để giấu giá. Nội dung tự do và media có giá hoặc chưa được duyệt cho kênh không đưa sang Mini App; dùng nội dung thay thế đã duyệt hoặc bỏ block/asset, không xóa giá của website.

Không coi regex/OCR là bảo đảm đầy đủ. Owner biên tập phải rà text, ảnh, link, share và nội dung mới trước khi xuất hiện trên kênh. Kiểm thử đổi/publish/unpublish/campaign hết hạn, cache lỗi và nội dung không an toàn: không fallback sang DTO/media website chứa giá. Giữ phân vùng cache và quyền site, không lộ draft/PII hoặc nội dung site khác.

## Phân kỳ backlog

| US | Giai đoạn hiện tại | Điều chỉnh |
| --- | --- | --- |
| 097 | Phase 1, đang discovery | Catalog/CMS mapping, OA và contract public; estimate mới chưa chốt |
| 098 | Phase 1, đang chuẩn bị | Pháp nhân/quyền/OA/privacy/nội dung; merchant/Checkout không chặn phase 1 |
| 099 | Phase 1, kế hoạch | Shell public, không giá/đặt mua, CTA OA |
| 100 | Phase 1, kế hoạch | Catalog + promotion/hot/special, projection không giá và regression website |
| 101 | Sau phase 1, kế hoạch | Identity/phone chỉ khi triển khai chức năng cần dữ liệu khách |
| 102 | Sau phase 1, kế hoạch | Form/yêu cầu/lịch sử, chưa bắt buộc cho CTA OA |
| 103 | Phase 2, kế hoạch | Giữ chỗ, quote và đơn hàng; không chặn release phase 1 |
| 104 | Phase 2, kế hoạch | Checkout/VNPay/đối soát; không chặn release phase 1 |
| 105 | Phase 1, kế hoạch | Nội dung và mở OA; automation/referral dữ liệu khách để sau |
| 106 | Phase 1, kế hoạch | Test catalog không giá → OA; chuẩn bị hồ sơ, chưa tự nộp/phát hành |

Phụ thuộc phase 1: 097 → 098/099/100; 098+099 → 105; 097+098+099+100+105 → 106. US-101..104 không nằm trên đường bắt buộc của phase 1. Phase trong quyết định này là phân kỳ Zalo E11, không đổi taxonomy Phase chung của toàn dự án trong Plane.

## Gate còn giữ

1. Kiểm chứng mapping CMS và dữ liệu public thực tế, lựa chọn nội dung promotion/hot/special và contract không giá; owner biên tập/OA được chỉ định.
2. Hồ sơ pháp nhân/quyền thương hiệu/dịch vụ, admin và liên kết OA/Mini App, privacy và điều khoản phù hợp vẫn cần bằng chứng/duyệt. Không coi việc bỏ thanh toán là miễn kiểm duyệt.
3. Zalo iOS/Android thật: duyệt không xin quyền, bộ lọc/back/deep link, CTA OA đúng đích và xử lý mở OA lỗi; accessibility, mạng lỗi và không rò giá trên mọi bề mặt.
4. Hồi quy website vẫn giữ đúng giá, campaign và hành vi hiện tại; kiểm isolation/cache và nội dung draft/expired.
5. Release review riêng và ủy quyền riêng cho tạo tài khoản/nộp duyệt/deploy. Không đóng toàn E11 khi phase 2 còn planned; nghiệm thu phase 1 riêng theo US liên quan.

## Dự toán và bằng chứng

Dải 78–127 ngày công trong discovery cũ thuộc phạm vi có booking/payment; không dùng làm estimate phase 1 và không trừ cơ học ngày công payment. Chờ kiểm mapping CMS, khối lượng biên tập, quyền OA và nguồn lực để ước lượng lại. Ngày start/target 14/11/2026 chỉ là checkpoint, không phải deadline.

Quyết định này và AC cập nhật trong overview các US là nguồn phạm vi hiện hành. Các design/execplan/validation và review cũ có payment là lịch sử hoặc yêu cầu phase sau, không phải gate phase 1. Proof ứng dụng vẫn 0/0/0/0. Tác vụ này chỉ cập nhật tài liệu/tracking; không sửa app hoặc publish.

## Disposition review độc lập

`review.md`, Codex CLI exit 0: không thấy P1 kiến trúc trong tài liệu; không phải release audit. Các P2 được chuyển thành gate chưa nghiệm thu:

- US-097/100 phải chỉ rõ field/site/locale/order/expiry và phiên bản text/media được duyệt. Khi CMS không đáp ứng, báo lựa chọn cần owner duyệt, không tự thêm schema hoặc sửa website.
- US-100/106 phải chốt thời hạn thu hồi DTO/media/thumbnail/share cache khi sửa/unpublish/hết hạn; bản duyệt không khớp phiên bản thì ngừng xuất bản sang kênh, không dùng bản cũ hoặc fallback website. Kiểm bằng fixture thay nội dung sau duyệt; chưa có số đo/runtime proof.
- US-098 phải có owner, artifact và tiêu chí đạt cho pháp nhân/quyền thương hiệu/dịch vụ/media/OA/privacy/terms. Rà cả log/analytics/OA thực tế: không xin phone không có nghĩa không xử lý dữ liệu.
- P3: lấy baseline website trước triển khai và kiểm lại giá/campaign/cache sau thay đổi adapter. Lượt này chỉ docs/tracking; không tạo quyền deploy/account/submission.
