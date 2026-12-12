// ĐUỔI HÌNH BẮT CHỮ (anh Long chốt 12/12, FR-021A): AI ĐOÁN ĐÚNG NHANH NHẤT ĐƯỢC ĐIỂM, không loại ai.
// - Câu đố hiện trên BẢNG ĐEN lớp học dựng trên bãi cát; mỗi câu 2 ẢNH THẬT ghép lại thành một từ.
// - Mỗi người chọn 1 lần trong 4 đáp án, 20 giây mỗi câu. Đúng thứ 1 được 5 điểm, thứ 2 được 3, thứ 3 trở đi 2; sai 0.
// - 8 câu, tổng điểm cao nhất thắng (bằng điểm thì đồng hạng). Kiểu loại trừ nằm ở trò Rung chuông vàng.
import { Group, Mesh, BoxGeometry, PlaneGeometry, MeshBasicMaterial, CanvasTexture, SRGBColorSpace, Vector3, CylinderGeometry } from '../../vendor/three.min.js';
import { makeToHe, mat, confetti } from '../scene.js';
import { PUZ } from './duoi-hinh-data.js';
import { BANK, META, byFresh, shuffle as mix, markSeen } from '../bo-cau.js';

const CD = 8000, T_Q = 20000, T_RV = 4500, NQ = 8; // anh Long 12/12: mỗi ván 8 câu
// chọn câu: chưa ai trong phòng gặp ra trước (hết thì câu gặp lâu nhất), dễ trước khó sau, đảo thứ tự đáp án
export function pickPuzzles(bank, maps = []) {
  if (!bank || !bank.length) bank = PUZ.map(([a, img, o], i) => ({ id: 'dhx-' + i, lv: 'de', a, img, o }));
  const fresh = byFresh(bank, q => q.id, maps).slice(0, NQ);
  const rank = { de: 0, vua: 1, kho: 2 };
  fresh.sort((x, y) => (rank[x.lv] || 0) - (rank[y.lv] || 0));
  return fresh.map(q => { const opts = mix([q.a, ...q.o.slice(0, 3)]); return { id: q.id, imgs: q.img, opts, a: opts.indexOf(q.a) }; });
}
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const IMG = (k) => `assets/anh-do/${k}.jpg`;

export default {
  id: 'duoihinh', name: 'Đuổi hình bắt chữ', sub: 'Nhìn ảnh đoán chữ · nhanh tay', minP: 2,
  hint: 'Hai ảnh trên bảng ghép lại thành một từ. Ai chọn đúng nhanh nhất được nhiều điểm nhất.',
  guide: [
    'Trên bảng có 2 ẢNH. Ghép tên 2 thứ đó lại thành một từ. Ví dụ ảnh con cá + ảnh con voi = CÁ VOI.',
    'Chọn 1 trong 4 đáp án, có 20 giây. Chọn rồi không đổi được, nên nhìn kỹ rồi hãy bấm.',
    'Đúng NHANH NHẤT được 5 điểm, đúng thứ hai 3 điểm, đúng sau đó 2 điểm. Sai không mất gì.',
    'Hết 8 câu, ai nhiều điểm nhất thắng.',
  ],
  init(players, opt, room, ctx) {
    const ids = players.map(p => p.id);
    const qs = pickPuzzles(BANK.duoihinh, (ctx && ctx.seen) || []);
    return { type: 'duoihinh', k: Math.random().toString(36).slice(2, 7), st: 'cd', t: CD, qi: 0, qs, ids,
      sc: {}, pick: {}, ok: {}, gain: {}, nRight: 0, endT: 0 };
  },
  input(g, id, d) {
    if (g.st !== 'q' || !g.ids.includes(id) || d.q !== g.qi || typeof d.a !== 'number' || g.pick[id]) return;
    if (d.a < 0 || d.a > 3) return;
    g.pick[id] = { a: d.a, left: g.t };
    // chấm ngay theo thứ tự bấm: ai đúng trước được nhiều hơn
    if (d.a === g.qs[g.qi].a) { const pts = [5, 3][g.nRight] || 2; g.nRight++; g.gain[id] = pts; g.sc[id] = (g.sc[id] || 0) + pts; }
  },
  tick(g, dt, alive) {
    g.t -= dt;
    if (g.st === 'cd') { if (g.t <= 0) { g.st = 'q'; g.t = T_Q; } return null; }
    if (g.st === 'q') {
      const live = g.ids.filter(alive);
      const done = live.length > 0 && live.every(id => g.pick[id]);
      if (g.t <= 0 || done) {
        const q = g.qs[g.qi];
        g.ok = {}; g.ids.forEach(id => g.ok[id] = !!g.pick[id] && g.pick[id].a === q.a);
        g.st = 'rv'; g.t = T_RV;
      }
      return null;
    }
    if (g.st === 'rv') {
      if (g.t <= 0) {
        if (g.qi >= g.qs.length - 1) { g.st = 'end'; g.endT = 1500; }
        else { g.qi++; g.pick = {}; g.ok = {}; g.gain = {}; g.nRight = 0; g.st = 'q'; g.t = T_Q; }
      }
      return null;
    }
    if (g.st === 'end') {
      g.endT -= dt;
      if (g.endT <= 0) {
        const sc = (id) => g.sc[id] || 0;
        const groupBy = (arr, key) => { const out = []; for (const id of arr) { const l = out[out.length - 1]; if (l && key(l[0]) === key(id)) l.push(id); else out.push([id]); } return out; };
        const places = groupBy([...g.ids].sort((a, b) => sc(b) - sc(a)), sc);
        const extra = {}; g.ids.forEach(id => extra[id] = `Được ${sc(id)} điểm đoán chữ`);
        return { places, note: `Hết ${g.qs.length} câu!`, extra, asked: g.qs.map(q => q.id) };
      }
    }
    return null;
  },
  snap(g) {
    const q = g.qs[g.qi];
    return { type: g.type, k: g.k, st: g.st, t: g.t, qi: g.qi, nq: g.qs.length, ids: g.ids,
      // đang hỏi thì giấu điểm vừa cộng (lộ ai đúng); lật mới hiện
      gain: g.st === 'q' ? {} : g.gain, sc: g.st === 'q' ? Object.fromEntries(g.ids.map(id => [id, (g.sc[id] || 0) - (g.gain[id] || 0)])) : g.sc,
      imgs: q.imgs, opts: q.opts, qid: q.id, moi: (META.duoihinh || {}).moi || '',
      // đáp án chỉ gửi khi lật (chống xem trộm)
      a: g.st === 'rv' || g.st === 'end' ? q.a : -1,
      picked: Object.fromEntries(Object.keys(g.pick).map(id => [id, g.st === 'q' ? 1 : g.pick[id].a])),
      ok: g.st === 'rv' ? g.ok : {} };
  },

  view(ctx, first) {
    const { stage, hud, panel, me } = ctx;
    let snap = first;
    const root = new Group(); stage.layer.add(root);

    // bảng đen lớp học trên giá gỗ
    const BW = 4.6, BH = 2.75, BY = 2.35;
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 612;
    const c2 = cv.getContext('2d');
    const tex = new CanvasTexture(cv); tex.colorSpace = SRGBColorSpace;
    const board = new Mesh(new PlaneGeometry(BW, BH), new MeshBasicMaterial({ map: tex })); board.position.set(0, BY, -0.6); root.add(board);
    const wood = mat('#8a5a33');
    const bar = (w, h, x, y) => { const m = new Mesh(new BoxGeometry(w, h, 0.14), wood); m.position.set(x, y, -0.62); root.add(m); };
    bar(BW + 0.3, 0.16, 0, BY + BH / 2 + 0.06); bar(BW + 0.3, 0.16, 0, BY - BH / 2 - 0.06);
    bar(0.16, BH + 0.3, -BW / 2 - 0.08, BY); bar(0.16, BH + 0.3, BW / 2 + 0.08, BY);
    const tray = new Mesh(new BoxGeometry(BW * 0.8, 0.06, 0.25), wood); tray.position.set(0, BY - BH / 2 - 0.12, -0.5); root.add(tray);
    for (const x of [-BW / 2 + 0.2, BW / 2 - 0.2]) { const leg = new Mesh(new CylinderGeometry(0.07, 0.09, BY - BH / 2 + 0.1, 8), wood); leg.position.set(x, (BY - BH / 2) / 2, -0.66); root.add(leg); }
    const chalk = new Mesh(new BoxGeometry(0.2, 0.05, 0.05), mat('#ffffff')); chalk.position.set(1.2, BY - BH / 2 - 0.07, -0.45); root.add(chalk);

    // ảnh: tải 1 lần, vẽ lên bảng khi đủ
    const cache = {};
    const img = (k) => { if (!cache[k]) { const im = new Image(); im.onload = () => draw(); im.src = IMG(k); cache[k] = im; } return cache[k]; };
    const chalkFont = (px, w = 700) => `${w} ${px}px "Segoe Print", "Comic Sans MS", system-ui, sans-serif`;
    let drawnKey = '';
    const draw = () => {
      const W = cv.width, Hh = cv.height;
      const g = c2.createLinearGradient(0, 0, W, Hh); g.addColorStop(0, '#2f5d46'); g.addColorStop(1, '#264d3a');
      c2.fillStyle = g; c2.fillRect(0, 0, W, Hh);
      // vệt phấn cũ cho ra bảng thật
      c2.globalAlpha = 0.06; c2.fillStyle = '#fff'; for (let i = 0; i < 18; i++) c2.fillRect((i * 137) % W, (i * 89) % Hh, 140, 8); c2.globalAlpha = 1;
      c2.fillStyle = '#f4f1e6'; c2.textAlign = 'left'; c2.font = chalkFont(34);
      c2.fillText(`Câu ${snap.qi + 1}/${snap.nq}`, 28, 50);
      if (snap.st === 'cd') { // chưa bắt đầu: chưa lộ ảnh câu 1 (ai cũng xuất phát cùng lúc)
        c2.textAlign = 'center'; c2.font = chalkFont(64, 900); c2.fillText('Sắp bắt đầu!', W / 2, Hh / 2 - 10);
        if (snap.moi) { c2.font = chalkFont(34); c2.fillStyle = '#ffe58a'; c2.fillText(snap.moi, W / 2, Hh / 2 + 60); }
        tex.needsUpdate = true; return;
      }
      const S = 330, y = 92, gap = 120, x1 = (W - S * 2 - gap) / 2, x2 = x1 + S + gap;
      for (const [x, k] of [[x1, snap.imgs[0]], [x2, snap.imgs[1]]]) {
        const im = img(k);
        c2.fillStyle = '#fff'; c2.fillRect(x - 10, y - 10, S + 20, S + 20); // khung ảnh dán như ảnh polaroid
        if (im.complete && im.naturalWidth) c2.drawImage(im, x, y, S, S); else { c2.fillStyle = '#ddd'; c2.fillRect(x, y, S, S); }
      }
      c2.fillStyle = '#f4f1e6'; c2.textAlign = 'center'; c2.font = chalkFont(110, 900); c2.fillText('+', W / 2, y + S / 2 + 38);
      // dòng dưới: ô chữ trống theo số chữ cái, lật thì viết đáp án bằng phấn
      const ans = snap.a >= 0 ? snap.opts[snap.a] : null;
      c2.font = chalkFont(54, 800);
      if (ans) { c2.fillStyle = '#ffe58a'; c2.fillText(ans, W / 2, Hh - 40); }
      else {
        const lens = snap.opts.map(o => o.length); // không lộ đáp án: chỉ gạch chân
        c2.fillStyle = 'rgba(244,241,230,.75)'; c2.fillText('?  ?  ?', W / 2, Hh - 40); void lens;
      }
      tex.needsUpdate = true;
    };

    // người chơi đứng hàng trước bảng như sân khấu Rung chuông vàng
    const chars = new Map();
    const n = snap.ids.length;
    snap.ids.forEach((id, i) => {
      const p = ctx.player(id); if (!p) return;
      const ch = makeToHe(p.color, p.name + (id === me.id ? ' (bạn)' : ''));
      const x = (i - (n - 1) / 2) * Math.min(0.85, 4.4 / Math.max(1, n - 1 || 1));
      ch.root.position.set(x, 0, 0.9 + (i % 2) * 0.25); ch.root.scale.setScalar(0.9);
      // nhãn 3D trên đầu sẽ che ảnh trên bảng → ẩn; tên + trạng thái hiện thành thẻ dưới chân (bãi cát trống)
      ch.tag.visible = false; ch.nm = p.name + (id === me.id ? ' (bạn)' : '');
      const chip = document.createElement('div'); chip.className = 'dh-chip'; chip.hidden = true; stage.el.appendChild(chip);
      ch.chip = chip; ch.jump = 0; ch.i = i;
      root.add(ch.root); chars.set(id, ch);
    });

    const iAmIn = snap.ids.includes(me.id);
    panel.innerHTML = `
      <div class="dh-top"><b id="dh-q"></b><span id="dh-st"></span></div>
      <div class="dh-opts" id="dh-opts">${[0, 1, 2, 3].map(i => `<button class="dh-opt" data-i="${i}"></button>`).join('')}</div>
      <div class="dh-msg" id="dh-msg"></div>`;
    const qEl = panel.querySelector('#dh-q'), stEl = panel.querySelector('#dh-st'), msg = panel.querySelector('#dh-msg');
    const btns = [...panel.querySelectorAll('.dh-opt')];
    let myPick = { q: -1, a: -1 };
    btns.forEach(b => b.addEventListener('click', () => {
      if (!iAmIn || snap.st !== 'q' || myPick.q === snap.qi) return;
      myPick = { q: snap.qi, a: +b.dataset.i }; ctx.send({ q: snap.qi, a: myPick.a }); ctx.sound.tap(); render();
    }));

    const v3 = new Vector3();
    let lastQ = -1, lastSt = '', seenQ = '';
    const render = () => {
      const s = snap;
      qEl.textContent = s.st === 'cd' ? 'Chuẩn bị…' : `Câu ${s.qi + 1}/${s.nq}`;
      stEl.textContent = iAmIn ? `Điểm của bạn: ${s.sc[me.id] || 0}` : '';
      btns.forEach((b, i) => {
        b.textContent = s.st === 'cd' ? '…' : s.opts[i];
        const mineHere = myPick.q === s.qi && myPick.a === i;
        b.classList.toggle('mine', mineHere);
        b.classList.toggle('right', s.a === i);
        b.classList.toggle('wrong', s.a >= 0 && mineHere && s.a !== i);
        b.disabled = !iAmIn || s.st !== 'q' || myPick.q === s.qi;
      });
      let m = '';
      if (!iAmIn) m = 'Bạn đang xem.';
      else if (s.st === 'q') m = myPick.q === s.qi ? 'Đã chọn, chờ mọi người…' : 'Đúng nhanh nhất được 5 điểm!';
      else if (s.st === 'rv') {
        const ok = myPick.q === s.qi && myPick.a === s.a;
        const gn = s.gain[me.id] || 0;
        m = ok ? (gn >= 5 ? `Nhanh nhất! +${gn} điểm` : `Đúng rồi! +${gn} điểm`) : myPick.q === s.qi ? 'Sai mất rồi, câu sau gỡ nhé!' : 'Hết giờ, chưa kịp chọn.';
      }
      msg.textContent = m; msg.className = 'dh-msg' + (s.st === 'rv' ? (myPick.q === s.qi && myPick.a === s.a ? ' ok' : ' bad') : '');
    };

    const frame = (dt, tt) => {
      for (const [id, ch] of chars) {
        // đúng ở lượt lật: nhảy mừng; sai: cúi đầu
        const sit = snap.st === 'rv' && snap.ok[id] === false && snap.picked[id] != null ? -0.12 : 0;
        if (ch.jump > 0) ch.jump -= dt;
        ch.body.position.y += ((ch.jump > 0 ? Math.abs(Math.sin(ch.jump * 9)) * 0.25 : 0) + sit - ch.body.position.y) * Math.min(1, dt * 12);
        ch.armL.rotation.z = ch.jump > 0 ? -2.5 : -0.25; ch.armR.rotation.z = ch.jump > 0 ? 2.5 : 0.25;
        ch.root.rotation.y = Math.sin(tt * 0.6 + ch.root.position.x) * 0.15;
        // thẻ trạng thái trên đầu
        let txt = '', cls = '';
        if (snap.st === 'q') { if (snap.picked[id]) { txt = '✓ đã chọn'; cls = 'pk'; } else { txt = '…'; } }
        else if (snap.st === 'rv' && snap.picked[id] != null) { txt = snap.ok[id] ? `+${snap.gain[id] || 0}` : 'SAI'; cls = snap.ok[id] ? 'ok' : 'bad'; }
        else if (snap.st === 'cd' || snap.st === 'end') { txt = `${snap.sc[id] || 0} đ`; cls = 'out'; }
        txt = ch.nm + (txt ? '\n' + txt : '');
        ch.chip.hidden = false; {
          if (ch.chip.textContent !== txt) ch.chip.textContent = txt; ch.chip.className = 'dh-chip dh-foot ' + cls;
          v3.set(ch.root.position.x, -0.05, ch.root.position.z).project(stage.cam);
          const w = stage.el.clientWidth, h = stage.el.clientHeight;
          ch.chip.style.transform = `translate(${(v3.x + 1) / 2 * w}px, ${(1 - v3.y) / 2 * h}px) translate(-50%, ${n > 3 && ch.i % 2 ? 38 : 0}px)`; // đông người: thẻ so le 2 hàng khỏi đè
        }
      }
      stage.fit(new Vector3(0, 1.75, 0), BW / 2 + 0.35, 1.85, 0.12, 0);
    };
    stage.frameFns.add(frame);

    return {
      update(s) {
        snap = s;
        if (s.st === 'q' && s.qid && s.qid !== seenQ) { seenQ = s.qid; markSeen(s.qid); } // chống lặp ván sau
        hud.timer(s.st === 'q' ? Math.max(0, s.t) : null);
        hud.count(s.st === 'cd' ? s.t : null);
        const key = s.qi + s.st + s.a;
        if (key !== drawnKey) { drawnKey = key; draw(); }
        if (s.st === 'rv' && lastSt !== 'rv') {
          for (const [id, ch] of chars) if (s.ok[id]) ch.jump = 1.2;
          for (const [id, ch] of chars) ch.face(s.ok[id] ? 'vui' : s.picked[id] != null ? 'buon' : 'ngac');
          const ok = myPick.q === s.qi && myPick.a === s.a;
          if (ok) ctx.sound.win(); else if (iAmIn && s.picked[me.id] != null) ctx.sound.bad();
        }
        if (s.qi !== lastQ && s.st === 'q') { lastQ = s.qi; ctx.sound.count(1); for (const ch of chars.values()) ch.face('thuong'); }
        lastSt = s.st;
        render();
      },
      dispose() { stage.frameFns.delete(frame); stage.layer.remove(root); for (const c of chars.values()) c.chip.remove(); tex.dispose(); },
    };
  },
};
