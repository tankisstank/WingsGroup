# US-075 — Production UAT ngày 2026-11-04

Owner: c0508g. Orchestrator: Codex; browser tester: AGY pane chính `wP:p1`, session `c16b0794-77d4-4ee3-b1c0-dcb713baf22b`.
Người dùng yêu cầu điều phối pane AGY hiện có để kiểm thử và nghiệm thu toàn luồng US-075 trên production. Không coi yêu cầu kiểm thử là bằng chứng các AC đã đạt.

## Baseline và phạm vi

- Git candidate `55c5b0f796095f50732b95cf09003833a9738ef8`; `git diff --exit-code 2265e13 HEAD -- app`: exit0. Kiểm thử tự động dùng cùng mã ứng dụng với production.
- Production `release-2265e13`, app digest `sha256:094fc62b35d00540d4f7a8b1decd5edff52f85aee1f337fd0df35f4cf2605404`; readiness DB/Redis up.
- AGY chỉ ghi artefact `us075-production-uat-20261104/agy/`; source/customer content/account permissions không thuộc quyền sửa của worker. Phiên AGY US-093 giữ nguyên.
- Tour181 chỉ đọc. Ghi production được giới hạn tối đa một TourProduct nháp thử nghiệm `US075-UAT-20261104-GO-01`, qua UI bình thường, không publish; phải dọn qua UI nếu tạo được. Không dùng API seed hoặc thay quyền để che lỗi tạo tour.

## Kiểm chứng độc lập đã chạy

| Lệnh/kiểm tra | Kết quả |
| --- | --- |
| Vitest unit: tourAuthoring, tourAuthoringRoute, tourProductPreview, normalizeTourSlug, previewHandoff, previewHandoffRoute, redirects | exit0, 7files/43tests |
| Vitest component: tourAuthoring, tourAuthoringReadiness, tourGalleryField, tourAuthoringPreviewRefresh, tourPreviewRefresh, tourDeparturePromotion, previewStatusBanner | exit0, 7files/39tests |
| Anonymous GET `/api/tour-authoring/181` | 401 unauthorized |
| Anonymous GET `/next/preview` thiếu tham số | 404, Insufficient preview parameters |
| Backup mã hóa và restore PostgreSQL dùng riêng | PASS, không restore production |
| Baseline nội dung hiện hữu | 120175 hash dòng /232 bảng; đối chiếu sau test FAIL, xem kết quả cuối |

Backup SHA256 `293f625d1fec28b6cba1e28eecf735c3d92dbe15baae5d8e68858511e4462803`, restore xác nhận `2026-11-04T05:12:58Z`. Ciphertext và recovery key bảo vệ trên server, không đưa credentials vào repo. Readiness ban đầu đã bắt nhầm PostgreSQL tạm trong quá trình init; đổi kiểm tra sang TCP và chạy lại restore thành công. Đây là lỗi công cụ chuẩn bị UAT, không phải lỗi production.

## Quan sát production hiện tại

- Tour181 mở form, title input và departure411; itinerary có đủ11 ngày, wrapper381 hiển thị sẵn sàng. Đây là regression đọc, không chứng minh Save→Preview→Publish.
- Stage 2, theo pane transcript (quan sát 12:22–12:33 ICT, 2026-11-04; JSON tái dựng lúc 16:12 ICT cùng ngày, không phải fresh DOM hay kiểm chứng độc lập): API user xác nhận role `super-admin`, sitesCount0; API sites trả đủ6site, WingsGo2 và WingSide3.
- Stage 2, cùng nguồn pane transcript và thời điểm nêu trên: form tạo tour hiển thị “Tài khoản chưa được gán site.” thay vì bộ chọn Site bắt buộc, kể cả sau chọn WingsGo tại thanh phạm vi. `TourProductSiteField.tsx` dùng user.sites để tính state nhưng chỉ render selector khi state.kind=choose; nhánh super-admin chỉ mở visibleSites, không mở state. Save draft đã bị chặn với Site bắt buộc; output cũng có lỗi required ở itinerary, nên chưa xác nhận các field khác hợp lệ. UI Site không thể chọn là finding AC1 độc lập; không quy mọi lỗi lưu cho cùng nguyên nhân.
- Hai screenshot của phase2 lỗi transport `os error10060`; giữ lỗi như gap bằng chứng, không tái sử dụng screenshot phase1 như ảnh sau thao tác mới. Phiên sau đó ở about:blank, nguyên nhân chưa xác định; xem giới hạn bằng chứng bên dưới.

## Review độc lập và xử lý finding

| Finding Codex | Xử lý |
| --- | --- |
| P2 implicit writes chưa rõ | Bounded plan nêu row/locales/array/relations/version/autosave; dừng nếu chạm shared dependency hoặc dữ liệu có sẵn. |
| P2 cleanup/residual chưa rõ | Dọn draft qua UI; kiểm record/public path/baseline; own version/audit retention phải phân loại theo parentID, không xóa version lịch sử hay restore toànDB. Delta review GO; chỉnh UI-only cleanup theo finding còn lại. |
| P2 thiếu restricted-role proof | Giữ blocked cho AC5; super-admin không thay thế bằng chứng editor/site-manager. Không đổi account hiện hữu. |
| P2 thiếu transaction rollback proof | Giữ blocked cho AC6; backup restore không thay thế fault/relink/publish proof trên PostgreSQL. Không fault-injection production. |
| P3 coverage chi tiết | Ledger giữ các ca itinerary focus/first-row, provision errors, gallery order/loading/open/missing, slug warning/redirect suppression và expired public copy; chưa chạy không đánh pass. |

AGY stage1 matrix cần sửa các claim: đọc published không chứng minh draft isolation; unit không phải integration/production proof; không dùng orphanPage314 hiện hữu để mutation; preview trước wrapper phải bị chặn; remove gallery relation không phải delete media. Các correction đã giao lại đúng pane.

## Kết quả cuối

**Không đạt nghiệm thu toàn luồng.** US-075 giữ `in_progress / Partial / Chờ xác nhận`; bảy task con không đóng. AC1 có lỗi Site picker đã quan sát; AC2–AC3 và chuỗi tạo→preview→publish bị chặn; AC4 chỉ có quan sát từng phần; AC5 còn thiếu restricted-role proof; AC6 còn thiếu PostgreSQL fault/rollback proof; AC7 chưa đủ responsive/gallery/freshness/fullflow.

- Query trực tiếp PostgreSQL sau test: `fixtureProducts=0`; public URL fixture trên WingsGo trả404. Hai kiểm tra này chỉ xác nhận không có TourProduct khớp marker và URL public không tồn tại; chưa xác minh hết version/autosave/relation hoặc side effect. Product probe không hoàn thành Save.
- Production sau test vẫn image2265e13, readiness DB/Redis up; restore containers của run không còn.
- **Baseline comparison FAIL:** 79 hash cũ biến mất,1186 hash mới,121282 row sau so với120175 trước. Có thay đổi user session/relation và content/version. Không tuyên bố100% bất biến hoặc mọi thay đổi là do test.
- Read-only metadata query thấy nonfixture tour 184 được cập nhật06:59 UTC, tour 185 tạo07:44 UTC, pages 388/389, departures 414–418 và media 1523–1526 trong khoảng06:57–08:23 UTC. Các record không có marker run; thời điểm sau probe 12:30 ICT. Phù hợp hoạt động CMS đồng thời nhưng chưa xác định actor; không sửa/xóa/restore những record đó. Integrity attribution còn mở.
- Phiên browser worker sau gián đoạn dài ở `about:blank` lúc 09:10 UTC; nguyên nhân chưa xác định. Artefact `agy/stage2A-raw-evidence.json` tái dựng từ pane: quan sát 12:22–12:33 ICT ngày 2026-11-04, biên soạn 16:12 ICT; không thay thế raw snapshot mới hoặc bằng chứng độc lập.
- Không sửa mã hoặc deploy để vượt qua lỗi trong đợt UAT này. Finding cần được sửa và chạy lại cùng ma trận trước khi nghiệm thu. Bốn US đã Hoàn tất giữ nguyên.

## Finding cần xử lý

1. **P1 — luồng tạo tour cho super-admin bị chặn:** Site bắt buộc không thể chọn khi `user.sites` rỗng. Sửa presentation theo site thật được phép đọc, giữ prefill cho tài khoản một site và access phía server; không gán site vào account để che lỗi. Cần regression test super-admin không gán site, editor một site, multisite vàtour hiện hữu chỉ đọc.
2. **Chưa kết luận — itinerary validation:** Save báo required dù worker đã thực hiệnfill; có thể automation/state issue, phải tái hiện với input/blur/reload/network trước khi gọi lỗi sản phẩm.
3. **Gate dữ liệu — baseline khác:** điều tra attribution bằng audit/log nếu cần; tuyệt đối không rollback toàn DB trong khi có biên tập đồng thời.

## Artefact

`us075-production-uat-20261104/`: assignment stage1/stage2A, state/resource registry; `agy/` chứa báo cáo/screenshots/snapshots; `leader/` chứa unit/component logs, production baseline, encrypted backup/restore evidence, protected hashes, anonymous checks, Codex reviews và write plan. Không có token/cookie/signed preview URL trong báo cáo công khai.

## Tài nguyên sau kiểm thử

AGY đã bàn giao browser và kết thúc turn. Hai browser chỉ do run tạo (`us075-leader`, `us075-anonymous`) đã đóng; pane AGY hiện hữu và pane US-093 giữ nguyên. Candidate và evidence giữ lại để sửa/retest sau. Backup mã hóa giữ trên server; không phục hồi hoặc xóa dữ liệu khách hàng.

## Đồng bộ tracking và readback

- `node plane-sync.mjs preview`: exit 0, đúng 1 US / 7 task con.
- `node plane-sync.mjs sync-workitems`: exit 0, patchedCount 8, missingCount 0; ghi finding/evidence, không đóng task.
- `node plane-verify.mjs`: exit 0, đọc cả năm US. US-075 và 7 task con vẫn Chờ xác nhận; bốn US đã nghiệm thu và 23 task con vẫn Hoàn tất. ID, tên, owner, parent Epic, start_date, target_date khớp snapshot trước sync; không thiếu ngày hoặc tên task chung chung.
- Metadata assertions: exit 0, manifest chỉ đổi proofStatusNote US-075; Harness chỉ cập nhật evidence/revision US-075, giữ proof 1/1/0/1 và in_progress.
- Cleanup check: exit 0, không còn tài nguyên run ở trạng thái chưa xử lý; candidate/artefact/backup được giữ có chủ ý. Các script tạm do run upload đã xóa; không đóng pane AGY có sẵn.

## Final Codex review — chỉ ghi nhận không đạt UAT

`leader/codex-report-review.log`: GO cho báo cáo non-acceptance, không cho nghiệm thu, deploy hoặc đóng Story. Review chỉ dựa trên report và bằng chứng được cung cấp trong prompt, không tự chạy lại production. Phiên review trước (`codex-final-review.log`) không trả kết luận, đã dừng; không dùng làm proof.

- P2 provenance: đã gắn cửa sổ quan sát và thời điểm tái dựng ngay tại claim stage 2 và tên artefact; không gọi JSON là fresh DOM hoặc proof độc lập.
- P2 residual: đã bỏ kết luận không còn fixture cần xóa; giới hạn ở marker query và public 404. Version/autosave/relation/side effect chưa được xác minh hết.
- P3 các quyết định GO: preflight GO chỉ cho bounded probe; final GO chỉ cho ghi nhận không đạt UAT. Lỗi Site P1 và các gap fullflow/role/PostgreSQL vẫn mở.
- Harness trace 354, intake 180: outcome blocked; không đóng US-075.
