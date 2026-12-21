// Vẽ avatar con vật dùng chung (chép từ index.html) — dùng cho trang Cờ Tỷ Phú
// Nhân vật nhỏ gọn: thân hạt đậu + đặc điểm từng con vật. Vẽ tại gốc (0,0) = giữa hai bàn chân.
// opts: {dead, wolf, moving, walk, face}
// Vẽ avatar con vật — giữ nguyên phong cách gốc, nâng cấp đổ bóng khối 3D
const AVATARS = [
  { id: 'shiba', n: 'Shiba' }, { id: 'cow', n: 'Bò' }, { id: 'catHuh', n: 'Mèo "Huh"' }, { id: 'catLaugh', n: 'Mèo cười' },
  { id: 'horse', n: 'Ngựa' }, { id: 'mouse', n: 'Chuột' }, { id: 'pig', n: 'Heo' }, { id: 'lion', n: 'Sư tử' }, { id: 'duck', n: 'Vịt' },
  { id: 'rabbit', n: 'Thỏ' }, { id: 'sheep', n: 'Cừu' }, { id: 'tiger', n: 'Cọp' }, { id: 'panda', n: 'Gấu trúc' }, { id: 'fox', n: 'Cáo' },
  { id: 'doraemon', n: 'Doraemon' }, { id: 'gokuKid', n: 'Goku' }, { id: 'oggy', n: 'Oggy' },
  { id: 'giorno', n: 'Giorno Giovanna' }, { id: 'jotaro', n: 'Jotaro' }, { id: 'dio', n: 'Dio' },
  { id: 'rem', n: 'Rem' }, { id: 'pinkSeagull', n: 'Cánh cụt' }, { id: 'zeroTwo', n: 'Zero Two' }
];
const AV_RAWCOLOR = new Set(['shiba', 'horse', 'lion', 'rabbit', 'tiger', 'fox']);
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
  cow(g, c, f, o) {
    for (const s of [-1, 1]) { avTri(g, [[s * 4.5, -28], [s * 6, -34], [s * 7.5, -28.5]], avGrad3D(g, s * 6, -31, 4, '#f3e6c4'), AV_INK); g.save(); g.translate(s * 11.5, -23); g.rotate(s * .35); avEll(g, 0, 0, 4.8, 2.4, c, AV_INK, 1, true); avEll(g, s * -.6, 0, 2.6, 1.2, '#f4b9b9', null, 0, true); g.restore(); }
    return { body: '#f7f5f0', after() {
      avClip(g, () => { avEll(g, -6, -25, 7, 6, c, null, 0, true); avEll(g, 7, -27, 5, 4, c, null, 0, true); avEll(g, 9, -6, 4, 5, c, null, 0, true); avEll(g, -8, -5, 3, 3.5, c, null, 0, true); });
      avEyes(g, o, [[f * 1.5 - 3.8, -19.5], [f * 1.5 + 3.8, -19.6]], 'derp');
      avEll(g, f * 1.5, -11.5, 7.5, 4, '#f6c3c0', AV_INK, .9, true);
      avEll(g, f * 1.5 - 2.6, -11.6, .9, 1.3, '#5a2226'); g.fillStyle = '#5a2226'; g.fillRect(f * 1.5 + 1.8, -12.8, 1.8, 2.4);
      if (o.wolf) avFangs(g, f * 1.5, -7.8);
    } };
  },
  catHuh(g, c, f, o) { return AV_DRAW._cat(g, c, f, o, false); },
  catLaugh(g, c, f, o) { return AV_DRAW._cat(g, c, f, o, true); },
  _cat(g, c, f, o, laugh) {
    for (const s of [-1, 1]) { avTri(g, [[s * 10, -22], [s * 9, -35], [s * 2, -28.5]], avGrad3D(g, s * 7, -29, 8, '#f7f5f0'), AV_INK); avTri(g, [[s * 8.6, -25], [s * 8.3, -32], [s * 4.3, -28.5]], '#f4b9c0'); }
    return { body: '#f7f5f0', after() {
      avClip(g, () => { g.fillStyle = avGrad3D(g, 0, -28, 14, c); g.beginPath(); g.moveTo(-12, -24); g.quadraticCurveTo(0, -36, 12, -24); g.lineTo(9, -23); g.lineTo(6, -25); g.lineTo(3, -22.5); g.lineTo(0, -25); g.lineTo(-3, -22.5); g.lineTo(-6, -25); g.lineTo(-9, -23); g.closePath(); g.fill();
        for (const y of [-10, -6]) { g.fillRect(-12, y, 4, 1.3); g.fillRect(8.5, y - 1, 4, 1.3); } });
      const ex = f * 1.5;
      avEyes(g, o, [[ex - 3.4, -17.5], [ex + 3.4, -17.5]], laugh ? 'happy' : 'amber');
      avTri(g, [[ex - 1.2, -13.8], [ex + 1.2, -13.8], [ex, -12.5]], '#f19aa6');
      if (laugh && !o.dead) { g.beginPath(); g.moveTo(ex - 2.6, -11.6); g.quadraticCurveTo(ex, -11.9, ex + 2.6, -11.6); g.quadraticCurveTo(ex + 2, -7.2, ex, -7); g.quadraticCurveTo(ex - 2, -7.2, ex - 2.6, -11.6); g.fillStyle = '#5a1420'; g.fill(); avEll(g, ex, -8.4, 1.4, 1.3, '#ee7389', null, 0, true); }
      else avLine(g, [[ex - 1.8, -11.2], [ex - .9, -10.5], [ex, -11.4], [ex + .9, -10.5], [ex + 1.8, -11.2]], .6);
      if (o.wolf) avFangs(g, ex, -11.2);
      avWhiskers(g, ex, -12.5);
    } };
  },
  horse(g, c, f, o) {
    const body = '#b9824c';
    for (const s of [-1, 1]) { g.save(); g.translate(s * 5.5, -31); g.rotate(s * .25); avEll(g, 0, 0, 2.2, 5, body, AV_INK, 1, true); avEll(g, 0, .6, 1, 3, '#7c5330'); g.restore(); }
    return { body, after() {
      avClip(g, () => { g.fillStyle = avGrad3D(g, -6, -22, 12, c); g.beginPath(); g.moveTo(-12, -28); g.quadraticCurveTo(-4, -34, 3, -31); g.quadraticCurveTo(-4, -27, -7, -18); g.quadraticCurveTo(-9, -10, -12, -6); g.closePath(); g.fill();
        avEll(g, 0, -4, 6, 4.5, '#ecd2ae', null, 0, true); });
      avTri(g, [[-2, -30], [4, -31], [1.5, -24.5]], avGrad3D(g, 1, -28, 5, c));
      avEyes(g, o, [[f * 1.5 - 3.6, -19], [f * 1.5 + 3.8, -19.2]], 'lazy');
      avEll(g, f * 2, -11.5, 7, 4.8, '#ecd2ae', AV_INK, .9, true);
      avEll(g, f * 2 - 2.4, -12, .8, 1.3, '#4a2a1a'); avEll(g, f * 2 + 2.4, -12, .8, 1.3, '#4a2a1a');
      if (o.wolf) avFangs(g, f * 2, -8.5); else avLine(g, [[f * 2 - 2, -8.6], [f * 2 + 2.4, -9.2]], .8);
    } };
  },
  mouse(g, c, f, o) {
    const body = '#b8bcc6';
    for (const s of [-1, 1]) { avEll(g, s * 9.5, -28, 5.2, 5.2, body, AV_INK, 1, true); avEll(g, s * 9.5, -27.6, 3.2, 3.2, '#f4b9c0', null, 0, true); }
    return { body, after() {
      avClip(g, () => { avEll(g, 0, -4, 6, 4.5, '#e3e5ea', null, 0, true); g.fillStyle = avGrad3D(g, 0, -9, 12, c); g.fillRect(-12, -10.5, 24, 3.4); });
      g.fillStyle = c; g.beginPath(); g.moveTo(4, -8); g.lineTo(7.5, -2.5); g.lineTo(5, -2); g.lineTo(3, -7.5); g.fill();
      const ex = f * 1.5;
      avEll(g, ex, -14.2, 5.5, 3.4, '#e3e5ea', null, 0, true);
      avEyes(g, o, [[ex - 3.6, -18.8], [ex + 3.6, -18.8]], 'round');
      avEll(g, ex, -15.2, 1.4, 1.1, '#f08a9a', null, 0, true);
      if (o.wolf) avFangs(g, ex, -13.4); else { g.fillStyle = '#fff'; g.fillRect(ex - 1, -13.5, 2, 1.8); g.strokeStyle = AV_INK; g.lineWidth = .4; g.strokeRect(ex - 1, -13.5, 2, 1.8); }
      avWhiskers(g, ex, -14.5);
    } };
  },
  pig(g, c, f, o) {
    const body = '#f6b5bb';
    for (const s of [-1, 1]) avTri(g, [[s * 9, -25], [s * 10.5, -33.5], [s * 3.5, -29]], avGrad3D(g, s * 7.5, -29, 7, body), AV_INK);
    return { body, after() {
      avClip(g, () => { avEll(g, -6, -26, 4, 3.4, c, null, 0, true); avEll(g, 8.5, -7, 3.6, 4.3, c, null, 0, true); avEll(g, -8, -4, 2.6, 3, c, null, 0, true); });
      avEyes(g, o, [[f * 1.5 - 4, -18.5], [f * 1.5 + 4, -18.6]], 'round');
      avEll(g, f * 2, -13, 4.8, 3.3, '#ec8f9a', AV_INK, .8, true);
      avEll(g, f * 2 - 1.5, -13, .7, 1.2, '#7a2a35'); avEll(g, f * 2 + 1.5, -13, .7, 1.2, '#7a2a35');
      if (!o.dead && !o.wolf) { avEll(g, f * 1.5 - 7, -14.5, 1.8, 1, 'rgba(235,90,110,.45)'); avEll(g, f * 1.5 + 7, -14.5, 1.8, 1, 'rgba(235,90,110,.45)'); }
      if (o.wolf) avFangs(g, f * 2, -9.8);
    } };
  },
  lion(g, c, f, o) {
    const body = '#e9b862';
    const n = 11; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 - Math.PI / 2; avEll(g, Math.cos(a) * 11.6, -20.5 + Math.sin(a) * 11, 4.4, 4.4, c, AV_INK, 1, true); }
    avEll(g, 0, -20.5, 12, 11.4, c, null, 0, true);
    return { body, after() {
      avClip(g, () => { avEll(g, 0, -4, 6, 4.5, '#fbe4b4', null, 0, true); });
      for (const s of [-1, 1]) avEll(g, s * 6.5, -28.5, 2.4, 2.4, body, AV_INK, .9, true);
      avEll(g, f * 1, -18.5, 9.8, 9, body, AV_INK, .9, true);
      avEyes(g, o, [[f * 1 - 3.4, -20.5], [f * 1 + 3.4, -20.5]], 'round');
      if (!o.dead) { avLine(g, [[f - 5.6, -24], [f - 2.2, -23.2]], 1.2); avLine(g, [[f + 5.6, -24], [f + 2.2, -23.2]], 1.2); }
      avEll(g, f * 1.5, -14.5, 4.6, 3.2, '#fbe4b4', null, 0, true);
      avTri(g, [[f * 1.5 - 1.6, -16.4], [f * 1.5 + 1.6, -16.4], [f * 1.5, -14.6]], '#5a3218');
      if (o.wolf) avFangs(g, f * 1.5, -13.4); else avLine(g, [[f * 1.5 - 1.8, -12.6], [f * 1.5, -13.6], [f * 1.5 + 1.8, -12.6]], .7);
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
  sheep(g, c, f, o) {
    for (const s of [-1, 1]) { g.save(); g.translate(s * 9.6, -19); g.rotate(s * .5); avEll(g, 0, 0, 3.4, 1.8, '#d9b892', AV_INK, .8, true); g.restore(); }
    return { body: '#f6f2ea', feet: '#4a3f3b', after() {
      avClip(g, () => { for (const [x, y] of [[-7, -22], [6, -25], [-8, -9], [8, -12], [0, -5], [-3, -27], [4, -16]]) avEll(g, x, y, 3, 2.6, '#e8e1d3', null, 0, true); });
      for (const [x, y] of [[-4.5, -30], [0, -32], [4.5, -30]]) avEll(g, x, y, 3.6, 3.2, '#f6f2ea', AV_INK, .8, true);
      avEll(g, 0, -29.5, 6.6, 2.4, '#f6f2ea', null, 0, true);
      const ex = f * 1.5;
      avEll(g, ex, -15.5, 6.6, 7.2, '#e9cfa9', AV_INK, .8, true);
      avEyes(g, o, [[ex - 2.9, -17.5], [ex + 2.9, -17.5]], 'round');
      avEll(g, ex - 1.3, -12.2, .7, .5, '#6b4a3a'); avEll(g, ex + 1.3, -12.2, .7, .5, '#6b4a3a');
      if (o.wolf) avFangs(g, ex, -10.6); else avLine(g, [[ex - 1.6, -10.4], [ex, -9.6], [ex + 1.6, -10.4]], .6);
      avClip(g, () => { g.fillStyle = avGrad3D(g, 0, -7, 12, c); g.fillRect(-12, -8.4, 24, 2.6); });
      avEll(g, 0, -5.4, 1.7, 1.7, '#f3c13a', AV_INK, .6, true);
    } };
  },
  tiger(g, c, f, o) {
    for (const s of [-1, 1]) { avEll(g, s * 7.6, -27.6, 3.4, 3.4, c, AV_INK, 1, true); avEll(g, s * 7.6, -27.2, 1.7, 1.7, '#fbe9cf', null, 0, true); }
    return { body: c, after() {
      const S = '#2a1f1a';
      avClip(g, () => {
        g.fillStyle = S;
        for (const x of [-4, 0, 4]) { g.beginPath(); g.moveTo(x - 1.2, -31); g.lineTo(x + 1.2, -31); g.lineTo(x, -25.5); g.fill(); }
        for (const s of [-1, 1]) for (const y of [-22, -16, -9]) { g.beginPath(); g.moveTo(s * 12, y - 1.6); g.lineTo(s * 12, y + 1.6); g.lineTo(s * 7, y); g.fill(); }
        avEll(g, f * 1.5, -11.5, 7, 5, '#fff7ea', null, 0, true); avEll(g, 0, -3.5, 6, 4.5, '#fff7ea', null, 0, true);
      });
      const ex = f * 1.5;
      avEyes(g, o, [[ex - 3.4, -18.3], [ex + 3.4, -18.3]], 'amber');
      avTri(g, [[ex - 1.5, -14.2], [ex + 1.5, -14.2], [ex, -12.8]], '#c9606a');
      if (o.wolf) avFangs(g, ex, -11.6); else avLine(g, [[ex - 1.9, -11.6], [ex - .9, -10.9], [ex, -11.8], [ex + .9, -10.9], [ex + 1.9, -11.6]], .6);
      avWhiskers(g, ex, -12.6);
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
  fox(g, c, f, o) {
    const s0 = -f; g.beginPath(); g.moveTo(s0 * 6, -6); g.quadraticCurveTo(s0 * 19, -10, s0 * 17, -22); g.quadraticCurveTo(s0 * 13, -14, s0 * 7, -12); g.closePath();
    g.fillStyle = avGrad3D(g, s0 * 13, -14, 10, c); g.fill(); g.strokeStyle = AV_INK; g.lineWidth = 1; g.stroke();
    g.beginPath(); g.moveTo(s0 * 17, -22); g.quadraticCurveTo(s0 * 18.5, -16, s0 * 15, -15); g.quadraticCurveTo(s0 * 15.5, -19, s0 * 17, -22); g.fillStyle = '#fffaf0'; g.fill();
    for (const s of [-1, 1]) { avTri(g, [[s * 9.8, -24], [s * 10.6, -37], [s * 2.8, -28.6]], avGrad3D(g, s * 7.5, -30, 8, c), AV_INK); avTri(g, [[s * 9.2, -27], [s * 9.7, -33.5], [s * 5, -28.8]], '#3b2a22'); }
    return { body: c, after() {
      avClip(g, () => { g.fillStyle = avGrad3D(g, 0, -6, 12, '#fffaf0'); g.beginPath(); g.moveTo(-12, -16); g.quadraticCurveTo(f * 1.5, -6, 12, -16); g.lineTo(12, -1); g.lineTo(-12, -1); g.closePath(); g.fill(); });
      const ex = f * 1.5;
      avEyes(g, o, [[ex - 3.6, -19], [ex + 3.6, -19.2]], 'lazy');
      avEll(g, f * 4, -13.8, 1.7, 1.3, AV_INK); avEll(g, f * 4 - .4, -14.2, .45, .3, 'rgba(255,255,255,.7)');
      if (o.wolf) avFangs(g, f * 3.5, -11.6); else avLine(g, [[f * 4 - 2.6, -11.4], [f * 4 - .4, -10.6], [f * 4 + 1.6, -11.6]], .7);
    } };
  },

  // ======================== 9 NHÂN VẬT MỚI (THIẾT KẾ ANIME CEL-SHADED CHI TIẾT CAO) ========================
  doraemon(g, c, f, o) {
    // Mèo máy Doraemon: đầu tròn xanh dương bóng, chong chóng tre, chuông vàng có khe & chấm, túi thần kỳ 4D, ria mép 3D
    const blue = '#1484e6', lightBlue = '#5ab4ff';
    // Chong chóng tre trên đỉnh đầu
    g.save();
    g.fillStyle = '#e5a922';
    g.fillRect(-1.2, -35.8, 2.4, 5.2);
    g.strokeStyle = AV_INK; g.lineWidth = 0.6; g.strokeRect(-1.2, -35.8, 2.4, 5.2);
    // Cánh quạt tre có độ bóng & viền
    avEll(g, 0, -36.0, 8.6, 1.35, '#ffe066', AV_INK, 0.75, true);
    avEll(g, 0, -36.0, 2.0, 1.45, '#d98a16', AV_INK, 0.65);
    g.restore();
    // Hai bàn tay tròn trắng 3D
    for (const s of [-1, 1]) {
      avEll(g, s * 11.4, -12.8, 3.4, 3.4, '#ffffff', AV_INK, 0.95, true);
    }
    return {
      body: blue,
      feet: '#ffffff',
      after() {
        const ex = f * 1.2;
        avClip(g, () => {
          // Mảng mặt trắng lớn ôm phần dưới đầu
          avEll(g, ex, -18.2, 9.8, 8.9, '#ffffff', AV_INK, 0.85);
          // Bóng đổ nhẹ dưới cằm trên bụng trắng
          avEll(g, ex, -6.2, 8.4, 6.4, '#ffffff', AV_INK, 0.85);
          // Ánh phản quang xanh nhạt trên trán
          avEll(g, -4.5, -26.5, 4.2, 1.8, 'rgba(255,255,255,0.28)');
        });
        // Vòng cổ đỏ nổi khối
        g.beginPath();
        g.moveTo(-9.8, -12.0);
        g.quadraticCurveTo(0, -9.8, 9.8, -12.0);
        g.lineWidth = 2.6;
        g.strokeStyle = '#d92323';
        g.stroke();
        g.lineWidth = 0.6;
        g.strokeStyle = AV_INK;
        g.stroke();
        // Chuông vàng 3D chi tiết
        avEll(g, ex, -10.1, 2.4, 2.4, '#ffd633', AV_INK, 0.8, true);
        avLine(g, [[ex - 1.7, -10.2], [ex + 1.7, -10.2]], 0.75, '#7a5200');
        avEll(g, ex, -9.3, 0.65, 0.65, '#4a3000');
        avLine(g, [[ex, -9.0], [ex, -8.0]], 0.6, '#4a3000');
        // Túi thần kỳ 4D
        g.beginPath();
        g.arc(ex, -6.3, 4.8, 0, Math.PI, false);
        g.closePath();
        g.fillStyle = '#f4f7fc';
        g.fill();
        g.strokeStyle = AV_INK;
        g.lineWidth = 0.8;
        g.stroke();
        // Hai mắt trắng bầu dục lớn sát nhau
        for (const s of [-1, 1]) {
          const mx = ex + s * 2.35, my = -22.3;
          avEll(g, mx, my, 2.45, 3.2, '#ffffff', AV_INK, 0.8);
          if (!o.dead) {
            avEll(g, mx - s * 0.45, my + 0.35, 0.9, 1.2, o.wolf ? '#ff2020' : AV_INK);
            avEll(g, mx - s * 0.65, my - 0.15, 0.38, 0.48, '#ffffff');
          } else {
            avLine(g, [[mx - 1, my - 1], [mx + 1, my + 1]], 0.85);
            avLine(g, [[mx + 1, my - 1], [mx - 1, my + 1]], 0.85);
          }
        }
        // Mũi đỏ tròn bóng + điểm sáng trắng
        avEll(g, ex, -19.2, 1.9, 1.8, '#e62929', AV_INK, 0.7, true);
        avEll(g, ex - 0.55, -19.75, 0.6, 0.48, '#ffffff');
        avLine(g, [[ex, -17.4], [ex, -13.5]], 0.8);
        // Miệng cười rộng đặc trưng
        g.beginPath();
        g.arc(ex, -17.1, 5.7, 0.16 * Math.PI, 0.84 * Math.PI);
        g.strokeStyle = AV_INK;
        g.lineWidth = 0.9;
        g.stroke();
        // 6 ria mép 2 bên
        for (const s of [-1, 1]) {
          avLine(g, [[ex + s * 2.6, -18.2], [ex + s * 8.0, -19.4]], 0.68);
          avLine(g, [[ex + s * 2.8, -17.0], [ex + s * 8.4, -17.0]], 0.68);
          avLine(g, [[ex + s * 2.6, -15.8], [ex + s * 8.0, -14.6]], 0.68);
        }
      }
    };
  },

  gokuKid(g, c, f, o) {
    // Son Goku bé (chuẩn dáng Dragon Ball Z / Daima như hình mẫu):
    // Tóc đen nhọn bất đối xứng đặc trưng (4 chỏm lớn bên trái, 3 chỏm bên phải, 3 lọn mái rủ trán),
    // áo võ phục cam khoét cổ chữ V lộ áo lót xanh dương + đai trắng thắt nút lệch hông + đuôi khỉ nâu
    const skin = '#f5c79e', skinShade = '#dfa678', gi = '#f46a16', undershirt = '#1560bd', hairCol = '#14141b';
    // Gậy Như Ý đỏ bịt đầu vàng đeo chéo sau lưng
    g.save();
    g.strokeStyle = '#c92a2a';
    g.lineWidth = 2.5;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(-10.5 * f, -31.5);
    g.lineTo(9.5 * f, -4.5);
    g.stroke();
    g.strokeStyle = '#ffd43b';
    g.lineWidth = 2.7;
    g.beginPath();
    g.moveTo(-10.5 * f, -31.5);
    g.lineTo(-9.1 * f, -29.6);
    g.stroke();
    g.restore();

    // Đuôi khỉ nâu cong phía sau
    const s0 = -f;
    g.beginPath();
    g.moveTo(s0 * 8.5, -7.2);
    g.bezierCurveTo(s0 * 18.5, -8.5, s0 * 19.5, -18.5, s0 * 13.0, -19.2);
    g.strokeStyle = '#6b3e1d';
    g.lineWidth = 2.3;
    g.lineCap = 'round';
    g.stroke();

    // Tai nhỏ hai bên đầu
    for (const s of [-1, 1]) {
      avEll(g, s * 10.6, -17.5, 2.1, 2.8, skin, AV_INK, 0.85, true);
      avLine(g, [[s * 10.2, -18.3], [s * 10.8, -16.8]], 0.55, '#9c6644');
    }

    // Tóc đen bất đối xứng chuẩn Goku (các chỏm cong mềm kiểu Dragon Ball, cao vừa phải y >= -37)
    const hairSpikes = [
      // Chỏm lớn vút cong lên đỉnh lệch trái (đặc trưng nhất của Goku)
      [[-4.5, -27.5], [-8.5, -36.8], [1.8, -29.5]],
      // Chỏm ngang lớn bên trái trên
      [[-8.5, -23.5], [-18.2, -29.5], [-4.5, -28.5]],
      // Chỏm ngang bên trái dưới
      [[-9.5, -19.5], [-17.5, -21.5], [-8.5, -24.5]],
      // Chỏm nhọn nhỏ góc trái dưới
      [[-9.5, -16.8], [-14.2, -16.2], [-9.5, -19.5]],
      // Chỏm lớn bên phải trên
      [[3.5, -28.5], [14.8, -32.2], [8.5, -23.5]],
      // Chỏm ngang bên phải giữa
      [[7.5, -24.0], [16.8, -24.0], [9.2, -19.2]],
      // Chỏm nhỏ bên phải dưới
      [[8.8, -19.5], [13.8, -17.2], [9.2, -16.5]]
    ];
    for (const sp of hairSpikes) {
      g.beginPath();
      g.moveTo(sp[0][0], sp[0][1]);
      g.quadraticCurveTo((sp[0][0] + sp[1][0]) * 0.5, sp[1][1] + 1.2, sp[1][0], sp[1][1]);
      g.quadraticCurveTo((sp[1][0] + sp[2][0]) * 0.5, sp[1][1] + 2.5, sp[2][0], sp[2][1]);
      g.closePath();
      g.fillStyle = hairCol;
      g.fill();
      g.strokeStyle = AV_INK;
      g.lineWidth = 0.85;
      g.stroke();
    }

    return {
      body: skin,
      feet: '#1a2e4c',
      after() {
        const ex = f * 1.3;
        avClip(g, () => {
          // Bóng đổ cổ dưới cằm
          avEll(g, ex, -13.2, 6.2, 2.2, skinShade);
          // Võ phục cam bên ngoài
          g.fillStyle = avGrad3D(g, -2, -7, 13, gi);
          g.fillRect(-12, -13.8, 24, 14);
          // Áo lót xanh dương bên trong cổ chữ V
          avTri(g, [[ex - 5.2, -13.8], [ex + 5.2, -13.8], [ex, -7.8]], undershirt, AV_INK);
          // Cổ áo lót xanh viền tròn sát cổ lộ da
          avEll(g, ex, -13.6, 3.0, 1.9, skin, AV_INK, 0.7);
          // Hai vạt áo cam đắp chéo
          avLine(g, [[ex - 4.8, -13.6], [ex + 1.5, -7.2]], 0.9, AV_INK);
          avLine(g, [[ex + 4.8, -13.6], [ex - 1.2, -7.4]], 0.9, AV_INK);
          // Đai trắng thắt ngang eo (như hình mẫu)
          g.fillStyle = '#ffffff';
          g.fillRect(-12, -7.4, 24, 2.2);
          g.strokeStyle = AV_INK;
          g.lineWidth = 0.65;
          g.strokeRect(-12, -7.4, 24, 2.2);
        });
        // Nút thắt & hai dải đai trắng rủ xuống
        avEll(g, ex + f * 1.2, -6.3, 1.7, 1.5, '#ffffff', AV_INK, 0.7);
        avTri(g, [[ex + f * 0.6, -5.5], [ex + f * 1.4, -5.5], [ex + f * 0.1, -2.2]], '#ffffff', AV_INK);
        avTri(g, [[ex + f * 1.2, -5.5], [ex + f * 2.0, -5.5], [ex + f * 2.6, -2.4]], '#ffffff', AV_INK);

        // Chỏm tóc đen ôm đỉnh đầu & 3 lọn tóc mái nhọn rủ xuống trán chuẩn Dragon Ball
        g.fillStyle = hairCol;
        g.beginPath();
        g.moveTo(-10.2, -21.5);
        g.quadraticCurveTo(0, -31.5, 10.2, -21.5);
        g.lineTo(8.5, -24.0);
        g.lineTo(5.6, -19.6); // mái phải
        g.lineTo(2.8, -24.2);
        g.lineTo(0.2, -19.2); // mái giữa dài nhất
        g.lineTo(-2.6, -24.2);
        g.lineTo(-5.8, -19.8); // mái trái
        g.lineTo(-8.5, -23.8);
        g.closePath();
        g.fill();
        g.strokeStyle = AV_INK;
        g.lineWidth = 0.75;
        g.stroke();

        // Đôi mắt Dragon Ball: tròng trắng hình thang góc cạnh, lông mày đen dày cau quyết tâm, con ngươi đen sắc nét
        for (const s of [-1, 1]) {
          const mx = ex + s * 3.5, my = -17.6;
          // Lông mày rậm chau vào giữa (đặc trưng Goku)
          g.beginPath();
          g.moveTo(mx - s * 2.1, my - 2.4);
          g.lineTo(mx + s * 1.9, my - 1.3);
          g.lineTo(mx + s * 1.9, my - 0.5);
          g.lineTo(mx - s * 2.1, my - 1.4);
          g.closePath();
          g.fillStyle = hairCol;
          g.fill();

          // Khung mắt trắng viền đen sắc nét
          g.beginPath();
          g.moveTo(mx - s * 1.9, my - 1.2);
          g.lineTo(mx + s * 1.8, my - 0.4);
          g.lineTo(mx + s * 1.7, my + 1.8);
          g.lineTo(mx - s * 1.7, my + 1.8);
          g.closePath();
          g.fillStyle = '#ffffff';
          g.fill();
          g.strokeStyle = AV_INK;
          g.lineWidth = 0.75;
          g.stroke();

          if (!o.dead) {
            avEll(g, mx + f * 0.25, my + 0.45, 1.05, 1.35, o.wolf ? '#ff2020' : hairCol);
            avEll(g, mx + f * 0.1 - 0.25, my - 0.05, 0.38, 0.38, '#ffffff');
          } else {
            avLine(g, [[mx - 1.1, my - 0.6], [mx + 1.1, my + 1.2]], 0.85);
            avLine(g, [[mx + 1.1, my - 0.6], [mx - 1.1, my + 1.2]], 0.85);
          }
          // Nếp gò má nhẹ dưới mắt kiểu anime
          avLine(g, [[mx - s * 1.3, my + 2.3], [mx + s * 0.8, my + 2.4]], 0.45, '#a8744f');
        }
        // Mũi nhỏ góc cạnh & nụ cười tự tin nhếch nhẹ
        avLine(g, [[ex, -16.4], [ex + f * 0.65, -15.3], [ex - f * 0.2, -15.1]], 0.7, '#7a4b2a');
        g.beginPath();
        g.moveTo(ex - 2.3, -14.1);
        g.quadraticCurveTo(ex, -13.2, ex + 2.4, -14.2);
        g.strokeStyle = AV_INK;
        g.lineWidth = 0.85;
        g.stroke();
      }
    };
  },

  oggy(g, c, f, o) {
    // Mèo Oggy: thân xanh da trời mượt, tai mèo nhọn hồng bên trong, mắt trắng lồi cực đại, mũi đỏ cà chua bóng 3D, bụng trắng
    const sky = '#6ec2f7';
    for (const s of [-1, 1]) {
      avTri(g, [[s * 9.5, -23], [s * 10.6, -35.6], [s * 2.4, -28.5]], avGrad3D(g, s * 7, -29, 8, sky), AV_INK);
      avTri(g, [[s * 8.4, -25.5], [s * 9.2, -32.6], [s * 4.3, -28.5]], '#f7adc2');
    }
    return {
      body: sky,
      feet: '#ffffff',
      after() {
        const ex = f * 1.4;
        avClip(g, () => {
          avEll(g, ex, -6.3, 7.8, 6.4, '#ffffff', AV_INK, 0.6, true);
          avEll(g, ex, -13.5, 8.4, 4.5, '#e8f6ff', null, 0, true);
        });
        // Hai mắt trắng bầu dục to lồi đặc trưng
        for (const s of [-1, 1]) {
          const mx = ex + s * 2.75, my = -20.5;
          avEll(g, mx, my, 2.95, 3.7, '#ffffff', AV_INK, 0.85);
          if (!o.dead) {
            avEll(g, mx + f * 0.4, my + 0.25, 1.1, 1.4, o.wolf ? '#ff2020' : '#1b4332');
            avEll(g, mx + f * 0.2 - 0.3, my - 0.35, 0.42, 0.48, '#ffffff');
          }
          // Mí mắt trên tạo vẻ ngái ngủ hài hước
          g.beginPath();
          g.arc(mx, my, 2.95, 1.12 * Math.PI, 1.88 * Math.PI);
          g.fillStyle = '#5bb2e8';
          g.fill();
          g.strokeStyle = AV_INK;
          g.lineWidth = 0.65;
          g.stroke();
        }
        // Mũi đỏ cà chua to bóng 3D ở trung tâm
        avEll(g, ex + f * 0.4, -16.4, 3.2, 2.55, '#eb3636', AV_INK, 0.85, true);
        avEll(g, ex + f * 0.4 - 0.95, -17.25, 1.05, 0.7, 'rgba(255,255,255,0.88)');
        // Miệng cười rộng & 4 sợi ria ngắn
        g.beginPath();
        g.moveTo(ex - 5.6, -13.2);
        g.quadraticCurveTo(ex, -10.0, ex + 5.6, -13.2);
        g.strokeStyle = AV_INK;
        g.lineWidth = 0.9;
        g.stroke();
        for (const s of [-1, 1]) {
          avLine(g, [[ex + s * 5.8, -14.2], [ex + s * 8.6, -15.1]], 0.65);
          avLine(g, [[ex + s * 5.8, -12.8], [ex + s * 8.6, -12.3]], 0.65);
        }
      }
    };
  },

  giorno(g, c, f, o) {
    // Giorno Giovanna (JoJo): tóc vàng óng bồng bềnh, 3 lọn xoắn bánh donut 3D trên trán, vest hồng khoét trái tim viền vàng, 2 huy hiệu bọ rùa
    const hair = '#ffd43b', hairDark = '#e09f10', suit = '#e64980', skin = '#f9d5b8';
    // Tóc vàng bồng phía sau & bím tóc nhỏ sau gáy
    avEll(g, 0, -21.8, 12.4, 10.6, hair, AV_INK, 0.9, true);
    return {
      body: skin,
      feet: '#3b1c32',
      after() {
        const ex = f * 1.3;
        avClip(g, () => {
          // Áo vest hồng cánh sen
          g.fillStyle = avGrad3D(g, -1, -7, 13, suit);
          g.fillRect(-12, -14.2, 24, 15);
          // Cổ áo dựng viền vàng
          avLine(g, [[ex - 5.6, -14.2], [ex - 3.6, -10.5]], 1.1, '#ffd43b');
          avLine(g, [[ex + 5.6, -14.2], [ex + 3.6, -10.5]], 1.1, '#ffd43b');
          // Khoét ngực trái tim biểu tượng viền vàng
          g.beginPath();
          g.moveTo(ex, -7.8);
          g.bezierCurveTo(ex - 4.4, -11.4, ex - 3.6, -14.5, ex, -12.5);
          g.bezierCurveTo(ex + 3.6, -14.5, ex + 4.4, -11.4, ex, -7.8);
          g.fillStyle = skin;
          g.fill();
          g.strokeStyle = '#ffd43b';
          g.lineWidth = 0.95;
          g.stroke();
        });
        // 2 huy hiệu bọ rùa vàng chi tiết trên ve áo
        for (const s of [-1, 1]) {
          const bx = ex + s * 5.5, by = -11.0;
          avEll(g, bx, by, 1.5, 1.9, '#ffd43b', '#7a5200', 0.65, true);
          avLine(g, [[bx, by - 1.7], [bx, by + 1.7]], 0.5, '#7a5200');
          avEll(g, bx - 0.55, by - 0.3, 0.3, 0.3, '#7a5200');
          avEll(g, bx + 0.55, by - 0.3, 0.3, 0.3, '#7a5200');
        }
        // Mái tóc vàng & 3 vòng xoắn bánh donut 3D nổi bật trên trán
        g.fillStyle = avGrad3D(g, -2, -26, 12, hair);
        g.beginPath();
        g.moveTo(-11.2, -21.8);
        g.quadraticCurveTo(0, -32.2, 11.2, -21.8);
        g.lineTo(9.2, -19.2);
        g.lineTo(-9.2, -19.2);
        g.closePath();
        g.fill();
        g.strokeStyle = AV_INK;
        g.lineWidth = 0.7;
        g.stroke();
        for (const dx of [-4.5, 0, 4.5]) {
          const cx = ex + dx, cy = -24.6;
          avEll(g, cx, cy, 2.35, 2.55, '#ffe066', '#8c5e00', 0.8, true);
          avEll(g, cx, cy, 0.95, 1.05, '#6e4700');
          avEll(g, cx - 0.8, cy - 0.9, 0.45, 0.35, '#ffffff');
        }
        // Đôi mắt xanh ngọc sắc sảo + lông mi kiểu JoJo
        for (const s of [-1, 1]) {
          const mx = ex + s * 3.5, my = -17.6;
          avLine(g, [[mx - s * 2.1, my - 2.1], [mx + s * 2.0, my - 1.4]], 1.2, hairDark);
          avEll(g, mx, my, 2.05, 1.85, '#ffffff', AV_INK, 0.7);
          if (!o.dead) {
            avEll(g, mx + f * 0.2, my, 1.2, 1.3, o.wolf ? '#ff2020' : '#12b886');
            avEll(g, mx - 0.3, my - 0.3, 0.42, 0.42, '#ffffff');
          }
          // Đường nét gò má JoJo
          avLine(g, [[mx - s * 1.4, my + 2.2], [mx + s * 0.6, my + 2.5]], 0.5, '#b8825c');
        }
        avLine(g, [[ex, -16.7], [ex + f * 0.5, -15.2]], 0.65, '#a8724c');
        avLine(g, [[ex - 2.0, -13.7], [ex + 2.0, -13.7]], 0.9, '#9c3654');
      }
    };
  },

  jotaro(g, c, f, o) {
    // Jotaro Kujo (JoJo): mũ lưỡi trai đen liền tóc xù phía sau, 2 huy hiệu vàng trên mũ, áo khoác đen cổ cao + dây xích vàng dày
    const coat = '#1d1f2a', skin = '#f2c6a5', gold = '#ffd43b';
    return {
      body: skin,
      feet: '#13141b',
      after() {
        const ex = f * 1.4;
        avClip(g, () => {
          // Áo khoác học sinh đen & áo trong tím than
          g.fillStyle = avGrad3D(g, -2, -7, 13, coat);
          g.fillRect(-12, -14.2, 24, 15);
          avTri(g, [[ex - 3.8, -14.2], [ex + 3.8, -14.2], [ex, -6.2]], '#5f3dc4', AV_INK);
        });
        // Hai cổ áo đứng cao + dây xích vàng 3 mắt xích vắt ngang cổ
        g.fillStyle = coat;
        g.strokeStyle = AV_INK;
        g.lineWidth = 0.7;
        g.fillRect(-10.6, -15.4, 4.6, 3.4);
        g.strokeRect(-10.6, -15.4, 4.6, 3.4);
        g.fillRect(6.0, -15.4, 4.6, 3.4);
        g.strokeRect(6.0, -15.4, 4.6, 3.4);
        g.beginPath();
        g.moveTo(ex - 4.4, -12.8);
        g.quadraticCurveTo(ex, -10.2, ex + 4.4, -12.8);
        g.strokeStyle = gold;
        g.lineWidth = 1.8;
        g.stroke();
        // Mũ lưỡi trai Jotaro (liền tóc xù ở gáy)
        g.beginPath();
        g.moveTo(-11.6, -22.5);
        g.quadraticCurveTo(-11.2, -33.6, 0, -33.6);
        g.quadraticCurveTo(11.2, -33.6, 11.6, -22.5);
        g.closePath();
        g.fillStyle = avGrad3D(g, -2, -28, 12, coat);
        g.fill();
        g.strokeStyle = AV_INK;
        g.lineWidth = 0.95;
        g.stroke();
        // Dải băng vàng + 2 huy hiệu biểu tượng trên mũ
        avLine(g, [[-10.2, -23.5], [10.2, -23.5]], 1.4, gold);
        avEll(g, ex - 2.0, -26.6, 1.65, 1.65, gold, '#7a5200', 0.55, true);
        avEll(g, ex + 2.1, -26.3, 1.35, 1.35, '#ff6b6b', '#7a5200', 0.55);
        // Lưỡi trai mũ che nghiêng tạo bóng râm lên mắt
        g.beginPath();
        g.moveTo(-10.8, -22.2);
        g.quadraticCurveTo(ex, -19.6, 11.4, -22.6);
        g.lineTo(10.4, -20.3);
        g.quadraticCurveTo(ex, -18.0, -9.8, -20.5);
        g.closePath();
        g.fillStyle = '#111219';
        g.fill();
        g.strokeStyle = AV_INK;
        g.lineWidth = 0.7;
        g.stroke();
        // Ánh mắt lạnh lùng sắc sảo dưới vành mũ + đường khối gò má JoJo
        for (const s of [-1, 1]) {
          const mx = ex + s * 3.4, my = -17.5;
          avLine(g, [[mx - s * 2.2, my - 1.5], [mx + s * 2.1, my - 0.8]], 1.35, '#111219');
          avEll(g, mx, my, 1.95, 1.55, '#ffffff', AV_INK, 0.65);
          if (!o.dead) {
            avEll(g, mx + f * 0.2, my, 1.1, 1.2, o.wolf ? '#ff2020' : '#20c997');
            avEll(g, mx - 0.25, my - 0.25, 0.35, 0.35, '#ffffff');
          }
        }
        avLine(g, [[ex - 4.6, -15.4], [ex - 2.7, -13.6]], 0.6, '#b07a58');
        avLine(g, [[ex + 4.6, -15.4], [ex + 2.7, -13.6]], 0.6, '#b07a58');
        avLine(g, [[ex - 2.2, -13.3], [ex + 2.2, -13.3]], 0.95, '#5c3a28');
      }
    };
  },

  dio(g, c, f, o) {
    // DIO Brando (JoJo): tóc vàng dựng nhọn, băng đô vàng gắn trái tim xanh lá ở trán, áo khoác vàng khoét ngực + đai trái tim xanh lá
    const goldHair = '#ffd43b', jacket = '#f59f00', heartGreen = '#2b8a3e', skin = '#fae0c8';
    const hairPts = [
      [[-10, -22], [-16.5, -27.5], [-8, -28.5]],
      [[-7, -26], [-12.5, -35.5], [-2, -30]],
      [[-2, -29], [0, -37.0], [3, -29]],
      [[3, -28], [11.5, -35.5], [8, -25]],
      [[8, -24], [15.5, -27.5], [10, -20]]
    ];
    for (const p of hairPts) avTri(g, p, goldHair, AV_INK);
    return {
      body: skin,
      feet: '#d97706',
      after() {
        const ex = f * 1.3;
        avClip(g, () => {
          g.fillStyle = '#1c1b22';
          g.fillRect(-12, -14.5, 24, 15);
          avTri(g, [[-12, -14.5], [ex - 2.2, -14.5], [ex - 4.5, -1], [-12, -1]], jacket, AV_INK);
          avTri(g, [[12, -14.5], [ex + 2.2, -14.5], [ex + 4.5, -1], [12, -1]], jacket, AV_INK);
          g.fillStyle = heartGreen;
          g.fillRect(-12, -7.2, 24, 2.3);
        });
        // Khóa đai trái tim xanh lá
        avEll(g, ex, -6.1, 2.1, 1.8, '#40c057', AV_INK, 0.65);
        // Băng đô vàng ngang trán + trái tim xanh lá nổi khối ở giữa
        g.fillStyle = '#ffe066';
        g.fillRect(-10.6, -23.6, 21.2, 2.4);
        g.strokeStyle = AV_INK;
        g.lineWidth = 0.65;
        g.strokeRect(-10.6, -23.6, 21.2, 2.4);
        g.beginPath();
        g.moveTo(ex, -20.4);
        g.bezierCurveTo(ex - 2.7, -22.5, ex - 2.3, -24.6, ex, -23.3);
        g.bezierCurveTo(ex + 2.3, -24.6, ex + 2.7, -22.5, ex, -20.4);
        g.fillStyle = '#37b24d';
        g.fill();
        g.strokeStyle = AV_INK;
        g.lineWidth = 0.6;
        g.stroke();
        // Đôi mắt đỏ hổ phách sắc lạnh & nụ cười nhếch mép tự tin
        for (const s of [-1, 1]) {
          const mx = ex + s * 3.5, my = -18.1;
          avLine(g, [[mx - s * 2.2, my - 2.2], [mx + s * 2.1, my - 1.0]], 1.25, '#9c6b00');
          avEll(g, mx, my, 2.05, 1.75, '#ffffff', AV_INK, 0.7);
          if (!o.dead) {
            avEll(g, mx + f * 0.2, my, 1.2, 1.25, '#e03131');
            avEll(g, mx - 0.3, my - 0.3, 0.38, 0.38, '#ffffff');
          }
          avLine(g, [[mx - s * 1.4, my + 2.1], [mx + s * 0.7, my + 2.4]], 0.5, '#b8825c');
        }
        g.beginPath();
        g.moveTo(ex - 2.6, -13.5);
        g.quadraticCurveTo(ex + 0.5, -12.5, ex + 3.2, -14.5);
        g.strokeStyle = AV_INK;
        g.lineWidth = 0.95;
        g.stroke();
        if (o.wolf) avFangs(g, ex, -13.2);
      }
    };
  },

  rem(g, c, f, o) {
    // Rem (Re:Zero): tóc bob xanh thiên thanh ôm mặt che 1 mắt, băng đô ren trắng, kẹp chữ X & nơ hoa hồng, váy hầu gái
    const hair = '#63b3ed', skin = '#ffe6d9';
    avEll(g, 0, -20.5, 12.3, 11.2, hair, AV_INK, 0.9, true);
    return {
      body: skin,
      feet: '#1a202c',
      after() {
        const ex = f * 1.2;
        avClip(g, () => {
          // Váy hầu gái đen & tạp dề trắng diềm ren
          g.fillStyle = '#1d1f29';
          g.fillRect(-12, -13.8, 24, 14);
          avTri(g, [[ex - 4.6, -13.8], [ex + 4.6, -13.8], [ex, -9.0]], '#ffffff', AV_INK);
          g.fillStyle = '#ffffff';
          g.fillRect(ex - 4.9, -9.5, 9.8, 9);
          g.strokeStyle = AV_INK;
          g.lineWidth = 0.65;
          g.strokeRect(ex - 4.9, -9.5, 9.8, 9);
        });
        // Nơ xanh nhỏ trước ngực
        avTri(g, [[ex, -10.8], [ex - 2.5, -12.1], [ex - 2.5, -9.5]], '#4299e1', AV_INK);
        avTri(g, [[ex, -10.8], [ex + 2.5, -12.1], [ex + 2.5, -9.5]], '#4299e1', AV_INK);
        // Băng đô ren trắng trên đỉnh đầu
        g.beginPath();
        g.arc(0, -21, 10.7, 1.18 * Math.PI, 1.82 * Math.PI);
        g.strokeStyle = '#ffffff';
        g.lineWidth = 2.5;
        g.stroke();
        // Mắt phải to tròn xanh biển dịu dàng
        const rx = ex + 3.4, ry = -17.5;
        avEll(g, rx, ry, 2.25, 2.45, '#ffffff', AV_INK, 0.75);
        if (!o.dead) {
          avEll(g, rx, ry + 0.2, 1.5, 1.7, o.wolf ? '#ff2020' : '#3182ce');
          avEll(g, rx - 0.45, ry - 0.45, 0.58, 0.58, '#ffffff');
        }
        // Mái tóc xanh rủ mượt che mắt trái đặc trưng của Rem
        g.beginPath();
        g.moveTo(-11.3, -21);
        g.quadraticCurveTo(-5, -31.6, 8.6, -24.5);
        g.quadraticCurveTo(2.5, -21.5, 0.2, -15.0);
        g.quadraticCurveTo(-5.5, -15.4, -11.3, -21);
        g.closePath();
        g.fillStyle = avGrad3D(g, -3, -23, 11, hair);
        g.fill();
        g.strokeStyle = AV_INK;
        g.lineWidth = 0.85;
        g.stroke();
        // Ánh sáng bóng ngang tóc anime
        avLine(g, [[-6.5, -24.5], [-1.5, -25.2]], 1.1, 'rgba(255,255,255,0.55)');
        // Kẹp tóc chữ X hồng & nơ hoa bên mái phải
        avLine(g, [[ex + 5.2, -23.6], [ex + 7.5, -21.5]], 1.25, '#f687b3');
        avLine(g, [[ex + 7.5, -23.6], [ex + 5.2, -21.5]], 1.25, '#f687b3');
        avEll(g, ex + 8.4, -22.5, 1.7, 1.7, '#f687b3', AV_INK, 0.55);
        if (!o.dead) {
          avEll(g, rx + 1.2, ry + 2.5, 1.5, 0.8, 'rgba(246,135,179,0.58)');
          avLine(g, [[ex - 1.2, -14.1], [ex + 0.3, -13.5], [ex + 1.8, -14.1]], 0.8, '#c53030');
        }
      }
    };
  },

  pinkSeagull(g, c, f, o) {
    // Hải âu Hồng: chim hải âu hồng pastel mũm mĩm đáng yêu, mào 2 chỏm hồng, cánh hồng hai bên, bụng trắng kem, mỏ vàng cam
    const pinkBody = '#ffb6c8', wingPink = '#f48fb1';
    avEll(g, -1.2, -31.8, 1.65, 3.1, wingPink, AV_INK, 0.8, true);
    avEll(g, 1.5, -31.3, 1.45, 2.6, pinkBody, AV_INK, 0.8, true);
    for (const s of [-1, 1]) {
      g.save();
      g.translate(s * 11.3, -13.4);
      g.rotate(s * 0.42);
      avEll(g, 0, 0, 2.7, 5.3, wingPink, AV_INK, 0.9, true);
      g.restore();
    }
    return {
      body: pinkBody,
      feet: '#f6ad55',
      after() {
        const ex = f * 1.4;
        avClip(g, () => {
          avEll(g, ex, -8.4, 8.3, 7.3, '#fff5f7', null, 0, true);
        });
        avEyes(g, o, [[ex - 3.6, -19.8], [ex + 3.6, -19.8]], 'round');
        if (!o.dead && !o.wolf) {
          avEll(g, ex - 6.2, -16.8, 1.85, 1.05, 'rgba(236,72,153,0.48)');
          avEll(g, ex + 6.2, -16.8, 1.85, 1.05, 'rgba(236,72,153,0.48)');
        }
        g.beginPath();
        g.ellipse(ex + f * 1.2, -15.6, 4.5, 2.35, 0, 0, 7);
        g.fillStyle = avGrad3D(g, ex + f * 1.2, -16.2, 4.6, '#ffb703');
        g.fill();
        g.strokeStyle = AV_INK;
        g.lineWidth = 0.85;
        g.stroke();
        avLine(g, [[ex + f * 1.2 - 3.6, -15.5], [ex + f * 1.2 + 3.9, -15.7]], 0.6, '#9c4221');
        if (o.wolf) avFangs(g, ex + f * 1.2, -13.5);
      }
    };
  },

  zeroTwo(g, c, f, o) {
    // Zero Two (Darling in the FranXX): tóc hồng dài bồng bềnh, 2 sừng đỏ + băng đô trắng, quân phục đỏ cổ trắng cà vạt đen, kẻ mắt đỏ
    const hair = '#ff9ebb', redUniform = '#d92638', horn = '#e03131', skin = '#ffe8dc';
    avEll(g, -9.2, -14.5, 4.5, 13.0, hair, AV_INK, 0.85, true);
    avEll(g, 9.2, -14.5, 4.5, 13.0, hair, AV_INK, 0.85, true);
    avEll(g, 0, -21.5, 12.2, 10.5, hair, AV_INK, 0.85, true);
    for (const s of [-1, 1]) {
      avTri(g, [[s * 3.8, -28.5], [s * 6.2, -35.8], [s * 6.8, -27.5]], horn, AV_INK);
    }
    return {
      body: skin,
      feet: '#2b2d42',
      after() {
        const ex = f * 1.3;
        avClip(g, () => {
          g.fillStyle = avGrad3D(g, -1, -7, 13, redUniform);
          g.fillRect(-12, -13.8, 24, 14);
          avTri(g, [[ex - 4.7, -13.8], [ex + 4.7, -13.8], [ex, -9.0]], '#ffffff', AV_INK);
          avTri(g, [[ex - 1.15, -12.2], [ex + 1.15, -12.2], [ex, -7.6]], '#1e293b');
        });
        g.beginPath();
        g.arc(0, -21.5, 10.5, 1.24 * Math.PI, 1.76 * Math.PI);
        g.strokeStyle = '#ffffff';
        g.lineWidth = 2.1;
        g.stroke();
        // Mái tóc hồng lòa xòa trước trán + vệt sáng bóng anime
        avTri(g, [[-9.5, -23], [-5.5, -18.4], [-2.5, -24]], hair);
        avTri(g, [[-3.5, -24], [0, -18.0], [3.5, -24]], hair);
        avTri(g, [[2.5, -24], [5.8, -18.4], [9.5, -23]], hair);
        avLine(g, [[-6.0, -24.8], [5.0, -24.8]], 1.0, 'rgba(255,255,255,0.5)');
        // Đôi mắt xanh lục sắc sảo + kẻ mắt đỏ ở đuôi mắt
        for (const s of [-1, 1]) {
          const mx = ex + s * 3.5, my = -17.5;
          avLine(g, [[mx - s * 2.0, my - 2.0], [mx + s * 1.9, my - 1.5]], 1.05, '#c94a70');
          avEll(g, mx, my, 2.15, 2.15, '#ffffff', AV_INK, 0.75);
          if (!o.dead) {
            avEll(g, mx + f * 0.2, my + 0.1, 1.4, 1.5, o.wolf ? '#ff2020' : '#20c997');
            avEll(g, mx - 0.35, my - 0.4, 0.5, 0.5, '#ffffff');
            avLine(g, [[mx + s * 1.7, my + 0.6], [mx + s * 2.9, my + 0.1]], 1.15, '#e03131');
          }
        }
        g.beginPath();
        g.arc(ex, -14.8, 2.3, 0.12 * Math.PI, 0.88 * Math.PI);
        g.strokeStyle = '#c92a3e';
        g.lineWidth = 0.9;
        g.stroke();
      }
    };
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


