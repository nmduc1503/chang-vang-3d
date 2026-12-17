# Chạng Vạng

Game đua xe 3D và 15 slide tương tác bằng tiếng Việt.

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

## Sảnh xe và nhiệm vụ

Trong sảnh, kéo chuột hoặc vuốt để xoay xe, cuộn để thu phóng. Chọn màu sơn rồi nhấn **Vào đường đua**. Phím **F** nháy đèn pha hai lần. Mỗi màn yêu cầu đi hết lần lượt 2 / 2,5 / 3 / 3,5 / 4 km trong thời gian quy định và vượt đủ số xe (3, 6, 10, 14 hoặc 19). Chỉ các xe đang lưu thông tính va chạm.

Mô hình Ferrari 458 Italia của vicent091036 từ [ví dụ Three.js](https://threejs.org/examples/webgl_materials_car.html), đã giải nén Draco và thay vật liệu sơn khi chạy. Sảnh 3D và điều khiển góc nhìn nằm trong `src/garage.js`.

### Bản cập nhật đường đua

- Phím **R** hoặc nút có nốt nhạc để đổi bài. Mỗi màn có 8 đến 16 đoạn, mỗi đoạn 250 m. Lộ trình đi qua phố, rừng, cầu, đường hầm và cao ốc.
- `src/fleet.js` bố trí bánh, sơn và đèn cho xe lưu thông. BMW M5 2018 của [Outlaw Games™](https://sketchfab.com/3d-models/2018-bmw-m5-30fa0c4408bc43be8c3a67c51fcc6184) theo [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). Đã chỉnh vật liệu, hướng và trục bánh trong game. Chỉ dùng phi thương mại.
- Nhạc guitar [Hot Roadway (Remake)](https://opengameart.org/content/hot-roadway-remake) do MintoDog sáng tác, CC0, bản cắt 108 giây. Night Shift là nhạc điện tử tạo bằng mã. Ảnh cửa hàng, tán cây và cửa thùng xe do AI tạo cho bản này.

## Góc nhìn và nhân vật

Trong sảnh, chọn **Tay đua** để đổi nhân vật, trang phục, màu tóc, áo và quần. Trên đường đua bấm **C** để chuyển góc, hoặc dùng **1** bám đuôi, **2** buồng lái. Phím **R** đổi giữa bốn bài. Slipstream và Afterglow là nhạc tổng hợp bằng mã. Phần trình chiếu dùng **F** để bật toàn màn hình, phím mũi tên để chuyển trang.

`src/driver.js` đặt khớp xương, căn ghế, điều khiển camera và chuẩn bị hình ảnh trước lúc vào cuộc đua. Hai nhân vật dựa trên Andre và Emma từ Avatar Studio, đã lược bỏ hoạt ảnh và nén bản đồ vật liệu. Bugatti Bolide lấy từ [3D Models](https://github.com/Vivekkk-1/3D-Models). Kiểm tra quyền sử dụng trước khi phát hành.

## Buồng lái

Trong phần Tay đua, kéo ngang để xem nhân vật đứng từ nhiều góc. Khi đua, phím 2 mở buồng lái. Đồng hồ hiển thị tốc độ, số và nitro. Gương giữa dùng một camera phía sau, cập nhật khoảng 12 lần mỗi giây. Gương ngoài vẫn dùng vật liệu phản xạ môi trường.

Mã trong `src/finish.js` điều khiển tay đua, vô lăng, màn hình, gương, vật liệu xe, cụm phanh và hộ lan. Game dùng lại thân xe và bộ xương từ bản 6, xử lý lại các bản đồ vật liệu nhân vật từ bản gốc và thay đổi tư thế bằng khớp xương.

## Bản 8

- Đổi góc bằng webcam bằng cách giữ ngón trỏ, giữa và áp út duỗi thẳng khoảng 0,22 giây, gập ngón cái và ngón út. Trở về một ngón ít nhất 0,18 giây trước lần đổi kế tiếp. Xem slide 11.
- Giữ ga cho lửa cam, nitro cho lửa xanh dài hơn. Phanh được ưu tiên khi có nhiều lệnh cùng lúc.
- Trong cuộc đua chọn **Menu** hoặc nhấn **Esc** để tiếp tục, chơi lại màn hiện tại hoặc thoát về sảnh. Thoát game dừng luồng webcam.
- Phòng thay đồ dùng bốn trang phục của Andre và Emma. Màu áo và quần tùy thuộc vào từng bộ đồ. Kéo ngang để xoay và cuộn để phóng to. Mã nguồn nằm trong `src/wardrobe.js`.
- Phông Exo 2 từ Google Fonts, giấy phép SIL OFL trong `assets/Exo2-OFL.txt`.

## Trình chiếu đa góc

Mở `dist/slides.html` và nhấn **F** để trình chiếu. Dùng ← và → hoặc vuốt ngang để chuyển qua 15 trang. Mỗi trang có một chuỗi góc máy riêng. Khi bật giảm chuyển động trên hệ điều hành, góc tự động đứng ở cảnh đầu tiên.

| Phím | Góc quay |
| --- | --- |
| 0 | Tự động theo nội dung từng trang |
| 1 / 2 | Buồng lái / bám đuôi |
| 3 / 4 | Trái / phải |
| 5 / 6 | Trên cao / sát đường |
| 7 | Đầu xe |
| C | Đổi giữa buồng lái và bám đuôi |

Có thể chọn góc bằng danh sách ở góc dưới bên phải. Chuyển trang sẽ trả về tự động. Các trang 6–11 minh họa cử chỉ bằng bàn tay 3D cùng cảnh xe chạy, không mở webcam thật. Chỉnh chuỗi máy quay trong `src/director.js`.

## Tiếp tục phát triển

Dùng nhánh `main` của [nmduc1503/chang-vang-3d](https://github.com/nmduc1503/chang-vang-3d). Khi đã có bản sao, kiểm tra `git status`, giữ lại thay đổi cục bộ và đồng bộ bằng `git pull --ff-only origin main` trước khi sửa. Chạy `python3 build.py`, thử cả hai trang trong `dist`, rồi commit và đẩy thay đổi lên cùng repo. Không cần tạo dự án mới.
