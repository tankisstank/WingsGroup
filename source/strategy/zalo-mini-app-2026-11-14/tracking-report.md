# E11 — Báo cáo tạo backlog và kiểm chứng

Ngày lập: **14/11/2026**. Phạm vi hoàn tất: đọc/phân tích nghiên cứu, lập Epic/US và đồng bộ tracking; **không phải xây hoặc phát hành Mini App**.

## Đã làm

- Lập phân tích trong `analysis.md`, tham vấn kiến trúc độc lập, disposition và review backlog PASS.
- Chọn baseline khảo sát: một Mini App WingsGroup, WingsGo booking/đặt cọc chủ lực, adapter kênh trên nền Payload dùng chung. Không chốt schema/provider hoặc tạo booking service trước discovery.
- Tạo `docs/stories/epics/E11-zalo-mini-app/overview.md` và 10 packet high-risk, mỗi packet có overview/design/execplan/validation.
- Đăng ký **US-097..US-106** vào Harness: `planned`, proof **0/0/0/0**, hợp đồng/source đúng packet.
- Mở rộng manifest bằng E11 và 10 mapping mới. Semantic SHA256 của toàn bộ dữ liệu manifest cũ trước/sau (loại phần mới): `bfa204c7ea9ed6b4b9d8aac17125a7854a42246c7c02bb1a8f8dbb1895793954`. Không sửa app hoặc importer đang có thay đổi của công việc khác.
- Đồng bộ **E11 → 10 US → 60 AC** vào project **Nền tảng lõi WingsGroup**, owner tracking `c0508g`, state **Kế hoạch**, nhãn theo nội dung; không tự đặt reviewer/dependency.

Ngày start/target **2026-11-14** trên mọi item là checkpoint tạo backlog, không phải hạn bàn giao. Timeline/estimate và owner nghiệp vụ/approver cụ thể phải chốt tại US-097/098.

## Giới hạn Plane và điều chỉnh cách biểu diễn

API `/work-item-types/` và `/epics/` trả **402 Payment required**; không thay đổi gói tài khoản. E11 được tạo thành **work item cha đại diện Epic logic**, chưa có type Epic native. Đây là giới hạn tracking, không thay đổi phạm vi sản phẩm.

Parent E11: `304d893e-7644-419a-92bd-79595a3de836`, external ID `epic-workitem:E11`. Mọi US có `parent` là E11; AC có `parent` là US tương ứng. Module E11 trùng do importer lần này tạo (`bc443936-3990-41f1-b476-d81f56e5d692`) đã được kiểm external source/id/ngày tạo rồi xóa sau khi có parent. Không xóa Module hoặc work item cũ khác.

Importer chuẩn không giữ full Acceptance Details/owner/nhãn theo hợp đồng mới, nên có bước metadata scoped bằng `plane-e11.mjs`. Phải chạy sau sync chuẩn; xem `README.md`. Không sửa importer đang có work-in-progress khác.

## Lệnh và kết quả thật

Các lệnh Plane chạy từ `app/` với `PLANE_STORY_IDS` chỉ gồm **US-097..US-106**, không chạy `import-all` hay cleanup-demo.

| Lệnh / bằng chứng | Kết quả |
| --- | --- |
| `scripts/harness.ps1 intake ...` | Intake **#188**, high-risk/new initiative |
| `scripts/harness.ps1 story add/update ...` | 10 story mới planned; đọc SQL lại đủ 10, mọi proof=0 |
| Hai lần `codext exec ...` tham vấn và review | Exit 0; review cuối **PASS chỉ ở mức backlog**, không có finding bổ sung ngăn ghi backlog |
| `pnpm run plane:preview` | Exit 0; **storyCount=10, childTaskCount=60**, 11 Epic được khai báo toàn repo |
| `pnpm run plane:import:structure` | Exit 0; cảnh báo thiếu Initiatives/type Epic, giữ project archived |
| `pnpm run plane:import:history` | Exit 0; import US/AC, cảnh báo native Epic 402 |
| `pnpm run plane:sync:workitems` | Exit 0; **patchedCount=70, missingCount=0** |
| `node .../plane-e11.mjs --local-test` | Exit 0; 10 packet/60 AC, title ngắn, mapping/checkpoint và fixture phạm vi ghi PASS |
| `node .../plane-e11.mjs --apply-metadata` | Exit 0; tạo logical parent E11, gắn US, owner/nhãn, khôi phục chi tiết AC, bỏ Module trùng mới; readback 71 item, errors=[] |
| `node .../plane-e11.mjs` (read-only độc lập) | Exit 0, **2026-11-14T05:49:26.480Z**; 71 item, errors=[], missingCount=0, missingDates=0, genericChildNames=0 |
| `git diff --check -- docs/plane/manifest.json` | Exit 0 sau sửa dòng trống EOF; chỉ còn cảnh báo cấu hình EOL Windows |
| Kiểm semantic hash manifest cũ | PASS; giữ nguyên các entry và thay đổi chưa commit trước nhiệm vụ |

Readback đã lưu tại `plane-readback.json`. Nó kiểm số lượng, native/fallback, tên <80 ký tự, owner, nhãn, state, ngày, quan hệ cha–con, chi tiết từng AC và không có Module E11 trùng tên.

## Lỗi quan sát và xử lý

- API 429 khi đồng bộ: đọc lỗi thật, thêm Retry-After có giới hạn vào script scoped, chạy lại sau sync chuẩn; lần cuối exit 0, readback mới như trên. Không retry POST lỗi mạng mơ hồ.
- `diff --check` phát hiện dòng trống EOF mới: sửa chính phần ghi của lần này, chạy lại exit 0.
- Lệnh Harness thử nhầm bảng `stories`, enum outcome `in_progress` và lane `low`: đọc schema/help/lỗi rồi dùng bảng `story`, outcome `partial/completed`, lane `tiny`; không dùng SQL để bypass CLI writes.
- Cảnh báo cấu hình/skill cũ từ Codex CLI không làm review thất bại; cả hai tiến trình đã kết thúc exit 0. Không sửa cấu hình ngoài scope.

## Chưa kiểm / gate vẫn mở

Chưa khảo sát đầy đủ môi trường thật/CRM/booking inventory, OA, pháp nhân/giấy phép hay payment gateway. Chưa có code Mini App, test runtime trên Zalo/thiết bị, giao dịch sandbox/production, hồ sơ pháp lý được duyệt hoặc số liệu hiệu suất. Không tạo tài khoản, gửi tin, nộp hồ sơ, deploy, publish hoặc push.

Các rủi ro P1/P2 đã được chuyển thành AC/gate bắt buộc, **không được coi đã sửa bằng code**. US-097 và US-098 là bước tiếp theo; các US triển khai chỉ bắt đầu khi được chọn và đủ điều kiện. Chưa cam kết ngân sách hoặc dùng 2,5–4 tháng của bản tư vấn làm lịch cho đặt cọc.
