# US-107: Kiểm thử thu thập email WingsGroup và WingsGo production

## Status

Đang thực hiện — đã kiểm kê giao diện production ngày 20/11/2026. Ca gửi và đối chiếu thư thực nhận đang chờ chốt inbox QA và phạm vi gửi.

## Lane

high-risk — dữ liệu liên hệ cá nhân, consent, email delivery và cô lập multisite.

## User Story

Là người phụ trách vận hành/marketing, tôi muốn kiểm tra đầu-cuối tất cả luồng
thu thập email đang công khai trên WingsGroup và WingsGo production để biết
khách gửi thông tin thành công, dữ liệu được lưu đúng site và đội phụ trách
nhận được thông báo đúng nơi, không thất lạc hoặc lộ thông tin khách hàng.

## Tracking

- Owner mặc định: `c0508g`; chưa chỉ định reviewer.
- Plane: project `Nền tảng lõi WingsGroup`, Epic `E09`, module `Go-live Review`,
  label `uat`. Một US bao phủ hai site, tham chiếu E07 cho WingsGo, không tạo
  bản sao ở project WingsGo.
- Ngày tạo/checkpoint: `2026-11-16`; chưa có lịch chạy hoặc hạn giao được duyệt.
  `start_date` và `target_date` cùng ngày này chỉ phục vụ tracking, không phải
  cam kết hoàn thành UAT trong ngày.
- Harness: `in_progress`, proof `unit/integration/e2e/platform = 0/0/0/0`. Đã có bằng chứng kiểm kê public.

## Current Behavior

Tài liệu hiện có mô tả contact/lead intake, consent và email liên hệ ở footer.
US-064 có engineering proof nhưng vẫn ghi nhận các gate runtime/delivery;
không suy ra production hiện tại đã thu email hoặc gửi email thành công.
Chưa kiểm kê entry point trên hai site trong tác vụ này. Newsletter/popup,
form tour/campaign hay email xác nhận cho khách chỉ đưa vào danh sách chạy
nếu thực sự đang được công khai hoặc được cấu hình; không mặc định chúng tồn tại.

## Product Contract

Kiểm thử hành vi production đang được công bố, không bổ sung tính năng. Tách rõ:
thu email của khách, lưu submission/lead, email thông báo cho nội bộ và email
xác nhận cho khách (nếu có). Link `mailto:` là kênh mở ứng dụng email, không phải
bằng chứng hệ thống đã thu email hay gửi được email.

## Scope

- WingsGroup và WingsGo trên domain production được xác nhận từ cấu hình site.
- Kiểm kê homepage, header/footer, liên hệ, CTA/dialog, trang dịch vụ/tour,
  lịch khởi hành, campaign/landing page và newsletter/popup nếu đang public.
- Theo dõi mỗi CTA tới form/endpoint thực tế; nhiều CTA dùng chung form vẫn
  phải kiểm tra ngữ cảnh nguồn, nhưng không cần gửi email lặp cho từng CTA.
- Mọi form công khai có trường email và mọi form được giới thiệu là gửi yêu cầu
  qua email đều thuộc ma trận. Form không thu email chỉ là control liên quan;
  không tự thêm trường email bắt buộc, đặc biệt vào form WingsGroup US-064.
- Desktop, mobile, keyboard và từng locale thực sự được site publish/hỗ trợ.

## Acceptance Criteria

- Kiểm kê các điểm thu email trên cả hai site.
- Kiểm tra email và consent đúng hợp đồng.
- Đối chiếu lead đã lưu với từng lần gửi hợp lệ.
- Xác minh email đến đúng hộp thư được duyệt.
- Kiểm tra lỗi, thử lại và gửi lặp có kiểm soát.
- Kiểm tra cô lập site và bảo vệ dữ liệu email.
- Kiểm tra desktop, mobile, bàn phím và locale public.
- Tổng hợp bằng chứng và xử lý finding trước khi nghiệm thu.

## Acceptance Details

1. Kiểm kê các điểm thu email trên cả hai site; ghi URL production, locale, CTA, form/endpoint, trường bắt buộc, consent, nơi lưu và nơi nhận; đánh dấu form không thu email, mailto và mục không tồn tại bằng lý do thay vì tự thêm chức năng.

2. Kiểm tra email và consent đúng hợp đồng; thử rỗng, sai định dạng, khoảng trắng và email hợp lệ trên UI/API; email optional không bị biến thành bắt buộc; thiếu consent bắt buộc phải bị từ chối mà không tạo lead hoặc gửi thư.

3. Đối chiếu lead đã lưu với từng lần gửi hợp lệ; email và ngữ cảnh site, locale, sourcePath, form/tour/campaign nếu có phải chính xác; chỉ lưu metadata mà hợp đồng hiện hữu quy định, không giả định schema mới.

4. Xác minh email đến đúng hộp thư được duyệt; nối run ID, submission ID, delivery/job status và Message-ID tới thư nhận thực tế, kiểm tra nội dung và Reply-To theo cấu hình; email xác nhận khách chỉ kiểm nếu có, HTTP 2xx hoặc queued không đủ chứng minh đã nhận thư.

5. Kiểm tra lỗi, thử lại và gửi lặp có kiểm soát; UI không báo thành công giả hoặc mất dữ liệu nhập, không tạo lead/thư trùng ngoài hợp đồng; fault injection, abuse và tải lặp chỉ chạy ở môi trường cô lập, không phá dịch vụ production.

6. Kiểm tra cô lập site và bảo vệ dữ liệu email; bản ghi và routing đúng tenant, public không đọc được submission, role chỉ thấy phạm vi được cấp; giả mạo context và kiểm thử đối kháng dùng dữ liệu QA trong môi trường cô lập trước.

7. Kiểm tra desktop, mobile, bàn phím và locale public; CTA mở đúng form, label/lỗi/loading/thành công rõ ràng, không tràn ngang hoặc gửi hai lần do thao tác; link mailto đúng cấu hình chỉ ghi nhận là kiểm tra điều hướng.

8. Tổng hợp bằng chứng và xử lý finding trước khi nghiệm thu; mọi ô ma trận có Pass/Fail/Blocked/N/A kèm lý do, lỗi có mức độ và bước tái hiện, bản sửa được chạy lại với evidence mới; chưa đóng US nếu còn lỗi nghiêm trọng hoặc luồng bắt buộc chưa có proof.

## Production Safety

- Tạo US không phải là quyền gửi form, email thật, sửa CMS hay dữ liệu production.
  Trước khi chạy phải chốt người duyệt, thời gian, form được phép gửi, ngân sách
  số lần gửi, inbox QA do đội kiểm thử kiểm soát và owner nhận thông báo.
- Không dùng email/số điện thoại khách thật. Gắn marker `US107-<run-id>` vào
  trường phù hợp theo schema hiện hữu; nếu không có field thì giữ mapping riêng.
- Chỉ gửi production happy-path trong allowlist đã duyệt. Ca invalid/duplicate
  có thể phát sinh thư cũng cần tính vào ngân sách được duyệt; không bật/tắt
  provider, gây lỗi queue, vượt rate limit hoặc sửa routing để phục vụ test.
- Nơi nhận chưa được duyệt, delivery chưa cấu hình hoặc thiếu quyền inbox/CMS:
  ghi `Blocked` và thiếu bằng chứng cụ thể; không tự bật cấu hình, không coi
  CMS-only là email-delivered. `N/A` chỉ khi hợp đồng không yêu cầu nhánh đó.
- Evidence che email cá nhân, token và nội dung riêng tư. Chỉ dọn bản ghi/thư
  QA của chính run khi được phép; không xóa hoặc tác động lead khác.

## Relevant Product Docs

- `docs/product/wingsgroup-v3-public-experience.md`
- `docs/product/multisite-platform.md`
- `docs/stories/epics/E09-wingsgroup-v3-public-experience/US-064-lead-intake-consent-consultation-fallback.md`
- `docs/stories/epics/E09-wingsgroup-v3-public-experience/US-064-harden-lead-intake/overview.md`
- `docs/stories/epics/E07-tour-product-platform/US-023-tour-product-model.md`

## Non-Goals

Không thêm form/newsletter, đổi schema/consent, CRM/automation, provider hay
routing email; không triển khai/push, gửi marketing, thử tải production hoặc
sửa lỗi ứng dụng trong phạm vi tạo US. Finding cần story/scope sửa riêng.

## Validation

Xem `validation.md` cho ma trận, điều kiện chạy và chứng cứ từng lớp;
`execplan.md` cho trình tự và `design.md` cho giao diện kiểm thử.

## Evidence

Chưa có runtime proof. Chỉ có tài liệu yêu cầu và đăng ký Harness/Plane;
kết quả kiểm tra tracking không được dùng thay bằng chứng production UAT.
