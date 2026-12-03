# US-098 — Hồ sơ chuẩn bị, chưa đủ điều kiện nộp

> **Cập nhật phạm vi được user duyệt 14/11/2026:** phase 1 chỉ catalog không giá và mở tư vấn OA, không giá trong mô tả/media/share. Nguồn hiện hành: `source/strategy/zalo-phase1-catalog-2026-11-14/decision.md`. Nội dung bên dưới lưu lịch sử discovery; booking/merchant/Checkout/giữ chỗ/quote và estimate 78–127 ngày công không là gate hoặc estimate phase 1. Hồ sơ chủ sở hữu/quyền/OA/privacy và duyệt nội dung vẫn cần. Chưa code hoặc nghiệm thu.

14/11/2026. Không phải tư vấn pháp lý hoặc xác nhận giấy phép còn hiệu lực.

## Identity register

- Đơn vị theo lựa chọn của user và nguồn WingsGroup: CÔNG TY CỔ PHẦN DU LỊCH ĐÔI CÁNH VIỆT (VIETWINGS.,JSC), mã doanh nghiệp/MST 0109983118.
- Nguồn repo corporateRoutes.ts và website wingsgroup.vn hiển thị giấy phép 01-2336/2023/TCDL-GP LHQT; đại diện Giám đốc Phạm Nguyễn Quân. Đây là public identity, chưa kiểm bản hồ sơ/chữ ký/hiệu lực hiện tại.
- OA ID phải lưu dạng string: 4142059657526524531; Wingsgroup - Vietwings Travel; Doanh nghiệp, Đang hoạt động; người tạo Đỗ Quang Định. User xác nhận đã xác thực, registry repo khớp. Chưa vào dashboard kiểm quyền quản trị/liên kết Mini App.
- CRM/booking: user xác nhận không có, vận hành email/Excel. Payment hướng VNPay; chưa rõ đã ký merchant hay chỉ chọn provider.

## Checklist bàn giao bằng chứng

| Hồ sơ / quyết định | Đã có | Còn cần | Người xác nhận |
| --- | --- | --- | --- |
| Pháp nhân | Tên/mã theo public identity | Bản đăng ký còn hiệu lực trong kho bảo mật, phạm vi ký | Đại diện pháp nhân, chưa chỉ định người bàn giao |
| Giấy phép ngành nghề | Số public | Bản giấy phép/phạm vi dịch vụ/hiệu lực; quyền thương hiệu | Pháp lý doanh nghiệp |
| OA | ID + user xác nhận hoạt động/xác thực | Evidence dashboard đã che PII; admin hiện hành, người được ủy quyền liên kết | Đầu mối OA; không mặc định người tạo có mọi quyền |
| Zalo App/Mini App | Chưa xác nhận | Có sẵn hay chưa, owner/admin và ủy quyền tạo/nộp | Đại diện doanh nghiệp |
| VNPay | Provider được chọn | Tình trạng hợp đồng, merchant đúng pháp nhân, sandbox, phương thức, settlement/refund, đầu mối | Kế toán + kỹ thuật merchant |
| Checkout | Nguồn chính thức có VNPay | Chọn mode, phê duyệt và trách nhiệm quản lý secret | Owner doanh nghiệp + Zalo |
| Vận hành | Email/Excel | Người xác nhận chỗ/giá, hạn quote, SLA xử lý/hoàn | Điều hành + kế toán |
| Privacy/điều khoản | Bản khung dưới đây | Legal review, retention cụ thể, liên hệ quyền dữ liệu | Pháp lý + chủ sản phẩm |
| Ngân sách | Khung estimate discovery | Báo giá OA/VNPay, nhân sự/đơn giá/hạ tầng | Chủ sản phẩm |

Không commit giấy tờ định danh, bản giấy phép có PII, merchant secret hoặc token. Chỉ ghi mã hồ sơ và liên kết kho có ACL.

## Checkout decision memo

Nguồn đọc 14/11/2026: https://docs.zaloplatforms.com/docs/MA/checkoutSdk/intro (trang ghi cập nhật 9/11/2026). Có giải pháp toàn diện hỗ trợ VNPay; custom dành cho đối tác có luồng sẵn và cần nền tảng kiểm duyệt. User chưa cung cấp bằng chứng luồng sẵn: ưu tiên đánh giá toàn diện, chưa chốt mode hoặc giao secret cho bên nào. Tài liệu VNPay sandbox https://sandbox.vnpayment.vn/apis/docs/thanh-toan-pay/pay.html bị timeout lần kiểm tra này; không đoán chữ ký, đơn vị amount hoặc cấu trúc IPN. Đây là gate cần mở lại trước US-104.

Không dùng return URL/browser success thay kết quả server, không tự triển khai redirect ra web để bỏ Checkout. VNPay được lựa chọn không có nghĩa merchant đã được duyệt hoặc đã bật thanh toán.

## Privacy notice — bản nháp không xuất bản

Đơn vị xử lý dự kiến: CÔNG TY CỔ PHẦN DU LỊCH ĐÔI CÁNH VIỆT, MST 0109983118. Kênh yêu cầu quyền dữ liệu: [cần doanh nghiệp xác nhận địa chỉ/đầu mối; không tự dùng email công khai làm DPO].

Chúng tôi xử lý định danh Zalo đã xác minh, thông tin liên hệ bạn cho phép, nhu cầu chuyến đi và dữ liệu giao dịch cần thiết để tư vấn, báo giá, phục vụ yêu cầu và đối soát. Xem tour không yêu cầu cung cấp số điện thoại. Bạn có thể từ chối quyền không liên quan mà vẫn xem nội dung.

Thông tin được cung cấp cho nhân viên được phân quyền và các nhà cung cấp phục vụ mục đích đã công bố; danh sách pháp nhân nhận, vai trò Zalo/VNPay/hosting, trường dữ liệu và nơi xử lý phải được hoàn thiện trước phát hành. Chuyển nhu cầu sang thương hiệu khác không đồng nghĩa chia sẻ toàn bộ lịch sử.

Thời hạn giữ lead chưa thành giao dịch: [chưa chốt]; chứng từ/đơn: [pháp lý xác nhận nghĩa vụ và thời hạn]; log/backups/exports: [chưa chốt]. Chỉ triển khai retention sau khi duyệt lịch xóa/ẩn danh và ngoại lệ hợp pháp. Rút consent marketing dừng marketing tương lai; không hứa xóa ngay chứng từ phải lưu hợp pháp.

MVP không thu hộ chiếu/eKYC. Yêu cầu xem/sửa/xóa/rút đồng ý có xác minh danh tính phù hợp; không hỏi thêm dữ liệu quá mức. Quy trình sự cố, processor và chuyển dữ liệu cần pháp lý duyệt riêng.

## Consent UX nháp

1. Dịch vụ: “Tôi đồng ý để đơn vị vận hành liên hệ và xử lý thông tin tôi cung cấp cho yêu cầu tư vấn này, theo thông báo quyền riêng tư.” Hiển thị trước submit, không tick sẵn.
2. Marketing tùy chọn: “Tôi muốn nhận thông tin ưu đãi qua kênh tôi chọn.” Không gắn bắt buộc với dịch vụ, không tick sẵn.
3. Referral: nêu rõ dịch vụ/pháp nhân nhận và dữ liệu được chuyển; xin xác nhận riêng nếu phạm vi/mục đích thay đổi.

Lưu noticeVersion, purpose, lựa chọn grant/deny/withdraw, thời điểm, channel và customer; không raw token. SDK phone permission không tự thay consent cho mọi mục đích.

## Điều khoản dịch vụ nháp

Xem tour và gửi nhu cầu không giữ chỗ. Giá catalog chỉ tham khảo khi đủ điều kiện hiển thị; báo giá chính thức có phiên bản, hạn dùng, số khách, khoản gồm/không gồm và điều kiện thay đổi/hủy. Nhân viên xác nhận khả năng phục vụ trước khi mở bước đặt cọc.

Số tiền đặt cọc, hạn thanh toán và điều kiện hoàn phải hiện rõ trên báo giá được chấp nhận. Tiền được ghi nhận theo xác minh phía server; đã trả tiền và booking confirmed là hai trạng thái riêng. Tiền đến sau hạn hoặc mất khả năng phục vụ được xử lý theo quy trình ngoại lệ/hoàn đã được duyệt; [thời hạn và đầu mối xử lý cần xác nhận]. Không dùng câu này để cho phép thu tiền có điều kiện khi chưa được chủ sản phẩm phê duyệt.

Khiếu nại: [kênh chính thức và SLA cần xác nhận]. Không xuất bản bản nháp có placeholder. Không xác nhận US-098 hoàn tất trước legal/owner review và hồ sơ thật.

## Disposition review — pháp lý còn mở

Review độc lập: review.md. P2 privacy chưa thể đóng bằng bản nháp. Doanh nghiệp phải chỉ định người chịu trách nhiệm, hạn xử lý và mã bằng chứng duyệt cho từng nhóm: vai trò các bên; mục đích/cơ sở xử lý; retention; quyền dữ liệu; sự cố; nơi xử lý; hoàn tiền/khiếu nại. Hiện chưa có tên người nhận việc hoặc ngày cam kết; không dùng checkpoint 14/11/2026 làm hạn hoàn tất.

Checkbox dịch vụ là đề xuất UX, không phải kết luận đủ cơ sở pháp lý cho mọi xử lý. Pháp lý phải duyệt căn cứ phù hợp từng mục đích, nội dung thông báo và cách thể hiện quyền lựa chọn trước khi sử dụng. Chưa xuất bản điều khoản, tạo tài khoản hoặc nộp hồ sơ.
