'use strict';
// Cướp tàu hoàng hôn: phần máy chủ, gắn vào máy chủ chung ở địa chỉ /cuop-tau (kênh Socket.io riêng cùng tên).
// Luật chạy trên máy chủ. Trình duyệt chỉ nhận những gì người đó được phép thấy, nên không xem trộm được bài úp hay bài trên tay người khác.
const path = require('path'), os = require('os'), crypto = require('crypto');
const express = require('express');
const { Game, bot, CH } = require('./engine');

const GRACE = +process.env.GRACE || 10000;        // rớt mạng quá lâu thì máy đi thay (ms)
const STALL = +process.env.STALL || 25000;        // máy người chơi đứng hình quá lâu thì vẫn bắt đầu đếm giờ (ms)
const EMPTY = +process.env.EMPTY || 10 * 60000;   // phòng không còn ai thì giữ lại bao lâu (ms)
const DEAF = +process.env.DEAF || 14000;         // không trả lời nhịp hỏi thăm quá lâu thì coi như rớt mạng (ms)
const TICK = 500, MAX_ROOMS = 300, IDS = Object.keys(CH);
const never = new Promise(() => {});

const lan = () => Object.values(os.networkInterfaces()).flat().filter(a => a && a.family === 'IPv4' && !a.internal).map(a => a.address);
let nsp = null;

// ---------- phòng ----------
const rooms = new Map();
const AB = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = () => { let c; do c = Array.from({ length: 5 }, () => AB[crypto.randomInt(AB.length)]).join(''); while (rooms.has(c)); return c; };
const cleanName = s => String(s ?? '').normalize('NFC').replace(/[<>&"'`\\\p{C}]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14);
const cleanTok = s => typeof s === 'string' && /^[\w-]{16,64}$/.test(s) ? s : null;
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const usual = n => Math.round((n * 1250 + 1000) / 500) * 500;

const list = () => [...rooms.values()].filter(r => r.m.some(x => x.on)).map(r => ({ code: r.code, host: r.host?.name || '', n: r.m.length, max: IDS.length, playing: r.playing }));
let listT = null;
const pushList = () => { if (!listT) listT = setTimeout(() => { listT = null; if (nsp) nsp.to('xem').emit('rooms', list()); }, 100); };

class Room {
  constructor(code) { this.code = code; this.m = []; this.cfg = { bots: 2, cars: 0, cash: 0, timer: true, sec: 45, quest: false }; this.g = null; this.playing = false; this.emptyAt = Date.now(); this.qid = 0; }
  get host() { return this.m.find(x => x.host); }
  total() { return this.m.length + this.bots(); }
  bots() { return Math.min(this.cfg.bots, IDS.length - this.m.length); }
  cars() { return this.cfg.cars || Math.max(3, this.total()); }
  cash() { const c = this.cars(); return this.cfg.cash ? Math.min(c * 3500 + 2000, Math.max(c * 500 + 1000, this.cfg.cash)) : usual(c); }
  // vì sao chưa bắt đầu được (rỗng = được)
  why() {
    if (this.playing) return 'Ván đang chơi.';
    if (this.total() < 2) return 'Cần ít nhất 2 người, tính cả bot.';
    const w = this.m.filter(x => !x.host && !(x.ready && x.on));
    return w.length ? 'Đang chờ ' + w.map(x => x.name).join(', ') + ' sẵn sàng.' : '';
  }
  send(m, ev, d) { if (m.sock) m.sock.emit(ev, d); }
  all(ev, d) { for (const m of this.m) this.send(m, ev, d); }
  lobby() {
    const base = { code: this.code, max: IDS.length, playing: this.playing, why: this.why(), lan: lan()[0] || '', cfg: { bots: this.bots(), maxBots: IDS.length - this.m.length, cars: this.cars(), cash: this.cash(), timer: this.cfg.timer, sec: this.cfg.sec, quest: this.cfg.quest } };
    const list = this.m.map(x => ({ id: x.id, name: x.name, ch: x.ch, ready: x.ready, host: !!x.host, on: x.on, seat: x.seat }));
    for (const m of this.m) this.send(m, 'room', { ...base, players: list, you: m.id });
    pushList();
  }
  add(sock, name, tok) {
    const used = new Set(this.m.map(x => x.ch)), m = { id: crypto.randomBytes(6).toString('hex'), tok, name, ch: IDS.find(c => !used.has(c)), ready: false, host: !this.m.length, on: true, seat: -1, sock, atT: Date.now(), miss: 0 };
    let n = name, k = 2; while (this.m.some(x => x.name === n)) n = name.slice(0, 11) + ' ' + k++; m.name = n;
    this.m.push(m); return m;
  }
  fixHost() { if (!this.m.some(x => x.host && x.on)) { const n = this.m.find(x => x.on); if (n) { this.m.forEach(x => x.host = false); n.host = true; n.ready = false; } } }
  drop(m) { // rời hẳn: ghế trong ván giao cho máy
    this.m = this.m.filter(x => x !== m); if (!this.m.some(x => x.host) && this.m[0]) this.m[0].host = true; this.fixHost();
    if (this.q && this.q.m === m) this.auto('đã rời ván, máy đi thay');
    if (!this.m.length) return this.close(); this.lobby();
  }
  close() { this.dead = true; clearInterval(this.iv); rooms.delete(this.code); pushList(); }
  offline(m) {
    m.on = false; m.sock = null; m.offAt = Date.now();
    if (!this.m.some(x => x.on)) this.emptyAt = Date.now();
    if (!this.playing) this.fixHost();
    this.lobby();
  }
  online(m, sock) {
    if (this.q && !this.m.some(x => x.on)) { this.q.end = 0; this.q.t0 = Date.now(); } // cả phòng vừa trở lại: đếm giờ lại từ đầu
    m.on = true; m.sock = sock; m.atT = m.hear = Date.now(); this.fixHost(); this.lobby();
    if (this.playing && m.seat >= 0) this.sync(m);
    if (this.wake) { const w = this.wake; this.wake = null; w(); }
  }

  // ---------- ván đấu ----------
  start() {
    this.m = this.m.filter(x => x.on);
    const free = shuffle(IDS.filter(c => !this.m.some(x => x.ch === c))).slice(0, this.bots()), ids = shuffle([...this.m.map(x => x.ch), ...free]);
    this.names = ids.map(c => this.m.find(x => x.ch === c)?.name || CH[c].n);
    this.m.forEach(x => { x.seat = ids.indexOf(x.ch); x.ready = false; x.miss = 0; x.atT = x.hear = Date.now(); });
    this.playing = true; this.seq = 0; this.q = null; this.lastE = null; this.deco = crypto.randomInt(1e6);
    const me = this, g = this.g = new Game({ ids, seed: crypto.randomInt(2 ** 31), cars: this.cars(), cash: this.cash(), quest: this.cfg.quest, ask: (p, t, o) => me.ask(g, p, t, o), emit: (t, d) => me.emit(g, t, d) });
    g.name = p => this.names[p.i];
    let k = 0; for (const l of [...g.loot.flat(2), ...g.p.flatMap(p => p.loot)]) l.id = ++k;
    this.lobby();
    for (const m of this.m) this.sync(m, true);
    this.iv = setInterval(() => this.tick(), TICK);
    g.run().then(() => this.over(g)).catch(e => { console.error('Lỗi trong ván', e); this.all('toast', 'Ván bị lỗi, xin tạo ván mới.'); this.over(g); });
  }
  over(g) { if (this.g !== g) return; clearInterval(this.iv); this.playing = false; this.q = null; this.m = this.m.filter(x => x.on || Date.now() - x.offAt < 60000); if (!this.m.length) return this.close(); this.fixHost(); this.lobby(); }
  seat(i) { return this.m.find(x => x.seat === i); }
  // những gì người ngồi ghế v được thấy
  view(g, v) {
    const own = (l, i) => i === v ? [l.id, l.t, l.v] : [l.id, l.t];
    return {
      round: g.round, turn: g.turn, cur: g.cur, phase: g.phase, active: g.active, marshal: g.marshal, last: g.last, total: g.total, quest: g.quest,
      rounds: g.rounds.slice(0, g.round + 1),
      p: g.p.map(q => { const m = this.seat(q.i); return { id: q.id, i: q.i, n: this.names[q.i], bot: !m, off: !!m && !m.on, car: q.car, lvl: q.lvl, ammo: q.ammo, hits: q.hits, nv: q.nv, deck: q.deck.length, hand: q.i === v ? [...q.hand] : q.hand.length, loot: q.loot.map(l => own(l, q.i)) }; }),
      loot: g.loot.map(c => c.map(l => l.map(x => [x.id, x.t]))),
      pile: g.pile.map(x => ({ p: x.p, down: x.down, c: x.down && x.p !== v ? null : x.c })),
      ...(g.phase === 'end' && g.result ? { left: g.left(), result: g.result.map(r => ({ p: r.p.i, loot: r.loot, bonus: r.bonus, quest: r.quest, sum: r.sum })) } : {}),
    };
  }
  // đổi dữ liệu của luật thành dạng gửi được, bỏ phần bí mật
  pack(g, t, d, v) {
    const o = {}, isP = x => x && typeof x === 'object' && g.p.includes(x);
    for (const k in d) { const x = d[k]; if (typeof x === 'function' || x === undefined) continue; o[k] = isP(x) ? { P: x.i } : Array.isArray(x) && x.length && x.every(isP) ? { PS: x.map(q => q.i) } : x && typeof x === 'object' && x.id && x.t && 'v' in x ? { L: [x.id, x.t] } : x; }
    if (t === 'planned' && d.down && d.p.i !== v) o.c = null;
    if (t === 'drew') o.got = d.p.i === v ? d.got : d.got.length;
    if (t === 'hurt') o.src = d.p.got.at(-1);
    if (t === 'fx' && 'ps' in d && !d.ps.length) o.ps = { PS: [] };
    return o;
  }
  async emit(g, t, d) {
    if (this.dead || this.g !== g) return never;
    const k = ++this.seq;
    for (const m of this.m) if (m.seat >= 0 && m.sock) m.sock.emit('ev', { k, t, d: this.pack(g, t, d, m.seat), s: this.view(g, m.seat) });
  }
  sync(m, fresh) {
    m.atT = Date.now();
    this.send(m, 'sync', { fresh: !!fresh, me: m.ch, deco: this.deco, s: this.view(this.g, m.seat), k: this.seq });
    if (this.q) this.tell(m);
  }
  tell(m) { // báo đang chờ ai, và hỏi nếu tới lượt người này
    const q = this.q, base = { id: q.id, p: q.p, turn: q.g.turn, type: q.type, left: q.end ? Math.max(0, q.end - Date.now()) : 0, sec: this.secs(q.m) };
    this.send(m, 'ask', m === q.m ? { ...base, opts: q.opts } : base);
  }
  secs(m) { return !this.cfg.timer ? 0 : m && m.miss >= 2 ? Math.min(10, this.cfg.sec) : this.cfg.sec; } // bỏ lượt 2 lần liền thì chỉ chờ 10 giây
  async ask(g, p, type, opts) {
    if (!this.seat(p.i)) return bot(g, p, type, opts);
    while (!this.dead && !this.m.some(x => x.on)) await new Promise(r => this.wake = r); // cả phòng rớt mạng thì ván đứng chờ
    if (this.dead || this.g !== g) return never;
    const m = this.seat(p.i); if (!m || (!m.on && Date.now() - m.offAt > GRACE)) return bot(g, p, type, opts);
    return new Promise(res => { this.q = { id: ++this.qid, m, p: p.i, type, opts, res, t0: Date.now(), end: 0, g, pl: p }; for (const x of this.m) if (x.seat >= 0) this.tell(x); });
  }
  clock() { const q = this.q, s = this.secs(q.m); if (q.end || !s) return; q.end = Date.now() + s * 1000; this.all('clock', { id: q.id, left: s * 1000, sec: s }); }
  settle(i) { const q = this.q; if (!q) return; this.q = null; this.all('done', { id: q.id }); q.res(i); }
  async auto(why) { const q = this.q; if (!q) return; const i = bot(q.g, q.pl, q.type, q.opts); this.q = null; this.all('done', { id: q.id }); await this.emit(q.g, 'msg', { p: q.pl, m: why }); q.res(i); }
  // hỏi thăm từng máy, để biết ngay ai rớt mạng đột ngột mà không phải chờ Socket.io hết hạn
  pulse(now) {
    if (now - (this.pt || 0) < 4000) return; this.pt = now;
    for (const m of this.m) if (m.sock) {
      if (now - m.hear > DEAF) { const o = m.sock; this.offline(m); o.disconnect(true); continue; }
      m.sock.emit('hi', () => { m.hear = Date.now(); });
    }
  }
  tick() {
    const now = Date.now(); this.pulse(now);
    if (!this.m.some(x => x.on)) { if (now - this.emptyAt > EMPTY) this.close(); return; }
    const q = this.q; if (!q) return;
    if (!q.m.on) { if (now - Math.max(q.m.offAt, 0) > GRACE) this.auto('mất mạng, máy đi thay'); return; }
    if (!q.end) { if (now - Math.max(q.m.atT, q.t0) > STALL || now - q.t0 > 240000) this.clock(); return; }
    if (now > q.end + 700) { q.m.miss++; this.auto('hết giờ, máy chọn thay'); }
  }
}
setInterval(() => {
  const now = Date.now();
  for (const r of [...rooms.values()]) {
    if (!r.m.some(x => x.on)) { if (now - r.emptyAt > EMPTY) r.close(); continue; }
    if (!r.playing) for (const m of r.m.filter(x => !x.on && now - x.offAt > 60000)) r.drop(m); // ở phòng chờ mà mất mạng quá 1 phút thì nhường chỗ
  }
}, 10000).unref();

// ---------- kết nối ----------
function connect(sock) {
  sock.join('xem'); sock.emit('rooms', list());
  let room = null, me = null, hits = 0; const iv = setInterval(() => hits = 0, 5000);
  const on = (ev, f) => sock.on(ev, (d, cb) => { // chặn gửi dồn dập và dữ liệu hỏng
    if (++hits > 150) return; if (typeof d === 'function') { cb = d; d = {}; }
    try { f(d && typeof d === 'object' ? d : {}, typeof cb === 'function' ? cb : () => {}); } catch (e) { console.error('Lỗi', ev, e); }
  });
  const enter = (r, m, cb) => { if (m.sock && m.sock !== sock) { m.sock.emit('kicked', 'Bạn đã mở phòng này ở một cửa sổ khác.'); const o = m.sock; m.sock = null; o.disconnect(true); } room = r; me = m; sock.leave('xem'); cb({ ok: 1, code: r.code, tok: m.tok, live: r.playing && m.seat >= 0 }); r.online(m, sock); };
  const alive = () => room && !room.dead && me && room.m.includes(me) && me.sock === sock;

  on('create', (d, cb) => {
    if (alive()) return cb({ err: 'Bạn đang ở trong một phòng.' });
    const name = cleanName(d.name); if (!name) return cb({ err: 'Hãy nhập tên của bạn.' });
    if (rooms.size >= MAX_ROOMS) return cb({ err: 'Máy chủ đang đầy phòng, thử lại sau.' });
    const r = new Room(newCode()); rooms.set(r.code, r); enter(r, r.add(sock, name, crypto.randomUUID()), cb);
  });
  on('join', (d, cb) => {
    if (alive()) return cb({ err: 'Bạn đang ở trong một phòng.' });
    const r = rooms.get(String(d.code || '').toUpperCase().trim()); if (!r) return cb({ err: 'Không có phòng này, hoặc phòng đã đóng.', gone: 1 });
    const back = r.m.find(x => x.tok === cleanTok(d.tok)) || r.m.find(x => !x.on && x.tok === cleanTok(d.old)); if (back) return enter(r, back, cb); // vào lại đúng ghế cũ
    if (d.only) return cb({ err: 'Bạn không còn ở trong phòng này.', gone: 1 });
    const name = cleanName(d.name); if (!name) return cb({ err: 'Hãy nhập tên của bạn.' });
    if (r.m.length >= IDS.length) return cb({ err: `Phòng đã đủ ${IDS.length} người.` });
    enter(r, r.add(sock, name, crypto.randomUUID()), cb);
  });
  on('char', d => { if (!alive() || !IDS.includes(d.ch) || room.m.some(x => x !== me && x.ch === d.ch) || (room.playing && me.seat >= 0)) return; me.ch = d.ch; room.lobby(); });
  on('ready', d => { if (!alive() || me.host) return; me.ready = !!d.on; room.lobby(); });
  on('cfg', d => {
    if (!alive() || !me.host || room.playing) return; const c = room.cfg, n = (x, a, b) => Number.isFinite(+x) ? Math.min(b, Math.max(a, Math.round(+x))) : null;
    if ('bots' in d && n(d.bots, 0, IDS.length - 1) != null) c.bots = n(d.bots, 0, IDS.length - 1);
    if ('cars' in d && n(d.cars, 2, 8) != null) c.cars = n(d.cars, 2, 8);
    if ('cash' in d && n(d.cash, 0, 30000) != null) c.cash = Math.round(n(d.cash, 2000, 30000) / 500) * 500;
    if ('timer' in d) c.timer = !!d.timer;
    if ('quest' in d) c.quest = !!d.quest;
    if ('sec' in d && n(d.sec, 10, 180) != null) c.sec = n(d.sec, 10, 180);
    room.lobby();
  });
  on('kick', d => { if (!alive() || !me.host || room.playing) return; const m = room.m.find(x => x.id === d.id && x !== me); if (!m) return; room.send(m, 'kicked', 'Chủ phòng đã mời bạn ra khỏi phòng.'); m.sock = null; room.drop(m); });
  on('start', (d, cb) => { if (!alive() || !me.host) return; const w = room.why(); if (w) return cb({ err: w }); cb({ ok: 1 }); room.start(); });
  on('at', d => { if (alive()) me.atT = Date.now(); });
  on('seen', d => { if (alive() && room.q && room.q.m === me && room.q.id === d.id) room.clock(); });
  on('pick', d => { if (alive() && room.q && room.q.m === me && room.q.id === d.id && Number.isInteger(d.i) && d.i >= 0 && d.i < room.q.opts.length) { me.miss = 0; room.settle(d.i); } });
  on('leave', (d, cb) => { if (alive()) { const r = room, m = me; room = me = null; m.sock = null; r.drop(m); } sock.join('xem'); sock.emit('rooms', list()); cb({ ok: 1 }); });
  sock.on('disconnect', () => { clearInterval(iv); if (alive()) room.offline(me); });
}

module.exports = (app, io) => {
  const pub = path.join(__dirname, 'public');
  // hình có mã phiên bản (?v=...) thì trình duyệt giữ luôn, lần sau vào không phải tải lại
  app.use('/cuop-tau/img', express.static(path.join(pub, 'img'), { maxAge: '1h', setHeaders: res => { if (res.req.query.v) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable'); } }));
  app.use('/cuop-tau', express.static(pub));
  nsp = io.of('/cuop-tau'); nsp.on('connection', connect);
};
