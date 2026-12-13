// MẪU THỬ "KHIÊNG CHUM QUA LÀNG" (anh Long 13/12, chưa đăng: chỉ bật khi localStorage.bun = '1').
// Học cơ chế thể loại "khiêng đồ dễ vỡ cùng nhau" (chỉ học cách chơi, không chép tên/hình/màn):
// - Mỗi người tự lái nhân vật của mình (nút kéo), hai người nối nhau bằng đòn kiệu có CHUM SÀNH trên đó.
// - Chum LẮC khi: đi lệch khoảng cách, một người lên bậc bờ ruộng còn người kia chưa, chạy hết tốc. Lắc đầy vạch là chum NỨT.
// - Nút GIỮ: khom người bước rón rén (chậm một nửa), chum đỡ lắc. Cả hai cùng giữ thì chum êm nhất.
// - Chướng ngại: đàn gà chạy ngang bờ ruộng, cần vọt giếng làng đập lên xuống, vịt lạch bạch trong ngõ hẹp, cầu tre qua mương.
//   Va vào: cả đội ngã oặt (người mềm), chum nứt thêm. Bước khỏi đường: vấp ngã. KHÔNG rơi xuống nước nữa.
// - Nứt 3 lần là VỠ: mảnh sành văng, đội làm lại từ cột mốc gần nhất với chum mới. Về đích nhanh nhất thắng.
import { Group, Mesh, BoxGeometry, CylinderGeometry, SphereGeometry, LatheGeometry, TorusGeometry, Vector2, Vector3, MeshBasicMaterial } from '../../vendor/three.min.js';
import { makeToHe, mat, confetti, GFX } from '../scene.js?v=61cdf7f9';
import { buildLang, laneDress, canVot, conGa } from './khieng-lang.js?v=61cdf7f9';
import { bunPose, bunArm } from './khieng-bun.js?v=61cdf7f9';
const CLOSE = (() => { try { return localStorage.bunCam === '1'; } catch { return false; } })(); // máy quay gần, chỉ để quay video mẫu

const CD = 12000, T_M = 120000, T_END = 4500, L = 1.5, BAND = 0.25, DMIN = 0.6, DMAX = 2.35, SPEED = 1.8, PULL = 3, HOLD_SP = 0.5;
const LANEW = 3.4, Y0 = 0.3, ORIGIN_Z = -16, TRIP_MS = 1700, VO_MS = 2400, BAD_MS = 260, NUT_MAX = 3;

// đường làng: sân xuất phát → bờ ruộng (bậc lên xuống, gà chạy ngang) → cầu tre qua mương → sân giếng (cần vọt) → ngõ gạch hẹp gấp khúc (vịt) → sân đình
const MAN = { name: 'Khiêng chum qua làng',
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
// chướng ngại (theo quãng đường s): gà/vịt chạy ngang theo chu kỳ, cần vọt đập xuống theo chu kỳ
const OBS = [
  { k: 'ga', s: 5.5, per: 3.0, ph: 0.0, n: 3 },
  { k: 'can', s: 0, per: 4.0, ph: 0.3 },
  { k: 'vit', s: 0, per: 2.8, ph: 0.6, n: 3 },
];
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
OBS[1].s = P.segs[4].s0 + P.segs[4].len / 2;   // giữa sân giếng
OBS[2].s = P.segs[6].s0 + 1.4;                  // giữa ngõ
const fr = (x) => x - Math.floor(x);
// vị trí con vật thứ j của chướng ngại o lúc el (ms): lệch ngang khỏi tim đường (âm/dương), null = đang nghỉ ngoài đường
function critter(o, el, j) { const p = fr(el / 1000 / o.per + o.ph) * 1.0; const off = -2.4 + p * 4.8 - j * 0.38; return off; }
// cần vọt: 1 = đang chắn đường (nằm ngang), 0 = vểnh lên
function canDown(o, el) { const p = fr(el / 1000 / o.per + o.ph); return p < 0.12 ? p / 0.12 : p < 0.5 ? 1 : p < 0.62 ? 1 - (p - 0.5) / 0.12 : 0; }
const r2 = (v) => Math.round(v * 100) / 100;

export default {
  id: 'khieng', name: 'Khiêng chum qua làng', sub: '2 người một đội · chum dễ vỡ', minP: 2,
  hint: 'Hai người khiêng chung một chum sành. Kéo nút để đi, giữ nút GIỮ để bước rón rén. Tránh gà, cần vọt, đừng để chum nứt 3 lần!',
  guide: [
    'Hai người khiêng một chum sành. Kéo nút tròn để đi.',
    'Giữ nút GIỮ: bước chậm, chum đỡ lắc. Lên bậc, qua cầu thì giữ.',
    'Tránh gà, vịt chạy ngang và cần vọt giếng. Va vào là ngã, chum nứt.',
    'Nứt 3 lần là vỡ, làm lại từ cột mốc. Về đích nhanh nhất thắng.',
  ],
  init(players) {
    const ids = players.map(p => p.id);
    const sh = [...ids]; for (let i = sh.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [sh[i], sh[j]] = [sh[j], sh[i]]; }
    const teams = []; let nb = 0;
    for (let i = 0; i < sh.length; i += 2) teams.push({ ids: [sh[i], sh[i + 1] || ('bot' + (++nb))] });
    const g = { type: 'khieng', k: Math.random().toString(36).slice(2, 7), st: 'cd', t: CD, left: T_M, ids, teams, pos: {}, off: {}, hold: {}, el: 0, endT: 0 };
    for (const tm of g.teams) { tm.fin = null; tm.fall = 0; tm.bad = 0; tm.cp = 0; tm.prog = 0; tm.nut = 0; tm.lac = 0; tm.vo = 0; tm.seq = 1; tm.why = ''; tm.grace = 1500; tm.hitCd = 0; placeAt(g, tm, 0.4); }
    return g;
  },
  input(g, id, d) {
    if (g.st !== 'go' || !g.ids.includes(id) || typeof d.x !== 'number' || typeof d.z !== 'number') return;
    const tm = g.teams.find(t => t.ids.includes(id)); if (!tm || tm.fin != null || tm.fall > 0 || d.q !== tm.seq) return;
    g.pos[id] = [r2(d.x), r2(d.z)]; g.off[id] = !!d.off; g.hold[id] = !!d.h;
  },
  tick(g, dt, alive) {
    g.t -= dt;
    if (g.st === 'cd') { if (g.t <= 0) { g.st = 'go'; g.el = 0; } return null; }
    if (g.st === 'go') {
      g.left -= dt; g.el += dt; const sec = dt / 1000;
      for (const tm of g.teams) {
        if (tm.fin != null) continue;
        if (tm.fall > 0) { tm.fall -= dt; if (tm.fall <= 0) respawn(g, tm); continue; }
        // bạn máy: đi theo bạn, giữ khi chum lắc mạnh
        tm.ids.forEach((id, k) => {
          if (!id.startsWith('bot') && alive(id)) return;
          const lead = tm.ids[1 - k], lp = g.pos[lead]; if (!lp) return;
          const ls = proj(lp[0], lp[1]).s, want = pointAt(ls + (k === 0 ? L : -L) * (1 + Math.sin(g.el / 900) * 0.1)), cur = g.pos[id] || want;
          const dx = want[0] - cur[0], dz = want[1] - cur[1], dd = Math.hypot(dx, dz), mv = Math.min(dd, 1.6 * sec);
          g.pos[id] = dd > 1e-4 ? [r2(cur[0] + dx / dd * mv), r2(cur[1] + dz / dd * mv)] : cur; g.off[id] = false; g.hold[id] = tm.lac > 0.45 || !!g.hold[lead];
        });
        const [a, b] = tm.ids.map(id => g.pos[id]); if (!a || !b) continue;
        const d = Math.hypot(a[0] - b[0], a[1] - b[1]), pa = proj(a[0], a[1]), pb = proj(b[0], b[1]);
        const off = g.off[tm.ids[0]] || g.off[tm.ids[1]] || pa.d > 0.08 || pb.d > 0.08;
        tm.prog = Math.min(pa.s, pb.s); tm.cp = Math.max(tm.cp, Math.floor((tm.prog - 0.5) / 4) * 4);
        // --- chum lắc ---
        const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], spd = tm.lastMid ? Math.hypot(mid[0] - tm.lastMid[0], mid[1] - tm.lastMid[1]) / Math.max(sec, 1e-3) : 0; tm.lastMid = mid;
        tm.spd = (tm.spd || 0) + (spd - (tm.spd || 0)) * Math.min(1, sec * 5);
        const hf = (g.hold[tm.ids[0]] ? 0.5 : 0) + (g.hold[tm.ids[1]] ? 0.5 : 0);
        const e = Math.max(0, Math.abs(d - L) - 0.4), step = Math.abs(yAt(pa.s) - yAt(pb.s));
        const grow = e * 1.9 + step * 2.0 + Math.max(0, tm.spd - 1.3) * 0.7;
        if (tm.crCd > 0) { tm.crCd -= dt; tm.lac = Math.max(0, tm.lac - sec * 0.5); } else tm.lac = Math.max(0, Math.min(1.2, tm.lac + (grow * (1 - 0.65 * hf) - (0.38 + 0.5 * hf)) * sec));
        if (tm.hitCd > 0) tm.hitCd -= dt;
        let why = '';
        if (tm.lac >= 1) { tm.nut++; tm.lac = 0.3; tm.crCd = 1500; tm.crk = (tm.crk || 0) + 1; if (tm.nut >= NUT_MAX) why = 'vo'; }
        // --- va chướng ngại ---
        if (!why && tm.grace <= 0 && tm.hitCd <= 0) {
          for (const o of OBS) {
            const sA = pa.s, sB = pb.s, sM = (sA + sB) / 2;
            if (o.k === 'can') { if (canDown(o, g.el) > 0.7 && [sA, sB, sM].some(s => Math.abs(s - o.s) < 0.32)) { why = 'can'; break; } continue; }
            const [ox, oz] = pointAt(o.s), sg = segAt(o.s), nx = -sg.uz, nz = sg.ux;
            for (let j = 0; j < o.n && !why; j++) { const off2 = critter(o, g.el, j), cx = ox + nx * off2, cz = oz + nz * off2; for (const p of [a, b]) if (Math.hypot(p[0] - cx, p[1] - cz) < 0.3) { why = o.k; break; } }
            if (why) break;
          }
          if (why && why !== 'vo') { tm.nut++; tm.crk = (tm.crk || 0) + 1; if (tm.nut >= NUT_MAX) why = 'vo'; }
        }
        // --- vấp: xa / sát / bước khỏi đường ---
        if (!why) { if (tm.grace > 0) { tm.grace -= dt; tm.bad = 0; } else if (off || d > DMAX || d < DMIN) tm.bad += dt; else tm.bad = 0;
          if (tm.bad >= BAD_MS) { tm.bad = 0; why = off ? 'lech' : d > DMAX ? 'xa' : 'sat'; tm.nut++; tm.crk = (tm.crk || 0) + 1; if (tm.nut >= NUT_MAX) why = 'vo'; } }
        if (why) { tm.why = why; tm.lac = 0; if (why === 'vo') { tm.fall = VO_MS; tm.vo++; } else if (why !== 'lac') { tm.fall = TRIP_MS; } tm.hitCd = 600; continue; }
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
        const extra = {}; g.teams.forEach(tm => tm.ids.forEach(id => { extra[id] = (tm.fin != null ? `về đích ${Math.round(tm.fin / 1000)} giây` : 'chưa về đích') + ` · vỡ ${tm.vo} chum`; }));
        return { places, note: 'Khiêng chum qua làng xong!', extra };
      }
    }
    return null;
  },
  snap(g) {
    return { type: g.type, k: g.k, st: g.st, t: g.t, left: g.left, el: g.el, ids: g.ids, pos: g.pos, hold: g.hold,
      teams: g.teams.map(tm => ({ ids: tm.ids, fin: tm.fin, fall: tm.fall, seq: tm.seq, resp: tm.resp, why: tm.why, nut: tm.nut, lac: r2(tm.lac), vo: tm.vo, crk: tm.crk || 0, prog: tm.prog })) };
  },

  view(ctx, first) {
    const { stage, hud, panel, me } = ctx;
    let snap = first, snapAt = performance.now();
    const root = new Group(); root.position.z = ORIGIN_Z; stage.layer.add(root);
    const T = snap.teams.length, laneX = (ti) => (ti - (T - 1) / 2) * LANEW;
    const myTi = snap.teams.findIndex(tm => tm.ids.includes(me.id)), iAmIn = myTi >= 0;
    const mySlot = iAmIn ? snap.teams[myTi].ids.indexOf(me.id) : -1;
    const nameOf = (id) => id.startsWith('bot') ? 'Bạn máy' : (ctx.player(id) || {}).name || '?';

    // ---------- cảnh + đường từng làn + chướng ngại ----------
    const scene = buildLang(root, { T, laneX, P, q: GFX.q, Y0, mS: MUONG });
    const obsV = []; // [ti][oi] → { can } | { animals[] }
    for (let ti = 0; ti < T; ti++) {
      const lane = new Group(); lane.position.x = laneX(ti); root.add(lane);
      laneDress(lane, P, Y0, yAt, MAN.kinds);
      for (let s = 4; s < P.end - 2.5; s += 4) { const [x, z] = pointAt(s), sg = segAt(s), nx = -sg.uz, nz = sg.ux, w = sg.w / 2 + 0.18; const f = new Mesh(new BoxGeometry(0.03, 0.55, 0.03), mat('#7a5a2e')); f.position.set(x + nx * w, Y0 + yAt(s) + 0.27, z + nz * w); lane.add(f); const fl = new Mesh(new BoxGeometry(0.02, 0.16, 0.24), mat('#d8452f')); fl.position.set(f.position.x, Y0 + yAt(s) + 0.46, f.position.z - 0.12); lane.add(fl); }
      obsV[ti] = OBS.map(o => {
        const [ox, oz] = pointAt(o.s), sg = segAt(o.s);
        if (o.k === 'can') { const c = canVot(); c.g.position.set(ox - sg.uz * -1.35, Y0 - 0.02, oz + sg.ux * -1.35); c.g.rotation.y = Math.atan2(sg.ux, sg.uz); lane.add(c.g); return { o, c }; }
        const an = []; for (let j = 0; j < o.n; j++) { const a = conGa(o.k === 'vit'); a.scale.setScalar(o.k === 'vit' ? 1.15 : 1.25); lane.add(a); an.push(a); }
        return { o, an, ox, oz, nx: -sg.uz, nz: sg.ux, sg };
      });
    }

    // ---------- kiệu + chum sành ----------
    const poleM = mat('#8a5a33'), redM = mat('#c23a2c', 0.5), goldM = mat('#e8b03a', 0.35), chumM = mat('#8a4f2a', 0.35), chumD = mat('#5e3418', 0.5), crackM = new MeshBasicMaterial({ color: '#fff1cf' });
    const prof = [[0, 0], [0.16, 0.01], [0.26, 0.08], [0.31, 0.2], [0.3, 0.34], [0.24, 0.45], [0.14, 0.5], [0.12, 0.55], [0.15, 0.58], [0.13, 0.6]].map(([x, y]) => new Vector2(x, y));
    const chumGeo = new LatheGeometry(prof, 16);
    const makeItem = () => {
      const it = new Group(), tilt = new Group(); it.add(tilt);
      for (const sd of [-1, 1]) { const p = new Mesh(new CylinderGeometry(0.035, 0.035, 2.3, 8), poleM); p.rotation.x = Math.PI / 2; p.position.x = sd * 0.3; tilt.add(p); }
      const base = new Mesh(new BoxGeometry(0.7, 0.06, 0.7), redM); base.position.y = 0.03; tilt.add(base);
      for (const [x, z] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) { const k = new Mesh(new SphereGeometry(0.04, 8, 6), goldM); k.position.set(x, 0.08, z); tilt.add(k); }
      const ring = new Mesh(new CylinderGeometry(0.2, 0.2, 0.05, 14, 1, true), goldM); ring.position.y = 0.08; tilt.add(ring); // vòng kê chum
      const jar = new Group(); jar.position.y = 0.06; tilt.add(jar);
      const body = new Mesh(chumGeo, chumM); body.scale.setScalar(1.25); jar.add(body); jar.scale.setScalar(0.82); /* người to hơn so với chum (tester 13/12) */
      const band = new Mesh(new CylinderGeometry(0.388, 0.388, 0.04, 16, 1, true), chumD); band.position.y = 0.32; jar.add(band);
      const lid = new Mesh(new CylinderGeometry(0.17, 0.19, 0.04, 12), mat('#c9a35c')); lid.position.y = 0.76; jar.add(lid);
      const ribbon = new Mesh(new BoxGeometry(0.5, 0.03, 0.03), mat('#d8452f')); ribbon.position.y = 0.42; ribbon.position.z = 0.33; jar.add(ribbon);
      // 3 vết nứt (hiện dần): đường gấp khúc đen trên thân chum
      const cracks = [];
      for (let c = 0; c < NUT_MAX; c++) { const cg = new Group(); const a = Math.PI + (c - 1) * 0.75; /* mặt quay về máy quay */ cg.position.set(Math.sin(a) * 0.385, 0.35, Math.cos(a) * 0.385); cg.rotation.y = a; for (let k = 0; k < 4; k++) { const seg = new Mesh(new BoxGeometry(0.04, 0.14, 0.015), crackM); seg.position.set((k % 2 ? 0.035 : -0.03), 0.16 - k * 0.1, 0.012); seg.rotation.z = k % 2 ? 0.5 : -0.4; cg.add(seg); } cg.visible = false; jar.add(cg); cracks.push(cg); }
      it.userData = { jar, cracks };
      return it;
    };

    // ---------- nhân vật ----------
    const chars = new Map(), items = [];
    snap.teams.forEach((tm, ti) => {
      tm.ids.forEach((id, k) => {
        const p = ctx.player(id), col = p ? p.color : 6;
        const ch = makeToHe(col % 6, nameOf(id) + (id === me.id ? ' (bạn)' : ''));
        ch.tag.position.y = 1.72; if (iAmIn && ti !== myTi) ch.tag.visible = false; // nhãn sát đầu, chống đè do declutter lo
        if (id === me.id) { const rg = new Mesh(new TorusGeometry(0.36, 0.045, 6, 28), new MeshBasicMaterial({ color: '#ffd84a' })); rg.rotation.x = Math.PI / 2; rg.position.y = 0.04; ch.root.add(rg); ch.meRing = rg; } // vòng vàng dưới chân: nhân vật của mình
        ch.vel = new Vector3(); ch.ph = Math.random() * 6;
        root.add(ch.root); chars.set(id, ch);
      });
      const g = makeItem(); root.add(g); items[ti] = { g, roll: 0, rollV: 0, pitch: 0, pitchV: 0, crk: tm.crk || 0, nut: 0, wob: 0 };
    });

    // ---------- bảng: nút kéo + nút GIỮ + vạch lắc ----------
    panel.innerHTML = `
      <div class="dh-top"><b id="kk-m"></b><span id="kk-team"></span></div>
      <div class="kk-dist"><i class="kk-ok"></i><b id="kk-mark"></b><span>sát</span><span>vừa</span><span>xa</span></div>
      <div class="kk-row"><div class="kk-pad" id="kk-pad"><div class="kk-knob" id="kk-knob"></div></div><div class="note" id="kk-note"></div>
        <button id="kk-hold" style="flex:0 0 auto;width:86px;height:86px;border-radius:50%;border:4px solid #f2c14e;background:#b8322a;color:#fff3c4;font:900 18px sans-serif;touch-action:none">GIỮ</button></div>`;
    const mEl = panel.querySelector('#kk-m'), tEl = panel.querySelector('#kk-team'), note = panel.querySelector('#kk-note');
    const pad = panel.querySelector('#kk-pad'), knob = panel.querySelector('#kk-knob'), mark = panel.querySelector('#kk-mark'), holdB = panel.querySelector('#kk-hold');
    const joy = { x: 0, y: 0, on: false, id: null, hold: false };
    const setJoy = (e) => { const r = pad.getBoundingClientRect(), R = r.width / 2 - 14; let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2); const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; } joy.x = dx / R; joy.y = dy / R; knob.style.transform = `translate(${dx}px, ${dy}px)`; };
    pad.addEventListener('pointerdown', (e) => { e.preventDefault(); joy.on = true; joy.id = e.pointerId; try { pad.setPointerCapture(e.pointerId); } catch {} setJoy(e); });
    pad.addEventListener('pointermove', (e) => { if (joy.on && e.pointerId === joy.id) setJoy(e); });
    const endJoy = (e) => { if (e.pointerId !== joy.id) return; joy.on = false; joy.x = joy.y = 0; knob.style.transform = ''; };
    pad.addEventListener('pointerup', endJoy); pad.addEventListener('pointercancel', endJoy);
    const setHold = (v) => (e) => { e.preventDefault(); joy.hold = v; holdB.style.transform = v ? 'scale(0.92)' : ''; holdB.style.background = v ? '#e8b03a' : '#b8322a'; };
    holdB.addEventListener('pointerdown', setHold(true)); holdB.addEventListener('pointerup', setHold(false)); holdB.addEventListener('pointercancel', setHold(false)); holdB.addEventListener('pointerleave', setHold(false));
    const keys = {}; const kd = (e) => { keys[e.key] = e.type === 'keydown'; };
    addEventListener('keydown', kd); addEventListener('keyup', kd);
    const holding = () => joy.hold || !!keys[' '] || !!keys.Shift;

    const mine = { x: 0, z: 0, seq: -1 };
    const partnerId = iAmIn ? snap.teams[myTi].ids[1 - mySlot] : null;
    const lp = new Map(), pv = { x: 0, z: 0, last: null, t: 0, seq: -1 };
    const send = () => { if (!iAmIn || snap.st !== 'go') return; const tm = snap.teams[myTi]; if (tm.fin != null || tm.fall > 0) return; const pr = proj(mine.x, mine.z); ctx.send({ x: r2(mine.x), z: r2(mine.z), off: pr.d > 0.08, q: tm.seq, h: holding() ? 1 : 0 }); };
    const iv = setInterval(send, 120);

    // mảnh sành + bụi
    const shardM = mat('#8a4f2a', 0.4), shardGeo = new BoxGeometry(0.09, 0.07, 0.025), dustM = new MeshBasicMaterial({ color: '#d9c4a0', transparent: true, opacity: 0.8 }), dGeo = new SphereGeometry(1, 6, 5), bits = [];
    const burst = (pos, n, shard) => { for (let i = 0; i < n; i++) { const d = new Mesh(shard ? shardGeo : dGeo, shard ? shardM : dustM); if (!shard) d.scale.setScalar(0.06 + Math.random() * 0.06); d.position.copy(pos); d.userData.v = new Vector3((Math.random() - 0.5) * 3, (shard ? 2 : 0.6) + Math.random() * 2, (Math.random() - 0.5) * 3); d.userData.w = new Vector3(Math.random() * 9, Math.random() * 9, 0); d.userData.t = shard ? 1.4 : 0.6; d.userData.floor = pos.y - 0.9; stage.layer.add(d); bits.push(d); } };

    const v = new Vector3(), tmp = new Vector3();
    const fallAt = {}; let camT = null;
    const frame = (dt, tt) => {
      const s = snap, now = performance.now(), el = s.st === 'go' ? s.el + (now - snapAt) : s.el;
      scene.tick(dt, tt);
      // --- chướng ngại chạy theo giờ chung ---
      obsV.forEach(L2 => L2.forEach(ov => {
        const o = ov.o;
        if (ov.c) { const k = canDown(o, el); ov.c.arm.rotation.z = -(1 - k) * 0.75 + Math.sin(tt * 5) * 0.02 * k; return; }
        ov.an.forEach((a, j) => { const off = critter(o, el, j), dir = Math.sign(4.8 / o.per) || 1; a.position.set(ov.ox + ov.nx * off, Y0 + yAt(o.s) + Math.abs(Math.sin(tt * 14 + j)) * 0.05, ov.oz + ov.nz * off); a.rotation.y = Math.atan2(ov.nx * dir, ov.nz * dir); a.visible = Math.abs(off) < 1.6; a.userData.body.rotation.z = Math.sin(tt * 20 + j) * 0.15; });
      }));
      // --- tự đi ---
      if (iAmIn) {
        const tm = s.teams[myTi];
        if (tm.seq !== mine.seq) { const rp = tm.resp && tm.resp[me.id]; if (rp) { mine.x = rp[0]; mine.z = rp[1]; } mine.seq = tm.seq; mine.frz = 0.6; }
        if (mine.frz > 0) mine.frz -= dt;
        if (s.st === 'go' && tm.fin == null && !(tm.fall > 0) && !(mine.frz > 0)) {
          let jx = joy.x, jy = joy.y;
          if (keys.ArrowLeft) jx = -1; if (keys.ArrowRight) jx = 1; if (keys.ArrowUp) jy = -1; if (keys.ArrowDown) jy = 1;
          const jl = Math.hypot(jx, jy); if (jl > 1) { jx /= jl; jy /= jl; }
          const sp = SPEED * (holding() ? HOLD_SP : 1);
          mine.x += jx * sp * dt; mine.z += jy * sp * dt;
          const pp = s.pos[partnerId];
          if (pp) { const px = pp[0] + pv.x * 0.25, pz = pp[1] + pv.z * 0.25, dx = px - mine.x, dz = pz - mine.z, d = Math.hypot(dx, dz) || 1e-3, e = d - L, dz0 = BAND + 0.15; if (e > dz0) { const k = (e - dz0) * PULL * dt; mine.x += dx / d * k; mine.z += dz / d * k; } }
        }
      }
      // --- từng đội ---
      snap.teams.forEach((tm, ti) => {
        const X = laneX(ti), it = items[ti];
        const falling = tm.fall > 0; if (falling && !fallAt[ti]) fallAt[ti] = now; if (!falling && fallAt[ti]) { fallAt[ti] = 0; for (const id of tm.ids) { const c = chars.get(id); if (c) { c.pop = 0.5; c.face('thuong'); } } }
        const fk = falling ? Math.min(1, (now - fallAt[ti]) / 500) : 0;
        const wp = tm.ids.map(id => {
          let p; if (id === me.id && iAmIn) p = [mine.x, mine.z];
          else { const tg = s.pos[id]; if (!tg) return null; const c = lp.get(id) || [...tg]; c[0] += (tg[0] - c[0]) * Math.min(1, dt * 10); c[1] += (tg[1] - c[1]) * Math.min(1, dt * 10); lp.set(id, c); p = c; }
          const pr = proj(p[0], p[1]); return { x: p[0], z: p[1], y: yAt(pr.s) };
        });
        if (!wp[0] || !wp[1]) return;
        const fx = wp[0].x - wp[1].x, fz = wp[0].z - wp[1].z, dist = Math.hypot(fx, fz) || 1e-3, yaw = Math.atan2(fx, fz);
        const lac = tm.lac || 0, strain = Math.max(Math.max(0, Math.min(1, (Math.abs(dist - L) - 0.12) / 0.55)), lac * 0.55);
        tm.ids.forEach((id, k) => {
          const ch = chars.get(id); if (!ch) return; const w = wp[k];
          const prev = v.copy(ch.root.position);
          ch.root.position.x += (X + w.x - ch.root.position.x) * Math.min(1, dt * 14); ch.root.position.z += (w.z - ch.root.position.z) * Math.min(1, dt * 14); ch.root.position.y += (Y0 + w.y - ch.root.position.y) * Math.min(1, dt * 12);
          ch.vel.lerp(prev.subVectors(ch.root.position, prev).divideScalar(Math.max(dt, 1e-3)), Math.min(1, dt * 8));
          ch.root.rotation.y = yaw;
          const fwd = ch.vel.x * Math.sin(yaw) + ch.vel.z * Math.cos(yaw), side = ch.vel.x * Math.cos(yaw) - ch.vel.z * Math.sin(yaw), spd = Math.min(1, Math.hypot(ch.vel.x, ch.vel.z) / SPEED);
          ch.ph += dt * (4 + spd * 9);
          const popped = ch.pop > 0 && !ch.popSeen; ch.popSeen = ch.pop > 0; if (ch.pop > 0) ch.pop -= dt;
          bunPose(ch, dt, { fwd, side, spd, strain, itRoll: it.roll, itPitch: it.pitch, falling, fk, k, popped, hold: !!(s.hold && s.hold[id]) || (id === me.id && holding()) });
          ch.feet.children[0].position.z = 0.03 + Math.sin(ch.ph) * 0.09 * spd; ch.feet.children[1].position.z = 0.03 - Math.sin(ch.ph) * 0.09 * spd;
          const mood = falling ? 'ngac' : tm.fin != null ? 'vui' : lac > 0.6 || Math.abs(dist - L) > BAND + 0.25 ? 'gang' : 'thuong';
          if (ch.mood !== mood) ch.face(mood);
          if (falling && fk >= 1 && !ch.thud) { ch.thud = true; burst(ch.root.getWorldPosition(new Vector3()).setY(Y0 + w.y + 0.1), 8, false); if (id === me.id) { stage.shake(0.4); ctx.vibrate(60); } }
          if (!falling) ch.thud = false;
          // nhãn bám ĐẦU (người mềm nghiêng/gập nên gốc chân lệch xa đầu): đặt nhãn 0,42 trên đầu theo toạ độ thật
          if (ch.tag.visible) { ch.head.getWorldPosition(tmp); tmp.y += 0.42; ch.root.worldToLocal(tmp); ch.tag.position.lerp(tmp, Math.min(1, dt * 20)); }
        });
        // kiệu + chum: giữa 2 người, lắc theo đội + theo độ "lắc" máy chủ chấm
        const A = chars.get(tm.ids[0]).root.position, B = chars.get(tm.ids[1]).root.position, g = it.g;
        g.position.set((A.x + B.x) / 2, (A.y + B.y) / 2 + 0.74, (A.z + B.z) / 2); g.rotation.set(0, yaw, 0);
        const pitchT = -Math.atan2(A.y - B.y, dist), dv = chars.get(tm.ids[0]).vel.clone().sub(chars.get(tm.ids[1]).vel);
        const rollT = Math.max(-0.5, Math.min(0.5, (dv.x * Math.cos(yaw) - dv.z * Math.sin(yaw)) * 0.25));
        it.pitchV += ((pitchT + (dist - L) * 0.15 - it.pitch) * 60 - it.pitchV * 6) * dt; it.pitch += it.pitchV * dt;
        const sA = chars.get(tm.ids[0]).bun, sB = chars.get(tm.ids[1]).bun, body = sA && sB ? (sA.rx + sB.rx) * 0.35 : 0;
        it.rollV += ((rollT * 1.6 + body - it.roll) * 22 - it.rollV * 2.2 + (Math.random() - 0.5) * (Math.max(0, Math.abs(dist - L) - 0.12) + lac * 0.6) * 60) * dt; it.roll = Math.max(-0.7, Math.min(0.7, it.roll + it.rollV * dt));
        const tl = g.children[0]; tl.rotation.set(it.pitch, 0, it.roll);
        if (falling) { g.position.y -= 0.55 * fk * fk; tl.rotation.z += fk * 0.9 * (ti % 2 ? 1 : -1); }
        // chum lắc lư trên kiệu (mạnh dần theo vạch lắc), nứt hiện dần, vỡ thì văng mảnh
        it.wob += dt * (7 + lac * 6); const jar = g.userData.jar, vo = falling && tm.why === 'vo';
        jar.rotation.set(Math.sin(it.wob * 1.3) * lac * 0.22, 0, Math.sin(it.wob) * lac * 0.3 - it.roll * 0.4);
        g.userData.cracks.forEach((c, i) => { c.visible = i < (tm.nut || 0) && !vo; });
        if ((tm.crk || 0) > it.crk) { it.crk = tm.crk; const wpz = jar.getWorldPosition(new Vector3()); burst(wpz, vo ? 0 : 5, true); if (ti === myTi) { ctx.sound.bad(); stage.shake(0.25); } it.flash = 0.35; }
        if (vo && !it.broke) { it.broke = true; jar.visible = false; burst(jar.getWorldPosition(new Vector3()), 22, true); burst(jar.getWorldPosition(new Vector3()), 10, false); if (ti === myTi) { stage.shake(0.7); ctx.vibrate(120); } }
        if (!falling && it.broke) { it.broke = false; jar.visible = true; }
        if (it.flash > 0) { it.flash -= dt; jar.scale.setScalar(1 + Math.sin(it.flash * 40) * 0.04); } else jar.scale.setScalar(1);
        // tay bám đòn
        for (let k = 0; k < 2; k++) {
          const ch = chars.get(tm.ids[k]); if (!ch) continue;
          const along = (k === 0 ? 1 : -1) * (L / 2 - 0.27);
          for (const [piv, sd] of [[ch.armL, -1], [ch.armR, 1]]) { tmp.set(sd * 0.3, 0, along).applyEuler(tl.rotation); tmp.applyEuler(g.rotation); tmp.add(g.position); tmp.z += ORIGIN_Z; bunArm(ch, piv, tmp.clone(), sd, falling ? 0 : 1 - Math.max(0, (Math.abs(dist - L) - 0.5) * 2)); }
        }
      });
      // mảnh sành / bụi
      for (let i = bits.length - 1; i >= 0; i--) { const d = bits[i]; d.userData.t -= dt; d.userData.v.y -= 9 * dt; d.position.addScaledVector(d.userData.v, dt); if (d.position.y < d.userData.floor) { d.position.y = d.userData.floor; d.userData.v.multiplyScalar(0.4); d.userData.v.y = Math.abs(d.userData.v.y) * 0.3; } d.rotation.x += d.userData.w.x * dt; d.rotation.y += d.userData.w.y * dt; if (d.userData.t <= 0) { stage.layer.remove(d); bits.splice(i, 1); } }
      // máy quay
      const fti = iAmIn ? myTi : snap.teams.reduce((b, tm, i) => (tm.prog || 0) > (snap.teams[b].prog || 0) ? i : b, 0);
      const ft = snap.teams[fti], cA = chars.get(ft.ids[0]), cB = chars.get(ft.ids[1]);
      if (cA && cB) {
        const mx = (cA.root.position.x + cB.root.position.x) / 2, mz = (cA.root.position.z + cB.root.position.z) / 2 + ORIGIN_Z;
        const want = new Vector3(mx * 0.6, 0.6, Math.min(mz - 0.6, ORIGIN_Z - 0.6)); // tâm = giữa cặp, lệch trước chút: cả 2 người luôn lọt khung (tester 13/12)
        camT = camT ? camT.lerp(want, Math.min(1, dt * 3)) : want;
        stage.fit(camT, CLOSE ? 2.4 : 2.5, CLOSE ? 2.1 : 2.3, CLOSE ? 0.55 : 0.6, laneX(fti) <= 0 && T > 1 ? -0.5 : 0.5);
      }
      if (iAmIn) { const tm = snap.teams[myTi], pa = snap.pos[tm.ids[0]], pb = snap.pos[tm.ids[1]]; if (pa && pb) { const d = Math.hypot(pa[0] - pb[0], pa[1] - pb[1]); mark.style.left = (Math.max(0, Math.min(1, (d - DMIN) / (DMAX - DMIN))) * 100) + '%'; mark.className = Math.abs(d - L) <= BAND ? 'ok' : Math.abs(d - L) <= BAND + 0.35 ? 'warn' : 'bad'; } }
    };
    stage.frameFns.add(frame);
    if (localStorage.__kkdbg) window.__kkv = { chars, items, mine, keys, joy, pv };

    let lastSt = '', lastFall = 0;
    const WHY = { ga: 'Đàn gà lao qua, vấp ngã!', vit: 'Vịt chạy ngang, vấp ngã!', can: 'Bị cần vọt đập trúng!', lech: 'Bước hụt khỏi đường, ngã oạch!', xa: 'Xa nhau quá, tuột tay!', sat: 'Dí sát nhau quá, vấp ngã!', vo: 'Choang! Chum vỡ rồi, làm lại từ cột mốc…' };
    const render = () => {
      const s = snap;
      mEl.textContent = MAN.name;
      if (iAmIn) { const tm = s.teams[myTi], n = tm.nut || 0; tEl.textContent = `Chum: ${n ? 'nứt ' + n + '/' + NUT_MAX : 'lành'} · lắc ${Math.round(Math.min(1, tm.lac || 0) * 100)}%`; } else tEl.textContent = '';
      let t = '', c = 'note';
      if (!iAmIn) t = 'Bạn đang xem.';
      else {
        const tm = s.teams[myTi];
        if (s.st === 'cd') t = (mySlot === 0 ? 'Bạn đi TRƯỚC' : 'Bạn đi SAU') + `, cùng ${nameOf(partnerId)}. Kéo nút tròn để đi, giữ GIỮ để bước êm.`;
        else if (tm.fall > 0) { t = WHY[tm.why] || 'Ngã rồi!'; c = 'note bad'; }
        else if (tm.fin != null) { t = 'Về sân đình rồi! Chờ các đội khác…'; c = 'note good'; }
        else if ((tm.lac || 0) > 0.6) { t = 'Chum lắc mạnh! Giữ nút GIỮ ngay!'; c = 'note bad'; }
        else t = 'Đi cùng nhịp, lên bậc với qua cầu thì giữ GIỮ.';
      }
      note.textContent = t; note.className = c;
    };
    return {
      update(s) {
        const np = partnerId && s.pos[partnerId], nowT = performance.now();
        if (np && pv.last && pv.seq === (s.teams[myTi] || {}).seq) { const ddt = (nowT - pv.t) / 1000; const moved = np[0] !== pv.last[0] || np[1] !== pv.last[1]; if (!moved && ddt > 0.4) pv.x = pv.z = 0; if (moved && ddt > 0.03) { const k = Math.min(1, ddt * 4); pv.x += ((np[0] - pv.last[0]) / ddt - pv.x) * k; pv.z += ((np[1] - pv.last[1]) / ddt - pv.z) * k; pv.last = np; pv.t = nowT; } }
        else if (np) { pv.last = np; pv.t = nowT; pv.x = pv.z = 0; pv.seq = (s.teams[myTi] || {}).seq; }
        snap = s; snapAt = nowT;
        hud.timer(s.st === 'go' ? Math.max(0, s.left) : null);
        hud.count(s.st === 'cd' ? s.t : null);
        if (iAmIn) { const f = s.teams[myTi].fall > 0; if (f && !lastFall) ctx.sound.bad(); if (!f && lastFall) ctx.sound.land(); lastFall = f; }
        if (s.st === 'end' && lastSt !== 'end') {
          const fin = s.teams.map((tm, i) => [tm, i]).filter(([tm]) => tm.fin != null).sort((a, b) => a[0].fin - b[0].fin)[0];
          if (fin) { hud.banner(`${fin[0].ids.map(nameOf).join(' + ')} về sân đình đầu tiên!`); scene.cheer(1.4); for (const id of fin[0].ids) { const c = chars.get(id); if (c) confetti(stage, c.root.getWorldPosition(new Vector3()).setY(2), 40, 0.8); } if (iAmIn && fin[1] === myTi) ctx.sound.win(); }
        }
        lastSt = s.st;
        render();
      },
      dispose() { clearInterval(iv); removeEventListener('keydown', kd); removeEventListener('keyup', kd); stage.frameFns.delete(frame); stage.layer.remove(root); for (const d of bits) stage.layer.remove(d); },
    };
  },
};

function respawn(g, tm) {
  tm.fall = 0; tm.seq++; tm.grace = 1500;
  if (tm.why === 'vo') { tm.nut = 0; placeAt(g, tm, Math.max(0.4, tm.cp - 0.2)); } // chum mới, về cột mốc
  else placeAt(g, tm, Math.max(0.4, Math.min(tm.prog, P.end - 3) - 0.9)); // vấp: đứng dậy ngay chỗ cũ (lùi một chút)
}
function placeAt(g, tm, sBack) {
  const b = pointAt(sBack), f = pointAt(sBack + L);
  tm.resp = { [tm.ids[0]]: [r2(f[0]), r2(f[1])], [tm.ids[1]]: [r2(b[0]), r2(b[1])] };
  g.pos[tm.ids[0]] = tm.resp[tm.ids[0]]; g.pos[tm.ids[1]] = tm.resp[tm.ids[1]]; g.off[tm.ids[0]] = g.off[tm.ids[1]] = false; tm.lastMid = null;
}
