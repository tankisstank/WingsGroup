# R4 tour detail: bản sửa thời gian chờ phía server

Ngày: 2026-11-11, Asia/Bangkok. Trạng thái: source đã sửa và review độc lập; đang hoàn thiện test scheduling, RELEASE NO-GO.

## Phạm vi và nguyên nhân đã chứng minh

Worktree riêng: `us-closure-20261111/tour-performance/review-fixes`, base
`aa4be70eb0c8c64e3f24594ac4f11e2cef7e7034`. Những sửa auth/curation/logging có
audit riêng, không được tính thành bản sửa hiệu năng này.

- Header và metadata gọi `queryPublishedPageLocalesByExactPath`. Với WingsGo
  `/tour/:slug`, VI và EN trước đây chờ tuần tự dù mỗi resolver có transaction,
  deadline và quyết định xuất bản riêng. Test giữ lookup VI chưa hoàn tất cho
  thấy EN chưa được gọi: trước sửa exit1, 1 failed/5 passed, log
  `review-fixes/locale-scheduling-before.log`, bắt đầu 23:14:58 ICT.
- `getResolvedTourDetailBySlug` trước đây chờ departures xong mới đọc variants.
  Hai query chỉ cần ID của product, không dùng kết quả của nhau. Chúng vẫn phải
  hoàn tất trước merge variant, quyết định giá/lịch và chọn related tours.

Đây là hai chuỗi await thừa trong đường xử lý server. Chưa có bằng chứng rằng
chúng giải thích toàn bộ chênh lệch Lighthouse LCP/TBT đã ghi ở gate R4.

## Bản sửa tối thiểu

- `app/src/utilities/pageLocaleInventory.ts`: chỉ nhánh WingsGo tour dùng
  `Promise.all` cho các locale; giữ thứ tự locale đầu vào, loại riêng locale có
  lỗi/redirect/notFound, giữ resolver/cache/deadline/renderability hiện có.
  Các nhánh trang và site khác giữ nguyên.
- `app/src/tours/queries.ts`: `Promise.all` cho departures và variants sau khi
  product tồn tại. Giữ nguyên site scope, access, draft, fallbackLocale,
  normalization, variant merge và truy vấn related sau merge.

Không đổi schema, dependency, cache policy, CMS data, quyền hoặc release policy.
Không có API/export/config mới. Request có thể dùng nhiều connection DB đồng thời
hơn; phải đo lại load/performance trên image mới trước khi được coi là đủ gate.

## Kiểm chứng hiện có

Chạy từ `review-fixes/app`:

- `pnpm exec vitest run --config vitest.unit.config.mts tests/unit/wingsGoTourLocaleInventory.unit.spec.ts tests/unit/pageLocaleInventory.unit.spec.ts tests/unit/wingsGoLocalePolicy.unit.spec.ts tests/unit/wingsGoTourCatalogSeo.unit.spec.ts tests/unit/wingsGoScheduleMetadata.unit.spec.ts`: exit0, 87 tests/5 files; log `performance-locale-regression.log` ở worktree, bắt đầu 23:16:23.
- `pnpm exec vitest run --config vitest.config.mts tests/int/wingsSideTourScoping.int.spec.ts`: exit0, 11 tests, log `performance-tour-scoping-regression.log`, bắt đầu 23:18:38. File có tên integration nhưng dùng Payload mock; không gọi đây là bằng chứng PostgreSQL thật.
- `pnpm exec tsc --noEmit --incremental false`: exit0, `performance-typecheck.log` rỗng.
- ESLint ba file source/test đã sửa: exit0, 0 errors/33 warnings trong `queries.ts` hiện có, log `performance-eslint.log`.
- `git diff --check`: exit0, cảnh báo line ending ở payload-types từ công việc trước, không phải thay đổi nội dung hiệu năng.

- `pnpm exec vitest run --config vitest.unit.config.mts tests/unit/publicTourRoutingResolver.unit.spec.ts tests/unit/publicTourRoutingEndpoint.unit.spec.ts`: exit0, 84 tests/2 files, log `performance-resolver-regression.log`, bắt đầu 23:30:58.

Test scheduling của loader do subagent sở hữu file riêng đang hoàn thiện.

## Codex review độc lập

CLI `codext exec --dangerously-bypass-approvals-and-sandbox -C <review-fixes> -`,
đọc prompt `performance-review-prompt.txt`, exit0. Raw log đầy đủ:
`review-fixes/performance-independent-review.log`. Kết luận: không có finding
P1/P2/P3 về tính đúng trong phạm vi hai thay đổi source đã review.

Reviewer xác nhận product vẫn chặn query con khi không tồn tại; variant merge và
related vẫn chờ cả hai query thành công; site/access/draft không đổi. Mỗi resolver
locale có req/context/transaction riêng; commit/rollback/late-acquisition cleanup
được giữ. Reviewer tự chạy 10 locale tests và 3 failure/deadline/cleanup tests,
đều exit0, 70 case ngoài phạm vi bị skip có ghi rõ. Tại thời điểm reviewer kết
thúc 23:25 ICT, test scheduling của subagent chưa có nên chưa được reviewer đọc.
Harness binary ở worktree thiếu; parent chạy matrix từ repo chính sau đó exit0.

Hai giới hạn cần giữ khi đánh giá: `Promise.all` quan sát rejection nhưng không
hủy query còn lại, lỗi được ném đầu tiên có thể khác thứ tự serial; pool dùng
connection đồng thời nhiều hơn, hành vi timeout khi contention chưa được chứng
minh bằng load test thật. Đây là rủi ro vận hành phải đo ở gate mới, không phải
finding đã bị bỏ qua hoặc bằng chứng release đủ điều kiện.

## Giới hạn release

Readback khóa lúc `2026-11-11T16:20:10.717777Z` = 23:20:10 ICT:
`production-state-readback-232010.json`, actual readiness `ready`, current8054,
previous2265, manifest45/hash và ba container identity/restart0/OOMfalse không đổi.
Policy hash56692f6d không đổi, expiry23:59 ICT, còn2329.282223s, activation window
đã đóng từ20:29. Không tự gia hạn, build VPS, cleanup/eviction hay activation.

Chưa build image ARM64 chứa patch, chưa full matched performance gate mới, public
baseline, simulator/E2E hoặc production acceptance. Gate thất bại cũ vẫn giữ
nguyên; cohort hết guard vẫn INVALID. Không suy ra LCP/TBT mới từ unit test.
US-056/075/077/086 tiếp tục mở, ngày và quyết định business giữ nguyên.

## Chốt bằng chứng source — 2026-11-11 23:45 ICT

Parent đã bổ sung test ngay trong `wingsSideTourScoping.int.spec.ts`: giữ
departures pending, variants vẫn khởi chạy với đúng site3/product498, draftfalse,
overrideAccessfalse và fallbackLocalefalse. Suite mới 12/12 qua lúc23:37:03,
`performance-tour-scoping-final.log`. Hai case mới kiểm tra từng locale lỗi riêng
vẫn giữ locale còn lại; bộ locale cuối89/89 qua, `performance-locale-regression-final.log`,
bắt đầu23:33:13. Tổng bộ parent cuối:89+12+84=185 tests. Đây là test thực thi
code với mock I/O, không phải số đo PostgreSQL/load/browser mới.

`performance-typecheck-final.log` và `performance-test-eslint-final.log` đều rỗng,
CLI exit0; `git diff --check` riêng bốn file patch exit0. Không thêm logic source
sau lần Codex review. `performance-source.patch` chứa đủ hai source và hai test
file parent sửa. `performance-source-validation.json` ràng buộc14 artifact bằng
SHA256, status `BOUNDED_SOURCE_WATERFALL_PATCH_VERIFIED_RELEASE_NO_GO`.
Module test được giao subagent chưa trả kết quả, không được tính vào185 test hoặc
khai là đã được reviewer đọc; test barrier parent hiện có đã chạy thành công.

Đã dùng skill `wingstravel-plane-sync` để cập nhật proof, giữ trạng thái/ngày:
`pnpm run plane:preview` exit0 và `pnpm run plane:sync:workitems` exit0,
lọc US-056/075/077/086, patched23/missing0. Script read-only
`verify-plane-followup.mjs` exit0, actual16:42:37.952Z, missingCount0,
missingDates0,genericChildNames0,incorrectEpicParents0. Raw logs ở thư mục
tour-performance: `plane-*-performance-patch.log`. Plane plan không hỗ trợ
Initiatives; giữ mapping Project/Epic/US hiện có.
