# WingsGroup workspace

Workspace nay da duoc tach theo vai tro va chot `Markdown` la `single source of truth` cho du an `WingsGroup`.

## Trạng thái triển khai — 31/10/2026

- Ứng dụng đang vận hành trong `app/`: Next.js + Payload, kiến trúc Payload-first, nhiều site dùng chung nền tảng.
- Production Oracle ARM64: `release-us093-8efdbbf`; rollback: `release-us093-8fc1217`.
- Kiểm tra lại lúc 10:35 ICT: readiness `ready`, PostgreSQL/Redis `up`, lead delivery `configured`, container restart 0.
- US-093 đã bàn giao production; nghiệm thu của stakeholder chưa được ghi nhận. Bằng chứng test/browser và giới hạn nằm trong [biên bản phát hành](deploy/oracle/release-us093-8efdbbf-20261031/release.md) và [validation US-093](docs/stories/epics/E07-tour-product-platform/US-093-wingsgo-departure-schedule-v2/validation.md).
- Đọc [bản đồ tài liệu](docs/README.md), [Harness](docs/HARNESS.md), [kiến trúc](docs/ARCHITECTURE.md) và [runbook Oracle](docs/runbooks/oracle-vps-arm64-deployment.md) trước khi thay đổi.
- Trên Windows, dùng `./scripts/harness.ps1 query matrix` để xem proof hiện tại và `query backlog` để xem việc còn mở. Plane là lớp theo dõi khách hàng, được đồng bộ từ repo/Harness.

## Cau truc

- `source/notes/`: ghi chu hop, memo, follow-up, kanban va ghi chu van hanh.
- `source/strategy/`: tai lieu chien luoc va roadmap lam nguon chinh de chinh sua noi dung.
- `source/pricing/`: estimate va bao gia dang Markdown lam nguon.
- `assets/visuals/`: SVG dung chung cho tai lieu nguon va ban publish.
- `publish/html/`: ban HTML de gui doi tac hoac review nhanh.
- `publish/pdf/`: ban PDF xuat cuoi.
- `publish/vercel/`: ban static site tu phuc vu deploy Vercel, giu rieng de tranh anh huong toi source.
- `artifacts/tmp/`: anh render, preview va file tam trong qua trinh canh chinh.
- `app/`: source ứng dụng, package scripts và bộ test.
- `docs/`: hợp đồng sản phẩm, story, quyết định, runbook và mapping Plane.
- `deploy/oracle/`: công cụ đóng gói ARM64 và bằng chứng phát hành.

## Nguyen tac lam viec

- Chinh noi dung o `source/` truoc.
- Chi cap nhat `publish/` sau khi noi dung trong `source/` da duoc chot.
- `assets/visuals/` la noi duy nhat chua SVG dung chung cho bo tai lieu.
- `artifacts/tmp/` chi la file tam, co the don dep dinh ky.

## Ghi chu

- Ten du an chinh thuc cua repo nay la `WingsGroup`.
- `publish/vercel/` hien dang la ban deploy tuong doi doc lap va van giu ban copy rieng cua `visuals/` de khong lam gay ban deploy cu.
- Neu muon chuan hoa tiep, buoc tiep theo hop ly la tao script xuat `source -> publish` de tranh sua tay nhieu noi.
