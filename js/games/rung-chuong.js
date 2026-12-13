// RUNG CHUÔNG VÀNG — đố vui loại trừ (anh Long chốt 12/12, FR-021B). Câu hỏi tự soạn ở rung-chuong-data.js.
// - Mọi người ngồi trên chiếu trước cổng chuông vàng. Câu dễ 5–7 giây (bấm phản xạ), câu khó 12–15 giây.
// - Sai hoặc hết giờ chưa chọn: đứng dậy rời chiếu (bị loại). Nếu tất cả người còn lại cùng sai thì cả nhóm được cứu.
// - Còn 1 người: người đó rung chuông, thắng. Hết bộ câu mà vẫn còn nhiều người: cùng hạng nhất.
// - Thứ tự câu: dễ trước để làm nóng, khó dần (xen kẽ để giữ nhịp).
import { Group, Mesh, BoxGeometry, CylinderGeometry, SphereGeometry, TorusGeometry, Vector3 } from '../../vendor/three.min.js';
import { makeToHe, mat, confetti } from '../scene.js?v=61cdf7f9';
import { tm, longDen, trongHoi } from '../hoi.js?v=61cdf7f9';
import { MeshBasicMaterial, CanvasTexture, SRGBColorSpace } from '../../vendor/three.min.js';
const cvTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; return t; };
let CHIEU = null; // chiếu cói kẻ sọc đỏ vàng + hoa văn giữa
const chieuTex = () => CHIEU || (CHIEU = cvTex(128, 96, (x, w, h) => { x.fillStyle = '#e3c27a'; x.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 3) { x.fillStyle = i % 6 ? 'rgba(150,110,50,0.25)' : 'rgba(255,245,210,0.3)'; x.fillRect(i, 0, 1.5, h); }
  x.fillStyle = '#b8322a'; for (const y of [8, h - 14]) x.fillRect(0, y, w, 6); x.fillStyle = '#2f6f5a'; for (const y of [16, h - 20]) x.fillRect(0, y, w, 3);
  x.strokeStyle = '#b8322a'; x.lineWidth = 3; x.beginPath(); x.moveTo(w / 2, 28); x.lineTo(w / 2 + 18, h / 2); x.lineTo(w / 2, h - 28); x.lineTo(w / 2 - 18, h / 2); x.closePath(); x.stroke(); }));
import { QUIZ } from './rung-chuong-data.js?v=61cdf7f9';

import { BANK, META, byFresh, shuffle, markSeen } from '../bo-cau.js?v=61cdf7f9';
import { foolCard, saveCard } from '../the-bi-lua.js?v=61cdf7f9';

const CD = 12000, T_RV = 4500, T_FOOL = 7500, MAXQ = 15;
// Khung 1 ván (anh Long 12/12): dễ → khó; 'chuoi' = chuỗi bẫy 3–4 câu ra liền một mạch (câu cuối là câu lừa),
// 'luot' = câu đọc lướt là sai. Hết loại nào thì thay bằng câu thường cùng độ.
const PLAN = ['de', 'de', 'chuoi', 'luot', 'de', 'kho', 'chuoi', 'luot', 'kho', 'luot', 'kho', 'kho', 'chuoi', 'kho', 'kho', 'kho'];

// maps: các bảng "câu đã gặp" của mọi người trong phòng → câu chưa ai gặp ra trước, hết thì câu gặp lâu nhất
export function pickQuestions(bank, maps = []) {
  if (!bank || !bank.length) bank = QUIZ.map((q, i) => ({ id: 'rcx-' + i, k: 'thuong', ...q }));
  const chains = new Map(), single = [];
  for (const q of bank) {
    if (q.k === 'chuoi' && q.c) { if (!chains.has(q.c)) chains.set(q.c, []); chains.get(q.c).push(q); } else single.push(q);
  }
  const units = (arr) => byFresh(arr, (u) => u.id, maps);
  // chuỗi: độ "mới" = câu gặp gần nhất trong chuỗi
  const chainList = [...chains.values()].map(a => a.sort((x, y) => x.ci - y.ci)).filter(a => a.length >= 2)
    .map(a => ({ id: a.map(q => q.id), qs: a }));
  const freshChains = chainList.map(u => ({ u, t: Math.max(...u.qs.map(q => Math.max(0, ...maps.map(m => (m && m[q.id]) || 0)))), r: Math.random() }))
    .sort((a, b) => a.t - b.t || a.r - b.r).map(o => o.u);
  const pools = {
    luot: units(single.filter(q => q.k === 'luot')),
    de: units(single.filter(q => q.k !== 'luot' && q.lv === 'de')),
    kho: units(single.filter(q => q.k !== 'luot' && q.lv !== 'de')),
  };
  const out = [], used = new Set();
  const lastT = () => out.length ? out[out.length - 1].t : '';
  // lấy câu mới nhất KHÔNG cùng chủ đề với câu đứng trước (xét 8 câu đầu hàng chờ)
  const take = (pool) => { let k = pool.findIndex((q, i) => i < 8 && q.t !== lastT() && !used.has(q.id)); if (k < 0) k = pool.findIndex(q => !used.has(q.id)); return k < 0 ? null : pool.splice(k, 1)[0]; };
  const push = (q, extra) => { used.add(q.id); const opts = shuffle(q.o); out.push({ id: q.id, t: q.t, k: q.k, lv: q.lv, s: q.s, q: q.q, opts, a: opts.indexOf(q.o[0]), w: q.w, ...extra }); };
  for (const slot of PLAN) {
    if (out.length >= MAXQ) break;
    if (slot === 'chuoi') {
      const room = MAXQ - out.length;
      const ci = freshChains.findIndex(u => u.qs.length <= room && u.qs[0].t !== lastT());
      if (ci >= 0) { const u = freshChains.splice(ci, 1)[0]; u.qs.forEach((q, i) => push(q, { ch: i === u.qs.length - 1 ? 2 : 1 })); continue; }
    }
    const want = slot === 'chuoi' ? (out.length < 6 ? 'de' : 'kho') : slot;
    const q = take(pools[want]) || take(pools[want === 'kho' ? 'de' : 'kho']) || take(pools.luot);
    if (q) push(q);
  }
  return out;
}
export default {
  id: 'rungchuong', name: 'Rung chuông vàng', sub: 'Đố vui · sai là ra', minP: 2,
  hint: 'Chọn đúng thì ngồi lại, sai là phải rời chiếu. Người cuối cùng còn ngồi được rung chuông vàng.',
  guide: [
    'Chọn 1 trong 4 đáp án trước khi hết giờ. Chọn rồi không đổi được.',
    'Đáp án nào cũng nghe có lý, đọc kỹ kẻo bị lừa.',
    'Sai là bị loại. Người cuối cùng còn ngồi thì thắng.',
  ],
  init(players, opt, room, ctx) {
    const ids = players.map(p => p.id);
    const qs = pickQuestions(BANK.rungchuong, (ctx && ctx.seen) || []);
    return { type: 'rungchuong', k: Math.random().toString(36).slice(2, 7), st: 'cd', t: CD, qi: 0, qs, ids,
      alive: [...ids], outQ: {}, pick: {}, ok: {}, saved: false, endT: 0, fool: null };
  },
  input(g, id, d) {
    if (g.st !== 'q' || !g.ids.includes(id) || d.q !== g.qi || typeof d.a !== 'number' || d.a < 0 || d.a > 3 || g.pick[id] != null) return;
    g.pick[id] = d.a;
  },
  tick(g, dt, alive) {
    g.t -= dt;
    if (g.st === 'cd') { if (g.t <= 0) { g.st = 'q'; g.t = g.qs[0].s * 1000; } return null; }
    if (g.st === 'q') {
      const live = g.alive.filter(alive);
      const done = live.length > 0 && live.every(id => g.pick[id] != null);
      if (g.t <= 0 || done) {
        const q = g.qs[g.qi];
        g.ok = {}; g.ids.forEach(id => g.ok[id] = g.pick[id] === q.a);
        const right = live.filter(id => g.ok[id]);
        g.saved = right.length === 0 && live.length > 1;
        if (!g.saved) for (const id of live) if (!g.ok[id]) g.outQ[id] = g.qi;
        g.alive = g.saved || !right.length ? live : right;
        // MÀN 'x/y NGƯỜI ĐÃ BỊ LỪA': từ một nửa số người đang ngồi trở lên cùng chọn SAI
        const fooled = live.filter(id => g.pick[id] != null && !g.ok[id]);
        g.fool = live.length >= 2 && fooled.length * 2 >= live.length ? { ids: fooled, n: live.length } : null;
        g.st = 'rv'; g.t = g.fool ? T_FOOL : T_RV;
      }
      return null;
    }
    if (g.st === 'rv') {
      if (g.t <= 0) {
        const live = g.alive.filter(alive);
        if ((live.length <= 1 && g.ids.length > 1) || g.qi >= g.qs.length - 1) { g.st = 'end'; g.endT = 2600; g.alive = live; }
        else { g.qi++; g.pick = {}; g.ok = {}; g.saved = false; g.fool = null; g.st = 'q'; g.t = g.qs[g.qi].s * 1000; }
      }
      return null;
    }
    if (g.st === 'end') {
      g.endT -= dt;
      if (g.endT <= 0) {
        // người còn ngồi cùng hạng nhất; người bị loại: rơi càng muộn càng cao, rơi cùng câu thì đồng hạng
        const places = [];
        const inG = g.alive.filter(id => g.ids.includes(id)); if (inG.length) places.push(inG);
        const outG = g.ids.filter(id => !inG.includes(id));
        const byQ = new Map(); for (const id of outG) { const k = g.outQ[id] ?? -1; if (!byQ.has(k)) byQ.set(k, []); byQ.get(k).push(id); }
        [...byQ.keys()].sort((a, b) => b - a).forEach(k => places.push(byQ.get(k)));
        const asked = g.qs.slice(0, g.qi + 1).map(q => q.id);
        const extra = {}; g.ids.forEach(id => extra[id] = inG.includes(id) ? `Trụ tới câu ${g.qi + 1}` : `Rơi ở câu ${(g.outQ[id] ?? 0) + 1}`);
        return { places, note: inG.length === 1 ? 'Rung chuông vàng!' : `Hết ${g.qs.length} câu, ${inG.length} người cùng trụ!`, extra, asked };
      }
    }
    return null;
  },
  snap(g) {
    const q = g.qs[g.qi];
    const reveal = g.st === 'rv' || g.st === 'end';
    return { type: g.type, k: g.k, st: g.st, t: g.t, qi: g.qi, nq: g.qs.length, ids: g.ids, alive: g.alive, outQ: g.outQ,
      q: q.q, opts: q.opts, lv: q.lv, s: q.s, qid: q.id, qk: q.k, ch: q.ch || 0, moi: (META.rungchuong || {}).moi || '',
      a: reveal ? q.a : -1, w: reveal ? q.w : '',
      picked: Object.fromEntries(Object.keys(g.pick).map(id => [id, reveal ? g.pick[id] : 1])),
      ok: g.st === 'rv' ? g.ok : {}, saved: g.saved, fool: g.st === 'rv' ? g.fool : null };
  },

  view(ctx, first) {
    const { stage, hud, panel, me } = ctx;
    let snap = first;
    const root = new Group(); stage.layer.add(root);

    // cổng chuông: 2 cột gỗ đỏ, xà ngang, chuông vàng treo giữa
    const red = mat('#b8322a'), gold = mat('#e8b03a', 0.35), wood = mat('#8a5a33');
    for (const x of [-1.5, 1.5]) { const c = new Mesh(new CylinderGeometry(0.12, 0.14, 2.8, 10), red); c.position.set(x, 1.4, -1.6); root.add(c); }
    const beam = new Mesh(new BoxGeometry(3.6, 0.22, 0.26), red); beam.position.set(0, 2.85, -1.6); root.add(beam);
    const roof = new Mesh(new BoxGeometry(3.9, 0.12, 0.5), wood); roof.position.set(0, 3.0, -1.6); root.add(roof);
    const bellG = new Group(); bellG.position.set(0, 2.74, -1.6); root.add(bellG);
    const bell = new Mesh(new SphereGeometry(0.5, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), gold); bell.position.y = -0.55; bell.rotation.x = Math.PI; bellG.add(bell);
    const lip = new Mesh(new TorusGeometry(0.42, 0.06, 8, 20), gold); lip.rotation.x = Math.PI / 2; lip.position.y = -0.82; bellG.add(lip);
    const knob = new Mesh(new SphereGeometry(0.09, 10, 8), gold); knob.position.y = -0.02; bellG.add(knob);
    const clap = new Mesh(new SphereGeometry(0.09, 10, 8), mat('#a87a20')); clap.position.y = -0.85; bellG.add(clap);
    // SÂN KHẤU (12/12): sàn gỗ đỏ viền vàng, phông nền có biển tên, đèn lồng trên xà, trống hai bên, đầu cột rồng vàng
    const stg = new Mesh(new BoxGeometry(6.2, 0.12, 3.6), tm('#9a3a26')); stg.position.set(0, -0.05, -0.2); root.add(stg);
    const trim = new Mesh(new BoxGeometry(6.3, 0.05, 3.7), tm('#f2c14e')); trim.position.set(0, -0.1, -0.2); root.add(trim);
    const back = new Mesh(new BoxGeometry(4.6, 2.6, 0.08), tm('#7a1f16')); back.position.set(0, 1.35, -1.95); root.add(back);
    for (let i = 0; i < 7; i++) { const s = new Mesh(new BoxGeometry(0.05, 2.5, 0.02), tm('#8f2a1c')); s.position.set(-2.1 + i * 0.7, 1.35, -1.9); root.add(s); }
    const sign = new Mesh(new BoxGeometry(2.6, 0.42, 0.06), [tm('#7a1f16'), tm('#7a1f16'), tm('#7a1f16'), tm('#7a1f16'), new MeshBasicMaterial({ map: cvTex(768, 128, (x, w, h) => { x.fillStyle = '#b8322a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#f2c14e'; x.lineWidth = 10; x.strokeRect(8, 8, w - 16, h - 16); x.fillStyle = '#ffe9a0'; x.font = '900 64px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('RUNG CHUÔNG VÀNG', w / 2, h / 2 + 4); }) }), tm('#7a1f16')]);
    sign.position.set(0, 3.38, -1.6); root.add(sign);
    for (const x of [-1.5, 1.5]) { const cap = new Mesh(new SphereGeometry(0.17, 12, 10), gold); cap.position.set(x, 3.12, -1.6); root.add(cap); const ft = new Mesh(new CylinderGeometry(0.2, 0.24, 0.2, 10), gold); ft.position.set(x, 0.1, -1.6); root.add(ft); }
    const lamps = longDen(6, -1.35, -1.45, 1.35, -1.45, 2.7, 0.05); root.add(lamps);
    for (const sd of [-1, 1]) { const d = trongHoi(0.75); d.position.set(sd * 2.6, 0, -1.4); d.rotation.y = sd * 0.5; root.add(d); }
    const carpet = new Mesh(new BoxGeometry(1.0, 0.02, 2.4), tm('#c23a2c')); carpet.position.set(0, 0.012, 1.9); root.add(carpet);

    // chiếu cói + nhân vật ngồi thành hàng
    const chars = new Map();
    // 1 hàng cong (2 hàng thì hàng sau bị che, ảnh 6 người 12/12)
    const n = snap.ids.length, sp = Math.min(1.15, 4.4 / Math.max(1, n - 1));
    snap.ids.forEach((id, i) => {
      const p = ctx.player(id); if (!p) return;
      const off = i - (n - 1) / 2, x = off * sp, z = 0.5 + Math.pow(off / Math.max(1, (n - 1) / 2), 2) * -0.45;
      const mt = new Mesh(new BoxGeometry(0.85, 0.03, 0.62), [tm('#d9b56a'), tm('#d9b56a'), tm('#ffffff', chieuTex()), tm('#d9b56a'), tm('#d9b56a'), tm('#d9b56a')]); mt.position.set(x, 0.015, z); root.add(mt);
      const ch = makeToHe(p.color, p.name + (id === me.id ? ' (bạn)' : '')); ch.noAir = true; // ăn mừng nhún nhanh: không tự đổi dáng nhảy/rơi (G67)
      ch.root.position.set(x, 0, z); ch.root.scale.setScalar(0.85);
      ch.tag.visible = false; ch.nm = p.name + (id === me.id ? ' (bạn)' : ''); // tên + trạng thái gộp 1 thẻ dưới chân (khỏi đè)
      ch.home = new Vector3(x, 0, z); ch.i = i; ch.jump = 0; ch.mat = mt;
      const chip = document.createElement('div'); chip.className = 'dh-chip'; chip.hidden = true; stage.el.appendChild(chip); ch.chip = chip;
      root.add(ch.root); chars.set(id, ch);
    });
    const halfW = Math.max(2.1, (n - 1) * sp / 2 + 0.6), depth = 0.95;

    const iAmIn = snap.ids.includes(me.id);
    panel.innerHTML = `
      <div class="dh-top"><b id="rc-q"></b><span id="rc-st"></span></div>
      <div class="q-time" id="rc-time" hidden><i></i><b></b></div>
      <div class="rc-ques" id="rc-ques"></div>
      <div class="dh-opts">${[0, 1, 2, 3].map(i => `<button class="dh-opt" data-i="${i}"></button>`).join('')}</div>
      <div class="dh-msg" id="rc-msg"></div>`;
    const qEl = panel.querySelector('#rc-q'), stEl = panel.querySelector('#rc-st'), quesEl = panel.querySelector('#rc-ques'), msg = panel.querySelector('#rc-msg');
    const btns = [...panel.querySelectorAll('.dh-opt')];
    // đồng hồ đặt ngay trên câu hỏi (anh Long 12/12: đồng hồ ở đỉnh màn khó nhìn) — thanh rút dần + số giây
    const tEl = panel.querySelector('#rc-time'), tBar = tEl.querySelector('i'), tNum = tEl.querySelector('b');
    const showTime = (s) => { if (s.st !== 'q') { tEl.hidden = true; return; } const tot = s.s * 1000, left = Math.max(0, s.t);
      tEl.hidden = false; tBar.style.width = (100 * left / tot).toFixed(1) + '%'; tNum.textContent = Math.ceil(left / 1000) + 's'; tEl.classList.toggle('low', left < Math.min(4000, tot * 0.4)); };
    // màn 'bị lừa' phủ lên sân 3D, có nút lưu ảnh để đăng mạng
    const fool = document.createElement('div'); fool.className = 'rc-fool'; fool.hidden = true; stage.el.appendChild(fool);
    let foolKey = '', foolCv = null;
    const showFool = (s) => {
      const key = s.qi + ':' + (s.fool ? s.fool.ids.join(',') : '');
      if (!s.fool) { fool.hidden = true; foolKey = ''; return; }
      if (key === foolKey) return; foolKey = key;
      const people = s.fool.ids.map(id => { const p = ctx.player(id); return { name: p ? p.name : '?', hex: ctx.colorHex(p ? p.color : 0), pick: s.opts[s.picked[id]] || '?' }; });
      foolCv = foolCard({ n: s.fool.n, people, q: s.q, right: s.opts[s.a], w: s.w });
      fool.innerHTML = '';
      const img = document.createElement('img'); img.src = foolCv.toDataURL('image/jpeg', 0.85); img.alt = 'Bị lừa';
      const b = document.createElement('button'); b.className = 'btn rc-save'; b.textContent = 'Lưu ảnh khoe bạn bè';
      b.addEventListener('click', () => saveCard(foolCv, `bi-lua-cau-${s.qi + 1}.png`));
      fool.append(img, b); fool.hidden = false; ctx.sound.bad && ctx.sound.bad();
    };
    let myPick = { q: -1, a: -1 };
    btns.forEach(b => b.addEventListener('click', () => {
      if (!iAmIn || snap.st !== 'q' || myPick.q === snap.qi) return;
      myPick = { q: snap.qi, a: +b.dataset.i }; ctx.send({ q: snap.qi, a: myPick.a }); ctx.sound.tap(); render();
    }));

    const render = () => {
      const s = snap, amOut = iAmIn && !s.alive.includes(me.id);
      // tải lại trang giữa câu: lấy lựa chọn của mình từ phòng khi đã lật đáp án
      if (s.st === 'rv' && myPick.q !== s.qi && s.picked[me.id] != null) myPick = { q: s.qi, a: s.picked[me.id] };
      qEl.textContent = s.st === 'cd' ? 'Chuẩn bị…' : `Câu ${s.qi + 1}/${s.nq} · ${s.s <= 7 ? 'bấm nhanh!' : 'KHÓ, đọc kỹ'}`;
      stEl.textContent = `Còn ngồi: ${s.alive.length}/${s.ids.length}`;
      quesEl.textContent = s.st === 'cd' ? 'Câu hỏi sẽ hiện ở đây.' : s.q;
      btns.forEach((b, i) => {
        b.textContent = s.st === 'cd' ? '…' : s.opts[i];
        const mine = myPick.q === s.qi && myPick.a === i;
        b.classList.toggle('mine', mine);
        b.classList.toggle('right', s.a === i);
        b.classList.toggle('wrong', s.a >= 0 && mine && s.a !== i);
        b.disabled = !iAmIn || s.st !== 'q' || myPick.q === s.qi;
      });
      let m = '';
      if (!iAmIn) m = 'Bạn đang xem.';
      else if (s.st === 'q') m = myPick.q === s.qi ? 'Đã chọn, chờ mọi người…' : amOut ? 'Bạn đã rời chiếu, đoán cho vui nhé.' : 'Chọn 1 đáp án!';
      else if (s.st === 'rv') {
        const ok = myPick.q === s.qi && myPick.a === s.a;
        const head = s.saved ? 'Tất cả cùng sai, cả nhóm được cứu!' : amOut && s.outQ[me.id] !== s.qi ? (ok ? 'Đoán đúng (cho vui).' : 'Sai (cho vui).') : ok ? 'Chính xác! Ngồi lại nào.' : 'Sai mất rồi, mời rời chiếu!';
        m = head + (s.w ? ' ' + s.w : '');
      }
      msg.textContent = m; msg.className = 'dh-msg' + (s.st === 'rv' ? (myPick.q === s.qi && myPick.a === s.a ? ' ok' : ' bad') : '');
    };

    const v3 = new Vector3();
    let ring = 0, lastSt = '', seenQ = '';
    const frame = (dt, tt) => {
      lamps.userData.tick(tt);
      if (ring > 0) { ring -= dt; bellG.rotation.z = Math.sin(ring * 18) * 0.35 * Math.min(1, ring); } else bellG.rotation.z *= 0.9;
      for (const [id, ch] of chars) {
        const out = !snap.alive.includes(id);
        // bị loại: đứng dậy đi ra rìa sân (sau lưng hàng chiếu)
        // bị loại: đứng dậy lùi ra sau chiếu (vẫn trong khung hình)
        const tx = ch.home.x, tz = out ? ch.home.z - 1.0 : ch.home.z;
        ch.root.position.x += (tx - ch.root.position.x) * Math.min(1, dt * 2.5);
        ch.root.position.z += (tz - ch.root.position.z) * Math.min(1, dt * 2.5);
        if (ch.jump > 0) ch.jump -= dt;
        const sitY = out ? 0 : -0.18;
        ch.body.position.y += ((ch.jump > 0 ? Math.abs(Math.sin(ch.jump * 9)) * 0.25 : 0) + sitY - ch.body.position.y) * Math.min(1, dt * 10);
        ch.armL.rotation.z = ch.jump > 0 ? -2.5 : -0.25; ch.armR.rotation.z = ch.jump > 0 ? 2.5 : 0.25;
        ch.root.rotation.y = out ? Math.PI : Math.sin(tt * 0.5 + ch.i) * 0.1;
        let txt = '', cls = '';
        if (snap.st === 'q' && !out) { txt = snap.picked[id] != null ? 'đã chọn' : '…'; cls = snap.picked[id] != null ? 'pk' : ''; }
        else if (snap.st === 'rv' && snap.picked[id] != null && snap.ok[id] != null && (!out || snap.outQ[id] === snap.qi)) { txt = snap.ok[id] ? 'ĐÚNG' : 'SAI'; cls = snap.ok[id] ? 'ok' : 'bad'; }
        else if (out && snap.outQ[id] !== snap.qi) { txt = 'bị loại'; cls = 'out'; }
        // người đã ra khỏi chiếu từ câu trước: không hiện thẻ (đứng sau, thẻ sẽ đè hàng đang ngồi); đếm 'Còn ngồi' ở bảng dưới
        if (out && snap.outQ[id] !== snap.qi) { ch.chip.hidden = true; continue; }
        txt = ch.nm + (txt ? '\n' + txt : '');
        if (ch.chip.textContent !== txt) ch.chip.textContent = txt; ch.chip.className = 'dh-chip dh-foot ' + cls; ch.chip.hidden = false;
        v3.set(ch.root.position.x, -0.05, ch.root.position.z + 0.3).project(stage.cam);
        ch.chip.style.transform = `translate(${(v3.x + 1) / 2 * stage.el.clientWidth}px, ${(1 - v3.y) / 2 * stage.el.clientHeight}px) translate(-50%, ${n > 3 && ch.i % 2 ? 36 : 0}px)`;
      }
    };
    stage.frameFns.add(frame);
    stage.onResize = () => stage.fit(new Vector3(0, 1.2, 0.2 + depth / 2 - 0.4), halfW + 0.4, 1.9 + depth * 0.2, 0.42, 0);
    stage.onResize();

    return {
      update(s) {
        const prevQ = snap.qi;
        snap = s;
        if (s.st === 'q' && s.qid && s.qid !== seenQ) { seenQ = s.qid; markSeen(s.qid); } // nhớ câu đã gặp trên máy này (chống lặp ván sau)
        showFool(s);
        hud.timer(null); showTime(s);
        hud.count(s.st === 'cd' ? s.t : null);
        // mặt: đang đố thì ngồi thường (người bị loại vẫn mếu), lộ đáp án thì đúng cười toe, sai mếu
        if (s.st === 'q' && lastSt !== 'q') for (const [id, ch] of chars) ch.face(s.alive.includes(id) ? 'thuong' : 'buon');
        if (s.st === 'rv' && lastSt !== 'rv') {
          for (const [id, ch] of chars) {
            if (s.picked[id] == null && s.alive.includes(id)) continue;
            if (s.ok[id]) ch.face('vui'); else if (s.ok[id] === false || (!s.alive.includes(id) && s.outQ[id] === s.qi)) ch.face(s.saved ? 'ngac' : 'buon');
          }
          for (const [id, ch] of chars) if (s.ok[id] && s.alive.includes(id)) ch.jump = 1.0;
          const ok = myPick.q === s.qi && myPick.a === s.a;
          if (ok) ctx.sound.win(); else if (iAmIn && s.picked[me.id] != null) ctx.sound.bad();
          if (s.saved) hud.banner('Cả nhóm cùng sai, được cứu!');
        }
        if (s.st === 'end' && lastSt !== 'end' && s.alive.length === 1) {
          const wc = chars.get(s.alive[0]); if (wc) { wc.face('vui'); wc.jump = 2.5; confetti(stage, new Vector3(wc.root.position.x, 2.2, wc.root.position.z), 80, 1); stage.focus(wc.root.getWorldPosition(new Vector3()).setY(1.0), 2.0, 0.55); }
          ring = 3; const w = ctx.player(s.alive[0]); hud.banner(`${w ? w.name : ''} rung chuông vàng!`); ctx.sound.win(); }
        if (s.st === 'q' && (lastSt !== 'q' || prevQ !== s.qi)) ctx.sound.count(1);
        lastSt = s.st;
        render();
      },
      dispose() { stage.frameFns.delete(frame); stage.layer.remove(root); for (const c of chars.values()) c.chip.remove(); fool.remove(); stage.onResize = null; },
    };
  },
};
