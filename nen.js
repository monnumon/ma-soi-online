// Nén trang và mã nguồn trước khi gửi (dùng zlib có sẵn của Node): bộ mã 3D từ hơn 600 KB còn khoảng 130 KB.
// Mỗi tệp chỉ nén một lần rồi giữ trong bộ nhớ; tệp trên đĩa đổi thì nén lại. Lần vào sau trình duyệt chỉ hỏi "có đổi không" (304).
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml' };
const cache = new Map();

async function load(file) {
  const st = await fs.promises.stat(file), old = cache.get(file);
  if (old && old.at === st.mtimeMs && old.size === st.size) return old.data;
  const data = fs.promises.readFile(file).then(raw => ({
    raw, tag: crypto.createHash('sha1').update(raw).digest('base64url').slice(0, 20),
    br: new Promise((ok, no) => zlib.brotliCompress(raw, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 10, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: raw.length } }, (e, b) => e ? no(e) : ok(b))),
    gzip: new Promise((ok, no) => zlib.gzip(raw, { level: 9 }, (e, b) => e ? no(e) : ok(b))),
  }));
  cache.set(file, { at: st.mtimeMs, size: st.size, data });
  data.catch(() => cache.delete(file));
  return data;
}

module.exports = dir => (req, res, next) => {
  const plain = res.sendFile.bind(res);
  res.sendFile = (file, ...rest) => {
    const type = TYPE[path.extname(file)];
    if (!type || req.method !== 'GET' || !file.startsWith(dir + path.sep)) return plain(file, ...rest);
    load(file).then(async d => {
      const enc = req.acceptsEncodings('br', 'gzip', 'identity');
      res.set({ 'Content-Type': type, 'Vary': 'Accept-Encoding', 'ETag': `W/"${d.tag}"`, 'Cache-Control': file.includes(`${path.sep}vendor${path.sep}`) ? 'public, max-age=604800' : 'no-cache' });
      if (req.fresh) return res.status(304).end();
      if (enc === 'br' || enc === 'gzip') { const b = await d[enc]; res.set('Content-Encoding', enc); return res.end(b); }
      res.end(d.raw);
    }).catch(() => res.headersSent ? res.end() : (res.removeHeader('Content-Encoding'), plain(file, ...rest)));
  };
  if (req.method !== 'GET' || !TYPE[path.extname(req.path)]) return next();
  let file; try { file = path.join(dir, decodeURIComponent(req.path)); } catch (e) { return next(); }
  if (!file.startsWith(dir + path.sep)) return next();
  fs.stat(file, (e, st) => e || !st.isFile() ? next() : res.sendFile(file));
};
