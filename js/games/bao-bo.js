// NHẢY BAO BỐ (bản 2, anh Long chốt 12/12): thanh nhịp kiểu "khoảng xanh".
// Con trỏ chạy qua lại; bấm khi trỏ nằm trong khoảng XANH = nhảy 1 bước, ô VÀNG giữa = nhảy 2 bước,
// bấm ngoài khoảng = vấp ngã. Đường đua chạy LÊN phía trên màn hình. Chủ phòng chọn quãng đường.
import { Group, Vector3 } from '../../vendor/three.min.js';
import { makeToHe, confetti, dust, GFX } from '../scene.js?v=713824b9';
import { buildTrack, makeSack, poseJump, landed, landRing, sackPrint, makeStars, tickStars, makeWind } from './bao-bo-canh.js?v=713824b9';

const SL = 0.5, LANE = 0.85, FALL = 0.9, DUR = 90000, CD = 12000; // chuẩn bị 12s (~2s nạp màn) = người chơi thấy hướng dẫn đủ 10s (Long 12/12)
const AIR1 = 0.34, AIR2 = 0.5; // thời gian bay khi nhảy 1 / 2 bước
const GREEN = 0.24, GOLD = 0.07; // bề rộng khoảng xanh / ô vàng (tỉ lệ thanh)
const SWEEP = 0.72; // giây trỏ chạy hết 1 chiều thanh
const ease01 = (k) => k < 0.16 ? 0 : (k - 0.16) / 0.84; // đứng yên lúc nhún lấy đà rồi mới bay tới

export default {
  id: 'baobo', name: 'Nhảy bao bố', sub: 'Bấm trúng khoảng xanh', minP: 2,
  guide: ['Bấm NHẢY khi vạch trắng chạy vào ô XANH: nhảy 1 bước. Ô VÀNG: nhảy 2 bước.', 'Bấm trượt là ngã, mất một lúc mới đứng dậy.', 'Ai về đích trước thắng. Người sau chỉ còn 10 giây.'],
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
        return { places: [...g.fin.map(id => [id]), ...grp], zero: rest.filter(id => !(g.pos[id] > 0)), note: g.fin.length ? 'Về đích!' : 'Hết giờ!' };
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
    // đường đua đầy đủ: làn vạch vôi, rơm viền, cọc mốc, cổng xuất phát / về đích, dân làng hai bên (bao-bo-canh.js)
    const track = buildTrack(root, { n, laneX, LANE, z0, zEnd, q: GFX.q });
    stage.frameFns.add(track.tick);
    const prints = [];
    const chars = new Map();
    snap.ids.forEach((id, i) => {
      const p = ctx.player(id); if (!p) return;
      const ch = makeToHe(p.color, p.name + (id === me.id ? ' (bạn)' : ''));
      makeSack(ch); makeStars(ch); makeWind(ch);
      ch.noAir = true; if (ch.nv) ch.anim('idle'); // chân trong bao: không đi/chạy, động tác nhảy do poseJump lo
      ch.root.rotation.y = Math.PI; // quay lưng về camera, mặt hướng đích phía trên
      ch.tag.position.y = 1.7; // chống đè do Stage.declutter lo (G13)
      ch.root.position.set(laneX(i), 0, z0);
      ch.shown = ch.base = Math.min(STEPS, snap.pos[id] || 0); ch.j = null; ch.fallT = 0; ch.wasK = -1;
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
      const tSec = now / 1000;
      for (const [id, ch] of chars) {
        // k: tiến độ lần nhảy đang bay (−1 = đứng đất); big: nhảy 2 bước
        let shown, k = -1, big = false, fallen;
        if (id === me.id && iAmIn) {
          if (mine.airEnd) { k = Math.min(1, (now - mine.airStart) / (mine.airEnd - mine.airStart)); big = mine.to - mine.from > 1; shown = mine.from + (mine.to - mine.from) * ease01(k); }
          else shown = mine.step;
          fallen = !!mine.fallEnd; ch.shown = shown;
        } else {
          // người khác: mỗi lần số bước tăng thì phát 1 cú nhảy trọn vẹn tới đó (không trượt lướt)
          const target = Math.min(STEPS, snap.pos[id] || 0);
          if (!ch.j && target > ch.base + 0.01) ch.j = { from: ch.base, to: target, t0: now, dur: (target - ch.base > 1 ? AIR2 : AIR1) * 1000 };
          if (ch.j) { k = Math.min(1, (now - ch.j.t0) / ch.j.dur); big = ch.j.to - ch.j.from > 1; ch.shown = ch.j.from + (ch.j.to - ch.j.from) * ease01(k); if (k >= 1) { ch.base = ch.j.to; ch.j = null; } }
          shown = ch.shown; fallen = snap.fall[id];
        }
        const z = z0 - Math.min(STEPS, shown) * SL;
        ch.root.position.z = z;
        // tiếp đất: bẹp lò xo + vòng bụi + vết bao in đất
        if (ch.wasK >= 0 && k < 0 || ch.wasK > 0.9 && k >= 0 && k < 0.5) {
          landed(ch); const wp = ch.root.getWorldPosition(new Vector3());
          landRing(stage, wp, ch.wasBig); dust(stage, wp, ch.wasBig ? 7 : 4, 0.6);
          const pr = sackPrint(root, ch.root.position.x, z); pr.userData.t = 0; prints.push(pr);
          if (prints.length > 40) { const o = prints.shift(); root.remove(o); o.material.dispose(); }
          if (id === me.id) stage.shake(ch.wasBig ? 0.25 : 0.1);
        }
        ch.wasK = k; ch.wasBig = big;
        ch.fallen = fallen;
        const h = poseJump(ch, fallen ? -1 : k, big, dt);
        // ngã: chúi mặt đập đất, nảy nhẹ, sao xoay quanh đầu; dậy thì bật thẳng lên
        if (fallen) {
          ch.fallT += dt;
          const bump = Math.abs(Math.sin(Math.min(ch.fallT, 0.5) * 2 * Math.PI)) * 0.12 * Math.max(0, 1 - ch.fallT * 2);
          ch.body.position.y = bump;
          ch.body.rotation.x += (1.35 - ch.body.rotation.x) * Math.min(1, dt * 14);
          ch.body.rotation.z = Math.sin(ch.fallT * 9) * 0.06 * Math.max(0, 1 - ch.fallT);
          if (ch.armL && ch.armR) { ch.armL.rotation.set(-2.6, 0, -0.4 + Math.sin(ch.fallT * 14) * 0.3); ch.armR.rotation.set(-2.6, 0, 0.4 - Math.sin(ch.fallT * 14) * 0.3); }
        } else { ch.fallT = 0; ch.body.rotation.z = 0; }
        tickStars(ch, fallen && ch.fallT > 0.15, tSec, 0.75);
        // vệt gió sau lưng khi nhảy 2 bước
        if (ch.wind) { ch.wind.visible = big && k > 0.2 && k < 0.9; if (ch.wind.visible) { ch.wind.position.y = h; ch.wind.userData.mt.opacity = 0.7 * Math.sin((k - 0.2) / 0.7 * Math.PI); } }
        ch.shadow.scale.setScalar(Math.max(0.45, 1 - h * 0.6));
        // biểu cảm: ngã → há hốc + bụi; về đích → cười toe + pháo giấy + đứt băng + dân hò reo; đang nhảy → gồng sức
        const fin = snap.fin.includes(id) || (id === me.id && mine.done);
        if (fallen && !ch.wasFall) { dust(stage, ch.root.getWorldPosition(new Vector3()), 10, 1); stage.shake(id === me.id ? 0.7 : 0.25); track.crowd.cheer(0.4); }
        if (fin && !ch.wasFin) { confetti(stage, ch.root.getWorldPosition(new Vector3()).setY(1.8), 50, 0.8); track.cutTape(); track.crowd.cheer(1); }
        ch.wasFall = fallen; ch.wasFin = fin;
        if (fin) { ch.body.position.y = Math.abs(Math.sin(tSec * 7 + ch.root.position.x)) * 0.25; if (ch.armL) { ch.armL.rotation.set(0, 0, -2.6); ch.armR.rotation.set(0, 0, 2.6); } }
        const mood = fin ? 'vui' : fallen ? 'ngac' : snap.st === 'go' ? (k >= 0 ? 'gang' : 'thuong') : snap.st === 'end' ? 'buon' : 'thuong';
        if (ch.mood !== mood) ch.face(mood);
      }
      // vết bao mờ dần
      for (const pr of prints) { pr.userData.t += dt; pr.material.opacity = Math.max(0.15, 1 - pr.userData.t / 6); }      // camera sau lưng cả đoàn, nhìn về phía đích (đích ở phía trên màn hình)
      const zs = [...chars.values()].map(c => c.root.position.z);
      // V3-03 (13/12): người tụt quá xa không kéo máy lùi mãi (nhóm dẫn đầu còn 10px): chỉ ôm tối đa 5 m sau người đầu,
      // riêng nhân vật của mình luôn nằm trong khung
      const myCh = chars.get(me.id), lead = Math.min(...zs), back = Math.max(Math.min(Math.max(...zs), lead + 5), myCh ? myCh.root.position.z : lead);
      // khung cả đoàn: người cuối luôn lọt màn, phía trước người đầu chừa ~2 m để thấy đích tới gần
      const spread = (back - lead) / 2;
      const want = Math.max(zEnd + 1.6, (lead + back) / 2 - 0.3);
      camZ += (want - camZ) * Math.min(1, dt * 3);
      camH += (Math.max(1.9, spread * 0.9 + 1.6) - camH) * Math.min(1, dt * 3);
      // người cuối gần camera hơn nên bị xén ngang: nới bề ngang theo độ giãn đoàn (G12)
      // V2-08/V3-04: màn ngang kéo gần thì tâm nâng lên để biển VỀ ĐÍCH (cao 2 m) không lọt dưới đồng hồ
      stage.fit(new Vector3(0, stage.cam.aspect > 1.2 ? 0.85 : 0.5, camZ), half + 0.7 + spread * 0.35, camH, 0.62, 0);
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
      dispose() { clearInterval(iv); stage.frameFns.delete(frame); stage.frameFns.delete(track.tick); stage.layer.remove(root); },
    };
  },
};
