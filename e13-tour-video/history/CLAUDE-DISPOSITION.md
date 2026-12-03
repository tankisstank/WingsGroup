# Xử lý review Claude — YouTube tour video

Ngày 09/11/2026 ICT. [Context](../REPORT.md) · [Kiến trúc đã sửa](../ARCHITECTURE.md) · [Review độc lập nguyên bản](CLAUDE-REVIEW.md).

## 1. Yêu cầu và bằng chứng thực hiện

Người dùng chốt YouTube storage/playback, yêu cầu cập nhật kiến trúc và dùng herdr mở `claude --dangerously-skip-permissions` với đầy đủ context để review độc lập. Không yêu cầu triển khai hoặc upload thực tế.

Đã dùng skill herdr, kiểm HERDR_ENV=1, tạo workspace riêng **YouTube tour - Claude review**, workspace `w2Q`, pane `w2Q:p1`, cwd `E:\repo\WingsTravel`. Không can thiệp pane của công việc khác.

Lệnh khởi chạy thực tế qua `herdr pane run 'w2Q:p1' $claudeLaunch`, với nội dung:

```text
claude --dangerously-skip-permissions "Read E:/repo/WingsTravel/tour-video-feasibility-20261109/CLAUDE-REVIEW-BRIEF.md in full and perform the independent review exactly as specified. Read all current design documents named there before judging. Write only the owned CLAUDE-REVIEW.md output. No implementation or external account mutations. Print CLAUDE_REVIEW_DONE when complete."
```

[Brief đầy đủ](../CLAUDE-REVIEW-BRIEF.md) gồm lịch sử yêu cầu, ràng buộc tour/departure, quyết định YouTube, đường dẫn tuyệt đối các thiết kế/source, nguồn chính thức và yêu cầu phản biện P1/P2/P3. Pane xác nhận Claude Code v2.1.319 / Opus 5.5, bypass permissions on.

`herdr agent wait 'w2Q:p1' --until done --until idle --until blocked --timeout 60000` trả `agent_status: done`, session `e6e2b787-8550-432f-9dbf-d2d8190f74ad`. File CLAUDE-REVIEW.md đã được đọc đầy đủ; pane read xác nhận cùng kết luận và trở lại prompt. Giữ pane mở để người dùng xem.

CLI đang cài không hỗ trợ `herdr wait agent-status` như hướng dẫn skill; lệnh đó exit 1. Đã chuyển sang `herdr agent wait` được CLI hỗ trợ, hoàn tất bình thường. Hook CodeGraph ban đầu timeout nhưng reviewer tiếp tục đọc source và hoàn tất; không sửa cấu hình hook.

## 2. Findings và cách xử lý

Các sửa dưới đây do parent thực hiện **sau** review; Claude chưa review lại. “Đã sửa” chỉ ở mức thiết kế, không phải bằng chứng implementation chạy đúng.

| Finding | Xử lý trong bản hiện hành |
|---|---|
| P1-1: base video lệch featured variant của trang | ARCH §3, WORKER §6, REPORT §7 xác định page-effective content theo resolver rồi merge. Status/displayPriority và add/delete variant cũng invalidate. Output phải khớp effective identity/hash/quyền, khác thì fallback. Parent đọc trực tiếp queries.ts:470–478 để xác nhận rule. |
| P1-2: variant không có drafts, đổi published ngoài publish tour | ARCH §5 và WORKER §3/6 yêu cầu snapshot/eligibility trong mọi transaction đổi effective content, cả draft/published bị ảnh hưởng; copy dữ liệu variant, không viện dẫn revision không tồn tại. Chuyển tourProduct xử lý cả tour cũ/mới; Media/brand/template cùng nguyên tắc. CodeGraph trả source DepartureVariants hiện hành không có versions. |
| P2-1: serving guard chưa cụ thể | ARCH §3 lưu effectiveSourceHash, canonicalizerVersion, dependency versions, selectedVariantId/stale; worker mapping sang manifestHash. Web chỉ kiểm cột đã lưu/quyền, không AI/geocode/đọc bytes ảnh mỗi request. Parity canonicalizer là gate implementation. |
| P2-2: videos.update mất field status | DELIVERY §2 read-modify-write các field writable, giữ embeddable và kiểm lại; không copy read-only fields. §6 ghi quota update 50 units. |
| P2-3: OAuth rộng trên kênh | DELIVERY §4 nêu rõ ownership chỉ là ràng buộc phần mềm; khuyến nghị kênh riêng, channel/scope vẫn cần owner cấu hình. |
| P2-4: hai state machine | ARCH §4 là chuẩn; WORKER tham chiếu chuẩn và sửa sơ đồ upload private YouTube. |
| P2-5: thay template upload cả catalog | ARCH §5, WORKER §6, DELIVERY §6 có backlog/rollout/trần upload; chỉ mỹ thuật có thể giữ output cũ khi compatibility policy rõ. Không auto-delete remote. |
| P2-6: draft upload phức tạp | Đề xuất pilot nhất quán: draft chỉ staging có xác thực, published mới upload; cần chốt trước implementation. Không share remote ID draft/published. Đây chưa phải quyết định thêm của người dùng. |
| P2-7: license và policy kênh | DELIVERY §7 chặn upload nếu asset rights chưa clear; yêu cầu chốt madeForKids/synthetic flags theo nội dung, không tự đoán. |
| P2-8: runner lead vẫn claim video | WORKER §5 bổ sung access hiện không theo queue; A phải chứng minh handler/runtime isolation và rollback enqueue. B là khuyến nghị reviewer; A/B chưa chốt, không tự thêm collection. |
| P3: locale, cache, unknown upload, autosave, lịch sử | Xác minh phạm vi _status khi mở locale; revalidate wrapper Pages; hỏi resumable session trước unknown; hash Media versions rẻ/no-op không ghi desired; thêm banner CONSULTATION lịch sử. Không thêm cơ chế tìm video theo marker khi chưa cần. |

## 3. Phần còn mở và giới hạn

Trước implementation: chốt A/B và draft staging-only; chứng minh transaction/rollback, serving parity, biến thể đổi ngoài publish, runner lead isolation, watchdog không render chồng lấn. Trước activation: kênh/OAuth, visibility, quyền reconcile, asset licenses, rollout/quota/retention và benchmark máy render.

Không chạy app/DB/Remotion/upload hoặc đổi visibility. Không sửa code, schema, story, Harness/Plane, không push/deploy. Nghiên cứu này không đóng story hay phê duyệt production. Kết luận Claude là đủ để lập kế hoạch sau sửa hai P1; các sửa chưa có vòng independent sign-off mới.

## 4. Kiểm tra sau sửa

Đã chạy PowerShell inline: đọc UTF-8 chín file theo danh sách, resolve Markdown local links bằng GetFullPath/Test-Path, assert quyết định YouTube/P1 fixes/state machine/status update, rồi `git status --short -- tour-video-feasibility-20261109`. Exit **0**, kết quả thật:

```json
{
  "CheckedAt": "2026-11-09T13:13:11.7189831+07:00",
  "Documents": 9,
  "LocalLinks": 38,
  "Encoding": "PASS",
  "DesignAssertions": "PASS",
  "Result": "PASS"
}
```

Git báo thư mục nghiên cứu untracked; chưa commit/push. Ba tài liệu thiết kế ARCHITECTURE/WORKER/DELIVERY lần lượt 11.994/15.265/11.580 bytes, mỗi lần ghi chỉ một file và dưới giới hạn lệnh. Link checker/assert chỉ chứng minh liên kết/encoding và sự hiện diện của quy tắc; không thay thế source review, independent review hoặc nghiệm thu runtime. Biên bản Claude nguyên bản được giữ lại, không viết lại kết luận để tạo sign-off.
