// MẪU THỬ "KHIÊNG ÔNG NOEL QUA LÀNG" (anh Long chốt 13/12, CHƯA ĐĂNG: chỉ bật khi localStorage.bun = '1').
// Thay chum sành bằng ÔNG GIÀ NOEL chibi tự dựng (không lấy hình hãng/phim nào), ngồi kiệu ôm túi quà.
// - Mỗi người tự lái nhân vật của mình (cần gạt), hai người khiêng chung một kiệu, đòn đặt trên vai.
// - Kiệu LẮC khi: đi lệch khoảng cách, chạy hết tốc, bước lên/xuống bậc mà không nhảy. Lắc đầy vạch: RƠI 1 GÓI QUÀ.
// - Số quà còn trong túi là thanh máu. Hết quà: về cột mốc, túi đầy lại.
// - NHẢY: vượt gà/vịt chạy ngang, bậc bờ ruộng, ổ gà. Hai người nhảy lệch nhịp (>0,35 giây) là kiệu chao mạnh.
// - Va chướng ngại, sụp ổ gà, chao quá mạnh: ÔNG VĂNG khỏi kiệu kêu oai oái, rơi thêm quà; cả hai cùng giữ GIỮ để đặt ông lên lại.
// - GIỮ: bước rón rén (chậm một nửa), kiệu đỡ lắc.
import { Group, Mesh, BoxGeometry, CylinderGeometry, SphereGeometry, TorusGeometry, Vector3, MeshBasicMaterial, PlaneGeometry, IcosahedronGeometry, CanvasTexture, SRGBColorSpace } from '../../vendor/three.min.js';
import { makeToHe, mat, confetti, dust, GFX, xmasTree, giftBox, nameTag } from '../scene.js?v=713824b9';
import { buildLang, laneDress, canVot, conGa } from './khieng-lang.js?v=713824b9';
import { bunPose, bunArm } from './khieng-bun.js?v=713824b9';

const CD = 12000, T_M = 120000, T_END = 4500, L = 1.5, BAND = 0.25, DMIN = 0.6, DMAX = 2.35, SPEED = 1.8, PULL = 3, HOLD_SP = 0.5;
const LANEW = 1.65, SANTA_S = 0.66,Y0 = 0.3, ORIGIN_Z = -16, TRIP_MS = 1500, HET_MS = 2200, BAD_MS = 260, QUA = 6;
const JUMP_MS = 650, JUMP_H = 0.42, SYNC_MS = 350, LIFT_MS = 900, SHOULDER = 1.02;
// Đủ 6 người: 3 kiệu × 2 người (kiệu có đòn trước/sau nên mỗi người một đầu đòn; 3 kiệu đua song song cho vui).
// Góc máy thử (anh Long chọn): localStorage.kkcam = 'a' góc chung · 'b' sau-cao nhìn dọc đường · 'c' ngang hông kiểu đường đua cuộn.

const MAN = { name: 'Khiêng ông Noel qua làng',
  pts: [[0, 0], [0, -2.6], [0, -8.8], [0, -12.6], [0.8, -14.0], [0.8, -17.6], [-0.6, -19.2], [-0.6, -22.4], [-0.6, -25]],
  w: [2.6, 1.0, 0.85, 1.0, 1.1, 0.85, 0.85, 2.6], kinds: ['san', 'bo', 'cau', 'bo', 'bo', 'ngo', 'ngo', 'san'],
  steps: [[3.6, 4.4, 0, 0.32, 2], [6.8, 7.6, 0.32, 0, 2], [9.6, 10.6, 0, 0.18, 2], [10.6, 11.6, 0.18, 0, 2]] };
function buildPath(m) {
  const segs = []; let s = 0;
  for (let i = 0; i < m.pts.length - 1; i++) { const a = m.pts[i], b = m.pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz); segs.push({ a, b, w: m.w[i], s0: s, len, ux: dx / len, uz: dz / len }); s += len; }
  return { segs, end: s, steps: m.steps };
}
const P = buildPath(MAN);
const MUONG = [P.segs[2].s0, P.segs[2].s0 + P.segs[2].len];
const OBS = [
  { k: 'ga', s: 5.5, per: 3.0, ph: 0.0, n: 3 },
  { k: 'can', s: 0, per: 4.0, ph: 0.3 },
  { k: 'vit', s: 0, per: 2.8, ph: 0.6, n: 3 },
];
const HOLES = [1.7, 8.2, 15.4]; // ổ gà ngang đường (theo quãng đường s): phải nhảy qua
function proj(x, z) {
  let bs = 0, bc = Infinity, d = Infinity;
  for (const g of P.segs) {
    let t = ((x - g.a[0]) * g.ux + (z - g.a[1]) * g.uz); t = Math.max(0, Math.min(g.len, t));
    const c = Math.hypot(x - (g.a[0] + g.ux * t), z - (g.a[1] + g.uz * t));
    if (c < bc - 1e-6 || (c < bc + 1e-6 && g.s0 + t > bs)) { bc = c; bs = g.s0 + t; }
    d = Math.min(d, c - g.w / 2);
  }
  return { s: bs, d };
}
function segAt(s) { for (const g of P.segs) if (s <= g.s0 + g.len + 1e-6) return g; return P.segs[P.segs.length - 1]; }
function pointAt(s) { s = Math.max(0, Math.min(P.end, s)); const g = segAt(s), t = s - g.s0; return [g.a[0] + g.ux * t, g.a[1] + g.uz * t]; }
function yAt(s) {
  for (const [s0, s1, y0, y1, n] of P.steps) if (s >= s0 && s < s1) { const k = Math.floor((s - s0) / (s1 - s0) * n); return y0 + (y1 - y0) * (k + 1) / n; }
  let y = 0; for (const [s0, s1, , y1] of P.steps) if (s >= s1) y = y1; return y;
}
OBS[1].s = P.segs[4].s0 + P.segs[4].len / 2;
OBS[2].s = P.segs[6].s0 + 1.4;
const TRAPS = [...HOLES, ...P.steps.flatMap(([s0, s1, , , n]) => Array.from({ length: n }, (_, i) => s0 + (s1 - s0) * i / n)), ...OBS.filter(o => o.k !== 'can').map(o => o.s)].sort((a, b) => a - b); // chỗ phải NHẢY
const fr = (x) => x - Math.floor(x);
function critter(o, el, j) { const p = fr(el / 1000 / o.per + o.ph) * 1.0; return -2.4 + p * 4.8 - j * 0.38; }
function canDown(o, el) { const p = fr(el / 1000 / o.per + o.ph); return p < 0.12 ? p / 0.12 : p < 0.5 ? 1 : p < 0.62 ? 1 - (p - 0.5) / 0.12 : 0; }
const r2 = (v) => Math.round(v * 100) / 100;
const inAir = (g, id) => { const t = g.jt[id]; if (t == null) return false; const d = g.el - t; return d >= 0 && d < JUMP_MS; };

export default {
  id: 'khieng', name: 'Khiêng ông Noel qua làng', sub: '2 người một đội · giữ quà cho ông', minP: 2,
  hint: 'Hai người khiêng ông Noel ngồi kiệu ôm túi quà. Kéo cần để đi (đẩy nhẹ là bước êm), thấy ⚠ thì NHẢY qua gà, bậc, ổ gà (nhảy cùng lúc với bạn!). Lắc là quà rơi!',
  guide: [
    'Tay trái kéo cần để đi. Đẩy nhẹ là bước êm, kiệu đỡ lắc.',
    'Thấy ⚠ trên ổ gà, bậc, vạch gà chạy: tay phải bấm NHẢY. Hai người nhảy CÙNG LÚC, lệch nhịp là kiệu chao.',
    'Kiệu lắc đầy vạch là rơi một gói quà.',
    'Va chạm thì ông văng! Cả hai cùng giữ nút ĐỠ ÔNG để đặt ông lên lại. Về đích nhanh, còn nhiều quà thắng.',
  ],
  init(players) {
    const ids = players.map(p => p.id);
    const sh = [...ids]; for (let i = sh.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [sh[i], sh[j]] = [sh[j], sh[i]]; }
    const teams = []; let nb = 0;
    for (let i = 0; i < sh.length; i += 2) teams.push({ ids: [sh[i], sh[i + 1] || ('bot' + (++nb))] });
    const g = { type: 'khieng', k: Math.random().toString(36).slice(2, 7), st: 'cd', t: CD, left: T_M, ids, teams, pos: {}, off: {}, hold: {}, jc: {}, jt: {}, el: 0, endT: 0 };
    for (const tm of g.teams) { tm.fin = null; tm.fall = 0; tm.bad = 0; tm.cp = 0; tm.prog = 0; tm.qua = QUA; tm.lac = 0; tm.seq = 1; tm.why = ''; tm.grace = 1500; tm.hitCd = 0; tm.down = 0; tm.up = 0; tm.rot = 0; tm.chao = 0; tm.het = 0; placeAt(g, tm, 0.4); }
    return g;
  },
  input(g, id, d) {
    if (g.st !== 'go' || !g.ids.includes(id) || typeof d.x !== 'number' || typeof d.z !== 'number') return;
    const tm = g.teams.find(t => t.ids.includes(id)); if (!tm || tm.fin != null || tm.fall > 0) return;
    g.hold[id] = !!d.h;
    if (tm.down || d.q !== tm.seq) return; // ông đang nằm đất: đứng yên, chỉ nhận GIỮ
    g.pos[id] = [r2(d.x), r2(d.z)]; g.off[id] = !!d.off;
    if (typeof d.j === 'number' && d.j > (g.jc[id] || 0)) { g.jc[id] = d.j; jump(g, tm, id, g.el - Math.min(200, Math.max(0, d.ja || 0))); }
  },
  tick(g, dt, alive) {
    g.t -= dt;
    if (g.st === 'cd') { if (g.t <= 0) { g.st = 'go'; g.el = 0; } return null; }
    if (g.st === 'go') {
      g.left -= dt; g.el += dt; const sec = dt / 1000;
      for (const tm of g.teams) {
        if (tm.fin != null) continue;
        if (tm.fall > 0) { tm.fall -= dt; if (tm.fall <= 0) respawn(g, tm); continue; }
        const isBot = (id) => id.startsWith('bot') || !alive(id);
        // ông nằm đất: cả hai cùng giữ GIỮ đủ lâu thì đặt ông lên lại (bạn máy tự giữ)
        if (tm.down) { tm.downT = (tm.downT || 0) + dt; const both = tm.downT > 6000 ? tm.ids.some(id => !isBot(id) && g.hold[id]) : tm.ids.every(id => isBot(id) || g.hold[id]); /* bạn bỏ máy quá 6 giây: một người giữ cũng được */ tm.up = both ? tm.up + dt : Math.max(0, tm.up - dt * 0.5); if (tm.up >= LIFT_MS) { tm.down = 0; tm.up = 0; tm.grace = 1200; tm.seq++; tm.resp = { ...Object.fromEntries(tm.ids.map(id => [id, g.pos[id]])) }; } continue; }
        // bạn máy: đi theo bạn, giữ khi kiệu lắc mạnh
        tm.ids.forEach((id, k) => {
          if (!isBot(id)) return;
          const lead = tm.ids[1 - k], lp = g.pos[lead]; if (!lp) return;
          const ls = proj(lp[0], lp[1]).s, want = pointAt(ls + (k === 0 ? L : -L) * (1 + Math.sin(g.el / 900) * 0.1)), cur = g.pos[id] || want;
          const dx = want[0] - cur[0], dz = want[1] - cur[1], dd = Math.hypot(dx, dz), mv = Math.min(dd, 1.6 * sec);
          g.pos[id] = dd > 1e-4 ? [r2(cur[0] + dx / dd * mv), r2(cur[1] + dz / dd * mv)] : cur; g.off[id] = false; g.hold[id] = tm.lac > 0.45 || !!g.hold[lead];
        });
        const [a, b] = tm.ids.map(id => g.pos[id]); if (!a || !b) continue;
        const d = Math.hypot(a[0] - b[0], a[1] - b[1]), pa = proj(a[0], a[1]), pb = proj(b[0], b[1]);
        const off = g.off[tm.ids[0]] || g.off[tm.ids[1]] || pa.d > 0.08 || pb.d > 0.08;
        tm.prog = Math.min(pa.s, pb.s); tm.cp = Math.max(tm.cp, Math.floor((tm.prog - 0.5) / 4) * 4);
        const air = tm.ids.map(id => inAir(g, id));
        // --- kiệu lắc ---
        const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], spd = tm.lastMid ? Math.hypot(mid[0] - tm.lastMid[0], mid[1] - tm.lastMid[1]) / Math.max(sec, 1e-3) : 0; tm.lastMid = mid;
        tm.spd = (tm.spd || 0) + (spd - (tm.spd || 0)) * Math.min(1, sec * 5);
        const hf = (g.hold[tm.ids[0]] ? 0.5 : 0) + (g.hold[tm.ids[1]] ? 0.5 : 0);
        const e = Math.max(0, Math.abs(d - L) - 0.4);
        const grow = e * 1.9 + Math.max(0, tm.spd - 2.4) * 0.7; /* đi đều tay không rơi quà; chỉ giật/chạy cuống mới lắc */
        // bước lên/xuống bậc mà không nhảy: kiệu xóc
        [pa, pb].forEach((p, k) => { const y = yAt(p.s); if (tm.ly && Math.abs(y - tm.ly[k]) > 0.05 && !air[k]) tm.lac += 0.28; (tm.ly || (tm.ly = [y, y]))[k] = y; });
        // nhảy lệch nhịp: kiệu chao mạnh
        if (tm.jp && g.el - tm.jp.t > SYNC_MS) { tm.jp = null; tm.lac += 0.55; tm.chao++; tm.qua--; tm.rot++; } // nhảy lệch nhịp: kiệu chao, rơi ngay 1 gói quà
        if (tm.crCd > 0) { tm.crCd -= dt; tm.lac = Math.max(0, tm.lac - sec * 0.5); } else tm.lac = Math.max(0, Math.min(1.3, tm.lac + (grow * (1 - 0.65 * hf) - (0.38 + 0.5 * hf)) * sec));
        if (tm.hitCd > 0) tm.hitCd -= dt;
        let why = tm.qua <= 0 ? 'het' : '';
        if (why) { /* hết quà vì nhảy lệch */ } else if (tm.lac >= 1.15) why = 'chao'; // chao quá mạnh: ông văng
        else if (tm.lac >= 1) { tm.qua--; tm.rot++; tm.lac = 0.45; tm.crCd = 1200; if (tm.qua <= 0) why = 'het'; }
        // --- va chướng ngại (đang nhảy thì qua được gà/vịt/ổ gà, không qua được cần vọt) ---
        if (!why && tm.grace <= 0 && tm.hitCd <= 0) {
          for (const o of OBS) {
            const sA = pa.s, sB = pb.s, sM = (sA + sB) / 2;
            if (o.k === 'can') { if (canDown(o, g.el) > 0.7 && [sA, sB, sM].some(s => Math.abs(s - o.s) < 0.32)) { why = 'can'; break; } continue; }
            const [ox, oz] = pointAt(o.s), sg = segAt(o.s), nx = -sg.uz, nz = sg.ux;
            for (let j = 0; j < o.n && !why; j++) { const off2 = critter(o, g.el, j), cx = ox + nx * off2, cz = oz + nz * off2; [a, b].forEach((p, k) => { if (!why && !air[k] && Math.hypot(p[0] - cx, p[1] - cz) < 0.3) why = o.k; }); }
            if (why) break;
          }
          if (!why) [pa, pb].forEach((p, k) => { if (!why && !air[k] && HOLES.some(h => Math.abs(p.s - h) < 0.16)) why = 'o'; });
        }
        // --- vấp: xa / sát / bước khỏi đường ---
        if (!why) { if (tm.grace > 0) { tm.grace -= dt; tm.bad = 0; } else if (off || d > DMAX || d < DMIN) tm.bad += dt; else tm.bad = 0;
          if (tm.bad >= BAD_MS) { tm.bad = 0; why = off ? 'lech' : d > DMAX ? 'xa' : 'sat'; } }
        if (why) {
          if (why !== 'het') { tm.qua--; tm.rot++; if (tm.qua <= 0) why = 'het'; }
          tm.why = why; tm.lac = 0; tm.jp = null; tm.fall = why === 'het' ? HET_MS : TRIP_MS; if (why === 'het') tm.het++; tm.hitCd = 600; continue;
        }
        if (pa.s >= P.end - 2.1 && pb.s >= P.end - 2.1) { tm.fin = g.el; g.left = Math.min(g.left, 30000); }
      }
      const live = g.teams.filter(tm => tm.ids.some(id => !id.startsWith('bot') && alive(id)));
      if (g.left <= 0 || live.every(tm => tm.fin != null)) { g.st = 'end'; g.endT = T_END; }
      return null;
    }
    if (g.st === 'end') {
      g.endT -= dt;
      if (g.endT <= 0) {
        const ord = g.teams.map((tm, i) => i).sort((x, y) => { const A = g.teams[x], B = g.teams[y]; if (A.fin != null && B.fin != null) return A.fin - B.fin; if (A.fin != null) return -1; if (B.fin != null) return 1; return (B.prog || 0) - (A.prog || 0); });
        const places = ord.map(ti => g.teams[ti].ids.filter(id => !id.startsWith('bot')));
        const extra = {}; g.teams.forEach(tm => tm.ids.forEach(id => { extra[id] = (tm.fin != null ? `về đích ${Math.round(tm.fin / 1000)} giây` : 'chưa về đích') + ` · còn ${tm.qua}/${QUA} quà`; }));
        return { places, note: 'Khiêng ông Noel qua làng xong!', extra };
      }
    }
    return null;
  },
  snap(g) {
    return { type: g.type, k: g.k, st: g.st, t: g.t, left: g.left, el: g.el, ids: g.ids, pos: g.pos, hold: g.hold, jt: g.jt,
      teams: g.teams.map(tm => ({ ids: tm.ids, fin: tm.fin, fall: tm.fall, seq: tm.seq, resp: tm.resp, why: tm.why, qua: tm.qua, rot: tm.rot, lac: r2(tm.lac), chao: tm.chao, down: tm.down, up: tm.up, het: tm.het, prog: tm.prog })) };
  },

  view(ctx, first) {
    const { stage, hud, panel, me } = ctx;
    let snap = first, snapAt = performance.now();
    const root = new Group(); root.position.z = ORIGIN_Z; stage.layer.add(root);
    const T = snap.teams.length, laneX = (ti) => (ti - (T - 1) / 2) * LANEW;
    const myTi = snap.teams.findIndex(tm => tm.ids.includes(me.id)), iAmIn = myTi >= 0;
    const mySlot = iAmIn ? snap.teams[myTi].ids.indexOf(me.id) : -1;
    const nameOf = (id) => id.startsWith('bot') ? 'Bạn máy' : (ctx.player(id) || {}).name || '?';

    // ---------- cảnh + đường + chướng ngại + chút Noel (cây thông, dây đèn) ----------
    const scene = buildLang(root, { T, laneX, P, q: GFX.q, Y0, mS: MUONG });
    const obsV = [], trees = [];
    const cvTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t; };
    // lòng ổ gà: viền đất sáng → thành hố phía xa sáng (đáy canvas = phía xa máy quay) → đáy đen; nhìn ra hố sâu chứ không phải vệt sơn
    const pitM = new MeshBasicMaterial({ transparent: true, depthWrite: false, map: cvTex(256, 128, (x, w, h) => {
      x.save(); x.translate(w / 2, h / 2); x.scale(1, h / w);
      x.beginPath(); x.arc(0, 0, w / 2 - 2, 0, Math.PI * 2); x.fillStyle = '#6b4a2a'; x.fill(); // miệng hố
      x.beginPath(); x.arc(0, 0, w / 2 - 14, 0, Math.PI * 2); x.fillStyle = '#3a2614'; x.fill(); // thành hố tối
      x.beginPath(); x.arc(0, 0, w / 2 - 14, 0.15, Math.PI - 0.15); x.arc(0, 34, w / 2 - 30, Math.PI - 0.3, 0.3, true); x.closePath(); x.fillStyle = '#8a6440'; x.fill(); // thành phía xa có nắng
      const g = x.createRadialGradient(0, -14, 4, 0, -10, w / 2 - 34); g.addColorStop(0, '#050302'); g.addColorStop(0.7, '#140c06'); g.addColorStop(1, 'rgba(20,12,6,0)');
      x.beginPath(); x.ellipse(0, -10, w / 2 - 30, w / 2 - 40, 0, 0, Math.PI * 2); x.fillStyle = g; x.fill(); // đáy sâu tối
      x.restore(); }) });
    const clodM = mat('#9a7448', 0.95), flagM = mat('#e0302a', 0.6), edgeM = new MeshBasicMaterial({ color: '#fff1b8' });
    const zoneM = new MeshBasicMaterial({ transparent: true, opacity: 0.85, depthWrite: false, map: cvTex(256, 64, (x, w, h) => { for (let i = -2; i < 18; i++) { x.fillStyle = i % 2 ? '#f2c14e' : '#7a4a22'; x.beginPath(); x.moveTo(i * 16, 0); x.lineTo(i * 16 + 16, 0); x.lineTo(i * 16 + 32, h); x.lineTo(i * 16 + 16, h); x.closePath(); x.fill(); } }) });
    const warn = nameTag('⚠ NHẢY!', '#e8501f', true); warn.scale.multiplyScalar(1.7); warn.visible = false; warn.userData.tag = false; /* không cho máy dàn nhãn đẩy lệch khỏi bẫy */ root.add(warn); // báo bẫy phía trước kiệu mình
    const bulbC = ['#ff4d4d', '#ffd84a', '#5fd36b', '#5aa8ff'].map(c => new MeshBasicMaterial({ color: c })), bulbOff = new MeshBasicMaterial({ color: '#5a4a3a' }), bulbs = [];
    // MỘT đường làng rộng chung cho cả 3 kiệu (anh Long/phiên mẹ 13/12: ba kiệu đi song song gần nhau, không mỗi kiệu một bờ riêng)
    const EXW = (T - 1) * LANEW, PW = { ...P, segs: P.segs.map(g => ({ ...g, w: g.w + EXW })) };
    { const road = new Group(); root.add(road); laneDress(road, PW, Y0, yAt, MAN.kinds); }
    for (let ti = 0; ti < T; ti++) {
      const lane = new Group(); lane.position.x = laneX(ti); root.add(lane);
      // cọc tre + dây đèn Noel chỉ ở hai mép ngoài của đường chung
      for (const sd of (T === 1 ? [-1, 1] : ti === 0 ? [-1] : ti === T - 1 ? [1] : [])) {
        for (let s = 4; s < P.end - 2.5; s += 4) { const [x, z] = pointAt(s), sg = segAt(s), w = sd * (sg.w / 2 + 0.18); const f = new Mesh(new BoxGeometry(0.03, 0.55, 0.03), mat('#7a5a2e')); f.position.set(x - sg.uz * w, Y0 + yAt(s) + 0.27, z + sg.ux * w); lane.add(f); }
        for (let s = 0.6, i = 0; s < P.end - 1; s += 0.55, i++) { const [x, z] = pointAt(s), sg = segAt(s), w = sd * (sg.w / 2 + 0.16); const bl = new Mesh(new SphereGeometry(0.045, 6, 5), bulbC[i % 4]); bl.position.set(x - sg.uz * w, Y0 + yAt(s) + 0.5 + Math.sin(i * 1.3) * 0.04, z + sg.ux * w); bl.userData.on = bulbC[i % 4]; bl.userData.i = i; lane.add(bl); bulbs.push(bl); }
      }
      // ổ gà (anh Long 13/12 "bẫy nhìn rõ, có chiều sâu"): lòng hố tối dần vào sâu, thành hố phía xa sáng (như nắng rọi), gờ đất vụn nhô quanh miệng, 2 cọc cờ đỏ báo hố
      for (const hs of HOLES) {
        const [x, z] = pointAt(hs), sg = segAt(hs), yy = Y0 + yAt(hs), ry = Math.atan2(sg.ux, sg.uz), hw = Math.min(0.56, sg.w * 0.46), hd = 0.24; // G95: NGANG đường
        const grp = new Group(); grp.position.set(x, yy, z); grp.rotation.y = ry; lane.add(grp);
        const pit = new Mesh(new PlaneGeometry(2, 2), pitM); pit.rotation.x = -Math.PI / 2; pit.scale.set(hw, hd, 1); pit.position.y = 0.012; pit.renderOrder = 1; grp.add(pit);
        for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2 + 0.2, cl = new Mesh(new IcosahedronGeometry(0.045 + (i % 3) * 0.015, 0), clodM); cl.position.set(Math.cos(a) * hw * 1.08, 0.02, Math.sin(a) * hd * 1.25); cl.rotation.set(i, i * 2, 0); cl.castShadow = true; grp.add(cl); }
        for (const sd of [-1, 1]) { const st = new Mesh(new CylinderGeometry(0.018, 0.022, 0.5, 6), mat('#7a5a2e')); st.position.set(sd * (hw + 0.16), 0.25, 0); st.castShadow = true; grp.add(st); const fl = new Mesh(new BoxGeometry(0.16, 0.1, 0.01), flagM); fl.position.set(sd * (hw + 0.16) + sd * 0.08, 0.44, 0); grp.add(fl); }
      }
      // bậc bờ ruộng: gờ trắng vàng ở mép mỗi bậc (thấy được chỗ phải nhảy)
      for (const [s0, s1, , , n] of P.steps) for (let i = 0; i < n; i++) { const se = s0 + (s1 - s0) * i / n + 0.01, [x, z] = pointAt(se), sg = segAt(se); const ed = new Mesh(new BoxGeometry(LANEW - 0.12, 0.03, 0.06), edgeM); ed.position.set(x, Y0 + Math.max(yAt(se - 0.03), yAt(se)) + 0.016, z); ed.rotation.y = Math.atan2(sg.ux, sg.uz); lane.add(ed); }
      // đường gà/vịt chạy ngang: vạch kẻ sọc vàng nâu ngang đường
      for (const o of OBS) if (o.k !== 'can') { const [x, z] = pointAt(o.s), sg = segAt(o.s); const zb = new Mesh(new PlaneGeometry(LANEW - 0.12, 0.7), zoneM); zb.rotation.set(-Math.PI / 2, 0, Math.atan2(sg.ux, sg.uz) + Math.PI); zb.position.set(x, Y0 + yAt(o.s) + 0.008, z); zb.renderOrder = 1; lane.add(zb); }
      obsV[ti] = OBS.map(o => {
        const [ox, oz] = pointAt(o.s), sg = segAt(o.s);
        if (o.k === 'can') { const c = canVot(); c.g.position.set(ox - sg.uz * -1.35, Y0 - 0.02, oz + sg.ux * -1.35); c.g.rotation.y = Math.atan2(sg.ux, sg.uz); lane.add(c.g); return { o, c }; }
        const an = []; for (let j = 0; j < o.n; j++) { const a = conGa(o.k === 'vit'); a.scale.setScalar(o.k === 'vit' ? 1.15 : 1.25); lane.add(a); an.push(a); }
        return { o, an, ox, oz, nx: -sg.uz, nz: sg.ux, sg };
      });
    }
    // cây thông hai bên sân xuất phát, giữa đường và sân đình
    for (const [x, z, s] of [[-(T * LANEW) / 2 - 1.2, -0.6, 0.55], [(T * LANEW) / 2 + 1.2, -1.2, 0.5], [-(T * LANEW) / 2 - 1.6, -10, 0.6], [(T * LANEW) / 2 + 1.5, -13.5, 0.55], [-(T * LANEW) / 2 - 1.3, -23.5, 0.6], [(T * LANEW) / 2 + 1.3, -24, 0.6]]) { const t = xmasTree(s); t.position.set(x, Y0 - 0.25, z); root.add(t); trees.push(t); }

    // ---------- kiệu (2 đòn trên vai) + ông Noel ngồi ôm túi quà ----------
    const poleM = mat('#8a5a33'), redM = mat('#c23a2c', 0.5), goldM = mat('#e8b03a', 0.35), sackM = mat('#8b6a45', 0.9);
    const GIFTC = [['#2f6fb8', '#f2c14e'], ['#4f9d3a', '#ffffff'], ['#f2c14e', '#d8452f'], ['#7b4fb0', '#f2c14e'], ['#e07aa0', '#ffffff'], ['#2fa8a0', '#f2c14e']];
    const makeItem = () => {
      const it = new Group(), tilt = new Group(); it.add(tilt);
      for (const sd of [-1, 1]) { const p = new Mesh(new CylinderGeometry(0.035, 0.035, 2.3, 8), poleM); p.rotation.x = Math.PI / 2; p.position.x = sd * 0.21; tilt.add(p); }
      const base = new Mesh(new BoxGeometry(0.62, 0.06, 0.62), redM); base.position.y = 0.05; tilt.add(base);
      for (const [x, z] of [[-0.28, -0.28], [0.28, -0.28], [-0.28, 0.28], [0.28, 0.28]]) { const k = new Mesh(new SphereGeometry(0.04, 8, 6), goldM); k.position.set(x, 0.1, z); tilt.add(k); }
      const back = new Mesh(new BoxGeometry(0.6, 0.38, 0.05), redM); back.position.set(0, 0.26, -0.29); tilt.add(back); // tựa lưng ghế kiệu
      tilt.children.forEach(o => { if (o.isMesh) { o.userData.sh = 1; o.receiveShadow = true; } }); // đòn + ghế không đổ bóng: bóng dài đòn kiệu nhìn như con thuyền đen dưới đất
      const seat = new Group(); seat.position.y = 0.08; tilt.add(seat);
      const santa = makeToHe(0, null, { santa: true }); santa.root.scale.setScalar(SANTA_S); if (santa.anim) santa.anim('sit'); santa.root.rotation.y = 0; santa.noAir = true;
      { // đầu ông tự dựng: tóc bạc trùm (thay tóc đen của mẫu), mặt hồng, mắt, mũi đỏ, má hồng
        const sh = santa.head, h2 = sh.userData.top || 0.5, w2 = sh.userData.hw || 0.3, wM = mat('#f7f4ee', 0.95), skin = mat('#f4c8a2', 0.8);
        const hair = new Mesh(new SphereGeometry(1, 18, 12), wM); hair.scale.set(w2 * 1.06, h2 * 0.98, w2 * 1.06); hair.position.set(0, 0, -w2 * 0.06); sh.add(hair);
        const face = new Mesh(new SphereGeometry(1, 16, 12), skin); face.scale.set(w2 * 0.78, h2 * 0.62, w2 * 0.42); face.position.set(0, -h2 * 0.02, w2 * 0.78); sh.add(face);
        for (const sx of [-1, 1]) {
          const e = new Mesh(new SphereGeometry(1, 8, 6), mat('#2a1a12', 0.4)); e.scale.setScalar(w2 * 0.09); e.position.set(sx * w2 * 0.3, h2 * 0.12, w2 * 1.17); sh.add(e);
          const ck = new Mesh(new SphereGeometry(1, 8, 6), mat('#f08a8a', 0.9)); ck.scale.set(w2 * 0.14, w2 * 0.09, w2 * 0.05); ck.position.set(sx * w2 * 0.45, -h2 * 0.08, w2 * 1.12); sh.add(ck);
          const br = new Mesh(new SphereGeometry(1, 8, 6), wM); br.scale.set(w2 * 0.18, w2 * 0.06, w2 * 0.06); br.position.set(sx * w2 * 0.3, h2 * 0.27, w2 * 1.12); sh.add(br);
        }
        const nose = new Mesh(new SphereGeometry(1, 10, 8), mat('#e0574a', 0.6)); nose.scale.setScalar(w2 * 0.13); nose.position.set(0, -h2 * 0.05, w2 * 1.22); sh.add(nose);
      }
      // túi quà ôm trong lòng: số gói nhô ra = số quà còn lại (thanh máu nhìn thấy được)
      const bag = new Group(); bag.position.set(0, 0.16, 0.44); bag.scale.setScalar(1.6); santa.root.add(bag); // túi to, nhô hẳn ra trước bụng cho thấy rõ
      const sack = new Mesh(new SphereGeometry(0.2, 12, 10), sackM); sack.scale.set(1.15, 0.9, 0.85); bag.add(sack);
      const gifts = GIFTC.map(([c, r], i) => { const gb = giftBox(c, r, 0.17); const a = (i / QUA) * Math.PI * 2; gb.position.set(Math.cos(a) * 0.12, 0.13 + (i % 2) * 0.07, Math.sin(a) * 0.08); gb.rotation.y = a; bag.add(gb); return gb; });
      seat.add(santa.root);
      const say = nameTag('Oai oái!', '#d23a2c', true); say.visible = false; say.position.y = 1.15; say.scale.multiplyScalar(2.2); santa.root.add(say);
      it.userData = { tilt, seat, santa, gifts, say };
      return it;
    };

    // ---------- người khiêng: ĐÚNG 6 nhân vật của game (mặt, đồ, màu riêng như mọi trò khác) — G93: không tự dựng người khác bộ ----------
    const chars = new Map(), items = [];
    snap.teams.forEach((tm, ti) => {
      tm.ids.forEach((id) => {
        const p = ctx.player(id), col = p ? p.color : 6;
        const ch = makeToHe(col % 6, nameOf(id) + (id === me.id ? ' (bạn)' : ''));
        if (ch.tag) ch.tag.scale.multiplyScalar(0.72); // nhãn nhỏ: 6 người đứng sát nhau, nhãn to che mặt nhau
        if (id === me.id) { const rg = new Mesh(new TorusGeometry(0.36, 0.045, 6, 28), new MeshBasicMaterial({ color: '#ffd84a' })); rg.rotation.x = Math.PI / 2; rg.position.y = 0.04; ch.root.add(rg); }
        ch.vel = new Vector3(); ch.jy = 0;
        root.add(ch.root); chars.set(id, ch);
      });
      const g = makeItem(); root.add(g); items[ti] = { g, roll: 0, rollV: 0, pitch: 0, pitchV: 0, rot: tm.rot || 0, chao: tm.chao || 0, wob: 0, sp: 0, fly: null };
    });

    // ---------- bảng: 2 tay là đủ (anh Long 13/12 "màn ngang không đủ tay"): tay trái cần gạt (đẩy nhẹ = bước êm), tay phải MỘT nút NHẢY (ông ngã thì nút thành ĐỠ ÔNG, giữ để đặt lên) ----------
    // Màn ngang: bảng biến thành lớp nút đè lên cảnh (css .kk-ui), cảnh 3D tràn màn.
    panel.innerHTML = `<div class="kk-ui">
      <div class="kk-info"><div class="dh-top"><b id="kk-m"></b><span id="kk-team"></span></div>
      <div class="kk-dist"><i class="kk-ok"></i><b id="kk-mark"></b><span>sát</span><span>vừa</span><span>xa</span></div></div>
      <div class="kk-row"><div class="kk-padw"><div class="kk-pad" id="kk-pad"><div class="kk-knob" id="kk-knob"></div></div><small>đẩy nhẹ: bước êm</small></div><div class="note" id="kk-note"></div>
        <button id="kk-jump" class="kk-act">NHẢY</button></div></div>`;
    const mEl = panel.querySelector('#kk-m'), tEl = panel.querySelector('#kk-team'), note = panel.querySelector('#kk-note');
    const pad = panel.querySelector('#kk-pad'), knob = panel.querySelector('#kk-knob'), mark = panel.querySelector('#kk-mark'), jumpB = panel.querySelector('#kk-jump');
    const joy = { x: 0, y: 0, on: false, id: null, hold: false };
    const setJoy = (e) => { const r = pad.getBoundingClientRect(), R = r.width / 2 - 14; let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2); const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; } joy.x = dx / R; joy.y = dy / R; knob.style.transform = `translate(${dx}px, ${dy}px)`; };
    pad.addEventListener('pointerdown', (e) => { e.preventDefault(); joy.on = true; joy.id = e.pointerId; try { pad.setPointerCapture(e.pointerId); } catch {} setJoy(e); });
    pad.addEventListener('pointermove', (e) => { if (joy.on && e.pointerId === joy.id) setJoy(e); });
    const endJoy = (e) => { if (e.pointerId !== joy.id) return; joy.on = false; joy.x = joy.y = 0; knob.style.transform = ''; };
    pad.addEventListener('pointerup', endJoy); pad.addEventListener('pointercancel', endJoy);
    const isDown = () => iAmIn && !!snap.teams[myTi].down;
    const actOff = (e) => { e.preventDefault(); joy.hold = false; jumpB.classList.remove('on'); };
    const mine = { x: 0, z: 0, seq: -1, j: 0, jT: -1e9 };
    const doJump = () => { if (!iAmIn || snap.st !== 'go') return; const tm = snap.teams[myTi]; if (tm.fin != null || tm.fall > 0 || tm.down) return; const now = performance.now(); if (now - mine.jT < JUMP_MS) return; mine.j++; mine.jT = now; jumpB.style.transform = 'scale(0.9)'; setTimeout(() => jumpB.style.transform = '', 120); send(); };
    jumpB.addEventListener('pointerdown', (e) => { e.preventDefault(); if (isDown()) { joy.hold = true; jumpB.classList.add('on'); } else doJump(); });
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) jumpB.addEventListener(ev, actOff);
    const keys = {}; const kd = (e) => { const was = keys[e.key]; keys[e.key] = e.type === 'keydown'; if (e.type === 'keydown' && !was && (e.key === 'j' || e.key === 'J' || e.key === 'Enter')) doJump(); };
    addEventListener('keydown', kd); addEventListener('keyup', kd);
    const softJ = () => { const m = Math.hypot(joy.x, joy.y); return joy.on && m > 0.05 && m < 0.6; }; // đẩy cần nhẹ = bước êm (thay nút GIỮ)
    const holding = () => joy.hold || !!keys[' '] || !!keys.Shift || (isDown() && (!!keys.j || !!keys.J || !!keys.Enter)) || softJ();

    const partnerId = iAmIn ? snap.teams[myTi].ids[1 - mySlot] : null;
    const lp = new Map(), pv = { x: 0, z: 0, last: null, t: 0, seq: -1 };
    const send = () => { if (!iAmIn || snap.st !== 'go') return; const tm = snap.teams[myTi]; if (tm.fin != null || tm.fall > 0 || mine.seq !== tm.seq) return; /* chưa nhận chỗ đứng mới thì chưa gửi (tránh gửi 0,0 lúc vào trận) */ const pr = proj(mine.x, mine.z); ctx.send({ x: r2(mine.x), z: r2(mine.z), off: pr.d > 0.08, q: tm.seq, h: holding() ? 1 : 0, j: mine.j, ja: Math.round(performance.now() - mine.jT) }); };
    const iv = setInterval(send, 120);

    // quà rơi + bụi
    const bits = [];
    const dropGift = (it, n = 1) => { const sa = it.g.userData.santa; for (let i = 0; i < n; i++) { const [c, r] = GIFTC[(it.rot + i) % GIFTC.length]; const gb = giftBox(c, r, 0.3); sa.root.getWorldPosition(gb.position); gb.position.y += 0.5; stage.layer.add(gb); gb.userData = { v: new Vector3((Math.random() - 0.5) * 2.4, 2.6 + Math.random(), (Math.random() - 0.5) * 2.4), w: new Vector3(Math.random() * 8, Math.random() * 8, 0), t: 3.2, floor: gb.position.y - 1.6 }; bits.push(gb); } };

    const v = new Vector3(), tmp = new Vector3(), tmp2 = new Vector3();
    const fallAt = {}; let camT = null;
    const jumpK = (id, el, now) => { let d; if (id === me.id && iAmIn) d = now - mine.jT; else { const t = snap.jt && snap.jt[id]; if (t == null) return 0; d = el - t; } return d >= 0 && d < JUMP_MS ? Math.sin(Math.PI * d / JUMP_MS) : 0; };
    const frame = (dt, tt) => {
      const s = snap, now = performance.now(), el = s.st === 'go' ? s.el + (now - snapAt) : s.el;
      scene.tick(dt, tt);
      trees.forEach(t => t.userData.tick(tt));
      if (((tt * 3) | 0) !== frame.bk) { frame.bk = (tt * 3) | 0; bulbs.forEach(b => { b.material = (b.userData.i + frame.bk) % 3 ? b.userData.on : bulbOff; }); }
      obsV.forEach(L2 => L2.forEach(ov => {
        const o = ov.o;
        if (ov.c) { const k = canDown(o, el); ov.c.arm.rotation.z = -(1 - k) * 0.75 + Math.sin(tt * 5) * 0.02 * k; return; }
        ov.an.forEach((a, j) => { const off = critter(o, el, j), dir = Math.sign(4.8 / o.per) || 1; a.position.set(ov.ox + ov.nx * off, Y0 + yAt(o.s) + Math.abs(Math.sin(tt * 14 + j)) * 0.05, ov.oz + ov.nz * off); a.rotation.y = Math.atan2(ov.nx * dir, ov.nz * dir); a.visible = Math.abs(off) < 1.6; a.userData.body.rotation.z = Math.sin(tt * 20 + j) * 0.15; });
      }));
      // --- báo bẫy: bẫy gần nhất trước mặt kiệu mình (0,3–2,4 bước) hiện "⚠ NHẢY!" nhấp nháy trên bẫy ---
      if (iAmIn && s.st === 'go') {
        const tm = s.teams[myTi], fs = Math.max(...tm.ids.map(id => { const p = id === me.id ? [mine.x, mine.z] : s.pos[id]; return p ? proj(p[0], p[1]).s : 0; }));
        const ts = tm.fin == null && !tm.down && !(tm.fall > 0) ? TRAPS.find(t => t - fs > 0.3 && t - fs < 2.4) : undefined;
        warn.visible = ts !== undefined;
        if (warn.visible) { const [x, z] = pointAt(ts); warn.position.set(laneX(myTi) + x, Y0 + yAt(ts) + 0.75 + Math.abs(Math.sin(tt * 6)) * 0.12, z); warn.material.opacity = 0.75 + 0.25 * Math.sin(tt * 12); }
      } else warn.visible = false;
      // --- tự đi ---
      if (iAmIn) {
        const tm = s.teams[myTi];
        if (tm.seq !== mine.seq) { const rp = tm.resp && tm.resp[me.id]; if (rp) { mine.x = rp[0]; mine.z = rp[1]; } mine.seq = tm.seq; mine.frz = 0.4; }
        if (mine.frz > 0) mine.frz -= dt;
        if (s.st === 'go' && tm.fin == null && !(tm.fall > 0) && !tm.down && !(mine.frz > 0)) {
          let jx = joy.x, jy = joy.y;
          if (keys.ArrowLeft) jx = -1; if (keys.ArrowRight) jx = 1; if (keys.ArrowUp) jy = -1; if (keys.ArrowDown) jy = 1;
          const jl = Math.hypot(jx, jy); if (jl > 1) { jx /= jl; jy /= jl; }
          const sp = SPEED * (holding() && !softJ() ? HOLD_SP : 1); // đẩy nhẹ đã chậm theo độ đẩy cần, không chia đôi thêm
          mine.x += jx * sp * dt; mine.z += jy * sp * dt;
          const pp = s.pos[partnerId];
          if (pp) { const px = pp[0] + pv.x * 0.25, pz = pp[1] + pv.z * 0.25, dx = px - mine.x, dz = pz - mine.z, d = Math.hypot(dx, dz) || 1e-3, e = d - L, dz0 = BAND + 0.15; if (e > dz0) { const k = (e - dz0) * PULL * dt; mine.x += dx / d * k; mine.z += dz / d * k; } }
        }
      }
      // --- từng đội ---
      const camFti = iAmIn ? myTi : 0, camSide = laneX(camFti) < 0 ? -1 : 1;
      snap.teams.forEach((tm, ti) => {
        const X = laneX(ti), it = items[ti], ud = it.g.userData, sa = ud.santa;
        const falling = tm.fall > 0; if (falling && !fallAt[ti]) fallAt[ti] = now; if (!falling && fallAt[ti]) fallAt[ti] = 0;
        const fk = falling ? Math.min(1, (now - fallAt[ti]) / 450) : 0;
        const wp = tm.ids.map(id => {
          let p; if (id === me.id && iAmIn) p = [mine.x, mine.z];
          else { // MƯỢT (anh Long 13/12 "chuyển động không mượt"): vị trí bạn tới từng nấc ~0,1s → đoán đà đi giữa 2 nấc, không giật cục
            const tg = s.pos[id]; if (!tg) return null; let c = lp.get(id);
            if (!c) { c = { p: [...tg], t: [...tg], v: [0, 0], at: now }; lp.set(id, c); }
            if (tg[0] !== c.t[0] || tg[1] !== c.t[1]) { const gap = Math.max(60, Math.min(400, now - c.at)) / 1000; c.v[0] += ((tg[0] - c.t[0]) / gap - c.v[0]) * 0.5; c.v[1] += ((tg[1] - c.t[1]) / gap - c.v[1]) * 0.5; c.t = [...tg]; c.at = now; }
            const ah = Math.min(0.15, (now - c.at) / 1000), px = c.t[0] + c.v[0] * ah, pz = c.t[1] + c.v[1] * ah, k = Math.min(1, dt * 8);
            c.p[0] += (px - c.p[0]) * k; c.p[1] += (pz - c.p[1]) * k; if (now - c.at > 400) { c.v[0] = c.v[1] = 0; } p = c.p; }
          const pr = proj(p[0], p[1]); return { x: p[0], z: p[1], y: yAt(pr.s) };
        });
        if (!wp[0] || !wp[1]) return;
        const fx = wp[0].x - wp[1].x, fz = wp[0].z - wp[1].z, dist = Math.hypot(fx, fz) || 1e-3, yaw = Math.atan2(fx, fz);
        const lac = tm.lac || 0, rough = falling ? 1 : Math.max(0, lac - 0.6) * 1.5; // chỉ oặt khi va/ngã hoặc lắc rất mạnh; đi thường gọn
        const jk = tm.ids.map(id => jumpK(id, el, now));
        tm.ids.forEach((id, k) => {
          const ch = chars.get(id); if (!ch) return; const w = wp[k];
          const prev = v.copy(ch.root.position);
          ch.root.position.x += (X + w.x - ch.root.position.x) * Math.min(1, dt * 14); ch.root.position.z += (w.z - ch.root.position.z) * Math.min(1, dt * 14);
          const gy = Y0 + w.y + jk[k] * JUMP_H; ch.root.position.y += (gy - ch.root.position.y) * Math.min(1, dt * (jk[k] > 0 ? 30 : 12));
          ch.vel.lerp(prev.subVectors(ch.root.position, prev).divideScalar(Math.max(dt, 1e-3)).setY(0), Math.min(1, dt * 8));
          ch.root.rotation.y = yaw;
          const hld = !!(s.hold && s.hold[id]) || (id === me.id && holding());
          bunPose(ch, dt, { fwd: 0, side: 0, spd: 0, strain: rough, itRoll: it.roll * 0.4, itPitch: it.pitch * 0.4, falling, fk, k, popped: false, hold: hld });
          if (!falling && rough < 0.3) { // đi thường: lưng thẳng, đầu thẳng, chỉ nhún nhẹ theo bước (anh Long chê "lôm côm")
            const sp = ch.vel.length(), ph = (ch.wph = (ch.wph || 0) + dt * (4 + sp * 6));
            ch.body.rotation.set(0.04 + (hld ? 0.08 : 0), 0, Math.sin(ph) * 0.025 * Math.min(1, sp));
            ch.body.position.y = -Math.abs(Math.sin(ph)) * 0.03 * Math.min(1, sp) - (hld ? 0.06 : 0);
            ch.head.rotation.set(-0.05, 0, 0);
          }
          const mood = falling ? 'ngac' : tm.down ? 'gang' : tm.fin != null ? 'vui' : lac > 0.6 ? 'gang' : 'thuong';
          if (ch.mood !== mood) ch.face(mood);
          if (falling && fk >= 1 && !ch.thud) { ch.thud = true; dust(stage, ch.root.getWorldPosition(new Vector3()), 8, 0.8); if (id === me.id) { stage.shake(0.4); ctx.vibrate(60); } }
          if (!falling) ch.thud = false;
          if (ch.tag.visible) { ch.head.getWorldPosition(tmp); tmp.y += 0.3; /* G82: nhãn sát đỉnh đầu, không đè thân */ ch.root.worldToLocal(tmp); ch.tag.position.lerp(tmp, Math.min(1, dt * 20)); }
        });
        // kiệu: đòn trên vai hai người
        const A = chars.get(tm.ids[0]).root.position, B = chars.get(tm.ids[1]).root.position, g = it.g;
        g.position.set((A.x + B.x) / 2, (A.y + B.y) / 2 + SHOULDER, (A.z + B.z) / 2); g.rotation.set(0, yaw, 0);
        const pitchT = -Math.atan2(A.y - B.y, dist), dv = chars.get(tm.ids[0]).vel.clone().sub(chars.get(tm.ids[1]).vel);
        const rollT = Math.max(-0.4, Math.min(0.4, (dv.x * Math.cos(yaw) - dv.z * Math.sin(yaw)) * 0.2));
        if ((tm.chao || 0) > it.chao) { it.chao = tm.chao; it.rollV += (Math.random() < 0.5 ? -1 : 1) * 9; it.pitchV += 4; if (ti === myTi) { stage.shake(0.35); ctx.vibrate(80); } }
        it.pitchV += ((pitchT - it.pitch) * 60 - it.pitchV * 6) * dt; it.pitch += it.pitchV * dt;
        it.rollV += ((rollT - it.roll) * 26 - it.rollV * 3 + (Math.random() - 0.5) * (Math.max(0, Math.abs(dist - L) - 0.12) + lac * 0.7) * 50) * dt; it.roll = Math.max(-0.7, Math.min(0.7, it.roll + it.rollV * dt));
        ud.tilt.rotation.set(it.pitch, 0, it.roll);
        if (falling) { g.position.y -= 0.5 * fk * fk; ud.tilt.rotation.z += fk * 0.5 * (ti % 2 ? 1 : -1); }
        // quà rơi khỏi túi
        ud.gifts.forEach((gb, i) => { gb.visible = i < (tm.qua ?? QUA); });
        { const q = tm.qua ?? QUA; if (it.qShown !== q) { if (it.qTag) g.remove(it.qTag); it.qTag = nameTag('Quà ' + q + '/' + QUA, q <= 2 ? '#d23a2c' : '#2f8f3a', true); it.qTag.scale.multiplyScalar(0.85); it.qTag.position.set(0, 1.3, 0); g.add(it.qTag); it.qShown = q; } it.qTag.visible = !iAmIn || ti === myTi; } // thanh máu: số quà còn lại nổi trên đầu ông
        if ((tm.rot || 0) > it.rot) { dropGift(it, tm.rot - it.rot); it.rot = tm.rot; if (ti === myTi) { ctx.sound.bad(); stage.shake(0.2); } }
        // ông: ngồi lắc lư trên kiệu / văng ra kêu oai oái / nằm đất chờ đặt lên
        it.wob += dt * (6 + lac * 6);
        const out = falling || tm.down;
        if (out) {
          if (!it.fly) { // bắt đầu văng: tách ông khỏi kiệu, bay vòng cung xuống mép đường
            sa.root.getWorldPosition(tmp); const side = camSide; // văng về phía máy quay để người chơi thấy rõ ông nằm đâu
            const land = new Vector3(g.position.x + side * 0.72, Y0 + (wp[0].y + wp[1].y) / 2, g.position.z + ORIGIN_Z + 0.15);
            it.fly = { t: 0, from: tmp.clone(), land, side }; stage.layer.attach(sa.root); ud.say.visible = true; ud.sayT = 1.6;
            if (ti === myTi) { ctx.sound.bad(); stage.shake(0.6); ctx.vibrate(120); }
          }
          const f = it.fly; f.t += dt; const k = Math.min(1, f.t / 0.7);
          if (tm.down) { f.land.set(g.position.x + f.side * 0.72, Y0 + (wp[0].y + wp[1].y) / 2, g.position.z + ORIGIN_Z + 0.15); }
          sa.root.position.lerpVectors(f.from, f.land, k); sa.root.position.y += Math.sin(Math.PI * k) * 1.1 + (k >= 1 ? 0.05 : 0);
          sa.root.rotation.set(k < 1 ? f.t * 9 : -Math.PI / 2 + Math.sin(tt * 8) * 0.06, yaw + f.side * 1.2, k < 1 ? f.t * 5 : 0);
          if (k >= 1 && !f.thud) { f.thud = true; dust(stage, f.land, 10, 0.9); }
          if (sa.armL) { sa.armL.rotation.z = -1.6 + Math.sin(tt * 16) * 0.6; sa.armR.rotation.z = 1.6 + Math.sin(tt * 16 + 1) * 0.6; }
          if (ud.sayT > 0) { ud.sayT -= dt; if (ud.sayT <= 0 && !tm.down) ud.say.visible = false; }
          if (tm.down) { ud.say.visible = (performance.now() % 2400) < 1300; } // nằm chờ: kêu từng chặp, không dán chữ suốt
        } else {
          if (it.fly) { it.fly = null; ud.seat.attach(sa.root); ud.say.visible = false; if (sa.armL) { sa.armL.rotation.z = 0; sa.armR.rotation.z = 0; } }
          // ông ngồi xoay chếch về phía máy quay cho thấy mặt, râu và túi quà
          const CMf = localStorage.kkcam || 'a', faceW = CMf === 'c' ? Math.PI / 2 : CMf === 'b' ? -0.3 : -0.75; // ông luôn quay mặt về máy quay: thấy mặt, râu, túi quà
          let face = faceW - yaw; face = Math.atan2(Math.sin(face), Math.cos(face));
          sa.root.position.lerp(tmp2.set(0, 0, 0.02), Math.min(1, dt * 8)); sa.root.rotation.set(Math.sin(it.wob * 1.3) * lac * 0.18, face + Math.sin(it.wob * 0.7) * 0.12, Math.sin(it.wob) * lac * 0.35 - it.roll * 0.5);
        }
        sa.root.scale.setScalar(SANTA_S);
        // tay bám đòn (đòn trên vai, tay giữ phía trước)
        for (let k = 0; k < 2; k++) {
          const ch = chars.get(tm.ids[k]); if (!ch) continue;
          const along = (k === 0 ? 1 : -1) * (L / 2 - 0.12);
          for (const [piv, sd] of [[ch.armL, -1], [ch.armR, 1]]) { tmp.set(sd * 0.21, 0, along).applyEuler(ud.tilt.rotation); tmp.applyEuler(g.rotation); tmp.add(g.position); tmp.z += ORIGIN_Z; bunArm(ch, piv, tmp.clone(), sd, falling ? 0 : 1); }
        }
      });
      // quà rơi
      for (let i = bits.length - 1; i >= 0; i--) { const d = bits[i], u = d.userData; u.t -= dt; u.v.y -= 9 * dt; d.position.addScaledVector(u.v, dt); if (d.position.y < u.floor) { d.position.y = u.floor; u.v.multiplyScalar(0.45); u.v.y = Math.abs(u.v.y) * 0.35; } d.rotation.x += u.w.x * dt * (d.position.y > u.floor + 0.01 ? 1 : 0); d.rotation.y += u.w.y * dt; if (u.t <= 0) { stage.layer.remove(d); bits.splice(i, 1); } }
      // máy quay: chếch 3/4 từ bên, hạ thấp, thấy cả hai người từ đầu tới chân
      const fti = iAmIn ? myTi : snap.teams.reduce((b, tm, i) => (tm.prog || 0) > (snap.teams[b].prog || 0) ? i : b, 0);
      const ft = snap.teams[fti], cA = chars.get(ft.ids[0]), cB = chars.get(ft.ids[1]);
      if (cA && cB) {
        // khung chung cho cả 3 kiệu: giữa các làn, theo chiều dọc bám trung bình các đội (đủ 6 người trong hình)
        // dọc đường bám kiệu MÌNH (đội khác ngã tụt lại thì ra khỏi khung, khung không bị kéo lệch); ngang vẫn giữa 3 làn
        let zs = 0, n = 0, ys = 0; [cA, cB].forEach(c => { zs += c.root.position.z; ys += c.root.position.y; n++; });
        const mz = zs / Math.max(1, n) + ORIGIN_Z, my = ys / Math.max(1, n), spanX = (T * LANEW) / 2;
        const CM = localStorage.kkcam || 'a';
        let want, hw, hh, el, yw;
        // kéo gần: mỗi người cao ~15–20% màn (phiên mẹ 13/12); chéo đủ để người trước/sau cùng kiệu không che nhau (G97)
        if (CM === 'b') { want = new Vector3(0, my + 0.6, mz - 0.9); hw = spanX + 1.4; hh = 3.1; el = 0.82; yw = -0.35; } // sau lưng, cao, nhìn dọc đường phía trước
        else if (CM === 'c') { want = new Vector3(0, my + 0.6, mz - 0.2); hw = 3.6; hh = 3.3; el = 0.78; yw = Math.PI / 2; } // ngang hông: đường chạy trái → phải, 3 kiệu xếp tầng
        else { want = new Vector3(0.3, my + 0.5, mz - 2.2); hw = spanX + 3.0; hh = 5.0; el = 0.6; yw = -0.75; } // ANH LONG CHỐT 13/12: chéo lưng, xa ra để thấy nhiều chướng ngại phía trước
        camT = camT ? camT.lerp(want, Math.min(1, dt * 3)) : want;
        stage.fit(camT, hw, hh, el, yw);
      }
      if (iAmIn) { const tm = snap.teams[myTi], pa = snap.pos[tm.ids[0]], pb = snap.pos[tm.ids[1]]; if (pa && pb) { const d = Math.hypot(pa[0] - pb[0], pa[1] - pb[1]); mark.style.left = (Math.max(0, Math.min(1, (d - DMIN) / (DMAX - DMIN))) * 100) + '%'; mark.className = Math.abs(d - L) <= BAND ? 'ok' : Math.abs(d - L) <= BAND + 0.35 ? 'warn' : 'bad'; } }
    };
    stage.frameFns.add(frame);
    if (localStorage.__kkdbg) window.__kkv = { chars, items, mine, keys, joy, pv, doJump, OBS, critter, pointAt, segAt, proj, HOLES }; /* máy thử: biết chỗ gà/vịt để nhảy như người chơi khéo */

    let lastSt = '', lastFall = 0;
    const WHY = { ga: 'Gà lao qua, chưa nhảy kịp! Ông văng rồi!', vit: 'Vịt chạy ngang! Ông văng rồi!', can: 'Cần vọt đập trúng! Ông văng!', o: 'Sụp ổ gà! Ông văng!', lech: 'Bước hụt khỏi đường, ông văng!', xa: 'Xa nhau quá, kiệu tuột! Ông văng!', sat: 'Dí sát nhau quá, vấp! Ông văng!', chao: 'Nhảy lệch nhịp, kiệu chao, ông văng!', het: 'Hết quà rồi! Về cột mốc lấy túi mới…' };
    const render = () => {
      const s = snap;
      mEl.textContent = MAN.name;
      if (iAmIn) { const tm = s.teams[myTi], q = Math.max(0, tm.qua ?? QUA); tEl.textContent = `Quà: ${'🎁'.repeat(q)}${'·'.repeat(QUA - q)} ${q}/${QUA}`; } else tEl.textContent = '';
      let t = '', c = 'note';
      if (!iAmIn) t = 'Bạn đang xem.';
      else {
        const tm = s.teams[myTi];
        if (s.st === 'cd') t = (mySlot === 0 ? 'Bạn đi TRƯỚC' : 'Bạn đi SAU') + `, cùng ${nameOf(partnerId)}. Kéo cần để đi, NHẢY cùng lúc với bạn.`;
        else if (tm.fall > 0) { t = WHY[tm.why] || 'Ngã rồi!'; c = 'note bad'; }
        else if (tm.down) { t = `Ông nằm đất! Cả hai cùng GIỮ nút ĐỠ ÔNG (${Math.round(Math.min(1, (tm.up || 0) / LIFT_MS) * 100)}%)`; c = 'note bad'; }
        else if (tm.fin != null) { t = 'Ông về sân đình rồi! Chờ các đội khác…'; c = 'note good'; }
        else if ((tm.lac || 0) > 0.6) { t = 'Kiệu lắc mạnh! Đẩy cần nhẹ thôi!'; c = 'note bad'; }
        else t = 'Thấy ⚠ thì bấm NHẢY cùng lúc với bạn.';
      }
      note.textContent = t; note.className = c;
      const dn = isDown(), lb = dn ? 'ĐỠ ÔNG' : 'NHẢY'; if (jumpB.textContent !== lb) { jumpB.textContent = lb; jumpB.classList.toggle('lift', dn); if (!dn) { joy.hold = false; jumpB.classList.remove('on'); } }
    };
    return {
      update(s) {
        const np = partnerId && s.pos[partnerId], nowT = performance.now();
        if (np && pv.last && pv.seq === (s.teams[myTi] || {}).seq) { const ddt = (nowT - pv.t) / 1000; const moved = np[0] !== pv.last[0] || np[1] !== pv.last[1]; if (!moved && ddt > 0.4) pv.x = pv.z = 0; if (moved && ddt > 0.03) { const k = Math.min(1, ddt * 4); pv.x += ((np[0] - pv.last[0]) / ddt - pv.x) * k; pv.z += ((np[1] - pv.last[1]) / ddt - pv.z) * k; pv.last = np; pv.t = nowT; } }
        else if (np) { pv.last = np; pv.t = nowT; pv.x = pv.z = 0; pv.seq = (s.teams[myTi] || {}).seq; }
        snap = s; snapAt = nowT;
        hud.timer(s.st === 'go' ? Math.max(0, s.left) : null);
        hud.count(s.st === 'cd' ? s.t : null);
        if (iAmIn) { const f = s.teams[myTi].fall > 0; if (!f && lastFall) ctx.sound.land(); lastFall = f; }
        if (s.st === 'end' && lastSt !== 'end') {
          const fin = s.teams.map((tm, i) => [tm, i]).filter(([tm]) => tm.fin != null).sort((a, b) => a[0].fin - b[0].fin)[0];
          if (fin) { hud.banner(`${fin[0].ids.map(nameOf).join(' + ')} đưa ông Noel về sân đình đầu tiên!`); scene.cheer(1.4); for (const id of fin[0].ids) { const c = chars.get(id); if (c) confetti(stage, c.root.getWorldPosition(new Vector3()).setY(2), 40, 0.8); } if (iAmIn && fin[1] === myTi) ctx.sound.win(); }
        }
        lastSt = s.st;
        render();
      },
      dispose() { clearInterval(iv); removeEventListener('keydown', kd); removeEventListener('keyup', kd); stage.frameFns.delete(frame); stage.layer.remove(root); for (const it of items) stage.layer.remove(it.g.userData.santa.root); for (const d of bits) stage.layer.remove(d); },
    };
  },
};

function jump(g, tm, id, t) {
  if (inAir(g, id)) return;
  g.jt[id] = t;
  const k = tm.ids.indexOf(id), mate = tm.ids[1 - k];
  // bạn máy nhảy theo sau 0,12 giây
  if (mate.startsWith('bot')) { g.jt[mate] = t + 120; tm.jp = null; return; }
  const mt = g.jt[mate];
  if (mt != null && Math.abs(t - mt) <= SYNC_MS) tm.jp = null; // nhảy cùng nhịp
  else if (mt != null && t - mt < 1000) tm.jp = null; // bạn nhảy trễ sau một cú lệch: đã phạt rồi, không phạt lần hai
  else tm.jp = { id, t };
}
function respawn(g, tm) {
  tm.fall = 0; tm.seq++; tm.grace = 1500; tm.down = 1; tm.up = 0; tm.downT = 0; tm.jp = null;
  if (tm.why === 'het') { tm.qua = QUA; placeAt(g, tm, Math.max(0.4, tm.cp - 0.2)); } // túi mới, về cột mốc
  else placeAt(g, tm, Math.max(0.4, Math.min(tm.prog, P.end - 3) - 0.9));
}
function placeAt(g, tm, sBack) {
  const b = pointAt(sBack), f = pointAt(sBack + L);
  tm.resp = { [tm.ids[0]]: [r2(f[0]), r2(f[1])], [tm.ids[1]]: [r2(b[0]), r2(b[1])] };
  g.pos[tm.ids[0]] = tm.resp[tm.ids[0]]; g.pos[tm.ids[1]] = tm.resp[tm.ids[1]]; g.off[tm.ids[0]] = g.off[tm.ids[1]] = false; tm.lastMid = null; tm.ly = null;
}
