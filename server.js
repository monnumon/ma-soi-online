// Ma Sói Đêm Làng — máy chủ phòng chơi (Node.js + Socket.io)
// Máy chủ chỉ lo phòng, sảnh chờ và chuyển tin; toàn bộ luật chơi chạy trên trình duyệt của chủ phòng.
const path = require('path');
const http = require('http');
const express = require('express');
const { Server } = require('socket.io');

const MIN_PLAYERS = +process.env.MIN_PLAYERS || 5;
// mỗi trò có số người tối thiểu / tối đa riêng
const GAMES = { masoi: { min: MIN_PLAYERS, max: 10 }, typhu: { min: +process.env.MIN_TYPHU || 2, max: 8 } };
const gameOf = g => 'typhu';   // bản chỉ có Cờ Tỷ Phú
const app = express();
app.use(require('./nen')(path.join(__dirname, 'public')));   // nén trang và mã nguồn cho nhẹ
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public', 'trang-chu.html')));   // trang chọn trò
app.get('/room/:code', (req, res) => res.sendFile(path.join(__dirname, 'public', 'typhu.html')));   // link mời kiểu cũ của Cờ Tỷ Phú
app.use(express.static(path.join(__dirname, 'public')));
app.get(['/typhu', '/typhu/room/:code'], (req, res) => res.sendFile(path.join(__dirname, 'public', 'typhu.html')));
const server = http.createServer(app);
const io = new Server(server, { maxHttpBufferSize: 1e6 });
require('./cuop-tau/server')(app, io);   // game Cướp tàu hoàng hôn ở /cuop-tau, kênh Socket.io riêng

const rooms = new Map();
const newCode = () => { let c; do { c = Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.floor(Math.random() * 24)]).join(''); } while (rooms.has(c)); return c; };
// tên cấm: màn hình gọi chính người chơi là "Bạn" nên không ai được đặt trùng (giữ giống public/typhu.html)
const badName = n => ['bạn', 'ban', 'you'].includes(n.normalize('NFC').toLowerCase().replace(/[^\p{L}]/gu, ''));
const clean = (s, n) => String(s || '').replace(/[<>]/g, '').trim().slice(0, n);

function info(r) { return { code: r.code, name: r.name, count: r.members.length, max: r.max, playing: r.playing, game: r.game, mode: r.opt && r.opt.mode }; }
let listT = null;
function pushList() { if (listT) return; listT = setTimeout(() => { listT = null; io.to('browse').emit('rooms', [...rooms.values()].map(info)); }, 100); }
function blocked(r) {
  const min = GAMES[r.game].min;
  const bots = r.game === 'typhu' && r.opt ? Math.min(r.opt.bots || 0, GAMES[r.game].max - r.members.length) : 0;
  if (r.members.length + bots < min) return `Cần ít nhất ${min} người (đang có ${r.members.length}${bots ? ` + ${bots} bot` : ''}).${r.game === 'typhu' ? ' Có thể tick Thêm bot.' : ''}`;
  const nr = r.members.filter(m => m.sid !== r.host && !m.ready).length;
  return nr ? `Đang chờ ${nr} người sẵn sàng.` : null;
}
function sendRoom(r) {
  for (const m of r.members) io.to(m.sid).emit('room', {
    code: r.code, name: r.name, max: r.max, min: GAMES[r.game].min, game: r.game, opt: r.opt || null, playing: r.playing, amHost: m.sid === r.host, meReady: !!m.ready, blocked: blocked(r),
    members: r.members.map(x => ({ name: x.name, avatar: x.avatar, ready: !!x.ready, host: x.sid === r.host })),
  });
  pushList();
}
function leave(sock) {
  const r = sock.data.room; if (!r) return;
  sock.data.room = null; sock.leave(r.code); sock.join('browse'); sock.emit('rooms', [...rooms.values()].map(info));
  r.members = r.members.filter(m => m.sid !== sock.id);
  if (r.playing) {
    const seat = r.seats.indexOf(sock.id);
    if (sock.id === r.host) { r.playing = false; io.to(r.code).emit('hostLeft'); r.members.forEach(m => m.ready = false); }
    else if (seat >= 0) { r.gone.push(seat); io.to(r.host).emit('left', seat); }
  }
  if (!r.members.length) { rooms.delete(r.code); pushList(); return; }
  if (r.host === sock.id) r.host = r.members[0].sid;
  sendRoom(r);
}

io.on('connection', sock => {
  sock.join('browse');
  sock.emit('rooms', [...rooms.values()].map(info));
  const enter = (r, d) => {
    if (r.playing) return 'Phòng đang chơi, hãy chờ ván sau.';
    if (r.members.length >= r.max) return `Phòng đã đủ ${r.max} người.`;
    const name = clean(d.name, 12);
    if (!name) return 'Hãy nhập tên của bạn trước.';
    if (badName(name)) return `Không được đặt tên "${name}", hãy chọn tên khác.`;
    if (r.members.some(m => m.name.toLowerCase() === name.toLowerCase())) return 'Tên này đã có người dùng trong phòng — hãy đổi tên.';
    if (sock.data.room) leave(sock);
    r.members.push({ sid: sock.id, name, avatar: clean(d.avatar, 20) || 'shiba', ready: false });
    sock.data.room = r; sock.leave('browse'); sock.join(r.code); sendRoom(r); return null;
  };
  sock.on('create', (d = {}, cb) => {
    const game = gameOf(d.game), G = GAMES[game];
    const r = { code: newCode(), game, name: clean(d.roomName, 24) || 'Phòng mới', max: Math.max(G.min, Math.min(G.max, +d.max || 8)), members: [], host: sock.id, playing: false, seats: [], gone: [], gid: 0 };
    rooms.set(r.code, r); const err = enter(r, d); if (err) rooms.delete(r.code); else r.host = sock.id; cb && cb({ err });
  });
  sock.on('join', (d = {}, cb) => {
    const r = rooms.get(clean(d.code, 4).toUpperCase()); if (!r) return cb && cb({ err: 'Không tìm thấy phòng.' });
    if (r.game !== gameOf(d.game)) return cb && cb({ err: r.game === 'typhu' ? 'Đây là phòng Cờ Tỷ Phú — hãy vào từ tab Cờ Tỷ Phú.' : 'Đây là phòng Ma Sói — hãy vào từ tab Ma Sói.', game: r.game });
    cb && cb({ err: enter(r, d) });
  });
  sock.on('leave', () => leave(sock));
  // khán giả: xem ván Cờ Tỷ Phú đang chơi (không có ghế, chỉ nhận trạng thái chủ phòng phát ra)
  const unwatch = () => { const c = sock.data.watch; if (!c) return; sock.data.watch = null; sock.leave(c); sock.join('browse'); sock.emit('rooms', [...rooms.values()].map(info)); };
  sock.on('watch', (d = {}, cb) => {
    const r = rooms.get(clean(d.code, 4).toUpperCase());
    if (!r || r.game !== 'typhu' || !r.playing) return cb && cb({ err: 'Phòng này không có ván đang chơi để xem.' });
    if (sock.data.room) leave(sock); unwatch();
    sock.data.watch = r.code; sock.leave('browse'); sock.join(r.code); io.to(r.host).emit('watcher'); cb && cb({});
  });
  sock.on('unwatch', unwatch);
  // chủ phòng đổi tùy chọn (vd. chế độ chơi) → mọi người trong phòng thấy
  sock.on('opt', (d = {}) => { const r = sock.data.room; if (!r || r.host !== sock.id || r.playing) return; r.opt = { mode: d.mode === 'honloan' ? 'honloan' : 'thuong', cash: Math.max(1000, Math.min(1e7, Math.round(+d.cash) || 15000)), rounds: [0, 20, 30, 50].includes(+d.rounds) ? +d.rounds : 30, bots: Math.max(0, Math.min(7, Math.round(+d.bots) || 0)), big: !!d.big, wait: [10, 20, 30, 40, 50, 60].includes(+d.wait) ? +d.wait : 0 }; sendRoom(r); });
  sock.on('ready', v => { const r = sock.data.room; if (!r || r.playing) return; const m = r.members.find(m => m.sid === sock.id); if (m) { m.ready = !!v; sendRoom(r); } });
  sock.on('start', (d = {}, cb) => {
    const r = sock.data.room; if (!r || r.host !== sock.id || r.playing) return cb && cb({ err: 'Chỉ chủ phòng được bắt đầu.' });
    const why = blocked(r); if (why) return cb && cb({ err: why });
    const host = r.members.find(m => m.sid === r.host), others = r.members.filter(m => m !== host);
    const seats = [host, ...others]; r.seats = seats.map(m => m.sid); r.gone = []; r.playing = true; r.gid++;
    seats.forEach((m, i) => io.to(m.sid).emit('start', { me: i, gid: r.code + r.gid, reveal: !!d.reveal, wolves: Math.max(1, Math.min(3, +d.wolves || 2)), tasks: Math.max(3, Math.min(10, +d.tasks || 7)), seats: seats.map(x => ({ name: x.name, avatar: x.avatar })) }));
    sendRoom(r); cb && cb({});
  });
  // chuyển tin trong ván: máy khách → chủ phòng, chủ phòng → máy khách
  sock.on('c2h', m => { const r = sock.data.room; if (!r || !r.playing) return; const seat = r.seats.indexOf(sock.id); if (seat > 0) io.to(r.host).emit('msg', { from: seat, m }); });
  sock.on('h2c', d => {
    const r = sock.data.room; if (!r || !r.playing || sock.id !== r.host || !d) return;
    const payload = { m: d.m || { raw: d.raw } };
    if (d.to === -1) sock.to(r.code).emit('msg', payload);
    else { const sid = r.seats[d.to]; if (sid) (d.raw ? io.to(sid).volatile : io.to(sid)).emit('msg', payload); }
  });
  sock.on('snaps', batch => {
    const r = sock.data.room; if (!r || !r.playing || sock.id !== r.host || !Array.isArray(batch)) return;
    for (const d of batch) { const sid = r.seats[d.to]; if (sid && d.raw) io.to(sid).volatile.emit('msg', { m: { raw: d.raw } }); }
  });
  sock.on('over', () => { const r = sock.data.room; if (!r || sock.id !== r.host) return; r.playing = false; r.members.forEach(m => m.ready = false); sendRoom(r); });
  sock.on('disconnect', () => { leave(sock); });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Ma Sói Đêm Làng đang chạy tại http://localhost:${PORT}`));
