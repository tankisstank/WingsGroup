# Kế hoạch thực hiện US-099 và US-100

## Quyết định hiện hành — đồng bộ tự động từ WingsGo

Chủ sản phẩm yêu cầu tự động, không có bước biên tập viên duyệt riêng cho Zalo. Quyết định này thay mọi yêu cầu hồ sơ, owner ký duyệt tour/ảnh hoặc khớp `approvedVersion` trong phương án cũ phía dưới. Không cần người dùng cung cấp tour mẫu. Khi tích hợp, xác định điều kiện công khai thực tế bằng chính quy tắc catalog WingsGo; chỉ lấy đúng site, locale và các quan hệ còn hiệu lực. Mỗi lần xuất bản, sửa hoặc gỡ tour trên web phải tự cập nhật kết quả cho lần đọc mới trên Mini App.

Yêu cầu không giá vẫn áp dụng ở cả API và giao diện. Ưu tiên trường cấu trúc và mẫu trình bày cố định; bỏ phần tự do hoặc ảnh/banner nếu chưa có cách tự động bảo đảm không mang giá. Khi thiếu trường bắt buộc an toàn, không phát tour đó. Không chuyển sang hàng chờ duyệt tay. Không lấy kết quả OCR hoặc regex đơn lẻ làm chứng nhận ảnh/văn bản sạch giá. Giữ nguyên giá và nội dung website.

Ca nghiệm thu mới: tour công khai đủ dữ liệu xuất hiện khi không có bản ghi duyệt; sửa lịch được phản ánh; thay nội dung bằng dữ liệu chứa giá phải loại phần tương ứng; gỡ xuất bản biến mất ở danh sách và deep link; tour ngoài tenant bị loại. Dùng nguồn CMS và kiểm lại cả hai kênh. Fixture và kết quả kiểm thử trước quyết định này là bằng chứng của phương án cũ.

## Phương án ban đầu và lịch sử kiểm tra

Ngày 20/11/2026. Phạm vi là catalog công khai trong một Mini App WingsGroup, WingsGo là hành trình chính. Căn cứ là overview hiện hành của US-097, 099, 100 và quyết định phase 1 ngày 14/11. Harness ghi 097/098 đang làm, 099/100 planned, cả hai story chưa có proof. Khảo sát source của working tree tại HEAD 0ad5e424. Nhiều file catalog, collection và revalidation đang có thay đổi local. Trước khi giao việc, trưởng nhóm phải đối chiếu phiên bản tích hợp được chọn với working tree đã khảo sát.

## Nhu cầu từ phía khách và biên tập

- Khách mở Mini App từ trang đầu hoặc một link tour, xem được ngay. Khách lọc theo điểm đến và ngày đi, mở chương trình, xem bao gồm/không gồm và điều kiện đổi hủy, quay lại đúng bộ lọc và vị trí. Ngày hiển thị là ngày dự kiến. Một CTA mở đúng OA để khách tự hỏi theo ngày và số người. Bốn dịch vụ còn lại dùng mục giới thiệu đã duyệt và luồng OA của US-105.
- Người biên tập dùng nguồn tour/lịch chung. Lựa chọn, thứ tự, thời hạn của promotion, tour hot/đặc biệt cần phản ánh CMS. Website tiếp tục hiện đúng giá. Mini App chỉ phát nội dung được duyệt cho kênh, kể cả tên, chương trình, ảnh, thumbnail, alt, caption và share. Nếu thiếu tên an toàn thì bỏ cả tour. Nếu thiếu ảnh thì bỏ ảnh. Không trỏ ngược sang website để lấy nội dung thay thế.
- Không đưa form, định danh, số điện thoại, lịch sử yêu cầu, giá, giữ chỗ hoặc thanh toán vào luồng phase 1.

## Những gì source hiện tại chứng minh

| Nguồn trong app/src | Có thể dùng | Khoảng trống cần xử lý |
| --- | --- | --- |
| app/(payload)/api/wingsgo/tour-catalog/route.ts | GET kiểm phân trang, giải site từ request, yêu cầu wings-go, tìm Page /tour đã publish, trả no-store | Hành vi tùy host và cờ bật của trang web. DTO website có giá. Tránh chuyển nguyên response sang client Zalo. |
| tours/wingsGoCatalog.ts | Quy tắc chọn tour, phân trang, curation gắn page → mặc định site → danh sách cũ; có test unit và endpoint | Card có price, originalPrice, href, media resource, promoLabel. Filter web dùng market/departureMonth, có lọc/sắp giá. Không coi market là điểm đến cụ thể hoặc tháng là ngày. Kiểm điều kiện phụ thuộc giá khi dùng helper. |
| collections/TourProducts.ts, TourDepartures.ts, TourCurations.ts | market, destinationTags, itineraryDays, editorialBadges; lịch có tourProduct, variantRef, departureDate; curation có featuredTours | Xác nhận khóa điểm đến, quan hệ cùng site, locale, trạng thái từng bản ghi, ngày đi theo lịch nghiệp vụ. Hot/specialized là nguồn gợi ý; cần owner xác nhận “đặc biệt”. Featured không mặc nhiên là promotion. |
| tours/queries.ts và tours/wingsGoCatalog.ts | Có promoLabel theo lịch và logic hiển thị khuyến mãi theo giá | Chưa chứng minh nguồn campaign, thứ tự, ngày hết hạn hay bản nội dung phi tiền tệ đã duyệt. Thu một ví dụ CMS cho từng nhóm và xác minh quy tắc khi rỗng. Không suy promotion từ chênh lệch giá. |
| utilities/sharedConsultationChannels.ts | sharedZaloOa lưu đích OA và tên thương hiệu. ID phải giữ dạng chuỗi | US-099 sở hữu nút và trạng thái lỗi. US-105 sở hữu tích hợp OA/dịch vụ hoàn chỉnh. US-098 cung cấp quyền dùng app/OA thật khi kiểm trên thiết bị. |
| tests/unit/wingsGoCatalog.unit.spec.ts và wingsGoTourCatalogEndpoint.unit.spec.ts | Baseline để so hành vi website trước và sau | Cần thêm fixture PostgreSQL hai site, dữ liệu nội dung thay phiên bản, thiết bị Zalo thật. Chưa xác minh package shell Mini App có thể chạy trong app/. |

## Bàn giao giữa hai nhóm

Đề xuất hai thao tác chỉ đọc, danh sách và chi tiết theo mã công khai. Tên route, dạng cursor và locale được chốt trong US-097. Không cho client chỉ định tenant. Server ràng buộc kênh Mini App với wings-go và kiểm từng quan hệ tour, lịch, media, curation cùng phạm vi xuất bản. Danh sách nhận khóa điểm đến, ngày đi dạng YYYY-MM-DD, locale được hỗ trợ và cursor có giới hạn. Chốt quy tắc ngày theo múi giờ nghiệp vụ, giới hạn trang, thứ tự ổn định, hành vi cursor sau khi đổi filter trước khi chia việc.

| Thao tác | Ví dụ dữ liệu giao cho UI | Ca ứng xử phải thống nhất |
| --- | --- | --- |
| Danh sách | items gồm publicId, title đã duyệt, điểm đến, ngày dự kiến, badge đã ánh xạ, media an toàn tùy chọn; nextCursor. Có cách truy cập nhóm promotion/hot/special theo thứ tự CMS. | Rỗng trả danh sách rỗng; filter/date/cursor sai trả lỗi đầu vào; nguồn lỗi trả trạng thái retry. Không phát lại bản đã mất duyệt. |
| Chi tiết | publicId, title, lịch tương ứng, chương trình, bao gồm/không gồm, điều kiện, media và share đã duyệt. | Tour hết hiệu lực/draft/khác site trả cùng trạng thái không khả dụng; không để lộ sự tồn tại. Chốt có được bỏ phần điều kiện hay phải ẩn tour khi thiếu bản duyệt. |
| OA | Một đích tin cậy từ registry; không nhận URL tùy ý từ deep link. | Mở từ thao tác chủ động; OA lỗi thì giữ nguyên chi tiết và cho thử lại. Không gửi tin hoặc tạo lead tự động. |

Fixture chung phải có tour hợp lệ, không ảnh, tour nhiều lịch chỉ một lịch đúng ngày, cùng một ngày ở hai site, draft, tour bị thu hồi, campaign hết hạn và lỗi nguồn. Kiểm mọi trường của response và tài nguyên thực tải. Đề xuất ban đầu dùng no-store cho DTO và đọc trạng thái duyệt hiện hành. Cần chốt cách thu hồi URL media, CDN, thumbnail và bản share độc lập vì no-store ở API không thu hồi được ảnh cũ. Phải phân biệt lần truy xuất mới với nội dung đã tải về thiết bị.

## Phân công multi-orchestrator

| Gói / phụ thuộc | Người chịu trách nhiệm và vùng ghi | Bàn giao và điều kiện nhận |
| --- | --- | --- |
| 0. Chốt đầu vào US-097 | Trưởng nhóm giữ hợp đồng và fixture chung. Owner nội dung đối chiếu dữ liệu CMS. | Ghi nguồn + site/locale/version cho một tour, hai lịch, một promotion, hot, special, nội dung/ảnh/share được duyệt. Chốt thu hồi và quyền dùng OA với 098. Nếu CMS thiếu cơ chế liên kết bản duyệt, trình lựa chọn tối thiểu cho owner, không tự mở rộng schema. Xác định SHA tích hợp và lưu baseline web. |
| A. US-099, sau khi chốt mẫu giao tiếp | Worker frontend, chỉ ghi package Mini App React/TS, ZaUI, SDK và test UI. Trước khi chọn đường dẫn mới phải kiểm tra package/workspace hiện có. | Chạy shell bằng fixture chung, hoàn thành danh sách → lọc → chi tiết → OA; back giữ filter, deep link lỗi, timeout/offline/retry, empty, safe area, cỡ chữ, focus, screen reader. Không gọi API quyền riêng tư khi mở app. |
| B. US-100, song song A | Worker backend, chỉ ghi route/projection Mini App và test backend riêng. Dùng lại helper thuần phù hợp. Thay đổi helper dùng chung cần trưởng nhóm kiểm soát. | PostgreSQL hai site; lọc đúng điểm đến/ngày, phân trang ổn định, kiểm locale và relation; trả đúng phiên bản đã duyệt. Sửa tour/media, đổi thứ tự, publish/unpublish, campaign hết hạn và lỗi nguồn phải có kiểm thử. Website cùng tour vẫn hiển thị đúng giá/campaign. |
| C. Tích hợp, sau A+B | Trưởng nhóm ráp UI với API thật, sở hữu test xuyên suốt. Reviewer độc lập đối chiếu hợp đồng và bằng chứng. | Dùng dữ liệu cô lập, bắt response/network/share, kiểm luồng đầu tới OA, cả khi OA lỗi. US-106 tiếp nhận ma trận iOS/Android và bằng chứng của 099/100. Muốn ghi platform đạt cần kết quả thiết bị thật. |

Mỗi worker nhận SHA gốc, thư mục được ghi, AC, lệnh kiểm, tiêu chí dừng và gửi một báo cáo gồm diff, kết quả thô, điều chưa đạt. Dùng checkout riêng cho hai worker ghi đồng thời; không sao chép đè vùng đang sửa. Trưởng nhóm duy nhất thay hợp đồng hoặc chấp nhận gói. Chỉ chạy lại gói phụ thuộc khi hợp đồng thay đổi.

## Thứ tự kiểm và quyết định mở việc

1. Đã chạy trong app của working tree khảo sát: `pnpm run test:unit tests/unit/wingsGoCatalog.unit.spec.ts tests/unit/wingsGoTourCatalogEndpoint.unit.spec.ts`. Cả 77/77 test của hai file đạt, exit 0. Trên checkout tích hợp đã chọn cần lưu baseline cùng mẫu website có giá và thứ tự curation; kết quả này chưa kiểm Mini App.
2. Sau gói 0, frontend và backend dùng cùng fixture. Với API, rà dữ liệu thô trước khi kiểm UI. Với frontend, kiểm tương tác và bản share kể cả trường hợp mất mạng; không tính mock SDK là bằng chứng OA thật.
3. Khi A+B xong, chạy unit/component/integration của phạm vi đổi và E2E trên bản tích hợp, kèm hồi quy catalog web. Chốt thời gian thu hồi bằng đồng hồ kiểm soát, thử đọc lại URL cũ. Nếu phát hiện lộ giá/draft/ngoài tenant thì giữ gói ở trạng thái chưa nhận.
4. Nghiệm thu ứng dụng và lịch phát hành là bước sau. Phân công, test dự kiến và kế hoạch này không thay trạng thái Harness hoặc bằng chứng ứng dụng. Chốt dự toán sau khi biết số nội dung/ảnh phải duyệt và khả năng kiểm hai nền tảng.

## Trạng thái tham vấn

Cập nhật sau khi mở phiên Herdr ngày 20/11: đã có phản biện độc lập ở REVIEW.md. Reviewer cho phép chạy hai gói fixture ngay. Ba ca bắt buộc là đã xem → gỡ xuất bản → quay lại, ảnh bị thay dưới cùng ID, và campaign hết hạn đúng mốc. Chủ sản phẩm chọn dùng hồ sơ duyệt biên tập hiện có. Chưa xác định đường dẫn hồ sơ và tour WingsGo mẫu để nối dữ liệu thật. Không tự thay schema.

Đã xác định thêm collection TourCampaigns có seasonKey, linkedTours, featuredDepartures, heroMedia và bản nháp. expiresAt trong TourDepartures là hạn xác minh giá/ngày/tồn kho của từng đợt, không thể dùng làm hạn của campaign. TourProducts có includes, excludes và itineraryDays. Hồ sơ mẫu cần đối chiếu với phiên bản mỗi nội dung được sử dụng.

Review độc lập ngày 14/11 tại source/strategy/zalo-phase1-catalog-2026-11-14/review.md áp dụng cho quyết định phạm vi. Ngày 20/11 gọi Codex CLI để review riêng kế hoạch này. Lần đầu trả model_not_found; lần thử lại trả HTTP 429 sau retry, cả hai exit 1 và không có báo cáo reviewer. Kế hoạch ở trạng thái đề xuất; trưởng nhóm lấy review cho bản này trước khi chốt hợp đồng và giao hai gói code.
