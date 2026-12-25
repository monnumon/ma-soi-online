# Ma Sói Đêm Làng + Cờ Tỷ Phú Làng — bản chơi online

Một máy chủ chạy hai trò. Khi **tạo phòng**, chọn trò (🐺 Ma Sói hoặc 🎲 Cờ Tỷ Phú); danh sách phòng hiện cả hai loại, bấm **Vào** là tự mở đúng trò. Ở sảnh chờ có tab để chuyển giữa hai trò (chơi với bot).

- Cờ Tỷ Phú: bàn 40 ô, 2–8 người online (biến `MIN_TYPHU` để đổi số tối thiểu, mặc định 2), hoặc chơi với 1–7 bot. Link mời dạng `/typhu/room/MÃ`.

Bản này có đầy đủ luật mới (cầu, đuốc, nhà kho, chuồng cừu + chìa khóa tím, cha sứ, bò, bánh mì, bỏ phiếu 3 bước, 3 hoạt cảnh xử tử) và phòng chơi / sảnh chờ.

**Cách hoạt động:** trình duyệt của **chủ phòng** chạy toàn bộ luật chơi; máy chủ Node chỉ lo phòng, sảnh chờ và chuyển tin. Vì vậy chủ phòng nên giữ tab game **mở và đang hiển thị** trong suốt ván (tab bị ẩn thì trình duyệt chạy chậm lại, cả phòng sẽ bị giật). Nếu chủ phòng thoát, ván kết thúc; người chơi khác thoát giữa ván thì bot chơi thay.

## Trang chủ và địa chỉ (nhánh `typhu-only`)

| Địa chỉ | Trang |
|---|---|
| `/` | Chọn trò chơi (`public/trang-chu.html`) |
| `/typhu` | Cờ Tỷ Phú: tạo phòng, vào phòng, chơi với bot. Link mời `/typhu/room/MÃ` (link cũ `/room/MÃ` vẫn dùng được) |
| `/cuop-tau/` | Cướp tàu hoàng hôn. Link mời `/cuop-tau/?phong=MÃ` |

Thêm trò mới: chép một khối `<a class="game">` trong `trang-chu.html`, đổi địa chỉ, tên, ảnh bìa trong `public/trang-chu/` và màu.

## Cướp tàu hoàng hôn (`/cuop-tau`)

Game cướp tàu theo lượt, 2–7 người online (thiếu người thì thêm bot) hoặc chơi một mình với bot. Nằm gọn trong thư mục `cuop-tau/`, dùng chung máy chủ nhưng có kênh Socket.io riêng nên không ảnh hưởng Cờ Tỷ Phú.

- Mở `http://localhost:3000/cuop-tau/`. Link mời dạng `/cuop-tau/?phong=MÃ`.
- **Luật chạy trên máy chủ** (`cuop-tau/engine.js`), khác với hai trò kia: chủ phòng thoát thì ván vẫn tiếp tục, và máy người chơi chỉ nhận những lá bài họ được thấy.
- Chủ phòng tích **Đếm giờ mỗi lượt** thì mỗi lượt có 10–180 giây, hết giờ máy chọn thay; không tích thì không có đồng hồ. Mất mạng quá 10 giây thì máy đi thay, mở lại link phòng là chơi tiếp đúng ghế.
- Phòng nằm trong bộ nhớ: máy chủ khởi động lại (kể cả khi đẩy mã mới lên Render) thì các ván đang chơi bị mất.

| Tệp | Nội dung |
|---|---|
| `cuop-tau/server.js` | Phòng chờ, đồng hồ, bot đi thay, giấu bài, nối lại |
| `cuop-tau/engine.js` | Luật chơi và bot |
| `cuop-tau/public/` | Giao diện và hình ảnh |

## Chạy trên máy

Cần Node.js 18 trở lên.

```bash
npm install
npm start
```

Mở http://localhost:3000, nhập tên, chọn avatar, rồi trong mục **Chơi qua mạng**: tạo phòng hoặc bấm **Vào** một phòng trong danh sách. Mọi người bấm **Sẵn sàng**, chủ phòng bấm **Bắt đầu ván online** (tối thiểu 5 người). Vẫn có thể chơi một mình với bot ở phần bên dưới.

Thử với ít người hơn (mở nhiều cửa sổ ẩn danh):

```bash
MIN_PLAYERS=3 npm start          # macOS / Linux
set MIN_PLAYERS=3&& npm start    # Windows (cmd)
```

Số vai theo số người: 5 người = 1 sói, tiên tri, bảo vệ, 2 dân · 6 người = 1 sói + tiên tri, bảo vệ, phù thủy, thợ săn, 1 dân · 7–9 người = 2 sói · 10 người = 3 sói.

## Chơi trong mạng LAN

Chạy `npm start` trên 1 máy, xem IP (`ipconfig` / `ip addr`), các máy khác mở `http://<IP>:3000`. Trên Windows nhớ cho Node.js qua tường lửa (Private network).

## Đưa lên mạng

- **Nhanh, miễn phí, từ máy bạn:** `cloudflared tunnel --url http://localhost:3000` rồi gửi link `https://….trycloudflare.com` cho bạn bè.
- **Render (miễn phí):** đẩy thư mục này lên GitHub → Render → New Web Service → Build `npm install`, Start `npm start`, Instance Free, Region Singapore. Thêm biến `MIN_PLAYERS` nếu muốn. Bản Free ngủ sau 15 phút không ai dùng, lần mở đầu chờ ~1 phút.

## Tệp

| Tệp | Nội dung |
|---|---|
| `server.js` | Phòng chơi, sảnh chờ (sẵn sàng / chủ phòng), chuyển tin giữa chủ phòng và người chơi |
| `public/index.html` | Toàn bộ game Ma Sói (đồ họa, luật, bot, giao diện online) |
| `public/typhu.html` | Cờ Tỷ Phú Làng (bàn cờ, luật, bot, chơi online) |
| `public/avatars.js` | Danh sách và hình 2D của 6 nhân vật (Shiba, Gấu trúc, Thỏ, Vịt, Phù thủy, Bò sữa) |
| `public/nhanvat.js` | Mô hình 3D dựng bằng Blender (Phù thủy, Bò sữa), xuất từ `blender/witch.py` và `blender/cow.py` (phần chung: `dau.py`, `cuoi.py`) |
| `public/ban3d.js` | Bàn cờ 3D: ô đất, nhà, nhân vật, xúc xắc, camera. Thêm nhân vật mới: thêm vào `AVATARS`, `AV_DRAW` (avatars.js) và `CHAR` (ban3d.js) |
| `public/vendor/three.min.js` | Thư viện Three.js 0.187.0 (MIT), chỉ gồm phần game dùng |
