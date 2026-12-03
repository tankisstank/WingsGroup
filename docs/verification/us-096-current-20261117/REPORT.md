# US-096 — Đo hiện trạng production

**ĐÃ ĐO HIỆN TRẠNG** — không phải performance PASS, không phải gate đối chứng F0.

Cửa sổ giám sát: 17/11/2026 19:18:15 ICT → 17/11/2026 19:50:02 ICT.

Bộ mẫu chuẩn: **56 Lighthouse JSON/HTML**, **120/120 GET**, **12/12 GET làm nóng riêng**. Các mẫu sai Chrome ban đầu được giữ riêng, không trộn.

## Phạm vi và điều kiện
- Chỉ public GET/navigation; không build, deploy, restore DB, purge cache, sửa ứng dụng/CMS hoặc gửi lead/booking.
- Không so delta F0, không quy nguyên nhân cho US-096, không đóng story/proof. Không đo INP thực địa; TBT là lab proxy.
- Lighthouse **13.5.0**, Chrome executable **157.0.8103.79**, UA reduced **157.0.0.0**; cùng máy Windows 11 / Ryzen AI 9 365 / 20 logical CPUs.
- Desktop 1350×900, DPR 1, CPU ×1, RTT 40 ms, 10240 Kbps. Mobile 390×844, DPR 1.75, CPU ×4, RTT 150 ms, 1638.4 Kbps. Simulated throttling.
- Chrome profile riêng từng run, disable extensions, không đăng nhập; không block third-party. Cloudflare Insights được giữ nguyên.
- Cache server/CDN tự nhiên; không cache-buster. TTFB HTTP/1.1, UA cố định, GET tuần tự, timeout45s, cách ít nhất1s sau mỗi request; gồm DNS/TCP/TLS/network, không phải origin-only.
- Ba vòng cơ sở, đảo tuyến ở vòng2. Chỉ thêm đúng2 run khi borderline10% hoặc range LCP/TBT >20% median; tối đa5. Raw lỗi được giữ.
- Ngưỡng tham khảo: LCP2500ms, CLS0.1, TBT desktop150/mobile200ms, public TTFB800ms; không tạo SLO phát hành hay chứng nhận CWV thực địa.
- Campaign được xác nhận là trang nội dung đang tồn tại; không xác nhận chương trình Hè2026 còn hiệu lực.

## Nội dung trước đo và browser smoke
- `catalog`: `https://wingsgo.vn/` — H1: Khám phá thế giới cùng WingsGo. [DOM](preflight-catalog.json), [ảnh](preflight-catalog.png). URL cuối đúng; ảnh trong viewport đã load/decode.
- `group`: `https://wingsgroup.vn/` — H1: Một hệ sinh thái - Trọn vẹn hành trình.. [DOM](preflight-group.json), [ảnh](preflight-group.png). URL cuối đúng; ảnh trong viewport đã load/decode.
- `tour`: `https://wingsgo.vn/tour/ha-noi-seoul-nami-everland-thu-vien-sach-hai-tao-7c` — H1: HÀ NỘI – SEOUL – NAMI – EVERLAND - THƯ VIỆN SÁCH - HÁI TÁO (7C). [DOM](preflight-tour.json), [ảnh](preflight-tour.png). URL cuối đúng; ảnh trong viewport đã load/decode.
- `departures`: `https://wingsgo.vn/lich-khoi-hanh` — H1: Lịch khởi hành 2026 – 2027.. [DOM](preflight-departures.json), [ảnh](preflight-departures.png). URL cuối đúng; ảnh trong viewport đã load/decode.
- `campaign`: `https://wingsgo.vn/campaign/he-2026-han-quoc` — H1: Hè 2026 Hàn Quốc. [DOM](preflight-campaign.json), [ảnh](preflight-campaign.png). URL cuối đúng; ảnh trong viewport đã load/decode.
- `old-home`: `https://wingsgo.vn/ve-wingsgo` — H1: WingsGo - Du lịch Outbound Trọn Gói & Khởi Hành Đúng Lịch. [DOM](preflight-old-home.json), [ảnh](preflight-old-home.png). URL cuối đúng; ảnh trong viewport đã load/decode.

Catalog: filter Nhật Bản hiển thị chip và6 thẻ; tải thêm thành7 thẻ và hết nút; mở chi tiết Osaka thấy H1/CTA. [Filter](smoke-filter-visible.txt), [load-more](smoke-load-more.txt), [open-tour](smoke-open-tour.txt). Lần click filter ngoài viewport đầu chưa đổi UI; sau scroll và click đã xác nhận. Không submit CTA giữ chỗ/tư vấn. Không full E2E/CMS.

## Lighthouse — median theo route/profile

| Route | Profile | n | LCP s | CLS | TBT ms | FCP s | JS KiB | Total KiB | LCP min–max s | TBT min–max ms | CLS min–max | Còn nhiễu/borderline |
|---|---|---:|---:|---:|---:|---:|---:|---:|---|---|---|---|
| catalog | desktop | 5 | 4.32 | 0.0315 | 4.00 | 0.72 | 406.14 | 7387.95 | 3.80–4.44 | 0.00–37.00 | 0.0315–0.0315 | Có; không kết luận ổn định |
| catalog | mobile | 5 | 23.06 | 0.0000 | 138.00 | 2.64 | 406.07 | 7167.78 | 21.51–23.18 | 98.00–160.00 | 0.0000–0.0000 | Có; không kết luận ổn định |
| group | desktop | 5 | 1.26 | 0.0642 | 2.00 | 0.69 | 405.48 | 1171.72 | 1.20–1.89 | 0.00–18.00 | 0.0642–0.0642 | Có; không kết luận ổn định |
| group | mobile | 3 | 5.38 | 0.0358 | 331.00 | 2.62 | 405.38 | 887.68 | 5.32–5.40 | 318.50–342.50 | 0.0000–0.0653 | Không |
| tour | desktop | 5 | 1.37 | 0.0007 | 18.00 | 0.68 | 405.25 | 961.97 | 1.33–1.79 | 0.00–43.00 | 0.0007–0.0007 | Có; không kết luận ổn định |
| tour | mobile | 5 | 6.11 | 0.0000 | 369.00 | 2.62 | 405.23 | 859.27 | 6.02–6.86 | 78.50–427.00 | 0.0000–0.0002 | Có; không kết luận ổn định |
| departures | desktop | 5 | 2.05 | 0.0017 | 0.00 | 0.73 | 405.80 | 1154.37 | 1.93–2.42 | 0.00–3.00 | 0.0017–0.0017 | Có; không kết luận ổn định |
| departures | mobile | 5 | 7.66 | 0.0000 | 170.50 | 2.92 | 404.68 | 1141.74 | 6.73–8.53 | 114.50–291.00 | 0.0000–0.0000 | Có; không kết luận ổn định |
| campaign | desktop | 5 | 1.45 | 0.0005 | 0.00 | 0.61 | 404.81 | 846.28 | 1.21–1.52 | 0.00–8.00 | 0.0005–0.0005 | Có; không kết luận ổn định |
| campaign | mobile | 5 | 6.73 | 0.0117 | 82.00 | 2.23 | 405.19 | 958.70 | 6.19–7.21 | 74.00–121.50 | 0.0000–0.2954 | Có; không kết luận ổn định |
| old-home | desktop | 5 | 2.04 | 0.0004 | 0.00 | 0.63 | 406.22 | 2014.25 | 1.63–2.05 | 0.00–3.00 | 0.0004–0.0004 | Có; không kết luận ổn định |
| old-home | mobile | 3 | 6.83 | 0.0000 | 166.00 | 2.32 | 406.08 | 832.32 | 6.83–6.87 | 145.00–168.00 | 0.0000–0.0000 | Không |

Các nhóm còn nhiễu sau5 run giữ nguyên kết luận chưa chắc chắn; không chạy lặp để chọn điểm đẹp. JS là transferred Script bytes; Total từ total-byte-weight.

## Public TTFB — median/p95 nearest-rank

| Route | n | Lỗi | Median ms | p95 ms | Min–max ms | Cache quan sát |
|---|---:|---:|---:|---:|---|---|
| catalog | 20 | 0 | 989.13 | 1135.59 | 866.96–1216.96 | {'DYNAMIC': 20} |
| group | 20 | 0 | 600.56 | 698.12 | 514.63–788.62 | {'DYNAMIC': 20} |
| tour | 20 | 0 | 2031.58 | 2307.26 | 1925.22–2442.40 | {'DYNAMIC': 20} |
| departures | 20 | 0 | 777.82 | 882.47 | 728.55–1191.09 | {'DYNAMIC': 20} |
| campaign | 20 | 0 | 580.50 | 666.52 | 524.69–716.26 | {'DYNAMIC': 20} |
| old-home | 20 | 0 | 1299.98 | 1363.47 | 1177.84–1456.60 | {'DYNAMIC': 20} |

Nếu cohort có lỗi, thống kê số được giữ để truy vết nhưng không coi là aggregate đạt chuẩn. Không loại timeout/5xx hay thay mẫu xấu bằng mẫu tốt.

## Tối đa 3 ưu tiên tối ưu
1. **Giảm ảnh gốc quá lớn trên catalog, ưu tiên mobile.** Median LCP mobile **23,064 ms** (5 mẫu, min21,507/max23,184); desktop **4,319 ms**. Median total transfer mobile **7,339,808 bytes**, riêng mẫu mobile1 có6,620,673 bytes ảnh. Hai PNG `Du lịch Nhật Bản mùa đông 2026.png` và `Poster du lịch Thái Lan rực rỡ.png` truyền lần lượt **2,852,424** và **2,824,088 bytes**; Lighthouse ước tính image savings6,204KiB. Ưu tiên dùng rendition AVIF/WebP đúng kích thước và không tải sớm ảnh ngoài nhu cầu viewport. LCP element trong mẫu này là H1, không phải hai PNG: ảnh là bằng chứng tải nặng/bottleneck đáng điều tra, **chưa chứng minh** riêng việc đổi ảnh sẽ giảm LCP bao nhiêu. [Raw catalog mobile1](lighthouse/catalog-mobile-1.report.json).

2. **Điều tra độ trễ HTML của tour detail, home cũ và catalog trước khi chọn cách cache/query.** Public TTFB median20 GET: tour detail **2,031.58 ms**, home cũ **1,299.98 ms**, catalog **989.13 ms**, đều trên mục tiêu tham khảo800ms. Các response quan sát là `cf-cache-status: DYNAMIC`, `Cache-Control: private, max-age=0, must-revalidate`; Group cùng máy/mạng median600.56ms. Tiếp theo nên tách network/origin bằng timing nội bộ rồi kiểm query/cache lookup ở đúng route; chỉ cân nhắc cache an toàn theo site/locale và published state. **Không kết luận DB chậm** hay bật cache public đại trà từ TTFB này. [120 mẫu và header](ttfb-samples.jsonl).

3. **Giảm chi phí JS/critical rendering trên mobile, bắt đầu Group và tour.** Median TBT Group **331 ms** (3 mẫu), tour **369 ms** (5 mẫu), trên tham khảo200ms; tour còn nhiễu78.5–427ms nên mức cải thiện chưa chắc chắn. Mỗi route chuyển khoảng405–406KiB JS. Mẫu Group mobile1 có long task316ms (webpack), tour có234/185/154ms; audit unused-JS ước tính140KiB/132KiB tương ứng. Ưu tiên kiểm hydration/chunk dùng chung, trì hoãn phần chưa cần tương tác và CSS chặn render thay vì thêm thư viện. Lighthouse savings là ước tính, không cộng cơ học hoặc coi là lợi ích đã đạt. [Group](lighthouse/group-mobile-1.report.json), [tour](lighthouse/tour-mobile-1.report.json).

**Lưu ý chất lượng phép đo:** cả6 route có median LCP mobile >2.5s, dù hầu hết desktop khác catalog thấp hơn2.5s. Campaign mobile có CLS max **0.29538** tại run5 (median0.01170); audit ghi shift của `main#main-content`0.28369 và ảnh/font0.01170. Đây là outlier cần giữ khi kiểm chứng bất kỳ thay đổi rendering nào, không bị median thấp che khuất. Không đo thêm quá5 lượt. [Raw outlier](lighthouse/campaign-mobile-5.report.json).




## Bằng chứng và bàn giao

- [Từng mẫu Lighthouse/TTFB, warmup và raw JSON/HTML](SAMPLES.md).
- [Tài nguyên nặng, production snapshots, lệnh/exit code, tracking và cleanup](EVIDENCE.md).
- `verify.py` exit0; Plane preview/sync/readback exit0, missingCount0; giữ nguyên US-096/7child status/dates.
- Agent-browser0.27.0; browser đã đóng, deploy lock đã nhả. Cleanup thư mục profile rỗng/file tạm bị policy chặn, các mục nhỏ này còn giữ.
- Không sửa ứng dụng/CMS, không deploy; không F0 gate/field INP/full E2E. Kết quả một máy/mạng, không phải release PASS.

