**Hai P2 ở `c05fc680` đã được sửa trong `d24d782a`. Không tái hiện P1/P2/P3 trong phạm vi AC6.4 đã rà soát.**

Kiểm tra độc lập bằng `node` + jsdom trên component thật đạt **3/3**, exit `0`:

- **IO báo ratio `1`, hero cao `0`** — không lên lịch idle, không gắn `<source>`. Khi hero có lại diện tích, `ResizeObserver` kích hoạt quan sát lại và nguồn chỉ được gắn sau idle.
- **Trình duyệt thiếu IO** — khi hero dịch khỏi viewport trước idle mà không có sự kiện scroll/resize, callback idle đo lại vị trí và không gắn `<source>`.
- **`play()` bị từ chối sau `loadeddata`** — poster giữ `opacity-100`, video có `opacity-0`, trạng thái là `paused`.

**Giới hạn kiểm chứng:** Đã chạy Vitest với `vitest.component.config.mts` và `responsiveHeroVideo.component.spec.tsx`, nhưng Vite gặp `spawn EPERM` trước khi chạy test nào. Spec trong repo có hai ca hồi quy về diện tích và idle. Riêng test từ chối `play()` chỉ kiểm tra poster ngay sau render, chưa đợi promise hay phát `loadeddata`. Kết quả 3/3 ở trên là phép kiểm độc lập, chưa phải kết quả suite hoặc trình duyệt thật.