# CampusFlow Frontend 🎓🛍️

Web app của **CampusFlow**: chợ cho tặng, trao đổi và thanh lý đồ dùng giữa sinh viên, đăng nhập bằng email sinh viên
(`*.edu.vn`). Giao diện tiếng Việt, gọi tới API Spring Boot ở repo
[campusflow-backend](https://github.com/khangnguyenhuy1412-dotcom/campusflow-backend).

> 👉 **Mới clone về?** Frontend **không chạy một mình được**: cần backend + MySQL đang chạy trước.
> Làm theo mục **🚀 Hướng dẫn chạy** bên dưới.

---

## 🛠 Công nghệ

| Phần | Thư viện |
|---|---|
| Nền tảng | React 19 + TypeScript (strict) + Vite |
| Giao diện | Tailwind CSS 4 (responsive, kiểm tra cả màn hình điện thoại 390 px) |
| Điều hướng & dữ liệu | React Router 7, TanStack Query 5 (cache, tự tải lại) |
| Form | React Hook Form + Zod (quy tắc kiểm tra giống backend) |
| Realtime | `@stomp/stompjs` (WebSocket: tin nhắn, thông báo, "Cần gấp") |
| Kiểm thử & lint | Vitest + Testing Library, Oxlint |

---

## 🚀 Hướng dẫn chạy (máy mới)

### Bước 0. Cài đặt
| Phần mềm | Phiên bản | Kiểm tra |
|---|---|---|
| **Node.js** | **22 LTS** (≥ 22.12) | `node -v` |
| npm | đi kèm Node | `npm -v` |
| Backend CampusFlow | nhánh `develop` | xem README backend |

### Bước 1. Chạy backend trước
Làm theo README của **campusflow-backend** (mục *Hướng dẫn cài đặt & chạy trên máy mới*): tạo `.env`,
`docker compose up -d`, rồi `mvnw spring-boot:run`. Mở http://localhost:8080/actuator/health thấy `{"status":"UP"}` là được.

Nên để hai repo nằm cạnh nhau:
```
campusflow/
├── campusflow-backend/
└── campusflow-frontend/
```

### Bước 2. Cài thư viện & chạy
```bash
cd campusflow-frontend
npm install          # chỉ cần lần đầu hoặc khi package.json thay đổi
npm run dev          # http://localhost:5173
```

Mở **http://localhost:5173**.

- Khi chạy dev, Vite **tự chuyển tiếp** `/api`, `/uploads` và `/ws` sang backend `http://localhost:8080`,
  nên **không cần file `.env`** và không phải cấu hình CORS.
- Backend chạy cổng khác (vd. 8081)? Đặt biến `BACKEND_URL` trước khi chạy:
  ```bash
  # Git Bash / macOS / Linux
  BACKEND_URL=http://localhost:8081 npm run dev
  # PowerShell
  $env:BACKEND_URL="http://localhost:8081"; npm run dev
  ```

### Bước 3. Tạo tài khoản
1. Bấm **Đăng ký**, dùng email có đuôi `.edu.vn` (không cần có thật, vd. `sinhvien@hcmus.edu.vn`).
2. Mã xác thực 6 số được gửi vào **Mailpit**: http://localhost:8025 (chạy cùng `docker compose` của backend).
3. Tài khoản **chưa xác thực** chỉ xem được, không đăng tin / nhắn tin được.
4. Muốn có quyền **admin**: chạy câu SQL cấp `ROLE_ADMIN` trong README backend (mục *Bước 6*), sau đó **đăng xuất rồi đăng nhập lại**.

> Mẹo: thử chat / giao dịch giữa 2 người bằng một cửa sổ thường và một **cửa sổ ẩn danh**.

---

## 📜 Các lệnh

| Lệnh | Tác dụng |
|---|---|
| `npm run dev` | Chạy dev server, tự tải lại khi sửa code |
| `npm run build` | Kiểm tra kiểu TypeScript + build ra `dist/` |
| `npm run preview` | Chạy thử bản build |
| `npm run lint` | Kiểm tra code bằng Oxlint |
| `npm test` | Chạy toàn bộ test (Vitest) một lần |
| `npm run test:watch` | Chạy test ở chế độ theo dõi |

Trước khi push: `npm run lint`, `npm run build` và `npm test` phải đều qua.

---

## 🗺 Các màn hình chính

| Đường dẫn | Màn hình |
|---|---|
| `/` | Trang chủ: tìm kiếm, lọc theo danh mục / trường / giá |
| `/items/:id`, `/items/new`, `/items/:id/edit` | Chi tiết, đăng và sửa tin |
| `/wanted` | Tin cần mua (báo khi có món khớp) |
| `/urgent` | ⚡ Cần gấp ở trường |
| `/chat`, `/chat/:id` | Nhắn tin realtime (ảnh/video, cảnh báo lừa đảo) |
| `/exchanges`, `/exchanges/:id` | Giao dịch: trả giá, hẹn gặp, xác nhận bàn giao hai phía, bằng chứng, khiếu nại, thanh toán |
| `/me/items`, `/me/favorites`, `/me/stats`, `/me/payments` | Tin của tôi, đã lưu, thống kê, lịch sử thanh toán |
| `/users/:id` | Trang cá nhân người bán (huy hiệu, đánh giá, theo dõi) |
| `/support` | Hỗ trợ: chat với ban quản trị |
| `/settings` | Hồ sơ, đổi mật khẩu, cài đặt thông báo |
| `/login`, `/register`, `/verify-email`, `/forgot-password`, `/reset-password` | Tài khoản |
| `/admin/...` | Quản trị: tổng quan, báo cáo, khiếu nại, người dùng, danh mục & trường, từ khóa cấm, hỗ trợ, nhật ký |

---

## 📁 Cấu trúc thư mục

```
src/
  api/         client.ts (gọi HTTP, tự refresh token, chuẩn hóa lỗi), endpoints.ts (mọi API), types.ts (kiểu DTO)
  auth/        AuthContext, hook useAuth, lưu token
  components/  Layout, UI dùng chung (ui.tsx), thẻ món đồ, các panel giao dịch, chat...
  hooks/       Hook nhỏ dùng lại
  lib/         Định dạng tiền/ngày, dịch lỗi backend sang tiếng Việt (errors.ts), schema Zod
  pages/       Mỗi route một file; pages/admin/ cho khu quản trị
  realtime/    Kết nối WebSocket (STOMP), cập nhật dữ liệu khi có tin nhắn/thông báo mới
  test/        Cấu hình Vitest
```

**Quy ước khi thêm tính năng**
- Gọi API mới: thêm hàm vào `api/endpoints.ts` + kiểu vào `api/types.ts`, dùng qua TanStack Query (`useQuery` / `useMutation`).
- Thông báo lỗi tiếng Việt: thêm bản dịch vào `lib/errors.ts` (backend trả lỗi tiếng Anh).
- Trang mới: tạo file trong `pages/` và khai báo route trong `App.tsx` (bọc `RequireAuth` nếu cần đăng nhập).
- Làm trên nhánh `feature/<tên>` tạo từ `main`, mở Pull Request khi xong. Commit theo dạng `feat(scope): mô tả`.

---

## 🏗 Build production

```bash
cp .env.example .env      # đặt VITE_API_URL = địa chỉ public của backend, vd. https://api.campusflow.example
npm run build             # kết quả ở dist/ (web tĩnh, deploy lên Vercel / Netlify / Nginx...)
```
Nhớ thêm domain của web vào `CORS_ALLOWED_ORIGINS` của backend.

---

## 🧯 Lỗi thường gặp

| Triệu chứng | Cách sửa |
|---|---|
| Trang báo lỗi mạng, terminal Vite hiện `ECONNREFUSED` / `http proxy error` | Backend chưa chạy → chạy backend trước, tải lại trang |
| `npm install` cảnh báo `EBADENGINE` / Vite báo cần Node mới hơn | Cài Node **22 LTS** |
| Cổng 5173 bị chiếm | Vite tự chuyển sang 5174 — xem địa chỉ in ra ở terminal |
| Không nhận được mã xác thực | Mở Mailpit http://localhost:8025 (không gửi về Gmail thật) |
| Không thấy menu Quản trị sau khi cấp quyền | Đăng xuất và đăng nhập lại để lấy token mới |
| Nút "Gợi ý bằng AI" không hiện | Bình thường: backend chưa đặt `ANTHROPIC_API_KEY` |
| Ảnh của máy khác không hiện | Ảnh lưu ở thư mục `uploads/` của từng máy backend, không đồng bộ qua Git |

---

## 🔒 Ghi chú bảo mật

- Access token chỉ giữ trong bộ nhớ; refresh token lưu ở `localStorage` và được **xoay vòng** mỗi lần làm mới
  (backend thu hồi mọi phiên nếu một refresh token cũ bị dùng lại).
- Gặp `401` thì client làm mới token **một lần** rồi thử lại; nhiều request cùng lúc dùng chung một lần làm mới.
- Sau khi đăng nhập chỉ chuyển hướng tới đường dẫn **trong app**, nên link giả mạo không đưa người dùng ra trang ngoài.
- Nội dung người dùng được React hiển thị dạng **chữ**, không bao giờ chèn HTML.
- Không đặt bất kỳ API key nào ở frontend — key chỉ nằm trong `.env` của backend.
