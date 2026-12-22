# Cờ Tỷ Phú Việt Nam — bản chơi online

Cờ tỷ phú 2–8 người trên trình duyệt, chơi online theo phòng hoặc chơi với 1–7 bot. Link mời dạng `/typhu/room/MÃ`.

**Cách hoạt động:** trình duyệt của **chủ phòng** chạy toàn bộ luật chơi; máy chủ Node chỉ lo phòng, sảnh chờ và chuyển tin. Vì vậy chủ phòng nên giữ tab game **mở và đang hiển thị** trong suốt ván. Nếu chủ phòng thoát, ván kết thúc; người chơi khác thoát giữa ván thì bot chơi thay.

## Chạy trên máy

Cần Node.js 18 trở lên.

```bash
npm install
npm start
```

Mở http://localhost:3000, nhập tên, chọn avatar, rồi tạo phòng hoặc bấm **Vào** một phòng trong danh sách. Mọi người bấm **Sẵn sàng**, chủ phòng bấm **Bắt đầu ván online**. Biến `MIN_TYPHU` đổi số người tối thiểu (mặc định 2, tính cả bot).

## Chơi trong mạng LAN

Chạy `npm start` trên 1 máy, xem IP (`ipconfig` / `ip addr`), các máy khác mở `http://<IP>:3000`. Trên Windows nhớ cho Node.js qua tường lửa (Private network).

## Đưa lên mạng

- **Nhanh, miễn phí, từ máy bạn:** `cloudflared tunnel --url http://localhost:3000` rồi gửi link `https://….trycloudflare.com` cho bạn bè.
- **Render (miễn phí):** Build `npm install`, Start `npm start`, Instance Free, Region Singapore. Bản Free ngủ sau 15 phút không ai dùng, lần mở đầu chờ khoảng 1 phút.

## Tệp

| Tệp | Nội dung |
|---|---|
| `server.js` | Phòng chơi, sảnh chờ, chuyển tin giữa chủ phòng và người chơi |
| `public/typhu.html` | Toàn bộ game (bàn cờ, luật, bot, chơi online) |
| `public/avatars.js` | Vẽ nhân vật |
