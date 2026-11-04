# US-094 — Biên bản soạn yêu cầu và đồng bộ

Ngày: **02/11/2026**. Phạm vi: tài liệu yêu cầu và tiêu chí nghiệm thu.

## Chuyển về repo chính theo yêu cầu owner

Nơi lưu chính thức: **`E:\repo\WingsTravel`**, không phải worktree
`E:\repo\WingsTravel-us093`. Bốn file của story và mapping US-094 đã được
chuyển sang repo chính; bản trong worktree đã gỡ sau khi so hash khớp.
Thay đổi US-093 và các công việc khác không được chuyển kèm.

`fsutil hardlink list harness.db` xác nhận hai thư mục dùng chung database.
Vì vậy giữ nguyên một story, intake #175 và trace #347; trace **#348** ghi
việc chuyển repo. Evidence Harness xác định repo chính, trạng thái `planned`
và bốn proof vẫn `0`.

Kiểm tra lại từ repo chính:

- `node --test app/scripts/plane-import.test.mjs`: exit 0, **5/5** test công
  cụ đồng bộ đạt; không phải proof unit của tính năng US-094.
- Preview ban đầu chỉ đọc 6 AC do giới hạn có sẵn trong importer repo chính.
  Đã chuyển phần sửa công cụ để đọc đủ AC và tôn trọng ngày trong manifest;
  không chuyển các override riêng của US-093.
- `pnpm run plane:preview`: exit 0, **1 story / 10 AC**.
- `pnpm run plane:sync:workitems`: exit 0, **patchedCount 11 / missingCount 0**.
- API đọc lại: **11 ID giữ nguyên**, 0 story trùng; đúng project WingsGo,
  Epic E07, trạng thái, ngày và owner. Mô tả story trỏ repo chính.
- **11** liên kết nội bộ hợp lệ; `git diff --check` exit 0.

Các phần bên dưới ghi lịch sử soạn yêu cầu ban đầu. Bằng chứng Plane trong
file JSON đã được cập nhật bằng lần kiểm tra từ repo chính.

## Tài liệu đã lập

- [overview.md](overview.md): user story, phạm vi, quy tắc nghiệp vụ và 10 AC.
- [validation.md](validation.md): tình huống nghiệm thu, tám ví dụ đếm ngày
  giả lập, ví dụ chọn đợt và bằng chứng cần có khi triển khai.
- [plane-verification.json](plane-verification.json): kết quả đọc lại từ API
  Plane sau đồng bộ, gồm tên, trạng thái, ngày, owner và quan hệ cha–con.

Không sửa code ứng dụng, schema, migration hoặc thiết kế UI/API trong lần này.
Các thay đổi có sẵn của US-093 và những việc trước đó được giữ nguyên.

## Harness

- Intake **#175**, trace **#347**: hoàn thành việc soạn tài liệu.
- Story **US-094** vẫn `planned`; unit/integration/E2E/platform đều `0`.
- Có liên kết tới tài liệu story và ghi rõ chưa có proof implementation.
- Tổng sau khi thêm story: **77** = 69 implemented + 5 in_progress +
  2 retired + 1 planned. Snapshot vận hành trong `docs/HARNESS.md` đã cập nhật.

Lệnh đã chạy qua `./scripts/harness.ps1`: `story add`, `story update`,
`query sql`, `trace`. Các lệnh ghi nhận thành công và trả exit `0`;
story được đọc lại để xác nhận trạng thái và bốn cờ proof.

## Kiểm tra tài liệu

- Đoạn Node độc lập dùng `node:assert/strict`: **8/8** ví dụ đếm ngày khớp.
- Section `Acceptance Criteria` chứa đúng **10** mục; preview importer cũng
  đọc đủ 10 mục. Tiêu đề có mã US vẫn dưới 80 ký tự.
- Sáu liên kết nội bộ có sẵn được kiểm tra thành công trước khi lập biên bản;
  các liên kết của toàn bộ thư mục được kiểm tra lại sau khi ghi đủ tài liệu.
- Đây là kiểm tra tài liệu và phép đếm giả lập, không phải test sản phẩm.

## Plane

Chạy từ `app/`, giới hạn `PLANE_STORY_IDS=US-094`:

| Lệnh | Kết quả thực tế |
|---|---|
| `pnpm run plane:preview` | Exit 0; 1 story, 10 child tasks, Đã lên kế hoạch. |
| `pnpm run plane:import:history` | Exit 0; nhập story mới và các AC. |
| `pnpm run plane:sync:workitems` | Exit 0; patchedCount 11, missingCount 0. |
| API PATCH và GET lại đúng 11 work items | Exit 0; owner c0508g, story label feature, AC label uat. |

Đọc lại bằng API xác nhận:

- Project **WingsGo** → **E07** → **US-094** → **10 AC**.
- Đủ 11 mục ở trạng thái **Đã lên kế hoạch**; không sai parent.
- Không thiếu ngày, không có tên AC dạng “Tiêu chí chấp nhận <số>”, không có
  tên dài từ 80 ký tự trở lên; mỗi mục có đúng một owner.
- `start_date` và `target_date` là **2026-11-02**: mốc soạn yêu cầu,
  **không phải cam kết thời hạn triển khai hoặc nghiệm thu**.

Giới hạn gói Plane: chưa hỗ trợ Initiatives và work item types/custom
properties. Quan hệ dùng Epic work item hiện hữu; thông tin proof/phạm vi
được giữ trong mô tả, manifest và source. Không thay cấu trúc project/epic
hoặc customer-facing pages nên không chạy import structure/pages.

## Chưa thực hiện / còn mở

- Chưa chạy app build, unit, integration hoặc E2E; chưa sửa hay deploy ứng dụng.
- Chưa xác minh lịch nghỉ lễ thực tế; các ngày nghỉ trong ví dụ là giả lập.
- Chưa chỉ định cá nhân cập nhật/xác nhận lịch nghỉ; hành vi khi thiếu lịch,
  thời gian hiệu lực thay đổi, cách gán tuyến và tie-break cùng ngày còn
  được chốt ở bước giải pháp theo [validation.md](validation.md).

## Implementation/review checkpoint — 04/11/2026

Supersedes the historical requirements-only 'chưa thực hiện' list for current work; history is retained above. Root plan and AGY dispatch/evidence: `E:/repo/WingsTravel/us094-implementation-20261104/plan.md`, `agy/wp1-report.*`, `agy/wp2-report.*`; immutable candidate branch `work/us094-implementation-20261104`, based on e4e746146deef15f306bbb6ee34dccec420c715c. Main dirty files preserved.

Implemented nullable site policy, route selection/calendar validation, homepage-only query/rendering and editor/admin CMS access. Root independently verified49 US094 unit +4 component, broader171 unit/98 component, production build/postbuild, PostgreSQL migration rollback/reapply, HTTP isolation/ACL and real browser preview. See validation.md/audit.md and operator-guide.md for results, limits and rollback.

Current status **Đang rà soát / Partial**, Harness in_progress. AC1–9 in review; AC10 Chờ xác nhận for actual annual holiday calendar/source (editor/admin role confirmed by user). Actual start/review checkpoint04Nov, not historical02Nov authoring date or promised release date. Final Codex re-review verdict pending provider usage limit; first review's two P2 findings fixed and independently regression-tested. No push/deploy/production writes. Plane sync/readback evidence recorded in plane-candidate-verification.json when completed. Existing project/E07/story/10 child IDs and ownerc0508g preserved.

### Plane readback after implementation sync

`plane:preview` and filtered `plane:sync:workitems` exit0, patchedCount11/missingCount0. API readback2026-11-04T13:53Z confirms original11 IDs, E07 parent,10 children, ownerc0508g, all actual checkpoint dates04Nov, no generic names/missing dates/incorrect parents or states. Story/AC1–9 Đang rà soát, AC10 Chờ xác nhận. See plane-candidate-verification.json. Existing plan limits: no Initiatives support; archived unrelated projects preserved. No structure/pages imports required.

### Codex release review resumed — 04/11/2026

Same independent Codex session resumed after quota recovery; final GO for candidate/local technical readiness on4146f8cc, no remaining P1/P2/P3 in remediation scope. Reviewer109unit/4component and UTC/Bangkok assertion checks exit0. Quota-related pending gate above is resolved. Application unchanged; documentation/tracking follow-up only. Current story remains Đang rà soát / Partial and AC10 Chờ xác nhận for actual annual calendar/source by editor/admin. No push/deploy/production writes; do not equate technical candidate GO with Full delivery. Evidence release-review-resumed.log and audit.md; filtered Plane sync/readback refreshed after this update.
