# US-107 — Validation

## Proof Strategy

Đây là kế hoạch, chưa có kết quả production. Mỗi site/form/locale công khai phải
có verdict riêng. Không lấy unit test, HTTP 2xx, cờ cấu hình delivery hoặc trạng
thái queued làm bằng chứng toàn luồng. Lưu lead và nhận email là hai assertion
độc lập; luồng quảng bá nhận email chỉ pass khi inbox thật có thư tương ứng.

## Test Plan

| Layer | Cases / expected proof |
| --- | --- |
| Unit | Dùng test sẵn có cho email validation, consent, context nếu phát sinh sửa lỗi; chưa chạy, không tự gán pass/N/A toàn lớp. |
| Integration | Đối chiếu submission/site/locale/source theo schema thực; delivery/job và consent đúng hợp đồng; lỗi provider và context giả chạy cô lập. |
| E2E | Từ từng entry point đến form; valid/invalid/optional email, thiếu consent, submit/loading/thành công/lỗi; production gửi chỉ theo allowlist đã duyệt. |
| Platform | Domain và site chính xác; locale public; desktop/mobile viewport, keyboard và thông báo accessible; phân biệt thiết bị mô phỏng với thiết bị thật. |
| Performance | Chỉ quan sát thời gian submit/nhận thư trong run QA; so với SLA hiện hữu nếu có, không tự đặt SLA hoặc chạy tải production. |
| Logs/Audit | Run ID, thời gian/release, submission ID, delivery state, Message-ID, inbox nhận và context đã che PII; không đọc lead khách thật. |
| Release review | Independent Codex review trước khi đóng US; lưu finding và disposition; không suy ra quyền deploy từ review. |

## Entry-point Inventory

### Production read-only checkpoint — 2026-11-20

US-077 `e9bec997` đã mở nhận lead lúc 18:02 ICT. Chromium kiểm kê 26 URL WingsGroup và 18 URL WingsGo. WingsGroup thu email tùy chọn ở form tư vấn trang chủ và Liên hệ VI/EN. WingsGo dùng số điện thoại cho form tư vấn và popup giữ chỗ; các địa chỉ trên giao diện là liên kết email. Kiểm kê chi tiết, phạm vi đã duyệt và bookmark bằng chứng ở `us107-production-inventory-20261120/RESULT.md`. Inbox QA `info@wingsgroup.vn` đang chờ chốt. Chưa gửi form, ghi lead QA hoặc nhận thư thử production. Proof toàn luồng vẫn Pending.

### Dependency checkpoint — 2026-11-19

US-077 TASK-13/TASK-04 shared-contact implementation has isolated local proof,
including a browser submission correlated to a delivered job and received
Mailpit Message-ID. This is **not US-107 production proof**. Independent review
still blocks US-077 release on durable idempotency; deployment/owner approval
and the production QA allowlist, window, budget and confirmed inbox are absent.
Therefore production inventory/submissions for US-107 have not started. Keep
the US and eight tasks planned; do not replace their detailed descriptions or
advance proof flags using these local controls. Evidence:
`us077-shared-contact-20261119/TASK-04.md` and `independent-rereview.md`.

Chưa điền URL thực tế; lấy từ production khi bắt đầu UAT, không dùng domain
lịch sử hoặc localhost làm bằng chứng production. Liệt kê mọi URL công khai
có form email, và CTA liên quan, không chỉ một trang mẫu nếu có form khác biệt.

| Site | Bề mặt cần kiểm kê | Tình trạng hiện tại |
| --- | --- | --- |
| WingsGroup | Home, header/footer, liên hệ, consultation CTA/dialog, dịch vụ, landing/campaign, newsletter/popup nếu có | Not run |
| WingsGo | Home, header/footer, liên hệ, tour/detail, lịch khởi hành, campaign/landing, newsletter/popup nếu có | Not run |

Mỗi dòng chạy ghi: case ID, site/domain, URL nguồn/đích, locale, entry point,
form/endpoint, trường email required/optional/không có, policy/consent contract,
expected persistence/delivery, device/browser, run ID, thời gian/release,
expected/actual, verdict, evidence và defect ID.

## Fixtures

- Inbox QA và alias được owner xác nhận có thể nhận thư, không dùng địa chỉ
  khách thật hoặc địa chỉ ngẫu nhiên thuộc người khác.
- Marker `US107-<run-id>`, nội dung synthetic tối thiểu và mapping tới record.
- Quyền đọc scoped cho đúng site, approved internal recipient và khả năng
  truy vết thư nhận; không cấp thêm quyền hoặc mở endpoint để làm test.
- Invalid/consent/duplicate/failure fixtures được chạy cô lập trước; chỉ đưa
  ca an toàn vào production allowlist. Không spam để kích hoạt rate limit.
- Dọn fixture chỉ khi được duyệt, theo record/run allowlist của chính lần chạy.

## Commands

Lệnh kiểm tracking cho tác vụ tạo US, không phải lệnh chứng minh email hoạt động:

```powershell
.\scripts\harness.ps1 query matrix
$env:PLANE_STORY_IDS='US-107'
Set-Location app
pnpm run plane:preview
pnpm run plane:import:history
pnpm run plane:sync:workitems
```

Browser walkthrough dùng `agent-browser` theo quy tắc repo; đọc skill/help và
snapshot mới khi thực thi. Chưa tạo script UAT hay thay bộ E2E hiện hữu.

## Acceptance Evidence

- Ngày tạo: `2026-11-16`; Harness intake `#190`.
- Production inventory và một số ca mở form desktop/mobile đã chạy ngày 20/11/2026. Submit, storage và inbox delivery: **Not run**.
- Harness proof: `0/0/0/0`; US `in_progress`, chưa nghiệm thu.
- `pnpm run plane:preview` (lọc `PLANE_STORY_IDS=US-107`): exit 0,
  `storyCount=1`, `childTaskCount=8`, state `Kế hoạch`.
- `pnpm run plane:import:history`: exit 0; đã tạo US và tám task con.
- `pnpm run plane:sync:workitems`: lần chạy cuối exit 0,
  `patchedCount=9`, `missingCount=0`.
- API readback `2026-11-16T05:39:13.392Z` sau khi gán label/owner và mô tả
  chi tiết: đủ 1 US + 8 task; tất cả owner `c0508g`, label `uat`, state
  `Kế hoạch`, start/target `2026-11-16`, title dưới 80 ký tự; thiếu ngày,
  tên task chung chung và sai parent đều `0`. US là con E09, tám task là con US.
  Bằng chứng: `plane-verification.json`. Chỉ kiểm riêng US-107, không tuyên bố
  toàn workspace có các số đếm này.
- Local assertions: PASS bốn tài liệu, tám AC duy nhất, tên ngắn và mapping
  `core/E09/Pending`; `git diff --check` không báo lỗi trong phạm vi thay đổi.
- Giới hạn Plane: API Initiatives/work-item-types không có trong gói hiện tại
  (`work-item-types` trả 402); giữ E09 có type ID sẵn có và xác nhận hierarchy,
  chưa đọc lại được tên type qua endpoint này. Không tạo Epic/type mới.
- Importer chỉ lấy AC ngắn; mô tả chi tiết task đã bổ sung từ Acceptance Details
  sau sync. Khi sync lại cần giữ/bổ sung mô tả này; không sửa importer đang có
  thay đổi của công việc khác trong tác vụ tạo US.

## Exit Criteria

Tất cả AC và ô ma trận liên quan có verdict/evidence; N/A có lý do được owner
chấp nhận. Không còn lỗi chặn mất lead, báo thành công giả, nhận sai inbox,
lộ PII hoặc sai tenant. Mục Blocked/bắt buộc chưa kiểm không được tính Pass.
Mọi bản sửa có evidence mới và review trước khi đóng; owner xác nhận kết quả.
