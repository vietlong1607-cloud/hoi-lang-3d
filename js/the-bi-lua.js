// Ảnh "x/y NGƯỜI ĐÃ BỊ LỪA!" (anh Long 12/12): khổ 1080x1350 để đăng TikTok/Facebook.
// Vẽ mặt tò he từng người sai (màu áo theo người chơi), câu hỏi, đáp án đúng, giải thích 1 dòng.
function wrap(ctx, text, x, y, maxW, lh, maxLines = 4, dry = false) {
  const fill = dry ? () => {} : (t, a, b) => ctx.fillText(t, a, b);
  const words = String(text).split(' '); let line = '', n = 0;
  for (let i = 0; i < words.length; i++) {
    const t = line ? line + ' ' + words[i] : words[i];
    if (ctx.measureText(t).width > maxW && line) {
      if (++n >= maxLines) { fill(line + '…', x, y); return y + lh; }
      fill(line, x, y); y += lh; line = words[i];
    } else line = t;
  }
  if (line) { fill(line, x, y); y += lh; }
  return y;
}
function face(ctx, cx, cy, r, hex) {
  ctx.fillStyle = hex; ctx.beginPath(); ctx.ellipse(cx, cy + r * 1.25, r * 1.1, r * 0.75, 0, Math.PI, 0); ctx.fill();          // vai áo
  ctx.fillStyle = '#f3d2b3'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();                                     // mặt
  ctx.fillStyle = '#3a2a22'; ctx.beginPath(); ctx.arc(cx, cy - r * 0.25, r * 1.02, Math.PI * 1.05, Math.PI * 1.95); ctx.fill(); // tóc
  ctx.fillStyle = '#2b1d16';
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(cx + s * r * 0.36, cy + r * 0.05, r * 0.1, r * 0.16, 0, 0, Math.PI * 2); ctx.fill(); } // mắt tròn ngơ ngác
  ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.5, r * 0.16, r * 0.2, 0, 0, Math.PI * 2); ctx.fill();                              // miệng "ô"
  ctx.fillStyle = 'rgba(232,110,110,.45)';
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(cx + s * r * 0.62, cy + r * 0.35, r * 0.16, 0, Math.PI * 2); ctx.fill(); } // má hồng
}

export function foolCard({ n, people, q, right, w }) {
  const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#fff3d6'); g.addColorStop(1, '#f6d58a'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = '#b8322a'; x.font = '900 92px system-ui, sans-serif'; x.fillText(`${people.length}/${n} NGƯỜI`, W / 2, 150);
  x.fillText('ĐÃ BỊ LỪA!', W / 2, 250);
  // mặt từng người sai
  const k = people.length, cols = Math.min(k, 3), rows = Math.ceil(k / cols), r = k <= 3 ? 95 : 64, gx = 330, gy = k <= 3 ? 300 : 215, cy0 = k <= 3 ? 380 : 350;
  people.forEach((p, i) => {
    const row = Math.floor(i / cols), inRow = Math.min(cols, k - row * cols), col = i - row * cols;
    const cx = W / 2 + (col - (inRow - 1) / 2) * gx, cy = cy0 + row * gy;
    face(x, cx, cy, r, p.hex);
    x.fillStyle = '#3a2a22'; x.font = '800 40px system-ui, sans-serif'; x.fillText(p.name, cx, cy + r * 2.0);
    x.fillStyle = '#b8322a'; x.font = '700 34px system-ui, sans-serif'; x.fillText('chọn: ' + p.pick, cx, cy + r * 2.0 + 42);
  });
  // khối chữ: đo trước, chữ dài thì tự co (≥70%), rồi đặt giữa phần còn lại
  const top = cy0 + (rows - 1) * gy + r * 2.0 + 42 + 120, bottom = H - 120; // 120 = khoảng cách + lề trên khung
  let f = 1;
  const block = (y0, dry) => {
    let y = y0;
    x.font = `700 ${50 * f | 0}px system-ui, sans-serif`; x.fillStyle = '#3a2a22'; y = wrap(x, q, W / 2, y, W - 200, 62 * f, 3, dry);
    x.font = `900 ${60 * f | 0}px system-ui, sans-serif`; x.fillStyle = '#2f7d3b'; y = wrap(x, 'Đáp án: ' + right, W / 2, y + 30 * f, W - 200, 70 * f, 2, dry);
    x.font = `500 ${40 * f | 0}px system-ui, sans-serif`; x.fillStyle = '#5a4a3a'; if (w) y = wrap(x, w, W / 2, y + 18 * f, W - 200, 52 * f, 3, dry);
    return y;
  };
  let hgt = block(0, true);
  while (hgt + 60 * f > bottom - top && f > 0.7) { f -= 0.05; hgt = block(0, true); }
  const y0 = top + Math.max(0, (bottom - top - hgt - 60 * f) / 2) + 50 * f;
  x.fillStyle = '#fffaf0'; x.beginPath(); x.roundRect(60, y0 - 50 * f - 30, W - 120, hgt + 60 * f + 40, 36); x.fill();
  block(y0, false);
  x.fillStyle = '#8a5a33'; x.font = '700 34px system-ui, sans-serif'; x.fillText('Hội Làng 3D · Rung chuông vàng', W / 2, H - 60);
  return c;
}

// lưu/chia sẻ ảnh: điện thoại có "Chia sẻ" thì mở bảng chia sẻ (đăng TikTok/Facebook/Zalo), không thì tải ảnh về
export async function saveCard(canvas, name = 'bi-lua.png') {
  const blob = await new Promise(r => canvas.toBlob(r, 'image/png'));
  if (!blob) return;
  const file = new File([blob], name, { type: 'image/png' });
  try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Bị lừa rồi!' }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
