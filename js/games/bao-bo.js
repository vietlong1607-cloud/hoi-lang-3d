// NHẢY BAO BỐ (bản 2, anh Long chốt 12/12): thanh nhịp kiểu "khoảng xanh".
// Con trỏ chạy qua lại; bấm khi trỏ nằm trong khoảng XANH = nhảy 1 bước, ô VÀNG giữa = nhảy 2 bước,
// bấm ngoài khoảng = vấp ngã. Đường đua chạy LÊN phía trên màn hình. Chủ phòng chọn quãng đường.
import { Group, Mesh, BoxGeometry, CylinderGeometry, Vector3 } from '../../vendor/three.min.js';
import { makeToHe, addSack, mat, nameTag, confetti, dust } from '../scene.js?v=351c70cb';

const SL = 0.5, LANE = 0.85, FALL = 0.9, DUR = 90000, CD = 3000;
const AIR1 = 0.34, AIR2 = 0.5; // thời gian bay khi nhảy 1 / 2 bước
const GREEN = 0.24, GOLD = 0.07; // bề rộng khoảng xanh / ô vàng (tỉ lệ thanh)
const SWEEP = 0.72; // giây trỏ chạy hết 1 chiều thanh

export default {
  id: 'baobo', name: 'Nhảy bao bố', sub: 'Bấm trúng khoảng xanh', minP: 2,
  guide: ['Con trỏ chạy qua lại trên thanh nhịp.', 'Bấm NHẢY khi trỏ nằm trong khoảng XANH: nhảy 1 bước. Trúng ô VÀNG: nhảy 2 bước.', 'Bấm trượt là vấp ngã một lúc. Về đích trước thắng; có người về đích thì những người khác còn 10 giây.'],
  hint: 'Con trỏ chạy qua lại. Bấm NHẢY khi trỏ nằm trong khoảng XANH: nhảy 1 bước. Trúng ô VÀNG: nhảy 2 bước. Bấm trượt là vấp ngã.',
  opts: { dist: { label: 'Quãng đường', vals: [[12, 'Ngắn'], [20, 'Vừa'], [30, 'Dài']], def: 20 } },
  init(players, opt = {}) {
    const steps = [12, 20, 30].includes(opt.dist) ? opt.dist : 20;
    return { type: 'baobo', k: Math.random().toString(36).slice(2, 7), st: 'cd', t: CD, left: DUR, steps,
      ids: players.map(p => p.id), pos: {}, fall: {}, fin: [], endT: 0 };
  },
  input(g, id, d) {
    if (g.st !== 'go' || !g.ids.includes(id) || g.fin.includes(id)) return;
    if (typeof d.p === 'number') g.pos[id] = Math.max(g.pos[id] || 0, Math.min(g.steps, d.p | 0));
    g.fall[id] = !!d.f;
    if (g.pos[id] >= g.steps && !g.fin.includes(id)) g.fin.push(id);
  },
  tick(g, dt, alive) {
    if (g.st === 'cd') { g.t -= dt; if (g.t <= 0) g.st = 'go'; return null; }
    if (g.st === 'go') {
      g.left -= dt;
      // có người về đích thì những người còn lại chỉ còn tối đa 10 giây
      if (g.fin.length && !g.last) { g.last = true; g.left = Math.min(g.left, 10000); }
      const live = g.ids.filter(alive);
      if (g.left <= 0 || live.every(id => g.fin.includes(id))) { g.st = 'end'; g.endT = 2500; }
      return null;
    }
    if (g.st === 'end') {
      g.endT -= dt;
      if (g.endT <= 0) {
        const rest = g.ids.filter(id => !g.fin.includes(id)).sort((a, b) => (g.pos[b] || 0) - (g.pos[a] || 0));
        // chưa về đích mà cùng số bước thì đồng hạng (G26)
        const grp = []; for (const id of rest) { const last = grp[grp.length - 1]; if (last && (g.pos[last[0]] || 0) === (g.pos[id] || 0)) last.push(id); else grp.push([id]); }
        return { places: [...g.fin.map(id => [id]), ...grp], note: g.fin.length ? 'Về đích!' : 'Hết giờ!' };
      }
    }
    return null;
  },
  snap(g) { return { type: g.type, k: g.k, st: g.st, t: g.t, left: g.left, steps: g.steps, ids: g.ids, pos: g.pos, fall: g.fall, fin: g.fin }; },

  view(ctx, first) {
    const { stage, hud, panel, me } = ctx;
    let snap = first;
    const STEPS = snap.steps || 20;
    const root = new Group(); stage.layer.add(root);
    const n = snap.ids.length;
    const laneX = (i) => (i - (n - 1) / 2) * LANE;
    const z0 = STEPS * SL / 2, zEnd = z0 - STEPS * SL; // xuất phát gần camera, đích phía trên màn hình
    const half = n * LANE / 2;
    // làn: dải đất nặn màu xen kẽ + vạch xuất phát
    for (let i = 0; i < n; i++) {
      const l = new Mesh(new BoxGeometry(LANE - 0.08, 0.03, STEPS * SL + 1.2), mat(i % 2 ? '#efe0c0' : '#e6d2ab', 0.9, true));
      l.position.set(laneX(i), 0.015, (z0 + zEnd) / 2); root.add(l);
    }
    // vạch mốc mỗi 5 bước
    for (let s = 5; s < STEPS; s += 5) { const k = new Mesh(new BoxGeometry(half * 2, 0.035, 0.05), mat('#d2bb8f')); k.position.set(0, 0.02, z0 - s * SL); root.add(k); }
    const start = new Mesh(new BoxGeometry(half * 2 + 0.2, 0.04, 0.12), mat('#fffaf0')); start.position.set(0, 0.03, z0 + 0.25); root.add(start);
    // cổng đích tre + băng đỏ, vạch kẻ ô cờ
    const gate = new Group(); gate.position.z = zEnd; root.add(gate);
    for (const s of [-1, 1]) { const p = new Mesh(new CylinderGeometry(0.08, 0.09, 2.2, 10), mat('#c9ad5c')); p.position.set(s * (half + 0.25), 1.1, 0); gate.add(p); }
    const bar = new Mesh(new BoxGeometry(half * 2 + 0.7, 0.42, 0.1), mat('#d8452f')); bar.position.y = 2.1; gate.add(bar);
    const tagF = nameTag('ĐÍCH', '#d8452f', true); tagF.position.set(0, 1.75, 0); /* V2-08/G24: treo dưới băng đỏ, khỏi bị đồng hồ che */ tagF.scale.set(0.16, 0.04, 1); gate.add(tagF);
    for (let i = 0; i < Math.ceil(half * 2 / 0.25); i++) { const c = new Mesh(new BoxGeometry(0.25, 0.035, 0.25), mat(i % 2 ? '#3a2618' : '#fffaf0')); c.position.set(-half + 0.125 + i * 0.25, 0.03, 0); gate.add(c); }

    const chars = new Map();
    snap.ids.forEach((id, i) => {
      const p = ctx.player(id); if (!p) return;
      const ch = makeToHe(p.color, p.name + (id === me.id ? ' (bạn)' : ''));
      addSack(ch);
      ch.root.rotation.y = Math.PI; // quay lưng về camera, mặt hướng đích phía trên
      ch.tag.position.y = 1.7; // chống đè do Stage.declutter lo (G13)
      ch.root.position.set(laneX(i), 0, z0);
      ch.shown = 0; ch.jt = 0;
      root.add(ch.root); chars.set(id, ch);
    });

    // ---- bảng điều khiển: thanh nhịp + nút ----
    const iAmIn = snap.ids.includes(me.id);
    panel.innerHTML = `
      <div class="bb-top"><span id="bb-txt">0 / ${STEPS} bước</span><span class="bb-legend"><i class="g"></i>1 bước <i class="y"></i>2 bước</span></div>
      <div class="rb" id="rb"><div class="rb-zone" id="rb-zone"><div class="rb-gold"></div></div><div class="rb-cur" id="rb-cur"></div></div>
      <div class="note" id="bb-note">${iAmIn ? 'Chờ trỏ vào khoảng xanh rồi bấm' : 'Bạn đang xem'}</div>
      <button class="big-btn green" id="bb-btn" ${iAmIn ? '' : 'disabled'}>NHẢY!</button>`;
    const btn = panel.querySelector('#bb-btn'), note = panel.querySelector('#bb-note'), txt = panel.querySelector('#bb-txt');
    const rb = panel.querySelector('#rb'), zone = panel.querySelector('#rb-zone'), cur = panel.querySelector('#rb-cur');

    // trạng thái của chính mình, tính theo đồng hồ thật tại máy (máy chậm không bị vấp oan)
    const mine = { step: 0, from: 0, to: 0, airStart: 0, airEnd: 0, fallEnd: 0, done: false, zc: 0.5, t0: performance.now() };
    const newZone = () => {
      // khoảng xanh đổi chỗ sau mỗi lần nhảy để không bấm mò theo thói quen
      let z; do { z = 0.2 + Math.random() * 0.6; } while (Math.abs(z - mine.zc) < 0.12);
      mine.zc = z; zone.style.left = ((z - GREEN / 2) * 100) + '%'; zone.style.width = (GREEN * 100) + '%';
      mine.t0 = performance.now();
    };
    newZone();
    // vào lại giữa trận (tải lại trang): lấy lại số bước chủ phòng đang giữ
    mine.step = Math.min(STEPS, snap.pos[me.id] || 0); mine.done = mine.step >= STEPS || snap.fin.includes(me.id);
    const cursorAt = (now) => { const ph = ((now - mine.t0) / 1000) / SWEEP; const k = ph % 2; return k < 1 ? k : 2 - k; };
    const report = () => ctx.send({ p: mine.step, f: mine.fallEnd > performance.now() });
    const settle = (now) => {
      if (mine.airEnd && now >= mine.airEnd) {
        mine.airEnd = 0; mine.step = mine.to; ctx.sound.land(); report(); newZone();
        if (mine.step >= STEPS) { mine.done = true; note.textContent = 'Về đích! Chờ mọi người…'; note.className = 'note good'; ctx.sound.win(); }
        else if (note.className !== 'note') { note.textContent = 'Canh khoảng xanh…'; note.className = 'note'; }
      }
      if (mine.fallEnd && now >= mine.fallEnd) { mine.fallEnd = 0; note.textContent = 'Đứng dậy rồi, nhảy tiếp!'; note.className = 'note'; newZone(); report(); }
    };
    const tap = (e) => {
      e.preventDefault();
      const now = performance.now(); settle(now);
      if (!iAmIn || snap.st !== 'go' || mine.done || mine.airEnd || mine.fallEnd) return; // đang bay/đang ngã: bỏ qua, không phạt
      const x = cursorAt(now), d = Math.abs(x - mine.zc);
      if (d <= GOLD / 2) { jump(2, now); note.textContent = 'Tuyệt! Nhảy 2 bước'; note.className = 'note good'; ctx.vibrate(15); }
      else if (d <= GREEN / 2) { jump(1, now); note.textContent = 'Trúng!'; note.className = 'note good'; }
      else {
        mine.fallEnd = now + FALL * 1000; ctx.sound.bad(); ctx.vibrate(70);
        note.textContent = 'Trượt khoảng xanh, vấp rồi!'; note.className = 'note bad'; report();
        rb.classList.remove('miss'); void rb.offsetWidth; rb.classList.add('miss');
      }
    };
    const jump = (k, now) => {
      mine.from = mine.step; mine.to = Math.min(STEPS, mine.step + k);
      mine.airStart = now; mine.airEnd = now + (k === 2 ? AIR2 : AIR1) * 1000; ctx.sound.hop();
      rb.classList.remove('hit'); void rb.offsetWidth; rb.classList.add('hit');
    };
    btn.addEventListener('pointerdown', tap);
    const iv = setInterval(() => { if (iAmIn && snap.st === 'go') report(); }, 300);

    let camZ = z0 - 1.2, camH = 1.9;
    const frame = (dt) => {
      const now = performance.now();
      if (iAmIn && snap.st === 'go' && !mine.done) settle(now);
      // trỏ chạy (đứng yên khi đang bay/ngã/chưa bắt đầu)
      const ready = iAmIn && snap.st === 'go' && !mine.done && !mine.airEnd && !mine.fallEnd;
      if (ready) cur.style.left = (cursorAt(now) * 100) + '%';
      rb.classList.toggle('idle', !ready);
      btn.classList.toggle('wait', !ready);
      txt.textContent = `${Math.min(STEPS, mine.step)} / ${STEPS} bước`;
      for (const [id, ch] of chars) {
        let shown, hop = 0, fallen;
        if (id === me.id && iAmIn) {
          if (mine.airEnd) { const k = Math.min(1, (now - mine.airStart) / (mine.airEnd - mine.airStart)); shown = mine.from + (mine.to - mine.from) * k; hop = Math.sin(k * Math.PI) * (mine.to - mine.from > 1 ? 0.75 : 0.5); }
          else shown = mine.step;
          fallen = !!mine.fallEnd; ch.shown = shown;
        } else {
          const target = snap.pos[id] || 0, d = target - ch.shown;
          if (d > 0.02) { ch.jt += dt * 2.6; ch.shown += Math.min(d, dt * 3.2); hop = Math.abs(Math.sin(ch.jt * Math.PI)) * 0.5; }
          shown = ch.shown; fallen = snap.fall[id];
        }
        ch.root.position.z = z0 - Math.min(STEPS, shown) * SL;
        ch.body.position.y = hop;
        ch.body.rotation.x += ((fallen ? -1.25 : 0) - ch.body.rotation.x) * Math.min(1, dt * 12);
        ch.shadow.scale.setScalar(1 - hop * 0.5);
        // biểu cảm: ngã → há hốc + bụi; về đích → cười toe + pháo giấy; đang nhảy → gồng sức
        const fin = snap.fin.includes(id) || (id === me.id && mine.done);
        if (fallen && !ch.wasFall) { dust(stage, ch.root.getWorldPosition(new Vector3()), 9, 1); stage.shake(id === me.id ? 0.7 : 0.25); }
        if (fin && !ch.wasFin) confetti(stage, ch.root.getWorldPosition(new Vector3()).setY(1.8), 50, 0.8);
        ch.wasFall = fallen; ch.wasFin = fin;
        const mood = fin ? 'vui' : fallen ? 'ngac' : snap.st === 'go' ? (hop > 0.05 ? 'gang' : 'thuong') : snap.st === 'end' ? 'buon' : 'thuong';
        if (ch.mood !== mood) ch.face(mood);
      }
      // camera sau lưng cả đoàn, nhìn về phía đích (đích ở phía trên màn hình)
      const zs = [...chars.values()].map(c => c.root.position.z);
      const lead = Math.min(...zs), back = Math.max(...zs);
      // khung cả đoàn: người cuối luôn lọt màn, phía trước người đầu chừa ~2 m để thấy đích tới gần
      const spread = (back - lead) / 2;
      const want = Math.max(zEnd + 1.6, (lead + back) / 2 - 0.3);
      camZ += (want - camZ) * Math.min(1, dt * 3);
      camH += (Math.max(1.9, spread * 0.9 + 1.6) - camH) * Math.min(1, dt * 3);
      // người cuối gần camera hơn nên bị xén ngang: nới bề ngang theo độ giãn đoàn (G12)
      stage.fit(new Vector3(0, 0.5, camZ), half + 0.7 + spread * 0.35, camH, 0.62, 0);
    };
    stage.frameFns.add(frame);
    let lastCall = false;
    return {
      update(s) {
        snap = s;
        hud.timer(s.st === 'cd' ? null : Math.max(0, s.left));
        hud.count(s.st === 'cd' ? s.t : null);
        btn.disabled = !iAmIn || s.st !== 'go' || mine.done;
        if (s.st === 'go' && s.fin.length && !lastCall) { lastCall = true; const w = ctx.player(s.fin[0]); hud.banner(`${w ? w.name : 'Có người'} về đích! Còn 10 giây`); }
        if (s.st === 'end') { const w = s.fin[0] && ctx.player(s.fin[0]); hud.banner(w ? `${w.name} về nhất!` : 'Hết giờ!'); }
      },
      dispose() { clearInterval(iv); stage.frameFns.delete(frame); stage.layer.remove(root); },
    };
  },
};
