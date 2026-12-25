// Vẽ avatar con vật dùng chung (chép từ index.html) — dùng cho trang Cờ Tỷ Phú
// Nhân vật nhỏ gọn: thân hạt đậu + đặc điểm từng con vật. Vẽ tại gốc (0,0) = giữa hai bàn chân.
// opts: {dead, wolf, moving, walk, face}
// Vẽ avatar con vật — giữ nguyên phong cách gốc, nâng cấp đổ bóng khối 3D
// Thêm nhân vật mới: thêm vào danh sách này, vẽ hình 2D trong AV_DRAW bên dưới (hoặc ảnh chụp trong AV_IMG) và mô hình 3D trong CHAR (ban3d.js)
const AVATARS = [
  { id: 'shiba', n: 'Shiba' }, { id: 'panda', n: 'Gấu trúc' }, { id: 'rabbit', n: 'Thỏ' }, { id: 'duck', n: 'Vịt' }, { id: 'witch', n: 'Phù thủy' }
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

// Nhân vật dựng bằng Blender: ảnh chụp sẵn (img) và lớp nơ, dải mũ (tint) để nhuộm theo màu người chơi
const AV_IMG = { witch: {
  img: 'data:image/webp;base64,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',
  tint: 'data:image/webp;base64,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' } };
function avPhoto(m, color, dead) {
  const [r, g, b] = [1, 3, 5].map(i => (parseInt(color.slice(i, i + 2), 16) / 255 * 1.05).toFixed(3));
  return 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="192" height="216"><filter id="t" color-interpolation-filters="sRGB"><feColorMatrix values="${r} 0 0 0 0 ${g} 0 0 0 0 ${b} 0 0 0 0 0 0 0 1 0"/></filter><filter id="d"><feColorMatrix type="saturate" values="${dead ? 0 : 1}"/></filter><g filter="url(#d)" opacity="${dead ? .65 : 1}"><image width="192" height="216" href="${m.img}"/><image width="192" height="216" href="${m.tint}" filter="url(#t)"/></g></svg>`);
}
const avCache = {};
function avURL(kind, color, dead) {
  const k = kind + color + dead; if (avCache[k]) return avCache[k];
  if (AV_IMG[kind]) return avCache[k] = avPhoto(AV_IMG[kind], color, dead);
  const c = document.createElement('canvas'); c.width = 96; c.height = 108; const g = c.getContext('2d');
  g.translate(48, 100); g.scale(2.6, 2.6); drawAvatar(g, kind, color, { dead, face: 1 }); return avCache[k] = c.toDataURL();
}


