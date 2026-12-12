# Hướng Dẫn Tùy Chỉnh & Gửi Web Cây Thông Noel 3D Cho Người Yêu (iPhone & PC)

## 1. Xem thử ngay trên máy tính
1. Mở thư mục dự án và **nhấp đúp chuột vào file `index.html`** (hoặc chạy qua Live Server / `python -m http.server`).
2. Nhập mật mã mở khóa mặc định: **`02032008`**.
3. Ngay khi mở khóa:
   - Nhạc Giáng Sinh tự động phát.
   - Vuốt / kéo chuột để **xoay cây thông 3D đủ 360°**, phóng to/thu nhỏ thoải mái.
   - Bấm vào **6 hộp quà** với 6 kiểu dáng khác nhau quanh gốc cây: mỗi hộp sẽ bật nắp tung bụi sao vàng, mở **thiệp kỷ niệm sang trọng** kèm ảnh của người yêu và **ghim tấm ảnh Polaroid thu nhỏ vào góc màn hình**.
   - Bấm vào **chuông vàng**, **tất vớ** trên cành thông, hoặc **ngôi sao đỉnh cây** để xem hiệu ứng ánh sáng & lời nhắn.
   - Khi mở đủ cả 6 hộp quà, bấm vào **ngôi sao** hoặc dòng thông báo phía trên để mở **Lá thư bí mật hoàng gia** kèm pháo hoa 3D.

---

## 2. Đổi mật mã, tên & lời chúc trong `memories.js`
Mở file **`memories.js`** bằng **Notepad** (hoặc VS Code) và chỉ sửa chữ nằm **bên trong dấu ngoặc kép `" ... "`**:
- `passcode`: Mật mã 8 chữ số (hiện tại là `"02032008"`).
- `headline` / `recipient`: Dòng tiêu đề lớn và tên người nhận.
- `gifts`: Sửa `date` (ngày kỷ niệm), `title` (tiêu đề), `caption` (chú thích dưới ảnh) và `message` (lời chúc) cho từng hộp quà từ `#1` đến `#6`.
- `stockingNotes`: Lời nhắn bí mật khi chạm vào những chiếc tất trên cành cây.
- `secretLetter`: Nội dung **Lá thư bí mật** cuối cùng.

> Lưu ý: Giữ nguyên dấu ngoặc kép `"`, dấu phẩy `,` ở cuối dòng và các dấu `[ ] { }`.

---

## 3. Thay 6 tấm ảnh của người yêu
1. Chép 6 tấm ảnh của hai bạn (`.jpg`, `.png`, `.webp`) vào thư mục `images/`.
   - Nên đặt tên đơn giản không dấu như: `anh-1.jpg`, `anh-2.jpg`, ..., `anh-6.jpg`.
2. Mở `memories.js`, sửa dòng `image:` của từng hộp quà thành đúng tên file ảnh:
   ```js
   image: "images/anh-1.jpg",
   ```
3. Khung ảnh tự động giữ nguyên tỉ lệ ảnh gốc (dọc, ngang hay vuông đều đẹp, không lo bị cắt mất mặt).

---

## 4. Chèn nhạc Giáng Sinh riêng (tùy chọn)
Web đã tích hợp sẵn **bản hòa tấu Giáng Sinh tự động** (phát ngay sau khi nhập đúng mật mã `02032008`, hoạt động tốt trên cả iPhone lẫn máy tính).

Nếu bạn muốn phát bài hát `.mp3` kỷ niệm riêng của hai bạn:
1. Tạo thư mục `music/` nằm cạnh `index.html` và chép file nhạc vào (ví dụ `music/giang-sinh.mp3`).
2. Mở `memories.js`, sửa dòng `customMusic`:
   ```js
   customMusic: "music/giang-sinh.mp3",
   ```

---

## 5. Cách gửi cho người yêu mở trên iPhone (Rất quan trọng)
Vì người yêu bạn dùng **iPhone**, tuyệt đối **không gửi file `.zip` hay file `.html` để mở trực tiếp trong ứng dụng Tệp/Zalo** (iOS Safari chặn JavaScript/WebGL khi mở file cục bộ). Hãy đưa lên link `https://...` miễn phí chỉ mất 1 phút:

### Cách nhanh nhất: Netlify Drop
1. Vào `https://app.netlify.com/drop` và đăng nhập miễn phí.
2. Kéo **cả thư mục `noel-tang-nguoi-yeu`** (phải gồm cả `index.html`, `style.css`, `app.js`, `memories.js`, `vendor/`, `images/` và `music/` nếu có) thả vào trang.
3. Netlify tạo ngay một đường link `https://....netlify.app`. Bạn gửi thẳng link đó qua tin nhắn hoặc tạo **mã QR** để người yêu quét bằng camera iPhone!

### Cách lưu lâu dài: GitHub Pages
1. Tạo 1 repository trên GitHub và tải toàn bộ thư mục dự án lên.
2. Vào **Settings → Pages → Branch: `main` → Save**.
3. Sau khoảng 1 phút sẽ có đường link `https://ten-tai-khoan.github.io/ten-repo/` dùng mãi mãi.
