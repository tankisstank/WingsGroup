# E11 — Xây kênh Zalo Mini App chung WingsGroup

## Status

Discovery US-097/098 đang thực hiện; các US triển khai vẫn planned, chưa có proof ứng dụng. Project Nền tảng lõi WingsGroup (core), owner tracking c0508g. Ngày start/target 14/11/2026 là checkpoint, không phải deadline.

## Phạm vi hiện hành — user duyệt 14/11/2026

Nguồn: `source/strategy/zalo-phase1-catalog-2026-11-14/decision.md`. Thay lựa chọn đặt dịch vụ ngay trong bản đầu bằng **catalog không giá + tư vấn OA**. Website không thay đổi giá hoặc quy trình hiện có.

Một Mini App WingsGroup, WingsGo chủ lực, cùng nguồn Payload. Danh sách/chi tiết/chương trình tour, lọc điểm đến/ngày có dữ liệu; promotion, tour hot/đặc biệt theo CMS sau khi xác minh mapping, quyền xuất bản và nội dung phù hợp kênh.

Không giá trong API, mô tả, ảnh/banner hoặc share. Không quote/đơn/giữ chỗ/đặt cọc/Checkout/VNPay hoặc link web thanh toán. Chỉ mở OA để khách chủ động tư vấn; form, identity/phone, customer history và automation để sau. Chưa tách app, làm CRM/AI/eKYC hoặc thu hộ chiếu.

## User Stories và đường phụ thuộc

| Story | Giai đoạn | Phụ thuộc kỹ thuật |
| --- | --- | --- |
| US-097 | Phase 1 discovery catalog/CMS/OA | Đầu tiên |
| US-098 | Phase 1 hồ sơ/chủ sở hữu/OA/privacy | 097 |
| US-099 | Phase 1 shell public và CTA OA | 097 |
| US-100 | Phase 1 catalog/promotion/hot/special không giá | 097 |
| US-101 | Sau phase 1: identity và phone | 097, 098 |
| US-102 | Sau phase 1: form và lịch sử yêu cầu | 099, 100, 101 |
| US-103 | Phase 2: xác nhận chỗ/quote/order | 097, 102 |
| US-104 | Phase 2: Checkout/VNPay/đối soát | 098, 101, 103 |
| US-105 | Phase 1 nội dung hệ sinh thái và mở OA | 098, 099 |
| US-106 | Phase 1 QA và chuẩn bị hồ sơ | 097, 098, 099, 100, 105 |

US-101..104 không chặn release phase 1. Giữ backlog phase sau, không đóng/xóa hoặc giả rằng đã triển khai. Giai đoạn Zalo này không đổi taxonomy Phase chung toàn dự án. Dependencies chỉ là thứ tự kỹ thuật, không tự gán reviewer/dependency trên Plane.

## Gates phase 1

1. Mapping CMS đã chứng minh, public DTO không giá, content/media duyệt theo phiên bản; stale/unpublish/expired không trả nội dung chưa duyệt hoặc fallback website.
2. Pháp nhân/quyền thương hiệu/dịch vụ/media, admin/liên kết OA, privacy/terms có owner và bằng chứng. Không thu phone vẫn rà log/analytics/OA. Merchant/Checkout không là gate phase 1.
3. Xem/lọc/tour/promotion → OA → quay lại trên Zalo iOS/Android thật, không ép quyền; lỗi OA không báo đã gửi yêu cầu hay giữ chỗ.
4. Kiểm site/relation/locale isolation, draft/PII/secret/cache; hồi quy website giữ nguyên giá/campaign và luồng cũ; review độc lập trước nghiệm thu.
5. Tạo tài khoản/nộp hồ sơ/deploy/publish cần ủy quyền riêng; tài liệu đồng ý scope không phải phê duyệt nền tảng.

Nghiệm thu phase 1 theo các US liên quan; không đóng toàn Epic khi phase 2 còn planned. Phase 2 phải chốt lại giữ chỗ, merchant, Checkout, callback/ledger/refund, quyền dữ liệu và release review riêng trước triển khai.

## Dự toán và tài liệu lịch sử

Estimate 78–127 ngày công discovery cũ bao gồm booking/payment, không áp cho phase 1; cần ước lượng lại sau mapping CMS/khối lượng biên tập/owner OA và nguồn lực. Không tự chốt ngân sách hoặc ngày ra mắt.

Source cũ `source/strategy/zalo-mini-app-2026-11-14/` và `source/strategy/zalo-discovery-2026-11-14/` giữ provenance/review; các phần payment của design/execplan/validation cũ chỉ áp phase sau. AC hiện hành nằm trong overview từng US và decision mới.

## Validation hiện tại

Chỉ cập nhật phạm vi và tracking, proof ứng dụng 0/0/0/0. Review kế hoạch tại `source/strategy/zalo-phase1-catalog-2026-11-14/review.md`; không phải release audit. Không code ứng dụng/tạo tài khoản/nộp duyệt/phát hành.

## Giới hạn Plane

API type Epic từng trả 402; E11 vẫn là work item cha (Epic logic), US con E11 và AC con US. Không đổi gói tài khoản hoặc tạo Module trùng. Khi hỗ trợ native Epic cần chuyển type riêng, giữ mã và quan hệ.
