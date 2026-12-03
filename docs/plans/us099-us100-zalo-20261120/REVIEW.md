• WP-REVIEW — Có thể mở việc với fixture. Chưa đủ căn cứ để chốt hợp đồng nối CMS cho US-099/100.

  • P1 — Chưa thấy mâu thuẫn P1 trong thiết kế. Với tour vừa bị gỡ xuất bản, lần đọc mới phải loại tour khỏi danh sách và mọi nhóm. Mở lại deep link
    phải cho cùng kết quả như mã không tồn tại. Cần thử chuỗi đã xem → gỡ xuất bản → quay lại danh sách → mở lại link, vì fixture chỉ có tour draft từ
    đầu sẽ bỏ sót trường hợp UI phát lại dữ liệu cũ.

  • P2 — Ảnh thay sau duyệt. Nếu ảnh A đã duyệt bị thay bằng B dưới cùng ID hoặc URL, hợp đồng còn thiếu cách xác minh đúng phiên bản. Lần đọc mới
    phải bỏ ảnh, thumbnail, caption và ảnh chia sẻ phụ thuộc cho đến khi B được duyệt. Tour vẫn có thể hiện nếu phần bắt buộc còn hợp lệ. US-097/100
    cần chốt bằng chứng phiên bản và thời hạn thu hồi có thể đo bằng cách tải lại URL cũ. no-store trên DTO chưa giải quyết việc đó.

  • P2 — Campaign hết hạn. Cần chốt nguồn endAt, múi giờ và kết quả ngay tại mốc hết hiệu lực. Fixture nên dùng cùng một tour còn xuất bản, đọc ngay
    trước và đúng mốc hết hạn. Từ mốc đó, tour mất vị trí trong nhóm promotion cùng badge và nội dung riêng của campaign, nhưng vẫn xuất hiện trong
    catalog thường nếu đủ điều kiện. Kiểm cả trang kế tiếp qua cursor và chi tiết mở từ link cũ.

  • P3 — Baseline website. Con số 77/77 trong kế hoạch thuộc working tree đã khảo sát. Khi chọn bản tích hợp, cần ghi nhận cả thay đổi local đi kèm
    SHA và lưu mẫu website có giá, campaign, thứ tự curation để so sau khi nối adapter.

  Có thể bắt đầu ngay: soạn fixture chung và kết quả mong đợi cho ba chuyển trạng thái trên. US-099 có thể dựng ca tương tác bằng dữ liệu giả cho lọc,
  quay lại, deep link, retry và OA giả lập. US-100 có thể viết ca kiểm đầu ra theo danh sách trường cho phép, hai site và đồng hồ giả. Tên route, cấu
  trúc cursor, mapping CMS và cơ chế thu hồi vẫn chờ gói 0.

  Đã đọc bản làm việc của PLAN.md và decision.md bằng Get-Content. git rev-parse --short=8 HEAD trả 0ad5e424. Ba tình huống được kiểm bằng suy luận
  trên tài liệu, chưa có bằng chứng runtime.

  Worked for 41s • 8:32 PM




