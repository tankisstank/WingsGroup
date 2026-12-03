# E13 — Tự động tạo và hiển thị video hành trình tour

Tiếp nhận ngày 09/11/2026. Ngày 30/11/2026 đã chạy thử luồng Payload → PostgreSQL → worker Windows → MP4 và CLI preview cục bộ. Tour Hàn Quốc giữ trạng thái chờ biên tập theo quyết định của người vận hành. Chưa cam kết lịch staging hoặc chọn kênh YouTube. Chủ sở hữu c0508g. Thuộc nền tảng lõi WingsGroup, thí điểm WingsGo tiếng Việt.

[Biên bản kiểm chứng cục bộ](../../../../e13-tour-video/LOCAL-ACCEPTANCE.md)

Biên tập viên cập nhật nội dung chương trình tour. Worker lấy snapshot đúng phiên bản, xác định địa điểm và phương tiện từ từng chặng, render tuần tự bằng Remotion và chỉ gắn video đã sẵn sàng vào đúng trang tour. Thay đổi giá, tồn chỗ hoặc ngày khởi hành không tạo job mới.

## User stories

- [US-111 — Chốt kiến trúc tạo video hành trình tour](US-111-architecture/overview.md)
- [US-112 — Lưu job khi chương trình tour thay đổi](US-112-queue/overview.md)
- [US-113 — Chuẩn hóa các chặng tour thành đầu vào video](US-113-manifest/overview.md)
- [US-114 — Dựng video bằng Remotion và phục hồi job gián đoạn](US-114-render/overview.md)
- [US-115 — Tải video lên YouTube và kiểm soát phát hành](US-115-delivery/overview.md)
- [US-116 — Vận hành worker video qua giao diện terminal](US-116-terminal/overview.md)
- [US-117 — Hiển thị video đúng phiên bản trên trang tour](US-117-playback/overview.md)
- [US-118 — Kiểm chứng pipeline trước khi kích hoạt video tour](US-118-activation/overview.md)

Thứ tự triển khai dự kiến 111 → 112 → 113 → 114 → 115 → 117. Xây phần điều khiển tối thiểu của US-116 cùng worker, sau đó hoàn thiện terminal. US-118 kiểm chứng toàn luồng trước kích hoạt.

## Nguồn quyết định

Kế hoạch sau review Claude trong phiên WingsTravel ngày 09/11/2026, ID 01a1bed1-810c-7f83-b609-c9466c2f23d0. Các mã E11 và US-096–103 trong phiên là mã dự kiến. Khi đăng ký đã đối chiếu Harness và Plane để cấp mã mới.
