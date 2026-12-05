# AgriAcademy — Hệ thống hỗ trợ giảng dạy và học tập môn Nông nghiệp

> Đồ án môn học CSE122 — Nhóm BTL-31
> Kho mã nguồn: https://github.com/vietbachtran159/cse122-agriacademy-team31 (nhánh `main` ổn định, `dev` tích hợp)
> Minh chứng màn hình: [docs/screen-list.md](docs/screen-list.md)
> Frontend: HTML5 + CSS3 + JavaScript thuần · Backend: Node.js + SQLite (máy chủ xác thực trung tâm)

---

## 1. Giới thiệu

AgriAcademy là website hỗ trợ dạy và học môn Nông nghiệp. Ứng dụng có **hệ thống tài khoản tập trung**: người dùng đăng ký / đăng nhập qua máy chủ trung tâm, mật khẩu được băm và lưu trong cơ sở dữ liệu SQLite, phiên đăng nhập do máy chủ cấp bằng JWT đặt trong cookie HttpOnly. Không có tài khoản giả lập và không lưu tài khoản trong trình duyệt.

| Vai trò | Mô tả | Trang vào mặc định |
| --- | --- | --- |
| **Khách** (chưa đăng nhập) | Xem giới thiệu khóa học, thư viện cây trồng, hướng dẫn mùa vụ | `index.html` |
| **Sinh viên** | Học bài giảng, lịch mùa vụ, nhật ký cây trồng, chẩn đoán sâu bệnh, bài tập tình huống | `pages/student-dashboard.html` |
| **Giảng viên** | Quản lý bài giảng, cây trồng, bài tập, chấm bài | `pages/teacher-dashboard.html` |
| **Quản trị viên** | Quản lý người dùng, duyệt thư viện sâu bệnh, theo dõi hệ thống | `pages/admin-dashboard.html` |

Đăng ký tự do luôn tạo tài khoản **Sinh viên**; quản trị viên có thể tạo tài khoản với bất kỳ vai trò nào kèm mật khẩu tạm.

> Bốn phương thức truyền đạt kiến thức cốt lõi:
> 1. **Lịch mùa vụ tương tác** — chọn cây trồng, kéo–thả giai đoạn canh tác trên lịch 12 tháng.
> 2. **Nhật ký cây trồng** — sinh viên ghi lại hoạt động chăm sóc theo từng ngày.
> 3. **Chẩn đoán sâu bệnh** — chọn cây + triệu chứng, hệ thống đối chiếu và đề xuất hướng xử lý.
> 4. **Bài tập có lời giải** — bài tập tình huống nhiều bước, chấm điểm tự động kèm giải thích.

---

## 2. Kiến trúc

```
Trình duyệt ──(fetch /api/*, cookie HttpOnly)──► Node.js HTTP server
                                                    ├─ Xác thực: scrypt + JWT HS256, phiên lưu SQLite
                                                    ├─ Người dùng: SQLite (server/data/app.db)
                                                    └─ Tệp tĩnh: HTML/CSS/JS của ứng dụng
```

- **Tài khoản, mật khẩu, phiên đăng nhập** nằm trên máy chủ trung tâm. Mọi người dùng kết nối cùng một máy chủ; không có máy chủ riêng cho từng người.
- **Dữ liệu học tập** (bài giảng, mùa vụ, nhật ký mẫu, bài nộp…) vẫn lưu trong `localStorage` của trình duyệt như đồ án gốc; chỉ dữ liệu tài khoản là đồng bộ qua máy chủ.
- Máy chủ ghi nhận **trạng thái đăng nhập**: bảng `sessions` (thời điểm tạo, hết hạn, hoạt động gần nhất) và `login_events` (mỗi lần đăng nhập thành công/thất bại). Quản trị viên thấy trạng thái “Trực tuyến” nếu phiên hoạt động trong 15 phút gần nhất.

---

## 3. Cấu trúc thư mục

```
agriacademy/
├─ index.html                 # Trang chủ
├─ db.json                    # Dữ liệu mẫu (nguồn seed cho SQLite)
├─ package.json               # npm start
├─ server/
│  ├─ server.js               # HTTP server: API xác thực, quản trị, tệp tĩnh
│  ├─ db.js                   # SQLite: users, sessions, password_resets, login_events
│  ├─ security.js             # scrypt, JWT HS256, sinh token, chính sách mật khẩu
│  └─ data/                   # app.db + jwt.key (tự tạo, không commit)
├─ css/
│  ├─ style.css               # Design system + layout + component chung
│  ├─ modules.css             # Style module nghiệp vụ
│  ├─ calendar.css            # Lịch mùa vụ
│  ├─ auth.css                # Trang đăng nhập/đăng ký/quên–đặt lại mật khẩu
│  └─ responsive.css          # Điểm ngắt responsive (drawer ≤ 980px)
├─ js/
│  ├─ auth.js                 # Client API xác thực (fetch + cookie), toggle mật khẩu, độ mạnh
│  ├─ auth-pages.js           # Logic 4 trang xác thực
│  ├─ api.js                  # Mock API dữ liệu học tập + cầu nối tài khoản máy chủ
│  ├─ main.js                 # Tiện ích, app shell, bảo vệ trang theo vai trò
│  ├─ data/seed.js            # Dữ liệu mẫu nhúng sẵn
│  └─ modules/                # Mỗi trang một module JS
│     ├─ landing.js, visitor.js, dashboard.js, lesson.js,
│     ├─ season-calendar.js, crop-journal.js, pest-diagnose.js,
│     ├─ exercise.js, manage.js, grading.js, admin.js, account.js
└─ pages/                     # 26 trang chức năng (gồm login, register,
                              #  forgot-password, reset-password, 403…)
```

---

## 4. Cách chạy

### Yêu cầu
- **Node.js ≥ 22.13** (dùng `node:sqlite` ổn định, không cần `npm install` — không có thư viện ngoài).

### Chạy máy chủ
```bash
cd agriacademy
npm start                 # hoặc: node server/server.js
```
Mở **http://localhost:4000/**.

Lần chạy đầu, máy chủ tự tạo `server/data/app.db`, bảng dữ liệu và tạo `jwt.key` (0600), sau đó seed tài khoản từ `db.json`. Mật khẩu seed mặc định là `Agri@123` (đổi bằng biến môi trường `SEED_PASSWORD`).

### Biến môi trường
| Biến | Mặc định | Ý nghĩa |
| --- | --- | --- |
| `PORT` | `4000` | Cổng máy chủ |
| `HOST` | `0.0.0.0` | Địa chỉ lắng nghe (LAN dùng được ngay) |
| `SEED_PASSWORD` | `Agri@123` | Mật khẩu cho tài khoản seed lần đầu |
| `JWT_SECRET` | — | Nếu có, dùng làm khoá ký JWT thay cho `jwt.key` |
| `NODE_ENV` | — | `development`: trả kèm liên kết đặt lại mật khẩu khi quên mật khẩu |
| `COOKIE_SECURE` | — | `1` để bật cờ `Secure` cho cookie (khi chạy sau HTTPS) |

### Tài khoản mẫu
| Vai trò | Email | Tên tài khoản | Mật khẩu |
| --- | --- | --- | --- |
| Quản trị viên | `admin@agri.vn` | `admin` | `Agri@123` |
| Giảng viên | `gv@agri.vn` | `gv` | `Agri@123` |
| Sinh viên | `sv@agri.vn` | `sv` | `Agri@123` |

Tài khoản `sv4@agri.vn` đang bị khóa để minh hoạ trạng thái “Đang khóa”. Có thể đăng nhập bằng **email hoặc tên tài khoản**.

### Đặt lại mật khẩu khi phát triển
Thiết kế đồ án không gửi email thật. Ở chế độ phát triển (`NODE_ENV=development`), trang **Quên mật khẩu** hiển thị liên kết đặt lại kèm token (hết hạn 30 phút, dùng một lần) và máy chủ ghi liên kết ra console. Khi triển khai thật, thay phần này bằng dịch vụ gửi email.

---

## 5. Luồng sử dụng

1. Mở trang chủ → **Đăng nhập** hoặc **Đăng ký**. Trang đăng nhập có hiện/ẩn mật khẩu, ghi nhớ đăng nhập (30 ngày), liên kết quên mật khẩu và đăng ký; bố cục responsive cho máy tính, máy tính bảng và điện thoại.
2. Đăng nhập thành công → máy chủ cấp JWT trong cookie `agri_session` (HttpOnly, SameSite=Lax) và ghi nhận phiên; ứng dụng chuyển vào trang tổng quan theo vai trò.
3. **Sinh viên**: Tổng quan → Bài giảng → Lịch mùa vụ → Nhật ký → Chẩn đoán → Bài tập.
4. **Giảng viên**: Tổng quan lớp → Quản lý bài giảng/cây trồng/bài tập → Chấm bài.
5. **Quản trị viên**: Tổng quan hệ thống → **Người dùng** (thêm, sửa, khóa/mở khóa, xóa, đặt lại mật khẩu tạm) → Duyệt sâu bệnh. Danh sách hiển thị tên tài khoản, trạng thái trực tuyến và lần đăng nhập gần nhất.
6. **Hồ sơ & Cài đặt**: sửa họ tên, lớp, điện thoại, mã sinh viên (email cố định); đổi mật khẩu (thu hồi các phiên khác); xem thông tin phiên hiện tại; đăng xuất.
7. Mở trang không đúng quyền khi chưa đăng nhập → chuyển tới `login.html?next=…` và quay lại trang đó sau khi đăng nhập; đã đăng nhập nhưng sai vai trò → `pages/403.html`.

---

## 6. API xác thực

Tất cả phản hồi lỗi có dạng `{ "error": { "code", "message", "fields"? } }`.

| Phương thức | Đường dẫn | Quyền | Chức năng |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Công khai | Đăng ký (luôn là sinh viên), tự đăng nhập |
| `POST` | `/api/auth/login` | Công khai | Đăng nhập bằng email/tên tài khoản + mật khẩu |
| `POST` | `/api/auth/logout` | Đã đăng nhập | Thu hồi phiên hiện tại, xóa cookie |
| `GET` | `/api/auth/me` | Đã đăng nhập | Thông tin người dùng + phiên hiện tại |
| `POST` | `/api/auth/forgot-password` | Công khai | Tạo token đặt lại (30 phút, một lần) |
| `POST` | `/api/auth/reset-password` | Công khai | Đặt mật khẩu mới bằng token |
| `GET` | `/api/users` | Đã đăng nhập | Danh bạ người dùng (không có mật khẩu) |
| `PATCH` | `/api/users/me` | Đã đăng nhập | Sửa hồ sơ (không cho đổi email/vai trò/trạng thái) |
| `POST` | `/api/users/me/password` | Đã đăng nhập | Đổi mật khẩu, thu hồi phiên khác |
| `GET`/`POST` | `/api/admin/users` | Quản trị | Liệt kê / tạo tài khoản (kèm vai trò, mật khẩu tạm) |
| `PATCH`/`DELETE` | `/api/admin/users/:id` | Quản trị | Sửa, khóa, đổi vai trò, đặt lại mật khẩu, xóa tài khoản |
| `GET` | `/api/health` | Công khai | Kiểm tra máy chủ |

---

## 7. Bảo mật

- Mật khẩu băm bằng **scrypt** (`scrypt$N$r$p$salt$hash`, N=16384, r=8, p=1, khoá 64 byte), so sánh bằng `timingSafeEqual`.
- JWT **HS256** ký bằng khoá riêng (`server/data/jwt.key`, quyền 0600), chứa `sid` trỏ tới phiên trong SQLite; đăng xuất/khóa/đổi mật khẩu sẽ thu hồi phiên tương ứng.
- Cookie `agri_session`: `HttpOnly`, `SameSite=Lax`, `Path=/`; bật `Secure` khi có HTTPS.
- Token quên mật khẩu chỉ lưu dạng SHA-256, hết hạn sau 30 phút và dùng một lần.
- Giới hạn tần suất đăng nhập/đăng ký/quên mật khẩu theo IP; kiểm tra same-origin cho mọi yêu cầu ghi.
- Máy chủ không phục vụ `server/`, `.git`, tệp ẩn, `*.db`, `*.key`, log và `db.json`.
- Quản trị viên không thể tự khóa/xóa/hạ quyền chính mình; hệ thống luôn giữ ít nhất một quản trị viên hoạt động.

---

## 8. Dữ liệu

| Nhóm | Nơi lưu | Ghi chú |
| --- | --- | --- |
| Tài khoản, phiên, token đặt lại, lịch sử đăng nhập | SQLite `server/data/app.db` | Seed lần đầu từ `db.json` (`users`) |
| Bài giảng, cây trồng, mùa vụ, nhật ký, bài tập, bài nộp, sâu bệnh… | `localStorage` trình duyệt | Nạp từ `db.json`/`js/data/seed.js`; “Khôi phục dữ liệu mẫu” chỉ đặt lại phần này |

Quan hệ chính trong dữ liệu học tập:
- `seasons.ownerId` → `users.id`, `cropJournals.seasonId/cropId` → `seasons/crops`.
- `submissions.exerciseId` → `exercises.id`, `submissions.userId` → `users.id`.
- `notifications.userId` → `users.id` (`null` = toàn hệ thống).

---

## 9. Trạng thái giao diện

| Trạng thái | Nơi thể hiện |
| --- | --- |
| **Đang tải** | Nút “Đang đăng nhập…”, skeleton danh sách, “Đang tải…” cho phiên |
| **Rỗng** | Empty state kèm hành động (nhật ký trống, không có tài khoản phù hợp…) |
| **Thành công** | Toast xanh, cảnh báo xanh trên trang xác thực |
| **Lỗi** | Toast đỏ + lỗi ngay dưới trường nhập (email trùng, sai mật khẩu…) |
| **Vô hiệu hóa** | Nút bị khóa khi gửi form hoặc chưa đủ điều kiện |
| **Đang chờ** | Badge vàng cho bài nộp / sâu bệnh chờ duyệt |
| **Bị từ chối** | Badge đỏ + lý do từ chối |
| **Hoàn thành** | Badge xanh cho bài đã chấm / mục đã duyệt |
| **Đã hủy / Lưu trữ** | Badge xám cho bản nháp, tài khoản bị khóa |

---

## 10. Kiểm thử nhanh

- [ ] Đăng nhập sai mật khẩu → báo lỗi chung “Email/tên tài khoản hoặc mật khẩu không đúng”.
- [ ] Đăng nhập bằng email và bằng tên tài khoản đều được; “Ghi nhớ đăng nhập” kéo dài phiên 30 ngày.
- [ ] Đăng ký trùng email/tên tài khoản → lỗi đúng trường; đăng ký mới tự vào trang sinh viên.
- [ ] Mở trang sinh viên khi chưa đăng nhập → chuyển tới đăng nhập kèm `next`, sau đó quay lại đúng trang.
- [ ] Sinh viên mở trang quản trị → `403.html`; quản trị viên mở được mọi trang.
- [ ] Hồ sơ: sửa tên/lớp/điện thoại → tải lại vẫn giữ; email bị khóa.
- [ ] Đổi mật khẩu: sai mật khẩu hiện tại → lỗi tại trường; thành công → mật khẩu cũ hết hiệu lực.
- [ ] Quên mật khẩu → liên kết ở chế độ phát triển → đặt mật khẩu mới → token không dùng lại được.
- [ ] Quản trị: tạo tài khoản (mật khẩu bắt buộc), khóa → đăng nhập bị từ chối, mở khóa → đăng nhập lại được; tự khóa/xóa mình bị chặn.
- [ ] Trang Cài đặt hiển thị thời điểm tạo/hết hạn phiên và nút đăng xuất.
- [ ] Thu nhỏ cửa sổ ≤ 980px: sidebar thành drawer; ≤ 560px: trang đăng nhập chuyển bố cục một cột.

---

## 11. Ghi chú kỹ thuật

- Frontend không dùng framework/CDN; app shell (`topbar`, `sidebar`, `footer`) render trong `js/main.js`, tự đổi menu theo vai trò.
- `js/api.js` giữ nguyên API dữ liệu học tập, đồng thời định tuyến các thao tác người dùng sang `/api` máy chủ (cập nhật lạc quan, hoàn tác nếu lỗi).
- Không còn bộ chọn vai trò trải nghiệm hay đăng nhập giả lập; mọi trạng thái đăng nhập đến từ máy chủ.
- Phiên bản tối thiểu của Node được ghi trong `package.json` (`engines`).
