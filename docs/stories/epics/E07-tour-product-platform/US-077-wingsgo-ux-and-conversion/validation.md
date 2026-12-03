# Validation — US-077

## Đóng US-077 — 22/11/2026

- Chủ dự án xác nhận đóng phạm vi bàn giao. Bản `5be32d77` mở nhận lead lúc 12:31 ICT. Đối chiếu lại trên VPS xác nhận đúng digest ARM64, app không có lần restart và PostgreSQL/Redis sẵn sàng. Bản quay lui `e9bec997` còn giữ. Migration và unique index chống trùng đã có trên production.
- Trình duyệt desktop/mobile mở popup đúng tour 127, đợt 198. Lượt gửi thử production trả 202 và CMS xác nhận duy nhất lead #13, site WingsGo, form 16, trạng thái thông báo `delivered`. Tên và số điện thoại tự điền ở tour khác và trang Liên hệ trong cùng tab. Hai form không có ô đồng ý riêng. [Biên bản phát hành và kiểm thử](../../../../../us077-contact-release-20261120/RELEASE.md)
- Rà soát Codex bản `5be32d77` đã xử lý điều kiện tương thích form 16 của bản quay lui. Rà soát ngoại lệ hiệu năng không ghi nhận P1/P2. P3 về băm và giải mã artifact từ hai lượt đọc đã sửa thành một lượt đọc và kiểm lại 13 ca. Cửa sổ 90 giây được duyệt cho bản này. Việc hoàn tất của từng handler cũ không được xác nhận trực tiếp. [Rà soát form và rollback](../../../../../us077-contact-release-20261120/codex-review-followup.md) · [Rà soát ngoại lệ](../../../../../us077-contact-release-20261120/codex-performance-waiver-review.md) · [Kiểm lại bản sửa](../../../../../us077-contact-release-20261120/waiver-proof-self-check.log)
- TASK-01 tiếp tục hoãn. Kiểm thư thực nhận trong inbox thuộc US-107. Hiệu năng được theo dõi trong [US-086 AC6](../../E03-ai-agent-seo-and-theme/US-086-optimize-wingsgroup-wingsgo-seo.md). Source phát hành còn ở nhánh `work/us077-remember-contact-20261120`; bản chạy và bản quay lui giữ theo hồ sơ phát hành.

## Acceptance Criteria

1. TASK-02/03: WingsGo header/footer/widget hoạt động ở desktop/mobile, dùng
   Hotline `tel:0912910101`, Zalo OA hiện hữu và đúng email/địa chỉ WingsGo;
   keyboard/focus/escape hoạt động trong widget.
2. TASK-04: form có tên, điện thoại, điểm đến, ngày đi, số khách, tour quan tâm;
   tên/điện thoại/số khách được validate; ngày và số khách được chuẩn hóa;
   API lưu site WingsGo lead và không nhận sai tenant hoặc departure không khớp.
3. TASK-06: trang chủ hiển thị tối đa một departure hợp lệ mỗi Hàn/Nhật/Trung;
   hãng, ngày, giá và tình trạng cùng nguồn departure (mã chuyến bay hiển thị
   khi đã có); khi một thị trường chưa có lịch hoàn tất mở bán, fallback thể hiện
   trạng thái thân thiện với khách hàng "Lịch đang cập nhật" và nút "Hỏi WingsGo"
   thay vì thuật ngữ quản trị nội bộ "Chưa publish"; ba huy hiệu và `/lich-khoi-hanh`
   link chính xác.
4. TASK-07: Hero trang chủ hiển thị tối đa ba mini-card tour do CMS curate từ Page `/tour`
   kèm thumbnail ảnh và badge ưu đãi thực tế; khối lịch bên dưới hiển thị với tiêu đề "Lịch khởi hành sắp tới"
   (loại bỏ trùng lặp nhãn "Tour đang mở bán"); khối "🔥 Tour đang được quan tâm nhất" khôi phục lại Grid 4
   WingsGoTourCard đầy đủ hình ảnh, badge, giá và tóm tắt; ba thị trường điểm đến vẫn có URL chính xác, không dựng fake popularity.
5. TASK-13: itinerary accordion mở/đóng; bảng lọc tháng theo năm; giá gốc/ưu
   đãi/điểm/status chỉ hiện khi có dữ liệu hợp lệ; PDF download hoạt động khi
   fixture có PDF và ẩn khi thiếu. Bấm “Giữ chỗ ngay” mở form ngắn tại trang tour
   và hiển thị đúng đợt đã chọn. Khách chỉ nhập dữ liệu cần để liên hệ lại.
   Popup giữ chỗ và form Liên hệ chính của WingsGo không có ô đồng ý riêng.
   Submit dùng luồng TASK-04, lưu một lead WingsGo
   với đúng tour/đợt/ngày/nguồn và chỉ báo đã nhận yêu cầu sau khi lưu thành công.
   Khi gửi lỗi, form giữ dữ liệu để thử lại. Kiểm tra trên desktop, mobile và
   bàn phím với dữ liệu QA và mail sink. Bằng chứng cũ cho redirect `/lien-he`
   chưa bao phủ hành vi tại chỗ này.
6. TASK-14: title/intro, ba market cards và CTA cuối trang render đúng VI/EN;
   links tới tour, liên hệ, tel/Zalo hợp lệ.
7. Regression: các site WingsSide, WingsGroup và form/lead submissions hiện hữu
   giữ nguyên hành vi; request cũ vẫn được chấp nhận.
8. TASK-01 giữ trạng thái hoãn, không code hoặc cập nhật Done.

## Test Matrix

| Layer | Proof |
| --- | --- |
| Unit | departure priority/freshness, day-only Asia/Ho_Chi_Minh, month grouping, price formatting, valid PDF MIME, lead-context allowlist and server validation |
| Integration | collection config and migration compatibility; API creates WingsGo submission, persists selected departure context, rejects cross-site/mismatched IDs, preserves existing payload and queue behavior |
| Component | form errors/success state; header/footer/widget; selected departure prefills contact dialog; four curated tour and three destination cards; monthly tabs and empty/missing-data states |
| Browser | `/`, `/lien-he`, `/lich-khoi-hanh`, representative tour detail in VI/EN at 390, 768, 1024 and 1440px; navigation, dialog close/focus, download fixture, form submit to controlled sink only |
| Regression | WingsSide/WingsGroup shared chrome, existing legacy lead submissions, sitemap/canonical/page builder behavior; no invented price, airline, availability or popularity |
| Platform | typecheck, lint, targeted tests, build; staging/read-only production smoke and schema/migration health |

## Hero curation and Visual Card Grid checkpoint — 2026-10-13 ICT

- SOURCE: `cmsPage.tsx` gọi `getWingsGoFeaturedTours` với `locale` cho riêng homepage WingsGo,
  truyền card đã chuẩn hóa vào `RenderHero`/`HighImpact` qua `heroFeaturedTours` và truyền `featuredTours`
  vào `WingsGoHomepageSections`.
- SOURCE: `HighImpactHero` nâng cấp panel thương mại thành danh sách mini-card có thumbnail ảnh bo góc,
  badge ưu đãi cam/amber nổi bật khi có `promoLabel`, tiêu đề, ngày bay/hãng và giá rõ nét.
- SOURCE: `WingsGoHomepageSections` đổi tên khối 1 thành `Lịch khởi hành sắp tới` (tránh lặp nhãn "Tour đang mở bán")
  và khôi phục khối `🔥 Tour đang được quan tâm nhất` với Grid 4 `WingsGoTourCard` đầy đủ ảnh lớn, badge, tóm tắt và giá.
- PASS: `pnpm exec tsc --noEmit --pretty false` và `git diff --check`.
- PASS: targeted ESLint trên toàn bộ 8 file liên quan, 0 errors / 0 warnings.
- PASS: `wingsGoCatalog.unit.spec.ts` (10/10) và `wingsGoPriorityMarketDeparture.unit.spec.ts` (3/3), 13/13 unit tests;
  `heroPresentations.component.spec.tsx` (7/7) và `wingsGoTourCatalog.component.spec.tsx` (4/4), 11/11 component tests.
- PASS: `pnpm run build`; Next compile, TypeScript, static pages 20/20 và postbuild standalone preparation đều thành công.
- PENDING: browser smoke mới cho homepage VI/EN ở 390px và 1440px; chưa đánh dấu các task Plane Hoàn tất chỉ từ bằng chứng local này.

## Safe Test Data

- Use local or staging data and an email sink. No real customer PII and no
  submission that notifies the production sales team.
- Use test departures for all three markets, one sold-out, one limited, one
  stale/expired, one with original price/points, and one without optional data.
- Use a test PDF only to exercise MIME/download behavior. Real sales PDFs and
  production content completion are not acceptance gates.

## Release Evidence

- Commands and exit codes for targeted tests/build.
- Sanitized API proof showing site, form, tour/departure relationship and
  persisted context, with IDs redacted where needed.
- Browser screenshots/URLs for four surfaces, VI/EN and narrow/wide viewport.
- Before/after diff review proving no unrelated dirty work was reverted.
- Migration status and deployment/rollback evidence if schema changes.
- Plane child status changes only after the corresponding acceptance criteria
  and evidence pass; TASK-01 remains backlog/deferred.

## Checkpoint — 2026-09-22 ICT

- PASS: `pnpm exec tsc --noEmit --pretty false`.
- PASS: targeted ESLint on changed WingsGo, lead-form, header/footer, API, and
  local SQLite schema files; no lint errors.
- PASS: 33 targeted unit tests, 15 lead-form component tests, and 2 isolated
  SQLite bootstrap integration tests.
- PASS: `pnpm run db:migrate:smoke`; every registered migration, including
  `20260921_090000_wingsgo_departure_lead_context`, applied to an ephemeral
  PostgreSQL 16 database with no pending migration.
- INCOMPLETE: `agent-browser` reached an existing local dev server, which
  returned a Next.js server-error screen before WingsGo content rendered. No
  form was submitted. Desktop/mobile, keyboard, dialog, PDF download, and
  cross-site visual regression evidence are still required.
- INCOMPLETE: the code does not create sales inventory. Current CMS content
  needs valid future departure data, four curated tour selections, and the
  contact Form definition before TASK-04/06/07/13/14 can be accepted. No values
  were invented.
- PASS (source): WingsGo contact query context now prefills the available
  destination, departure date, tour-interest and message fields; the WingsGo
  phone field exposes native `0[0-9]{9}` validation. The lead form component
  suite passes 15/15 after this change.
- FAIL (production frontend audit): an independent read-only browser audit of
  `https://wingsgo.vn` still found the seven previously recorded gaps: missing
  homepage hot-tour/market sections, missing tour accordion/PDF/month matrix,
  incomplete contact form, missing schedule sales blocks, stale shared chrome,
  missing enquiry prefill in the deployed build, and missing widget emoji.
  This is deployment/CMS-content evidence, not proof that the current source
  lacks those renderers. Do not mark the affected tasks Done until the release
  containing the current source and the WingsGo CMS form/curation data is
  published and rechecked.
- Plane API read-after-write confirms US-077 and TASK-02/03/04/06/07/13/14 are
  `In Progress`, TASK-01 remains `Backlog`, and the seven active tasks are
  children of US-077. Existing Plane `start_date` / `target_date` values are
  null; a new target date was not provided. `plane:preview` still does not map
  US-077 (`storyCount=0`); a targeted work-item sync was attempted after this
  audit but the Plane API was unreachable, so no remote status was overwritten.

## Production checkpoint — 2026-09-23 ICT

- PASS: release `ae7ecf78942f526999c2205b01e0b7e5636b920e` is live at
  `https://wingsgo.vn`; the PostgreSQL migration
  `20260921_090000_wingsgo_departure_lead_context` applied successfully and
  `migrate:status` reports no pending migration. `/api/health/live` and
  `/api/health/ready` return HTTP 200; the previous app image is retained as a
  rollback tag.
- PASS: production Form 16 now contains `full-name`, `phone`, `destination`,
  `departure-date`, required `guests`, and `tour-interest`. Browser proof at
  `/lien-he` shows the requested banner, selling points, office addresses and
  CTA. Native phone validation rejects `abc` (`pattern=^0[0-9]{9}$`), and a
  read-only query proof prefills destination, departure date and tour interest.
  The isolated `leadSubmissionRoute.int.spec.ts` suite passes 19/19 for
  validation, persistence, site ownership, context and rate-limit paths. No
  production lead was submitted.
- PASS: production homepage renders the upcoming-departures block, three
  commitment badges, four CMS-curated `Hot` tours (IDs 22, 23, 27, 57), the
  `Xem tất cả các Tour` CTA, and market links to Hàn/Nhật/Trung Quốc. Mobile
  390px has no horizontal overflow.
- PASS: production `/lich-khoi-hanh` renders the 2026 title, three market cards,
  final consultation CTA with hotline/Zalo, and no horizontal overflow at 390px
  and 1440px.
- PASS: production tour detail has six native `<details>` itinerary days,
  month tabs and the selected-departure CTA. The PDF control is correctly
  disabled because no production PDF media is attached; no download was
  claimed.
- PASS: the shared header/footer and contact widget are visible in production;
  the widget exposes `📞`, `✉️`, `💼`, tel/mail links and contact-page CTA at
  390px without overflow.
- REMAINING: TASK-04 still needs a controlled non-production submit/lead
  persistence proof; TASK-06 and TASK-14 need CMS-owned future China data plus
  verified flight codes/prices before those data gates can be closed. TASK-13
  needs an approved PDF asset for a download proof. External email/webhook/
  Google Sheets delivery remains outside this read-only browser proof.

## Hotfix checkpoint — 2026-09-23 ICT

- PASS: release `bc2a5230e706c528d036789979a2b17b7c2678ed` is live with the
  existing media volume, PostgreSQL and Redis containers unchanged; live/ready
  health checks return HTTP 200.
- PASS: TASK-06 now treats a future departure as public only when airline,
  flight number and governed price are all present. The homepage shows
  `Chưa publish` for an incomplete future departure instead of exposing
  `Đang cập nhật`, `Liên hệ` or a misleading sales CTA. Browser proof confirms
  three market cards, no horizontal overflow and the fail-closed label.
- PASS: the priority-departure unit suite is 2/2, component regression is
  25/25, TypeScript, targeted ESLint and production build pass.

## Refine checkpoint — 2026-10-12 ICT

- SCOPE: điều chỉnh hợp đồng hiển thị khối "Tour đang mở bán" (TASK-06) trên
  trang chủ WingsGo:
  1. `isDeparturePublishable`: chỉ bắt buộc Hãng bay (`airline`) và Giá mở bán
     hợp lệ (`priceFrom`); Mã chuyến bay (`flightNumber`) là tùy chọn và hiển
     thị khi đã có thông tin từ điều hành.
  2. Fallback copy khi chưa có lịch mở bán: thay thế nhãn quản trị nội bộ
     `Chưa publish` / `Unpublished` bằng nhãn thân thiện khách hàng
     `Lịch đang cập nhật` / `Upcoming schedule`, hướng dẫn khách liên hệ để nhận
     lịch mới nhất qua nút `Hỏi WingsGo`.
- TESTS: cập nhật unit test `wingsGoPriorityMarketDeparture.unit.spec.ts`,
  chạy component test và build verification.
- PLANE SYNC: đồng bộ work-items và story metadata.

## Refine checkpoint 2 — 2026-10-12 ICT

- SCOPE: hoàn thiện trải nghiệm thị giác và điều hướng thân thiện người dùng trên trang chủ WingsGo (TASK-06 và TASK-07):
  1. TASK-06 (Tour đang được quan tâm nhất): Bổ sung fallback tự động lấy các tour nổi bật từ catalog khi tour ghim cũ bị unpublish; cập nhật 4 tour nổi bật mới (117, 119, 121, 139) vào `pages_rels` Page 208 (`/tour`). Loại bỏ hoàn toàn thông báo lỗi thiếu tour; hiển thị đầy đủ 4 thẻ tour dạng card kèm ảnh, giá, hãng bay và ngày khởi hành gần nhất.
  2. TASK-07 (Chọn điểm đến / Bạn đang muốn đi đâu?): Nâng cấp toàn diện 3 thẻ thị trường (Hàn Quốc, Nhật Bản, Trung Quốc) từ thẻ text đơn điệu thành thẻ visual destination cards có ảnh phong cảnh đặc trưng sắc nét (Đảo Nami, Núi Phú Sĩ, Bến Thượng Hải), lớp phủ gradient tương phản cao, badge phân loại ("Yêu thích nhất", "Mùa đẹp nhất", "Tuyến Hot"), điểm nhấn tuyến điểm ("Seoul • Đảo Nami...", "Tokyo • Núi Phú Sĩ...", "Thượng Hải • Ô Trấn..."), và nút CTA tương tác kèm hiệu ứng hover mượt mà.
- TESTS: `pnpm exec tsc --noEmit` PASS (0 errors), targeted unit tests `wingsGoCatalog.unit.spec.ts` (8/8) và `wingsGoPriorityMarketDeparture.unit.spec.ts` (3/3) PASS, component tests `wingsGoTourCatalog.component.spec.tsx` (3/3) PASS.
- PLANE SYNC: chuẩn bị đồng bộ work items và roadmap.

## Refine checkpoint 3 — 2026-10-13 ICT

- SCOPE: Tối ưu hóa và chuyển đổi cấu trúc Hero section trên trang chủ WingsGo phù hợp với video dọc gốc (`video webs.mp4`):
  1. Xác minh video gốc: SHA-256 khớp 100% byte-for-byte (`d76568d04e14...`, kích thước 1122x1402, tỉ lệ ~4:5).
  2. Triển khai 3 phương án Hero Presentation mới độc lập mà không chỉnh sửa hay phá vỡ cấu trúc cũ `split-visual`:
     - `vertical-video-split`: Khung video dọc 4:5 cân xứng copy.
     - `device-mockup-split`: Khung Smartphone Mockup sang trọng.
     - `ambient-video-split`: Khung ngang với hiệu ứng cinematic ambient blur.
  3. Tinh chỉnh khung trong suốt: Loại bỏ hoàn toàn nền card trắng và border bao quanh ngoài, tạo hiệu ứng floating mockup cao cấp trên nền gradient website.
  4. Cơ chế thích ứng tự động (Adaptive Responsive Hero):
     - Desktop (>= 768px): Hiển thị khung Smartphone Mockup viền titanium với Dynamic Island, tạo cảm giác ứng dụng du lịch hiện đại.
     - Mobile (< 768px): Tự động ẩn viền mockup và Dynamic Island, chuyển sang khung video dọc 4:5 tràn viền bo góc mượt mà, tối ưu diện tích màn hình cho người dùng đang cầm điện thoại thật.
  5. Phát hành chính thức: Thêm PostgreSQL enum values, khởi tạo Preset `wingsgo-device-mockup` (id 8), cập nhật Page 221 (`wings-go-home`) và `site_settings` để kích hoạt làm giao diện mặc định trên Production `https://wingsgo.vn/`.
- TESTS & VERIFICATION:
  - `pnpm exec tsc --noEmit`: PASS (0 errors).
  - Integration test `tests/int/heroPresentations.int.spec.ts`: PASS (4/4 tests).
  - Browser verification (Desktop 1440px & Mobile 390px): Xác thực giao diện hiển thị đúng chuẩn responsive, video phát mượt mà, không lỗi layout hay tràn ngang.
- DEPLOYMENT: Release `release-adaptive-hero-20261013` (commit `7df7592`) hoạt động ổn định trên VPS `168.110.212.116`, health check `/api/health/ready` trả về HTTP 200 `ready`.

## Refine checkpoint 4 — 2026-10-13 ICT

- SCOPE: Khắc phục sự lặp lại 2 lần khối "Tour đang mở bán" trên trang chủ WingsGo (TASK-06):
  1. Loại bỏ tiêu đề trùng lặp: Đổi khối Hero Commerce Panel từ "Lịch gần nhất / Tour đang mở bán" thành "Ưu đãi hot / Tour đang được quan tâm" với icon Flame nổi bật.
  2. Gỡ bỏ hoàn toàn mảng dữ liệu hardcode tĩnh `retailDepartures` trong `HighImpactHero`.
  3. Đấu nối dữ liệu động CMS: Bổ sung helper `getWingsGoFeaturedTours` để query danh sách `wingsGoTourCatalog.featuredTours` (biên tập tại trang `/tour` thuộc CMS Payload), tự động kế thừa thứ tự ưu tiên của editor và fallback catalog an toàn.
  4. Nâng cấp tương tác: Từng hàng tour trong Hero panel được liên kết trực tiếp (`SiteLink`) tới trang chi tiết `/tour/[slug]`; nút CTA dẫn tới catalog `/tour` ("Xem tất cả các tour").
  5. Giữ nguyên tính độc lập của Khối 2: Section 1 bên dưới giữ nguyên vai trò "Lịch gần nhất / Tour đang mở bán" theo 3 thị trường (Hàn/Nhật/Trung) từ `tour-departures`.
- TESTS:
  - `pnpm exec tsc --noEmit`: PASS (0 errors).
  - Component tests `tests/component/heroPresentations.component.spec.tsx` (6/6) & `tests/component/wingsGoTourCatalog.component.spec.tsx` (3/3): PASS.
  - Unit tests `tests/unit/wingsGoCatalog.unit.spec.ts` (9/9) & `tests/unit/wingsGoPriorityMarketDeparture.unit.spec.ts` (3/3): PASS.
- PLANE SYNC: đồng bộ work-items và story metadata.


# Local acceptance continuation — 2026-11-06

- TASK01 popup remains deferred. Existing US092/093/094 layouts and October contact consolidation take precedence over older visual assumptions: compact WingsGo footer has no Zalo link; an absent PDF is explained by a disabled download button.
- Fixed attached itinerary PDFs to use existing `getMediaUrl`, normalizing Payload's protected `/api/media/file/` URL to the tenant-controlled `/media/` delivery route. No media access rule was relaxed.
- Real Chrome against production standalone + disposable PostgreSQL: `pnpm exec playwright test --config tests/acceptance/us077-playwright.config.ts --grep TASK13` with local bootstrap origin exited 0, 3/3 tests: desktop1440/mobile390 accordion, month/year filtering, selected departure/contact prefill, actual downloaded PDF bytes, missing-PDF disabled state. Evidence `us-remaining-20261105/us077-pdf-final.log`.
- Local HTTPS proxy mapped only to loopback: widget/header/footer keyboard and schedule VI/EN at1440/390 passed; actual form POST returned202 and Payload readback confirmed site, tour, departure and date. Combined run: 8 passed / 3 failed; the failures were PDF host-domain mismatch and legacy request hitting the configured anti-abuse challenge after repeated requests. Do not report this combined run as green.
- Fresh API run after deleting exactly the owned test-IP rate key: mismatch400 and legacy202, 1/1 passed. Evidence `us-remaining-20261105/us077-api-final.log`; prior failures retained in `us077-tls-final.log`. Local SMTP points only to127.0.0.1:2596 with no external recipient or worker; email delivery was not verified.
- Explicit fixtures and acceptance suites added under app/scripts/us077-* and app/tests/acceptance/us077-*. Guards require the exact disposable PG target, non-dropping flags and no external SMTP before Payload loads. Credentials/manifests remain in ignored artifacts.
- Still open: homepage image assets in the reused bootstrap dataset, full responsive/cross-site matrix, editorial/release review and production acceptance. HTTPS production-name media requests do not match the bootstrap WingsGo primary domain; no baseline domain or production data was edited to force a pass. Keep in_progress, no closure or deployment.


## Fresh four-width acceptance — 2026-11-06

- Twenty-three unique acceptance cases have passed across final runs, not a single23-case full rerun:18 initial UI passes,4 homepage passes after restoring exact seed assets (one overlaps),contact1 and API1. Prior failed runs are retained; no naturalWidth assertion or case was skipped.
- Coverage1440/1024/768/390: keyboard/focus/links, calendar/departure controls, real PDF download and missing-PDF state, hotline, actual lead202 persisted and independently read back with site/tour/departure/current timestamp, mismatch400 and legacy202.
- Homepage assertions use the exact5 default-route policy delivered by US094 production8054e258, including unavailable-route behavior; the historical3-market wording is not permission to replace the current policy.
- Evidence: `us-closure-20261106/us077-browser-fixed.log`, `us077-homepage-media-fixed.log`, `us077-contact-mail.log`, `us077-api-mail.log`. Mailpit binds loopback only, recipient example.invalid; no external sales worker was run. A prior503 was the deliberate LEAD_DELIVERY_REQUIRED=false configuration, corrected by local delivery capture without weakening product validation.
- Latest responsive media source is undergoing fresh production build and affected browser recheck; these earlier passes alone do not verify that delta. Production QA/release and performance remain open. In_progress/Partial retained, no deploy. Central ledger: `docs/releases/us-closure-20261106.md`.

## Responsive regression after production build — 2026-11-06

Latest responsive browser run:8/8 exit0 at1440/1024/768/390 (`us077-responsive-guarded.log`). Confirms actual five-route US094 default departure policy and loaded homepage images. Actual preferred-browser390 screenshot inspected; hero eager/high, responsive AVIF currentSrc, no original Shanghai PNG request in inspected resources. Earlier23 unique acceptance cases across recorded runs remain valid with their separate log scopes; no claim of one23-case run. Mailpit is local-only; no external sales delivery checked. Local transfer median reduced65.64%, while LCP7781.64ms remains over budget, so full performance acceptance/ARM64 release remains open. See docs/releases/us-closure-20261106.md.


## Clean release readiness — November 6, 2026

Production-based checkout retains US094 five-route policy and factual departure fields, independently reviewed. Full unit1786/1786/component541/541 exit0; lint0errors/148warnings. Responsive8/8 and23 unique acceptance cases retain separate scopes; local Mailpit only. Initial localhost-public-env package is superseded by corrected production-public-env build tracked centrally. Read-only public120GET baseline all200 is not paired ARM64 evidence. Local LCP7781.64ms remains over budget. Production QA/performance/release open; in_progress/Partial, no deploy/external sales email. docs/releases/us-closure-20261106.md.
# Final package follow-up — 2026-11-06

Final source `f98fb3f7ee5d0e14e262af377a9839bf95ed60ef`, Build ID `n8f2YRHKn99KLGfW2OwlU`, archive SHA256 `7fb7cf961fbe0214472248791ec7ed44209d53b7b99886ab0b57a250268efd9a`. Actual CRC/extraction/public build environment checks pass. Exact-build HTTP boundary16/16, raw tour GET/HEAD12/12, EN26/26 and preview10/10 pass. Full1786 unit/541 component suites precede the final projection delta, supplemented by71 focused tests and actual read-only PG10/10. Existing responsive browser8/8 is retained with its original timestamp, not relabeled as a new browser run.

Matched local transfer reduction65.64% does not close performance: median mobile LCP7781.64ms still fails2500ms. Read-only public baseline120/120 GETs passes transport/content fingerprint checks; resumed Lighthouse is a separate observational baseline, not a controlled candidate comparison. Independent final-delta review could not run due to Codex quota. ARM64 paired performance, production UX/authoring/media acceptance and release gates remain open; no deployment or production data/cache write occurred. Story remains in progress. Authoritative details: `docs/releases/us-closure-20261106.md`.


## Completed public baseline — 2026-11-06

Public read-only baseline now complete:120/120 GETs and36/36 Lighthouse reports, twelve groups x three runs, actual config validation PASS, warnings/network/image errors0. Raw reports retained, no slow sample removed. All six mobile median LCP/TBT groups fail; LCP5.38-8.36s. Five desktop groups and campaign mobile fail per-run CLS0.1. Full medians/min/max and raw DOM triage: us-closure-20261106/performance/public-baseline/RESULT.md and triage.md. Production source8054e258/image34188950/restart0 unchanged before resume and after measurements. The recorded build pause and changing live traffic/content limit this observational baseline; it is not candidate/paired ARM64 acceptance. Platform proof remains0 and story remains in progress.

## Shared contact popup checkpoint — 2026-11-19

TASK-13 and TASK-04 are implemented locally using SiteContactFab, the published
WingsGo `/lien-he` CMS form, FormBlock and the existing lead endpoint/queue.
No schema, new provider or new locale publication was introduced. Separate proof:

- `us077-shared-contact-20261119/TASK-13.md` — exact row context, short hold form,
  guest selection, keyboard/focus, desktop/mobile and retry behavior.
- `us077-shared-contact-20261119/TASK-04.md` — site/form validation, persistence,
  idempotency, real Redis/PostgreSQL and received Mailpit correlation.

Fresh checks: component35/35, unit60/60, endpoint24/24, real PostgreSQL/Redis/
Mailpit5/5, local Chromium/Edge E2E5/5; typecheck and targeted ESLint exit0.
The browser-created lead is independently matched to its delivered job and
received Message-ID/QA marker. English-public entry follows the existing
Vietnamese fallback; English copy has component proof, not new publication.

Independent review and re-review are retained in the evidence folder. Addressed
findings cover CMS guest defaults, completed replays before mutable checks,
local API aliases and native-modal/success focus. **P2 still blocks closure and
release:** Redis reservation is not transactionally linked to a durable request
key in PostgreSQL; process/completion failure and TTL expiry need a reviewed
storage/migration solution. Approval requested; no uncertain key was released.

Keep US-077 in progress/Partial. No owner acceptance, production build/ARM64
performance gate, deployment or production form/email test occurred. US-107
production has not started and retains its separate approval gate.

## Approved durable-idempotency continuation — 2026-11-19

Owner approved the DB key/migration/recovery scope, not deployment or production
form/email sends. This supersedes the preceding storage-approval wait only.

- Existing form-submissions now has an optional private immutable unique SHA256
  request key. Legacy NULL rows are unchanged. POST replays by key+site+form before
  Redis/mutable checks; every create error gets a fresh transaction-independent
  DB lookup. Only a persisted match returns202; new requests retain abuse controls.
- No new Redis reservation/completion cache is written. Surviving scoped and old
  unscoped legacy keys atomically PERSIST and return409, never guessed success or
  automatic backfill. Redis lookup uncertainty fails503 without creating a lead.
- Additive migration20261119_130000_lead_idempotency passed up/up/down/up on the
  isolated PostgreSQL table with NULL legacy and keyed rows; down keeps evidence
  and index. SQLite bootstrap uniqueness/private export/immutability also passed.
- Fresh results: API27, real PG/Redis/Mailpit+compatibility/security21, unit60,
  component35, browser5; storage PG4 plus two-connection1 and export recheck1;
  SQLite3 applicable (2 PG-only skipped). Typecheck exit0; targeted ESLint exit0
  with37 explicit-any test warnings. Commands/raw logs and separate case details:
  `us077-shared-contact-20261119/durable-idempotency/RESULT.md`.
- Forced simultaneous POST misses yield one lead/one immediate job. A committed
  response-loss/no-job boundary replays without Redis; existing reconciliation
  task/worker delivers the same lead to Mailpit with matched Message-ID. This is
  injected boundary proof, not a production cron or OS-kill claim. SMTP is still
  at-least-once; uniqueness is limited to retained identical request keys.
- Independent architecture consultation allowed P1 after rejecting unsafe legacy
  key adoption. Final independent audit resolves the original P2 for new writers,
  no P1/P2 remains. Its P3 test-evidence gap was fixed with pg_blocking_pids proving
  the waiter before COMMIT, fresh1/1, and independently closed in re-review. Reports:
  `durable-idempotency/independent-final-review.md` and `independent-rereview.md`.
  Test observer needs a third pool connection; polling does not cancel a stalled
  individual SQL call. No production latency guarantee is inferred.

Release remains gated: separately approved freeze/drain old writers, snapshot and
PERSIST ALL remaining legacy keys before TTL expiry (including deployed UUID key
format), reconcile historical uncertainty/expired keys, and prevent old writers
resuming. Redis snapshot/blocks must be restored before reopening after loss.
Rollback must keep a key-compatible writer or pause intake; no-op down is NOT a
safe old-binary rollback. No actual production command was run.

Keep in_progress/Partial and platform0; no task/US closure or owner acceptance.
US-107 remains planned under E09, eight detailed tasks preserved; production UAT
waits for verified release AND separate approved forms/window/budget/readers/inbox.

## Approved hold-popup design handoff — local proof, 20 November 2026

Scope: implement the supplied eight-state popup design with current WingsGo
site tokens, including finite sending/uncertain recovery and dirty-close behavior.
Owner approved minimal read-only status/receipt/business error API; no schema or
migration change in this redesign. Other-site/general form contracts retained.

- Fresh component53/53, unit60/60, API + isolated PostgreSQL/Redis/Mailpit52/52,
  Chromium E2E15/15. E2E includes both schedule rows, decision/mobile selected
  guests, direct /lien-he missing-CMS-guests fallback, actual lost-response lookup,
  keyboard/focus, 320/390/768 low viewports and CSS zoom200. Native zoom is untested.
- Typecheck exit0; targeted lint exit0, final recheck0 errors/3 test-any warnings.
  Ten redesign browser cases: zero page errors; injected422/409 case has expected
  failed-resource console entries. Background aborted Next dev-stream errors are
  retained, not represented as an error-free production build.
- Real browser lead75 -> persisted lead -> delivered job -> stable Message-ID ->
  one actual Mailpit message, synthetic data only. Lookup creates no lead/job/mail.
- Independent review: noP1, twoP2/twoP3. Fixed changed-inquiry CTA pending recovery,
  repeated verification token challenge, stale sold-out reopening, and missing
  guests field on direct contact fallback. Fresh regressions pass; focused Codex
  independent re-review confirms all four resolved. No release or closure claim.
- Separate TASK-13 evidence: redesigned shared popup/caller/browser/focus proof.
  TASK-04 evidence: selected-row hold context, guests/consent, real receipt,
  same-key recovery and stored context. Detailed commands, screenshots, source
  map and limitations: `us077-hold-redesign-20261119/RESULT.md`; findings in
  `review-disposition.md`, `independent-review.md`, `independent-rereview.md`.

Keep US-077 in_progress/Partial and platform0; no task acceptance or deploy.
Legacy durable-key release cutover requirements above remain mandatory.
US-107 stays planned under E09 with eight detailed tasks. Production testing
requires verified new release AND separately approved form/window/budget/inbox.
No production submission, publication, push or external notification performed.

## Production release checkpoint — 20 November 2026, 18:02 ICT

Oracle ARM64 is running `e9bec997`, with lead intake reopened. The existing
idempotency migration and valid unique index were verified. Desktop and mobile
production browsers opened the popup for tour 127 and departure 198, preserved
the tour URL, and restored focus on close. The rollback images are retained
under manifest revision 77. The owner approved the maintenance window and the
observed performance differences for this release.

Evidence: `us077-cms-lead-20261120/release-e9bec997-20261120/RELEASE.md`.
Keep the story open for acceptance. The storage and delivery proof is isolated,
with production submission and inbox checks tracked under US-107.

## Contact prefill follow-up — 20 November 2026

WingsGo remembers only a valid name and phone in the current tab after a
confirmed hold or accepted contact form. The next tour or the contact page
prefills those editable fields. Tour, departure, guests and consent belong to
the new request. A failed request or a hold with unknown outcome does not
replace the remembered contact.

The focused Vitest run passed 40 tests across the hold popup, lead form and
contact launcher suites. It covers a confirmed hold followed by a different
tour and the contact page, including independent date, guests and consent.
Typecheck and focused lint passed. Production remains on the preceding release.

## WingsGo contact checkbox follow-up — 20 November 2026

The hold popup, enquiry popup and published WingsGo contact page omit the
legacy contact consent checkbox. The server accepts the published contact
form without that field, including direct hold links. It also accepts the
legacy field from old tabs. WingsGroup's governed consent is unchanged.

The focused suites passed 46 component, 11 unit and 45 API and integration
tests. The PostgreSQL suite stored both a hold and a contact submission
without the checkbox and tested a hold sent from an older form. Production
verification awaits release of this change.
