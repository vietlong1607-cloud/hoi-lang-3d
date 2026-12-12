// ĐUỔI HÌNH BẮT CHỮ — bản ĐIỀN CHỮ (anh Long 12/12 tối: "phải là điền chữ, 1 bức ảnh rồi điền chữ").
// - Mỗi câu là 1 BỨC TRANH vẽ cả câu thành ngữ (vd. chó gặm đá + gà mổ sỏi = CHÓ ĂN ĐÁ GÀ ĂN SỎI).
//   Tranh tự vẽ bằng máy vẽ FLUX trên máy nhà (assets/anh-do/tn, nguồn ở assets/anh-do/NGUON.md), không lấy ảnh mạng.
// - Dưới tranh là các Ô CHỮ (chữ in không dấu, chia theo từng tiếng) và một rổ chữ cái xáo trộn: bấm chữ để điền,
//   bấm ô đã điền để trả chữ về. Điền đủ ô là tự nộp; sai thì ô rung đỏ, sửa tiếp đến hết giờ.
// - Ai giải đúng trước được nhiều điểm: thứ 1: 5, thứ 2: 4, thứ 3: 3, sau đó 2. Hết 17 giây đầu máy gợi ý chữ đầu
//   mỗi tiếng, còn 15 giây gợi ý thêm chữ cuối. Ván 8 câu (anh chốt 12/12), điểm cao nhất thắng.
import { Group, Mesh, BoxGeometry, PlaneGeometry, MeshBasicMaterial, CanvasTexture, SRGBColorSpace, Vector3, CylinderGeometry } from '../../vendor/three.min.js';
import { makeToHe, mat } from '../scene.js?v=351c70cb';
import { BANK, META, byFresh, markSeen } from '../bo-cau.js?v=351c70cb';

const CD = 8000, T_Q = 45000, H1 = 28000, H2 = 15000, T_RV = 6000, NQ = 8, MAXL = 17, COLS = 7;
const IMG = (k) => `assets/anh-do/tn/${k}.jpg`;
// chữ in không dấu: Ă/Â → A, Đ → D …
export const plain = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toUpperCase();
const words = (a) => plain(a).split(/\s+/).filter(Boolean);
const NOISE = 'AAAAOOOEEIIUUNNNHHHTTTCCGGMMLLRSSDDBVKYPQX';
const rnd = (n) => Math.floor(Math.random() * n);
const mix = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// rổ chữ: đủ chữ của đáp án + chữ nhiễu cho tròn hàng 7 (ít nhất 4 chữ nhiễu)
export function makeBank(ans) {
  const L = words(ans).join('').split('');
  const tot = Math.ceil((L.length + 4) / COLS) * COLS;
  const extra = []; while (L.length + extra.length < tot) extra.push(NOISE[rnd(NOISE.length)]);
  return mix([...L, ...extra]);
}
// dự phòng khi không tải được kho câu (mạng chập): vài câu cố định
const FALLBACK = [['CHÓ ĂN ĐÁ GÀ ĂN SỎI', 'cho-an-da'], ['ẾCH NGỒI ĐÁY GIẾNG', 'ech-day-gieng'], ['CÁ LỚN NUỐT CÁ BÉ', 'ca-lon-nuot-ca-be'], ['GÀ TRỐNG NUÔI CON', 'ga-trong-nuoi-con'],
  ['VỊT NGHE SẤM', 'vit-nghe-sam'], ['THẢ HỔ VỀ RỪNG', 'tha-ho-ve-rung'], ['NƯỚC CHẢY ĐÁ MÒN', 'nuoc-chay-da-mon'], ['ĐẦU VOI ĐUÔI CHUỘT', 'dau-voi-duoi-chuot']]
  .map(([a, img], i) => ({ id: 'tnx-' + i, lv: 'de', a, img, w: '' }));
export function pickPuzzles(bank, maps = []) {
  if (!bank || !bank.length) bank = FALLBACK;
  const ok = (bank || []).filter(q => q && q.a && q.img && words(q.a).join('').length <= MAXL);
  const fresh = byFresh(ok, q => q.id, maps).slice(0, NQ);
  const rank = { de: 0, vua: 1, kho: 2 };
  fresh.sort((x, y) => (rank[x.lv] || 0) - (rank[y.lv] || 0));
  return fresh.map(q => ({ id: q.id, a: q.a, img: q.img, w: q.w || '', bank: makeBank(q.a), ws: words(q.a).map(x => x.length), key: words(q.a).join('') }));
}
// vị trí gợi ý: mức 1 chữ đầu mỗi tiếng, mức 2 thêm chữ cuối mỗi tiếng (tiếng 1 chữ thì thôi)
function hintPos(ws, lvl) {
  const out = []; let o = 0;
  for (const n of ws) { if (lvl >= 1) out.push(o); if (lvl >= 2 && n > 2) out.push(o + n - 1); o += n; }
  return out;
}

export default {
  id: 'duoihinh', name: 'Đuổi hình bắt chữ', sub: 'Nhìn tranh điền chữ · nhanh tay', minP: 2,
  hint: 'Nhìn tranh, đoán câu thành ngữ rồi bấm chữ cái điền vào ô. Ai điền đúng nhanh nhất được nhiều điểm nhất.',
  guide: [
    'Bức tranh vẽ cả một câu thành ngữ, tục ngữ. Ví dụ chó gặm đá, gà mổ sỏi = CHÓ ĂN ĐÁ GÀ ĂN SỎI.',
    'Bấm chữ cái ở rổ để điền vào ô (chữ không dấu). Bấm ô đã điền để trả chữ về. Điền đủ là tự nộp.',
    'Sai thì ô rung đỏ, cứ sửa tiếp đến hết giờ. Lâu quá máy sẽ gợi ý chữ đầu mỗi tiếng.',
    'Đúng thứ nhất 5 điểm, thứ hai 4, thứ ba 3, sau đó 2. Hết 8 câu ai nhiều điểm nhất thắng.',
  ],
  init(players, opt, room, ctx) {
    const ids = players.map(p => p.id);
    const qs = pickPuzzles(BANK.duoihinh, (ctx && ctx.seen) || []);
    return { type: 'duoihinh', k: Math.random().toString(36).slice(2, 7), st: 'cd', t: CD, qi: 0, qs, ids,
      sc: {}, gain: {}, solved: {}, miss: {}, nRight: 0, hl: 0, endT: 0 };
  },
  input(g, id, d) {
    if (g.st !== 'q' || !g.ids.includes(id) || d.q !== g.qi || typeof d.s !== 'string' || g.solved[id]) return;
    const q = g.qs[g.qi];
    if (d.s.toUpperCase() === q.key) {
      g.nRight++; const pts = [5, 4, 3][g.nRight - 1] || 2;
      g.solved[id] = g.nRight; g.gain[id] = pts; g.sc[id] = (g.sc[id] || 0) + pts;
    } else g.miss[id] = (g.miss[id] || 0) + 1;
  },
  tick(g, dt, alive) {
    g.t -= dt;
    if (g.st === 'cd') { if (g.t <= 0) { g.st = 'q'; g.t = T_Q; } return null; }
    if (g.st === 'q') {
      g.hl = g.t <= H2 ? 2 : g.t <= H1 ? 1 : 0;
      const live = g.ids.filter(alive);
      if (g.t <= 0 || (live.length > 0 && live.every(id => g.solved[id]))) { g.st = 'rv'; g.t = T_RV; }
      return null;
    }
    if (g.st === 'rv') {
      if (g.t <= 0) {
        if (g.qi >= g.qs.length - 1) { g.st = 'end'; g.endT = 1500; }
        else { g.qi++; g.solved = {}; g.miss = {}; g.gain = {}; g.nRight = 0; g.hl = 0; g.st = 'q'; g.t = T_Q; }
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
    const q = g.qs[g.qi] || {};
    const open = g.st === 'rv' || g.st === 'end';
    const hp = hintPos(q.ws || [], g.hl);
    return { type: g.type, k: g.k, st: g.st, t: g.t, qi: g.qi, nq: g.qs.length, ids: g.ids,
      // đang đố thì giấu điểm vừa cộng; lật mới hiện
      gain: g.st === 'q' ? {} : g.gain, sc: g.st === 'q' ? Object.fromEntries(g.ids.map(id => [id, (g.sc[id] || 0) - (g.gain[id] || 0)])) : g.sc,
      img: q.img, bank: q.bank, ws: q.ws, qid: q.id, moi: (META.duoihinh || {}).moi || '',
      solved: g.solved, miss: g.miss, hl: g.hl,
      hint: hp.map(i => [i, q.key[i]]), // chỉ lộ đúng các chữ gợi ý
      a: open ? q.a : '', key: open ? q.key : '', w: open ? q.w : '' };
  },

  view(ctx, first) {
    const { stage, hud, panel, me } = ctx;
    let snap = first;
    const root = new Group(); stage.layer.add(root);

    // bảng gỗ treo tranh trên giá (tranh chiếm gần trọn bảng)
    const BW = 4.6, BH = 2.7, BY = 2.85; // bảng cao hơn đầu người chơi: tranh không bị ai che
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 600;
    const c2 = cv.getContext('2d');
    const tex = new CanvasTexture(cv); tex.colorSpace = SRGBColorSpace;
    const board = new Mesh(new PlaneGeometry(BW, BH), new MeshBasicMaterial({ map: tex })); board.position.set(0, BY, -0.6); root.add(board);
    const wood = mat('#8a5a33');
    const bar = (w, h, x, y) => { const m = new Mesh(new BoxGeometry(w, h, 0.14), wood); m.position.set(x, y, -0.62); root.add(m); };
    bar(BW + 0.3, 0.16, 0, BY + BH / 2 + 0.06); bar(BW + 0.3, 0.16, 0, BY - BH / 2 - 0.06);
    bar(0.16, BH + 0.3, -BW / 2 - 0.08, BY); bar(0.16, BH + 0.3, BW / 2 + 0.08, BY);
    for (const x of [-BW / 2 + 0.2, BW / 2 - 0.2]) { const leg = new Mesh(new CylinderGeometry(0.07, 0.09, BY - BH / 2 + 0.1, 8), wood); leg.position.set(x, (BY - BH / 2) / 2, -0.66); root.add(leg); }

    const cache = {};
    const img = (k) => { if (!cache[k]) { const im = new Image(); im.onload = () => draw(); im.src = IMG(k); cache[k] = im; } return cache[k]; };
    const F = (px, w = 900) => `${w} ${px}px "Be Vietnam Pro", system-ui, sans-serif`;
    const draw = () => {
      const W = cv.width, Hh = cv.height, s = snap;
      c2.fillStyle = '#fff7e2'; c2.fillRect(0, 0, W, Hh);
      if (s.st === 'cd') {
        c2.fillStyle = '#3a2618'; c2.textAlign = 'center'; c2.font = F(76); c2.fillText('Sắp bắt đầu!', W / 2, Hh / 2 - 10);
        c2.font = F(38, 700); c2.fillStyle = '#b8322a'; c2.fillText('Nhìn tranh, đoán câu thành ngữ', W / 2, Hh / 2 + 56);
        tex.needsUpdate = true; return;
      }
      // tranh lấp đầy bảng (giữ tỉ lệ, cắt mép nếu lệch)
      const im = img(s.img);
      if (im.complete && im.naturalWidth) {
        const r = Math.max(W / im.naturalWidth, Hh / im.naturalHeight), dw = im.naturalWidth * r, dh = im.naturalHeight * r;
        c2.drawImage(im, (W - dw) / 2, (Hh - dh) / 2, dw, dh);
      } else { c2.fillStyle = '#eadfc9'; c2.fillRect(0, 0, W, Hh); }
      // số câu ở góc
      c2.fillStyle = 'rgba(58,38,24,.78)'; c2.beginPath(); c2.roundRect(18, 16, 190, 56, 28); c2.fill();
      c2.fillStyle = '#fff'; c2.textAlign = 'center'; c2.font = F(36); c2.fillText(`Câu ${s.qi + 1}/${s.nq}`, 113, 57);
      // lật: dải đáp án có dấu dưới chân tranh
      if (s.a) {
        c2.fillStyle = 'rgba(184,50,42,.92)'; c2.fillRect(0, Hh - 118, W, 118);
        c2.fillStyle = '#fff'; let px = 70; c2.font = F(px);
        while (c2.measureText(s.a).width > W - 60 && px > 36) { px -= 4; c2.font = F(px); }
        c2.fillText(s.a, W / 2, Hh - 36);
      }
      tex.needsUpdate = true;
    };

    // người chơi đứng hàng trước bảng
    const chars = new Map();
    const n = snap.ids.length;
    snap.ids.forEach((id, i) => {
      const p = ctx.player(id); if (!p) return;
      const ch = makeToHe(p.color, p.name + (id === me.id ? ' (bạn)' : '')); ch.noAir = true; // ăn mừng nhún nhanh: không tự đổi dáng nhảy/rơi (G67)
      const x = (i - (n - 1) / 2) * Math.min(0.85, 4.4 / Math.max(1, n - 1 || 1));
      ch.root.position.set(x, 0, 0.9 + (i % 2) * 0.25); ch.root.scale.setScalar(0.72);
      ch.tag.visible = false; ch.nm = id === me.id ? 'Bạn' : p.name;
      const chip = document.createElement('div'); chip.className = 'dh-chip'; chip.hidden = true; stage.el.appendChild(chip);
      ch.chip = chip; ch.jump = 0; ch.i = i;
      root.add(ch.root); chars.set(id, ch);
    });

    const iAmIn = snap.ids.includes(me.id);
    panel.innerHTML = `
      <div class="dh-top"><b id="dh-q"></b><span id="dh-st"></span></div>
      <div class="q-time" id="dh-time" hidden><i></i><b></b></div>
      <div class="dc-ans" id="dc-ans"></div>
      <div class="dc-bank" id="dc-bank"></div>
      <div class="dh-msg" id="dh-msg"></div>`;
    const qEl = panel.querySelector('#dh-q'), stEl = panel.querySelector('#dh-st'), msg = panel.querySelector('#dh-msg');
    const ansEl = panel.querySelector('#dc-ans'), bankEl = panel.querySelector('#dc-bank');
    const tEl = panel.querySelector('#dh-time'), tBar = tEl.querySelector('i'), tNum = tEl.querySelector('b');

    // trạng thái điền của riêng máy này
    let curQ = '', slots = [], lock = [], used = [], boxes = [], tiles = [], lastMiss = 0, sentKey = '';
    const build = (s) => {
      curQ = s.qid; const N = s.ws.reduce((a, b) => a + b, 0);
      slots = Array(N).fill(-1); lock = Array(N).fill(false); used = Array(s.bank.length).fill(false); lastMiss = s.miss[me.id] || 0; sentKey = '';
      ansEl.innerHTML = ''; boxes = [];
      let o = 0;
      for (const len of s.ws) {
        const w = document.createElement('div'); w.className = 'dc-word';
        for (let k = 0; k < len; k++) { const b = document.createElement('button'); b.className = 'dc-box'; b.dataset.i = o + k; w.appendChild(b); boxes.push(b); }
        o += len; ansEl.appendChild(w);
      }
      bankEl.innerHTML = ''; tiles = s.bank.map((L, j) => { const b = document.createElement('button'); b.className = 'dc-tile'; b.textContent = L; b.dataset.j = j; bankEl.appendChild(b); return b; });
    };
    const canPlay = () => iAmIn && snap.st === 'q' && !snap.solved[me.id];
    const free = (i) => { if (slots[i] >= 0) { used[slots[i]] = false; slots[i] = -1; } };
    // gợi ý: chữ tại ô i bị khoá đúng; lấy 1 viên chữ đó từ rổ (hoặc từ ô khác chưa khoá)
    const applyHints = (s) => {
      for (const [i, L] of s.hint || []) {
        if (lock[i]) continue;
        if (slots[i] >= 0 && s.bank[slots[i]] === L) { lock[i] = true; continue; }
        free(i);
        let j = s.bank.findIndex((x, k) => x === L && !used[k]);
        if (j < 0) { const from = slots.findIndex((sj, k) => sj >= 0 && !lock[k] && s.bank[sj] === L); if (from >= 0) { j = slots[from]; free(from); } }
        if (j >= 0) { slots[i] = j; used[j] = true; }
        lock[i] = true;
      }
    };
    const trySubmit = () => {
      if (slots.some(x => x < 0)) return;
      const str = slots.map(j => snap.bank[j]).join('');
      if (str === sentKey) return; sentKey = str;
      ctx.send({ q: snap.qi, s: str });
    };
    bankEl.addEventListener('click', (e) => {
      const b = e.target.closest('.dc-tile'); if (!b || !canPlay()) return;
      const j = +b.dataset.j; if (used[j]) return;
      const i = slots.findIndex((x, k) => x < 0 && !lock[k]); if (i < 0) return;
      slots[i] = j; used[j] = true; ctx.sound.tap(); paint(); trySubmit();
    });
    ansEl.addEventListener('click', (e) => {
      const b = e.target.closest('.dc-box'); if (!b || !canPlay()) return;
      const i = +b.dataset.i; if (lock[i] || slots[i] < 0) return;
      free(i); sentKey = ''; ctx.sound.tap(); paint();
    });

    const paint = () => {
      const s = snap, done = !!s.solved[me.id], open = !!s.key;
      boxes.forEach((b, i) => {
        const L = open ? s.key[i] : slots[i] >= 0 ? s.bank[slots[i]] : '';
        if (b.textContent !== L) b.textContent = L;
        b.classList.toggle('hint', lock[i] && !open);
        b.classList.toggle('ok', done || (open && slots[i] >= 0 && s.bank[slots[i]] === s.key[i]));
        b.classList.toggle('reveal', open && !(slots[i] >= 0 && s.bank[slots[i]] === s.key[i]) && !done);
      });
      tiles.forEach((b, j) => { b.classList.toggle('used', used[j]); b.disabled = !canPlay() || used[j]; });
    };

    const v3 = new Vector3();
    let lastQ = -1, lastSt = '', seenQ = '', shakeT = 0;
    const render = () => {
      const s = snap;
      qEl.textContent = s.st === 'cd' ? 'Chuẩn bị…' : `Câu ${s.qi + 1}/${s.nq}`;
      stEl.textContent = iAmIn ? `Điểm của bạn: ${s.sc[me.id] || 0}` : '';
      if (s.st === 'q') { tEl.hidden = false; const left = Math.max(0, s.t); tBar.style.width = (100 * left / T_Q).toFixed(1) + '%'; tNum.textContent = Math.ceil(left / 1000) + 's'; tEl.classList.toggle('low', left < 8000); }
      else tEl.hidden = true;
      let m = '', cls = '';
      if (s.st === 'cd') m = 'Nhìn tranh rồi bấm chữ cái điền vào ô.';
      else if (!iAmIn) m = 'Bạn đang xem.';
      else if (s.st === 'q') {
        const r = s.solved[me.id];
        if (r) { m = r === 1 ? 'Nhanh nhất! Chờ mọi người…' : `Đúng rồi! Về thứ ${r}, chờ mọi người…`; cls = ' ok'; }
        else if (shakeT > 0) { m = 'Chưa đúng, sửa lại nhé!'; cls = ' bad'; }
        else m = s.hl ? 'Máy đã gợi ý chữ đầu, cố lên!' : 'Bấm chữ cái để điền, bấm ô để xoá.';
      } else if (s.st === 'rv') {
        const gn = s.gain[me.id] || 0;
        m = (gn ? (gn >= 5 ? `Nhanh nhất! +${gn} điểm. ` : `+${gn} điểm. `) : 'Hết giờ! ') + (s.w || ''); cls = gn ? ' ok' : ' bad';
      }
      msg.textContent = m; msg.className = 'dh-msg' + cls;
      paint();
    };

    const frame = (dt, tt) => {
      if (shakeT > 0) { shakeT -= dt; if (shakeT <= 0) { ansEl.classList.remove('shake'); render(); } }
      for (const [id, ch] of chars) {
        if (ch.jump > 0) ch.jump -= dt;
        ch.body.position.y += ((ch.jump > 0 ? Math.abs(Math.sin(ch.jump * 9)) * 0.25 : 0) - ch.body.position.y) * Math.min(1, dt * 12);
        ch.armL.rotation.z = ch.jump > 0 ? -2.5 : -0.25; ch.armR.rotation.z = ch.jump > 0 ? 2.5 : 0.25;
        ch.root.rotation.y = Math.sin(tt * 0.6 + ch.root.position.x) * 0.15;
        let txt = '', cls = '';
        if (snap.st === 'q') { if (snap.solved[id]) { txt = n > 3 ? '✓' : '✓ xong'; cls = 'pk'; } else txt = '…'; }
        else if (snap.st === 'rv') { txt = snap.gain[id] ? `+${snap.gain[id]}` : '0'; cls = snap.gain[id] ? 'ok' : 'bad'; }
        else { txt = `${snap.sc[id] || 0} đ`; cls = 'out'; }
        txt = ch.nm + '\n' + txt;
        ch.chip.hidden = false;
        if (ch.chip.textContent !== txt) ch.chip.textContent = txt; ch.chip.className = 'dh-chip dh-foot ' + cls;
        v3.set(ch.root.position.x, -0.05, ch.root.position.z).project(stage.cam);
        const w = stage.el.clientWidth, h = stage.el.clientHeight;
        // 1 hàng thẻ, không so le (hàng so le bị bảng dưới che, 12/12); thẻ hẹp theo số người, không tràn mép màn
        const cw = Math.max(46, Math.min(92, w / n - 4)); ch.chip.style.maxWidth = cw + 'px';
        const px = Math.min(w - cw / 2 - 2, Math.max(cw / 2 + 2, (v3.x + 1) / 2 * w));
        ch.chip.style.transform = `translate(${px}px, ${(1 - v3.y) / 2 * h}px) translate(-50%, 0)`;
      }
      stage.fit(new Vector3(0, 2.05, 0), BW / 2 + 0.25, 2.15, 0.12, 0);
    };
    stage.frameFns.add(frame);

    let drawnKey = '';
    return {
      update(s) {
        snap = s;
        if (s.st !== 'cd' && s.qid && s.qid !== curQ) build(s);
        if (s.st === 'q' && s.qid && s.qid !== seenQ) { seenQ = s.qid; markSeen(s.qid); }
        if (s.st === 'q') applyHints(s);
        const mm = s.miss[me.id] || 0;
        if (mm > lastMiss) { lastMiss = mm; shakeT = 0.9; ansEl.classList.remove('shake'); void ansEl.offsetWidth; ansEl.classList.add('shake'); ctx.sound.bad(); }
        hud.timer(null);
        hud.count(s.st === 'cd' ? s.t : null);
        const key = s.qi + s.st + (s.a ? 'a' : '') + s.img;
        if (key !== drawnKey) { drawnKey = key; draw(); }
        // ai vừa giải xong thì nhảy mừng
        for (const [id, ch] of chars) if (s.solved[id] && !ch.wasOk) { ch.wasOk = true; ch.jump = 1.2; ch.face('vui'); if (id === me.id) ctx.sound.win(); }
        if (s.st === 'rv' && lastSt !== 'rv') for (const [id, ch] of chars) if (!s.solved[id]) ch.face('buon');
        if (s.qi !== lastQ && s.st === 'q') { lastQ = s.qi; ctx.sound.count(1); for (const ch of chars.values()) { ch.face('thuong'); ch.wasOk = false; } }
        lastSt = s.st;
        render();
      },
      dispose() { stage.frameFns.delete(frame); stage.layer.remove(root); for (const c of chars.values()) c.chip.remove(); tex.dispose(); },
    };
  },
};
