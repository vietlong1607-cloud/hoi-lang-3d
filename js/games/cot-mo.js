// LEO CỘT MỠ: mỗi người 1 cột trơn. Vuốt LÊN để leo (chỉ tính phần vuốt lên, có trần tốc độ),
// không vuốt là tụt dần vì mỡ trơn. Ai giật được cờ trên đỉnh trước thắng; hết giờ xếp theo độ cao.
import { Group, Mesh, CylinderGeometry, BoxGeometry, SphereGeometry, Vector3 } from '../../vendor/three.min.js';
import { makeToHe, mat, confetti } from '../scene.js?v=351c70cb';

// cột trơn: lúc nào cũng tụt 0,35 m/giây, nhấc tay thì tụt 1 m/giây; leo tối đa 1,4 m/giây
const H = 8, DUR = 45000, CD = 3000, SLIP = 0.35, SLIP_IDLE = 1.0, PX_PER_M = 300, VMAX = 1.4, GAP = 1.15;

export default {
  id: 'cotmo', name: 'Leo cột mỡ', sub: 'Vuốt lên · đừng dừng tay', minP: 2,
  guide: ['Mỗi người một cột tre cao 8 m, bôi mỡ trơn.', 'Vuốt ngón tay LÊN liên tục trong ô vuốt để leo.', 'Dừng tay là tụt nhanh. Ai giật được cờ trên đỉnh trước thì thắng.'],
  hint: 'Vuốt ngón tay LÊN liên tục để leo. Dừng tay là tụt vì cột trơn mỡ. Ai giật cờ trên đỉnh trước thì thắng.',
  init(players) {
    return { type: 'cotmo', k: Math.random().toString(36).slice(2, 7), st: 'cd', t: CD, left: DUR,
      ids: players.map(p => p.id), h: {}, best: {}, fin: [], endT: 0 };
  },
  input(g, id, d) {
    if (g.st !== 'go' || !g.ids.includes(id) || g.fin.includes(id) || typeof d.h !== 'number') return;
    g.h[id] = Math.max(0, Math.min(H, d.h));
    g.best[id] = Math.max(g.best[id] || 0, g.h[id]);
    if (g.h[id] >= H) g.fin.push(id);
  },
  tick(g, dt, alive) {
    if (g.st === 'cd') { g.t -= dt; if (g.t <= 0) g.st = 'go'; return null; }
    if (g.st === 'go') {
      g.left -= dt;
      if (g.fin.length && !g.last) { g.last = true; g.left = Math.min(g.left, 10000); }
      const live = g.ids.filter(alive);
      if (g.left <= 0 || live.every(id => g.fin.includes(id))) { g.st = 'end'; g.endT = 2500; }
      return null;
    }
    if (g.st === 'end') {
      g.endT -= dt;
      if (g.endT <= 0) {
        const rest = g.ids.filter(id => !g.fin.includes(id)).sort((a, b) => (g.h[b] || 0) - (g.h[a] || 0));
        const extra = {}; g.ids.forEach(id => extra[id] = null);
        // cùng độ cao (làm tròn 0,1 m) thì đồng hạng (G26)
        const hh = (id) => Math.round((g.h[id] || 0) * 10);
        const grp = []; for (const id of rest) { const last = grp[grp.length - 1]; if (last && hh(last[0]) === hh(id)) last.push(id); else grp.push([id]); }
        return { places: [...g.fin.map(id => [id]), ...grp], note: g.fin.length ? 'Giật được cờ!' : 'Hết giờ, không ai lên tới đỉnh' };
      }
    }
    return null;
  },
  snap(g) { return { type: g.type, k: g.k, st: g.st, t: g.t, left: g.left, ids: g.ids, h: g.h, fin: g.fin }; },

  view(ctx, first) {
    const { stage, hud, panel, me } = ctx;
    let snap = first;
    const root = new Group(); stage.layer.add(root);
    const n = snap.ids.length;
    const px = (i) => (i - (n - 1) / 2) * GAP;
    const chars = new Map();
    snap.ids.forEach((id, i) => {
      const p = ctx.player(id); if (!p) return;
      // cột tre bôi mỡ bóng + chân đế đất + cờ đỏ trên đỉnh
      const pole = new Mesh(new CylinderGeometry(0.11, 0.14, H + 0.6, 12), mat('#c99a5c'));
      pole.position.set(px(i), (H + 0.6) / 2, 0); root.add(pole);
      for (let y = 0.6; y < H; y += 0.9) { const r = new Mesh(new CylinderGeometry(0.135, 0.135, 0.05, 12), mat('#a47a42')); r.position.set(px(i), y, 0); root.add(r); }
      const base = new Mesh(new CylinderGeometry(0.4, 0.5, 0.18, 14), mat('#b98a5a')); base.position.set(px(i), 0.09, 0); root.add(base);
      const flagG = new Group(); flagG.position.set(px(i), H + 0.55, 0); root.add(flagG);
      const flag = new Mesh(new BoxGeometry(0.5, 0.32, 0.03), mat('#d8452f')); flag.position.set(0.27, 0, 0); flagG.add(flag);
      flagG.add(new Mesh(new SphereGeometry(0.07, 10, 8), mat('#f2c14e')));
      const ch = makeToHe(p.color, p.name + (id === me.id ? ' (bạn)' : '')); ch.noAir = true; // leo cột: không tự đổi sang dáng nhảy/rơi
      ch.root.position.set(px(i), 0, 0.2);
      ch.tag.position.y = 1.95; // cao hơn đỉnh mũ Noel (G42); chống đè do Stage.declutter lo (G13)
      ch.armL.rotation.set(-2.6, 0, -0.25); ch.armR.rotation.set(-2.6, 0, 0.25);
      ch.shown = 0; ch.phase = 0; ch.flag = flagG;
      root.add(ch.root); chars.set(id, ch);
    });

    const iAmIn = snap.ids.includes(me.id);
    panel.innerHTML = `
      <div class="cm-pad ${iAmIn ? '' : 'off'}" id="cm-pad">
        <div class="cm-meter"><i id="cm-fill"></i></div>
        <div class="cm-arrows"><span>▲</span><span>▲</span><span>▲</span></div>
        <b id="cm-txt">VUỐT LÊN ĐỂ LEO</b>
        <small id="cm-h">0,0 / ${H} m</small>
      </div>`;
    const pad = panel.querySelector('#cm-pad'), fill = panel.querySelector('#cm-fill'), txt = panel.querySelector('#cm-txt'), hTxt = panel.querySelector('#cm-h');
    const mine = { h: snap.h[me.id] || 0, done: snap.fin.includes(me.id), lastY: null, climbBudget: 0 };
    // chỉ phần vuốt LÊN được tính; vuốt xuống / đứng yên không tính
    const down = (e) => { e.preventDefault(); try { pad.setPointerCapture(e.pointerId); } catch {} mine.lastY = e.clientY; };
    const move = (e) => {
      if (mine.lastY == null) return; e.preventDefault();
      const dy = mine.lastY - e.clientY; mine.lastY = e.clientY;
      if (dy > 0 && iAmIn && snap.st === 'go' && !mine.done) mine.climbBudget += dy / PX_PER_M;
    };
    const up = () => { mine.lastY = null; };
    pad.addEventListener('pointerdown', down); pad.addEventListener('pointermove', move);
    pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
    let lastSent = -1;
    const iv = setInterval(() => { if (iAmIn && snap.st === 'go' && Math.abs(mine.h - lastSent) > 0.01) { lastSent = mine.h; ctx.send({ h: +mine.h.toFixed(2) }); } }, 150);

    let t = 0, wasClimbing = false;
    const frame = (dt) => {
      t += dt;
      if (iAmIn && snap.st === 'go' && !mine.done) {
        const gain = Math.min(mine.climbBudget, VMAX * dt); mine.climbBudget = Math.min(0.5, mine.climbBudget - gain);
        const climbing = gain > 0.002;
        mine.h = Math.max(0, mine.h + gain - (climbing ? SLIP : SLIP_IDLE) * dt);
        if (climbing !== wasClimbing) { txt.textContent = climbing ? 'Leo tiếp! Đừng dừng tay' : (mine.h > 0.3 ? 'Đang tụt! Vuốt nhanh lên' : 'VUỐT LÊN ĐỂ LEO'); pad.classList.toggle('slip', !climbing && mine.h > 0.3); wasClimbing = climbing; }
        if (mine.h >= H) { mine.h = H; mine.done = true; ctx.send({ h: H }); txt.textContent = 'Giật được cờ!'; ctx.sound.win(); pad.classList.remove('slip'); }
      }
      fill.style.height = (mine.h / H * 100) + '%';
      hTxt.textContent = `${mine.h.toFixed(1).replace('.', ',')} / ${H} m`;
      let top = 0;
      for (const [id, ch] of chars) {
        const target = id === me.id && iAmIn ? mine.h : (snap.h[id] || 0);
        const prev = ch.shown;
        ch.shown = id === me.id && iAmIn ? target : ch.shown + (target - ch.shown) * Math.min(1, dt * 6);
        const v = (ch.shown - prev) / Math.max(dt, 0.001);
        ch.root.position.y = ch.shown;
        if (v > 0.05) ch.phase += dt * 10;
        const s = Math.sin(ch.phase);
        ch.armL.rotation.x = -2.6 + s * 0.35; ch.armR.rotation.x = -2.6 - s * 0.35;
        ch.body.rotation.z = v < -0.05 ? Math.sin(t * 30) * 0.06 : 0; // run run khi tụt
        const won = snap.fin.includes(id);
        if (won) { ch.flag.position.y += ((H + 1.7) - ch.flag.position.y) * Math.min(1, dt * 4); ch.flag.position.x = ch.root.position.x + 0.35; }
        ch.shadow.visible = ch.shown < 0.3;
        // biểu cảm: leo → gồng; tụt → há hốc; giật cờ → cười toe + pháo giấy; hết giờ chưa tới → mếu
        if (won && !ch.wasWon) { confetti(stage, ch.root.getWorldPosition(new Vector3()).setY(H + 1.2), 60, 0.9); stage.focus(ch.root.getWorldPosition(new Vector3()).setY(H + 0.5), 1.8, 0.45); }
        ch.wasWon = won;
        ch.vs = (ch.vs || 0) + (v - (ch.vs || 0)) * Math.min(1, dt * 4);
        const mood = won ? 'vui' : snap.st === 'end' ? 'buon' : ch.vs < -0.08 ? 'ngac' : ch.vs > 0.08 ? 'gang' : 'thuong';
        if (ch.mood !== mood) ch.face(mood);
        top = Math.max(top, ch.shown);
      }
      // camera nhìn chính diện hàng cột; theo người cao nhất nhưng luôn thấy cả cờ đỉnh
      const ty = Math.min(H * 0.62, Math.max(H * 0.5, top * 0.7));
      stage.fit(new Vector3(0, ty, 0), Math.max(2.2, (n - 1) / 2 * GAP + 0.9), H * 0.56 + 0.6, 0.12, 0);
    };
    stage.frameFns.add(frame);
    let lastCall = false;
    return {
      update(s) {
        snap = s;
        hud.timer(s.st === 'cd' ? null : Math.max(0, s.left));
        hud.count(s.st === 'cd' ? s.t : null);
        if (s.st === 'go' && s.fin.length && !lastCall) { lastCall = true; const w = ctx.player(s.fin[0]); hud.banner(`${w ? w.name : 'Có người'} giật cờ! Còn 10 giây`); }
        if (s.st === 'end') { const w = s.fin[0] && ctx.player(s.fin[0]); hud.banner(w ? `${w.name} giật cờ!` : 'Hết giờ!'); }
      },
      dispose() { clearInterval(iv); stage.frameFns.delete(frame); stage.layer.remove(root); },
    };
  },
};
