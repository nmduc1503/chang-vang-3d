# Chạng Vạng V2 · Kết quả kiểm thử

[Chơi game](../dist/game.html) · [Trình chiếu](../dist/slides.html) · [Cốt truyện](../COT-TRUYEN.md)

Máy thử dùng Apple M2, Chrome chạy tự động với WebGL qua ANGLE Metal. Hai tệp HTML được tạo bằng Python từ mã nguồn và tài nguyên cục bộ. Bản game khoảng 97 MB, bản slide khoảng 63 MB. Trong lần đo Full HD, game báo sẵn sàng sau 2,98 giây. Thời gian này tùy máy và bộ nhớ đệm.

## Năm chặng

Mỗi chặng được lái tự động từ vạch xuất phát bằng lệnh ga và chuyển hướng. Hai cột thời gian dùng bước vật lý cố định, có tính phạt va chạm. Cả 10 lượt đều hoàn thành. Cột FPS lấy từ bài đo hiển thị riêng ở 1920 × 1080, tỷ lệ điểm ảnh 1, mỗi màn 180 khoảng thời gian giữa các khung sau 0,65 giây đầu. P95 là khoảng thời gian mà 95% các khung không vượt quá.

| Chặng và ảnh | Mục tiêu | Vượt ở 60 Hz | Thời gian 60 Hz | Thời gian 120 Hz | FPS | P95 |
|---|---:|---:|---:|---:|---:|---:|
| [Cầu vượt biển](hdbridge.jpg) | 18 | 34 | 40,3 s | 40,3 s | 60 | 16,7 ms |
| [Phố cổ](hdoldtown.jpg) | 29 | 47 | 60,5 s | 60,5 s | 60 | 16,7 ms |
| [Đèo xanh](hdhill.jpg) | 40 | 61 | 76,3 s | 82,6 s | 60 | 16,8 ms |
| [Đại lộ kính](hdcity.jpg) | 51 | 76 | 77,3 s | 76,7 s | 60 | 16,7 ms |
| [Hầm xuyên núi](hdtunnel.jpg) | 72 | 100 | 102,3 s | 102,4 s | 60 | 16,8 ms |

Các ảnh minh họa dùng vị trí và tốc độ đặt trước để dễ đối chiếu cảnh. Bài đo FPS chạy trước bước chụp ảnh. Trình duyệt thử nghiệm cung cấp khoảng 60 khung mỗi giây. Chưa xác nhận được 120 FPS trên màn hình tần số cao.

[Nhật ký vật lý](logs/final-probe.log) · [Đo Full HD](logs/final-visual.log) · [Điều khiển, thắng và thua](logs/final-smoke.log)

## Chạy liên tục

Chặng 5 ở 1280 × 720 chạy theo nhịp trình duyệt từ đầu đến cuối. Xe về đích sau 4 km với 100 lượt vượt, 13 va chạm, thời gian tính phạt 102,36 giây và 12.120 điểm. Trung bình 60 FPS trên 5.353 khung hình, P95 đạt 16,7 ms. [Ảnh đích](longfinish.jpg) · [Nhật ký](logs/final-long.log)

## Xe, tay đua và camera

- Đo riêng ở Full HD, tắt chụp ảnh, đã xác nhận 10 lần đổi góc đúng trạng thái. Khung dài nhất khi chọn tay đua và xe là 16,8 ms. Bắt đầu đua có một khung 33,4 ms. Trong khi đổi góc, P95 là 16,8 ms và có hai khoảng khựng 66,7 và 133,3 ms ở buồng lái. Không có lỗi WebGL. [Nhật ký](logs/isolated.log)

- [Gara](hdgarage.jpg), [chọn nhân vật](pilot.jpg), [xem cận mặt](zoom.jpg) và [buồng lái](hddash.jpg). Sáu hồ sơ sử dụng hai mô hình cơ sở, có bảy lựa chọn trang phục.
- Lượt thử 1280 × 720 có chụp ảnh và trùng thời gian với bài thử khác lúc khởi động. P95 khoảng 16,8 ms ở cả ba nhóm. Khoảng dài nhất khi chọn tay đua là 16,8 ms, đổi xe 83,3 ms, chuyển góc 2.183,2 ms. Chưa xác định được nguyên nhân của lần khựng dài. [Nhật ký](logs/final-switch.log)
- Kiểm tra cả ba xe, ga, phanh, nitro, hai góc nhìn, bật tắt âm thanh, cảm ứng dọc 390 × 844 và ngang 844 × 390. Không có lỗi JavaScript hoặc yêu cầu mạng trong bài kiểm tra này. Công cụ kiểm tra xác nhận đủ 8 tệp bằng chứng. [Nhật ký](logs/final-visual-check.log) · [Danh mục](evidence.json)

## Trình chiếu

Đã mở đủ 15 trang và thử toàn màn hình. Cảnh gara lần lượt hiển thị Aventador, Bolide và 458 Spider. Phần minh họa cử chỉ dùng bàn tay 3D. Chưa thử nhận diện bằng webcam thật hoặc điện thoại thật.

[Trang luật đua](slide3.jpg) · [Hướng dẫn bằng tay](slide6.jpg) · [Năm chặng](slide14.jpg) · [Kết](slide15.jpg) · [Kiểm tra xe trên từng trang](logs/v2-deck.log)
