# Thiệp Cưới Online (Clone CineLove) — Miễn phí 100% với GitHub + Supabase + Vercel

Dự án này clone toàn bộ giao diện, hiệu ứng cuộn, font chữ, nhạc nền, bảng lịch cưới, đồng hồ đếm ngược, bong bóng lời chúc bay lên, form xác nhận tham dự (RSVP), hộp quà mừng 24 món, mã QR mừng cưới VietQR và trang quản trị (`/admin.html`) để bạn dễ dàng tùy biến thành trang web thiệp cưới mới hoàn toàn miễn phí.

---

## Cấu trúc thư mục

- `index.html` — Trang thiệp cưới chính (tự động thích ứng Desktop 3 cột, Tablet và Mobile toàn màn hình)
- `admin.html` — Trang quản trị (xem danh sách RSVP, xuất CSV, quản lý lời chúc, quà mừng, đổi tên/ngày/ảnh/QR trực tiếp)
- `config.js` — Cấu hình mặc định (tên cô dâu chú rể, bố mẹ, ngày giờ, câu chữ, thông tin ngân hàng, danh sách quà)
- `css/fonts.css` & `css/styles.css` — Toàn bộ font chữ và giao diện chuẩn theo mẫu
- `js/app.js` & `js/supabase-client.js` & `js/admin.js` — Logic tương tác & kết nối Supabase (tự động chạy Demo cục bộ nếu chưa gắn Supabase)
- `api/env.js` — Serverless endpoint nhỏ giúp đọc biến môi trường trên Vercel mà không cần lộ key trong code
- `supabase/schema.sql` — Script tạo bảng, bảo mật RLS và RPC cho Supabase
- `assets/` — Toàn bộ 62 tài nguyên đã được tải về sẵn (ảnh cưới, font `.woff2`, nhạc `.mp3`, hình trang trí, 24 icon quà mừng)

---

## Hướng dẫn triển khai miễn phí (GitHub + Supabase + Vercel)

### Bước 1: Tạo Database miễn phí trên Supabase
1. Truy cập [supabase.com](https://supabase.com), đăng nhập và bấm **New project** (gói Free).
2. Vào **SQL Editor** → **New query**.
3. Copy toàn bộ nội dung file [`supabase/schema.sql`](supabase/schema.sql), dán vào và bấm **Run**.
4. Vào **Project Settings** → **API**, copy 2 thông số:
   - **Project URL** (`https://xxxx.supabase.co`)
   - **anon / public key**

> **Bảo mật:** Mở trang `/admin.html` sau khi deploy, mật mã mặc định là `123456`. Hãy vào tab **Đổi mật mã** để đổi ngay sang mật mã riêng của bạn!

---

### Bước 2: Đẩy mã nguồn lên GitHub (miễn phí)
1. Tạo một repository mới trên [github.com](https://github.com) (Public hoặc Private đều được).
2. Upload toàn bộ các file/thư mục trong `d:\trang_web_luu_anh` lên repository đó (có thể kéo thả trực tiếp trên giao diện web GitHub hoặc dùng Git).

---

### Bước 3: Deploy lên Vercel (miễn phí)
1. Truy cập [vercel.com](https://vercel.com), đăng nhập bằng tài khoản GitHub.
2. Bấm **Add New...** → **Project** → chọn repository GitHub vừa tạo.
3. Ở phần **Environment Variables**, thêm 2 biến:
   - `SUPABASE_URL` = Project URL của bạn ở Bước 1
   - `SUPABASE_ANON_KEY` = anon public key của bạn ở Bước 1
4. **Framework Preset** giữ nguyên `Other` → bấm **Deploy**.

Chỉ sau ~10 giây, bạn đã có link web HTTPS miễn phí (ví dụ `https://ten-dam-cuoi.vercel.app`)!

---

## Cách tạo trang web cưới mới cho riêng bạn

Bạn có **2 cách** cực kỳ đơn giản:

1. **Cách nhanh nhất (không cần sửa code):**
   Mở `https://domain-cua-ban.vercel.app/admin.html`, đăng nhập bằng mật mã quản trị → vào tab **Tùy biến nội dung & QR** và **Thay ảnh & Nhạc** để sửa tên cô dâu chú rể, bố mẹ hai bên, ngày giờ, lịch, tài khoản ngân hàng VietQR và tải ảnh mới lên trực tiếp!
2. **Cách sửa code trực tiếp:**
   Mở file `config.js`, chỉnh các giá trị trong `DEFAULT_CONFIG` hoặc thay ảnh trong thư mục `assets/photos/` và nhạc trong `assets/audio/wedding-bgm.mp3`.
