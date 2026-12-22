# Chạng Vạng · Xưởng 05

[Chơi trực tuyến](https://chang-vang-xuong-05-dua-xe.tenderredwood2048.chatgpt.site/) · [Xem 15 slide](https://chang-vang-xuong-05-dua-xe.tenderredwood2048.chatgpt.site/slides.html)

Bản trực tuyến mở đến 9 giờ ngày 21/01/2027 theo giờ Việt Nam. Để chạy trên máy, tải mã nguồn, chạy `python3 build.py` tại thư mục gốc rồi mở `dist/game.html` hoặc `dist/slides.html` trong Chrome. Hai tệp đều chứa tài nguyên để chạy ngoại tuyến. Chờ xe và đường đua nạp xong trước khi chọn nhân vật. Nhấn Esc để bỏ qua phim.

![Qua cầu lúc chạng vạng](anh-hud.jpg)

## Lái xe

Khi đua, ba nút đổi góc, nháy đèn và menu đã được ẩn. Dùng P hoặc Esc để tạm dừng. Dùng C để đổi góc, 1 để nhìn từ sau xe và 2 để vào buồng lái. Dùng F để nháy đèn trong cuộc đua. Trong slide, F bật toàn màn hình và các phím mũi tên chuyển trang. Trang gara luân phiên ba xe mỗi bốn giây khi không bật chế độ giảm chuyển động.

[Đường đua và câu chuyện](COT-TRUYEN.md) · [Kết quả kiểm thử](artifacts/final-evidence.md)

Tùy chỉnh độ nhạy lái, góc nhìn, độ cao camera và giảm chuyển động trước khi đua. Sáu tay đua dùng chung hai mô hình cơ sở. Trong phòng thay đồ có bảy kiểu trang phục và chế độ xem cận mặt.

## Hình ảnh

Trò chơi theo nhịp làm mới của trình duyệt. Độ phân giải thay đổi theo thời gian vẽ khung hình, với tỷ lệ điểm ảnh từ 0,8 đến 1,5. Màn hình 120 Hz cần vẽ xong mỗi khung trong khoảng 8,33 ms để đạt 120 FPS.

## Chạy trên máy

Mở thư mục này trong VS Code. Trong Terminal chạy `python3 build.py`, sau đó mở `dist/game.html` hoặc `dist/slides.html` bằng Chrome. Để dùng webcam qua localhost, chạy `python3 -m http.server 8000 --bind 127.0.0.1 --directory dist` và mở [game](http://127.0.0.1:8000/game.html).

Dùng phím mũi tên để lái, tăng ga và phanh. Shift bật nitro, P tạm dừng. Chọn **Lái bằng webcam** để điều khiển bằng tay. Ngón trỏ đổi làn, hai ngón tăng ga, chụm ngón trỏ với ngón cái để phanh, xòe tay để bật nitro.

## Chỉnh sửa

- `src/main.js` chứa vòng lặp và góc máy. `src/scene.js`, `world.js`, `road.js` và `lighting.js` dựng cảnh.
- `src/controls.js` quản lý các màn và nội dung slide. `race.js` và `traffic.js` xử lý điểm, xe và va chạm.
- `src/webcam.js` nhận diện tay. `gestures.js` điều khiển mô hình bàn tay trong slide.
- `src/audio.js` tổng hợp tiếng động cơ. Nhạc nền nằm trong `assets/track.mp3`.

- `src/instruments.js` và `src/instruments.css` điều khiển HUD, cảnh báo, tùy chỉnh và hiệu ứng va chạm. `src/traffic.js` quy định đội hình. `src/fleet.js` giảm chi tiết xe ở xa, giữ hộp va chạm độc lập với hình ảnh.

Chạy lại lệnh đóng gói sau khi sửa. Thư mục dist được tạo tự động. Các tệp trong vendor và assets phục vụ chạy ngoại tuyến.

## Nguồn tài nguyên

Three.js r160, MediaPipe Tasks Vision, Barlow Condensed và Be Vietnam Pro. Mô hình xe từ [Aventador Configurator](https://github.com/moizahmad418/aventador-3d-configurator), nhân vật từ [Avatar Studio](https://github.com/memoriesrohit/avatar-studio), bàn tay từ [WebXR](https://github.com/immersive-web/webxr-input-profiles), ảnh môi trường và mặt đường từ [Poly Haven](https://polyhaven.com/). Thông báo giấy phép nhân vật và bàn tay nằm cuối mẫu HTML. Chưa xác minh quyền phân phối lại công khai mô hình xe.

## Kiểm thử

Sau khi build, chạy từng tệp trong tests bằng Node với playwright-core có sẵn. Dùng biến môi trường HD=1 với visual.cjs để thử cửa sổ 1920 × 1080. probe.cjs kiểm tra logic với hai bước thời gian. long.cjs lái bằng các lệnh tăng ga và đổi hướng theo từng khung hình trên chặng 5. switch.cjs đo khoảng cách giữa các khung hình khi đổi nhân vật, trang phục, xe và camera.
