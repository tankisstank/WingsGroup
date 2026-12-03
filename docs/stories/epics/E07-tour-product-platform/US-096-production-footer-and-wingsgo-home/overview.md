# US-096 — Cập nhật footer WingsGroup và trang chủ WingsGo

## Trạng thái bàn giao — 19/11/2026

**Đã bàn giao R10** (`0fc02f52`). Chủ dự án chấp nhận hiện trạng production; mở lại US-096 nếu cần tối ưu thêm. Harness: `implemented`; Plane: `Đã bàn giao`. Các mốc chuẩn bị dưới đây là lịch sử, không phải trạng thái triển khai hiện tại. Xem [kiểm chứng production](validation.md#r10-production) và [hồ sơ bàn giao](tracking.md#r10-handover).


## Final preparation status — 14/11/2026,22:18ICT

**in_progress; source corrections accepted, release NOT_READY.** Candidate
c035a43c0c3fa00f50c2d6bfded6fbe94f92e05c,44paths,production8054 ancestor;
ledgera1cd6d4d. Independent actual finalreview resolves remaining ancestorP2,
no newP1/P2/P3 in reviewed scope. Fresh314unit54component34mocked integration,
tsc/ESLint/build/postbuild/package0; realPG4editorlock rejects+applyrollback0.
Currentarchive8ae037a8 CRC/extraction pass, not ARM64/runtime acceptance.
All older heads/tables below are historical. See latesttracking/validation/audit
and us096-implementation-20261111/deploy-readiness-20261114/READINESS.md.

Contract unchanged: Số 1 Phạm Huy Thông, Giảng Võ, Hà Nội; WingsGo catalogat/,
oldhome/ve-wingsgo,keep/gioi-thieu; exactGET/HEAD/tour HTTP308to/ preservingquery,
no literal/tour308route. All7productionAC remain open,proof0/0/0/0. NativeARM64,
backuprestore,resourceslot/capacity,runtimecache/media/locale/browser/performance
and coordinatedrollback gates still block readiness. No deadline/deploy/push/
productionCMSwrite or policy/resource takeover.

## Current readiness — 14/11/2026, 22:06 ICT

**in_progress / NOT_READY; chưa deploy, chưa nghiệm thu7AC.** Candidate hiện hành
là production-candidate commit14654b559c9acb818153ba31ef241cb92889fc49 trên
restored8054,42paths; manifest SHA552e8b465f2e183bc47d0417ca0e31c7d2c5816b08ea940e25a94da8df410f8a.
Xem tracking/validation/audit checkpoint đầu file và implementation artifact
us096-implementation-20261111/deploy-readiness-20261114/READINESS.md.
Candidate-projected/db103f64/31966/e64808f và f4ea9bfb không phải release cuối;
các bảng/kết quả cũ bên dưới chỉ là lịch sử, không kế thừa làm proof hiện hành.

Contract đã chốt: office **Số 1 Phạm Huy Thông, Giảng Võ, Hà Nội** qua CMS;
WingsGo `/` đọc catalog CMS `/tour`; home CMS cũ chuyển public `/ve-wingsgo`,
giữ riêng `/gioi-thieu`. ExactGET/HEAD `/tour` trả HTTP308 tới `/`, giữ query,
không phá tour detail; literal `/tour308` bị REJECT. Không đổi legal identity,
site/locale/publication/governance hoặc xóa lịch sử.

Fresh296unit+26component regression,38test mới cho haiP2 preview/link identity,
tsc/build/postbuild/package0; realPG4editorlock rejection+unlockedapply/rollback0.
Independent re-review42path đang chờ, chưa source/releaseGO. Chưa có nativeARM64,
backuprestoreproduction/runtimecache/media/locale/matchedperformance/browser7AC.
Productionread-only current8054/previous2265,manifest47,ready; policy còn hạn đến
15Nov23:59ICT chỉ áp dụng31796CriticalCH, không phải slotUS096. No handoff/capacity
PASS, không tự lấy tài nguyên/renew/prune. Harness proof0/0/0/0 giữ nguyên;
ngày11Nov là mốc soạn, không phải deadline phát hành.

## Status

`in_progress` — đã triển khai candidate local ngày **11/11/2026** và diễn tập
CMS trên DB disposable. Chưa nghiệm thu toàn story, chưa phát hành production.
Xem [design.md](design.md) và [validation.md](validation.md) để phân biệt kết quả
đạt, lỗi còn mở và phần chưa kiểm.

## Lane

`normal` với kiểm chứng tăng cường: thay đổi hành vi public, hành vi đã có và
nhiều site. Giữ kiến trúc Payload-first, không thêm schema/collection hoặc
dependency. Ngày 11/11/2026 phạm vi được mở rộng sang triển khai production
US-096 và nghiệm thu thực tế đủ 7 AC, thay giới hạn local-only trước đó.
Quyền này không miễn gate release: nguồn sạch kế thừa production, consultation
toàn candidate, backup/restore/rollback, ARM64, preview và performance trước/sau.
Không đưa thay đổi ngoài US-096 vào release hoặc sửa dữ liệu không liên quan.

## User Story

Là người phụ trách website, tôi muốn địa chỉ văn phòng du lịch được cập nhật
qua CMS trên mọi trang/site đang sử dụng địa chỉ này, gồm WingsGroup, WingsGo
và các site liên quan, và khách vào WingsGo thấy ngay danh sách tour, đồng thời vẫn
truy cập được nội dung giới thiệu hiện có, để thông tin liên hệ chính xác và
khách tìm tour thuận tiện hơn.

## Tracking

- Một US duy nhất: **US-096**, Epic **E07 — Nền tảng sản phẩm tour WingsGo**,
  project **WingsGo**; phần địa chỉ áp dụng cho mọi trang/site đang sử dụng
  cùng địa chỉ văn phòng du lịch, không chỉ `wingsgroup.vn`.
- Owner mặc định: `c0508g`. Reviewer và dependency chưa được chỉ định.
- Harness: `in_progress`; proof unit/integration/E2E/platform đều `0` vì chưa
  đủ bằng chứng toàn story, không đồng nhất test pass với production acceptance.
- Plane: `Đang thực hiện`, proof `Pending`.
- `start_date` và `target_date`: **2026-11-11**, chỉ là mốc soạn yêu cầu theo
  quy ước tracking; **không phải deadline triển khai hoặc ngày phát hành**.
  Đã cho triển khai production khi đủ gate; chưa chốt deadline phát hành.

## Nguồn yêu cầu

Yêu cầu người dùng ngày 11/11/2026:

1. Cập nhật địa chỉ văn phòng du lịch qua CMS thành
   **Số 1 Phạm Huy Thông, Giảng Võ, Hà Nội**, áp dụng đầy đủ cho mọi trang/site
   đang sử dụng địa chỉ này, gồm WingsGroup, WingsGo và các site liên quan.
2. Đưa trang `https://wingsgo.vn/tour` thành trang chủ WingsGo; home hiện tại
   chuyển thành trang Giới thiệu/About.

Ảnh người dùng cung cấp được lưu tại [footer-before.png](footer-before.png).
Ảnh cho thấy dòng hiện tại có phần **Tầng 12, Ngọc Khánh Plaza,** đứng trước
địa chỉ cần giữ. Đây là bằng chứng đầu vào, không phải ảnh kiểm tra live.

## Product Contract

### AC1 — Địa chỉ văn phòng qua CMS trên các trang/site liên quan

Dòng sau cập nhật phải hiển thị:

> Văn phòng du lịch: Số 1 Phạm Huy Thông, Giảng Võ, Hà Nội

Bỏ phần `Tầng 12, Ngọc Khánh Plaza,` khỏi đúng dòng này. Giữ thông tin trụ sở
chính, tên pháp nhân, mã doanh nghiệp, hotline, email, menu và các nội dung
khác. Cập nhật đúng trường địa chỉ trong CMS để áp dụng cho mọi trang đang
sử dụng địa chỉ này, kể cả footer và các bề mặt liên hệ dùng chung dữ liệu,
trên WingsGroup, WingsGo và các site liên quan; không giới hạn ở `wingsgroup.vn`.

Kiểm kê nguồn CMS theo site/locale trước khi ghi. Nếu các site dùng bản ghi
riêng, cập nhật đủ các bản ghi chứa cùng địa chỉ văn phòng này; không thay
địa chỉ của văn phòng khác. Ưu tiên cập nhật nội dung CMS, không thay hàng loạt
chuỗi trong code hoặc chỉ sửa seed. Nếu có trang không đọc địa chỉ từ CMS,
ghi rõ ngoại lệ và đánh giá thay đổi tối thiểu cần thiết trước khi sửa code.

Kiểm tra desktop/mobile trên các trang/site bị ảnh hưởng. Với bản ngôn ngữ
khác, giữ nhãn phù hợp locale và bảo đảm địa chỉ không mâu thuẫn; không tự
viết lại nội dung ngoài yêu cầu.

### AC2 — Đưa danh sách tour lên trang chủ WingsGo

Khách truy cập `https://wingsgo.vn/` phải thấy trải nghiệm danh sách tour đang
được phục vụ tại `/tour`, gồm tìm kiếm/lọc/phân trang và CTA hiện có nếu chúng
đang xuất hiện tại trang đó. Tái sử dụng dữ liệu, curation và renderer hiện
hành; không làm một bản sao catalog độc lập hoặc thiết kế lại trang.

Yêu cầu người dùng là đổi vai trò trang; chưa chỉ định cơ chế URL. **Đề xuất**:
phục vụ nội dung catalog ngay tại `/`, URL trên thanh địa chỉ vẫn là `/`,
không chỉ đổi link menu “Trang chủ” sang `/tour`.

### AC3 — Giữ home cũ thành trang Giới thiệu

Giữ nội dung và media của home hiện tại ở một trang Giới thiệu/About có thể
truy cập từ menu. **Đề xuất slug tiếng Việt `/gioi-thieu`**, nhãn menu “Giới
thiệu”; dùng `/about` chỉ nếu quy ước route hiện tại yêu cầu. Khi implementation,
kiểm kê trang/slug có sẵn trước để tránh ghi đè một trang Giới thiệu khác.
Chốt đường dẫn cuối trong design/validation trước khi thay đổi dữ liệu.

Giữ khả năng biên tập trong CMS, publication state và locale hiện hành. Các
khối tour động vốn có của home cũ vẫn được bảo toàn trong bước chuyển trang;
việc bỏ/biên tập lại để thành nội dung giới thiệu thuần túy là yêu cầu bổ sung,
không tự làm trong US này. Đối chiếu tác động với US-091/US-094 để không làm
mất giá từ và chính sách lựa chọn lịch khởi hành đã có.

### AC4 — Điều hướng và URL cũ

Logo và “Trang chủ” của WingsGo trỏ tới `/`; “Giới thiệu” trỏ tới trang giữ
home cũ. Rà soát header, footer, breadcrumb và CTA trỏ tới các trang này.

**Đề xuất tương thích**: `/tour` chuyển hướng vĩnh viễn một bước tới `/` sau
khi xác nhận route thực tế. Giữ query tìm kiếm, bộ lọc và phân trang hợp lệ;
back/forward hoạt động và không tạo vòng chuyển hướng. Đường dẫn chi tiết
`/tour/<slug>` (nếu có), trang lịch khởi hành và link tour đang được dùng không
bị bắt nhầm bởi rule cho `/tour`. Không tạo hai trang Giới thiệu trùng nội dung.

### AC5 — SEO và locale

Đối chiếu title, description, H1, canonical, sitemap, robots, Open Graph,
hreflang và structured data đang có cho ba vai trò: home mới, catalog cũ và
Giới thiệu. Canonical của home mới là URL gốc phù hợp locale; Giới thiệu có
canonical riêng. Không để canonical của home mới trỏ vòng về `/tour` hoặc
sitemap tiếp tục liệt kê URL chuyển hướng như trang nội dung độc lập.

Giữ các quy tắc SEO cho query lọc đang có; không tự nới indexability. Kiểm tra
VI/EN theo locale mà production thực sự hỗ trợ và quy tắc fallback hiện hành;
không mặc định rằng `/en/tour` hoặc `/about` đang tồn tại. Không mở thêm locale.

### AC6 — CMS, cache và cô lập theo site

Trước implementation, xác định nơi quản lý footer, homepage và slug trong
CMS/code. Ưu tiên cập nhật đúng nguồn quản trị hiện có, không sửa dữ liệu seed
rồi coi như production đã cập nhật. Giữ khóa site/locale và quyền truy cập.
Sau thay đổi, revalidate/invalidate các cache liên quan theo cơ chế hiện có,
kiểm tra phiên khách mới và phiên đã cache thấy đúng nội dung.

Phần địa chỉ tác động mọi trang/site trong danh sách kiểm kê đang sử dụng
cùng địa chỉ văn phòng; thay trang chủ và Giới thiệu chỉ tác động WingsGo.
Làm mới cache theo site/locale cho toàn bộ bản ghi địa chỉ được cập nhật;
kiểm tra các trang dùng chung dữ liệu, không chỉ trang chủ. Cô lập site không
có nghĩa bỏ qua site thuộc phạm vi cập nhật địa chỉ: chỉ ghi đúng trường và
bản ghi đã xác định, giữ nguyên địa chỉ khác, tour, media, lead/booking và
các bản nháp ngoài phạm vi. Smoke test cả site bị ảnh hưởng và site ngoài phạm vi.
Không cần thay schema hoặc kiến trúc theo yêu cầu hiện tại; nếu phát sinh phải
đánh giá riêng trước khi code.

### AC7 — Kiểm chứng và phát hành production

US chỉ được coi là phát hành khi có bằng chứng mới sau lần thay đổi cuối:
ảnh desktop/mobile, kiểm tra nội dung thực tế và luồng duyệt trang, URL/query,
console/network, cache, CMS và multisite. HTTP 200 hoặc kiểm tra cú pháp riêng
lẻ không đủ chứng minh yêu cầu.

Trước release hoặc đóng story, thực hiện Codex Consultation Gate theo
`AGENTS.md`, ghi và xử lý mọi finding P1/P2/P3. Nếu có deploy Oracle ARM64,
tuân thủ runbook, provenance, image bất biến, backup/restore, native runtime,
readiness và performance gate trước/sau. Lưu snapshot nội dung/route trước
thay đổi, gồm toàn bộ bản ghi địa chỉ theo site/locale, và diễn tập rollback
cả nội dung CMS lẫn code/cache; rollback image
đơn thuần không hoàn tác được CMS. Phát hành production US-096 đã được cho phép
trong phạm vi mở rộng ngày 11/11/2026; chỉ thực hiện sau khi các gate trên đạt
và có bàn giao slot/tài nguyên từ owner release đang theo dõi. Không coi quyền
deploy là nghiệm thu hoặc cho phép thay đổi ngoài US-096.

## Acceptance Criteria

- Cập nhật địa chỉ qua CMS cho mọi trang/site dùng cùng văn phòng.
- Hiển thị danh sách tour tại trang chủ WingsGo.
- Giữ home cũ thành trang Giới thiệu có thể biên tập.
- Cập nhật menu và giữ tương thích URL tour cũ.
- Đồng bộ SEO và locale khi đổi vai trò các trang.
- Làm mới cache và giữ cô lập dữ liệu giữa các site.
- Kiểm chứng luồng thật và hoàn thành gate phát hành.

## Các bề mặt phải rà soát khi triển khai

| Bề mặt | Việc cần xác định/kiểm tra |
| --- | --- |
| Địa chỉ + nguồn CMS các site | Danh sách site/bản ghi/locale cùng văn phòng, footer và mọi trang dùng chung địa chỉ; ngoại lệ không đọc CMS |
| Resolver trang chủ/catalog WingsGo | Route `/`, `/tour`, locale, CMS page type |
| Nội dung home cũ | Page ID, slug, bản nháp, media, khả năng preview/edit |
| Callers điều hướng | Header/footer/logo/breadcrumb/CTA và link bên ngoài |
| SEO + cache | Canonical/sitemap/hreflang/metadata, invalidation theo site |
| Tests + fixtures + config/exports | Cập nhật kỳ vọng route, link và nội dung bị đổi; không thay fixture ngoài phạm vi |
| Release | Snapshot và rollback mọi bản ghi địa chỉ bị đổi, nội dung/route WingsGo, native/runtime/performance gate |

Đường dẫn và hash candidate được ghi tại
`us096-implementation-20261111/candidate-projected.json`; một số file chứa dirty work
có trước, đã được bảo toàn. Quyết định sau kiểm kê: dùng `/ve-wingsgo` cho home
cũ vì `/gioi-thieu` đã có nội dung riêng; catalog giữ bản ghi CMS `/tour` và
render tại `/`. Chi tiết và giới hạn trong [design.md](design.md).

## Relevant Product Docs

- [US-092 — Tour catalog v2](../US-092-wingsgo-tour-catalog-v2/overview.md).
- [US-094 — Chính sách lịch khởi hành homepage](../US-094-wingsgo-homepage-working-day-departures/overview.md).
- `docs/stories/epics/E07-tour-product-platform/US-091-wingsgo-homepage-lowest-price.md`.
- `docs/runbooks/oracle-vps-arm64-deployment.md`.
- `docs/runbooks/production-performance-gate.md`.
- `docs/runbooks/production-vps-cleanup.md` nếu cần dọn tài nguyên phục vụ release.

## Validation

| Layer | Bằng chứng cần có khi triển khai | Hiện tại |
| --- | --- | --- |
| Unit | Route chính xác, query/locale, canonical và cô lập domain | 297/297 targeted pass; component mới nhất 22/22 pass, 4 file |
| Integration | Địa chỉ CMS đúng bản ghi/site/locale trên toàn phạm vi; resolver, dữ liệu home cũ và cache | CMS disposable apply/rollback 2 trường pass; corporate routes 16/18, 2 fail |
| E2E | Desktop/mobile: địa chỉ trên các trang/site liên quan; WingsGo home → lọc tour → chi tiết; logo; Giới thiệu; URL cũ | Browser local có ảnh/DOM, lọc/tải thêm; chi tiết/EN pass trên PG fixture tổng hợp, không phải catalog production |
| Platform | CMS edit/preview/publish phù hợp; readiness/native ARM64; smoke site khác | Typecheck/build pass; PG CMS draft save/reopen pass trên fixture, published giữ nguyên; preview destination503, ARM64 chưa kiểm |
| Release | Codex audit, backup/restore, performance trước/sau và rollback | Consultation 429; rollback CMS disposable pass; production/performance chưa kiểm |

Dùng agent-browser cho QA tương tác theo quy tắc repo. Chỉ dùng committed
Playwright suite khi chạy/cập nhật E2E tự động. Lệnh verify hiện hành của
candidate phải exit 0 trước khi báo hoàn tất triển khai.

## Evidence

Lệnh, kết quả và giới hạn được ghi trong [validation.md](validation.md) và
[tracking.md](tracking.md). Artifact local nằm tại
`us096-implementation-20261111/`. Inventory production chưa có (public CMS
403); 10 mentions trong version mồ côi vẫn cách ly, không sửa đoán. Không ghi
CMS production, push hoặc deploy. Chưa đủ bằng chứng đóng 7 AC.


