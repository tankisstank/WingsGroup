# E12: Chuẩn hóa trải nghiệm tải nội dung đa site

## Status

Kế hoạch — mới ghi nhận yêu cầu, chưa triển khai hoặc nghiệm thu.

## Objective

Chuẩn hóa trạng thái chờ tải trên frontend public WingsGroup bằng Next.js
native và skeleton local theo kiểu shadcn, giữ nguyên kiến trúc Payload-first,
site-aware và đa ngôn ngữ. Không dùng Boneyard hoặc công cụ capture layout.

## Tracking

- Project: Nền tảng lõi WingsGroup (`core`); Epic: `E12`.
- Owner: `c0508g`; chưa chỉ định reviewer.
- Module kỹ thuật: `Theme & Branding`; không chủ động tạo Module trùng tên
  Epic khi gói Plane hỗ trợ Epic native.
- Ngày tạo/checkpoint: `2026-11-16`; chưa có lịch triển khai/hạn giao được duyệt.
- Start/target tracking cùng `2026-11-16` chỉ là checkpoint tạo hồ sơ,
  không phải deadline hoặc bằng chứng công việc đã bắt đầu.

## Scope

- Story đầu tiên: [US-108](US-108-native-loading-local-skeleton/overview.md).
- Dùng `loading.tsx` / React `Suspense` đúng ranh giới dữ liệu cần chờ.
- Skeleton là component local, phối hợp layout và token của site;
  không cài cả bộ UI hoặc thêm thư viện skeleton chỉ để tạo placeholder.
- Chốt danh sách site, route và section đầu tiên khi nhận thiết kế;
  không hiểu Epic dùng chung là quyền thay toàn bộ site cùng lúc.
- Kiểm chứng loading/content/error/empty, responsive, accessibility,
  hydration và performance trên phạm vi được duyệt trước khi mở rộng.

## Design Ownership and Entry Gate

Người dùng tự thực hiện và cung cấp thiết kế skeleton riêng. Agent không tự
thiết kế, chọn bố cục, màu, kích thước hoặc motion thay người dùng. Khi chuẩn bị
implementation, yêu cầu bộ thiết kế gồm route/section áp dụng, desktop/mobile,
token/màu/kích thước và hành vi animation/reduced motion; làm rõ các thiếu sót
trước khi tích hợp giao diện. Thiếu thiết kế không được đánh dấu hoàn tất.

## Non-Goals

Không thiết kế skeleton trong nhiệm vụ hiện tại, không code app, đổi schema
Payload, quyền truy cập, cache policy, hạ tầng hoặc thêm editor skeleton trong
CMS. Không publish, deploy, push hoặc coi hồ sơ này là chấp thuận phát hành.

## Exit Criteria

US-108 đạt acceptance criteria với thiết kế được cung cấp, proof mới và
release review theo quy tắc repo. Hiện proof toàn bộ là `0/0/0/0`.

## Plane Plan Limitation — 2026-11-16

Trong lần import, Plane trả HTTP 402 `Payment required` cho cả
`work-item-types` và `epics`. Công cụ chuẩn của repo dùng Module fallback
`epic-module:E12` để nhóm US-108; đây không phải Epic native và không phải
parent work item. E12 trong repo/manifest vẫn là Epic nguồn. Chưa nâng gói
hoặc thay cấu hình tài khoản; cần gói hỗ trợ Epic để chuyển sang quan hệ
Epic → US native sau này. Không đánh dấu nhiệm vụ triển khai hoàn tất.
