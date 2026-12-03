# R4 performance — tham vấn kỹ thuật (Claude, read-only), 2026-11-13

Phạm vi: chỉ đọc. Nguồn: candidate `31966fe3` (`pool-deployment/candidate`, `git diff 8054e258..31966fe3`), 140 `lighthouse/*.report.json`, `lighthouse/summary.json`, `run-paired-lighthouse.ps1`, 4 tài liệu bắt buộc, US-086 AC6.9. Số tự tính bằng script đặt ở scratchpad (Python `-I`, chỉ đọc JSON). Không CodeGraph (đúng chỉ dẫn). Kết luận: **chưa có patch nào được chứng cứ ủng hộ; nên đo/instrument trước.**

## 1. Facts (kiểm chứng từ raw)

F1. 7 cờ khớp audit. Phân phối 5 cặp (sắp xếp), exact permutation test trên median (một phía, n=5/5, chỉ là chỉ báo, không phải bằng chứng nhân quả):

| Cờ | Baseline | Candidate | cand>base | p |
|---|---|---|---|---|
| tour mobile LCP | 4388 4674 5128 5424 5567 | 5133 5269 5720 5873 6017 | 4/5 | 0.024 |
| tour mobile TBT | 605 1012 1405 1499 1629 | 1197 1600 1830 2313 2494 | 4/5 | 0.095 |
| tour desktop TBT | 29 55 104 106 107 | 32 153 210 215 303 | 4/5 | 0.060 |
| en-home mobile LCP | 5457…6557 | 6072…7488 | 5/5 | 0.024 (confounded 307) |
| en-home desktop LCP | 1872…2572 | 2409…2508 | 4/5 | 0.060 (confounded) |
| campaign desktop LCP | 1164…1468 | 1244 1267 1472 1526 **2320** | 5/5 | 0.286; median bị ảnh hưởng, vượt ngưỡng 2 ms |
| departures mobile TBT | 914 1145 1182 2260 2541 | 980 1204 1639 2294 2412 | 3/5 | **0.357** — gần như cùng phân phối; median lật do 1 mẫu (914 vs 1639) |

=> departures mobile TBT và campaign desktop LCP là nhiễu mức cao (không bác bỏ cờ, nhưng không nên đuổi theo code). Tour mobile (LCP, TBT) và tour desktop TBT là tín hiệu thật nhất; EN không đánh giá được (xem §6). Tour desktop/mobile cũng lặp lại cờ từ các cohort trước (Nov 11 trên source khác `aa4be70e`, +813ms LCP) → regression trên tour detail ổn định qua nhiều cohort, không chỉ nhiễu.

F2. Phép đo là Lighthouse `--throttling-method=simulate`, Chrome Windows qua proxy loopback + SSH tunnel tới ARM64 (`run-paired-lighthouse.ps1:74-76`): TBT/LCP mô phỏng khuếch đại nhiễu CPU host (baseline tour TBT 605–1629). Server không khác: `maxServerLatency` 156–163ms, TTFB tour 1802→1822ms.

F3. Cùng DOM (583 vs 584 element; HTML 160721 vs 160921 B). Ảnh LCP giống (960 AVIF, high priority, có trong HTML đầu); `resourceLoadDuration` không đổi (338–400 vs 342–411ms). `elementRenderDelay` median ~343→~429, FCP 2759→3079ms (+320) ⇒ delta nằm **trước khi ảnh được vẽ (main thread/render-blocking)**, không phải bytes ảnh hay discovery.

F4. JS toàn cục đổi, **không riêng tour**. Mọi route đều 18→19 script, jsBytes 412,748→~420,708 (+1.9%, dưới ngưỡng 5%). Chunk graph bị xếp lại: baseline `8637` (132,372 B gz, 471,708 B raw) → candidate `1117` (114,721 gz / 422,281 raw) + `8256` (23,654 gz / 65,161 raw); layout chunk 16,678→17,831 gz. Treemap: raw tổng 1,278,172→1,299,768 (+21.6KB). Hash chunk `1117/8256/2674` trong `candidate/app/.next/static/chunks/` **trùng production candidate** → bản build local tái lập được, dùng phân tích module offline. Chunk `8256` chứa `PromotionPrice/PromotionBadge` + `Intl.*` (module WingsGo card), tức tách do import mới `ImageMedia` trong `WingsGoTourCard.tsx`/`WingsGoCommerceHero.tsx` (`git diff`) — **giả thuyết**, chưa chứng minh bằng module-diff.

F5. Main-thread tour mobile (median 5): Style&Layout 2024→2517, ScriptEval 1769→2084, ParseCompile 159→231. Document attribution: bootup 2445→3194ms nhưng scripting 26→25 ⇒ phần tăng lớn nhất là **Style/Layout (+~490ms)** trên DOM gần như không đổi, không giải thích được chỉ bằng +8KB JS. Attribution per-file (`main-app`, `8168`, `1117` vs `8637`) có thể chỉ là artefact tái phân bổ chunk.

F6. Observer (`Header/Nav/index.tsx`) chỉ chạy khi `isWingsGo` và path `/tour/<slug>` ⇒ **không chạy ở home/campaign/departures/catalog**. Server thêm query locale chỉ cho tour (TTFB +19ms). Server đã truyền `tourPageLocales` ⇒ observer chỉ cần cho điều hướng client.

F7. `StructuredPages.tsx` chỉ đổi `getMediaUrl` một chỗ; nhưng chunk chứa nó (`1117`) đổi đóng gói.

F8. CLS từng lượt (AC6.9): candidate departures desktop max **0.183** (baseline 0.005) và tour desktop max **0.178** (baseline 0.001) — một mẫu mỗi nhóm, median thì đạt nên cờ median không bắt.

## 2. Xếp hạng nguyên nhân

1. **H1 — Tái cấu trúc chunk/đóng gói client-bundle + import `ImageMedia` (next/image) vào card/hero WingsGo** → thêm một request JS, đổi thứ tự hydrate/eval, Style/Layout tăng. Đỡ tốt F4/F5 (toàn site +script; tour là route nặng nhất nên bị khuếch đại) và độc lập locale. Không khớp tốt với việc `home`/`catalog` mobile candidate nhanh hơn (hạ bytes ảnh nhờ `ImageMedia`), nên có thể là một phần, không phải toàn bộ. **Fact vs hypothesis: fact = chunk graph đổi; hypothesis = nó gây ra +TBT.**
2. **H2 — MutationObserver head + 3 lần render HeaderNav (tour only)**. Duy nhất giải thích vì sao tour detail nổi cộm hơn route khác (F6). Test Nov 11 (HeaderNav 3 commit) cho thấy ổn định ở dev, nhưng **chi phí production chưa đo**. `subtree:true` trên `document.head` với Next streaming metadata + analytics/`next/script` có thể gọi callback nhiều lần; mỗi lần `querySelectorAll` + `new URL` + `setState`. Chỉ giải thích ~tens ms trừ khi callback bùng nổ; **khó giải thích +490ms Style/Layout**. Nghi ngờ trung bình.
3. **H3 — Biến động hệ thống đo (host Windows, tunnel, simulate)**. Spread nội nhóm lớn (F1), 5 cặp, p~0.06–0.1 cho TBT. Departures/campaign gần như chắc chắn thuộc nhóm này. Đây là confounder lớn nhất — **không có A/A control** trong cohort.
4. **H4/H5 (thấp)** — page chunk `(frontend)/page` chỉ re-export `[...slug]/page` (1.7KB, có thể chỉ là tên); proxy lookup/`isStructuredTourWrapper` là server, TTFB +19ms. Confounder: `/en` 307, 5 vs 3 cặp.

## 3. Thí nghiệm phân biệt nhỏ nhất (trước khi sửa code)

Tất cả local, không chạm repo chính; dùng artefact có sẵn.

E1 — Module diff của chunk graph (không cần chạy browser, ~phút). Candidate `.next` đã có (`candidate/app/.next/static/chunks`). Dựng baseline 8054 bằng `git worktree add <scratch>\\base 8054e258…` + `pnpm install --frozen-lockfile` + `pnpm build` (cùng cờ/env như candidate; Windows nên chỉ so cấu trúc, không so timing ARM64). So sánh tập module trong `8637` vs `1117+8256` bằng id (regex `\d+:\(e,t,r\)=>` như đã dùng) hoặc `ANALYZE`/`next experimental-analyze` nếu có. Pass: tìm module nào mới (ImageMedia/next-image client, lucide, observer). Falsify H1: nếu tập module không đổi ngoài renumber ⇒ H1 chết.

E2 — Observer micro-profile **không sửa code**: Playwright `addInitScript` bọc `MutationObserver` (đếm callback + tổng ms) và PerformanceObserver `long-animation-frame` (Chrome 157 có attribution `sourceURL/functionName`) rồi mở tour detail trên `next start` của candidate local. Lệnh: tái dùng `app/playwright.config.ts` với spec tạm ngoài repo, hoặc `agent-browser`. Pass tiêu chí: số callback, tổng ms trong `readCurrentMetadata`, số commit HeaderNav, LoAF script nào dài nhất. Falsify H2: tổng ≤ ~10–20ms và không có LoAF chứa HeaderNav → loại observer. Xác nhận H2: ≥ ~100ms hoặc callback hàng chục lần.

E3 — A/A + A/B local có kiểm soát nhiễu: 10 cặp xen kẽ trên cùng máy, **A/A (baseline vs baseline) trước** để ước lượng noise floor, rồi baseline vs candidate. Dùng `lighthouse@13.5.0 --throttling-method=devtools` (và lại `simulate`) với `--only-audits=total-blocking-time,largest-contentful-paint`. Gate: nếu A/A đã vượt 30% TBT thì measurement không phân biệt nổi ⇒ tăng cặp/đổi sang CPU trace trực tiếp. Dữ liệu seed giống nhau (SQLite local; không chứng minh ARM64).

E4 — Ablation tạm (patch trong scratch, không commit): (a) bỏ effect observer (giữ `tourPageLocales` server); (b) hoàn nguyên `ImageMedia` trong `WingsGoTourCard`/`WingsGoCommerceHero` về `<img>`; (c) cả hai. Đo chunk graph (E1) + E2 + E3 từng nhánh. Kết quả cho biết mỗi thành phần đóng góp bao nhiêu TBT/script count; chỉ áp dụng vào source nếu một nhánh giảm rõ vượt noise floor A/A.

## 4. So sánh P1/P2/P3 (tối thiểu)

| Option | Nội dung | Tác động kỳ vọng | Rủi ro | Falsify khi |
|---|---|---|---|---|
| **P1** | Không code: instrument + E1–E3, đo lại tour đúng protocol sau khi chốt noise floor | Không đổi hiệu năng; tách được nguyên nhân | Hết cửa sổ (policy 23:59, activation <20:29 đã gần) — chi phí thời gian | Không falsify, chỉ là bước chẩn đoán |
| **P2** | Thu hẹp `HeaderNav` observer: chỉ observe sau điều hướng client (bỏ lần đọc/observe ở initial render khi `tourPageLocales` khớp), `disconnect` sau lần đọc canonical+alternate thành công | Cắt callback/commit trên route tour; có thể −vài chục ms TBT | **Locale/SEO:** công tắc EN trên tour lỗi (hiện EN cho tour không có EN hoặc ẩn nhầm); preview/CMS `Header` stale metadata; hydration mismatch nếu initial/state lệch | E2 cho thấy observer ≤~20ms; hoặc ablation (a) không đổi TBT vượt noise |
| **P3** | Hoàn nguyên `ImageMedia` trong card/hero WingsGo về `<img>` hoặc `dynamic()`/tách để không đổi chunk graph | Có thể trả lại chunk 8637 nguyên khối, bỏ 1 request/+7.9KB | **Hồi quy US-086 AC6.3 (responsive AVIF, không tải kép)**, mất tối ưu byte home/catalog mobile (candidate 10.5→7.3 MiB catalog) — **đổi lại LCP bytes lấy TBT** | E1 cho thấy module set không đổi; ablation (b) không giảm TBT |

Chưa chọn P2/P3 vì chưa có bằng chứng cơ chế. P3 có hậu quả nghiệp vụ lớn (ảnh responsive); chỉ xét nếu E4(b) chứng minh.

## 5. Patch đầu tiên đề xuất

**Chưa có patch được ủng hộ.** Việc cụ thể nhất là **instrumentation, không đổi hành vi**:

Phạm vi: chỉ test/script ngoài `app/src` (hoặc file test mới trong `app/tests/…`); không đổi `Header/Nav`, `ImageMedia`. Gồm:
1. `tests/…/headerObserverCost.e2e.spec.ts` (hoặc script scratch) cho E2.
2. Script `scripts/…` diff module-id chunk (E1).
3. Lệnh: `pnpm exec vitest run --config ./vitest.component.config.mts tests/component/headerHotlines.component.spec.tsx`; E2 qua `pnpm exec playwright test <spec>`.
Tiêu chí chấp nhận cho **bất kỳ code fix nào sau này**: (i) E3 A/A noise floor được ghi; (ii) cải thiện median tour mobile TBT ≥ max(2×noise, 10% baseline) trong ≥7/10 cặp xen kẽ; (iii) E2 callback giảm; (iv) test header locale (tour có/không EN, EN revocation, stale-route, site WingSide/WingsGroup) + `wingsside-tour-locale-matrix.e2e.spec.ts` + `wingsGoResponsiveMedia.component.spec.tsx` xanh; (v) không đổi ngân sách/ngưỡng. Sau local vẫn cần gate ARM64 mới (phê duyệt riêng; image mới ≠ cặp cố định `31966fe3`).

## 6. Đo `/en` 307 hợp lệ mà không bịa baseline tương đương

- Giữ nguyên 7 cờ; không xoá, không gán PASS.
- - Baseline `/en` kết thúc ở `/en` (render EN), candidate 307→`/` (render VI) — hai tài liệu khác nhau, redirect +1 hop. So sánh like-for-like hợp lệ có hai hướng, **đều ghi là phép đo mới, nhãn riêng**: (1) **VI đích**: baseline `/` vs candidate `/` (đã có trong `wingsgo-home`: LCP desktop 2053→1986, mobile 5421→5551, TBT 6→9 / 660→716 — không cờ); (2) **hành trình**: baseline `/en` (render EN) vs candidate `/en`→307→`/` đo qua Lighthouse *navigation* (redirect nằm trong thời gian, báo cáo riêng) — kết quả đúng là "chi phí 307 + render VI", không so với baseline EN-render.
- Nếu muốn so render EN thuần, chỉ làm được trên một route EN **đang có nội dung EN thật** (không thuộc 307), cùng final URL ở cả hai image; không "mô phỏng" bằng tắt 307 trong candidate (đổi nghiệp vụ).
## 7. Ngân sách tuyệt đối US-086 (từ story, AC6.9 `US-086…md`)

"Chốt trước code: LCP median ≤2,5s, CLS từng lượt ≤0,1, TBT median mobile ≤200ms / desktop ≤150ms, critical transfer mobile ≤2MiB; đủ ba lượt sạch/cấu hình" — mục tiêu lab, không phải CWV field. Budget media: thumb ≤50KiB, card ≤150KiB, hero/poster ≤250KiB.
Đối chiếu cohort (candidate): tour mobile LCP 5.72s/TBT 1.83s ❌; tour desktop TBT 210ms ❌ (baseline 104ms ✅ → **mất budget tuyệt đối** vì regression) và CLS max 0.178 ❌; departures desktop CLS max 0.183 ❌ (baseline 0.005); departures mobile LCP 23.1s ❌ (baseline 22.2s); en-home desktop LCP 2.45s đạt sát (<2.5s) nhưng mobile 7.3s ❌; campaign desktop 1.47s ✅; home mobile LCP 5.5s ❌. Phần lớn route mobile fail tuyệt đối ở **cả hai** image, nên relative-gate pass cũng không đóng AC6.9/US-086. Transfer mobile ≤2MiB: tour 0.90, campaign 0.99, home 0.88 đạt; catalog 7.3 và departures 6.5 MiB ❌ .

## 7b. Bổ sung sau `paired-observations.json` (parent, 11:53Z)

Đối chiếu với số tự tính: khớp hoàn toàn (tour mobile LCP/TBT và desktop TBT chậm hơn 4/5 cặp; campaign desktop LCP 5/5, median chỉ vượt 2ms). `benchmarkIndex` tour mobile: candidate pair4=2352 vs baseline 2901, pair5=1977 vs 2725.5 (host chậm hơn ở hai cặp candidate), nhưng pair1 (2951 vs 2675.5) và pair3 (2858 vs 3016) cho thấy candidate vẫn chậm hơn khi host không chậm hơn/tương đương. Kết luận: biến thiên CPU là confounder **có thể** thổi phồng pair 4–5, **không** là bằng chứng xoá cờ (Lighthouse simulate không chuẩn hoá theo benchmarkIndex; mẫu giữ nguyên, không loại). Hệ quả cho thiết kế: E3 phải ghi benchmarkIndex từng mẫu và có A/A; chỉ coi một hiệu ứng thật khi nó giữ trong cặp có benchmarkIndex tương đương. Script +1.9% (412,763→420,708 B, 18→19 script) và tên chunk khác chỉ là quan sát, chưa chứng minh code cause (đúng H1/H4 ở trên là giả thuyết). Candidate worktree có 3 file dirty cũ (`relink.sh`, `tourPoolRelease.int.spec.ts`, typecheck log) — tôi không chạm; E1/E4 phải dùng bản sao/scratch, không build trong worktree đó. Phạm vi vẫn chỉ tham vấn trước patch.

## 8. Giới hạn

Không chạy lại benchmark; số từ artefact đã lưu. Local Windows/SQLite chỉ chứng minh cơ chế, không thay gate ARM64. Permutation p (n=5/5) chỉ định hướng. H1/H2 là giả thuyết. Không tuyên bố PASS hay R4 live.

## 9. Follow-up sau E2 (trace/profile ARM64 clone; đọc `*-trace.json`, `*-profile.json`, `observer-profile-init.js`)

**Đã tự kiểm raw (không chạy lại gì):**
- Observer: `candidate-2-profile.json` có đúng 1 observer, target `head`, `callbackCount=0`, `totalDurationMs=0`, dựng ở layout chunk. Giả thuyết observer (H2) **không được ủng hộ** cho route này; hạ xuống thấp.
- Cấu trúc layout **y hệt** giữa hai image: cùng chuỗi 14 sự kiện, cùng số object (687 → 704 → 750), cùng UpdateLayoutTree 530 element (~80/80/80/107ms). Layout không có event con (không script bên trong; **đính chính:** forced style/layout trong rAF hydrate không bằng 0 — baseline-2 6ms, candidate-2 9,3ms — nhỏ so với layout 300–400ms, kết luận không đổi), `stackTrace` rỗng.
- Thời lượng Layout #1 / #2 / #3 (ms): baseline-1 292/71/46, baseline-2 383/101/88, candidate-1 426/111/87, candidate-2 437/69/100. **A/A (baseline-1 vs -2) chênh 91ms ở layout đầu; tổng layout 411 vs 574; candidate 625/608.** Baseline-2 cách candidate 34–51ms, nhỏ hơn A/A spread 163ms ⇒ với n=2/2 delta layout chưa tách khỏi nhiễu của chính baseline. (Lighthouse 5 cặp vẫn cho Style&Layout +~490ms, 4/5 cặp — hướng nhất quán, nên chưa kết luận là noise.)
- LoAF lớn nhất: baseline-2 712ms, candidate-2 771ms, cả hai `scripts: []` (thuần render), blocking 432 vs 526ms. LoAF hydrate: script nặng nhất ~120ms ở cả hai (`page-b90a…` 120ms vs `1117-…` 119ms) ⇒ **chi phí JS hydrate tương đương**; EvaluateScript 236/242/228/255ms khớp.
- Đầu vào layout giống nhau theo bằng chứng tĩnh: (a) CSS đồng nhất tuyệt đối — cùng 6 stylesheet hash (`392054713…`, `eab73070…` 51,443B, `537fabe6…`, `f4ccb58d…`, `f4ff5c44…`, `d67d665d…`) và cùng 2 font woff2 (`b5bb120f…`, `39a5c75b…`, 71,013/72,521B, không preload); (b) `git diff 8054e258..31966fe3` chỉ đổi một SCSS: `WingsGoTourCuration/index.scss` (admin CMS, không vào trang công khai); không đổi `globals.css`, tailwind, `layout.tsx`, font; (c) diff HTML SSR tour (lighthouse mẫu 3, đã bỏ `<script>`): **khác đúng một dòng** — baseline có `<a class="site-language-switcher__link" data-locale-code="en" …>EN</a>`, candidate không có (hành vi nghiệp vụ mới đã định: tour không có EN), còn lại + 1 `<script>`. Candidate có ÍT element hơn, nên không thể giải thích layout lớn hơn.
- `ImageMedia`/`placeholder` (H1) không xuất hiện trong markup tour SSR (6 `<img>` cả hai) ⇒ không ảnh hưởng layout của trang tour; H1 chỉ còn nghĩa "thứ tự/thời điểm nạp chunk".

**Kết luận:** layout-input giống hệt (DOM − 1 link, CSS/font y hệt) mà Layout đầu 687 object tốn 292–437ms (~0,4–0,6 ms/object, rất đắt) ⇒ chi phí nền cao do chính CSS/font hiện hữu, và delta image chỉ ≈ A/A spread trong mẫu E2. Nếu delta thật tồn tại, nó đến từ **thời điểm/điều kiện lúc layout chạy** (font đã/chưa về, stylesheet nào đã áp, tiến độ parse khi task render đầu tiên), không phải từ markup/CSS/hydrate. FCP trong trace: baseline-1 883ms vs candidate-1 1182ms tính từ layout đầu — cần giải thích bằng thí nghiệm dưới, không bằng quan sát đơn lẻ.

### Một thí nghiệm browser-only phân biệt (đề xuất, không chạy, không sửa app)

**"JS-off layout A/A/B/B"** trên đúng hai private clone hiện có, qua `agent-browser` + cùng trace categories E2: nạp `https://wingsgo.vn/tour/ha-noi-seoul-nami-everland-thu-vien-sach-hai-tao-7c` với **thực thi script bị tắt** (CDP `Emulation.setScriptExecutionDisabled=true`, hoặc cờ tương đương của agent-browser), thứ tự baseline, candidate, candidate, baseline, 2 lượt/image, unthrottled, cùng Chrome 157.0.8103.51, nhãn "diagnostic". Ghi mỗi lượt: thời lượng + `dirtyObjects` của Layout/UpdateLayoutTree đầu tiên, thời điểm `ResourceFinish` của hai woff2 so với layout đầu, và `FontFaceSet` trạng thái lúc layout đầu (từ trace, không thêm script).
Vì HTML+CSS+font đã đồng nhất, kết quả phân thành ba nhánh, đọc bằng chính A/A spread vừa quan sát (không đặt ngưỡng mới):
1. **Delta layout biến mất** khi tắt JS ⇒ chi phí đến từ trình tự JS/chunk (thứ tự nạp, thời điểm render task đầu) ⇒ bước sau là so thứ tự script/`webpack` runtime giữa `8637` vs `1117+8256`; ứng viên fix ở bundling, không ở CSS/observer.
2. **Delta còn nguyên với JS-off** (cùng object, layout đầu candidate vẫn > baseline vượt A/A spread) ⇒ không phải JS; xem ResourceFinish/font so với layout để kiểm tra thứ tự font/CSS; nếu không có lời giải thì delta là điều kiện proxy/clone/host, mở đối chứng A/A thật trước mọi fix.
3. **Cả hai bằng nhau trong A/A spread** ⇒ delta layout Lighthouse không tái hiện trên clone; quay lại phân tích chéo benchmarkIndex, không sửa code.
Nó giải quyết đúng điểm còn mơ hồ (JS-sequence vs môi trường) bằng một cấu hình duy nhất, 4 lượt, không cần build, không đụng app. Chưa có patch nào được hỗ trợ; observer, CSS, markup đều đã bị loại cho route tour này.

## 10. Đánh giá `content-visibility:auto` (candidate-layout-experiment) — khuyến nghị: KHÔNG phát hành patch này lúc này

**Đọc raw:** CSS thí nghiệm (`layout-experiment-init.js`): `[data-tour-presentation="retail"] .order-4 > section { content-visibility:auto; contain-intrinsic-size:auto 700px }`. Trace: layout đầu dirtyObjects 225 (vs 687), 114,9ms (vs 437,5), tổng layout 358 (vs 608,5); LoAF đầu 422/blocking 163ms (vs 771/526). Đây là **bằng chứng cơ chế tốt**: ~460 object ngoài màn hình tốn ~320ms layout đầu. Nhưng:
1. **Chưa là fix cho regression R4.** Layout-input hai image giống hệt (§9); baseline nhận lợi ích y hệt. Nó là *tối ưu mới* trên cả hai, không giải thích/không xoá delta; không được gắn nhãn "regression đã sửa". Nó có thể làm số tuyệt đối tốt hơn nhưng che mất câu hỏi delta chưa giải quyết. n=1 trace, 390x844, unthrottled, chưa có A/B baseline+CSS.
2. **Công việc chuyển chỗ, không biến mất:** layout 375/750 object còn 104ms ở cuối trace; chi phí dồn sang lúc cuộn (INP/jank), Lighthouse TBT không thấy.
3. **Tác dụng phụ JS chưa giải thích:** FunctionCall 205→395ms; hàm `A` trong chunk `8168` **26→525 lần** (167→357ms), `computeIntersections` 14→27. Có thể là observer/callback per-element do skipped content/lazy image; chưa attribution ⇒ lợi ích ròng không đoán trước.
4. **`700px` là đoán.** Heights thực khác nhau lớn (itinerary nhiều ngày vs FAQ). Placeholder sai ⇒ thanh cuộn nhảy, dịch chuyển lúc render (CLS/jank), và vị trí đích của anchor sai vì các section phía trước còn ở kích thước placeholder cho đến khi được render.

**Rủi ro cụ thể trong source (`StructuredPages.tsx`):**
- Mỗi `Panel` là `<section>` mang id anchor (`facts`, `reviews`, `why-choose`, `route`, `itinerary`, `services`, `departures`, `faq`, `related`); `RetailTourJumpNav` (~dòng 3122–3215) dùng `href="#id"` và **scroll-spy đọc `getBoundingClientRect()` của mọi section mỗi rAF** (`rect.top <= 140`). Với placeholder, `activeSection` có thể lệch/nhảy khi section thật được render; anchor tới section sau đi qua section trước chưa render ⇒ lệch đích.
- Về mẫu click "#itinerary landing 192px": `scroll-mt-48` = **192px** (dòng 2053, `lg:scroll-mt-36`=144px). Vị trí 192px có thể là **đúng thiết kế**, chưa phải bằng chứng lỗi; phải so với baseline-không-CSS ở cùng viewport. Ngược lại `facts/route/reviews/why-choose/departures/faq/related` **không có scroll-mt** và sticky jump nav đang che (nợ hiện hữu, đừng gán cho CSS mới).
- `content-visibility:auto` ngầm `contain: layout style paint` (khi skipped): clip overflow (focus ring sát mép, shadow/popover của con), tạo containing block cho fixed/absolute con. Cần kiểm các section chứa dialog/dropdown/tooltip; `RetailTourConsultationDialogMount` ở ngoài `.order-4` (an toàn).
- Rail desktop (`RetailDecisionRail`, `order-2 lg:row-span-3`, sticky) là sibling ngoài `.order-4` nên không bị selector chạm; nhưng chiều cao cột trái thay đổi khi section render ⇒ sticky range/vị trí rail dịch.
- A11y/find/print: Chrome giữ nội dung `auto` trong cây a11y và kích hoạt khi find-in-page/anchor; **tôi không khẳng định** Tab/Shift+Tab, NVDA/VoiceOver browse mode, số kết quả Ctrl+F, in (`print`) đều đúng — cần kiểm thật. Safari/Firefox cũ bỏ qua thuộc tính (không hại, nhưng không có lợi).

**Nếu vẫn muốn tiến (đề xuất tối thiểu, chưa viết code):**
Bước A (một thí nghiệm browser-only trước khi sửa): **bisect theo section** — áp `content-visibility:hidden` (chỉ chẩn đoán) lần lượt từng section id trên bản candidate, ghi Δ Layout đầu/`dirtyObjects`. Mục tiêu: tìm section/subtree thật sự đắt (462 object ≈ 320ms ⇒ ~0,7ms/object bất thường) — rất có thể một component làm layout bệnh lý, và **sửa cấu trúc đúng chỗ đó** an toàn hơn content-visibility toàn thân. Song song đo `getBoundingClientRect().height` từng section ở 390/768/1440 trên ≥8 tour thật (gồm itinerary dài nhất) để có số thay cho 700px.
Bước B (chỉ nếu A cho thấy mức đáng kể và phân bố cao ổn định): áp riêng cho section dưới màn hình đầu tiên, ít tương tác (ví dụ `faq`, `related`, `services`), **không** áp `route/facts/itinerary/departures` (nằm gần fold hoặc là đích anchor/được scroll-spy dùng), qua class dùng chung trên `Panel` (không selector `.order-4 > section` rộng), `contain-intrinsic-size: auto <p50 đo được>` theo breakpoint. Phạm vi file: `tours/StructuredPages.tsx` (Panel prop) + CSS/utility; không đổi header/observer/ImageMedia.
**Kiểm thử bắt buộc:** component test không hồi quy `#itinerary`, `#services`… (jump nav, `aria-current`, scroll-spy với getBoundingClientRect giả); e2e matrix tour hiện có (`wingsside-tour-locale-matrix`) + 3 viewport: click mỗi anchor so vị trí với baseline-không-CSS (cho phép chênh bằng scroll-mt, không đặt ngưỡng mới), CLS từng lượt ≤0,1 (AC6.9), Tab order/focus ring, Ctrl+F, in PDF, rail sticky desktop, screen reader smoke. Chấp nhận chỉ khi: giảm TBT/Layout rõ so với **cùng-image không CSS** (A/B trên cùng bản), không tăng FunctionCall bất thường (giải thích được vụ `A`×20), CLS không xấu đi, mọi anchor đúng. Đo lại ARM64 là cổng riêng; không nhãn "đã sửa regression R4".

## 11. Follow-up: manifest font preload rỗng (đọc artefact có sẵn; không build/sửa/network)

**Xác nhận được không cần rebuild**
- Image thật của candidate: `pool-deployment/app-image-context/.next/server/next-font-manifest.json` = `{"pages":{},"app":{},"appUsingSizeAdjust":false,"pagesUsingSizeAdjust":false}` (cùng nội dung `candidate/app/.next` và `app/.next` của main). Hai font Geist đã được emit với tên `.p.` (`b5bb120f…-s.p.woff2`, `39a5c75b….p.woff2`) tức đủ điều kiện preload, nhưng manifest không liệt kê.
- HTML tour production (lighthouse mẫu 3) của **cả baseline lẫn candidate**: 0 thẻ `as="font"`, 0 tham chiếu woff2; chỉ preload ảnh logo + script `webpack`; header `Link` chỉ 3 CSS. ⇒ manifest rỗng **ở cả hai image**, không phải khác biệt R4.
- Nguồn cấu hình: `app/src/app/(frontend)/layout.tsx:4-5` import `geist/font/sans|mono`; CSS shipped (`392054713fd7d398.css`) có `@font-face GeistSans/GeistMono` `font-display:swap`, một file mỗi họ, không `unicode-range`, và fallback `GeistSans Fallback` (Arial, `size-adjust:106.28%`) ⇒ swap ít gây CLS.

**Nguyên nhân (giả thuyết có hậu thuẫn mã, chưa chứng minh bằng build log)**
- `next@16.2.6/dist/build/webpack/plugins/next-font-manifest-plugin.js:60` chọn module bằng `mod.request.includes('/next-font-loader/index.js?')` (dấu `/` cứng). Đường dẫn loader lấy từ `webpack-config.js:1071-1075` bằng `path.join(__dirname,'webpack','loaders',loader)` ⇒ separator gốc của OS; trên Windows là `\`, nên điều kiện sai và manifest giữ nguyên rỗng (plugin tự chuẩn hoá separator ở `chunkEntryName` nhưng không ở điều kiện này).
- Bằng chứng build host: `AGENTS.md` nêu build từ Windows x64; `app-arm64-build.log` chỉ có bước relink/verify native, `.next` đã có sẵn trong `app-image-context` (Docker chỉ đóng gói). Phù hợp, **không** chứng minh; log không ghi OS.
- Chưa thể xác nhận "vì sao" bằng chứng cuối (chuỗi `mod.request` thực) nếu không có stats/debug hoặc một build Linux/WSL cho manifest được điền. Mức tin: cao nhưng là giả thuyết.

**Liên hệ với layout/regression**
- Trace candidate-2 (theo parent): `BeginRemoteFontLoad` −50/−3ms quanh Layout đầu, font xong +774ms rồi Layout thứ 2 (704 object, 69–111ms ở cả 4 trace gốc). Layout đầu (292–437ms) chạy với font fallback và sẽ **không** biến mất nếu preload; preload chỉ có thể dời thời điểm swap/Layout #2. Lợi tối đa kỳ vọng ≲100ms layout, nhỏ hơn mức ~320ms của `content-visibility` và chưa được đo.
- Vì giống nhau ở hai image nên **không giải thích delta R4**; sửa nó là tối ưu mới cho cả hai.

**So với content-visibility — rủi ro**
- Ít rủi ro UX hơn (không anchor/a11y/print/CLS-placeholder). Nhưng **không phải patch hẹp ở source**: các cách khả dĩ là (a) build Linux/WSL, (b) vá plugin Next, (c) preload thủ công tên hash không ổn định. (a)/(b) đổi provenance toàn bộ artefact; chunk id/hash có thể đổi; làm candidate khác baseline về môi trường build **ngay trong gate cặp** (candidate có preload, baseline không) ⇒ confounder mới. Hiệu ứng toàn site (WingsGroup/WingSide/mọi route), cộng ~142KB font ưu tiên cao trước LCP trên mobile ⇒ **có thể làm LCP xấu hơn** (cạnh tranh băng thông). Không ngoại lệ chính sách/gate để che.
- Kết luận: **chưa nên sửa font preload như một fix R4**; hạ xuống "tối ưu độc lập, cần provenance + đo riêng", thấp hơn ưu tiên bisect §10-A.

**Chỉ nếu cần đo sớm, không đổi build:** một thí nghiệm browser-only cùng cơ chế `layout-experiment-init.js` — chèn `<link rel=preload as=font type=font/woff2 crossorigin href=/_next/static/media/b5bb120f6fcabcb4-s.p.woff2>` (+ file mono) ở `document.head` trước parse, trên **cả hai** image, A/B xen kẽ; ghi Layout #1/#2, thời điểm font xong, LCP/FCP. Kèm một lần đọc CDP `CSS.getPlatformFontsForNode` trên một đoạn tiếng Việt để xem tỷ lệ glyph dùng font hệ thống (nếu cao, chi phí Layout #1 một phần là fallback font của máy Windows, không đại diện ARM64 production). Không mở rộng ma trận anchor đang chạy.

## 12. Follow-up cuối — parent ghi nhận lúc20:28 ICT

Claude đã tham vấn tiếp trong cùng pane`wP:p15` về lỗi anchor của content-visibility, biến thể`:has(:target)`, containment chiều rộng và hai text-span Services. Terminal transcript cuối được lưu riêng tại`claude-followup-terminal.txt`. Sau khi nhận đủ3cặp (gồm mẫu bất lợi), Claude rút lại nhận định lợi ích mạnh của hai class flex, đồng ý chưa đưa patch nào vào source và giữNO_PASS/7cờ.

Đánh giá độc lập và điểm không đồng ý của parent được ghi tại`codex-assessment.md`: không chọn bỏ mẫu chỉ vì số layoutobjects khác nhau; phải giữ mẫu, giải thích thời điểm render và ổn định điều kiện trước cohort mới. Các kết luận tham vấn không thay thế performance gate, review phát hành hoặc quyền gia hạn policy. Mọi source prototype trong batch đã được hoàn tác.
