# US-097 — Discovery và hợp đồng tích hợp v0.1

> **Cập nhật phạm vi được user duyệt 14/11/2026:** phase 1 chỉ catalog không giá và mở tư vấn OA, không giá trong mô tả/media/share. Nguồn hiện hành: `source/strategy/zalo-phase1-catalog-2026-11-14/decision.md`. Nội dung bên dưới lưu lịch sử discovery; booking/merchant/Checkout/giữ chỗ/quote và estimate 78–127 ngày công không là gate hoặc estimate phase 1. Hồ sơ chủ sở hữu/quyền/OA/privacy và duyệt nội dung vẫn cần. Chưa code hoặc nghiệm thu.

Ngày 14/11/2026. Đã thực hiện khảo sát mã nguồn và tiếp nhận xác nhận chủ sản phẩm; chưa nghiệm thu toàn bộ US.

## Bằng chứng và nguồn sự thật

| Nội dung | Kết quả | Mức bằng chứng |
| --- | --- | --- |
| Pháp nhân | CÔNG TY CỔ PHẦN DU LỊCH ĐÔI CÁNH VIỆT, mã 0109983118 | corporateRoutes.ts và website WingsGroup; chưa đối chiếu bản giấy phép còn hiệu lực |
| OA | 4142059657526524531 — Wingsgroup - Vietwings Travel | User xác nhận đã xác thực/hoạt động, người tạo Đỗ Quang Định; registry repo khớp ID |
| CRM/booking | Chưa có; email, Excel, thao tác thủ công | User xác nhận; không giả định có hệ thống ngoài để tích hợp |
| Thanh toán | VNPay | User chọn; chưa chứng minh merchant/hợp đồng/sandbox/IPN đã có |
| Catalog | GET /api/wingsgo/tour-catalog; queryWingsGoTourCatalog, published /tour, tenant wings-go, no-store | Đọc route local; chưa test runtime/staging/production |
| Lịch/giá | TourDepartures: priceFrom/currency/priceBasis/verifiedAt/expiresAt/sourceProvenance/availabilityStatus | Đọc schema local; badge open/limited không chứng minh giữ chỗ atomic |
| Triage | form-submissions/[id]/triage dùng auth, overrideAccess:false, site scope, version | Đọc route local; không phải customer history API |
| Sales status | new/contacting/won/no_answer/lost | app/src/lead-capture/triage.ts; won không đồng nghĩa đã thanh toán hoặc booking confirmed |
| VNPay implementation | Không thấy vnpay/vnp_ trong app/src và app/package.json | Tìm kiếm có giới hạn, không kết luận không có merchant bên ngoài |

Nguồn pháp nhân: app/src/wingsgroup/corporateRoutes.ts, docs/product/wingsgroup-v3-release-gates.md. OA: docs/product/shared-consultation-channel-registry.md. Không sao chép OA ID vào component; dùng registry chung. Người tạo OA không tự động là người ký/duyệt thanh toán.

## Phương án

P1 dùng nguyên API website: không chọn làm mặc định vì host/site context, cookie và anti-abuse.
P2 adapter Zalo quanh shared Payload query/operations: baseline đề xuất, ít thay đổi nhất.
P3 booking service riêng: chưa có nhu cầu/nguồn ngoài đủ chứng minh; không dựng trước.
P4 app riêng từng brand: ngoài phạm vi đã chốt.

Không mở CRM đầy đủ. Bổ sung capability nghiệp vụ trong US-102/103/104 sau review schema, không triển khai chúng trong US-097/098.

## Hợp đồng logic đề xuất (chờ duyệt nghiệp vụ)

- Channel=zalo-mini-app, brand WingsGroup; tour seller/site wings-go, legal entity dự kiến 0109983118. Thông tin seller của giao dịch được khóa trong snapshot, không lấy từ client.
- Catalog dùng nguồn published Payload chung website; DTO allowlist, không PII; partition site/channel/locale. Chưa đủ Checkout thì không trả giá cả trong rich text.
- Identity: app-scoped Zalo identity đã xác minh tại server, session riêng qua header. Không ghép tài khoản bằng phone; không dùng origin h5.zdn.vn làm auth.
- ServiceRequest: customer, site/service, tour/departure đã kiểm relation, party, consent version, source channel, public receipt. Client không được chọn customer/owner/status.
- Quote: customer/site/seller, tour/departure, party composition, currency, amount/deposit, terms version, expiresAt, staff confirmation và evidence reference. Nhân viên phải được gán site.
- Order: snapshot quote bất biến + customer acceptance/version; eligibility kiểm tra atomic khi tạo payment intent.
- PaymentAttempt: provider/merchant/environment/order/attempt, expected amount/currency, idempotency key+payload digest, provider reference. Cùng key khác payload trả conflict; callback không tin UI.
- Refund: actor có quyền, số tiền không vượt phần đã thu chưa hoàn, idempotency độc lập; requested khác refunded.
- Lỗi hợp đồng: 400 input, 401 thiếu/expired session, 403 không quyền, 404 che existence ngoài scope, 409 version/state conflict, 429 abuse, 503 provider unavailable. Không trả raw payload/secret.

## Luồng vận hành thủ công an toàn

Request received → assigned → contacting → awaiting_confirmation → quoted → closed/cancelled.
Quote draft → issued → accepted / expired / superseded / withdrawn.
Order awaiting_confirmation → payable → payment_pending → paid_pending_fulfilment → confirmed / exception / cancelled.
Payment initiated → pending → succeeded / failed / unknown; refund requested → pending → succeeded / failed.

Không map sales won sang paid. Trước quote nhân viên xác nhận nhà cung cấp, ghi mã tham chiếu và hạn hiệu lực, không upload nguyên email chứa PII. Không có reservation engine: phải chốt cơ chế bảo vệ sức chứa giữa Excel/website/Mini App. Mặc định chưa bật thanh toán nếu không chứng minh đủ điều kiện; phương án thu cọc có điều kiện cần owner duyệt wording và SLA hoàn trước khi mở. Không tự chấp thuận thu tiền khi chưa giữ được chỗ.

Sau callback server xác minh merchant/env/amount/currency/ref và chữ ký theo mode thật; unique transaction, atomic ledger update; payment đến muộn hoặc hai attempt thành công vào exception/đối soát, không tạo booking thứ hai. Redis không là ledger. Dừng thu mới vẫn tiếp nhận callback và hoàn tiền đang xử lý.

## Ma trận quyền

| Actor | Public catalog | Request/quote/order | Xác nhận giá/chỗ | Settlement/refund |
| --- | --- | --- | --- | --- |
| Khách ẩn danh | Published allowlist | Không dữ liệu riêng | Không | Không |
| Khách xác thực | Như trên | Chỉ của mình; chấp nhận quote đúng version | Không | Chỉ xem kết quả của mình |
| Sales đúng site | Nội dung được phép | Request được phân công, ghi chú nội bộ không public | Theo quyền được cấp | Không đánh dấu paid/hoàn tiền |
| Điều hành đúng site | Theo scope | Dữ liệu cần thiết | Xác nhận có audit/evidence/expiry | Không sửa ledger |
| Kế toán có quyền | Tối thiểu | Đơn cần đối soát | Không | Yêu cầu refund có quyền, không giả kết quả provider |
| Callback provider | Không | Chỉ resolve reference server-owned | Không | Chỉ sự kiện được xác minh, không quyền CMS tổng quát |

Brand khác chỉ nhận referral có consent/phạm vi cụ thể; không xem lịch sử toàn bộ khách. Super-admin là quyền kỹ thuật có audit, không thay quy trình duyệt tài chính.

## Dự toán có điều kiện, chưa là báo giá

Giả định 2 full-stack, QA bán thời gian và designer, doanh nghiệp cung cấp hồ sơ/merchant; VI trước. Dải effort sơ bộ: discovery/compliance 8–14 ngày công; UX/shell 8–14; API/auth 14–22; request/quote/ops 18–28; Checkout/reconciliation/refund 15–25; QA/hardening/handover 15–24. Tổng 78–127 ngày công, chưa tính chờ xét duyệt/hồ sơ và vòng sửa ngoài giả định. Đây là estimate người lập để thảo luận, chưa được team cam kết; không suy thành deadline bằng phép chia hai dev.

78–127 ngày công là tổng effort mọi vai trò, không riêng developer. Phân bổ theo vai trò còn chờ team duyệt; UX và QA đã nằm trong tổng, không cộng lần hai. Chi phí = tổng effort từng vai trò × đơn giá tương ứng được duyệt + hạ tầng/bảo trì + OA theo báo giá/quota + VNPay theo hợp đồng. Chưa có đơn giá nên không tạo tổng VNĐ. Estimate cần review lại khi chốt reservation/merchant/Checkout mode; giữ chỗ tự động hoặc mở rộng đối soát/refund phải ước lượng lại, không mặc nhiên nằm trong dải này.

## Exit gates còn mở

AC1 còn cần test cùng một tour/lịch/giá trên môi trường được phép. AC2 cần người phụ trách điều hành/kế toán. AC3 đã có review độc lập tại review.md, không phải phê duyệt cuối. AC4/6 cần chủ sản phẩm duyệt contract và quyền nghiệp vụ. AC5 cần nguồn lực/đơn giá/lịch được duyệt. Chưa đóng story, proof ứng dụng vẫn 0.

## Bổ sung sau review độc lập

- P1 sức chứa: vẫn là gate mở. Cần owner, nguồn xác nhận duy nhất, hạn giữ chỗ và quy trình chống bán trùng qua Excel/website/Mini App; không bật thanh toán trước khi được duyệt và kiểm chứng.
- P2 tenant: server quản lý ánh xạ app/channel → site cho phép; khóa identity bằng cặp app + user. Mọi read/write/list và relation đều kiểm cả customer lẫn site. Bộ test US-101/102 phải có giả site, truy cập chéo khách/site, session hết hạn/thu hồi. Đây là yêu cầu, chưa là test đã chạy.
- P2 thanh toán: callback trùng không phát sinh ledger lần hai; sự kiện pending/failed đến sau succeeded không hạ trạng thái. Unknown phải đối soát trước khi mở attempt mới. Cancel và callback phải được tuần tự hóa theo cùng order/version: đã trả tiền thì yêu cầu hủy đi qua nghiệp vụ refund, không ghi cancelled rồi bỏ khoản thu. Tiền đến sau hủy/hết hạn chuyển exception, không tự xác nhận tour.
- P2 refund: phần có thể hoàn = tiền thực thu trừ hoàn thành công trừ khoản đã dành cho các refund pending; kiểm atomic để chống hai yêu cầu đồng thời. Chỉ giải phóng khoản pending khi provider xác nhận thất bại dứt điểm; timeout không coi là thất bại. Contract provider và các nhánh lỗi phải được kiểm thử ở US-104.
- P3 adapter: P2 có thể tái dùng phần public an toàn của P1; không cấm mọi API website. Review này chưa kiểm runtime hoặc phê duyệt kiến trúc cuối.
