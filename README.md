# Chạng Vạng

Game đua xe 3D và 8 slide tương tác bằng tiếng Việt.

## Chạy trên máy

Mở thư mục này trong VS Code. Trong Terminal chạy `python3 build.py`, sau đó mở `dist/game.html` hoặc `dist/slides.html` bằng Chrome. Để dùng webcam qua localhost, chạy `python3 -m http.server 8000 --bind 127.0.0.1 --directory dist` và mở [game](http://127.0.0.1:8000/game.html).

Dùng phím mũi tên để lái, tăng ga và phanh. Shift bật nitro, P tạm dừng. Chọn **Lái bằng webcam** để điều khiển bằng tay. Ngón trỏ đổi làn, hai ngón tăng ga, chụm ngón trỏ với ngón cái để phanh, xòe tay để bật nitro.

## Chỉnh sửa

- `src/main.js` chứa vòng lặp và góc máy. `src/scene.js`, `world.js`, `road.js` và `lighting.js` dựng cảnh.
- `src/controls.js` quản lý các màn và nội dung slide. `race.js` và `traffic.js` xử lý điểm, xe và va chạm.
- `src/webcam.js` nhận diện tay. `gestures.js` điều khiển mô hình bàn tay trong slide.
- `src/audio.js` tổng hợp tiếng động cơ. Nhạc nền nằm trong `assets/track.mp3`.

Chạy lại lệnh đóng gói sau khi sửa. Thư mục dist được tạo tự động. Các tệp trong vendor và assets phục vụ chạy ngoại tuyến.

## Nguồn tài nguyên

Three.js r160, MediaPipe Tasks Vision, Barlow Condensed và Be Vietnam Pro. Mô hình xe từ [Aventador Configurator](https://github.com/moizahmad418/aventador-3d-configurator), nhân vật từ [Avatar Studio](https://github.com/memoriesrohit/avatar-studio), bàn tay từ [WebXR](https://github.com/immersive-web/webxr-input-profiles), ảnh môi trường và mặt đường từ [Poly Haven](https://polyhaven.com/). Thông báo giấy phép nhân vật và bàn tay nằm cuối mẫu HTML. Chưa xác minh quyền phân phối lại công khai mô hình xe.
