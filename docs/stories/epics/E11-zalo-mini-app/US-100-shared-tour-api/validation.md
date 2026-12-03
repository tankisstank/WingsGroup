# US-100 — Validation

## Current Evidence

### Bàn giao Zalo Development v2 · 23/11/2026

Bản Development **zdev-8eb108ba** chạy API v2 với dữ liệu đang công khai trên WingsGo.vn theo lựa chọn của người dùng. Đối chiếu toàn danh mục ngày 23/11/2026 đạt 41 tour, 239 ngày và 133 đợt mở được trang tour, 0 lỗi. Trong 174 đợt của lịch website, 41 đợt trỏ tới 14 trang 404. Bộ lọc, phân trang, nhóm theo tour và giá ở preview được so với website. Public từ chối tham số preview/giá, kiểm khóa preview trả 401. Bản cũ tiếp tục dùng cổng 4173.

[QR bản v2](../../../../../us099-100-v2-development-20261123/WingsGo-v2-zdev-8eb108ba.png) · [Kết quả đối chiếu](../../../../../us099-100-v2-development-20261123/parity.json) · [Biên nhận Zalo](../../../../../us099-100-v2-development-20261123/zalo-receipt.json)

### Bộ lọc outbound · 23/11/2026

API v2 lấy lựa chọn thị trường outbound từ danh mục WingsGo đang có tour, bỏ Việt Nam và các thị trường rỗng ở tab Tìm tour. Adapter web đã kiểm bộ lọc Nhật Bản với dữ liệu website thực, khớp đủ 7 mã theo thứ tự ở hai trang. Bản API v2 trên nguồn Payload thật vẫn chờ đối chiếu.

### Development v2 · 23/11/2026

Đã triển khai 3 GET v2, tách giá preview phía server. Đối chiếu website 23/11/2026: 41 tour, 239 ngày hành trình, 133 đợt mở được; 41 đợt khác trong lịch dẫn tới 14 trang 404. Đã kiểm nội dung tư vấn cho 239 ngày. Sau khi xóa 4 tour mẫu, PostgreSQL local còn 0 tour. Gate API thật dừng ở tour-119 (404). Chờ nguồn WingsGo đã xuất bản để đối chiếu trước khi chuyển Development.

`pnpm exec vitest run --config vitest.unit.config.mts tests/unit/miniAppV2.unit.spec.ts tests/unit/wingsGoCatalog.unit.spec.ts tests/unit/wingsGoTourCatalogEndpoint.unit.spec.ts tests/unit/miniAppCatalog.unit.spec.ts` đạt 91/91. `pnpm exec tsx ../us099-100-v2-20261123/verify-program.mts` xác nhận từng ngày có mô tả đủ điều kiện trên bản dữ liệu công khai đã lấy. Ảnh thiếu bằng chứng vẫn được ghi trong báo cáo. Dữ liệu local sau dọn trả rỗng, bốn mã mẫu trả 404.

[Đối chiếu và hướng dẫn iPhone](../../../../../us099-100-v2-20261123/handover.md) · [Kiểm kê nội dung](../../../../../us099-100-v2-20261123/content-report.md) · [Kết quả cổng nghiệm thu](../../../../../us099-100-v2-20261123/comparison.json)

Ngày 23/11/2026 đã chuyển API của bản Development zdev-a2a31c8e từ hai tour mẫu sang catalog công khai WingsGo.vn. Đối chiếu qua Tailscale khớp 41/41 mã, tên, thứ tự và thời lượng, cùng 133 cặp tour–ngày. Gói giao diện đã mở tour Dubai tour-152 trong trình duyệt; tour mẫu tour-2 trả 404. Chạy `node verify-website-catalog.mjs https://quyt-lenovo.taild819fc.ts.net` tại `zalo-phase1-implementation/` để đối chiếu lại.

Đã bàn giao bản Development `zdev-a2a31c8e` ngày 23/11/2026. API HTTPS qua Tailscale trả đúng tour-2 và hai ngày khởi hành 15/03/2027, 22/03/2027.

**20/11/2026 · nghiệm thu local** — Payload/PostgreSQL local trả catalog hiện hành từ WingsGo. Đã kiểm tour hai điểm đến, ngày 00:05, thay đổi ngày, gỡ sản phẩm/trang, hết lịch, bản nháp, khác site, trang tiếp theo và mất nguồn. Giá còn trên website; JSON, màn hình Mini App và request ảnh đều đạt.

Lệnh tái hiện, dữ liệu và cổng local nằm trong [README catalog](../../../../../zalo-phase1-implementation/README.md). Các ghi chú ngày 14/11 bên dưới là baseline.

Ngày soạn yêu cầu **14/11/2026**; Harness `planned`, proof **unit=0, integration=0, e2e=0, platform=0**. Chưa thực thi chức năng US này. Checkpoint tài liệu/Plane không phải ngày hoàn thành hoặc bằng chứng chạy ứng dụng.

## Proof Strategy

Chỉ hoàn thành khi toàn bộ AC trong `overview.md` có bằng chứng đúng môi trường, nhánh lỗi và review. Không tự tạo lệnh test chưa tồn tại. Với story khảo sát/pháp lý, bằng chứng là artifact + owner/approver xác nhận, không giả lập thành test ứng dụng đã chạy.

## Test Plan

- Unit parser filter/cursor/date/locale; contract projection ở hai trạng thái Checkout.
- Integration PostgreSQL fixture hai site, draft/published, lịch quá hạn, rich text có giá, foreign relation và stale cache.
- E2E đổi dữ liệu tại nguồn rồi đọc lại cả website/Mini App; không lỗi hồi quy contract catalog website.

| Layer | Expected proof khi triển khai |
| --- | --- |
| Unit | Parser/state/rule liên quan; không test chỉ lặp implementation |
| Integration | Dữ liệu/role/site + provider/DB sandbox phù hợp với scope; rollback fixture an toàn |
| E2E | Hành vi khách/nhân viên từ đầu đến cuối và deny/error/retry khi áp dụng |
| Platform | Kiểm luồng trên iPhone thật. Theo quyết định ngày 22/11/2026, đợt nghiệm thu này bỏ qua kiểm thử Android. |
| Performance | Đo theo ngưỡng Zalo hiện hành và regression website; ghi thiết bị/mạng/version |
| Logs/Audit | Lỗi quan sát được, actor/state đúng, không secret/PII; đối soát/audit theo scope |
| Release | Codex review độc lập, disposition mọi finding, ủy quyền release riêng |

## Fixtures

Tối thiểu theo scope: hai khách A/B, hai site và nhân viên giới hạn site, draft/published tour, lịch/quote hết hạn, giá đổi phiên bản, token từ chối/hết hạn, payment pending/duplicate/out-of-order/refund. Dữ liệu giả trong môi trường riêng; không mượn hồ sơ khách production.

## Commands

Chưa bổ sung hoặc chạy lệnh triển khai US. Khi bắt đầu phải xác định các lệnh hiện có trong app và tên test cụ thể, lưu command + exit code + timestamp sau lần sửa cuối. Mọi lệnh verify bắt buộc phải exit 0 trước kết luận.

## Acceptance Evidence

Mẫu ghi: AC → bước thực hiện → kết quả quan sát → đường dẫn evidence → môi trường/phiên bản/thời gian → người kiểm → người duyệt → phần chưa kiểm. Với thao tác tài khoản/pháp lý/provider cần artifact và người xác nhận thật.

## Review

Review lập kế hoạch chung: `source/strategy/zalo-mini-app-2026-11-14/codex-consultation.md` và `audit-disposition.md`. Đây không thay review schema hay release sau implement. Mọi giới hạn chưa kiểm vẫn mở; không đánh dấu US hoàn tất do sync Plane thành công.



## UAT VPS và QR Development · 23/11/2026

UAT VPS https://miniapp-uat.wingsgroup.vn/ và Zalo Development zdev-c181120a. Đối chiếu 41 tour, 239 ngày lịch trình, 133 đợt có trang công khai, 0 lỗi. Đã kiểm tra bộ lọc, ảnh, đợt đã chọn và bản nháp OA trên trình duyệt. Chờ người kiểm thử xác nhận ô chat trên Zalo iPhone qua 4G. [Mở bằng Zalo](https://zalo.me/s/584810977049997269/?env=DEVELOPMENT&version=zdev-c181120a).
