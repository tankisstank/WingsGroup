# US-094 — Tiêu chí nghiệm thu và tình huống đối chiếu

## Trạng thái

Ngày lập: **02/11/2026**. Đây là **kế hoạch nghiệm thu**, chưa phải kết quả
test ứng dụng. Harness unit/integration/E2E/platform đều `0`.
Quy tắc đã chốt nằm tại [overview.md](overview.md).

## Ma trận AC → tình huống → kết quả mong đợi

| AC | Tình huống kiểm tra | Kết quả mong đợi |
|---|---|---|
| AC1 | Cùng một tour có đợt đủ mốc và đợt sát ngày; mở trang chủ, catalog và lịch đầy đủ | Chỉ khối “Lịch khởi hành sắp tới” trang chủ áp chính sách mới; dải “Sắp cất cánh” catalog giữ hành vi hiện có. |
| AC2 | Editor thiết lập Malaysia/Singapore/Thái Lan = 7, tuyến khác = 14; sau đó thêm một tuyến châu Âu với mốc riêng | Lựa chọn dùng mốc cấu hình của đúng tuyến; không bị giới hạn bởi danh sách quốc gia khởi đầu. Không mặc định rằng châu Âu có cùng yêu cầu visa với mọi thị trường. |
| AC2 | Tour kết hợp nhiều quốc gia có mốc chung do editor chỉ định | Dùng đúng mốc chung của tuyến kết hợp; không cộng hoặc tự đoán từ tên tour. |
| AC3 | Ngày hiện tại và ngày khởi hành đều là ngày làm việc | Loại cả hai ngày khỏi số đếm. Kết quả chỉ gồm ngày nằm giữa theo lịch Việt Nam. |
| AC3 | Khoảng chuẩn bị có thứ Bảy, Chủ nhật, ngày lễ và nghỉ bù đã xác nhận | Loại đủ bốn loại nghỉ; ngày trùng nhiều loại chỉ loại một lần. Thứ Bảy vẫn không được tính dù có lịch làm bù. |
| AC3 | Khoảng chuẩn bị đi qua cuối tháng/cuối năm; thời điểm UTC thuộc ngày Việt Nam kế tiếp | Dùng đúng ngày Việt Nam và lịch nghỉ của mọi năm liên quan; không lệch một ngày vì múi giờ. |
| AC4 | Đợt đủ đúng mốc 7/14 và đợt thiếu một ngày | Đợt đủ đúng mốc hợp lệ; đợt thiếu bị loại khỏi tập ứng viên của khối trang chủ. |
| AC4 | Đợt gần nhất của tour không đủ mốc, đợt sau đủ | Tiếp tục xét đợt sau; không loại toàn tour hay kết luận rỗng vì chỉ kiểm đợt đầu. |
| AC5 | Đợt thường gần hơn và đợt nổi bật xa hơn, cả hai đủ mốc | Chọn đợt nổi bật. |
| AC5 | Nhiều đợt nổi bật đủ mốc | Chọn ngày gần nhất trong nhóm nổi bật. |
| AC5 | Đợt nổi bật thiếu mốc; có đợt thường đủ mốc | Không chọn đợt nổi bật; chọn đợt thường đủ mốc gần nhất. |
| AC5 | Không có nổi bật đủ mốc; một đợt thường “sắp hết chỗ” xa hơn đợt thường khác | Chọn ngày gần nhất; nhãn sắp hết chỗ không vượt thứ tự nghiệp vụ đã chốt. |
| AC6 | Không còn đợt nào đủ mốc trong nhóm tuyến | Có thông báo rõ và nút “Xem toàn bộ lịch” dẫn tới lịch đầy đủ theo locale; không chèn đợt sát ngày/quá khứ để lấp chỗ. |
| AC7 | Sang ngày Việt Nam mới làm đợt đang chọn thiếu mốc | Lượt xem mới xét lại và chọn đợt tiếp theo phù hợp hoặc hiển thị trạng thái rỗng; không cần editor lưu lại. |
| AC7 | Editor thay mốc, đánh dấu/bỏ nổi bật hoặc cập nhật lịch nghỉ đã xác nhận | Lượt xem sau khi thay đổi có hiệu lực phản ánh đúng dữ liệu mới. Thời gian hiệu lực cụ thể cần chốt ở bước giải pháp. |
| AC8 | Đợt vẫn là lịch công khai hợp lệ nhưng thiếu mốc trang chủ | Vẫn thấy trong `/lich-khoi-hanh` và liên hệ sale được với đúng ngữ cảnh đợt; không phát sinh chặn tư vấn/giữ chỗ toàn hệ thống từ story này. |
| AC9 | Đợt được chọn khác với đợt có giá thấp nhất của tour | Thẻ lịch không ghép ngày đợt A với giá/CTA đợt B; giữ các điều kiện công khai, giá và tồn kho hiện hữu. |
| AC9 | Mở homepage VI/EN; cùng lúc có dữ liệu WingSide/WingsGroup | Cùng quy tắc ngày và lựa chọn, nhãn đúng locale; không lẫn dữ liệu site và không đổi hành vi các site khác. |
| AC10 | Chuẩn bị lịch nghỉ cho một năm mới | Có người cập nhật, người xác nhận và nguồn đối chiếu; đủ lịch các năm liên quan trước vận hành. |

## Ví dụ đếm ngày để editor đối chiếu

**Fixture giả lập** phục vụ kiểm tra phép đếm, không phải lịch nghỉ chính thức
của Việt Nam. Mọi ngày dưới đây được hiểu theo lịch Việt Nam.

- Bộ A: chỉ nghỉ thứ Bảy/Chủ nhật, giả lập không có ngày lễ trong khoảng.
- Bộ B: như A, thêm **09/11/2026** là ngày nghỉ lễ giả lập và **10/11/2026**
  là ngày nghỉ bù giả lập. Hai ngày này không được dùng như dữ liệu vận hành.

| Bộ | Ngày hiện tại | Ngày khởi hành | Ngày làm việc nằm giữa | Với mốc | Kết quả |
|---|---|---|---:|---:|---|
| A | 02/11/2026 | 12/11/2026 | 7 | 7 | Đủ |
| A | 02/11/2026 | 11/11/2026 | 6 | 7 | Thiếu 1 |
| A | 02/11/2026 | 23/11/2026 | 14 | 14 | Đủ |
| A | 02/11/2026 | 20/11/2026 | 13 | 14 | Thiếu 1 |
| B | 02/11/2026 | 16/11/2026 | 7 | 7 | Đủ sau khi loại lễ/nghỉ bù |
| B | 02/11/2026 | 13/11/2026 | 6 | 7 | Thiếu 1 |
| A | 03/11/2026 | 23/11/2026 | 13 | 14 | Đợt hôm trước đủ nay không đủ |
| A | 03/11/2026 | 24/11/2026 | 14 | 14 | Đợt tiếp theo đủ |

Ví dụ A đầu tiên đếm **03, 04, 05, 06, 09, 10, 11/11**: không tính ngày
hiện tại 02/11, ngày khởi hành 12/11 hoặc hai ngày cuối tuần 07–08/11.

### Ví dụ lựa chọn trên cùng một nhóm tuyến

Với bộ A, ngày hiện tại 02/11/2026, mốc 14 ngày:

| Đợt | Nổi bật? | Ngày đi | Đủ mốc? |
|---|---|---|---|
| D1 | Không | 23/11/2026 | Có |
| D2 | Có | 27/11/2026 | Có |
| D3 | Có | 25/11/2026 | Có |
| D4 | Có | 20/11/2026 | Không |

- Có cả D1–D4 → chọn **D3**, gần nhất trong nhóm nổi bật đủ mốc.
- Bỏ nổi bật D2/D3 → chọn **D1**; D4 không được vượt qua mốc.
- Chỉ còn D4 → trạng thái rỗng trên khối trang chủ; D4 vẫn có thể xem trong
  lịch đầy đủ nếu còn đáp ứng các điều kiện công khai hiện hữu.

## Bằng chứng cần thu khi triển khai sau này

| Lớp | Bằng chứng mong đợi, chưa thực hiện |
|---|---|
| Unit | Ngày biên 7/6 và 14/13; hai đầu bị loại; cuối tuần/lễ/nghỉ bù/trùng ngày; qua năm; xếp hạng và đợt sau. |
| Integration | Cấu hình tuyến, lịch nghỉ và lịch công khai kết hợp đúng; cô lập site; giá/CTA đúng đợt; thay đổi editor có hiệu lực. |
| E2E/browser | Editor đặt mốc và nổi bật; homepage VI/EN, trạng thái rỗng, ngày đổi, lịch đầy đủ và liên hệ sale. |
| Platform | Múi giờ/ngày đổi và tính mới của kết quả; không ảnh hưởng site khác; nếu có migration thì có bằng chứng theo runbook. |

## Điểm cần chốt ở bước giải pháp

- Chỉ định cụ thể người cập nhật/xác nhận lịch nghỉ và nguồn lịch dùng hằng năm.
- Hành vi khi thiếu/chưa xác nhận lịch nghỉ năm cần dùng.
- Cách editor gán tour vào tuyến/nhóm tuyến, nơi đặt cấu hình và thời gian
  thay đổi bắt đầu có hiệu lực; chưa lựa chọn schema/API/giao diện.
- Số lượng/vị trí thẻ và tie-break giữa các đợt cùng ngày, cùng mức ưu tiên.

Các điểm trên không được tự coi là đã có thiết kế hoặc đã được nghiệm thu.

## Kiểm tra của lần soạn tài liệu

- Phép đếm của tám dòng fixture đã được kiểm bằng một đoạn Node độc lập,
  loại hai đầu và so sánh với số kỳ vọng: **8/8 khớp**.
- Đây chỉ là kiểm tra tính nhất quán của ví dụ, không kiểm implementation.
- Kiểm tra links/AC parser/Harness/Plane được ghi sau tại
  [tracking.md](tracking.md); không nâng proof ứng dụng từ việc soạn tài liệu.

## Candidate implementation — 04/11/2026

Historical requirements-only checkpoint above remains unchanged. Current acceptance evidence:

| AC | Actual verification | Result |
|---|---|---|
| 1 | WingsGo homepage VI/EN, anonymous desktop1440/mobile390; other-site/draft query guards | Pass local |
| 2 | Configurable route/combined assignment, thresholds, editor/admin save, canonical serial IDs | Pass local |
| 3 | Exclusive endpoints, Vietnam midnight, weekends, holidays/substitute/dedup, leap/cross-year | Pass unit |
| 4 | 7/6 and14/13 boundaries, later eligible departure from same tour | Pass unit/browser |
| 5 | Featured before nearest; changing featured selects November30 instead of December2 | Pass local |
| 6 | Missing confirmation/high threshold gives neutral schedule links with no unfiltered fallback | Pass browser |
| 7 | New day unit fixture; threshold/calendar/featured updates visible after request without restart | Pass local |
| 8 | November9 near departure excluded homepage, retained in full schedule with original CTA | Pass browser |
| 9 | Selected IDs3/4, prices2345/700, airline/date, EN CTA and prefilled contact form | Pass browser |
| 10 | User confirms public-sector calendar option; 2026–2027 source-backed bundle applied to isolated PostgreSQL candidate, idempotent noop verified, VI/EN desktop/mobile rechecked | Pass candidate/local |

### Actual public-sector calendar confirmation — 04/11/2026

The user confirmed the Vietnam public-sector holiday arrangement. The bundle is stored in `calendar-vn-public-sector-2026-2027.json`; source notes and rejected proposals are in `calendar-sources.md`. The local rehearsal applied only `SiteSettings.homepageDeparturePolicy.calendars`, preserved routes and the other tenant, then a second run returned `noop`. Focused calendar/application tests passed **58/58**; desktop1440 and English mobile390 browser checks passed with fresh screenshots and no console errors. This remains candidate/local evidence; no production CMS write or deployment occurred.

Final root commands and outcomes (evidence under `E:/repo/WingsTravel/us094-implementation-20261104/leader/`):

- `pnpm exec vitest run --config vitest.unit.config.mts` with10 targeted files: **171/171, exit0** (`unit-final.log`). US094-specific49 unit included.
- `pnpm exec vitest run --config vitest.component.config.mts` with6 targeted files: **98/98, exit0** (`component-final.log`). US094-specific4 component included.
- Scoped `pnpm exec eslint ...`: **exit0**, no warnings (`lint-final.log`).
- `pnpm exec next build --webpack`: **exit0**, including TypeScript (`build-final.log`). `pnpm run postbuild`: **exit0**.
- Isolated PostgreSQL migration up/down/up preserved existing row fingerprints; authenticated REST boundary **exit0** after final build (`http-boundary-final.log`), including existing site-manager permissions.
- Final `next start` production mode local browser: VI1440 and EN390 correct selections/no metadata leakage/no horizontal overflow (`production-mode-vi.log/png`, `production-mode-en-mobile.log/png`). Synthetic domain us094.localhost is necessary because existing production tenant lookup intentionally denies localhost fallback.
- Earlier native CMS editor save, four VI/EN desktop/mobile views, empty states, full schedule and CTA form evidence retained in the same leader folder.

Codex first release review found two P2 issues; AGY corrected both and root regressions now pass. Independent follow-up review was interrupted by provider usage limit before its verdict (`../release-review2.log` in run root). **No final independent GO claimed.** Story remains in review, not closed/released. No push/deploy/production CMS changes. Actual holiday calendar is not supplied; all QA calendar data synthetic. ARM64 runtime and complete repository suite not run.

### Resumed independent review — 04/11/2026

Final Codex verdict on application candidate4146f8cc: **GO for candidate/local technical readiness**, no remaining P1/P2/P3 in remediation scope. Reviewer independently reran109 unit/4 component (exit0) and canonical-ID/confirmation assertions under UTC and Asia/Bangkok (both PASS). See audit.md and run/release-review-resumed.log. Prior quota interruption is resolved. No app changes since final root171unit/98component/build/postbuild/browser checks, so those results remain applicable. AC10 still Partial pending actual annual holiday source and confirmation; no production/ARM64 or Full delivery claim.
