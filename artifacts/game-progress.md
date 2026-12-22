# Chạng Vạng V2

Giữ nguyên bản ngày 16/12 và bản trước trong thư mục chang-vang-3d. Mọi sửa đổi nằm ở chang-vang-v2. Không cần cài thêm công cụ. Dùng các tài nguyên cũ trong assets và vendor. Không có tác vụ tạo tài nguyên từ xa.

## Phần đã làm

- Cảm giác lái và va chạm ở src/race.js, src/dynamics.js, src/motion.js. Giữ hai vị trí camera quen thuộc, thêm chuyển tải trọng, phản lực, đèn và phản hồi trên HUD.
- Giao thông ở src/traffic.js và src/fleet.js. Dùng đội hình theo chặng, tốc độ riêng, lựa khoảng trống trước khi đổi làn và giảm độ phức tạp của xe ở xa.
- Mặt đường, độ sâu cảnh và ánh sáng ở src/road.js, src/world.js, src/lighting.js. Âm thanh động cơ, gió và hướng xe ở src/audio.js.
- Nạp trước vật liệu và mô hình ở src/driver.js. Hồ sơ tay đua và trang phục ở src/wardrobe.js. Điều chỉnh tỷ lệ điểm ảnh ở src/main.js.
- [Kịch bản](../COT-TRUYEN.md) gắn với src/story.js. Bố cục và chuyển xe trong 15 trang ở src/director.js, src/presentation.js, src/controls.js và src/stage.css.

## Kiểm chứng

Xem [báo cáo](final-evidence.md) và thư mục logs. Các bài thử có thể chạy lại từ tests. Muốn đo đổi góc riêng, chạy MEASURE=1 HD=1 node tests/switch.cjs với playwright-core sẵn có trong đường dẫn Node. Cần màn hình tần số cao và webcam thật để xác nhận phần còn lại. Ưu tiên kiểm tra lại độ trễ đột biến khi máy chịu tải cao.
