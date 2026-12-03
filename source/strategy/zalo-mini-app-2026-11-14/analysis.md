# WingsGroup Zalo Mini App — phân tích và phạm vi backlog

> **Cập nhật phạm vi được user duyệt 14/11/2026:** phase 1 chỉ catalog không giá và mở tư vấn OA, không giá trong mô tả/media/share. Nguồn hiện hành: `source/strategy/zalo-phase1-catalog-2026-11-14/decision.md`. Nội dung bên dưới lưu lịch sử discovery; booking/merchant/Checkout/giữ chỗ/quote và estimate 78–127 ngày công không là gate hoặc estimate phase 1. Hồ sơ chủ sở hữu/quyền/OA/privacy và duyệt nội dung vẫn cần. Chưa code hoặc nghiệm thu.

Ngày lập: **14/11/2026**. Chỉ lập kế hoạch; không đăng ký tài khoản, code, nộp duyệt hoặc phát hành.

## 1. Quyết định sản phẩm

- Một Mini App cấp **WingsGroup**; **WingsGo tìm tour và đặt dịch vụ** là hành trình chủ lực.
- Website và Mini App dùng chung nguồn tour, lịch và giá; frontend Zalo riêng, React/TypeScript + `zmp-sdk` + ZaUI theo hướng nghiên cứu đề xuất.
- Giữ Payload-first, site-aware; PostgreSQL là dữ liệu bền vững, Redis chỉ cache/KV. Không nhân bản CMS/tour sang một database Mini App độc lập.
- Đặt dịch vụ là mục tiêu backlog, **không tự chuyển sang bản tư vấn** để tránh Checkout. Nếu Checkout hoặc vận hành chưa sẵn sàng: chưa mở bán; chỉ phát hành bản tư vấn sau khi chủ sản phẩm xác nhận phạm vi riêng, không giá/đơn/thanh toán.
- Chưa tách app theo thương hiệu. Xem xét lại khi khác pháp nhân, đội vận hành hoặc ranh giới dữ liệu khách hàng; app chung không có nghĩa mọi nhân viên thấy mọi khách hàng.
- WingSide (`wing-side`) là thương hiệu inbound trong repo; không mặc định là tour nội địa như một số đoạn nghiên cứu. Hồ sơ pháp lý phải dựa trên dịch vụ/pháp nhân thực tế.

## 2. Đối chiếu nghiên cứu với repo

| Nghiên cứu / giả định | Bằng chứng đọc tại repo | Hệ quả lập kế hoạch |
| --- | --- | --- |
| CMS/API chưa xác minh | Kiến trúc 18/19/20 xác định Next.js + Payload, multisite; app đã tồn tại | Không mở dự án CMS mới; khảo sát khả năng dùng lại, không mặc định sẵn sàng cho Zalo |
| Cần API tìm tour | `app/src/app/(payload)/api/wingsgo/tour-catalog/route.ts` có GET, pagination, locale, site `wings-go`, `/tour` published và `queryWingsGoTourCatalog` | Tái sử dụng nghiệp vụ catalog; chưa coi endpoint website là API Zalo hoàn chỉnh: còn host/site context, projection giá, CORS và auth |
| Cần nhận nhu cầu | `app/src/app/(payload)/api/lead-submissions/route.ts` có validation, Redis, Turnstile, trusted site context và governance | Dùng lại validation/persistence phù hợp, không tắt chống spam/kiểm soát nguồn website để nhận request Zalo |
| Cần quản trị xử lý | Có route `api/form-submissions/[id]/triage` trong inventory hiện có; chưa audit toàn bộ flow | Xác minh quyền, owner, lịch sử, SLA và mapping trạng thái trước khi bổ sung UI |
| Có tour/giá không đồng nghĩa có booking | Repo có TourProducts, TourDepartures, DepartureVariants; chưa kiểm chứng CRM, giữ chỗ, settlement/payment gateway | Tách khảo sát khỏi cam kết tồn chỗ; phải có xác nhận nhân viên, báo giá hiệu lực trước đặt cọc |
| Tài liệu nền mô tả giai đoạn 1 | `docs/ARCHITECTURE.md` còn khung generic “no application code”; tài liệu 19 và app có kiến trúc cụ thể | Không dùng câu generic để kết luận hệ chưa có CMS; không sửa tài liệu nền ngoài phạm vi này |

Đây là **quan sát mã nguồn local**, không phải kiểm thử API production, sức chứa nhà cung cấp, OA hay giấy phép.

## 3. Kiểm tra lại nguồn Zalo

Đã mở trực tiếp ngày 14/11/2026:

- Chính sách kiểm duyệt: https://miniapp.zaloplatforms.com/documents/zalo-mini-app-censorship-policy/
- Checkout: https://docs.zaloplatforms.com/docs/MA/checkoutSdk/intro
- Gọi API: https://docs.zaloplatforms.com/docs/MA/intro/best-practices/call-restful-api

Phạm vi xác minh trực tiếp: mục 8 chính sách xác nhận Mini App có thanh toán phải tích hợp Checkout; khi chưa dùng Checkout thì không hiển thị giá và chuyển mua/thanh toán sang Liên hệ/Tư vấn. Checkout có quy trình xử lý server, phương án toàn diện/tùy chỉnh; Call API yêu cầu truyền xác thực bằng header thay cookie và cấu hình CORS origin Zalo. Đây là **không phát giá/đơn/thanh toán khi chưa đủ điều kiện Checkout**; không tự đổi phạm vi sang tư vấn. CORS không thay auth; origin chung `h5.zdn.vn` không chứng minh danh tính app/khách/site. Policy cũng nêu LCP dưới 2,5 giây và PageLoad dưới 1,5 giây; cần đo theo môi trường thật, kiểm tra lại trước release.

Không khẳng định phí/quota OA, thời gian duyệt, giấy phép, hiệu lực/chuyển tiếp pháp luật hoặc ngưỡng hiệu suất đã được audit đầy đủ. Giao US-098/106 kiểm tra nguồn hiện hành và hồ sơ thật. Không chốt số tiền hoặc ngày ra mắt từ nghiên cứu.

## 4. Kiến trúc dự kiến, chờ discovery và review

```text
Website hiện có ─────────┐
                       ├─ shared tour queries / published content ─ Payload / PostgreSQL
Mini App Zalo ─ HTTPS ─ API boundary theo channel/site/khách
                       ├─ xác thực Zalo server-side, session riêng
                       ├─ nhu cầu → nhân viên → báo giá/đủ điều kiện → đơn
                       └─ Checkout → callback/notify đã xác minh → đối soát bền vững
OA liên kết ─ quyền/hạn mức thực tế ─ chăm sóc khách, không thay nguồn trạng thái đơn
```

Không quyết định tên Collection, migration, cổng thanh toán hoặc chế độ Checkout trong đợt lập backlog. US-097 phải so sánh dùng lại vận hành hiện có, mở rộng Payload tối thiểu, adapter hệ thống ngoài và tách booking service khi thật sự cần. Trước khi thay schema/multisite phải có tham vấn Codex và xác nhận chủ sản phẩm nếu còn lựa chọn ảnh hưởng nghiệp vụ.

### Invariant nghiệp vụ/bảo mật

1. Xem nội dung công khai không cần đăng nhập/xin số điện thoại. Chỉ xin theo hành động liên hệ/đặt dịch vụ; từ chối quyền không chặn xem tour.
2. Backend xác minh danh tính, token, tenant, chủ sở hữu từng bản ghi. Không tin `site`, giá, trạng thái thanh toán hay customer ID từ client.
3. Form gửi thành công = **đã tiếp nhận**, không phải giữ chỗ. Quote có phiên bản, tiền tệ, số tiền, điều kiện, hạn dùng và căn cứ nhân viên xác nhận chỗ.
4. Đặt cọc chỉ khi điều kiện đơn/quote còn hiệu lực. Xử lý cạnh tranh hết hạn/đổi giá/hủy/thu tiền đến muộn; tiền đã nhận không tự biến thành booking thành công.
5. Chữ ký/hợp đồng callback theo tài liệu provider; idempotency bền vững PostgreSQL, unique transaction và cập nhật atomic. Redis không phải sổ đối soát.
6. Không giữ secret/token/PII trong client, URL hay log. Phạm vi consent chia sẻ liên thương hiệu phải minh bạch, tối thiểu dữ liệu, có retention/xóa/thu hồi theo yêu cầu được duyệt.
7. Không thu hộ chiếu/eKYC trong MVP. Không dùng email/chat cá nhân làm nơi lưu hồ sơ nhạy cảm.
8. Không tự điều hướng sang website thanh toán để né Checkout. Thông báo OA thất bại không làm mất request/đơn hay đổi trạng thái thanh toán.

## 5. Epic và thứ tự US

**E11 — Xây kênh Zalo Mini App chung WingsGroup** thuộc project **Nền tảng lõi WingsGroup**. Không tạo site/project riêng chỉ để chứa backlog.

| US | Kết quả | Phụ thuộc kỹ thuật |
| --- | --- | --- |
| US-097 | Khảo sát nền tảng và chốt hợp đồng tích hợp | Đầu vào repo/nghiên cứu |
| US-098 | Chuẩn bị chủ sở hữu, OA và hồ sơ tuân thủ | 097; hồ sơ doanh nghiệp |
| US-099 | Xây shell Mini App và hành trình WingsGo | 097; 098 trước kết nối tài khoản thật |
| US-100 | Cấp API tour/lịch/giá dùng chung, an toàn theo kênh | 097 |
| US-101 | Xác thực khách và xin số điện thoại đúng ngữ cảnh | 097, 098 |
| US-102 | Tiếp nhận nhu cầu và theo dõi xử lý | 099, 100, 101 |
| US-103 | Xác nhận chỗ, báo giá và tạo đơn đủ điều kiện | 097, 102 |
| US-104 | Thu đặt cọc qua Checkout và đối soát | 098, 101, 103; provider được duyệt |
| US-105 | Giới thiệu dịch vụ hệ sinh thái và kết nối OA | 098, 099, 101, 102 |
| US-106 | Kiểm thử, chuẩn bị xét duyệt và bàn giao vận hành | 097–105, review độc lập |

Dependencies là thứ tự kỹ thuật trong docs, **không tự gán quan hệ dependency/reviewer Plane**. Owner mặc định tracking `c0508g`; chưa phải phân bổ đội dự án.

## 6. Gates, ngân sách và lịch

- G0 (097): inventory nguồn thật + lựa chọn tích hợp + state machine + effort được review. Không làm lại CMS.
- G1 (098): pháp nhân/quyền thương hiệu/giấy phép/OA/permission/Checkout provider có bằng chứng hoặc blocker rõ ràng. Không tạo tài khoản trước khi được ủy quyền.
- G2 (100–103): nguồn giá/lịch, quyền customer/site, nhân viên xác nhận và quote version vượt kiểm thử âm/cạnh tranh. Chưa được nhận tiền chỉ vì UI có đơn.
- G3 (104): approved Checkout + sandbox end-to-end + callback giả/trùng/đến muộn + đối soát/hoàn tiền, rollback an toàn. Không cam kết giữ chỗ khi inventory chưa đáng tin.
- G4 (106): thiết bị Zalo iOS/Android thật, performance theo tiêu chí nền tảng được kiểm tra lại, bảo mật/regression website, tài liệu vận hành và release review. Nộp hồ sơ/publish/deploy cần ủy quyền riêng.

Ước lượng 2,5–4 tháng trong báo cáo **chỉ áp dụng hướng tư vấn và các giả định nhân sự/hồ sơ được nêu**, không dùng cho phạm vi đặt cọc. Ngân sách tách phát triển, hạ tầng/bảo trì, OA/tin nhắn, phí thanh toán; chỉ dự toán sau 097/098.

Harness `planned`, proof **0/0/0/0**, Plane **Kế hoạch** vì chưa có timeline triển khai được duyệt. `start_date` và `target_date` **14/11/2026** là checkpoint lập backlog theo hợp đồng tracking, không phải deadline phát triển; ghi rõ ở Epic và mọi US/task con. Không đóng bất kỳ story triển khai nào trong đợt này.

## 7. Provenance

Đầu vào người dùng: `C:/Users/VIETD/.openmausbot/task-workspaces/901f098b-4e73-413a-93e5-3a06ee44a1c7/f473c174-c1fe-4d1e-a215-6f3a874e3e9f/zalo-mini-app-wings-research.md`.

SHA256: `851A3510FEE5FFC8841FB81D0067CFB4F7CC1ADD9C4D14764E039A0AEB6C0651`.

Không sửa báo cáo gốc. Kế hoạch thực thi: `docs/stories/epics/E11-zalo-mini-app/overview.md`; kết quả tham vấn và kiểm tra trong thư mục tài liệu nguồn này.
