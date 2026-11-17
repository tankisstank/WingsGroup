# US-094 — Biên bản soạn yêu cầu và đồng bộ

## Đối soát trạng thái — 17/11/2026

- Intake #194: khớp lại root docs/Plane với Harness và session triển khai; không sửa app hoặc deploy.
- Harness đã có `implemented`, bốn proof `yes`; evidence trỏ hồ sơ candidate production ngày 04/11/2026.
- Release `8054e258` đã kích hoạt 04/11/2026 lúc 23:15 ICT. Codex GO, production browser VI/EN desktop/mobile, CTA/form, lịch đầy đủ và CMS có proof lịch sử.
- Root docs và manifest trước đối soát còn giữ `planned/Pending` của 02/11; nay khớp **Đã bàn giao / Full**, WingsGo/E07, owner c0508g, start/target 04/11/2026. Không nâng thành Hoàn tất hoặc tự khai khách hàng nghiệm thu.
- Hồ sơ: [bàn giao production](production-release-20261104.md).
- Đồng bộ Plane và readback được thực hiện sau cập nhật nguồn; kết quả ghi bổ sung dưới đây.

**Các checkpoint 02/11 bên dưới giữ nguyên để truy vết, không phải trạng thái hiện hành.**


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

## Kết quả đồng bộ — 17/11/2026

- Đã cập nhật root overview/validation/tracking và riêng mapping US-094; giữ lịch sử 02/11 và các thay đổi WIP không liên quan.
- Harness `story update`: implemented, unit/integration/E2E/platform = 1, evidence phân biệt bàn giao 04/11 với đối soát 17/11.
- `pnpm run plane:preview` lỗi có sẵn: Rust CLI panic `interface.rs:660 Formatting argument out of range` khi xuất một ô JSON lớn; PowerShell wrapper trả exit 0 khiến parser nhận chuỗi rỗng. Không sửa canonical tooling.
- Adapter task-local `us094-tracking-reconciliation-20261117/plane-harness-readonly.mjs` đọc cùng SELECT bằng SQLite read-only, kiểm assert US-094 implemented, rồi gọi nguyên script Plane hiện có với PLANE_STORY_IDS=US-094. Preview exit 0: 1 story, 10 child, Đã bàn giao.
- API readback exit 0: 11 ID giữ nguyên, 10 child, WingsGo/E07, owner c0508g, Đã bàn giao; start/target 04/11/2026. missingCount/missingDates/genericChildNames/incorrectParents/incorrectStates/incorrectOwners đều 0. Readback mới: `us094-tracking-reconciliation-20261117/plane-readback.json`.
- Không thay cấu trúc/pages nên không import structure/pages. Không chạy lại runtime hoặc deploy; proof là evidence đợt phát hành 04/11.

Sync workitems qua adapter exit 0: patchedCount=11, missingCount=0. Harness intake #194, trace #367, tooling backlog #12.

## Chuẩn bị kết thúc riêng US-094 — 17/11/2026

- Không kết hợp US-096. Giữ nguyên 78 tracked WIP và master e4e74614; candidate US-094 vẫn sạch tại 7e7e5aa3.
- Giữ bản sao khớp SHA256 của 8 tài liệu/evidence bổ sung từ candidate vào thư mục story root, không thay 3 file tracking mới hơn. Tất cả link Markdown local của story đã kiểm tồn tại.
- Harness và riêng mapping US-094 trên Plane trỏ hồ sơ production tại root `docs/stories/epics/E07-tour-product-platform/US-094-wingsgo-homepage-working-day-departures/production-release-20261104.md`; không còn phụ thuộc worktree cho link bàn giao chính. Raw evidence vẫn ở run folder production-final ngoài candidate.
- Giữ Git bundle `us094-closure-20261117/us094-source.bundle`; git bundle verify exit 0. Đây là incremental bundle của 6 commit US-094, cần base e4e746146deef15f306bbb6ee34dccec420c715c, chưa phải backup độc lập toàn repository hay ignored data.
- Chưa merge/master movement hoặc xóa candidate vì checkout đích còn WIP ngoài US-094; ignored env, Harness DB/WAL và dữ liệu riêng chưa có disposition để loại bỏ. Không stash/reset, không tạo lại deployment, không thay dữ liệu US-096.
- Đồng bộ Plane giới hạn US-094 bằng compatibility adapter đọc SQLite readonly đã dùng ở lượt trước; xác nhận readback sau sync lưu tại `us094-closure-20261117/plane-readback.json`. Trạng thái triển khai vẫn Đã bàn giao/Full, không tự nâng khách hàng nghiệm thu.
