// Ma Sói Đêm Làng — máy chủ phòng chơi (Node.js + Socket.io)
// Máy chủ chỉ lo phòng, sảnh chờ và chuyển tin; toàn bộ luật chơi chạy trên trình duyệt của chủ phòng.
const path = require('path');
const http = require('http');
const express = require('express');
const { Server } = require('socket.io');

const MIN_PLAYERS = +process.env.MIN_PLAYERS || 5;
const app = express();
app.use(express.static(path.join(__dirname, 'public')));
app.get('/room/:code', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
const server = http.createServer(app);
const io = new Server(server, { maxHttpBufferSize: 1e6 });

const rooms = new Map();
const newCode = () => { let c; do { c = Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.floor(Math.random() * 24)]).join(''); } while (rooms.has(c)); return c; };
const clean = (s, n) => String(s || '').replace(/[<>]/g, '').trim().slice(0, n);

function info(r) { return { code: r.code, name: r.name, count: r.members.length, max: r.max, playing: r.playing }; }
let listT = null;
function pushList() { if (listT) return; listT = setTimeout(() => { listT = null; io.to('browse').emit('rooms', [...rooms.values()].map(info)); }, 100); }
function blocked(r) {
  if (r.members.length < MIN_PLAYERS) return `Cần ít nhất ${MIN_PLAYERS} người (đang có ${r.members.length}).`;
  const nr = r.members.filter(m => m.sid !== r.host && !m.ready).length;
  return nr ? `Đang chờ ${nr} người sẵn sàng.` : null;
}
function sendRoom(r) {
  for (const m of r.members) io.to(m.sid).emit('room', {
    code: r.code, name: r.name, max: r.max, min: MIN_PLAYERS, playing: r.playing, amHost: m.sid === r.host, meReady: !!m.ready, blocked: blocked(r),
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
    const name = clean(d.name, 12) || 'Khách';
    if (r.members.some(m => m.name.toLowerCase() === name.toLowerCase())) return 'Tên này đã có người dùng trong phòng — hãy đổi tên.';
    if (sock.data.room) leave(sock);
    r.members.push({ sid: sock.id, name, avatar: clean(d.avatar, 20) || 'shiba', ready: false });
    sock.data.room = r; sock.leave('browse'); sock.join(r.code); sendRoom(r); return null;
  };
  sock.on('create', (d = {}, cb) => {
    const r = { code: newCode(), name: clean(d.roomName, 24) || 'Phòng mới', max: Math.max(MIN_PLAYERS, Math.min(10, +d.max || 8)), members: [], host: sock.id, playing: false, seats: [], gone: [], gid: 0 };
    rooms.set(r.code, r); const err = enter(r, d); if (err) rooms.delete(r.code); else r.host = sock.id; cb && cb({ err });
  });
  sock.on('join', (d = {}, cb) => { const r = rooms.get(clean(d.code, 4).toUpperCase()); cb && cb({ err: r ? enter(r, d) : 'Không tìm thấy phòng.' }); });
  sock.on('leave', () => leave(sock));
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
  sock.on('disconnect', () => leave(sock));
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Ma Sói Đêm Làng đang chạy tại http://localhost:${PORT}`));
