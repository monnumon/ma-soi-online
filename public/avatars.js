// Vẽ avatar con vật dùng chung (chép từ index.html) — dùng cho trang Cờ Tỷ Phú
// Nhân vật nhỏ gọn: thân hạt đậu + đặc điểm từng con vật. Vẽ tại gốc (0,0) = giữa hai bàn chân.
// opts: {dead, wolf, moving, walk, face}
// Vẽ avatar con vật — giữ nguyên phong cách gốc, nâng cấp đổ bóng khối 3D
// Thêm nhân vật mới: thêm vào danh sách này, vẽ hình 2D trong AV_DRAW bên dưới và mô hình 3D trong CHAR (ban3d.js)
const AVATARS = [
  { id: 'shiba', n: 'Shiba' }, { id: 'panda', n: 'Gấu trúc' }, { id: 'rabbit', n: 'Thỏ' }, { id: 'duck', n: 'Vịt' }
];
const AV_RAWCOLOR = new Set(['shiba', 'rabbit']);
const AV_INK = '#1c1a22';

function avShade(h, f) {
  if (!h || h[0] !== '#') return h || '#888888';
  const n = parseInt(h.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v =>
    Math.max(0, Math.min(255, Math.round(f > 1 ? v + (255 - v) * (f - 1) : v * f)))
  );
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}
// Tạo gradient khối cầu 3D từ màu phẳng gốc
function avGrad3D(g, x, y, r, color) {
  const gr = g.createRadialGradient(x - r * 0.32, y - r * 0.35, r * 0.08, x, y, r * 1.15);
  gr.addColorStop(0, avShade(color, 1.38));
  gr.addColorStop(0.55, color);
  gr.addColorStop(1, avShade(color, 0.62));
  return gr;
}
function avBody(g) {
  g.beginPath(); g.moveTo(-11, -9); g.quadraticCurveTo(-11, -30, 0, -30);
  g.quadraticCurveTo(11, -30, 11, -9); g.quadraticCurveTo(11, -1, 0, -1);
  g.quadraticCurveTo(-11, -1, -11, -9); g.closePath();
}
function avEll(g, x, y, rx, ry, fill, stroke, lw = 1, is3d = false) {
  g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7);
  if (fill) {
    g.fillStyle = (is3d && typeof fill === 'string' && fill[0] === '#') ? avGrad3D(g, x, y, Math.max(rx, ry), fill) : fill;
    g.fill();
  }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
}
function avTri(g, pts, fill, stroke) {
  g.beginPath(); g.moveTo(...pts[0]); for (const p of pts.slice(1)) g.lineTo(...p); g.closePath();
  g.fillStyle = fill; g.fill();
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1.1; g.stroke(); }
}
function avClip(g, fn) { g.save(); avBody(g); g.clip(); fn(); g.restore(); }
function avLine(g, pts, w = 1, col = AV_INK) {
  g.beginPath(); g.moveTo(...pts[0]); for (const p of pts.slice(1)) g.lineTo(...p);
  g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.stroke();
}

function avEyes(g, o, pts, style) {
  for (let i = 0; i < pts.length; i++) {
    const [x, y] = pts[i];
    if (o.dead) { avLine(g, [[x - 1.6, y - 1.6], [x + 1.6, y + 1.6]], 1.1); avLine(g, [[x + 1.6, y - 1.6], [x - 1.6, y + 1.6]], 1.1); continue; }
    if (o.wolf) { g.shadowColor = '#ff2020'; g.shadowBlur = 6; avEll(g, x, y, 1.8, 1.8, '#ff3030'); g.shadowBlur = 0; continue; }
    if (style === 'dot') { avEll(g, x, y, 1.6, 1.8, AV_INK); avEll(g, x - .5, y - .6, .55, .55, '#fff'); }
    if (style === 'round') { avEll(g, x, y, 2.3, 2.5, AV_INK); avEll(g, x - .7, y - .8, .85, .85, '#fff'); avEll(g, x + .8, y + .7, .38, .38, 'rgba(255,255,255,.7)'); }
    if (style === 'derp') { avEll(g, x, y, 2.8, 3, '#fff', AV_INK, .8, true); const d = i ? [1, 1] : [-1, -1.1]; avEll(g, x + d[0], y + d[1], .9, 1, AV_INK); avEll(g, x + d[0] - .3, y + d[1] - .3, .3, .3, '#fff'); }
    if (style === 'amber') { avEll(g, x, y, 2.4, 2.6, '#fff', AV_INK, .7, true); avEll(g, x, y + .2, 1.8, 1.9, '#d6a23a', null, 0, true); avEll(g, x, y + .2, .8, 1, AV_INK); avEll(g, x - .7, y - .7, .65, .65, '#fff'); }
    if (style === 'happy') { g.beginPath(); g.arc(x, y + 1, 1.9, Math.PI * 1.1, Math.PI * 1.9); g.strokeStyle = AV_INK; g.lineWidth = 1.1; g.stroke(); }
    if (style === 'lazy') { avEll(g, x, y, 1.7, 1.9, AV_INK); avEll(g, x - .5, y - .6, .45, .45, '#fff'); avLine(g, [[x - 2.2, y - 1], [x + 2.2, y - 1]], 1.2); }
  }
}
function avFangs(g, x, y) { avTri(g, [[x - 1.8, y], [x - 1, y + 2.2], [x - .2, y]], '#fff'); avTri(g, [[x + .2, y], [x + 1, y + 2.2], [x + 1.8, y]], '#fff'); }
function avWhiskers(g, cx, cy) { for (const s of [-1, 1]) for (const dy of [-.8, .8]) avLine(g, [[cx + s * 2.5, cy + dy * .3], [cx + s * 7.5, cy + dy * 1.6]], .45); }

const AV_DRAW = {
  shiba(g, c, f, o) {
    for (const s of [-1, 1]) { avTri(g, [[s * 9.5, -25], [s * 9, -36], [s * 2.5, -29]], avGrad3D(g, s * 7, -30, 8, c), AV_INK); avTri(g, [[s * 8.2, -27], [s * 8.2, -33], [s * 4.2, -29]], '#fbe9cf'); }
    return { body: c, after() {
      avClip(g, () => { avEll(g, f * 1.5, -11, 8, 6.3, '#fbe9cf', null, 0, true); avEll(g, 0, -3, 6, 4, '#fbe9cf', null, 0, true); });
      avEll(g, f * 1.5 - 3 + f, -19.6, 1, .6, '#fbe9cf'); avEll(g, f * 1.5 + 3 + f, -19.6, 1, .6, '#fbe9cf');
      avEyes(g, o, [[f * 1.5 - 3 + f, -16.5], [f * 1.5 + 3 + f, -16.5]], 'dot');
      avEll(g, f * 4.2, -12.6, 1.7, 1.3, AV_INK); avEll(g, f * 4.2 - .5, -13, .45, .3, 'rgba(255,255,255,.7)');
      if (o.wolf) avFangs(g, f * 3.5, -10.6); else avLine(g, [[f * 4.2 - 2.4, -10.2], [f * 4.2, -9.4], [f * 4.2 + 2.4, -10.2]], .8);
    } };
  },
  duck(g, c, f, o) {
    for (const a of [-.5, 0, .5]) { g.save(); g.translate(0, -29); g.rotate(a); avEll(g, 0, -3, 1.3, 3, c, AV_INK, .7, true); g.restore(); }
    return { body: '#fbfaf6', feet: '#f3982c', after() {
      avClip(g, () => { g.fillStyle = avGrad3D(g, 0, -9.5, 12, c); g.fillRect(-12, -11, 24, 3.4); avEll(g, -9, -6, 2.4, 4, '#e7e5df', null, 0, true); });
      g.fillStyle = c; g.beginPath(); g.moveTo(4, -8.5); g.lineTo(7.5, -3); g.lineTo(5, -2.5); g.lineTo(3, -8); g.fill();
      avEyes(g, o, [[f * 1 - 3.6, -20], [f * 1 + 3.6, -20]], 'round');
      g.beginPath(); g.ellipse(f * 3.5, -15, 6.5, 2.6, 0, 0, 7); g.fillStyle = avGrad3D(g, f * 3.5, -15.5, 6.5, '#f3982c'); g.fill(); g.strokeStyle = AV_INK; g.lineWidth = .8; g.stroke();
      avLine(g, [[f * 3.5 - 5.5, -15], [f * 3.5 + 6, -15.3]], .5);
      if (o.wolf) avFangs(g, f * 3, -12.6);
    } };
  },
  rabbit(g, c, f, o) {
    for (const s of [-1, 1]) { g.save(); g.translate(s * 4.6, -35); g.rotate(s * .16); avEll(g, 0, 0, 2.9, 8.2, c, AV_INK, 1, true); avEll(g, 0, .6, 1.3, 5.6, '#f4b9c0', null, 0, true); g.restore(); }
    return { body: c, after() {
      avClip(g, () => { avEll(g, f * 1.5, -12, 7.8, 6.2, '#fbf3e6', null, 0, true); avEll(g, 0, -3.5, 6, 4.5, '#fbf3e6', null, 0, true); });
      const ex = f * 1.5;
      avEyes(g, o, [[ex - 3.5, -18.2], [ex + 3.5, -18.2]], 'round');
      avEll(g, ex, -14.4, 1.4, 1, '#f08a9a', null, 0, true);
      avLine(g, [[ex - 1.8, -12.6], [ex, -13.4], [ex + 1.8, -12.6]], .6);
      if (o.wolf) avFangs(g, ex, -12.6); else { g.fillStyle = '#fff'; g.fillRect(ex - 1.1, -13, 2.2, 1.9); g.strokeStyle = AV_INK; g.lineWidth = .4; g.strokeRect(ex - 1.1, -13, 2.2, 1.9); }
      avWhiskers(g, ex, -14);
    } };
  },
  panda(g, c, f, o) {
    for (const s of [-1, 1]) avEll(g, s * 8.4, -28, 3.8, 3.6, '#24222a', AV_INK, .8, true);
    return { body: '#fbfaf6', feet: '#24222a', after() {
      avClip(g, () => { avEll(g, -11, -9, 4, 6.5, '#24222a', null, 0, true); avEll(g, 11, -9, 4, 6.5, '#24222a', null, 0, true); g.fillStyle = avGrad3D(g, 0, -10, 12, c); g.fillRect(-12, -11.6, 24, 3); });
      g.fillStyle = c; g.beginPath(); g.moveTo(-4, -9); g.lineTo(-7.5, -3.5); g.lineTo(-5, -3); g.lineTo(-3, -8.5); g.fill();
      const ex = f * 1.5;
      for (const s of [-1, 1]) { g.save(); g.translate(ex + s * 3.7, -18); g.rotate(s * -.45); avEll(g, 0, 0, 2.6, 3.6, '#24222a', null, 0, true); g.restore(); }
      for (const s of [-1, 1]) { const x = ex + s * 3.7, y = -18.2;
        if (o.dead) { avLine(g, [[x - 1.3, y - 1.3], [x + 1.3, y + 1.3]], .9, '#fff'); avLine(g, [[x + 1.3, y - 1.3], [x - 1.3, y + 1.3]], .9, '#fff'); }
        else if (o.wolf) { g.shadowColor = '#ff2020'; g.shadowBlur = 6; avEll(g, x, y, 1.4, 1.4, '#ff3030'); g.shadowBlur = 0; }
        else { avEll(g, x, y, 1.2, 1.3, '#fff'); avEll(g, x + .2, y + .2, .6, .7, AV_INK); avEll(g, x - .2, y - .3, .3, .3, '#fff'); } }
      avEll(g, ex, -13.6, 1.6, 1.1, '#24222a'); avEll(g, ex - .4, -13.9, .45, .28, 'rgba(255,255,255,.6)');
      if (o.wolf) avFangs(g, ex, -12); else avLine(g, [[ex - 1.7, -11.8], [ex, -12.6], [ex + 1.7, -11.8]], .6);
    } };
  },
};

function drawAvatar(g, kind, color, o = {}) {
  const f = o.face || 1, d = AV_DRAW[kind] || AV_DRAW.shiba;
  g.save();
  if (o.dead) {
    g.fillStyle = 'rgba(150,0,0,.55)'; g.beginPath(); g.ellipse(0, 0, 18, 8, 0, 0, 7); g.fill();
    g.rotate(Math.PI / 2 * f); g.translate(4, 4);
  } else {
    // Bóng đổ 3D mềm dưới chân
    const sh = g.createRadialGradient(0, 1, 1, 0, 1, 13);
    sh.addColorStop(0, 'rgba(0,0,0,.48)'); sh.addColorStop(0.6, 'rgba(0,0,0,.22)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = sh; g.beginPath(); g.ellipse(0, 1.5, 13, 4.5, 0, 0, 7); g.fill();
  }
  const bob = o.moving && !o.dead ? -Math.abs(Math.sin(o.walk || 0)) * 2.5 : 0;
  g.save(); g.translate(0, bob); const spec = d.call(AV_DRAW, g, color, f, o); g.restore();
  const feet = spec.feet || avShade(spec.body.startsWith('#') ? spec.body : '#888888', .55);
  if (!o.dead) {
    const s = o.moving ? Math.sin(o.walk || 0) * 3 : 0;
    for (const x of [-5 + s, 5 - s]) { avEll(g, x, -2, 4, 3, feet, AV_INK, .8, true); }
  }
  g.translate(0, bob);
  // Thân hạt đậu đổ khối cầu 3D
  avBody(g);
  const bCol = o.dead ? avShade(spec.body, .82) : spec.body;
  g.fillStyle = avGrad3D(g, -2, -16, 17, bCol);
  g.fill();
  g.strokeStyle = AV_INK; g.lineWidth = 1.1; g.stroke();
  // Đổ bóng khối tối bên phải + vệt sáng bóng (specular highlight) góc trên trái
  avClip(g, () => {
    const ao = g.createLinearGradient(-11, -15, 11, -15);
    ao.addColorStop(0, 'rgba(255,255,255,.16)'); ao.addColorStop(0.5, 'rgba(0,0,0,0)'); ao.addColorStop(1, 'rgba(0,0,0,.22)');
    g.fillStyle = ao; g.fillRect(-12, -31, 24, 32);
    const bot = g.createLinearGradient(0, -10, 0, -1);
    bot.addColorStop(0, 'rgba(0,0,0,0)'); bot.addColorStop(1, 'rgba(0,0,0,.20)');
    g.fillStyle = bot; g.fillRect(-12, -10, 24, 10);
  });
  spec.after();
  // Đốm sáng phản quang nhẹ trên đỉnh đầu tạo cảm giác đồ chơi 3D
  if (!o.dead) {
    avClip(g, () => {
      g.save(); g.translate(-4.2, -23.5); g.rotate(-0.45);
      g.fillStyle = 'rgba(255,255,255,.26)';
      g.beginPath(); g.ellipse(0, 0, 4.2, 2.1, 0, 0, 7); g.fill();
      g.restore();
    });
  }
  g.restore();
}

const avCache = {};
function avURL(kind, color, dead) {
  const k = kind + color + dead; if (avCache[k]) return avCache[k];
  const c = document.createElement('canvas'); c.width = 96; c.height = 108; const g = c.getContext('2d');
  g.translate(48, 100); g.scale(2.6, 2.6); drawAvatar(g, kind, color, { dead, face: 1 }); return avCache[k] = c.toDataURL();
}


