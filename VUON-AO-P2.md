# AgriAcademy · Vườn ảo cà chua P0–P2

Bản nguồn main tại 7a093963dafbc13f81e276e1fc031eff36b86794. Bản sửa chưa triển khai lên GitHub.

## Dùng bản cập nhật

Giải nén bản gọn vào thư mục gốc dự án cùng cấp với index.html, giữ cấu trúc thư mục. Nếu đã sửa mã sau phiên bản trên, so sánh các tệp trùng tên trước khi ghi đè. Bản đầy đủ đã có mọi thay đổi. Không cần cài thư viện mới. Giữ nguyên các tệp khác trên nhánh hiện hành.

Chạy thử bản tĩnh từ thư mục gốc bằng lệnh sau nếu đã có Python 3.

    python -m http.server 8000 --bind 127.0.0.1

Mở [trang demo](http://127.0.0.1:8000/index.html?demo=1), đăng nhập tài khoản sinh viên rồi chọn Vườn ảo cà chua. Bản máy chủ dùng quy trình trong README.md. Chơi trên localhost tạo vùng lưu khác GitHub Pages.

## Nội dung

- P0. Chấp nhận tăng trưởng thập phân với khóa v1 cũ, cảnh báo nếu không lưu được, phân biệt quả đậu và quả thu. Không khen cây chết khỏe hoặc suy ra an toàn thực phẩm. Phát hiện sớm chỉ áp dụng cho mức 15–25. Không phục hồi được dữ liệu đã bị ghi đè.
- P1. Tưới 5 hoặc 15 lít theo đặc tính đất, mua nước trong kho theo dung tích thực nhận. Vệ sinh vườn và xử lý sâu là hai thao tác riêng. Điều chỉnh tác hại tích lũy, tăng trưởng khi điều kiện thuận lợi, dự báo ẩm và số ngày dự trữ dinh dưỡng khi kiểm tra đất. Ngày giai đoạn là mốc dự kiến. Một luống 10 m² và 70 ngày rút gọn là giả định thiết kế. Dinh dưỡng vẫn là chỉ số tổng hợp, không mô phỏng nồng độ từng khoáng chất. Hiệu suất và chi phí là quy ước trò chơi, chưa được kiểm chứng ngoài đồng.
- P2. Mẫu lá và dấu hiệu thay đổi theo tình trạng luống, giữ ảnh động gốc. Mỗi giai đoạn có một bài thực hành ngắn ngay dưới cây. Có thể luyện lại, không trừ vật tư hay làm tăng sản lượng. Đi nhanh dừng nếu có rủi ro, đổi giai đoạn, sự kiện, có thể hái hoặc đến ngày cuối. Nếu đã có cảnh báo, xử lý hoặc dùng nút qua từng ngày.
- Phạm vi không bao gồm P3–P4 như chọn giống và mùa vụ, thu nhiều đợt, hệ thống thành tựu mới hoặc liên kết bài giảng.

## Kiểm thử

Từ thư mục gốc chạy lệnh sau bằng Node.js.

    node scripts/test-tomato.cjs

100 vụ định trước, 25 hạt giống ngẫu nhiên trên mỗi loại đất, gồm 20 lượt có chăm sóc và 5 lượt bỏ chăm sóc cho từng loại. Chạy lại dữ liệu lưu ở mỗi ngày, kiểm tra tiền, trạng thái, báo cáo và các tình huống riêng. Chính sách tự động chỉ dùng để kiểm thử hồi quy.

| Đất | Thu hoạch | Cây chết | Có lãi |
|---|---:|---:|---:|
| Phù sa | 20 | 5 | 17 |
| Cát | 20 | 5 | 10 |
| Sét | 20 | 5 | 16 |
| Cải tạo | 20 | 5 | 15 |

Thử Chromium cục bộ với dữ liệu demo, gồm gieo, tưới nhẹ, đi nhanh, tải lại, mở bài thực hành, thu hoạch và xem lịch sử. Dùng trạng thái mẫu cho sáu giai đoạn và quả chín 88% để thử trực tiếp từng màn. Kiểm tra chiều rộng trang ở 320, 390, 768, 1366 px. Chưa thử trên điện thoại vật lý, máy chủ xác thực thật hoặc GitHub Pages đã triển khai.
