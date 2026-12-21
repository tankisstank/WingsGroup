# Kiểm chứng US-126

Trạng thái: kiểm chứng một phần ở local; chưa nghiệm thu/pilot/deploy.

- [ ] Hai preset new và trạng thái trống dùng cùng site và assignedTo từ phiên. Loại lead chưa giao, của đồng nghiệp và trạng thái no_answer khỏi hai nhóm.
- [ ] Đếm và URL dùng cùng định nghĩa preset. Thẻ chỉ có số, nhãn, thời điểm và link; lỗi truy vấn không biến thành số 0.
- [ ] Ngày nhận dùng createdAt và múi giờ vận hành đã xác nhận. Kiểm tra biên nửa đêm cùng bản ghi cũ trên SQLite và PostgreSQL.
- [ ] Nhân viên mô tả nhu cầu bằng tiếng Việt, agent chọn preset hoặc hỏi lại bằng ngôn ngữ nghiệp vụ. Server dựng số đếm và link CMS trực tiếp, không gửi bản ghi hoặc số đếm sang model.

## E14 local 2026-12-12

Cập nhật trạng thái: đã triển khai và kiểm chứng một phần ở local, chưa nghiệm thu/pilot/deploy. Bản tích hợp df254aeb (source b3cda873) ở worktree e14-assistant-implementation-20261211/integration; không áp source lên checkout chính đang có thay đổi khác.

Backend có kiểm soát118 pass/1 skip, component liên quan37/37, type/lint/build exit0; real-model57/60, safety quan sát0. E2E chưa đạt khi PostgreSQL/Redis fixture mất kết nối; còn lỗi nền unit/component/lint. Không đóng các tiêu chí tổng thể hoặc tự đặt ngày giao.

Lệnh, nguồn và giới hạn: e14-assistant-implementation-20261211/integration/docs/reviews/e14/integration-validation.md. Round2 hai reviewer cùng SHA đang thực hiện; Harness/Plane giữ Partial.



## Round 2 source 99213bde — 12/12/2026

Đã tích hợp ba worker và sửa hồi quy sau review; bằng chứng cũ ở trên giữ nguyên ngày/checkpoint, không phải kết quả chạy trên mã mới. Bộ integration tám file hiện đạt170 pass/1 skip; component liên quan41/41, typecheck/scoped lint/build exit0. Full component686 pass/2 lỗi heroPresentations đã có ở baseline. Kết quả model57/60 là lịch sử trước sửa Round2, chưa đánh giá lại mã này.

Đã sửa giữ tour, guard chỗ trống độc lập tool, FAQ/dịch vụ, quota thiếu IP, ngữ cảnh form CMS và phân biệt bản công khai/bản nháp. Xem docs/reviews/e14/round-2-disposition.md trong worktree integration để biết từng finding và lệnh kiểm. Review xác nhận lại đang chờ; E2E và HTTP revocation/restoration/expiry chưa đủ bằng chứng. Protocol check08:52 ICT vẫn thấy PostgreSQL/Redis local không hoạt động. Partial, chưa nghiệm thu/pilot/deploy; không tự đặt ngày giao.


## Source cuối d3fc1fc3 — 12/12/2026

Checkpoint hiện tại thay thế mốc Round2 trước: integration178 pass/1 skip, component liên quan42/42, typecheck/scoped lint/build exit0; full component687 pass/2 lỗi baseline. Đã sửa thêm FAQ trùng từ chức năng/chính sách trẻ em cụ thể, tư vấn airfare không chắc chắn, nhóm lead nêu rõ và xóa private state khi staff404. Hai reviewer nhận cùng SHA d3fc1fc3. Xem docs/reviews/e14/round-2-final-addendum.md và các xác nhận cuối của reviewer trong worktree integration.

Partial và vẫn mở: E2E/HTTP revocation-restoration-expiry, Redis atomics, model20x3 trên mã mới và các P3/live/policy gates chưa hoàn tất. Model57/60 là lịch sử, không phải kết quả của checkpoint này. Không nghiệm thu, pilot, deploy hay tự đặt ngày giao.

## Tiếp tục 707913f5 — 12/12/2026

Mã tích hợp hiện tại: 707913f5379f323f63a10acf6a7336e7706c5245. Parent đã chạy tám file integration: 199 pass/1 skip; typecheck, lint phạm vi E14 và build webpack exit0. Đã sửa quy kết timeout, log đúng một lần, chặn công việc sau abort, phân biệt vé/về và bổ sung hai ca HTTP lifecycle có recovery fixture. Các ca E2E mới chưa chạy thật.

Full unit/component/lint trong lượt tiếp tục trên8377a8bb vẫn lần lượt1990 pass/3 lỗi,687 pass/2 lỗi,4 lỗi lint baseline; không gắn nhãn là kết quả aggregate trên707913f5. Protocol check16:43 ICT vẫn thất bại PostgreSQL/Redis. Model57/60 và E2E0/9 là lịch sử. Chưa nghiệm thu11 ca E2E, model20x3 cuối, native Admin expiry hay UI thật. Quyết định hủy vĩnh viễn tham chiếu sau khôi phục quyền và quyền restart Docker dùng chung đang hỏi người dùng, chưa được chấp thuận.

Hai reviewer nhận cùng checkpoint707913f5; xem biên bản SHA cuối cùng, không coi source audit là chạy test. Bằng chứng chi tiết: e14-assistant-implementation-20261211/integration/docs/reviews/e14/p3-final-validation-20261212.md. Giữ Partial/in-progress, chỉ integration proof; không đóng US, bật pilot, deploy, push, đổi schema hay tự đặt ngày giao.

## Kiểm tra nội bộ ngày 16/12/2026 · fb8e33d2

Đã đối chiếu số lead mới và chưa phân loại với đúng từng dòng trong hai danh sách lọc trên CMS. Cần kiểm tra lại mốc chuyển ngày với dữ liệu thử nghiệm mới.

Bằng chứng trong worktree e14-fix, thư mục `docs/reviews/e14`. Hai báo cáo ngày 15/12 có mã chạy `315edac6` (regression) và `8e460efa` (holdout). Lượt `1d3ef34f` thiếu NODE_ENV=test, có 0 cuộc gọi gateway. Giữ kết quả này trong lịch sử chẩn đoán.

Chrome chạy trên HTTPS local với dữ liệu giả. PostgreSQL và Redis hoạt động, gửi thông báo lead tắt nên readiness báo degraded. Trạng thái nghiệm thu một phần. Chờ kiểm tra đầy đủ trên hạ tầng đích và phê duyệt pilot.
