// 6 linh vật bầu cua vẽ tay bằng canvas (thiết kế riêng, nét tròn kiểu tranh dân gian)
export const SYMS = [
  { id: 0, k: 'bau', ten: 'Bầu', bg: '#fff3d6' },
  { id: 1, k: 'cua', ten: 'Cua', bg: '#ffe1d6' },
  { id: 2, k: 'tom', ten: 'Tôm', bg: '#ffe9d6' },
  { id: 3, k: 'ca', ten: 'Cá', bg: '#dff0ff' },
  { id: 4, k: 'ga', ten: 'Gà', bg: '#fff0e0' },
  { id: 5, k: 'nai', ten: 'Nai', bg: '#f3ead9' },
];

function ell(x, cx, cy, rx, ry, rot = 0) { x.beginPath(); x.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2); }
const INK = '#3a2618';
function stroke(x, w = 5) { x.lineWidth = w; x.strokeStyle = INK; x.stroke(); }

export function drawSym(x, k, S) {
  x.save(); x.scale(S / 128, S / 128); x.lineJoin = x.lineCap = 'round';
  if (k === 'bau') {
    ell(x, 64, 84, 32, 30); x.fillStyle = '#9cc44a'; x.fill(); stroke(x);
    ell(x, 64, 44, 19, 18); x.fill(); stroke(x);
    x.beginPath(); x.moveTo(64, 27); x.quadraticCurveTo(70, 14, 80, 16); stroke(x, 5);
    ell(x, 84, 20, 9, 5, -0.4); x.fillStyle = '#4f9d3a'; x.fill(); stroke(x, 3);
    ell(x, 52, 78, 7, 11, 0.4); x.fillStyle = 'rgba(255,255,255,.45)'; x.fill();
  } else if (k === 'cua') {
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(64 + s * 26, 76 + i * 8); x.quadraticCurveTo(64 + s * 46, 80 + i * 10, 64 + s * 52, 98 + i * 6); stroke(x, 5); }
      x.beginPath(); x.moveTo(64 + s * 22, 60); x.quadraticCurveTo(64 + s * 40, 44, 64 + s * 38, 30); stroke(x, 6);
      ell(x, 64 + s * 38, 26, 12, 10, s * 0.5); x.fillStyle = '#e0503a'; x.fill(); stroke(x, 4);
      x.beginPath(); x.moveTo(64 + s * 38, 26); x.lineTo(64 + s * 46, 16); stroke(x, 4);
    }
    ell(x, 64, 72, 32, 24); x.fillStyle = '#e0503a'; x.fill(); stroke(x);
    for (const s of [-1, 1]) { ell(x, 64 + s * 10, 58, 5, 5); x.fillStyle = '#fff'; x.fill(); stroke(x, 3); }
  } else if (k === 'tom') {
    x.fillStyle = '#f28c3c';
    const pts = [[86, 34, 14], [92, 52, 15], [88, 70, 15], [76, 84, 14], [60, 92, 13], [44, 94, 11]];
    pts.reverse().forEach(([a, b, r]) => { ell(x, a, b, r, r * 0.85); x.fill(); stroke(x, 4); });
    x.beginPath(); x.moveTo(36, 94); x.lineTo(20, 84); x.lineTo(22, 104); x.closePath(); x.fill(); stroke(x, 4);
    x.beginPath(); x.moveTo(90, 24); x.quadraticCurveTo(70, 6, 40, 14); stroke(x, 3);
    x.beginPath(); x.moveTo(94, 26); x.quadraticCurveTo(108, 8, 116, 30); stroke(x, 3);
    ell(x, 90, 32, 3.5, 3.5); x.fillStyle = INK; x.fill();
  } else if (k === 'ca') {
    x.beginPath(); x.moveTo(30, 64); x.lineTo(10, 44); x.lineTo(12, 86); x.closePath(); x.fillStyle = '#3d8ad6'; x.fill(); stroke(x, 4);
    ell(x, 66, 64, 42, 26); x.fillStyle = '#5aa6e8'; x.fill(); stroke(x);
    x.beginPath(); x.moveTo(60, 40); x.quadraticCurveTo(70, 26, 82, 42); x.fillStyle = '#3d8ad6'; x.fill(); stroke(x, 4);
    ell(x, 92, 58, 6, 6); x.fillStyle = '#fff'; x.fill(); stroke(x, 3);
    ell(x, 93, 58, 2.5, 2.5); x.fillStyle = INK; x.fill();
    for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(52 + i * 12, 66, 8, -1, 1); stroke(x, 3); }
  } else if (k === 'ga') {
    x.beginPath(); x.moveTo(36, 60); x.quadraticCurveTo(10, 34, 20, 20); x.quadraticCurveTo(34, 34, 44, 52); x.fillStyle = '#2f6fb8'; x.fill(); stroke(x, 4);
    x.beginPath(); x.moveTo(34, 62); x.quadraticCurveTo(14, 56, 16, 40); x.quadraticCurveTo(30, 48, 42, 56); x.fillStyle = '#4f9d3a'; x.fill(); stroke(x, 4);
    ell(x, 60, 76, 30, 24); x.fillStyle = '#e8902e'; x.fill(); stroke(x);
    ell(x, 84, 46, 14, 16); x.fill(); stroke(x);
    x.beginPath(); x.moveTo(76, 32); x.quadraticCurveTo(80, 18, 86, 30); x.quadraticCurveTo(92, 18, 96, 34); x.fillStyle = '#e0302a'; x.fill(); stroke(x, 4);
    x.beginPath(); x.moveTo(96, 46); x.lineTo(110, 50); x.lineTo(96, 54); x.closePath(); x.fillStyle = '#f2c14e'; x.fill(); stroke(x, 3);
    ell(x, 92, 60, 4, 6); x.fillStyle = '#e0302a'; x.fill();
    ell(x, 87, 43, 3, 3); x.fillStyle = INK; x.fill();
    for (const a of [52, 68]) { x.beginPath(); x.moveTo(a, 98); x.lineTo(a, 114); x.lineTo(a + 8, 116); stroke(x, 4); }
  } else if (k === 'nai') {
    for (const s of [-1, 1]) {
      x.beginPath(); x.moveTo(64 + s * 10, 34); x.lineTo(64 + s * 22, 12); x.moveTo(64 + s * 16, 24); x.lineTo(64 + s * 30, 20); x.moveTo(64 + s * 20, 16); x.lineTo(64 + s * 16, 4); stroke(x, 5);
      ell(x, 64 + s * 24, 44, 10, 5, s * 0.5); x.fillStyle = '#b8783e'; x.fill(); stroke(x, 3);
    }
    x.beginPath(); x.moveTo(44, 46); x.quadraticCurveTo(64, 30, 84, 46); x.quadraticCurveTo(86, 80, 64, 104); x.quadraticCurveTo(42, 80, 44, 46);
    x.fillStyle = '#c88a4a'; x.fill(); stroke(x);
    ell(x, 64, 92, 10, 8); x.fillStyle = '#f3e2c8'; x.fill(); stroke(x, 3);
    ell(x, 64, 88, 4, 3); x.fillStyle = INK; x.fill();
    for (const s of [-1, 1]) { ell(x, 64 + s * 10, 60, 4, 5); x.fillStyle = INK; x.fill(); }
    for (const [a, b] of [[52, 72], [76, 72], [64, 52]]) { ell(x, a, b, 3, 3); x.fillStyle = '#f3e2c8'; x.fill(); }
  }
  x.restore();
}

export function symCanvas(k, S = 128, bg = null, border = null) {
  const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
  if (bg) { x.fillStyle = bg; x.fillRect(0, 0, S, S); }
  if (border) { x.lineWidth = S * 0.06; x.strokeStyle = border; x.strokeRect(S * 0.03, S * 0.03, S * 0.94, S * 0.94); }
  const pad = bg ? S * 0.1 : 0; x.translate(pad, pad); drawSym(x, k, S - pad * 2);
  return c;
}
