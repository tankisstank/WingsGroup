# US-107 — Thiết kế kiểm thử

## Domain Model

Dùng nguyên hợp đồng hiện hữu: site, form, submission/lead và trạng thái delivery
nếu có. Không thêm collection, field, endpoint hay thay đổi luồng multisite.
Email là dữ liệu cá nhân; không chép dữ liệu khách thật vào báo cáo.

## Application Flow

1. Người kiểm thử xác nhận domain/locale và release đang chạy của hai site.
2. Đi từ entry point tới form; ghi URL nguồn, URL đích và context hiển thị.
3. Chạy validation an toàn; gửi happy-path chỉ khi đã có allowlist/inbox QA.
4. Đối chiếu bản ghi được lưu qua quyền đọc đã cấp, kiểm tra site và context.
5. Nếu hợp đồng có email delivery, đối chiếu queue/job, Message-ID và thư thực
   nhận. Không suy ra delivery từ giao diện cảm ơn hoặc HTTP 202.
6. Ghi bằng chứng, finding và kết quả chạy lại sau bản sửa được duyệt riêng.

## Interface Contract

- URL, method, DTO, response và collection lấy từ bản production và hợp đồng
  đang dùng; không đoán endpoint từ tên component hoặc bản local.
- `mailto:` không đi qua lead API: kiểm địa chỉ/subject theo cấu hình và điều
  hướng, không gửi thư từ mail client khi chưa được phép.
- Form WingsGroup có hợp đồng name/need/consent, không mặc định phải có email.
  Nếu một entry point quảng bá thu email nhưng form không hỗ trợ, ghi finding
  để owner quyết định; không mở rộng yêu cầu sản phẩm trong US kiểm thử.
- Luồng email nội bộ và email xác nhận khách có verdict riêng. Nhánh không
  được sản phẩm cung cấp ghi N/A; nhánh bắt buộc nhưng chưa hoạt động ghi Fail
  hoặc Blocked theo bằng chứng, không đổi thành N/A để đóng story.

## Data Model

Không migration/seed. Run ID ánh xạ tới submission ID và Message-ID trong log
QA riêng nếu schema không chứa marker. Đối chiếu consent version/timestamp,
retention và source metadata khi hợp đồng form yêu cầu; không áp field của
form WingsGroup lên mọi form WingsGo.

## UI / Platform Impact

Không sửa UI. Lập matrix theo site × locale public × loại form × entry point;
kiểm desktop 1440px và mobile 390px, focus/label/keyboard, trạng thái lỗi và
loading. Mobile viewport không được báo là đã thử iOS/Safari hoặc thiết bị thật.

## Observability

Chuỗi bằng chứng: run ID → entry point → request/status đã che dữ liệu →
submission ID/site → delivery/job status → Message-ID/thư thực nhận.
Ghi giờ và release cho từng run. Không ghi raw request chứa PII/token/cookie.

## Alternatives Considered

1. Một US đa site, cùng checklist và verdict riêng mỗi site: được chọn.
2. Hai US tách site: chưa cần, làm trùng kế hoạch khi người dùng yêu cầu một US.
3. Xây newsletter hoặc script gửi hàng loạt: ngoài phạm vi và tăng rủi ro.
