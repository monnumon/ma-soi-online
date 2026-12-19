// Vẽ avatar con vật dùng chung (chép từ index.html) — dùng cho trang Cờ Tỷ Phú
// Nhân vật nhỏ gọn: thân hạt đậu + đặc điểm từng con vật. Vẽ tại gốc (0,0) = giữa hai bàn chân.
// opts: {dead, wolf, moving, walk, face}
const AVATARS = [
  { id: 'shiba', n: 'Shiba' }, { id: 'cow', n: 'Bò' }, { id: 'catHuh', n: 'Mèo "Huh"' }, { id: 'catLaugh', n: 'Mèo cười' },
  { id: 'horse', n: 'Ngựa' }, { id: 'mouse', n: 'Chuột' }, { id: 'pig', n: 'Heo' }, { id: 'lion', n: 'Sư tử' }, { id: 'duck', n: 'Vịt' },
  { id: 'rabbit', n: 'Thỏ' }, { id: 'sheep', n: 'Cừu' }, { id: 'tiger', n: 'Cọp' }, { id: 'panda', n: 'Gấu trúc' }, { id: 'fox', n: 'Cáo' }
];
// con vật có thân mang màu người chơi (các con còn lại dùng màu cho chi tiết như đốm, khăn, bờm)
const AV_RAWCOLOR = new Set(['shiba', 'horse', 'lion', 'rabbit', 'tiger', 'fox']);
const AV_INK = '#1c1a22';
function avShade(h, f) { const n = parseInt(h.slice(1), 16); return `rgb(${((n >> 16) * f) | 0},${((n >> 8 & 255) * f) | 0},${((n & 255) * f) | 0})`; }
function avBody(g) { g.beginPath(); g.moveTo(-11, -9); g.quadraticCurveTo(-11, -30, 0, -30); g.quadraticCurveTo(11, -30, 11, -9); g.quadraticCurveTo(11, -1, 0, -1); g.quadraticCurveTo(-11, -1, -11, -9); g.closePath(); }
function avEll(g, x, y, rx, ry, fill, stroke, lw = 1) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); } }
function avTri(g, pts, fill, stroke) { g.beginPath(); g.moveTo(...pts[0]); for (const p of pts.slice(1)) g.lineTo(...p); g.closePath(); g.fillStyle = fill; g.fill(); if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1.1; g.stroke(); } }
function avClip(g, fn) { g.save(); avBody(g); g.clip(); fn(); g.restore(); }
function avLine(g, pts, w = 1, col = AV_INK) { g.beginPath(); g.moveTo(...pts[0]); for (const p of pts.slice(1)) g.lineTo(...p); g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.stroke(); }

// Mắt dùng chung: kiểu 'dot' | 'round' | 'derp' | 'amber' | 'happy' | 'lazy'
function avEyes(g, o, pts, style) {
  for (let i = 0; i < pts.length; i++) {
    const [x, y] = pts[i];
    if (o.dead) { avLine(g, [[x - 1.6, y - 1.6], [x + 1.6, y + 1.6]], 1.1); avLine(g, [[x + 1.6, y - 1.6], [x - 1.6, y + 1.6]], 1.1); continue; }
    if (o.wolf) { g.shadowColor = '#ff2020'; g.shadowBlur = 6; avEll(g, x, y, 1.8, 1.8, '#ff3030'); g.shadowBlur = 0; continue; }
    if (style === 'dot') avEll(g, x, y, 1.6, 1.8, AV_INK);
    if (style === 'round') { avEll(g, x, y, 2.3, 2.5, AV_INK); avEll(g, x - .7, y - .8, .7, .7, '#fff'); }
    if (style === 'derp') { avEll(g, x, y, 2.8, 3, '#fff', AV_INK, .8); const d = i ? [1, 1] : [-1, -1.1]; avEll(g, x + d[0], y + d[1], .9, 1, AV_INK); }
    if (style === 'amber') { avEll(g, x, y, 2.4, 2.6, '#fff', AV_INK, .7); avEll(g, x, y + .2, 1.8, 1.9, '#d6a23a'); avEll(g, x, y + .2, .8, 1, AV_INK); }
    if (style === 'happy') { g.beginPath(); g.arc(x, y + 1, 1.9, Math.PI * 1.1, Math.PI * 1.9); g.strokeStyle = AV_INK; g.lineWidth = 1; g.stroke(); }
    if (style === 'lazy') { avEll(g, x, y, 1.7, 1.9, AV_INK); avLine(g, [[x - 2.2, y - 1], [x + 2.2, y - 1]], 1.2); }
  }
}
function avFangs(g, x, y) { if (true) { avTri(g, [[x - 1.8, y], [x - 1, y + 2.2], [x - .2, y]], '#fff'); avTri(g, [[x + .2, y], [x + 1, y + 2.2], [x + 1.8, y]], '#fff'); } }
function avWhiskers(g, cx, cy) { for (const s of [-1, 1]) for (const dy of [-.8, .8]) avLine(g, [[cx + s * 2.5, cy + dy * .3], [cx + s * 7.5, cy + dy * 1.6]], .45); }

const AV_DRAW = {
  shiba(g, c, f, o) {
    for (const s of [-1, 1]) { avTri(g, [[s * 9.5, -25], [s * 9, -36], [s * 2.5, -29]], c, AV_INK); avTri(g, [[s * 8.2, -27], [s * 8.2, -33], [s * 4.2, -29]], '#fbe9cf'); }
    return { body: c, after() {
      avClip(g, () => { avEll(g, f * 1.5, -11, 8, 6.3, '#fbe9cf'); avEll(g, 0, -3, 6, 4, '#fbe9cf'); });
      avEll(g, f * 1.5 - 3 + f, -19.6, 1, .6, '#fbe9cf'); avEll(g, f * 1.5 + 3 + f, -19.6, 1, .6, '#fbe9cf');
      avEyes(g, o, [[f * 1.5 - 3 + f, -16.5], [f * 1.5 + 3 + f, -16.5]], 'dot');
      avEll(g, f * 4.2, -12.6, 1.7, 1.3, AV_INK);
      if (o.wolf) avFangs(g, f * 3.5, -10.6); else avLine(g, [[f * 4.2 - 2.4, -10.2], [f * 4.2, -9.4], [f * 4.2 + 2.4, -10.2]], .8);
    } };
  },
  cow(g, c, f, o) {
    for (const s of [-1, 1]) { avTri(g, [[s * 4.5, -28], [s * 6, -34], [s * 7.5, -28.5]], '#f3e6c4', AV_INK); g.save(); g.translate(s * 11.5, -23); g.rotate(s * .35); avEll(g, 0, 0, 4.8, 2.4, c, AV_INK, 1); avEll(g, s * -.6, 0, 2.6, 1.2, '#f4b9b9'); g.restore(); }
    return { body: '#f7f5f0', after() {
      avClip(g, () => { avEll(g, -6, -25, 7, 6, c); avEll(g, 7, -27, 5, 4, c); avEll(g, 9, -6, 4, 5, c); avEll(g, -8, -5, 3, 3.5, c); });
      avEyes(g, o, [[f * 1.5 - 3.8, -19.5], [f * 1.5 + 3.8, -19.6]], 'derp');
      avEll(g, f * 1.5, -11.5, 7.5, 4, '#f6c3c0', AV_INK, .9);
      avEll(g, f * 1.5 - 2.6, -11.6, .9, 1.3, '#5a2226'); g.fillStyle = '#5a2226'; g.fillRect(f * 1.5 + 1.8, -12.8, 1.8, 2.4);
      if (o.wolf) avFangs(g, f * 1.5, -7.8);
    } };
  },
  catHuh(g, c, f, o) { return AV_DRAW._cat(g, c, f, o, false); },
  catLaugh(g, c, f, o) { return AV_DRAW._cat(g, c, f, o, true); },
  _cat(g, c, f, o, laugh) {
    for (const s of [-1, 1]) { avTri(g, [[s * 10, -22], [s * 9, -35], [s * 2, -28.5]], '#f7f5f0', AV_INK); avTri(g, [[s * 8.6, -25], [s * 8.3, -32], [s * 4.3, -28.5]], '#f4b9c0'); }
    return { body: '#f7f5f0', after() {
      avClip(g, () => { g.fillStyle = c; g.beginPath(); g.moveTo(-12, -24); g.quadraticCurveTo(0, -36, 12, -24); g.lineTo(9, -23); g.lineTo(6, -25); g.lineTo(3, -22.5); g.lineTo(0, -25); g.lineTo(-3, -22.5); g.lineTo(-6, -25); g.lineTo(-9, -23); g.closePath(); g.fill();
        for (const y of [-10, -6]) { g.fillRect(-12, y, 4, 1.3); g.fillRect(8.5, y - 1, 4, 1.3); } });
      const ex = f * 1.5;
      avEyes(g, o, [[ex - 3.4, -17.5], [ex + 3.4, -17.5]], laugh ? 'happy' : 'amber');
      avTri(g, [[ex - 1.2, -13.8], [ex + 1.2, -13.8], [ex, -12.5]], '#f19aa6');
      if (laugh && !o.dead) { g.beginPath(); g.moveTo(ex - 2.6, -11.6); g.quadraticCurveTo(ex, -11.9, ex + 2.6, -11.6); g.quadraticCurveTo(ex + 2, -7.2, ex, -7); g.quadraticCurveTo(ex - 2, -7.2, ex - 2.6, -11.6); g.fillStyle = '#5a1420'; g.fill(); avEll(g, ex, -8.4, 1.4, 1.3, '#ee7389'); }
      else avLine(g, [[ex - 1.8, -11.2], [ex - .9, -10.5], [ex, -11.4], [ex + .9, -10.5], [ex + 1.8, -11.2]], .6);
      if (o.wolf) avFangs(g, ex, -11.2);
      avWhiskers(g, ex, -12.5);
    } };
  },
  horse(g, c, f, o) {
    const body = '#b9824c';
    for (const s of [-1, 1]) { g.save(); g.translate(s * 5.5, -31); g.rotate(s * .25); avEll(g, 0, 0, 2.2, 5, body, AV_INK, 1); avEll(g, 0, .6, 1, 3, '#7c5330'); g.restore(); }
    return { body, after() {
      avClip(g, () => { g.fillStyle = c; g.beginPath(); g.moveTo(-12, -28); g.quadraticCurveTo(-4, -34, 3, -31); g.quadraticCurveTo(-4, -27, -7, -18); g.quadraticCurveTo(-9, -10, -12, -6); g.closePath(); g.fill();
        avEll(g, 0, -4, 6, 4.5, '#ecd2ae'); });
      avTri(g, [[-2, -30], [4, -31], [1.5, -24.5]], c);
      avEyes(g, o, [[f * 1.5 - 3.6, -19], [f * 1.5 + 3.8, -19.2]], 'lazy');
      avEll(g, f * 2, -11.5, 7, 4.8, '#ecd2ae', AV_INK, .9);
      avEll(g, f * 2 - 2.4, -12, .8, 1.3, '#4a2a1a'); avEll(g, f * 2 + 2.4, -12, .8, 1.3, '#4a2a1a');
      if (o.wolf) avFangs(g, f * 2, -8.5); else avLine(g, [[f * 2 - 2, -8.6], [f * 2 + 2.4, -9.2]], .8);
    } };
  },
  mouse(g, c, f, o) {
    const body = '#b8bcc6';
    for (const s of [-1, 1]) { avEll(g, s * 9.5, -28, 5.2, 5.2, body, AV_INK, 1); avEll(g, s * 9.5, -27.6, 3.2, 3.2, '#f4b9c0'); }
    return { body, after() {
      avClip(g, () => { avEll(g, 0, -4, 6, 4.5, '#e3e5ea'); g.fillStyle = c; g.fillRect(-12, -10.5, 24, 3.4); });
      g.fillStyle = c; g.beginPath(); g.moveTo(4, -8); g.lineTo(7.5, -2.5); g.lineTo(5, -2); g.lineTo(3, -7.5); g.fill();
      const ex = f * 1.5;
      avEll(g, ex, -14.2, 5.5, 3.4, '#e3e5ea');
      avEyes(g, o, [[ex - 3.6, -18.8], [ex + 3.6, -18.8]], 'round');
      avEll(g, ex, -15.2, 1.4, 1.1, '#f08a9a');
      if (o.wolf) avFangs(g, ex, -13.4); else { g.fillStyle = '#fff'; g.fillRect(ex - 1, -13.5, 2, 1.8); g.strokeStyle = AV_INK; g.lineWidth = .4; g.strokeRect(ex - 1, -13.5, 2, 1.8); }
      avWhiskers(g, ex, -14.5);
    } };
  },
  pig(g, c, f, o) {
    const body = '#f6b5bb';
    for (const s of [-1, 1]) avTri(g, [[s * 9, -25], [s * 10.5, -33.5], [s * 3.5, -29]], body, AV_INK);
    return { body, after() {
      avClip(g, () => { avEll(g, -6, -26, 4, 3.4, c); avEll(g, 8.5, -7, 3.6, 4.3, c); avEll(g, -8, -4, 2.6, 3, c); });
      avEyes(g, o, [[f * 1.5 - 4, -18.5], [f * 1.5 + 4, -18.6]], 'round');
      avEll(g, f * 2, -13, 4.8, 3.3, '#ec8f9a', AV_INK, .8);
      avEll(g, f * 2 - 1.5, -13, .7, 1.2, '#7a2a35'); avEll(g, f * 2 + 1.5, -13, .7, 1.2, '#7a2a35');
      if (!o.dead && !o.wolf) { avEll(g, f * 1.5 - 7, -14.5, 1.8, 1, 'rgba(235,90,110,.45)'); avEll(g, f * 1.5 + 7, -14.5, 1.8, 1, 'rgba(235,90,110,.45)'); }
      if (o.wolf) avFangs(g, f * 2, -9.8);
    } };
  },
  lion(g, c, f, o) {
    const body = '#e9b862';
    // bờm lượn sóng: vòng các búi tròn quanh mặt
    const n = 11; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 - Math.PI / 2; avEll(g, Math.cos(a) * 11.6, -20.5 + Math.sin(a) * 11, 4.4, 4.4, c, AV_INK, 1); }
    avEll(g, 0, -20.5, 12, 11.4, c);
    return { body, after() {
      avClip(g, () => { avEll(g, 0, -4, 6, 4.5, '#fbe4b4'); });
      for (const s of [-1, 1]) avEll(g, s * 6.5, -28.5, 2.4, 2.4, body, AV_INK, .9);
      avEll(g, f * 1, -18.5, 9.8, 9, body, AV_INK, .9);
      avEyes(g, o, [[f * 1 - 3.4, -20.5], [f * 1 + 3.4, -20.5]], 'round');
      if (!o.dead) { avLine(g, [[f - 5.6, -24], [f - 2.2, -23.2]], 1.2); avLine(g, [[f + 5.6, -24], [f + 2.2, -23.2]], 1.2); }
      avEll(g, f * 1.5, -14.5, 4.6, 3.2, '#fbe4b4');
      avTri(g, [[f * 1.5 - 1.6, -16.4], [f * 1.5 + 1.6, -16.4], [f * 1.5, -14.6]], '#5a3218');
      if (o.wolf) avFangs(g, f * 1.5, -13.4); else avLine(g, [[f * 1.5 - 1.8, -12.6], [f * 1.5, -13.6], [f * 1.5 + 1.8, -12.6]], .7);
    } };
  },
  duck(g, c, f, o) {
    for (const a of [-.5, 0, .5]) { g.save(); g.translate(0, -29); g.rotate(a); avEll(g, 0, -3, 1.3, 3, c, AV_INK, .7); g.restore(); }
    return { body: '#fbfaf6', feet: '#f3982c', after() {
      avClip(g, () => { g.fillStyle = c; g.fillRect(-12, -11, 24, 3.4); avEll(g, -9, -6, 2.4, 4, '#e7e5df'); });
      g.fillStyle = c; g.beginPath(); g.moveTo(4, -8.5); g.lineTo(7.5, -3); g.lineTo(5, -2.5); g.lineTo(3, -8); g.fill();
      avEyes(g, o, [[f * 1 - 3.6, -20], [f * 1 + 3.6, -20]], 'round');
      g.beginPath(); g.ellipse(f * 3.5, -15, 6.5, 2.6, 0, 0, 7); g.fillStyle = '#f3982c'; g.fill(); g.strokeStyle = AV_INK; g.lineWidth = .8; g.stroke();
      avLine(g, [[f * 3.5 - 5.5, -15], [f * 3.5 + 6, -15.3]], .5);
      if (o.wolf) avFangs(g, f * 3, -12.6);
    } };
  },
  rabbit(g, c, f, o) {
    for (const s of [-1, 1]) { g.save(); g.translate(s * 4.6, -35); g.rotate(s * .16); avEll(g, 0, 0, 2.9, 8.2, c, AV_INK, 1); avEll(g, 0, .6, 1.3, 5.6, '#f4b9c0'); g.restore(); }
    return { body: c, after() {
      avClip(g, () => { avEll(g, f * 1.5, -12, 7.8, 6.2, '#fbf3e6'); avEll(g, 0, -3.5, 6, 4.5, '#fbf3e6'); });
      const ex = f * 1.5;
      avEyes(g, o, [[ex - 3.5, -18.2], [ex + 3.5, -18.2]], 'round');
      avEll(g, ex, -14.4, 1.4, 1, '#f08a9a');
      avLine(g, [[ex - 1.8, -12.6], [ex, -13.4], [ex + 1.8, -12.6]], .6);
      if (o.wolf) avFangs(g, ex, -12.6); else { g.fillStyle = '#fff'; g.fillRect(ex - 1.1, -13, 2.2, 1.9); g.strokeStyle = AV_INK; g.lineWidth = .4; g.strokeRect(ex - 1.1, -13, 2.2, 1.9); }
      avWhiskers(g, ex, -14);
    } };
  },
  sheep(g, c, f, o) {
    for (const s of [-1, 1]) { g.save(); g.translate(s * 9.6, -19); g.rotate(s * .5); avEll(g, 0, 0, 3.4, 1.8, '#d9b892', AV_INK, .8); g.restore(); }
    return { body: '#f6f2ea', feet: '#4a3f3b', after() {
      avClip(g, () => { for (const [x, y] of [[-7, -22], [6, -25], [-8, -9], [8, -12], [0, -5], [-3, -27], [4, -16]]) avEll(g, x, y, 3, 2.6, '#e8e1d3'); });
      for (const [x, y] of [[-4.5, -30], [0, -32], [4.5, -30]]) avEll(g, x, y, 3.6, 3.2, '#f6f2ea', AV_INK, .8);
      avEll(g, 0, -29.5, 6.6, 2.4, '#f6f2ea');
      const ex = f * 1.5;
      avEll(g, ex, -15.5, 6.6, 7.2, '#e9cfa9', AV_INK, .8);
      avEyes(g, o, [[ex - 2.9, -17.5], [ex + 2.9, -17.5]], 'round');
      avEll(g, ex - 1.3, -12.2, .7, .5, '#6b4a3a'); avEll(g, ex + 1.3, -12.2, .7, .5, '#6b4a3a');
      if (o.wolf) avFangs(g, ex, -10.6); else avLine(g, [[ex - 1.6, -10.4], [ex, -9.6], [ex + 1.6, -10.4]], .6);
      // vòng cổ màu người chơi + chuông nhỏ
      avClip(g, () => { g.fillStyle = c; g.fillRect(-12, -8.4, 24, 2.6); });
      avEll(g, 0, -5.4, 1.7, 1.7, '#f3c13a', AV_INK, .6);
    } };
  },
  tiger(g, c, f, o) {
    for (const s of [-1, 1]) { avEll(g, s * 7.6, -27.6, 3.4, 3.4, c, AV_INK, 1); avEll(g, s * 7.6, -27.2, 1.7, 1.7, '#fbe9cf'); }
    return { body: c, after() {
      const S = '#2a1f1a';
      avClip(g, () => {
        g.fillStyle = S;
        for (const x of [-4, 0, 4]) { g.beginPath(); g.moveTo(x - 1.2, -31); g.lineTo(x + 1.2, -31); g.lineTo(x, -25.5); g.fill(); }
        for (const s of [-1, 1]) for (const y of [-22, -16, -9]) { g.beginPath(); g.moveTo(s * 12, y - 1.6); g.lineTo(s * 12, y + 1.6); g.lineTo(s * 7, y); g.fill(); }
        avEll(g, f * 1.5, -11.5, 7, 5, '#fff7ea'); avEll(g, 0, -3.5, 6, 4.5, '#fff7ea');
      });
      const ex = f * 1.5;
      avEyes(g, o, [[ex - 3.4, -18.3], [ex + 3.4, -18.3]], 'amber');
      avTri(g, [[ex - 1.5, -14.2], [ex + 1.5, -14.2], [ex, -12.8]], '#c9606a');
      if (o.wolf) avFangs(g, ex, -11.6); else avLine(g, [[ex - 1.9, -11.6], [ex - .9, -10.9], [ex, -11.8], [ex + .9, -10.9], [ex + 1.9, -11.6]], .6);
      avWhiskers(g, ex, -12.6);
    } };
  },
  panda(g, c, f, o) {
    for (const s of [-1, 1]) avEll(g, s * 8.4, -28, 3.8, 3.6, '#24222a', AV_INK, .8);
    return { body: '#fbfaf6', feet: '#24222a', after() {
      avClip(g, () => { avEll(g, -11, -9, 4, 6.5, '#24222a'); avEll(g, 11, -9, 4, 6.5, '#24222a'); g.fillStyle = c; g.fillRect(-12, -11.6, 24, 3); });
      g.fillStyle = c; g.beginPath(); g.moveTo(-4, -9); g.lineTo(-7.5, -3.5); g.lineTo(-5, -3); g.lineTo(-3, -8.5); g.fill();
      const ex = f * 1.5;
      for (const s of [-1, 1]) { g.save(); g.translate(ex + s * 3.7, -18); g.rotate(s * -.45); avEll(g, 0, 0, 2.6, 3.6, '#24222a'); g.restore(); }
      for (const s of [-1, 1]) { const x = ex + s * 3.7, y = -18.2;
        if (o.dead) { avLine(g, [[x - 1.3, y - 1.3], [x + 1.3, y + 1.3]], .9, '#fff'); avLine(g, [[x + 1.3, y - 1.3], [x - 1.3, y + 1.3]], .9, '#fff'); }
        else if (o.wolf) { g.shadowColor = '#ff2020'; g.shadowBlur = 6; avEll(g, x, y, 1.4, 1.4, '#ff3030'); g.shadowBlur = 0; }
        else { avEll(g, x, y, 1.2, 1.3, '#fff'); avEll(g, x + .2, y + .2, .6, .7, AV_INK); } }
      avEll(g, ex, -13.6, 1.6, 1.1, '#24222a');
      if (o.wolf) avFangs(g, ex, -12); else avLine(g, [[ex - 1.7, -11.8], [ex, -12.6], [ex + 1.7, -11.8]], .6);
    } };
  },
  fox(g, c, f, o) {
    // đuôi xù ló sau lưng, đầu đuôi trắng
    const s0 = -f; g.beginPath(); g.moveTo(s0 * 6, -6); g.quadraticCurveTo(s0 * 19, -10, s0 * 17, -22); g.quadraticCurveTo(s0 * 13, -14, s0 * 7, -12); g.closePath();
    g.fillStyle = c; g.fill(); g.strokeStyle = AV_INK; g.lineWidth = 1; g.stroke();
    g.beginPath(); g.moveTo(s0 * 17, -22); g.quadraticCurveTo(s0 * 18.5, -16, s0 * 15, -15); g.quadraticCurveTo(s0 * 15.5, -19, s0 * 17, -22); g.fillStyle = '#fffaf0'; g.fill();
    for (const s of [-1, 1]) { avTri(g, [[s * 9.8, -24], [s * 10.6, -37], [s * 2.8, -28.6]], c, AV_INK); avTri(g, [[s * 9.2, -27], [s * 9.7, -33.5], [s * 5, -28.8]], '#3b2a22'); }
    return { body: c, after() {
      avClip(g, () => { g.fillStyle = '#fffaf0'; g.beginPath(); g.moveTo(-12, -16); g.quadraticCurveTo(f * 1.5, -6, 12, -16); g.lineTo(12, -1); g.lineTo(-12, -1); g.closePath(); g.fill(); });
      const ex = f * 1.5;
      avEyes(g, o, [[ex - 3.6, -19], [ex + 3.6, -19.2]], 'lazy');
      avEll(g, f * 4, -13.8, 1.7, 1.3, AV_INK);
      if (o.wolf) avFangs(g, f * 3.5, -11.6); else avLine(g, [[f * 4 - 2.6, -11.4], [f * 4 - .4, -10.6], [f * 4 + 1.6, -11.6]], .7);
    } };
  }
};


function drawAvatar(g, kind, color, o = {}) {
  const f = o.face || 1, d = AV_DRAW[kind] || AV_DRAW.shiba;
  g.save();
  if (o.dead) { g.fillStyle = 'rgba(150,0,0,.55)'; g.beginPath(); g.ellipse(0, 0, 18, 8, 0, 0, 7); g.fill(); g.rotate(Math.PI / 2 * f); g.translate(4, 4); }
  else {
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(0, 1, 11, 3.5, 0, 0, 7); g.fill();
  }
  const bob = o.moving && !o.dead ? -Math.abs(Math.sin(o.walk || 0)) * 2.5 : 0;
  // lớp sau (tai, bờm…) được vẽ trong hàm của con vật, sau khi dịch theo nhịp nhún
  g.save(); g.translate(0, bob); const spec = d.call(AV_DRAW, g, color, f, o); g.restore();
  const feet = spec.feet || avShade(spec.body.startsWith('#') ? spec.body : '#888888', .55);
  if (!o.dead) { const s = o.moving ? Math.sin(o.walk || 0) * 3 : 0; g.fillStyle = feet; g.strokeStyle = AV_INK; g.lineWidth = .8;
    for (const x of [-5 + s, 5 - s]) { g.beginPath(); g.ellipse(x, -2, 4, 3, 0, 0, 7); g.fill(); g.stroke(); } }
  g.translate(0, bob);
  // vẽ lại lớp sau trên cùng thân? Không: thân phủ lên tai ở dưới, nên vẽ thân ngay sau tai
  avBody(g); g.fillStyle = o.dead ? avShade(spec.body, .82) : spec.body; g.fill(); g.strokeStyle = AV_INK; g.lineWidth = 1.1; g.stroke();
  avClip(g, () => { g.fillStyle = 'rgba(0,0,0,.10)'; g.beginPath(); g.ellipse(9, -14, 5, 18, 0, 0, 7); g.fill(); });
  spec.after();
  g.restore();
}
const avCache = {};
function avURL(kind, color, dead) {
  const k = kind + color + dead; if (avCache[k]) return avCache[k];
  const c = document.createElement('canvas'); c.width = 96; c.height = 108; const g = c.getContext('2d');
  g.translate(48, 100); g.scale(2.6, 2.6); drawAvatar(g, kind, color, { dead, face: 1 }); return avCache[k] = c.toDataURL();
}
