// KHIÊNG KIỆU QUA CẦU (anh Long 12/12 tối, chọn cả kiệu lẫn mâm cỗ, làm trước 3 màn).
// - 2 người một đội, mỗi người tự đi bằng nút kéo trên máy mình, cùng khiêng 1 món đi qua cầu tre trên biển.
//   Đi lệch nhau thì tay giãn ra như kẹo kéo, bạn bị kéo theo; xa quá / sát quá / bước ra khỏi cầu là rơi ùm xuống nước,
//   cả đội nổi lên ở cột mốc gần nhất (không bị loại). Lẻ người thì người cuối khiêng với "Bạn máy".
// - Màn 1 Cầu tre thẳng (kiệu ông Noel) · Màn 2 Cầu gấp khúc (kiệu) · Màn 3 Mâm cỗ lên xuống bậc (rung mạnh rơi món).
// - Mỗi màn: về nhất 3 điểm, nhì 2, ba 1. Hết 3 màn đội nhiều điểm nhất thắng (bằng điểm thì đội ít giây hơn).
// - Người DẺO (anh Long dặn): thân lắc lư theo đà, đầu lúc lắc, tay co giãn bám đòn khiêng, rơi thì lộn nhào.
import { Group, Mesh, BoxGeometry, CylinderGeometry, SphereGeometry, ConeGeometry, Vector3, MeshBasicMaterial } from '../../vendor/three.min.js';
import { makeToHe, mat, confetti, nameTag, GFX } from '../scene.js?v=dceed434';
import { buildSea, bridgeDress } from './khieng-canh.js?v=dceed434';
import { BUN, bunPose, bunArm } from './khieng-bun.js?v=dceed434';
const CLOSE = (() => { try { return localStorage.bunCam === '1'; } catch { return false; } })(); // chỉ để quay video mẫu

const CD = 12000, CD_MAN = 3000, T_M = 100000, T_MV = 4500, L = 1.5, BAND = 0.25, DMIN = 0.6, DMAX = 2.35, SPEED = 1.8, PULL = 3;
const LANEW = 3.4, Y0 = 0.3, ORIGIN_Z = -16, FALL_MS = 2300, BAD_MS = 220, PEN_DISH = 4000;

// ---- 3 màn: đường đi (toạ độ trong làn), bề rộng từng đoạn, độ cao bậc ----
const MAN = [
  { name: 'Cầu tre thẳng', short: 'Cầu thẳng', item: 'kieu', pts: [[0, 0], [0, -2.4], [0, -16.4], [0, -18.8]], w: [2.6, 0.95, 2.6] },
  { name: 'Cầu gấp khúc', short: 'Cầu gấp khúc', item: 'kieu', pts: [[0, 0], [0, -2.4], [0, -5], [1.1, -6.6], [1.1, -8.4], [-1.1, -10.6], [-1.1, -12.2], [0.3, -13.8], [0.3, -15.6], [0.3, -18]], w: [2.6, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 2.6] },
  { name: 'Mâm cỗ lên xuống bậc', short: 'Mâm cỗ', item: 'mam', pts: [[0, 0], [0, -2.4], [0, -16], [0, -18.4]], w: [2.6, 1.0, 2.6],
    // [s đầu, s cuối, độ cao từ, độ cao tới, số bậc]
    steps: [[4, 6.8, 0, 0.8, 4], [8.4, 11.2, 0.8, 0, 4], [12, 13.4, 0, 0.4, 2], [13.4, 14.8, 0.4, 0, 2]] },
];
function buildPath(m) {
  const segs = []; let s = 0;
  for (let i = 0; i < m.pts.length - 1; i++) {
    const a = m.pts[i], b = m.pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
    segs.push({ a, b, w: m.w[i], s0: s, len, ux: dx / len, uz: dz / len }); s += len;
  }
  return { segs, end: s, steps: m.steps || [] };
}
const PATHS = MAN.map(buildPath);
// chiếu 1 điểm lên đường: quãng đã đi s + khoảng lệch khỏi mép cầu (âm = trên cầu)
function proj(P, x, z) {
  // s lấy theo đoạn có đường giữa gần nhất (hoà thì lấy đoạn xa hơn); d = trong cầu nếu nằm trong BẤT KỲ đoạn nào
  let bs = 0, bc = Infinity, d = Infinity;
  for (const g of P.segs) {
    let t = ((x - g.a[0]) * g.ux + (z - g.a[1]) * g.uz); t = Math.max(0, Math.min(g.len, t));
    const c = Math.hypot(x - (g.a[0] + g.ux * t), z - (g.a[1] + g.uz * t));
    if (c < bc - 1e-6 || (c < bc + 1e-6 && g.s0 + t > bs)) { bc = c; bs = g.s0 + t; }
    d = Math.min(d, c - g.w / 2);
  }
  return { s: bs, d };
}
function pointAt(P, s) {
  s = Math.max(0, Math.min(P.end, s));
  for (const g of P.segs) if (s <= g.s0 + g.len + 1e-6) { const t = s - g.s0; return [g.a[0] + g.ux * t, g.a[1] + g.uz * t]; }
  const g = P.segs[P.segs.length - 1]; return [g.b[0], g.b[1]];
}
function yAt(P, s) {
  for (const [s0, s1, y0, y1, n] of P.steps) if (s >= s0 && s < s1) { const k = Math.floor((s - s0) / (s1 - s0) * n); return y0 + (y1 - y0) * (k + 1) / n; }
  // giữa 2 dải bậc: giữ độ cao bậc cuối của dải trước
  let y = 0; for (const [s0, s1, , y1] of P.steps) if (s >= s1) y = y1; return y;
}
const r2 = (v) => Math.round(v * 100) / 100;

export default {
  id: 'khieng', name: 'Khiêng kiệu qua cầu', sub: '2 người một đội · đi cùng nhịp', minP: 2,
  hint: 'Hai người khiêng chung một kiệu. Kéo nút để đi, hô bạn đi cùng nhịp. Xa quá, sát quá hay bước khỏi cầu là rơi xuống nước!',
  guide: [
    'Hai người khiêng một kiệu. Kéo nút tròn để đi.',
    'Giữ khoảng cách ở vạch XANH, đừng xa quá hay sát quá.',
    'Lệch quá hoặc bước ra ngoài cầu là rơi xuống nước, làm lại từ cột mốc.',
    '3 màn. Về nhất mỗi màn được 3 điểm.',
  ],
  init(players) {
    const ids = players.map(p => p.id);
    const sh = [...ids]; for (let i = sh.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [sh[i], sh[j]] = [sh[j], sh[i]]; }
    const teams = []; let nb = 0;
    for (let i = 0; i < sh.length; i += 2) teams.push({ ids: [sh[i], sh[i + 1] || ('bot' + (++nb))] }); // [trước, sau]
    const g = { type: 'khieng', k: Math.random().toString(36).slice(2, 7), st: 'cd', t: CD, left: T_M, m: 0, ids, teams, pos: {}, off: {}, pts: {}, tot: {}, mres: [], done: {}, el: 0, endT: 0 };
    teams.forEach((tm, i) => { g.pts[i] = 0; g.tot[i] = 0; });
    startMan(g, 0);
    return g;
  },
  input(g, id, d) {
    if (g.st !== 'go' || !g.ids.includes(id) || typeof d.x !== 'number' || typeof d.z !== 'number') return;
    const tm = g.teams.find(t => t.ids.includes(id)); if (!tm || tm.fin != null || tm.fall > 0 || d.q !== tm.seq) return;
    g.pos[id] = [r2(d.x), r2(d.z)]; g.off[id] = !!d.off;
  },
  tick(g, dt, alive) {
    g.t -= dt;
    if (g.st === 'cd') { if (g.t <= 0) { g.st = 'go'; g.el = 0; } return null; }
    if (g.st === 'go') {
      g.left -= dt; g.el += dt;
      const P = PATHS[g.m];
      for (const tm of g.teams) {
        if (tm.fin != null) continue;
        if (tm.fall > 0) { tm.fall -= dt; if (tm.fall <= 0) respawn(g, tm); continue; }
        // bạn máy / người rời phòng: tự đi theo bạn cùng đội, cách đúng 1 đòn khiêng
        tm.ids.forEach((id, k) => {
          if (!id.startsWith('bot') && alive(id)) return;
          const lead = tm.ids[1 - k], lp = g.pos[lead]; if (!lp) return;
          // bạn máy hơi lóng ngóng (lắc ngang, chậm hơn người) để đội có bạn máy không dễ hơn đội 2 người thật
          const ls = proj(P, lp[0], lp[1]).s, want = pointAt(P, ls + (k === 0 ? L : -L) * (1 + Math.sin(g.el / 900) * 0.12 + Math.pow(Math.max(0, Math.sin(g.el / 2300 + tm.ids.length)), 4) * 0.34)), cur = g.pos[id] || want;
          want[0] += Math.sin(g.el / 640) * 0.13;
          const dx = want[0] - cur[0], dz = want[1] - cur[1], dd = Math.hypot(dx, dz), mv = Math.min(dd, 1.7 * dt / 1000);
          g.pos[id] = dd > 1e-4 ? [r2(cur[0] + dx / dd * mv), r2(cur[1] + dz / dd * mv)] : cur; g.off[id] = false;
        });
        const [a, b] = tm.ids.map(id => g.pos[id]); if (!a || !b) continue;
        const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        const pa = proj(P, a[0], a[1]), pb = proj(P, b[0], b[1]);
        const off = g.off[tm.ids[0]] || g.off[tm.ids[1]] || pa.d > 0.08 || pb.d > 0.08;
        tm.prog = Math.min(pa.s, pb.s);
        tm.cp = Math.max(tm.cp, Math.floor((tm.prog - 0.5) / 4) * 4);
        // mâm cỗ: giãn/ép quá vạch xanh lâu thì rung rơi món
        if (MAN[g.m].item === 'mam') { const e = Math.abs(d - L) - BAND; tm.rung = Math.max(0, tm.rung + (e > 0.12 ? dt * e * 2.2 : -dt * 0.4)); if (tm.rung > 1000 && tm.dish > 0) { tm.dish--; tm.rung = 0; tm.lost = (tm.lost || 0) + 1; } }
        // vừa nổi lên / vừa vào màn: 1,5 giây không chấm rơi (máy khách nhận tin trễ, kẻo rơi dây chuyền)
        if (tm.grace > 0) { tm.grace -= dt; tm.bad = 0; } else if (off || d > DMAX || d < DMIN) tm.bad += dt; else tm.bad = 0;
        if (tm.bad >= BAD_MS) { tm.fall = FALL_MS; tm.falls++; tm.bad = 0; tm.why = off ? 'cau' : d > DMAX ? 'xa' : 'sat'; if (MAN[g.m].item === 'mam' && tm.dish > 0) { tm.dish--; tm.lost = (tm.lost || 0) + 1; } }
        else if (pa.s >= P.end - 2.1 && pb.s >= P.end - 2.1) { tm.fin = g.el + (MAN[g.m].item === 'mam' ? (6 - tm.dish) * PEN_DISH : 0); g.left = Math.min(g.left, 30000); } // đội đầu về: đội sau còn 30 giây
      }
      const live = g.teams.filter(tm => tm.ids.some(id => !id.startsWith('bot') && alive(id)));
      if (g.left <= 0 || live.every(tm => tm.fin != null)) {
        // xếp hạng màn: về đích theo giây (đã cộng phạt rơi món), chưa về theo quãng đã đi
        const order = g.teams.map((tm, i) => i).sort((x, y) => {
          const A = g.teams[x], B = g.teams[y];
          if (A.fin != null && B.fin != null) return A.fin - B.fin; if (A.fin != null) return -1; if (B.fin != null) return 1; return (B.prog || 0) - (A.prog || 0);
        });
        const row = order.map((ti, r) => { const tm = g.teams[ti], p = g.teams.length > 1 ? Math.max(0, 3 - r) : 0; g.pts[ti] += p; g.tot[ti] += tm.fin != null ? tm.fin : T_M + 20000; if (tm.fin != null) g.done[ti] = (g.done[ti] || 0) + 1; return { ti, p, fin: tm.fin, lost: tm.lost || 0 }; });
        g.mres.push(row);
        g.st = 'mv'; g.t = T_MV;
      }
      return null;
    }
    if (g.st === 'mv') {
      if (g.t <= 0) { if (g.m >= MAN.length - 1) { g.st = 'end'; g.endT = 1800; } else { startMan(g, g.m + 1); g.st = 'cd'; g.t = CD_MAN; } }
      return null;
    }
    if (g.st === 'end') {
      g.endT -= dt;
      if (g.endT <= 0) {
        const ord = g.teams.map((tm, i) => i).sort((x, y) => (g.pts[y] - g.pts[x]) || (g.tot[x] - g.tot[y]));
        const places = []; let last = null;
        for (const ti of ord) { const ids = g.teams[ti].ids.filter(id => !id.startsWith('bot')); const key = g.pts[ti] + ':' + g.tot[ti]; if (last === key) places[places.length - 1].push(...ids); else places.push(ids); last = key; }
        const extra = {}; g.teams.forEach((tm, ti) => tm.ids.forEach(id => { extra[id] = (g.teams.length > 1 ? `${g.pts[ti]} điểm · ` : '') + `về đích ${g.done[ti] || 0}/3 màn`; }));
        return { places, note: g.teams.length > 1 ? 'Khiêng xong 3 màn!' : 'Đội bạn đã khiêng xong 3 màn!', extra };
      }
    }
    return null;
  },
  snap(g) {
    return { type: g.type, k: g.k, st: g.st, t: g.t, left: g.left, m: g.m, ids: g.ids, pos: g.pos, pts: g.pts,
      teams: g.teams.map(tm => ({ ids: tm.ids, fin: tm.fin, fall: tm.fall, seq: tm.seq, resp: tm.resp, dish: tm.dish, why: tm.why, falls: tm.falls })),
      mres: g.st === 'mv' || g.st === 'end' ? g.mres[g.mres.length - 1] : null };
  },

  view(ctx, first) {
    const { stage, hud, panel, me } = ctx;
    let snap = first;
    const root = new Group(); root.position.z = ORIGIN_Z; stage.layer.add(root);
    const T = snap.teams.length, laneX = (ti) => (ti - (T - 1) / 2) * LANEW;
    const myTi = snap.teams.findIndex(tm => tm.ids.includes(me.id)), iAmIn = myTi >= 0;
    const mySlot = iAmIn ? snap.teams[myTi].ids.indexOf(me.id) : -1;
    const nameOf = (id) => id.startsWith('bot') ? 'Bạn máy' : (ctx.player(id) || {}).name || '?';

    // ---------- cầu tre của màn hiện tại (dựng lại khi đổi màn) ----------
    let course = null, builtM = -1, sea = null;
    const plankA = mat('#c9a35c', 0.9, true), plankB = mat('#b48a45', 0.9, true), postM = mat('#7a5a2e'), landM = mat('#e9d6a8', 0.9, true), flagM = mat('#d8452f');
    const buildCourse = (mi) => {
      if (course) root.remove(course);
      course = new Group(); root.add(course); builtM = mi;
      const P = PATHS[mi];
      sea = buildSea(course, { T, laneX, P, q: GFX.q }); // biển rộng: ghe, thúng chai, đá, hoa đăng, cù lao, hải âu, bến đích có chòi + dân làng
      for (let ti = 0; ti < T; ti++) {
        const lane = new Group(); lane.position.x = laneX(ti); course.add(lane);
        P.segs.forEach((g, si) => {
          const wide = g.w > 2; const n = Math.max(1, Math.round(g.len / (wide ? g.len : 0.42)));
          for (let k = 0; k < n; k++) {
            const t0 = g.len * k / n, t1 = g.len * (k + 1) / n, sm = g.s0 + (t0 + t1) / 2, y = yAt(P, sm);
            const pl = new Mesh(new BoxGeometry(g.w, wide ? 0.22 : 0.09, (t1 - t0) - (wide ? 0 : 0.04)), wide ? landM : (k % 2 ? plankA : plankB));
            pl.position.set(g.a[0] + g.ux * (t0 + t1) / 2, Y0 + y - (wide ? 0.11 : 0.045), g.a[1] + g.uz * (t0 + t1) / 2);
            pl.rotation.y = Math.atan2(g.ux, g.uz); lane.add(pl);
            // bậc cao: thêm khối đỡ cho thấy rõ bậc
            if (y > 0.01 && !wide) { const st = new Mesh(new BoxGeometry(g.w * 0.92, y, (t1 - t0) - 0.04), plankB); st.position.set(pl.position.x, Y0 + y / 2 - 0.09, pl.position.z); st.rotation.y = pl.rotation.y; lane.add(st); }
            if (!wide && k % 4 === 0) for (const sd of [-1, 1]) { const po = new Mesh(new CylinderGeometry(0.05, 0.06, 0.9 + y, 6), postM); po.position.set(pl.position.x + sd * g.uz * (g.w / 2 - 0.05), Y0 + y / 2 - 0.5, pl.position.z - sd * g.ux * (g.w / 2 - 0.05)); lane.add(po); }
          }
        });
        // cột mốc mỗi 4 m: cờ nhỏ bên cầu
        for (let s = 4; s < P.end - 2.5; s += 4) { const [x, z] = pointAt(P, s); const f = new Mesh(new BoxGeometry(0.03, 0.5, 0.03), postM); f.position.set(x + 0.62, Y0 + yAt(P, s) + 0.25, z); lane.add(f); const fl = new Mesh(new BoxGeometry(0.02, 0.16, 0.24), flagM); fl.position.set(x + 0.62, Y0 + yAt(P, s) + 0.42, z - 0.12); lane.add(fl); }
        bridgeDress(lane, P, Y0, yAt); // tay vịn dây thừng, cọc, đèn lồng (khieng-canh.js)
      }
    };

    // ---------- món khiêng: 2 đòn + kiệu ông Noel / mâm cỗ ----------
    const poleM = mat('#8a5a33'), redM = mat('#c23a2c', 0.5), goldM = mat('#e8b03a', 0.35);
    const makeItem = (kind) => {
      const it = new Group(); const tilt = new Group(); it.add(tilt);
      for (const sd of [-1, 1]) { const p = new Mesh(new CylinderGeometry(0.035, 0.035, 2.3, 8), poleM); p.rotation.x = Math.PI / 2; p.position.x = sd * 0.3; tilt.add(p); }
      const top = new Group(); top.scale.setScalar(1.2); tilt.add(top); it.userData.top = top;
      if (kind === 'kieu') {
        const base = new Mesh(new BoxGeometry(0.66, 0.07, 0.78), redM); base.position.y = 0.03; top.add(base);
        for (const [x, z] of [[-0.28, -0.32], [0.28, -0.32], [-0.28, 0.32], [0.28, 0.32]]) { const c = new Mesh(new CylinderGeometry(0.025, 0.025, 0.62, 6), goldM); c.position.set(x, 0.36, z); top.add(c); }
        // kiệu mở (không mái) để thấy rõ ông Noel: khung vàng trên cột + lưng tựa đỏ phía sau + 4 núm vàng
        for (const [w, d, x, z] of [[0.62, 0.04, 0, -0.32], [0.62, 0.04, 0, 0.32], [0.04, 0.68, -0.28, 0], [0.04, 0.68, 0.28, 0]]) { const b = new Mesh(new BoxGeometry(w, 0.04, d), goldM); b.position.set(x, 0.67, z); top.add(b); }
        const back = new Mesh(new BoxGeometry(0.56, 0.42, 0.05), redM); back.position.set(0, 0.27, 0.3); top.add(back);
        for (const [x, z] of [[-0.28, -0.32], [0.28, -0.32], [-0.28, 0.32], [0.28, 0.32]]) { const k = new Mesh(new SphereGeometry(0.05, 8, 6), goldM); k.position.set(x, 0.71, z); top.add(k); }
        const sack = new Mesh(new SphereGeometry(0.13, 10, 8), mat('#8a5a33', 0.9)); sack.scale.y = 1.2; sack.position.set(0.18, 0.17, 0.12); top.add(sack);
        const ong = makeToHe(0, null, { santa: true }); ong.root.scale.setScalar(0.46); ong.root.position.set(-0.06, 0.07, 0); ong.root.rotation.y = Math.PI; top.add(ong.root);
        const beard = new Mesh(new SphereGeometry(0.17, 10, 8), mat('#fbf7f0', 0.95)); beard.scale.set(1, 1.15, 0.7); beard.position.set(0, 0.93, 0.15); if (!ong.nv) ong.body.add(beard); // người mới: ông Noel đã có râu + mũ riêng (scene.js nvChar)
        ong.face('cuoi'); it.userData.ong = ong;
      } else {
        const tray = new Mesh(new CylinderGeometry(0.42, 0.38, 0.06, 20), redM); tray.position.y = 0.04; top.scale.setScalar(1.45); top.position.y += 0.12; top.add(tray);
        const rim = new Mesh(new CylinderGeometry(0.43, 0.43, 0.03, 20), goldM); rim.position.y = 0.08; top.add(rim);
        const dishes = [];
        const D = [['#3f7f3a', 'box'], ['#f2c14e', 'ga'], ['#e58a2a', 'xoi'], ['#f4e9d8', 'gio'], ['#9bcf6a', 'dua'], ['#d8452f', 'bat']];
        D.forEach(([c, k], i) => {
          const a = i / 6 * Math.PI * 2, d = new Group(); d.position.set(Math.cos(a) * 0.24, 0.1, Math.sin(a) * 0.24); top.add(d);
          const plate = new Mesh(new CylinderGeometry(0.11, 0.09, 0.025, 12), mat('#ffffff')); d.add(plate);
          const food = k === 'box' ? new Mesh(new BoxGeometry(0.15, 0.1, 0.15), mat(c)) : k === 'gio' ? new Mesh(new CylinderGeometry(0.05, 0.05, 0.15, 10), mat(c)) : new Mesh(new SphereGeometry(0.09, 10, 8), mat(c));
          if (k === 'gio') food.rotation.z = Math.PI / 2; if (k === 'xoi' || k === 'dua') food.scale.y = 0.6; food.position.y = 0.06; d.add(food);
          d.userData.home = d.position.clone(); dishes.push(d);
        });
        it.userData.dishes = dishes;
      }
      return it;
    };

    // ---------- nhân vật ----------
    const chars = new Map(), items = [];
    snap.teams.forEach((tm, ti) => {
      tm.ids.forEach((id, k) => {
        const p = ctx.player(id), col = p ? p.color : 6;
        const ch = makeToHe(col % 6, nameOf(id) + (id === me.id ? ' (bạn)' : ''));
        ch.tag.position.y = 1.75; ch.ti = ti; ch.k = k; if (iAmIn && ti !== myTi) ch.tag.visible = false; // G29: làn bên nằm sát mép khung, chỉ hiện tên đội mình
        ch.sp = new Vector3(); ch.vel = new Vector3(); ch.lean = 0; ch.leanV = 0; ch.roll = 0; ch.rollV = 0; ch.hw = 0; ch.hwV = 0; ch.ph = Math.random() * 6;
        root.add(ch.root); chars.set(id, ch);
      });
      items[ti] = { g: null, kind: '', roll: 0, rollV: 0, pitch: 0, pitchV: 0 };
    });
    const ensureItem = (ti) => {
      const kind = MAN[snap.m].item, it = items[ti];
      if (it.kind === kind) return it;
      if (it.g) root.remove(it.g);
      it.g = makeItem(kind); it.kind = kind; root.add(it.g); return it;
    };

    // ---------- bảng điều khiển: nút kéo + vạch khoảng cách ----------
    panel.innerHTML = `
      <div class="dh-top"><b id="kk-m"></b><span id="kk-team"></span></div>
      <div class="kk-dist"><i class="kk-ok"></i><b id="kk-mark"></b><span>sát</span><span>vừa</span><span>xa</span></div>
      <div class="kk-row"><div class="kk-pad" id="kk-pad"><div class="kk-knob" id="kk-knob"></div></div><div class="note" id="kk-note"></div></div>`;
    const mEl = panel.querySelector('#kk-m'), tEl = panel.querySelector('#kk-team'), note = panel.querySelector('#kk-note');
    const pad = panel.querySelector('#kk-pad'), knob = panel.querySelector('#kk-knob'), mark = panel.querySelector('#kk-mark');
    const joy = { x: 0, y: 0, on: false, id: null };
    const setJoy = (e) => {
      const r = pad.getBoundingClientRect(), R = r.width / 2 - 14;
      let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2); const d = Math.hypot(dx, dy);
      if (d > R) { dx *= R / d; dy *= R / d; }
      joy.x = dx / R; joy.y = dy / R; knob.style.transform = `translate(${dx}px, ${dy}px)`;
    };
    pad.addEventListener('pointerdown', (e) => { e.preventDefault(); joy.on = true; joy.id = e.pointerId; try { pad.setPointerCapture(e.pointerId); } catch {} setJoy(e); });
    pad.addEventListener('pointermove', (e) => { if (joy.on && e.pointerId === joy.id) setJoy(e); });
    const endJoy = (e) => { if (e.pointerId !== joy.id) return; joy.on = false; joy.x = joy.y = 0; knob.style.transform = ''; };
    pad.addEventListener('pointerup', endJoy); pad.addEventListener('pointercancel', endJoy);
    const keys = {}; const kd = (e) => { keys[e.key] = e.type === 'keydown'; };
    addEventListener('keydown', kd); addEventListener('keyup', kd);

    // ---------- trạng thái riêng máy mình ----------
    const mine = { x: 0, z: 0, seq: -1, m: -1 };
    const partnerId = iAmIn ? snap.teams[myTi].ids[1 - mySlot] : null;
    const lp = new Map(); // vị trí hiển thị mượt của người khác
    const pv = { x: 0, z: 0, last: null, t: 0, seq: -1 }; // vận tốc ước của bạn cùng đội
    const send = () => { if (!iAmIn || snap.st !== 'go') return; const tm = snap.teams[myTi]; if (tm.fin != null || tm.fall > 0) return; const P = PATHS[snap.m], pr = proj(P, mine.x, mine.z); ctx.send({ x: r2(mine.x), z: r2(mine.z), off: pr.d > 0.08, q: tm.seq }); };
    const iv = setInterval(send, 120);

    // nước bắn khi rơi
    const splashM = new MeshBasicMaterial({ color: '#e8fbff' }), sGeo = new SphereGeometry(1, 6, 5), drops = [];
    const splash = (pos) => { for (let i = 0; i < 16; i++) { const d = new Mesh(sGeo, splashM); d.scale.setScalar(0.05 + Math.random() * 0.05); d.position.copy(pos); d.userData.v = new Vector3((Math.random() - 0.5) * 2.4, 2 + Math.random() * 2.2, (Math.random() - 0.5) * 2.4); d.userData.t = 0.9; stage.layer.add(d); drops.push(d); } };

    const v = new Vector3(), q = new Group().quaternion.clone(), down = new Vector3(0, -1, 0), tmp = new Vector3();
    const fallAt = {}; let camT = null;
    const armTo = (ch, piv, wp) => { // tay co giãn: xoay khớp vai về phía đòn, kéo dài tay theo khoảng cách
      ch.body.updateMatrixWorld(true); const loc = ch.body.worldToLocal(tmp.copy(wp)).sub(piv.position);
      const len = loc.length(); if (len < 1e-3) return;
      q.setFromUnitVectors(down, loc.normalize()); piv.quaternion.slerp(q, 0.5); piv.scale.y += (Math.max(0.7, Math.min(3.2, len / 0.37)) - piv.scale.y) * 0.5; const th = 1 / Math.sqrt(Math.max(1, piv.scale.y)); piv.scale.x = piv.scale.z = 1.25 * th; // giãn dài thì tay thon lại như kẹo kéo
    };

    const frame = (dt, tt) => {
      const s = snap, P = PATHS[s.m], now = performance.now();
      if (builtM !== s.m) buildCourse(s.m);
      if (sea) sea.tick(dt, tt);
      // --- tự đi (máy mình) ---
      if (iAmIn) {
        const tm = s.teams[myTi];
        if (tm.seq !== mine.seq || s.m !== mine.m) { const rp = tm.resp && tm.resp[me.id]; if (rp) { mine.x = rp[0]; mine.z = rp[1]; } mine.seq = tm.seq; mine.m = s.m; mine.frz = 0.6; }
        if (mine.frz > 0) mine.frz -= dt;
        const can = s.st === 'go' && tm.fin == null && !(tm.fall > 0) && !(mine.frz > 0);
        if (can) {
          let jx = joy.x, jy = joy.y;
          if (keys.ArrowLeft) jx = -1; if (keys.ArrowRight) jx = 1; if (keys.ArrowUp) jy = -1; if (keys.ArrowDown) jy = 1;
          const jl = Math.hypot(jx, jy); if (jl > 1) { jx /= jl; jy /= jl; }
          mine.x += jx * SPEED * dt; mine.z += jy * SPEED * dt;
          // dây thun: lệch khỏi vạch xanh thì bị kéo về phía bạn (người dẻo, đỡ rơi oan)
          // vị trí bạn nhận qua mạng luôn trễ ~0,2 giây → đoán trước theo vận tốc của bạn, kẻo 2 người đi cùng nhịp vẫn tự ghì nhau lại
          const sp = s.pos[partnerId];
          if (sp) { const px = sp[0] + pv.x * 0.25, pz = sp[1] + pv.z * 0.25, dx = px - mine.x, dz = pz - mine.z, d = Math.hypot(dx, dz) || 1e-3, e = d - L, dz0 = BAND + 0.15;
            // chỉ KÉO khi giãn xa; không đẩy lùi khi sát (ở góc cua đường chim bay ngắn hơn đường cầu, đẩy lùi làm kẹt người đi sau)
            if (e > dz0) { const k = (e - dz0) * PULL * dt; mine.x += dx / d * k; mine.z += dz / d * k; } }
        }
      }
      // --- vẽ từng đội ---
      snap.teams.forEach((tm, ti) => {
        const X = laneX(ti), it = ensureItem(ti);
        const falling = tm.fall > 0; if (falling && !fallAt[ti]) { fallAt[ti] = now; } if (!falling && fallAt[ti]) { fallAt[ti] = 0; for (const id of tm.ids) { const c = chars.get(id); if (c) { c.pop = 0.5; c.face('thuong'); } } }
        const fk = falling ? Math.min(1, (now - fallAt[ti]) / 650) : 0;
        const wp = tm.ids.map(id => {
          let p;
          if (id === me.id && iAmIn) p = [mine.x, mine.z];
          else { const tgt = s.pos[id]; if (!tgt) return null; const c = lp.get(id) || [...tgt]; c[0] += (tgt[0] - c[0]) * Math.min(1, dt * 10); c[1] += (tgt[1] - c[1]) * Math.min(1, dt * 10); lp.set(id, c); p = c; }
          const pr = proj(P, p[0], p[1]); return { x: p[0], z: p[1], y: yAt(P, pr.s), s: pr.s };
        });
        if (!wp[0] || !wp[1]) return;
        const fx = wp[0].x - wp[1].x, fz = wp[0].z - wp[1].z, dist = Math.hypot(fx, fz) || 1e-3, yaw = Math.atan2(fx, fz);
        tm.ids.forEach((id, k) => {
          const ch = chars.get(id); if (!ch) return; const w = wp[k];
          const tx = X + w.x, ty = Y0 + w.y, tz = w.z;
          // thân lò xo: chạy theo vị trí đích có độ trễ + nảy (nhìn mềm, dẻo)
          const prev = v.copy(ch.root.position);
          if (falling) { ch.root.position.set(tx, ty - 1.25 * fk * fk + Math.sin(fk * Math.PI) * 0.45, tz); }
          else { ch.root.position.x += (tx - ch.root.position.x) * Math.min(1, dt * 14); ch.root.position.z += (tz - ch.root.position.z) * Math.min(1, dt * 14); ch.root.position.y += (ty - ch.root.position.y) * Math.min(1, dt * 12); }
          ch.vel.lerp(prev.subVectors(ch.root.position, prev).divideScalar(Math.max(dt, 1e-3)), Math.min(1, dt * 8));
          ch.root.rotation.y = yaw;
          const fwd = ch.vel.x * Math.sin(yaw) + ch.vel.z * Math.cos(yaw), side = ch.vel.x * Math.cos(yaw) - ch.vel.z * Math.sin(yaw), spd = Math.min(1, Math.hypot(ch.vel.x, ch.vel.z) / SPEED);
          // ngả theo đà (lò xo tắt dần → dừng gấp chúi tới rồi bật lại)
          const spr = (cur, vel, tgt, kk = 70, dmp = 5) => { vel += ((tgt - cur) * kk - vel * dmp) * dt; return [cur + vel * dt, vel]; };
          [ch.lean, ch.leanV] = spr(ch.lean, ch.leanV, Math.max(-0.4, Math.min(0.4, fwd * 0.2)));
          [ch.roll, ch.rollV] = spr(ch.roll, ch.rollV, Math.max(-0.35, Math.min(0.35, -side * 0.18)));
          ch.ph += dt * (4 + spd * 9);
          const bob = spd * Math.abs(Math.sin(ch.ph)) * 0.07;
          [ch.hw, ch.hwV] = spr(ch.hw, ch.hwV, Math.sin(ch.ph) * 0.22 * spd - ch.roll * 0.8, 120, 5);
          const strain = Math.max(0, Math.min(1, (Math.abs(dist - L) - 0.12) / 0.55));
          if (BUN) { // mẫu người mềm: thân/đầu/gối là lò xo yếu
            const popped = ch.pop > 0 && !ch.popSeen; ch.popSeen = ch.pop > 0;
            bunPose(ch, dt, { fwd, side, spd, strain, itRoll: it.roll, itPitch: it.pitch, falling, fk, k, popped });
            if (ch.pop > 0) ch.pop -= dt; ch.root.scale.set(1, 1, 1);
            ch.feet.children[0].position.z = 0.03 + Math.sin(ch.ph) * 0.09 * spd; ch.feet.children[1].position.z = 0.03 - Math.sin(ch.ph) * 0.09 * spd;
          } else {
          if (falling) { ch.body.rotation.set(fk * 5.5 * (k ? -1 : 1), 0, fk * 2); }
          else { ch.body.rotation.set(ch.lean, 0, ch.roll + Math.sin(ch.ph) * 0.07 * spd); }
          ch.body.position.y = bob;
          ch.head.rotation.z = ch.hw; ch.head.rotation.x = -ch.lean * 0.6;
          const sq = 1 - bob * 0.9; ch.torso.scale.set(1 + bob * 0.5, sq, 1 + bob * 0.5);
          ch.feet.children[0].position.z = 0.03 + Math.sin(ch.ph) * 0.09 * spd; ch.feet.children[1].position.z = 0.03 - Math.sin(ch.ph) * 0.09 * spd;
          if (ch.pop > 0) { ch.pop -= dt; const b = 1 + Math.sin(ch.pop * 12) * ch.pop * 0.5; ch.root.scale.set(b, 2 - b, b); } else ch.root.scale.set(1, 1, 1);
          }
          const mood = falling ? 'ngac' : tm.fin != null ? 'vui' : Math.abs(dist - L) > BAND + 0.25 ? 'gang' : 'thuong';
          if (ch.mood !== mood) ch.face(mood);
          if (falling && fk >= 1 && !ch.splashed) { ch.splashed = true; splash(new Vector3(tx, -0.4, tz + ORIGIN_Z)); if (id === me.id) { stage.shake(0.6); ctx.vibrate(80); } }
          if (!falling) ch.splashed = false;
        });
        // món khiêng: giữa 2 người, nghiêng theo bậc, lắc theo đà
        const A = chars.get(tm.ids[0]).root.position, B = chars.get(tm.ids[1]).root.position;
        const g = it.g; g.position.set((A.x + B.x) / 2, (A.y + B.y) / 2 + 0.74, (A.z + B.z) / 2); g.rotation.set(0, yaw, 0);
        const pitchT = -Math.atan2(A.y - B.y, dist), dv = chars.get(tm.ids[0]).vel.clone().sub(chars.get(tm.ids[1]).vel);
        const rollT = Math.max(-0.5, Math.min(0.5, (dv.x * Math.cos(yaw) - dv.z * Math.sin(yaw)) * 0.25)) + Math.sin(tt * 3 + ti) * 0.03;
        it.pitchV += ((pitchT + (dist - L) * 0.15 - it.pitch) * 60 - it.pitchV * 6) * dt; it.pitch += it.pitchV * dt;
        if (BUN) { // kiệu lắc theo cả đội: lệch nhịp càng nhiều càng chao đảo
          const sA = chars.get(tm.ids[0]).bun, sB = chars.get(tm.ids[1]).bun, body = sA && sB ? (sA.rx + sB.rx) * 0.35 : 0, st = Math.max(0, Math.abs(dist - L) - 0.12);
          it.rollV += ((rollT * 1.6 + body - it.roll) * 22 - it.rollV * 2.2 + (Math.random() - 0.5) * st * 60) * dt; it.roll = Math.max(-0.7, Math.min(0.7, it.roll + it.rollV * dt));
        } else { it.rollV += ((rollT - it.roll) * 50 - it.rollV * 4) * dt; it.roll += it.rollV * dt; }
        const tl = g.children[0]; tl.rotation.set(it.pitch, 0, it.roll);
        if (falling) { g.position.y -= 1.3 * fk * fk; tl.rotation.z += fk * 2.4; }
        if (it.g.userData.ong) { const o = it.g.userData.ong; o.body.rotation.z = -it.roll * 1.6; o.body.rotation.x = -it.pitch * 1.2; const m = falling ? 'ngac' : Math.abs(it.roll) > 0.18 ? 'gang' : 'cuoi'; if (o.mood !== m) o.face(m); }
        if (it.g.userData.dishes) it.g.userData.dishes.forEach((d, i) => { const on = i < (tm.dish ?? 6); if (!on && d.visible) { d.userData.fly = 0.8; } if (d.userData.fly > 0) { d.userData.fly -= dt; d.position.y += dt * 1.5; d.position.x += dt * 1.2; d.rotation.z += dt * 8; if (d.userData.fly <= 0) d.visible = false; } else if (on) { d.visible = true; d.position.copy(d.userData.home); d.rotation.z = 0; d.position.x += it.roll * 0.12; } });
        // tay hai người bám 2 đòn (hai đầu kiệu)
        for (let k = 0; k < 2; k++) {
          const ch = chars.get(tm.ids[k]); if (!ch) continue;
          const along = (k === 0 ? 1 : -1) * (L / 2 - 0.27); // chỗ nắm cố định trên đòn: đi xa nhau thì tay phải giãn ra
          for (const [piv, sd] of [[ch.armL, -1], [ch.armR, 1]]) {
            tmp.set(sd * 0.3, 0, along).applyEuler(tl.rotation); tmp.applyEuler(g.rotation); tmp.add(g.position);
            tmp.z += ORIGIN_Z; if (BUN) bunArm(ch, piv, tmp.clone(), sd, falling ? 0 : 1 - Math.max(0, (Math.abs(dist - L) - 0.5) * 2)); else armTo(ch, piv, tmp.clone());
          }
        }
      });
      // nước bắn rơi
      for (let i = drops.length - 1; i >= 0; i--) { const d = drops[i]; d.userData.t -= dt; d.userData.v.y -= 9 * dt; d.position.addScaledVector(d.userData.v, dt); if (d.userData.t <= 0) { stage.layer.remove(d); drops.splice(i, 1); } }
      // camera: theo đội mình (người xem: đội đi đầu), nhìn về phía trước trên cầu
      const fti = iAmIn ? myTi : snap.teams.reduce((b, tm, i) => (tm.prog || 0) > (snap.teams[b].prog || 0) ? i : b, 0);
      const ft = snap.teams[fti], cA = chars.get(ft.ids[0]), cB = chars.get(ft.ids[1]);
      if (cA && cB) {
        const mx = (cA.root.position.x + cB.root.position.x) / 2, mz = (cA.root.position.z + cB.root.position.z) / 2 + ORIGIN_Z;
        // KHỔ NGANG (G88, 13/12): khung thấp nên nhìn bớt xa phía trước + bám sát làn mình, kẻo người khiêng bị cắt chân ở đáy màn
        const NG = stage.cam.aspect > 1.2;
        const want = new Vector3(mx * (NG ? 0.85 : 0.6), NG ? 0.7 : 0.55, Math.min(mz - (NG ? 0.15 : 1.4), ORIGIN_Z - (NG ? 0.1 : 1.2)));
        camT = camT ? camT.lerp(want, Math.min(1, dt * 3)) : want;
        stage.fit(camT, CLOSE ? 2.3 : 3.1, CLOSE ? 2.0 : 2.6, CLOSE ? 0.5 : MAN[snap.m].item === 'mam' ? 0.9 : 0.75, laneX(fti) <= 0 && T > 1 ? -0.5 : 0.5);
      }
      // bảng: vạch khoảng cách với bạn
      if (iAmIn) {
        // khoảng cách đúng như máy chủ đang chấm (vị trí mình vừa gửi + vị trí bạn máy chủ đang giữ)
        const tm = snap.teams[myTi], pa = snap.pos[tm.ids[0]], pb = snap.pos[tm.ids[1]]; if (!pa || !pb) return;
        const d = Math.hypot(pa[0] - pb[0], pa[1] - pb[1]);
        mark.style.left = (Math.max(0, Math.min(1, (d - DMIN) / (DMAX - DMIN))) * 100) + '%';
        mark.className = Math.abs(d - L) <= BAND ? 'ok' : Math.abs(d - L) <= BAND + 0.35 ? 'warn' : 'bad';
      }
    };
    stage.frameFns.add(frame);
    if (localStorage.__kkdbg) window.__kkv = { chars, items, mine, keys, joy, pv };

    let lastSt = '', lastM = -1, lastFall = 0;
    const render = () => {
      const s = snap, M = MAN[s.m];
      mEl.textContent = `Màn ${s.m + 1}/3 · ${M.short}`;
      if (iAmIn) { const tm = s.teams[myTi]; tEl.textContent = M.item === 'mam' ? `Còn ${tm.dish ?? 6}/6 món` : `Cùng ${nameOf(partnerId)}`; }
      else tEl.textContent = '';
      let t = '', c = 'note';
      if (!iAmIn) t = 'Bạn đang xem.';
      else {
        const tm = s.teams[myTi];
        if (s.st === 'cd') t = (mySlot === 0 ? 'Bạn đi TRƯỚC' : 'Bạn đi SAU') + `, cùng ${nameOf(partnerId)}. Kéo nút tròn lên để đi.`;
        else if (tm.fall > 0) { t = tm.why === 'cau' ? 'Bước hụt khỏi cầu! Ùm…' : tm.why === 'xa' ? 'Xa nhau quá, tuột tay!' : 'Dí sát nhau quá, vấp ngã!'; c = 'note bad'; }
        else if (tm.fin != null) { t = 'Về đích rồi! Chờ các đội khác…'; c = 'note good'; }
        else if (s.st === 'mv') { const r = (s.mres || []).find(x => x.ti === myTi); t = r ? (r.fin != null ? `Về đích ${Math.round(r.fin / 1000)} giây` : 'Hết giờ!') + (r.p ? ` · +${r.p} điểm` : '') : ''; c = 'note good'; }
        else t = 'Giữ vạch xanh, hô bạn đi cùng nhịp!';
      }
      note.textContent = t; note.className = c;
    };
    return {
      update(s) {
        // ước vận tốc của bạn cùng đội từ các lần nhận trạng thái
        const np = partnerId && s.pos[partnerId], nowT = performance.now();
        if (np && pv.last && pv.seq === (s.teams[myTi] || {}).seq) { const ddt = (nowT - pv.t) / 1000; const moved = np[0] !== pv.last[0] || np[1] !== pv.last[1]; if (!moved && ddt > 0.4) pv.x = pv.z = 0; if (moved && ddt > 0.03) { const k = Math.min(1, ddt * 4); pv.x += ((np[0] - pv.last[0]) / ddt - pv.x) * k; pv.z += ((np[1] - pv.last[1]) / ddt - pv.z) * k; pv.last = np; pv.t = nowT; } }
        else if (np) { pv.last = np; pv.t = nowT; pv.x = pv.z = 0; pv.seq = (s.teams[myTi] || {}).seq; }
        snap = s;
        hud.timer(s.st === 'go' ? Math.max(0, s.left) : null);
        hud.count(s.st === 'cd' ? s.t : null);
        if (s.m !== lastM) { lastM = s.m; hud.banner(`Màn ${s.m + 1}: ${MAN[s.m].name}`); for (const c of chars.values()) c.face('thuong'); }
        if (iAmIn) { const f = s.teams[myTi].fall > 0; if (f && !lastFall) ctx.sound.bad(); if (!f && lastFall) ctx.sound.land(); lastFall = f; }
        if (s.st === 'mv' && lastSt !== 'mv' && s.mres) {
          const w = s.mres[0], tm = s.teams[w.ti];
          if (s.teams.length > 1) hud.banner(`${tm.ids.map(nameOf).join(' + ')} nhất màn ${s.m + 1}!`);
          else hud.banner(w.fin != null ? `Qua màn ${s.m + 1}: ${Math.round(w.fin / 1000)} giây` : 'Hết giờ!');
          if (sea) sea.cheer(1.4);
          for (const id of tm.ids) { const c = chars.get(id); if (c) confetti(stage, c.root.getWorldPosition(new Vector3()).setY(2), 40, 0.8); }
          if (iAmIn && w.ti === myTi) ctx.sound.win();
        }
        lastSt = s.st;
        render();
      },
      dispose() { clearInterval(iv); removeEventListener('keydown', kd); removeEventListener('keyup', kd); stage.frameFns.delete(frame); stage.layer.remove(root); for (const d of drops) stage.layer.remove(d); },
    };
  },
};

// ---- máy chủ: vào màn mới / nổi lên ở cột mốc ----
function startMan(g, mi) {
  g.m = mi; g.left = T_M; g.el = 0;
  for (const tm of g.teams) { tm.fin = null; tm.fall = 0; tm.bad = 0; tm.falls = 0; tm.cp = 0; tm.prog = 0; tm.rung = 0; tm.lost = 0; tm.dish = 6; tm.seq = (tm.seq || 0) + 1; tm.why = ''; tm.grace = 1500; placeAt(g, tm, 0.4); }
}
function respawn(g, tm) { tm.fall = 0; tm.seq++; tm.grace = 1500; placeAt(g, tm, Math.max(0.4, tm.cp - 0.2)); }
function placeAt(g, tm, sBack) {
  const P = PATHS[g.m];
  const b = pointAt(P, sBack), f = pointAt(P, sBack + L);
  tm.resp = { [tm.ids[0]]: [r2(f[0]), r2(f[1])], [tm.ids[1]]: [r2(b[0]), r2(b[1])] };
  g.pos[tm.ids[0]] = tm.resp[tm.ids[0]]; g.pos[tm.ids[1]] = tm.resp[tm.ids[1]]; g.off[tm.ids[0]] = g.off[tm.ids[1]] = false;
}
