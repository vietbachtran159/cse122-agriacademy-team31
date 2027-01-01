# Phân công nhóm — AgriAcademy (BTL-31)

## 1. Thành viên

| Mã | Họ tên | MSSV | GitHub | Vai trò nhóm |
| --- | --- | --- | --- | --- |
| SV1 | Trần Việt Bách | 2551260989 | `vietbachtran159` | Quản lý kho mã nguồn, đăng nhập và máy chủ, dữ liệu, lớp học và Vườn ảo |
| SV2 | Tạ Đình Dương | 2551261017 | `tadinhduong-oss` | Nhóm trưởng · Frontend, mô phỏng cây trồng và demo |
| SV3 | Đỗ Hùng Cường | 2551260996 | `docuong101007-cell` | Hình ảnh bài giảng, giao diện và kiểm thử |

### Nguồn gốc mã nguồn

Một số phần được làm trên kho cá nhân trước, sau đó mới đưa vào kho nhóm, nên tên người commit trong kho nhóm không phải lúc nào cũng là người làm đầu tiên:

| Phần | Người làm trước | Đưa vào kho nhóm và phát triển tiếp |
| --- | --- | --- |
| Bản demo ban đầu (23 màn hình) | Tạ Đình Dương, có AI Qoder hỗ trợ: [kho cá nhân](https://github.com/tadinhduong-oss/cse122-agriacademy-team31/commits/main) | Trần Việt Bách: thêm tài khoản, máy chủ, quản lý lớp học và nhiều chỉnh sửa khác |
| Mô phỏng cây trồng | Tạ Đình Dương, có AI Claude hỗ trợ: [commit 16/12/2026 lúc 00:09](https://github.com/tadinhduong-oss/AgriAcademy-_NONGNGHIEPSO/commit/8c72ebb) | Trần Việt Bách: [đồng bộ sang kho nhóm 16/12/2026 lúc 21:19](https://github.com/vietbachtran159/cse122-agriacademy-team31/commit/370dedc) |
| Mô phỏng sinh trưởng cà chua | Tạ Đình Dương, có AI Claude hỗ trợ: [commit 15/12/2026 lúc 22:23](https://github.com/tadinhduong-oss/AgriAcademy-_NONGNGHIEPSO/commit/2e9156f) | Trần Việt Bách: [đưa vào kho nhóm 15/12/2026 lúc 22:59](https://github.com/vietbachtran159/cse122-agriacademy-team31/commit/9ff9b1b), sau đó làm Vườn ảo cà chua |

---

## 2. Phân công theo hạng mục

| STT | Hạng mục | Người phụ trách | Sản phẩm bàn giao | Căn cứ |
| --- | --- | --- | --- | --- |
| 1 | Kiến trúc chung, design system, app shell, phân quyền | Dương | `css/style.css`, `css/responsive.css`, `js/main.js`, `index.html` | Có trong bản demo 26/11; Bách và Cường chỉnh sửa thêm |
| 2 | Mock API, mô hình dữ liệu, seed | Dương (Bách hỗ trợ) | `db.json`, `js/api.js`, `js/data/seed.js` | Có trong bản demo 26/11; Bách thêm dữ liệu 5 giáo trình 10/12 |
| 3 | Máy chủ xác thực trung tâm: SQLite, scrypt, JWT, phiên, API người dùng | Bách | `server/server.js`, `server/db.js`, `server/security.js` | Xuất hiện lần đầu trong [commit 05/12](https://github.com/vietbachtran159/cse122-agriacademy-team31/commit/d3b6be2) |
| 3b | Trang xác thực (đăng nhập, đăng ký, quên/đặt lại mật khẩu); trang lỗi 403, 404 | Bách (trang lỗi: Dương) | `pages/login.html`, `register.html`, `forgot-password.html`, `reset-password.html`, `js/auth.js`, `js/auth-pages.js`, `pages/403.html`, `pages/404.html` | [Commit 05/12](https://github.com/vietbachtran159/cse122-agriacademy-team31/commit/d3b6be2); trang lỗi có trong demo 26/11 |
| 4 | Nhóm trang khách | Dương | 3 trang `visitor-*.html`, `js/modules/landing.js`, `js/modules/visitor.js` | Có trong bản demo 26/11 |
| 5 | Bài giảng + Tổng quan sinh viên | Bách | `student-dashboard.html`, `student-lesson-view.html`, `js/modules/dashboard.js`, `js/modules/lesson.js` | Bản đầu có trong demo của Dương 26/11; Bách [đưa 5 giáo trình vào 10/12](https://github.com/vietbachtran159/cse122-agriacademy-team31/commit/c0e442f), [đánh số bài 14/12](https://github.com/vietbachtran159/cse122-agriacademy-team31/commit/c1482ba) |
| 6 | **Lịch mùa vụ tương tác** | Bách | `student-season-calendar.html`, `css/calendar.css`, `js/modules/season-calendar.js` | Bản đầu có trong demo của Dương 26/11 |
| 7 | **Nhật ký cây trồng** | Bách | `student-crop-journal.html`, `js/modules/crop-journal.js` | Bản đầu có trong demo của Dương 26/11 |
| 8 | **Chẩn đoán sâu bệnh** | Dương | `student-pest-diagnose.html`, `js/modules/pest-diagnose.js` | Có trong bản demo 26/11 |
| 9 | **Bài tập có lời giải** | Dương + Bách | `student-exercise-do.html`, `js/modules/exercise.js` | Có trong bản demo 26/11; Bách thêm bài tập theo giáo trình 10/12 |
| 10 | Khu vực giảng viên (tổng quan, quản lý bài giảng/cây trồng/bài tập) | Bách (trang soạn bài tập: Dương) | 4 trang `teacher-*.html`, `js/modules/manage.js` | Bản đầu có trong demo của Dương 26/11 |
| 11 | Chấm bài | Cường | `teacher-grading.html`, `js/modules/grading.js` | Bản đầu có trong demo của Dương 26/11; Cường [sửa lỗi, thêm nút xóa bộ lọc 28/12](https://github.com/vietbachtran159/cse122-agriacademy-team31/commit/aaf80e3) |
| 12 | Khu vực quản trị | Dương | 3 trang `admin-*.html`, `js/modules/admin.js` | Có trong bản demo 26/11 |
| 13 | Hồ sơ, cài đặt, thông báo, đổi mật khẩu/đăng xuất | Dương | `profile.html`, `settings.html`, `notifications.html`, `js/modules/account.js` | Có trong bản demo 26/11 |
| 14 | Kiểm thử luồng, sửa lỗi, báo cáo | Cả nhóm (Bách tổng hợp) | Checklist kiểm thử, `docs/ai-usage-report.md` | — |
| 15 | Tài liệu, thuyết trình, bàn giao | Dương + Bách | `README.md`, `docs/project-proposal.md`, `docs/screen-list.md`, slide demo | Bách lập bộ khung 05/12, Dương cập nhật 28/12 và 29/12 |
| 16 | Quản lý lớp học & phân tích học tập | Bách | `classes.html`, `class-detail.html`, `student-profile.html` | [Commit 05/12](https://github.com/vietbachtran159/cse122-agriacademy-team31/commit/816a8a1) |
| 17 | **Mô phỏng cây trồng** (8 cây, vẽ bằng SVG) | Dương | `crop-simulation.html`, `css/simulation.css`, `js/modules/crop-sim-data.js`, `crop-sim-draw.js`, `crop-simulation.js` | [Kho riêng của Dương 16/12](https://github.com/tadinhduong-oss/AgriAcademy-_NONGNGHIEPSO/commit/8c72ebb), xem mục Nguồn gốc mã nguồn |
| 18 | **Vườn ảo cà chua** (một vụ 70 ngày) | Bách | `vuon-ao.html`, `css/tomato-game.css`, `js/modules/tomato-*.js` | Các commit [15/12](https://github.com/vietbachtran159/cse122-agriacademy-team31/commit/2e33be6), [17/12](https://github.com/vietbachtran159/cse122-agriacademy-team31/commit/3924647), [27/12](https://github.com/vietbachtran159/cse122-agriacademy-team31/commit/714e570) |
| 19 | 38 ảnh minh họa bài giảng, xem phóng to | Cường | `js/data/lesson-images.js`, `assets/images/lessons/`, `js/modules/lesson.js` | [Commit 18/12](https://github.com/vietbachtran159/cse122-agriacademy-team31/commit/d5a7c94) |
| 20 | Mô phỏng sinh trưởng cà chua, trang Chính sách & Quy định, trang gom link minh chứng | Dương | `visitor-tomato-growth.html`, `policy.html`, `minh-chung.html` | [Kho riêng của Dương 15/12](https://github.com/tadinhduong-oss/AgriAcademy-_NONGNGHIEPSO/commit/2e9156f); trang Chính sách ở kho riêng 26/12, Bách [đưa vào kho nhóm 28/12](https://github.com/vietbachtran159/cse122-agriacademy-team31/commit/8e2b9b8) |
| 21 | Đưa web lên GitHub Pages | Bách | `.github/workflows/pages.yml` | [Commit 05/12](https://github.com/vietbachtran159/cse122-agriacademy-team31/commit/816a8a1) |
| 22 | Video YouTube tham khảo cho 5 bài lúa | Dương | `js/data/lesson-videos.js`, `js/modules/lesson.js` | [Commit 29/12](https://github.com/vietbachtran159/cse122-agriacademy-team31/commit/3882f58) |
| 23 | Huy hiệu đếm việc chưa làm trên menu | Cường | `js/main.js`, `css/style.css` | [Commit 29/12](https://github.com/vietbachtran159/cse122-agriacademy-team31/commit/8c04449) |
| 24 | **Trợ giảng** tra cứu giáo trình trên trang Bài giảng (không dùng AI, chỉ tìm trong nội dung có sẵn) | Dương | `js/modules/tutor.js`, `js/data/tutor-glossary.js` | [Commit 29/12](https://github.com/vietbachtran159/cse122-agriacademy-team31/commit/32c1eb8) |
| 25 | **Thông báo chung**: giảng viên gửi tới sinh viên, quản trị gửi tới mọi người; ghim, thu hồi, đánh dấu đã đọc | Dương | `notifications.html`, `js/modules/account.js`, `server/server.js`, `server/db.js` | Các commit 31/12: [chức năng](https://github.com/vietbachtran159/cse122-agriacademy-team31/commit/0ad711c), [hiện dạng thẻ](https://github.com/vietbachtran159/cse122-agriacademy-team31/commit/d32f965) |
| 26 | Chế độ Sáng / Tối, huy hiệu vai trò trên thanh trên cùng | Cường | `css/style.css`, `js/main.js`, `js/auth.js` | Các commit 31/12: [huy hiệu vai trò](https://github.com/vietbachtran159/cse122-agriacademy-team31/commit/3819f1f), [bảng màu Tối](https://github.com/vietbachtran159/cse122-agriacademy-team31/commit/0b9669d), [nút chuyển](https://github.com/vietbachtran159/cse122-agriacademy-team31/commit/7362ed0) |

### Đóng góp trên GitHub và video

Số liệu đến 20:41 ngày 01/01/2027 (commit `f46148f`).

| Thành viên | Số commit trong kho nhóm | Video đã có |
| --- | --- | --- |
| Dương | 21, trong đó 7 commit chỉ sửa trang link minh chứng | 4: Mô phỏng cây trồng, gõ code Mô phỏng, Chẩn đoán sâu bệnh, gõ lại phần đầu trang Tổng quan lớp |
| Bách | 13 | 4 |
| Cường | 9 | Chưa có |

Số commit không phải thước đo công sức. Có commit chỉ sửa vài dòng, có commit thêm cả một chức năng, và một số phần được làm ở kho cá nhân rồi mới đưa vào kho nhóm.

Phần của Dương có AI hỗ trợ: Qoder ở bản demo ban đầu, Claude ở các phần mô phỏng, Trợ giảng, Thông báo chung, chỉnh sửa web và tài liệu. Chi tiết: [báo cáo sử dụng AI](ai-usage-report.md).

### Cả nhóm cần xác nhận

- [ ] Bách xác nhận phần đăng nhập và máy chủ.
- [ ] Cường xác nhận phần Chấm bài.
- [ ] Phần trăm đóng góp của từng người, do cả ba thống nhất.
- [ ] Bách và Cường khai công cụ AI đã dùng, hoặc ghi rõ là không dùng.
- [ ] Cường bổ sung video giảng giải.

---

## 3. Tiến độ theo mốc

### Mốc 1 — hạn 06/12/2026
- [x] Chốt đề tài, đề cương (`docs/project-proposal.md`).
- [x] Bảng kiểm kê 27 màn hình (`docs/screen-list.md`).
- [x] Phân công nhóm (`docs/team-assignment.md`).
- [x] Dựng nền: design system, `db.json` + seed, `api.js`, `main.js`, app shell.
- [x] Máy chủ xác thực + 4 trang xác thực; khung 3 trang khách + trang chủ.

**Người chịu trách nhiệm chính:** Dương (điều phối), Bách (dữ liệu & tài liệu).

### Mốc 2 — hạn 20/12/2026
- [x] Hoàn thiện **4 phương thức truyền đạt kiến thức** (cả nhóm).
- [x] Hoàn thiện toàn bộ trang sinh viên, giảng viên, quản trị.
- [x] Gắn phân quyền, trang 403/404.
- [x] Hồ sơ, cài đặt, thông báo.

**Người chịu trách nhiệm chính:** Bách, Cường, Dương.

### Mốc 3 — hạn 03/01/2027
- [x] Kiểm thử các luồng chính của 4 vai trò trên bản demo tĩnh, console sạch.
- [x] Sửa lỗi, hoàn thiện responsive.
- [x] `docs/ai-usage-report.md` + `README.md` + `design/figma-link.txt`.
- [ ] Chuẩn bị slide và kịch bản demo 10 phút.

**Người chịu trách nhiệm chính:** Cả nhóm, Bách tổng hợp.

---

## 4. Quy ước làm việc

- **Nhánh Git:** `main` là bản ổn định/phát hành, `dev` là nhánh tích hợp. Mỗi người làm trên `feat/<tên-ngắn>`, gộp vào `dev` qua pull request nhỏ; cuối mốc gộp `dev` → `main`.
- **Đặt tên tệp:** trang `kebab-case.html`, module JS trùng tên nghiệp vụ.
- **ID phần tử:** tiền tố theo trang (`#cal-`, `#journal-`, `#diag-`, `#grading-`, `#user-`…).
- **Dữ liệu:** chỉ sửa qua `AgriAPI`, không sửa `localStorage` trực tiếp.
- **Kiểm tra trước khi gộp:** `node --check` mọi tệp JS, mở thử trang liên quan, không lỗi console.
- **Họp nhóm:** mỗi tuần một buổi, ghi biên bản ngắn.

---

## 5. Quy trình bàn giao

1. Chạy `README.md` mục "Cách chạy" để đảm bảo mở được.
2. Kiểm tra checklist kiểm thử ở mục 7 của `README.md`.
3. Đóng gói toàn bộ thư mục `agriacademy/` (không kèm `node_modules`).
4. Ghi rõ trong bài nộp: tài khoản mẫu từng vai trò (xem `README.md`), đường dẫn Figma (`design/figma-link.txt`), phần trăm đóng góp từng thành viên.

---

## 6. Bảng công việc khởi tạo — dán vào LMS

Mỗi thẻ gồm tên màn hình/chức năng, người phụ trách và hạn hoàn thành. Đủ cả 3 thành viên.

| STT | Thẻ công việc | Người phụ trách | Hạn hoàn thành |
| --- | --- | --- | --- |
| 1 | Tạo kho GitHub công khai `cse122-agriacademy-team31`, nhánh `main` + `dev`, đẩy bộ khung tài liệu | Bách | 05/12/2026 |
| 2 | Chốt đề tài trên LMS, cập nhật link GitHub và link thiết kế trong mục “Đề tài của nhóm” | Dương | 05/12/2026 |
| 3 | Hoàn thiện `docs/project-proposal.md` và `docs/screen-list.md` (27 màn hình, 4 vai trò) | Dương + Bách | 06/12/2026 |
| 4 | Máy chủ xác thực trung tâm (`server/`) + 4 trang xác thực | Bách | 10/12/2026 |
| 5 | Trang chủ + Trang tổng quan sinh viên + Học bài giảng | Bách | 10/12/2026 |
| 6 | Lịch mùa vụ tương tác | Bách | 13/12/2026 |
| 7 | Nhật ký cây trồng | Bách | 13/12/2026 |
| 8 | Chẩn đoán sâu bệnh | Dương | 13/12/2026 |
| 9 | 3 trang Khách (giới thiệu khóa học, thư viện cây, hướng dẫn mùa vụ) + dữ liệu seed | Dương | 10/12/2026 |
| 10 | Bài tập tình huống (làm bài + lịch sử điểm) | Dương + Bách | 16/12/2026 |
| 11 | 5 trang Giảng viên (tổng quan, quản lý bài giảng/cây trồng, soạn bài) | Bách + Dương | 20/12/2026 |
| 12 | Chấm bài | Cường | 20/12/2026 |
| 13 | 3 trang Quản trị (tổng quan, người dùng, duyệt sâu bệnh) | Dương | 20/12/2026 |
| 14 | Hồ sơ, Cài đặt, Thông báo, đổi mật khẩu/đăng xuất | Dương | 20/12/2026 |
| 15 | Kiểm thử 4 vai trò, sửa lỗi, hoàn thiện responsive | Cả nhóm (Bách tổng hợp) | 03/01/2027 |
| 16 | `docs/ai-usage-report.md`, README cuối, slide + kịch bản demo | Dương + Bách | 03/01/2027 |
